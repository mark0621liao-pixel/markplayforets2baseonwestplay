//! What WestPlay takes from the player's game files, watched while it runs: from the newest save of the
//! profile the game has selected (or the save it last wrote: `westplay_mapdata::save`), the garages they own; from that save's profile, the mods they play
//! with (a map WestPlay doesn't allow) and its time zones option (the profile's `config.cfg`); from the
//! game's config, its language. The game saves often (autosaves as the player drives), so a garage bought
//! shows as theirs on the map soon after. Read off the host's own thread (decrypting and reading a save
//! takes a moment), and only when a newer save appears or the profile's options are saved. For a truck whose
//! speakers come with its parts, the speakers of the parts the save has on it (fitted.rs), found again when the
//! truck or its parts change.

use std::collections::HashSet;
use std::path::{Path, PathBuf};
use std::sync::Arc;
use std::sync::atomic::Ordering;
use std::sync::mpsc::{self, Receiver, RecvTimeoutError, Sender};
use std::time::{Duration, Instant, SystemTime};

use westplay_mapdata::archive::Archive;
use westplay_mapdata::files::{GameFiles, Mount};
use westplay_mapdata::locale;
use westplay_mapdata::save::{self, Garages};
use westplay_mapdata::sii::{self, Unit};
use westplay_setup::game::Kind;
use westplay_setup::profiles::{self, find_mod, is_hvt_map};
use westplay_setup::{game, places};
use westplay_shared::{BridgeMapping, TruckInfo};

use crate::fitted::{self, SavedTruck};
use crate::speakers::{self, Speaker};

/// How often to look for a newer save.
const CHECK_EVERY: Duration = Duration::from_secs(10);

/// The profile's active currency definition resolved from `def/economy_data.sii` (active mods over
/// base `def.scs`) using `g_currency` (defaulting to index `0`).
#[derive(Clone, Debug, PartialEq, serde::Serialize)]
pub struct GameCurrency {
    /// Zero-based index inside `economy_data.sii`.
    pub index: u32,
    /// Currency code (`"EUR"`, `"JPY"`, `"USD"`, `"TWD"`, ...).
    pub code: String,
    /// Multiplier relative to the game's internal base currency (`EUR` in ETS2, `USD` in ATS).
    pub ratio: f64,
    /// Prefix symbol (`currency_sign1` + `currency_sign2`, e.g. `"€"`, `"¥"`, `"NT$"`).
    pub prefix: String,
    /// Suffix symbol (`currency_sign3`, e.g. `" 円"`, `" zł"`, `" Kč"`).
    pub suffix: String,
}

/// What `uset g_currency "..."` in a profile config specifies: normally a 0-based integer index,
/// occasionally a currency code string.
#[derive(Clone, Debug, PartialEq, Eq)]
enum CurrencySpec {
    Index(u32),
    Code(String),
}

/// What each newer save says.
#[derive(Clone, Debug, Default, PartialEq)]
pub struct Player {
    pub garages: Garages,
    /// The player's profile plays on a map by HVT (Heavy Vehicles Turkey), which WestPlay doesn't allow.
    pub hvt_map: bool,
    /// The game's language (`tr_tr`…), from its config.
    pub language: Option<String>,
    /// The profile has the game's time zones on (Options › Gameplay › Time zones: "Only time" or "Full
    /// info"): the game's clock shows the time of the country the truck is in.
    pub time_zones: bool,
    /// The profile's units (Options › Regional settings): miles and mph (`true`), or kilometres and km/h;
    /// `None` when its options don't say.
    pub mph: Option<bool>,
    /// The profile's displayed currency index (`uset g_currency "<n>"`); `None` when not written.
    pub currency: Option<u32>,
    /// The active currency's code, exchange ratio, and prefix/suffix from `def/economy_data.sii`.
    pub currency_info: Option<GameCurrency>,
    /// In-game emails extracted from the save's `mail_ctrl` / `mail_def` units.
    pub mails: Vec<crate::mail::MailItem>,
}

/// The speakers of the parts of the truck the SDK names (`None`: not found in the save, or no part with any).
#[derive(Clone, Debug, PartialEq)]
pub struct PartSpeakers {
    pub truck: TruckInfo,
    pub speakers: Option<Vec<Speaker>>,
}

pub struct PlayerWatch {
    pub updates: Receiver<Player>,
    pub speakers: Receiver<PartSpeakers>,
    trucks: Sender<TruckInfo>,
}

impl PlayerWatch {
    /// The truck the player is in now (the SDK's), for its parts' speakers.
    pub fn truck(&self, truck: TruckInfo) {
        let _ = self.trucks.send(truck);
    }

    /// Watches the files of the game the plugin says it's in (`bridge`); before any game runs, ETS2's, and after
    /// one closes, the last one's.
    pub fn start(bridge: Arc<BridgeMapping>) -> Self {
        let (sender, updates) = mpsc::channel();
        let (speakers_sender, speakers) = mpsc::channel();
        let (trucks, truck_updates) = mpsc::channel::<TruckInfo>();
        let _ = std::thread::Builder::new().name("westplay-player".into()).spawn(move || {
            // The game's Documents folder, and for the mods a profile plays its Workshop folder and version (if
            // it's found): looked for again as the game played changes.
            let mut kind = Kind::Ets2;
            let mut documents = places::game_documents(kind);
            let mut game = game::find(kind).into_iter().next();
            let mut last: Option<(PathBuf, SystemTime, Vec<(PathBuf, SystemTime)>, Option<SystemTime>)> = None;
            // Cached `def/economy_data.sii` currency table for the current `(game_dir, mod_files)`.
            let mut economy_cache: Option<(PathBuf, Vec<PathBuf>, Vec<GameCurrency>)> = None;
            // Cached in-game mail templates and locale strings for `(game_dir, mod_files, language)`.
            let mut mail_assets_cache: Option<(
                PathBuf,
                Vec<PathBuf>,
                Option<String>,
                std::collections::HashMap<String, crate::mail::MailTemplate>,
                Option<locale::Strings>,
            )> = None;
            // The truck the player is in, the save's trucks and the profile's mods' files (in load order), and
            // what the parts' speakers were last found from.
            let mut truck: Option<TruckInfo> = None;
            let mut saved: Vec<SavedTruck> = Vec::new();
            let mut mod_files: Vec<PathBuf> = Vec::new();
            let mut found_from: Option<(TruckInfo, Option<SavedTruck>, Vec<PathBuf>)> = None;
            loop {
                if let Some(played) = Kind::of_bridge(bridge.bridge().plugin.game.load(Ordering::Acquire))
                    && played != kind
                {
                    kind = played;
                    documents = places::game_documents(kind);
                    game = game::find(kind).into_iter().next();
                    // Its saves, its trucks and its mods, from the start.
                    (last, economy_cache, mail_assets_cache, saved, mod_files, found_from) =
                        (None, None, None, Vec::new(), Vec::new(), None);
                    log!("player: {} ({:?})", kind.name(), documents.as_deref().map(Path::display));
                }
                // The newest save of the profile the game has selected (its log), else the newest of all: of the
                // Documents folder's profiles and the Steam account's signed in now (its Steam Cloud's).
                let userdata = places::steam_user();
                let latest = documents.as_deref().and_then(|dir| {
                    let selected = profiles::selected(dir);
                    let of_selected = selected.as_deref().and_then(|name| {
                        save::latest_of(dir, userdata.as_deref(), kind.steam_app(), |folder| {
                            profiles::name_from_folder(folder).as_deref() == Some(name)
                        })
                    });
                    of_selected.or_else(|| save::latest(dir, userdata.as_deref(), kind.steam_app()))
                });
                let stamped = latest.and_then(|path| Some((std::fs::metadata(&path).ok()?.modified().ok()?, path)));
                // The profile's options (`config.cfg` & `config_local.cfg`, including Steam Cloud local config)
                // are saved apart from its saves.
                let config_paths = stamped
                    .as_ref()
                    .map(|(_, path)| profile_configs(path, documents.as_deref()))
                    .unwrap_or_default();
                let options_stamp = stamped_configs(&config_paths);
                let global_config_path = documents.as_deref().map(|dir| dir.join("config.cfg"));
                let global_written =
                    global_config_path.as_deref().and_then(|file| std::fs::metadata(file).ok()?.modified().ok());
                if let Some((modified, path)) = stamped
                    && last.as_ref() != Some(&(path.clone(), modified, options_stamp.clone(), global_written))
                {
                    match read_units(&path) {
                        Ok(units) => {
                            let mods = save::profile_of(&path)
                                .and_then(|profile| read_units(&profile).ok())
                                .map(|units| save::active_mods(&units))
                                .unwrap_or_default();
                            let mod_dir = documents.as_deref().map(|dir| dir.join("mod")).unwrap_or_default();
                            let found: Vec<_> =
                                mods.iter().map(|listed| find_mod(kind, listed, game.as_ref(), &mod_dir)).collect();
                            // HVT's maps by their name, or (any name) by what's in them and who made them.
                            let hvt_map =
                                mods.iter().zip(&found).any(|(listed, m)| is_hvt_map(listed) || m.is_hvt_map());
                            saved = fitted::saved_trucks(&units);
                            mod_files = found.into_iter().filter_map(|m| m.files).collect();
                            let config_texts: Vec<String> = options_stamp
                                .iter()
                                .filter_map(|(file, _)| std::fs::read_to_string(file).ok())
                                .collect();
                            let global_text = global_config_path
                                .as_deref()
                                .and_then(|file| std::fs::read_to_string(file).ok());
                            let currency_spec = config_texts
                                .iter()
                                .find_map(|text| currency_spec(text))
                                .or_else(|| global_text.as_deref().and_then(currency_spec));
                            let economy_table = match game.as_ref() {
                                Some(installed) => {
                                    let needs_reload = match economy_cache.as_ref() {
                                        Some((dir, cached_mods, _)) => {
                                            dir != &installed.dir || cached_mods != &mod_files
                                        }
                                        None => true,
                                    };
                                    if needs_reload {
                                        let parsed = load_economy_currencies(&installed.dir, &mod_files);
                                        economy_cache = Some((installed.dir.clone(), mod_files.clone(), parsed));
                                    }
                                    economy_cache.as_ref().map(|(_, _, table)| table.as_slice()).unwrap_or(&[])
                                }
                                None => &[],
                            };
                            let currency_info = resolve_game_currency(economy_table, currency_spec.as_ref());
                            let currency_idx = currency_info
                                .as_ref()
                                .map(|info| info.index)
                                .or_else(|| match currency_spec {
                                    Some(CurrencySpec::Index(idx)) => Some(idx),
                                    _ => None,
                                });
                            if let Some(info) = &currency_info {
                                log!(
                                    "player: currency #{} {} (ratio {}, prefix {:?}, suffix {:?})",
                                    info.index,
                                    info.code,
                                    info.ratio,
                                    info.prefix,
                                    info.suffix
                                );
                            }
                            let language = global_text.as_deref().and_then(locale::game_language);
                            let mails = match game.as_ref() {
                                Some(installed) => {
                                    let needs_mail_assets = match mail_assets_cache.as_ref() {
                                        Some((dir, cached_mods, cached_lang, _, _)) => {
                                            dir != &installed.dir
                                                || cached_mods != &mod_files
                                                || cached_lang != &language
                                        }
                                        None => true,
                                    };
                                    if needs_mail_assets {
                                        let (templates, strings) = crate::mail::load_game_mail_assets(
                                            &installed.dir,
                                            &mod_files,
                                            language.as_deref(),
                                        );
                                        mail_assets_cache = Some((
                                            installed.dir.clone(),
                                            mod_files.clone(),
                                            language.clone(),
                                            templates,
                                            strings,
                                        ));
                                    }
                                    if let Some((_, _, _, templates, strings)) = mail_assets_cache.as_ref() {
                                        crate::mail::parse_game_mails(&units, templates, strings.as_ref(), language.as_deref())
                                    } else {
                                        crate::mail::parse_game_mails(&units, &std::collections::HashMap::new(), None, language.as_deref())
                                    }
                                }
                                None => crate::mail::parse_game_mails(&units, &std::collections::HashMap::new(), None, language.as_deref()),
                            };
                            let player = Player {
                                garages: save::garages(&units),
                                hvt_map,
                                language,
                                time_zones: config_texts
                                    .iter()
                                    .find(|text| text.contains("g_time_zones"))
                                    .is_some_and(|text| time_zones(text)),
                                mph: config_texts.iter().find_map(|text| mph(text)),
                                currency: currency_idx,
                                currency_info,
                                mails,
                            };
                            if sender.send(player).is_err() {
                                return;
                            }
                        }
                        Err(error) => log!("save {}: {error}", path.display()),
                    }
                    last = Some((path, modified, options_stamp, global_written));
                }
                // The speakers of the truck's parts, found again when the truck, its parts or the mods change.
                if let (Some(truck), Some(game)) = (truck, game.as_ref())
                    && speakers::by_parts(truck.id.as_str())
                {
                    let saved_truck = fitted::find(&saved, &truck).cloned();
                    let from = (truck, saved_truck, mod_files.clone());
                    if found_from.as_ref() != Some(&from) {
                        let speakers = part_speakers(&truck, from.1.as_ref(), &game.dir, &mod_files);
                        found_from = Some(from);
                        if speakers_sender.send(PartSpeakers { truck, speakers }).is_err() {
                            return;
                        }
                    }
                }
                // Then the next truck, or a while.
                match truck_updates.recv_timeout(CHECK_EVERY) {
                    Ok(first) => truck = Some(truck_updates.try_iter().last().unwrap_or(first)),
                    Err(RecvTimeoutError::Timeout) => {}
                    Err(RecvTimeoutError::Disconnected) => return,
                }
            }
        });
        Self { updates, speakers, trucks }
    }
}

/// The speakers of `truck`'s parts as `saved` (the save's of it) has them, read from the game in `game_dir` and the
/// mods' `mod_files`; `None` (said in the log) if it isn't in the save or none of its parts has speakers.
fn part_speakers(
    truck: &TruckInfo,
    saved: Option<&SavedTruck>,
    game_dir: &Path,
    mod_files: &[PathBuf],
) -> Option<Vec<Speaker>> {
    let name = format!("{} ({})", truck.id.as_str(), truck.plate.as_str());
    let Some(saved) = saved else {
        log!("speakers: {name} isn't in the save yet");
        return None;
    };
    let started = Instant::now();
    let found =
        fitted::mount(game_dir, mod_files, &saved.model).and_then(|files| fitted::speakers(&files, saved, truck.head));
    let took = started.elapsed().as_secs_f32();
    match found {
        Ok(Some(fitted)) => {
            log!(
                "speakers: {name}, {} from its parts in {took:.1} s: {}",
                fitted.speakers.len(),
                fitted.parts.join(", ")
            );
            Some(fitted.speakers)
        }
        Ok(None) => {
            log!("speakers: {name}: none of its parts has speakers known ({took:.1} s)");
            None
        }
        Err(error) => {
            log!("speakers: {name}: its parts couldn't be read: {error}");
            None
        }
    }
}

fn read_units(path: &Path) -> Result<Vec<westplay_mapdata::sii::Unit>, String> {
    let data = std::fs::read(path).map_err(|e| e.to_string())?;
    save::read(&data).map_err(|e| e.to_string())
}

/// The options file of a save's profile (`profiles/<profile>/config.cfg`).
fn profile_config(save: &Path) -> Option<PathBuf> {
    Some(save::profile_of(save)?.parent()?.join("config.cfg"))
}

/// All candidate profile config files (`config.cfg` and `config_local.cfg`, including Steam Cloud's
/// local mirror under `Documents/<Game>/steam_profiles/<hex>/`).
fn profile_configs(save: &Path, documents: Option<&Path>) -> Vec<PathBuf> {
    let Some(primary) = profile_config(save) else {
        return Vec::new();
    };
    let Some(profile_dir) = primary.parent() else {
        return Vec::new();
    };
    let mut out = Vec::new();
    let mut seen = HashSet::new();
    let mut push = |path: PathBuf| {
        if seen.insert(path.clone()) {
            out.push(path);
        }
    };
    push(primary.clone());
    push(profile_dir.join("config_local.cfg"));
    if let (Some(doc), Some(folder)) = (documents, profile_dir.file_name()) {
        for root in ["steam_profiles", "profiles"] {
            let dir = doc.join(root).join(folder);
            push(dir.join("config_local.cfg"));
            push(dir.join("config.cfg"));
        }
    }
    out
}

/// Existing candidate config files sorted newest-modified first so whichever file the game last
/// wrote (`config.cfg` vs `config_local.cfg`) takes precedence.
fn stamped_configs(paths: &[PathBuf]) -> Vec<(PathBuf, SystemTime)> {
    let mut stamped: Vec<(PathBuf, SystemTime)> = paths
        .iter()
        .filter_map(|path| Some((path.clone(), std::fs::metadata(path).ok()?.modified().ok()?)))
        .collect();
    stamped.sort_by(|a, b| b.1.cmp(&a.1).then_with(|| a.0.cmp(&b.0)));
    stamped
}

/// Whether a profile's options (its `config.cfg`) are in miles: `uset g_mph "1"` (the game's UK and USA regional
/// profiles: def/regional_settings), `"0"` kilometres (Europe's); `None` when not written.
fn mph(config: &str) -> Option<bool> {
    config.lines().find_map(|line| {
        let mut words = line.split_whitespace();
        (words.next() == Some("uset") && words.next() == Some("g_mph"))
            .then(|| words.next().map(|value| value.trim_matches('"') == "1"))
            .flatten()
    })
}

/// Whether a profile's options (its `config.cfg`) have the game's time zones on: `uset g_time_zones "1"`
/// ("Only time") or `"2"` ("Full info"); `"0"`, or none written, is off.
fn time_zones(config: &str) -> bool {
    config.lines().any(|line| {
        let mut words = line.split_whitespace();
        words.next() == Some("uset")
            && words.next() == Some("g_time_zones")
            && words.next().is_some_and(|value| !matches!(value.trim_matches('"'), "" | "0"))
    })
}

/// The profile's displayed currency setting (`uset g_currency "0"` for index 0, `"13"` for index 13,
/// or a code like `"JPY"`).
fn currency_spec(config: &str) -> Option<CurrencySpec> {
    config.lines().find_map(|line| {
        let mut words = line.split_whitespace();
        if words.next() != Some("uset") || words.next() != Some("g_currency") {
            return None;
        }
        let raw = words.next()?.trim_matches('"').trim();
        if raw.is_empty() {
            return None;
        }
        if let Ok(idx) = raw.parse::<u32>() {
            Some(CurrencySpec::Index(idx))
        } else {
            Some(CurrencySpec::Code(raw.to_ascii_uppercase()))
        }
    })
}

/// Loads `def/economy_data.sii` from the game's `def.scs` overlaid by any active mods that touch
/// `def/economy_data*`, returning every currency defined in exact index order.
fn load_economy_currencies(game_dir: &Path, mod_files: &[PathBuf]) -> Vec<GameCurrency> {
    let mut mounts = Vec::new();
    for base in ["def", "base_cfg"] {
        let scs = game_dir.join(format!("{base}.scs"));
        if scs.is_file() {
            if let Ok(archive) = Archive::open(&scs) {
                mounts.push(Mount::Archive(archive));
            }
        } else if game_dir.join(base).is_dir() {
            mounts.push(Mount::Folder(game_dir.join(base)));
        }
    }
    for path in mod_files {
        if path.is_dir() {
            let def_dir = path.join("def");
            let touches_economy = def_dir.join("economy_data.sii").is_file()
                || std::fs::read_dir(&def_dir).ok().into_iter().flatten().flatten().any(|entry| {
                    entry.file_name().to_str().is_some_and(|n| n.to_ascii_lowercase().starts_with("economy_data"))
                });
            if touches_economy {
                mounts.push(Mount::Folder(path.clone()));
            }
            continue;
        }
        let Ok(archive) = Archive::open(path) else { continue };
        let touches_economy = archive.contains("def/economy_data.sii")
            || archive.list("def").ok().flatten().is_some_and(|listing| {
                listing.files.iter().any(|n| n.to_ascii_lowercase().starts_with("economy_data"))
            });
        if touches_economy {
            mounts.push(Mount::Archive(archive));
        }
    }
    if mounts.is_empty() {
        return Vec::new();
    }
    let files = GameFiles::new(mounts);
    match sii::read_units(&files, "def/economy_data.sii") {
        Ok(units) => parse_economy_currencies(&units),
        Err(error) => {
            log!("player: couldn't read def/economy_data.sii: {error}");
            Vec::new()
        }
    }
}

/// Parses `currency_code`, `currency_ratio`, `currency_sign1..3` arrays from `economy_data` units.
fn parse_economy_currencies(units: &[Unit]) -> Vec<GameCurrency> {
    let Some(economy) = units.iter().find(|u| u.class == "economy_data") else {
        return Vec::new();
    };
    let codes: Vec<&str> = economy.all("currency_code").collect();
    let ratios: Vec<&str> = economy.all("currency_ratio").collect();
    let sign1: Vec<&str> = economy.all("currency_sign1").collect();
    let sign2: Vec<&str> = economy.all("currency_sign2").collect();
    let sign3: Vec<&str> = economy.all("currency_sign3").collect();
    codes
        .into_iter()
        .enumerate()
        .map(|(i, code)| {
            let ratio = ratios
                .get(i)
                .and_then(|v| v.trim().parse::<f64>().ok())
                .filter(|r| r.is_finite() && *r > 0.0)
                .unwrap_or(1.0);
            let s1 = sign1.get(i).copied().unwrap_or("");
            let s2 = sign2.get(i).copied().unwrap_or("");
            let s3 = sign3.get(i).copied().unwrap_or("");
            GameCurrency {
                index: i as u32,
                code: code.trim().to_ascii_uppercase(),
                ratio,
                prefix: format!("{s1}{s2}"),
                suffix: s3.to_owned(),
            }
        })
        .collect()
}

fn resolve_game_currency(table: &[GameCurrency], spec: Option<&CurrencySpec>) -> Option<GameCurrency> {
    if table.is_empty() {
        return None;
    }
    match spec {
        Some(CurrencySpec::Index(idx)) => table.get(*idx as usize).or_else(|| table.first()).cloned(),
        Some(CurrencySpec::Code(code)) => table.iter().find(|c| c.code.eq_ignore_ascii_case(code)).cloned(),
        None => table.first().cloned(),
    }
}

#[cfg(test)]
mod tests {
    use std::path::{Path, PathBuf};

    use super::{CurrencySpec, GameCurrency};

    #[test]
    fn reads_the_profiles_currency_setting() {
        assert_eq!(super::currency_spec("uset g_currency \"3\"\n"), Some(CurrencySpec::Index(3)));
        assert_eq!(super::currency_spec("uset g_currency \"13\"\r\n"), Some(CurrencySpec::Index(13)));
        assert_eq!(super::currency_spec("uset g_currency \"JPY\"\n"), Some(CurrencySpec::Code("JPY".into())));
        assert_eq!(super::currency_spec("uset g_mph \"1\"\n"), None);
    }

    #[test]
    fn parses_economy_data_currencies_including_mods_and_utf8_signs() {
        let text = r#"
SiiNunit
{
economy_data : economy.data.storage
{
    currency_code[]: "EUR"
    currency_ratio[]: 1
    currency_sign1[]: ""
    currency_sign2[]: "\xe2\x82\xac"
    currency_sign3[]: ""

    currency_code[]: "JPY"
    currency_ratio[]: 160.0
    currency_sign1[]: ""
    currency_sign2[]: "\xc2\xa5"
    currency_sign3[]: ""

    currency_code[]: "TWD"
    currency_ratio[]: 35
    currency_sign1[]: ""
    currency_sign2[]: "NT$"
    currency_sign3[]: ""
}
}
"#;
        let units = westplay_mapdata::sii::parse(text);
        let table = super::parse_economy_currencies(&units);
        assert_eq!(
            table,
            vec![
                GameCurrency { index: 0, code: "EUR".into(), ratio: 1.0, prefix: "€".into(), suffix: "".into() },
                GameCurrency { index: 1, code: "JPY".into(), ratio: 160.0, prefix: "¥".into(), suffix: "".into() },
                GameCurrency { index: 2, code: "TWD".into(), ratio: 35.0, prefix: "NT$".into(), suffix: "".into() },
            ]
        );
        assert_eq!(
            super::resolve_game_currency(&table, Some(&CurrencySpec::Index(1))).map(|c| c.code),
            Some("JPY".into())
        );
        assert_eq!(
            super::resolve_game_currency(&table, Some(&CurrencySpec::Code("TWD".into()))).map(|c| c.ratio),
            Some(35.0)
        );
        assert_eq!(super::resolve_game_currency(&table, None).map(|c| c.code), Some("EUR".into()));
    }

    #[test]
    fn reads_whether_the_profile_is_in_miles() {
        assert_eq!(super::mph("uset g_hud_speed_limit \"1\"
uset g_mph \"1\"
"), Some(true));
        assert_eq!(super::mph("uset g_mph \"0\"
"), Some(false));
        assert_eq!(super::mph("uset g_mpg \"2\"
uset g_lang_init \"tr_tr\"
"), None);
    }

    #[test]
    fn reads_whether_the_profile_has_time_zones_on() {
        assert!(!super::time_zones("uset g_hud_speed_limit \"1\"\nuset g_time_zones \"0\"\n"));
        assert!(super::time_zones("uset g_time_zones \"1\"\r\n"));
        assert!(super::time_zones("uset g_heavy_cargo_popup \"1\"\nuset g_time_zones \"2\"\n"));
        assert!(!super::time_zones("uset g_lang_init \"tr_tr\"\n"));
    }

    #[test]
    fn finds_the_options_of_a_saves_profile() {
        assert_eq!(
            super::profile_config(Path::new("profiles/57/save/autosave/game.sii")),
            Some(PathBuf::from("profiles/57/config.cfg"))
        );
    }
}
