//! Messages backend: in-game ETS2 / ATS emails (parsed from `game.sii` via `westplay-mapdata`) plus
//! an optional, strictly read-only IMAP4rev1 real-inbox reader over Windows native `schannel` TLS.
//!
//! Security & privacy guarantees:
//! - App passwords are encrypted at rest with Windows DPAPI (`CryptProtectData` / `CryptUnprotectData`,
//!   scoped to the current Windows user, `CRYPTPROTECT_UI_FORBIDDEN`) and never stored in plaintext.
//! - Direct TLS connection from the user's PC to their own IMAP server (no third-party relay).
//! - Always opens the mailbox with `EXAMINE INBOX` and fetches with `BODY.PEEK[...]` so remote
//!   read/unread (`\Seen`) flags are never modified and no messages are ever deleted.
//! - When no IMAP account is configured, the IMAP poller stays completely idle with zero network calls.

use std::collections::{HashMap, HashSet};
use std::io::{BufRead, BufReader, Read, Write};
use std::net::{TcpStream, ToSocketAddrs};
use std::path::{Path, PathBuf};
use std::sync::Arc;
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::mpsc::{self, Receiver, RecvTimeoutError, Sender};
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};

use schannel::schannel_cred::{Direction, SchannelCred};
use schannel::tls_stream;
use serde::{Deserialize, Serialize};
use westplay_mapdata::archive::Archive;
use westplay_mapdata::files::{GameFiles, Mount};
use westplay_mapdata::locale;
use westplay_mapdata::sii::{self, Unit};
use windows::Win32::Foundation::{HLOCAL, LocalFree};
use windows::Win32::Security::Cryptography::{CRYPT_INTEGER_BLOB, CryptProtectData, CryptUnprotectData};
use windows::core::PCWSTR;

/// Win32 `CRYPTPROTECT_UI_FORBIDDEN` (`0x1`): never pop up interactive Windows credential dialogs.
const DPAPI_UI_FORBIDDEN: u32 = 0x01;
/// How often the background worker refreshes the IMAP inbox when configured.
const IMAP_POLL_EVERY: Duration = Duration::from_secs(120);
/// Maximum number of recent IMAP messages fetched per poll.
const IMAP_FETCH_LIMIT: usize = 20;
/// Maximum number of in-game emails forwarded to the cab.
const GAME_MAIL_LIMIT: usize = 30;
/// TCP connect and I/O timeouts for IMAP.
const IMAP_CONNECT_TIMEOUT: Duration = Duration::from_secs(10);
const IMAP_IO_TIMEOUT: Duration = Duration::from_secs(15);
/// Storage filename inside MarkPlay's local data directory.
const ACCOUNT_FILE: &str = "mail-account.json";

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum MailSource {
    Game,
    Imap,
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MailItem {
    pub id: String,
    pub source: MailSource,
    pub sender: String,
    pub subject: String,
    pub body: String,
    pub preview: String,
    pub date: String,
    pub timestamp: i64,
    pub unread: bool,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub images: Vec<String>,
}

#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MailSnapshot {
    pub game: Vec<MailItem>,
    pub imap: Vec<MailItem>,
    pub imap_configured: bool,
    pub imap_email: Option<String>,
    pub imap_error: Option<String>,
    pub imap_updated_at: Option<i64>,
}

/// Public (password-free) IMAP account info returned to the companion window.
#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ImapAccountPublic {
    pub configured: bool,
    pub host: String,
    pub port: u16,
    pub email: String,
}

/// Companion input when saving or testing an IMAP account.
#[derive(Clone, Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ImapAccountInput {
    pub host: String,
    pub port: u16,
    pub email: String,
    #[serde(default)]
    pub password: Option<String>,
}

/// Cabin page commands for Messages (`PageMessage::Mail`).
#[derive(Clone, Debug, PartialEq, Eq, Deserialize)]
#[serde(tag = "action", rename_all = "camelCase")]
pub enum Command {
    Refresh,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct StoredImapAccount {
    host: String,
    port: u16,
    email: String,
    secret_hex: String,
}

struct DecryptedImapAccount {
    host: String,
    port: u16,
    email: String,
    password: String,
}

/// Builds the JSON host message pushed to the cabin WebView.
pub fn mail_message(snapshot: &MailSnapshot) -> String {
    serde_json::json!({ "type": "mail", "snapshot": snapshot }).to_string()
}

// -------------------------------------------------------------------------------------------------
// Windows DPAPI credential storage
// -------------------------------------------------------------------------------------------------

fn dpapi_encrypt(plaintext: &[u8]) -> Result<Vec<u8>, String> {
    let data_in = CRYPT_INTEGER_BLOB {
        cbData: u32::try_from(plaintext.len()).map_err(|_| "secret too large".to_string())?,
        pbData: plaintext.as_ptr() as *mut u8,
    };
    let mut data_out = CRYPT_INTEGER_BLOB::default();
    // SAFETY: `data_in` points to valid `plaintext` bytes for the duration of the call; `data_out`
    // is a valid stack struct that `CryptProtectData` populates with a `LocalAlloc` buffer.
    unsafe {
        CryptProtectData(&data_in, PCWSTR::null(), None, None, None, DPAPI_UI_FORBIDDEN, &mut data_out)
            .map_err(|e| format!("DPAPI encrypt failed: {e}"))?;
        if data_out.pbData.is_null() {
            return Ok(Vec::new());
        }
        let bytes = std::slice::from_raw_parts(data_out.pbData, data_out.cbData as usize).to_vec();
        let _ = LocalFree(Some(HLOCAL(data_out.pbData as *mut core::ffi::c_void)));
        Ok(bytes)
    }
}

fn dpapi_decrypt(ciphertext: &[u8]) -> Result<Vec<u8>, String> {
    if ciphertext.is_empty() {
        return Ok(Vec::new());
    }
    let data_in = CRYPT_INTEGER_BLOB {
        cbData: u32::try_from(ciphertext.len()).map_err(|_| "ciphertext too large".to_string())?,
        pbData: ciphertext.as_ptr() as *mut u8,
    };
    let mut data_out = CRYPT_INTEGER_BLOB::default();
    // SAFETY: `data_in` points to valid `ciphertext` bytes for the duration of the call; `data_out`
    // receives a `LocalAlloc` buffer which we copy and immediately free with `LocalFree`.
    unsafe {
        CryptUnprotectData(&data_in, None, None, None, None, DPAPI_UI_FORBIDDEN, &mut data_out)
            .map_err(|e| format!("DPAPI decrypt failed: {e}"))?;
        if data_out.pbData.is_null() {
            return Ok(Vec::new());
        }
        let bytes = std::slice::from_raw_parts(data_out.pbData, data_out.cbData as usize).to_vec();
        let _ = LocalFree(Some(HLOCAL(data_out.pbData as *mut core::ffi::c_void)));
        Ok(bytes)
    }
}

fn hex_encode(bytes: &[u8]) -> String {
    const HEX: &[u8; 16] = b"0123456789abcdef";
    let mut out = String::with_capacity(bytes.len() * 2);
    for &b in bytes {
        out.push(HEX[(b >> 4) as usize] as char);
        out.push(HEX[(b & 0x0f) as usize] as char);
    }
    out
}

fn hex_decode(hex: &str) -> Result<Vec<u8>, String> {
    let bytes = hex.as_bytes();
    if bytes.len() % 2 != 0 {
        return Err("invalid hex length".into());
    }
    let mut out = Vec::with_capacity(bytes.len() / 2);
    for pair in bytes.chunks_exact(2) {
        let hi = (pair[0] as char).to_digit(16).ok_or_else(|| "invalid hex".to_string())?;
        let lo = (pair[1] as char).to_digit(16).ok_or_else(|| "invalid hex".to_string())?;
        out.push(((hi << 4) | lo) as u8);
    }
    Ok(out)
}

fn account_path(data_dir: &Path) -> PathBuf {
    data_dir.join(ACCOUNT_FILE)
}

fn load_stored_account(data_dir: &Path) -> Option<StoredImapAccount> {
    let text = std::fs::read_to_string(account_path(data_dir)).ok()?;
    serde_json::from_str(&text).ok()
}

fn load_decrypted_account(data_dir: &Path) -> Result<Option<DecryptedImapAccount>, String> {
    let Some(stored) = load_stored_account(data_dir) else {
        return Ok(None);
    };
    let cipher = hex_decode(&stored.secret_hex)?;
    let plain = dpapi_decrypt(&cipher)?;
    let password = String::from_utf8(plain).map_err(|_| "stored password is not valid UTF-8".to_string())?;
    Ok(Some(DecryptedImapAccount { host: stored.host, port: stored.port, email: stored.email, password }))
}

/// Returns non-sensitive IMAP account metadata for display in the companion window.
pub fn public_account_info(data_dir: &Path) -> ImapAccountPublic {
    match load_stored_account(data_dir) {
        Some(stored) => ImapAccountPublic {
            configured: !stored.host.is_empty() && !stored.email.is_empty() && !stored.secret_hex.is_empty(),
            host: stored.host,
            port: stored.port,
            email: stored.email,
        },
        None => ImapAccountPublic { configured: false, host: String::new(), port: 993, email: String::new() },
    }
}

fn normalize_input(input: &ImapAccountInput) -> Result<(String, u16, String), String> {
    let host = input.host.trim().to_string();
    let email = input.email.trim().to_string();
    let port = if input.port == 0 { 993 } else { input.port };
    if host.is_empty() || host.contains(char::is_whitespace) {
        return Err("IMAP server host is required".into());
    }
    if email.is_empty() || !email.contains('@') {
        return Err("A valid email address is required".into());
    }
    Ok((host, port, email))
}

/// Saves the IMAP account, encrypting the app password with Windows DPAPI.
/// If `input.password` is empty/None and an existing stored secret is present, keeps the existing secret.
pub fn save_imap_account(data_dir: &Path, input: &ImapAccountInput) -> Result<ImapAccountPublic, String> {
    let (host, port, email) = normalize_input(input)?;
    let provided_password = input.password.as_deref().map(str::trim).filter(|p| !p.is_empty());
    let secret_hex = match provided_password {
        Some(pass) => {
            // Strip spaces commonly copied from Google's 4×4 app password display ("xxxx xxxx xxxx xxxx").
            let clean: String = pass.chars().filter(|c| !c.is_whitespace()).collect();
            let encrypted = dpapi_encrypt(clean.as_bytes())?;
            hex_encode(&encrypted)
        }
        None => match load_stored_account(data_dir) {
            Some(existing) if !existing.secret_hex.is_empty() => existing.secret_hex,
            _ => return Err("App password is required".into()),
        },
    };
    let stored = StoredImapAccount { host: host.clone(), port, email: email.clone(), secret_hex };
    std::fs::create_dir_all(data_dir).map_err(|e| format!("Failed to create data directory: {e}"))?;
    let path = account_path(data_dir);
    let partial = path.with_extension("json.partial");
    let json = serde_json::to_string_pretty(&stored).map_err(|e| e.to_string())?;
    std::fs::write(&partial, json).map_err(|e| format!("Failed to write account file: {e}"))?;
    std::fs::rename(&partial, &path).map_err(|e| format!("Failed to save account file: {e}"))?;
    Ok(ImapAccountPublic { configured: true, host, port, email })
}

/// Removes the stored IMAP credentials from disk.
pub fn clear_imap_account(data_dir: &Path) -> Result<(), String> {
    let path = account_path(data_dir);
    match std::fs::remove_file(&path) {
        Ok(()) => Ok(()),
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(()),
        Err(e) => Err(format!("Failed to clear credentials: {e}")),
    }
}

/// Tests an IMAP connection strictly read-only (`EXAMINE INBOX`) using either the supplied password
/// or the already-stored DPAPI secret. Returns the number of messages in `INBOX`.
pub fn test_imap_account(data_dir: &Path, input: &ImapAccountInput) -> Result<usize, String> {
    let (host, port, email) = normalize_input(input)?;
    let password = match input.password.as_deref().map(str::trim).filter(|p| !p.is_empty()) {
        Some(pass) => pass.chars().filter(|c| !c.is_whitespace()).collect(),
        None => load_decrypted_account(data_dir)?
            .map(|a| a.password)
            .ok_or_else(|| "App password is required".to_string())?,
    };
    test_imap_connection(&host, port, &email, &password)
}

// -------------------------------------------------------------------------------------------------
// In-game ETS2 / ATS save email parser (`mail_ctrl` + `mail_def`)
// -------------------------------------------------------------------------------------------------

/// A localized mail template loaded from the game's `def/mail*.sii`.
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct MailTemplate {
    pub sender: String,
    pub subject: String,
    pub body: String,
}

/// Loads `mail_text` templates from `def.scs`, all `dlc_*.scs`, and active mods, plus locale strings.
pub fn load_game_mail_assets(
    game_dir: &Path,
    mod_files: &[PathBuf],
    language: Option<&str>,
) -> (HashMap<String, MailTemplate>, Option<locale::Strings>) {
    let mut mounts = Vec::new();
    for name in ["base_cfg.scs", "core.scs", "def.scs", "locale.scs"] {
        let path = game_dir.join(name);
        if let Ok(archive) = Archive::open(&path) {
            mounts.push(Mount::Archive(archive));
        }
    }
    if let Ok(entries) = std::fs::read_dir(game_dir) {
        let mut dlcs: Vec<PathBuf> = entries
            .flatten()
            .map(|e| e.path())
            .filter(|p| {
                p.is_file()
                    && p.file_name()
                        .and_then(|n| n.to_str())
                        .is_some_and(|n| n.starts_with("dlc_") && n.ends_with(".scs"))
            })
            .collect();
        dlcs.sort();
        for dlc in dlcs {
            if let Ok(archive) = Archive::open(&dlc) {
                mounts.push(Mount::Archive(archive));
            }
        }
    }
    for mod_path in mod_files {
        if mod_path.is_dir() {
            mounts.push(Mount::Folder(mod_path.clone()));
        } else if let Ok(archive) = Archive::open(mod_path) {
            mounts.push(Mount::Archive(archive));
        }
    }
    let files = GameFiles::new(mounts);
    let mut templates = HashMap::new();
    let mut collect_units = |units: Vec<Unit>| {
        for unit in units {
            let sender = unit
                .get("sender")
                .or_else(|| unit.get("from"))
                .or_else(|| unit.get("author"))
                .unwrap_or("")
                .to_string();
            let subject = unit
                .get("subject")
                .or_else(|| unit.get("title"))
                .or_else(|| unit.get("caption"))
                .unwrap_or("")
                .to_string();
            let body = collect_unit_body(&unit);
            if !sender.is_empty() || !subject.is_empty() || !body.is_empty() {
                let tpl = MailTemplate { sender, subject, body };
                if let Some(stripped) = unit.name.strip_prefix('.') {
                    templates.insert(stripped.to_string(), tpl.clone());
                }
                templates.insert(unit.name.clone(), tpl);
            }
        }
    };
    for base in ["mail", "mail_text", "mail_data", "mail_ctrl"] {
        if let Ok(units) = sii::read_family(&files, "/def", base) {
            collect_units(units);
        }
    }
    for dir in ["/def/mail", "/def/mail_text"] {
        if let Ok(entries) = files.list(dir) {
            for name in entries {
                if name.ends_with(".sii")
                    && let Ok(units) = sii::read_units(&files, &format!("{dir}/{name}"))
                {
                    collect_units(units);
                }
            }
        }
    }
    let lang = language.unwrap_or("en_us");
    let strings = load_locale_strings(&files, lang).or_else(|| load_locale_strings(&files, "en_us"));
    (templates, strings)
}

fn collect_unit_body(unit: &Unit) -> String {
    for key in ["body", "text", "message"] {
        let parts: Vec<&str> = unit
            .all(key)
            .filter(|v| {
                let t = v.trim();
                !t.is_empty() && !t.chars().all(|c| c.is_ascii_digit())
            })
            .collect();
        if !parts.is_empty() {
            return parts.join("\n");
        }
    }
    String::new()
}

fn load_locale_strings(files: &GameFiles, lang: &str) -> Option<locale::Strings> {
    let mut pairs: HashMap<String, String> = HashMap::new();
    let dir = format!("/locale/{lang}");
    for base in ["local", "local_module"] {
        if let Ok(units) = sii::read_family(files, &dir, base) {
            for unit in units {
                for (k, v) in unit.all("key").zip(unit.all("val")) {
                    pairs.insert(k.to_owned(), v.to_owned());
                }
            }
        }
    }
    if pairs.is_empty() {
        locale::Strings::load(files, lang).ok().filter(|s| !s.is_empty())
    } else {
        Some(pairs.into_iter().collect())
    }
}

/// Parses ETS2 / ATS `mail_ctrl` & `mail_def` units from decrypted `game.sii` units.
pub fn parse_game_mails(
    units: &[Unit],
    templates: &HashMap<String, MailTemplate>,
    strings: Option<&locale::Strings>,
    language: Option<&str>,
) -> Vec<MailItem> {
    let mut defs_by_name: HashMap<&str, &Unit> = HashMap::new();
    let mut all_defs: Vec<&Unit> = Vec::new();
    let mut inbox_refs: Vec<&str> = Vec::new();

    for unit in units {
        if unit.class == "mail_def" {
            defs_by_name.insert(unit.name.as_str(), unit);
            all_defs.push(unit);
        } else if unit.class == "mail_ctrl" {
            for entry in unit.all("inbox") {
                if !entry.is_empty() && entry != "null" {
                    inbox_refs.push(entry);
                }
            }
        }
    }

    let mut ordered_defs: Vec<&Unit> = Vec::new();
    let mut seen: HashSet<&str> = HashSet::new();
    for name in inbox_refs {
        if let Some(&unit) = defs_by_name.get(name)
            && seen.insert(unit.name.as_str())
        {
            ordered_defs.push(unit);
        }
    }
    if ordered_defs.is_empty() {
        for unit in all_defs {
            if seen.insert(unit.name.as_str()) {
                ordered_defs.push(unit);
            }
        }
    }

    let mut items: Vec<MailItem> = ordered_defs
        .into_iter()
        .enumerate()
        .map(|(idx, unit)| build_game_mail_item(unit, idx, templates, strings, language))
        .collect();

    // Newest messages (highest numeric id) first.
    items.sort_by(|a, b| b.timestamp.cmp(&a.timestamp).then_with(|| b.id.cmp(&a.id)));
    items.truncate(GAME_MAIL_LIMIT);
    items
}

fn build_game_mail_item(
    unit: &Unit,
    fallback_idx: usize,
    templates: &HashMap<String, MailTemplate>,
    strings: Option<&locale::Strings>,
    language: Option<&str>,
) -> MailItem {
    let raw_id = unit.get("id").unwrap_or("").trim();
    let numeric_id = raw_id.parse::<i64>().unwrap_or(fallback_idx as i64 + 1);
    let mail_ref = unit.get("mail_text_ref").unwrap_or("").trim();
    let read = matches!(unit.get("read").map(str::trim), Some("true" | "1"));

    let keys: Vec<&str> = unit.all("param_keys").collect();
    let values: Vec<String> = unit.all("param_values").map(|v| resolve_scs_tokens(v, strings)).collect();

    let builtin = builtin_game_mail_template(mail_ref, language);
    let template = templates
        .get(mail_ref)
        .or_else(|| mail_ref.strip_prefix("mailtext.").and_then(|k| templates.get(k)))
        .or(builtin.as_ref());
    let mut sender = unit
        .get("sender")
        .or_else(|| template.map(|t| t.sender.as_str()))
        .unwrap_or("")
        .to_string();
    let mut subject = unit
        .get("subject")
        .or_else(|| template.map(|t| t.subject.as_str()))
        .unwrap_or("")
        .to_string();
    let mut body = unit
        .get("body")
        .or_else(|| unit.get("text"))
        .or_else(|| template.map(|t| t.body.as_str()))
        .unwrap_or("")
        .to_string();

    sender = substitute_params(&resolve_scs_tokens(&sender, strings), &keys, &values);
    subject = substitute_params(&resolve_scs_tokens(&subject, strings), &keys, &values);
    body = substitute_params(&resolve_scs_tokens(&body, strings), &keys, &values);

    sender = strip_scs_markup(&sender).trim().to_string();
    subject = strip_scs_markup(&subject).trim().to_string();
    body = strip_scs_markup(&body).trim().to_string();

    if sender.is_empty() {
        sender = infer_game_sender(mail_ref, language);
    }
    if subject.is_empty() {
        subject = prettify_mail_ref(mail_ref, numeric_id);
    }
    if body.is_empty() {
        let non_empty: Vec<String> = values.iter().map(|v| v.trim().to_string()).filter(|v| !v.is_empty()).collect();
        if !non_empty.is_empty() {
            body = non_empty.join(" · ");
        } else {
            body = subject.clone();
        }
    }

    let preview = make_preview(&body, 140);
    MailItem {
        id: format!("game:{}:{}", unit.name, numeric_id),
        source: MailSource::Game,
        sender,
        subject,
        body,
        preview,
        date: format!("#{numeric_id}"),
        timestamp: numeric_id,
        unread: !read,
        images: Vec::new(),
    }
}

/// Built-in localized fallback templates for standard ETS2 / ATS career emails when `.sii` templates
/// are packaged in binary/localized-only game modules.
fn builtin_game_mail_template(mail_ref: &str, language: Option<&str>) -> Option<MailTemplate> {
    let lang = language.unwrap_or("en_us").to_ascii_lowercase();
    let zh_tw = lang.starts_with("zh_tw") || lang.starts_with("zh-tw") || lang.starts_with("zh_hk");
    let zh_cn = !zh_tw && lang.starts_with("zh");
    let ja = lang.starts_with("ja");
    let key = mail_ref.to_ascii_lowercase();

    let make = |s: &str, subj: &str, body: &str| {
        Some(MailTemplate { sender: s.into(), subject: subj.into(), body: body.into() })
    };

    if key.contains("ovs.upd_routes") || key.contains("ovs_upd_routes") {
        return if zh_tw {
            make(
                "特種運輸部門",
                "特種運輸新路線開放通知",
                "全新的特種運輸（Special Transport）護送路線已開放，歡迎前往工作市場承接超重／超寬貨物任務。\n$CITIES$",
            )
        } else if zh_cn {
            make(
                "特种运输部门",
                "特种运输新路线开放通知",
                "全新的特种运输（Special Transport）护送路线已开放，欢迎前往工作市场承接超重／超宽货物任务。\n$CITIES$",
            )
        } else if ja {
            make(
                "特殊輸送部門",
                "特殊輸送の新ルート開放のお知らせ",
                "新しい特殊輸送（Special Transport）ルートが開放されました。ジョブマーケットから確認できます。\n$CITIES$",
            )
        } else {
            make(
                "Special Transport",
                "New Special Transport Routes Available",
                "New Special Transport escort routes are now available in the Job Market.\n$CITIES$",
            )
        };
    }
    if key.contains("real_estate") {
        return if zh_tw {
            make(
                "車庫房地產仲介",
                "線上購買車庫服務已開啟",
                "恭喜您的公司不斷壯大！您現在可以直接透過線上購買各地車庫，無須親自開車前往即可擴充車隊規模。",
            )
        } else if zh_cn {
            make(
                "车库房地产中介",
                "在线购买车库服务已开启",
                "恭喜您的公司不断壮大！您现在可以直接在线购买各地车库，无需亲自驾车前往即可扩充车队规模。",
            )
        } else if ja {
            make(
                "ガレージ不動産",
                "オンラインでのガレージ購入が可能になりました",
                "会社の成長おめでとうございます！オンラインから直接各地のガレージを購入できるようになりました。",
            )
        } else {
            make(
                "Real Estate Agency",
                "Online Garage Purchase Unlocked",
                "Congratulations on expanding your company! You can now purchase garages online directly from the Garage Manager.",
            )
        };
    }
    if key.contains("bank.credit") {
        return if zh_tw {
            make(
                "商業銀行",
                "銀行貸款額度提升通知",
                "感謝您的良好信用紀錄！本行已為您提高最高貸款額度，目前可申請最高 $AMOUNT$ 的營業貸款，隨時可於銀行介面辦理。",
            )
        } else if zh_cn {
            make(
                "商业银行",
                "银行贷款额度提升通知",
                "感谢您的良好信用记录！本行已为您提高最高贷款额度，目前可申请最高 $AMOUNT$ 的营业贷款，随时可在银行界面办理。",
            )
        } else if ja {
            make(
                "銀行",
                "融資上限引き上げのお知らせ",
                "日頃の良好な取引実績により、最大 $AMOUNT$ までのビジネスローンをご利用いただけるようになりました。",
            )
        } else {
            make(
                "Bank",
                "Increased Credit Line Available",
                "Based on your company’s credit history, you are now eligible for a business loan of up to $AMOUNT$.",
            )
        };
    }
    if key.contains("bank.start") {
        return if zh_tw {
            make(
                "商業銀行",
                "歡迎開立企業貸款帳戶",
                "歡迎加入運輸業！如果您需要添購第一輛卡車或擴建車庫，本行提供多種彈性商業貸款方案供您隨時申請。",
            )
        } else if zh_cn {
            make(
                "商业银行",
                "欢迎开立企业贷款账户",
                "欢迎加入运输业！如果您需要添购第一辆卡车或扩建车库，本行提供多种灵活商业贷款方案供您随时申请。",
            )
        } else if ja {
            make(
                "銀行",
                "ビジネスローン口座開設のご案内",
                "運送業のスタートおめでとうございます！トラック購入やガレージ拡張のための各種ローンをご用意しています。",
            )
        } else {
            make(
                "Bank",
                "Welcome — Business Loans Available",
                "Welcome to the trucking business! Whenever you are ready to buy your first truck or expand, visit the Bank for flexible loan options.",
            )
        };
    }
    if key.contains("comp_teaser") {
        return if zh_tw {
            make(
                "物流產業快訊",
                "公司擴張與車隊經營提示",
                "您的公司 $COMPANY_NAME$（總部：$CITY_NAME$）發展順利！建議善用目前資金（$MONEY$）招募司機與擴建車庫，持續提升車隊收益。",
            )
        } else if zh_cn {
            make(
                "物流产业快讯",
                "公司扩张与车队经营提示",
                "您的公司 $COMPANY_NAME$（总部：$CITY_NAME$）发展顺利！建议善用当前资金（$MONEY$）招募司机与扩建车库，持续提升车队收益。",
            )
        } else if ja {
            make(
                "物流ニュース",
                "会社拡張とフリート運営のご案内",
                "あなたの会社は順調に成長しています！資金を活用してガレージ拡張やドライバー雇用を進めましょう。",
            )
        } else {
            make(
                "Logistics Update",
                "Grow Your Trucking Company",
                "Your company is off to a great start! Consider expanding your garage and hiring drivers to grow your fleet income.",
            )
        };
    }
    if key.contains("used_teaser") {
        return if zh_tw {
            make(
                "二手卡車經銷商",
                "二手卡車市場精選車輛上線",
                "想以更實惠的價格入手卡車嗎？歡迎瀏覽「二手卡車經銷商」，每天都有不同里程與車況的特價卡車可供挑選。",
            )
        } else if zh_cn {
            make(
                "二手卡车经销商",
                "二手卡车市场精选车辆上线",
                "想以更实惠的价格入手卡车吗？欢迎浏览「二手卡车经销商」，每天都有不同里程与车况的特价卡车可供挑选。",
            )
        } else if ja {
            make(
                "中古トラック販売店",
                "中古トラック市場のご案内",
                "お得な価格でトラックを探していませんか？中古トラック販売店では毎日さまざまな車両が入荷しています。",
            )
        } else {
            make(
                "Used Truck Dealer",
                "Used Truck Deals Available",
                "Looking for a more affordable truck? Check out the Used Truck Dealer for rotating offers every day.",
            )
        };
    }
    None
}

fn resolve_scs_tokens(input: &str, strings: Option<&locale::Strings>) -> String {
    let mut out = String::with_capacity(input.len());
    let mut rest = input;
    while let Some(start) = rest.find("@@") {
        out.push_str(&rest[..start]);
        let after = &rest[start + 2..];
        if let Some(end) = after.find("@@") {
            let key = &after[..end];
            let token = &rest[start..start + 2 + end + 2];
            if let Some(resolved) = strings.and_then(|s| s.resolve(token)) {
                out.push_str(resolved);
            } else {
                out.push_str(&key.replace('_', " "));
            }
            rest = &after[end + 2..];
        } else {
            out.push_str(&rest[start..]);
            return out;
        }
    }
    out.push_str(rest);
    out
}

fn substitute_params(text: &str, keys: &[&str], values: &[String]) -> String {
    let mut out = text.to_string();
    for (k, v) in keys.iter().zip(values.iter()) {
        if !k.is_empty() {
            out = out.replace(k, v);
        }
    }
    // Clean any unreplaced `$PLACEHOLDER$` tokens if a fallback template mentions a param not in this save unit.
    while let Some(start) = out.find('$') {
        let rest = &out[start + 1..];
        let Some(end) = rest.find('$') else { break };
        let token = &rest[..end];
        if !token.is_empty() && token.chars().all(|c| c.is_ascii_uppercase() || c.is_ascii_digit() || c == '_') {
            out.replace_range(start..=start + 1 + end, "");
        } else {
            break;
        }
    }
    out
}

fn strip_scs_markup(input: &str) -> String {
    let mut out = String::with_capacity(input.len());
    let mut chars = input.chars().peekable();
    while let Some(ch) = chars.next() {
        if ch == '<' {
            let mut tag = String::new();
            let mut closed = false;
            for next in chars.by_ref() {
                if next == '>' {
                    closed = true;
                    break;
                }
                tag.push(next);
            }
            if !closed {
                out.push('<');
                out.push_str(&tag);
            } else {
                let lower = tag.trim().to_ascii_lowercase();
                if lower == "br" || lower == "br/" || lower == "ret" {
                    out.push('\n');
                }
            }
        } else {
            out.push(ch);
        }
    }
    out.replace("\\n", "\n")
}

fn infer_game_sender(mail_ref: &str, language: Option<&str>) -> String {
    let lang = language.unwrap_or("en_us").to_ascii_lowercase();
    let zh_tw = lang.starts_with("zh_tw") || lang.starts_with("zh-tw") || lang.starts_with("zh_hk");
    let zh_cn = !zh_tw && lang.starts_with("zh");
    let lower = mail_ref.to_ascii_lowercase();
    if lower.contains("bank") || lower.contains("loan") {
        if zh_tw { "商業銀行" } else if zh_cn { "商业银行" } else { "Bank" }.into()
    } else if lower.contains("agency") || lower.contains("driver") {
        if zh_tw { "人力仲介" } else if zh_cn { "人力中介" } else { "Recruitment Agency" }.into()
    } else if lower.contains("dealer") || lower.contains("truck") || lower.contains("used") {
        if zh_tw { "卡車經銷商" } else if zh_cn { "卡车经销商" } else { "Truck Dealer" }.into()
    } else if lower.contains("ovs") || lower.contains("special") {
        if zh_tw { "特種運輸部門" } else if zh_cn { "特种运输部门" } else { "Special Transport" }.into()
    } else {
        "SCS Mail".into()
    }
}

fn prettify_mail_ref(mail_ref: &str, id: i64) -> String {
    let cleaned = mail_ref
        .trim_start_matches("mailtext.")
        .trim_start_matches("mail_text.")
        .replace(['.', '_'], " ")
        .trim()
        .to_string();
    if cleaned.is_empty() { format!("Message #{id}") } else { cleaned }
}

fn make_preview(body: &str, max_chars: usize) -> String {
    let collapsed: String = body.split_whitespace().collect::<Vec<_>>().join(" ");
    let mut chars = collapsed.chars();
    let preview: String = chars.by_ref().take(max_chars).collect();
    if chars.next().is_some() { format!("{preview}…") } else { preview }
}

// -------------------------------------------------------------------------------------------------
// Lightweight strictly read-only IMAP4rev1 client over Windows native `schannel` TLS
// -------------------------------------------------------------------------------------------------

struct ImapConn {
    reader: BufReader<tls_stream::TlsStream<TcpStream>>,
    next_tag: u32,
}

impl ImapConn {
    fn connect(host: &str, port: u16) -> Result<Self, String> {
        let addr = format!("{host}:{port}")
            .to_socket_addrs()
            .map_err(|e| format!("Cannot resolve {host}:{port}: {e}"))?
            .next()
            .ok_or_else(|| format!("No address found for {host}:{port}"))?;
        let tcp = TcpStream::connect_timeout(&addr, IMAP_CONNECT_TIMEOUT)
            .map_err(|e| format!("Cannot connect to {host}:{port}: {e}"))?;
        let _ = tcp.set_read_timeout(Some(IMAP_IO_TIMEOUT));
        let _ = tcp.set_write_timeout(Some(IMAP_IO_TIMEOUT));

        let cred = SchannelCred::builder()
            .acquire(Direction::Outbound)
            .map_err(|e| format!("TLS credentials failed: {e}"))?;
        let tls = tls_stream::Builder::new()
            .domain(host)
            .connect(cred, tcp)
            .map_err(|e| format!("TLS handshake failed: {e}"))?;

        let mut conn = Self { reader: BufReader::new(tls), next_tag: 1 };
        let greeting = conn.read_line_raw()?;
        if !greeting.starts_with("* OK") && !greeting.starts_with("* PREAUTH") {
            return Err(format!("Unexpected IMAP greeting: {}", greeting.trim()));
        }
        Ok(conn)
    }

    fn read_line_raw(&mut self) -> Result<String, String> {
        let mut buf = Vec::new();
        let n = self.reader.read_until(b'\n', &mut buf).map_err(|e| format!("IMAP read error: {e}"))?;
        if n == 0 {
            return Err("IMAP server closed connection".into());
        }
        Ok(String::from_utf8_lossy(&buf).into_owned())
    }

    fn read_exact_bytes(&mut self, len: usize) -> Result<Vec<u8>, String> {
        let mut buf = vec![0u8; len];
        self.reader.read_exact(&mut buf).map_err(|e| format!("IMAP literal read error: {e}"))?;
        Ok(buf)
    }

    fn command(&mut self, cmd: &str) -> Result<(String, Vec<ImapRecord>), String> {
        let tag = format!("A{:04}", self.next_tag);
        self.next_tag = self.next_tag.wrapping_add(1);
        let wire = format!("{tag} {cmd}\r\n");
        self.reader.get_mut().write_all(wire.as_bytes()).map_err(|e| format!("IMAP write error: {e}"))?;
        self.reader.get_mut().flush().map_err(|e| format!("IMAP flush error: {e}"))?;

        let mut records: Vec<ImapRecord> = Vec::new();
        loop {
            let line = self.read_line_raw()?;
            if let Some(rest) = line.strip_prefix(&tag) {
                let status = rest.trim().to_string();
                if status.to_ascii_uppercase().starts_with("OK") {
                    return Ok((status, records));
                }
                return Err(format!("IMAP command failed: {status}"));
            }
            // Untagged response: may carry one or more `{size}\r\n` literals.
            let mut full_line = line;
            let mut literals: Vec<Vec<u8>> = Vec::new();
            while let Some(lit_len) = trailing_literal_size(&full_line) {
                // Guard against pathological server literals (cap at 512 KiB per section).
                if lit_len > 512 * 1024 {
                    return Err("IMAP literal exceeded safety cap".into());
                }
                let data = self.read_exact_bytes(lit_len)?;
                literals.push(data);
                let tail = self.read_line_raw()?;
                full_line.push_str(&tail);
            }
            records.push(ImapRecord { line: full_line, literals });
        }
    }

    fn logout(mut self) {
        let _ = self.command("LOGOUT");
    }
}

#[derive(Debug)]
struct ImapRecord {
    line: String,
    literals: Vec<Vec<u8>>,
}

fn trailing_literal_size(line: &str) -> Option<usize> {
    let trimmed = line.trim_end_matches(['\r', '\n']);
    let open = trimmed.rfind('{')?;
    if !trimmed.ends_with('}') {
        return None;
    }
    trimmed[open + 1..trimmed.len() - 1].parse::<usize>().ok()
}

/// Formats an IMAP quoted string (`"..."` escaping `\` and `"`) for LOGIN credentials.
fn imap_quote(s: &str) -> String {
    let mut out = String::with_capacity(s.len() + 2);
    out.push('"');
    for ch in s.chars() {
        if ch == '\\' || ch == '"' {
            out.push('\\');
        }
        if ch != '\r' && ch != '\n' {
            out.push(ch);
        }
    }
    out.push('"');
    out
}

/// Strictly read-only IMAP connectivity test (`LOGIN` + `EXAMINE INBOX` + `LOGOUT`).
pub fn test_imap_connection(host: &str, port: u16, email: &str, password: &str) -> Result<usize, String> {
    let mut conn = ImapConn::connect(host, port)?;
    conn.command(&format!("LOGIN {} {}", imap_quote(email), imap_quote(password)))
        .map_err(|_| "Authentication failed. Please check your email and 16-digit App Password.".to_string())?;
    let (_, records) = conn.command("EXAMINE INBOX")?;
    let exists = parse_exists(&records);
    conn.logout();
    Ok(exists)
}

/// Strictly read-only fetch of the latest `limit` messages from `INBOX` (`EXAMINE` + `BODY.PEEK`).
pub fn fetch_imap_inbox(
    host: &str,
    port: u16,
    email: &str,
    password: &str,
    limit: usize,
) -> Result<Vec<MailItem>, String> {
    let mut conn = ImapConn::connect(host, port)?;
    conn.command(&format!("LOGIN {} {}", imap_quote(email), imap_quote(password)))
        .map_err(|_| "Authentication failed. Please check your App Password in the companion app.".to_string())?;
    let (_, examine_records) = conn.command("EXAMINE INBOX")?;
    let total = parse_exists(&examine_records);
    if total == 0 || limit == 0 {
        conn.logout();
        return Ok(Vec::new());
    }
    let start = total.saturating_sub(limit - 1).max(1);
    let fetch_cmd = format!(
        "FETCH {start}:{total} (UID FLAGS INTERNALDATE BODY.PEEK[HEADER.FIELDS (FROM SUBJECT DATE CONTENT-TYPE CONTENT-TRANSFER-ENCODING)] BODY.PEEK[TEXT]<0.65536>)"
    );
    let (_, fetch_records) = conn.command(&fetch_cmd)?;
    conn.logout();

    let mut items: Vec<MailItem> = fetch_records.iter().filter_map(parse_fetch_record).collect();
    items.sort_by(|a, b| b.timestamp.cmp(&a.timestamp).then_with(|| b.id.cmp(&a.id)));
    items.truncate(limit);
    Ok(items)
}

fn parse_exists(records: &[ImapRecord]) -> usize {
    for rec in records {
        let parts: Vec<&str> = rec.line.split_whitespace().collect();
        if parts.len() >= 3
            && parts[0] == "*"
            && parts[2].eq_ignore_ascii_case("EXISTS")
            && let Ok(n) = parts[1].parse::<usize>()
        {
            return n;
        }
    }
    0
}

fn parse_fetch_record(rec: &ImapRecord) -> Option<MailItem> {
    if !rec.line.starts_with("* ") || !rec.line.to_ascii_uppercase().contains(" FETCH ") {
        return None;
    }
    let uid = extract_token_after(&rec.line, "UID ")
        .and_then(|s| s.parse::<u64>().ok())
        .or_else(|| rec.line.split_whitespace().nth(1)?.parse::<u64>().ok())
        .unwrap_or(0);
    let seen = extract_parenthesized_after(&rec.line, "FLAGS ")
        .is_some_and(|flags| flags.to_ascii_lowercase().contains("\\seen"));
    let internal_date = extract_quoted_after(&rec.line, "INTERNALDATE ").unwrap_or_default();

    let (header_bytes, body_bytes) = pick_fetch_literals(rec);

    let headers = parse_headers(&String::from_utf8_lossy(header_bytes));
    let raw_from = headers.get("from").map(String::as_str).unwrap_or("");
    let raw_subject = headers.get("subject").map(String::as_str).unwrap_or("");
    let raw_date = headers.get("date").map(String::as_str).unwrap_or(&internal_date);
    let content_type = headers.get("content-type").map(String::as_str).unwrap_or("");
    let transfer_encoding = headers.get("content-transfer-encoding").map(String::as_str).unwrap_or("");

    let sender = clean_sender(&decode_mime_words(raw_from));
    let subject = {
        let decoded = decode_mime_words(raw_subject).trim().to_string();
        if decoded.is_empty() { "(No Subject)".into() } else { decoded }
    };
    let (body, images) = extract_mail_content(body_bytes, content_type, transfer_encoding);
    let preview = make_preview(&body, 140);
    let timestamp = parse_date_timestamp(&internal_date)
        .or_else(|| parse_date_timestamp(raw_date))
        .unwrap_or(uid as i64);
    let date = format_short_date(if !internal_date.is_empty() { &internal_date } else { raw_date });

    Some(MailItem {
        id: format!("imap:{uid}"),
        source: MailSource::Imap,
        sender,
        subject,
        body,
        preview,
        date,
        timestamp,
        unread: !seen,
        images,
    })
}

fn pick_fetch_literals(rec: &ImapRecord) -> (&[u8], &[u8]) {
    let mut header: Option<&[u8]> = None;
    let mut body: Option<&[u8]> = None;

    // Each `{size}\r\n` literal in `rec.literals` corresponds 1-to-1 with the line segment
    // ending in `{size}` inside `rec.line`. IMAP servers (notably Gmail) may return `BODY[TEXT]`
    // before `BODY[HEADER.FIELDS ...]` regardless of request order.
    let mut lit_idx = 0usize;
    for seg in rec.line.split('\n') {
        if trailing_literal_size(seg).is_none() {
            continue;
        }
        let Some(data) = rec.literals.get(lit_idx) else {
            break;
        };
        lit_idx += 1;

        let upper = seg.to_ascii_uppercase();
        let tail = upper.rfind("BODY[").map_or(upper.as_str(), |pos| &upper[pos..]);
        if header.is_none() && (tail.contains("HEADER") || upper.contains("RFC822.HEADER")) {
            header = Some(data.as_slice());
        } else if body.is_none() && tail.contains("TEXT") {
            body = Some(data.as_slice());
        }
    }

    // Fallback for servers that omit standard section markers: detect header block heuristically.
    if header.is_none() {
        for lit in &rec.literals {
            let text = String::from_utf8_lossy(lit);
            let parsed = parse_headers(&text);
            if parsed.contains_key("from") || parsed.contains_key("subject") {
                header = Some(lit.as_slice());
                break;
            }
        }
    }
    let header_slice = header.unwrap_or_else(|| rec.literals.first().map(Vec::as_slice).unwrap_or(&[]));
    let body_slice = body.unwrap_or_else(|| {
        rec.literals
            .iter()
            .map(Vec::as_slice)
            .find(|lit| !(std::ptr::eq(lit.as_ptr(), header_slice.as_ptr()) && lit.len() == header_slice.len()))
            .unwrap_or(&[])
    });
    (header_slice, body_slice)
}

fn extract_token_after<'a>(line: &'a str, needle: &str) -> Option<&'a str> {
    let idx = find_ascii_ci(line, needle)?;
    let rest = &line[idx + needle.len()..];
    let token = rest.split(|c: char| c.is_whitespace() || c == ')' || c == '(').next()?;
    (!token.is_empty()).then_some(token)
}

fn extract_parenthesized_after<'a>(line: &'a str, needle: &str) -> Option<&'a str> {
    let idx = find_ascii_ci(line, needle)?;
    let rest = &line[idx + needle.len()..];
    let start = rest.find('(')?;
    let end = rest[start + 1..].find(')')?;
    Some(&rest[start + 1..start + 1 + end])
}

fn extract_quoted_after(line: &str, needle: &str) -> Option<String> {
    let idx = find_ascii_ci(line, needle)?;
    let rest = &line[idx + needle.len()..];
    let start = rest.find('"')?;
    let end = rest[start + 1..].find('"')?;
    Some(rest[start + 1..start + 1 + end].to_string())
}

fn find_ascii_ci(haystack: &str, needle: &str) -> Option<usize> {
    haystack.to_ascii_uppercase().find(&needle.to_ascii_uppercase())
}

fn parse_headers(raw: &str) -> HashMap<String, String> {
    let mut map: HashMap<String, String> = HashMap::new();
    let mut current_key: Option<String> = None;
    for line in raw.lines() {
        let line = line.trim_end_matches('\r');
        if line.is_empty() {
            if !map.is_empty() {
                break;
            }
            continue;
        }
        if line.starts_with(' ') || line.starts_with('\t') {
            if let Some(key) = &current_key
                && let Some(val) = map.get_mut(key)
            {
                val.push(' ');
                val.push_str(line.trim());
            }
            continue;
        }
        if let Some((k, v)) = line.split_once(':') {
            let key = k.trim().to_ascii_lowercase();
            map.insert(key.clone(), v.trim().to_string());
            current_key = Some(key);
        }
    }
    map
}

fn clean_sender(raw: &str) -> String {
    let trimmed = raw.trim();
    if let Some((name, _addr)) = trimmed.split_once('<') {
        let name = name.trim().trim_matches('"').trim();
        if !name.is_empty() {
            return name.to_string();
        }
        let addr = _addr.trim_end_matches('>').trim();
        if !addr.is_empty() {
            return addr.to_string();
        }
    }
    if trimmed.is_empty() { "Unknown".into() } else { trimmed.to_string() }
}

// SAFETY: `MultiByteToWideChar` is a standard kernel32 Win32 API with the stable system ABI.
#[link(name = "kernel32")]
unsafe extern "system" {
    fn MultiByteToWideChar(
        code_page: u32,
        flags: u32,
        multi_byte_str: *const u8,
        cb_multi_byte: i32,
        wide_char_str: *mut u16,
        cch_wide_char: i32,
    ) -> i32;
}

/// Maps common email MIME charset names to their Windows code page identifiers.
fn charset_to_code_page(charset: &str) -> Option<u32> {
    let norm = charset
        .trim()
        .trim_matches(['"', '\''])
        .split('*')
        .next()
        .unwrap_or("")
        .trim()
        .to_ascii_lowercase();
    match norm.as_str() {
        "big5" | "big-5" | "big5-hkscs" | "cp950" | "ms950" | "x-x-big5" | "csbig5" => Some(950),
        "gbk" | "gb2312" | "gb_2312" | "gb_2312-80" | "cp936" | "ms936" | "x-gbk" | "csgb2312" => Some(936),
        "gb18030" => Some(54936),
        "shift_jis" | "shift-jis" | "sjis" | "x-sjis" | "ms_kanji" | "cp932" | "windows-31j" | "csshiftjis" => {
            Some(932)
        }
        "euc-jp" | "euc_jp" | "x-euc-jp" => Some(20932),
        "iso-2022-jp" | "csiso2022jp" => Some(50220),
        "euc-kr" | "euc_kr" | "ks_c_5601-1987" | "cp949" | "windows-949" | "ksc5601" => Some(949),
        "iso-8859-1" | "iso_8859-1" | "latin1" | "latin-1" | "windows-1252" | "cp1252" => Some(1252),
        "iso-8859-2" => Some(28592),
        "windows-1250" | "cp1250" => Some(1250),
        "windows-1251" | "cp1251" => Some(1251),
        "koi8-r" => Some(20866),
        "koi8-u" => Some(21866),
        "iso-8859-7" => Some(28597),
        "windows-1253" | "cp1253" => Some(1253),
        "iso-8859-9" => Some(28599),
        "windows-1254" | "cp1254" => Some(1254),
        "windows-1255" | "cp1255" => Some(1255),
        "windows-1256" | "cp1256" => Some(1256),
        "windows-1257" | "cp1257" => Some(1257),
        "windows-1258" | "cp1258" => Some(1258),
        "windows-874" | "tis-620" => Some(874),
        "iso-8859-15" => Some(28605),
        _ => None,
    }
}

fn decode_windows_code_page(bytes: &[u8], code_page: u32) -> Option<String> {
    if bytes.is_empty() {
        return Some(String::new());
    }
    let in_len = i32::try_from(bytes.len()).ok()?;
    // SAFETY: `bytes.as_ptr()` is valid for `in_len` bytes; passing null output with length 0 queries required UTF-16 size.
    let needed = unsafe { MultiByteToWideChar(code_page, 0, bytes.as_ptr(), in_len, std::ptr::null_mut(), 0) };
    if needed <= 0 {
        return None;
    }
    let mut wide = vec![0u16; needed as usize];
    // SAFETY: `bytes.as_ptr()` is valid for `in_len` bytes and `wide` has capacity `needed` UTF-16 code units.
    let written = unsafe { MultiByteToWideChar(code_page, 0, bytes.as_ptr(), in_len, wide.as_mut_ptr(), needed) };
    if written <= 0 {
        return None;
    }
    wide.truncate(written as usize);
    let mut text = String::from_utf16_lossy(&wide);
    // Drop a lone trailing replacement char caused by an IMAP byte-range cut mid-DBCS character.
    if matches!(code_page, 950 | 936 | 932 | 949 | 54936) && text.ends_with('\u{FFFD}') {
        text.pop();
    }
    Some(text)
}

fn decode_utf16_bytes(bytes: &[u8], big_endian: bool) -> String {
    let mut units = Vec::with_capacity(bytes.len() / 2);
    for pair in bytes.chunks_exact(2) {
        let u = if big_endian { u16::from_be_bytes([pair[0], pair[1]]) } else { u16::from_le_bytes([pair[0], pair[1]]) };
        units.push(u);
    }
    let s = String::from_utf16_lossy(&units);
    s.trim_start_matches('\u{FEFF}').to_string()
}

/// Decodes raw email bytes into UTF-8 honoring MIME/HTML charsets (Big5, GBK, Shift_JIS, EUC-KR, Windows-1252, UTF-16, UTF-8).
fn decode_bytes_with_charset(bytes: &[u8], charset: Option<&str>) -> String {
    if bytes.is_empty() {
        return String::new();
    }
    let norm = charset
        .map(|c| c.trim().trim_matches(['"', '\'']).split('*').next().unwrap_or("").trim().to_ascii_lowercase())
        .filter(|c| !c.is_empty());

    if let Some(cs) = norm.as_deref() {
        if cs == "utf-16be" || cs == "utf16be" {
            return decode_utf16_bytes(bytes, true);
        }
        if cs == "utf-16le" || cs == "utf16le" {
            return decode_utf16_bytes(bytes, false);
        }
        if cs == "utf-16" || cs == "utf16" {
            if bytes.starts_with(&[0xFE, 0xFF]) {
                return decode_utf16_bytes(&bytes[2..], true);
            }
            let payload = bytes.strip_prefix(&[0xFF, 0xFE]).unwrap_or(bytes);
            return decode_utf16_bytes(payload, false);
        }
        if let Some(cp) = charset_to_code_page(cs)
            && let Some(decoded) = decode_windows_code_page(bytes, cp)
        {
            return decoded;
        }
    }

    let trimmed = trim_incomplete_utf8_tail(bytes);
    if let Ok(utf8) = std::str::from_utf8(trimmed) {
        return utf8.trim_start_matches('\u{FEFF}').to_string();
    }

    // Legacy emails that omit `charset=` (common on Taiwanese / East Asian banking alerts):
    // try Big5 (CP950), GBK (CP936), and Windows-1252 before falling back to lossy UTF-8.
    if norm.is_none() {
        let mut best: Option<(usize, usize, String)> = None;
        for cp in [950u32, 936, 932, 1252] {
            if let Some(candidate) = decode_windows_code_page(bytes, cp) {
                let bad = candidate.chars().filter(|&c| c == '\u{FFFD}').count();
                let cjk = candidate
                    .chars()
                    .filter(|&c| ('\u{4E00}'..='\u{9FFF}').contains(&c) || ('\u{3040}'..='\u{30FF}').contains(&c))
                    .count();
                let better = match &best {
                    None => true,
                    Some((best_bad, best_cjk, _)) => bad < *best_bad || (bad == *best_bad && cjk > *best_cjk),
                };
                if better {
                    best = Some((bad, cjk, candidate));
                }
            }
        }
        if let Some((_, _, text)) = best {
            return text;
        }
    }

    String::from_utf8_lossy(trimmed).into_owned()
}

fn extract_charset(content_type: &str) -> Option<String> {
    let idx = find_ascii_ci(content_type, "charset=")?;
    let rest = content_type[idx + "charset=".len()..].trim_start();
    if let Some(quoted) = rest.strip_prefix('"') {
        let end = quoted.find('"')?;
        let cs = quoted[..end].trim();
        (!cs.is_empty()).then(|| cs.to_string())
    } else if let Some(quoted) = rest.strip_prefix('\'') {
        let end = quoted.find('\'')?;
        let cs = quoted[..end].trim();
        (!cs.is_empty()).then(|| cs.to_string())
    } else {
        let end = rest.find([';', ' ', '\t', '\r', '\n', '>', '"', '\'']).unwrap_or(rest.len());
        let cs = rest[..end].trim();
        (!cs.is_empty()).then(|| cs.to_string())
    }
}

/// Scans the leading ASCII header of an HTML byte slice for `<meta ... charset=...>`.
fn sniff_html_meta_charset(raw: &[u8]) -> Option<String> {
    let head_len = raw.len().min(2048);
    let ascii_head: String = raw[..head_len]
        .iter()
        .map(|&b| if b.is_ascii() { b as char } else { ' ' })
        .collect();
    let idx = find_ascii_ci(&ascii_head, "charset=")?;
    extract_charset(&ascii_head[idx..])
}

/// Decodes RFC 2047 MIME encoded-words (`=?charset?B?...?=` and `=?charset?Q?...?=`),
/// honoring non-UTF-8 charsets (e.g. Big5, GBK, Shift_JIS) and merging adjacent same-charset chunks.
pub fn decode_mime_words(input: &str) -> String {
    let mut out = String::with_capacity(input.len());
    let mut rest = input;
    let mut last_was_encoded = false;
    let mut pending: Option<(String, Vec<u8>)> = None;

    let flush_pending = |out: &mut String, pending: &mut Option<(String, Vec<u8>)>| {
        if let Some((cs, bytes)) = pending.take() {
            out.push_str(&decode_bytes_with_charset(&bytes, Some(&cs)));
        }
    };

    while let Some(start) = rest.find("=?") {
        let before = &rest[..start];
        let only_ws_between = last_was_encoded && before.chars().all(char::is_whitespace);
        if !only_ws_between {
            flush_pending(&mut out, &mut pending);
            out.push_str(before);
        }
        let after_start = &rest[start + 2..];
        let Some(q1) = after_start.find('?') else {
            flush_pending(&mut out, &mut pending);
            out.push_str(&rest[start..]);
            return out;
        };
        let charset = &after_start[..q1];
        let after_charset = &after_start[q1 + 1..];
        let Some(q2) = after_charset.find('?') else {
            flush_pending(&mut out, &mut pending);
            out.push_str(&rest[start..]);
            return out;
        };
        let encoding = &after_charset[..q2];
        let after_enc = &after_charset[q2 + 1..];
        let Some(end) = after_enc.find("?=") else {
            flush_pending(&mut out, &mut pending);
            out.push_str(&rest[start..]);
            return out;
        };
        let payload = &after_enc[..end];
        let decoded_bytes = if encoding.eq_ignore_ascii_case("B") {
            decode_base64(payload)
        } else if encoding.eq_ignore_ascii_case("Q") {
            decode_quoted_printable(payload.as_bytes(), true)
        } else {
            payload.as_bytes().to_vec()
        };

        let cs_key = charset.trim().to_ascii_lowercase();
        match &mut pending {
            Some((prev_cs, buf)) if *prev_cs == cs_key => buf.extend_from_slice(&decoded_bytes),
            _ => {
                flush_pending(&mut out, &mut pending);
                pending = Some((cs_key, decoded_bytes));
            }
        }
        rest = &after_enc[end + 2..];
        last_was_encoded = true;
    }
    flush_pending(&mut out, &mut pending);
    out.push_str(rest);
    out
}

pub fn decode_base64(input: &str) -> Vec<u8> {
    let mut out = Vec::with_capacity(input.len() * 3 / 4);
    let mut buf = 0u32;
    let mut bits = 0u8;
    for b in input.bytes() {
        let val = match b {
            b'A'..=b'Z' => b - b'A',
            b'a'..=b'z' => b - b'a' + 26,
            b'0'..=b'9' => b - b'0' + 52,
            b'+' => 62,
            b'/' => 63,
            b'=' => break,
            _ => continue,
        };
        buf = (buf << 6) | u32::from(val);
        bits += 6;
        if bits >= 8 {
            bits -= 8;
            out.push((buf >> bits) as u8);
            buf &= (1u32 << bits) - 1;
        }
    }
    out
}

pub fn decode_quoted_printable(input: &[u8], header_mode: bool) -> Vec<u8> {
    let mut out = Vec::with_capacity(input.len());
    let mut i = 0;
    while i < input.len() {
        match input[i] {
            b'_' if header_mode => {
                out.push(b' ');
                i += 1;
            }
            b'=' => {
                if i + 2 < input.len() && input[i + 1] == b'\r' && input[i + 2] == b'\n' {
                    i += 3;
                } else if i + 1 < input.len() && input[i + 1] == b'\n' {
                    i += 2;
                } else if i + 2 < input.len()
                    && let (Some(hi), Some(lo)) = ((input[i + 1] as char).to_digit(16), (input[i + 2] as char).to_digit(16))
                {
                    out.push(((hi << 4) | lo) as u8);
                    i += 3;
                } else if !header_mode
                    && (i + 1 == input.len()
                        || (i + 2 == input.len() && (input[i + 1].is_ascii_hexdigit() || input[i + 1] == b'\r')))
                {
                    // Truncated `=` or `=X` at the end of a partial IMAP `BODY.PEEK[TEXT]<0.N>` fetch.
                    break;
                } else {
                    out.push(b'=');
                    i += 1;
                }
            }
            byte => {
                out.push(byte);
                i += 1;
            }
        }
    }
    out
}

struct MimePart {
    bytes: Vec<u8>,
    content_type: String,
    transfer_encoding: String,
}

#[derive(Default)]
struct CollectedMime {
    plain: Option<MimePart>,
    html: Option<MimePart>,
    cid_images: HashMap<String, String>,
    inline_images: Vec<String>,
}

/// Extracts readable plain text from an IMAP `BODY[TEXT]` slice (handles nested multipart, charsets, Base64, QP, and HTML).
pub fn extract_readable_body(raw: &[u8], content_type: &str, transfer_encoding: &str) -> String {
    extract_mail_content(raw, content_type, transfer_encoding).0
}

/// Extracts both readable plain text and displayable image URLs / inline `cid:` data URIs from an IMAP message body.
pub fn extract_mail_content(raw: &[u8], content_type: &str, transfer_encoding: &str) -> (String, Vec<String>) {
    let mut collected = CollectedMime::default();
    if content_type.to_ascii_lowercase().contains("multipart/")
        && let Some(boundary) = extract_boundary(content_type)
    {
        collect_multipart_parts(raw, &boundary, 0, &mut collected);
    }

    if collected.plain.is_none() && collected.html.is_none() {
        let ct_lower = content_type.to_ascii_lowercase();
        let part = MimePart {
            bytes: raw.to_vec(),
            content_type: content_type.to_string(),
            transfer_encoding: transfer_encoding.to_string(),
        };
        if ct_lower.contains("text/html") {
            collected.html = Some(part);
        } else {
            collected.plain = Some(part);
        }
    }

    let plain_text = collected.plain.as_ref().map(|p| {
        let decoded = decode_part_to_string(p);
        if looks_like_html(&decoded) {
            strip_html(&decoded)
        } else {
            clean_invisible_chars(&decoded)
        }
    });

    let html_raw_text = collected.html.as_ref().map(decode_part_to_string);
    let mut images = html_raw_text
        .as_deref()
        .map(|h| extract_html_images(h, &collected.cid_images))
        .unwrap_or_default();

    // If the body itself is raw HTML stored under `plain` (e.g. missing Content-Type header), also extract images from it.
    if images.is_empty()
        && let Some(p) = collected.plain.as_ref()
    {
        let raw_text = decode_part_to_string(p);
        if looks_like_html(&raw_text) {
            images = extract_html_images(&raw_text, &collected.cid_images);
        }
    }

    if images.is_empty() && !collected.inline_images.is_empty() {
        images = collected.inline_images.into_iter().take(8).collect();
    }

    let chosen_text = match (plain_text, html_raw_text) {
        (Some(p), Some(h)) => {
            let norm_p = normalize_body_lines(&p);
            if !norm_p.is_empty() {
                norm_p
            } else {
                normalize_body_lines(&strip_html(&h))
            }
        }
        (Some(p), None) => normalize_body_lines(&p),
        (None, Some(h)) => normalize_body_lines(&strip_html(&h)),
        (None, None) => String::new(),
    };

    (chosen_text, images)
}

fn decode_part_to_string(part: &MimePart) -> String {
    let enc_lower = part.transfer_encoding.to_ascii_lowercase();
    let decoded_bytes = if enc_lower.contains("base64") {
        let ascii = String::from_utf8_lossy(&part.bytes);
        decode_base64(&ascii)
    } else if enc_lower.contains("quoted-printable") {
        decode_quoted_printable(&part.bytes, false)
    } else {
        part.bytes.clone()
    };

    let charset = extract_charset(&part.content_type).or_else(|| sniff_html_meta_charset(&decoded_bytes));
    decode_bytes_with_charset(&decoded_bytes, charset.as_deref())
}

fn trim_incomplete_utf8_tail(bytes: &[u8]) -> &[u8] {
    let len = bytes.len();
    for back in 1..=3.min(len) {
        let b = bytes[len - back];
        if (b & 0b1100_0000) == 0b1000_0000 {
            continue;
        }
        let expected = if b & 0b1111_1000 == 0b1111_0000 {
            4
        } else if b & 0b1111_0000 == 0b1110_0000 {
            3
        } else if b & 0b1110_0000 == 0b1100_0000 {
            2
        } else {
            return bytes;
        };
        if back < expected {
            return &bytes[..len - back];
        }
        return bytes;
    }
    bytes
}

fn extract_boundary(content_type: &str) -> Option<String> {
    let idx = find_ascii_ci(content_type, "boundary=")?;
    let rest = content_type[idx + "boundary=".len()..].trim_start();
    if let Some(quoted) = rest.strip_prefix('"') {
        let end = quoted.find('"')?;
        Some(quoted[..end].to_string())
    } else {
        let end = rest.find([';', ' ', '\t', '\r', '\n']).unwrap_or(rest.len());
        let b = rest[..end].trim();
        (!b.is_empty()).then(|| b.to_string())
    }
}

fn find_bytes(haystack: &[u8], needle: &[u8]) -> Option<usize> {
    if needle.is_empty() || needle.len() > haystack.len() {
        return None;
    }
    haystack.windows(needle.len()).position(|w| w == needle)
}

fn trim_ascii_crlf_start(mut bytes: &[u8]) -> &[u8] {
    while let Some(&first) = bytes.first() {
        if first == b'\r' || first == b'\n' {
            bytes = &bytes[1..];
        } else {
            break;
        }
    }
    bytes
}

fn trim_ascii_crlf_end(mut bytes: &[u8]) -> &[u8] {
    while let Some(&last) = bytes.last() {
        if last == b'\r' || last == b'\n' {
            bytes = &bytes[..bytes.len() - 1];
        } else {
            break;
        }
    }
    bytes
}

/// Pure byte-level multipart walker (never runs lossy UTF-8 on raw parts, preserving Big5/GBK/binary payloads).
fn collect_multipart_parts(raw: &[u8], boundary: &str, depth: u8, out: &mut CollectedMime) {
    if depth >= 4 {
        return;
    }
    let marker = format!("--{boundary}");
    let marker_bytes = marker.as_bytes();

    let mut cursor = match find_bytes(raw, marker_bytes) {
        Some(pos) => pos + marker_bytes.len(),
        None => return,
    };

    while cursor < raw.len() {
        let next_pos = find_bytes(&raw[cursor..], marker_bytes).map(|rel| cursor + rel);
        let chunk = match next_pos {
            Some(end) => &raw[cursor..end],
            None => &raw[cursor..],
        };

        let trimmed = trim_ascii_crlf_start(chunk);
        if !trimmed.starts_with(b"--") && !trimmed.is_empty() {
            let split_at = find_bytes(trimmed, b"\r\n\r\n")
                .map(|i| (i, 4))
                .or_else(|| find_bytes(trimmed, b"\n\n").map(|i| (i, 2)));
            if let Some((hdr_end, sep_len)) = split_at {
                let hdr_text = String::from_utf8_lossy(&trimmed[..hdr_end]);
                let hdrs = parse_headers(&hdr_text);
                let body_bytes = trim_ascii_crlf_end(&trimmed[hdr_end + sep_len..]);
                let ct = hdrs.get("content-type").cloned().unwrap_or_default();
                let enc = hdrs.get("content-transfer-encoding").cloned().unwrap_or_default();
                let ct_lower = ct.to_ascii_lowercase();

                if ct_lower.contains("multipart/") {
                    if let Some(nested_boundary) = extract_boundary(&ct) {
                        collect_multipart_parts(body_bytes, &nested_boundary, depth + 1, out);
                    }
                } else if ct_lower.contains("text/plain") || ct_lower.is_empty() {
                    if out.plain.is_none() {
                        out.plain = Some(MimePart {
                            bytes: body_bytes.to_vec(),
                            content_type: ct,
                            transfer_encoding: enc,
                        });
                    }
                } else if ct_lower.contains("text/html") {
                    if out.html.is_none() {
                        out.html = Some(MimePart {
                            bytes: body_bytes.to_vec(),
                            content_type: ct,
                            transfer_encoding: enc,
                        });
                    }
                } else if ct_lower.starts_with("image/")
                    && let Some(data_uri) = build_inline_image_data_uri(&ct_lower, &enc, body_bytes)
                {
                    if let Some(cid) = hdrs.get("content-id") {
                        let key = cid.trim().trim_matches(['<', '>', '"', '\'']).to_ascii_lowercase();
                        if !key.is_empty() {
                            out.cid_images.insert(key, data_uri.clone());
                        }
                    }
                    if out.inline_images.len() < 8 {
                        out.inline_images.push(data_uri);
                    }
                }
            }
        }

        match next_pos {
            Some(pos) => cursor = pos + marker_bytes.len(),
            None => break,
        }
    }
}

fn build_inline_image_data_uri(ct_lower: &str, transfer_encoding: &str, body_bytes: &[u8]) -> Option<String> {
    let mime = ct_lower.split(';').next()?.trim();
    if !matches!(mime, "image/jpeg" | "image/jpg" | "image/png" | "image/webp" | "image/gif") {
        return None;
    }
    if !transfer_encoding.to_ascii_lowercase().contains("base64") {
        return None;
    }
    // Cap inline base64 images (~135 KiB decoded) to keep WebView IPC fast.
    let clean: String = body_bytes
        .iter()
        .filter(|b| b.is_ascii_alphanumeric() || matches!(b, b'+' | b'/' | b'='))
        .map(|&b| b as char)
        .collect();
    if clean.len() < 64 || clean.len() > 180_000 {
        return None;
    }
    Some(format!("data:{mime};base64,{clean}"))
}

fn looks_like_html(text: &str) -> bool {
    let lower = text.to_ascii_lowercase();
    lower.contains("<html")
        || lower.contains("<body")
        || lower.contains("<div")
        || lower.contains("<table")
        || lower.contains("<p>")
        || lower.contains("<img")
}

/// Extracts displayable image URLs (and resolved `cid:` inline images) from an HTML email body,
/// filtering out 1×1 tracking pixels and tiny decorative icons.
fn extract_html_images(html: &str, cid_images: &HashMap<String, String>) -> Vec<String> {
    let mut results: Vec<String> = Vec::new();
    let mut seen: HashSet<String> = HashSet::new();
    let mut i = 0;

    while i < html.len() && results.len() < 8 {
        let rest = &html[i..];
        if rest.starts_with("<!--") {
            if let Some(end) = rest.find("-->") {
                i += end + 3;
                continue;
            }
            break;
        }
        if rest.starts_with('<')
            && rest.len() >= 5
            && rest.as_bytes()[1..4].eq_ignore_ascii_case(b"img")
            && matches!(rest.as_bytes()[4], b' ' | b'\t' | b'\r' | b'\n' | b'/')
        {
            if let Some(close) = rest.find('>') {
                let tag = &rest[4..close];
                if let Some(url) = resolve_img_tag(tag, cid_images)
                    && seen.insert(url.clone())
                {
                    results.push(url);
                }
                i += close + 1;
                continue;
            }
            break;
        }
        let ch = rest.chars().next().unwrap();
        i += ch.len_utf8();
    }

    results
}

fn resolve_img_tag(tag: &str, cid_images: &HashMap<String, String>) -> Option<String> {
    let raw_src = extract_html_attr(tag, "src").or_else(|| extract_html_attr(tag, "data-src"))?;
    let src = decode_html_entities(&raw_src).trim().to_string();
    if src.is_empty() {
        return None;
    }

    if let Some(w) = extract_html_attr(tag, "width").and_then(|v| parse_leading_px(&v))
        && w <= 24
    {
        return None;
    }
    if let Some(h) = extract_html_attr(tag, "height").and_then(|v| parse_leading_px(&v))
        && h <= 24
    {
        return None;
    }
    if let Some(style) = extract_html_attr(tag, "style") {
        let compact: String = style.chars().filter(|c| !c.is_whitespace()).collect::<String>().to_ascii_lowercase();
        if compact.contains("display:none")
            || compact.contains("visibility:hidden")
            || compact.contains("width:1px")
            || compact.contains("height:1px")
            || compact.contains("width:0")
            || compact.contains("height:0")
        {
            return None;
        }
    }

    let lower = src.to_ascii_lowercase();
    if let Some(cid) = lower.strip_prefix("cid:") {
        let key = cid.trim().trim_matches(['<', '>']);
        return cid_images.get(key).cloned();
    }
    if lower.starts_with("data:image/") {
        return (src.len() <= 180_000).then_some(src);
    }
    if !(lower.starts_with("https://") || lower.starts_with("http://")) {
        return None;
    }
    if lower.contains("pixel.gif")
        || lower.contains("spacer.gif")
        || lower.contains("blank.gif")
        || lower.contains("1x1.")
        || lower.contains("/track/open")
        || lower.contains("/wf/open")
        || lower.contains("mailtrack")
        || lower.contains("open.aspx")
        || lower.contains("trk/open")
    {
        return None;
    }
    Some(src)
}

fn parse_leading_px(val: &str) -> Option<u32> {
    let trimmed = val.trim();
    if trimmed.ends_with('%') {
        return None;
    }
    let digits: String = trimmed.chars().take_while(|c| c.is_ascii_digit()).collect();
    digits.parse::<u32>().ok()
}

fn extract_html_attr(tag: &str, attr_name: &str) -> Option<String> {
    let bytes = tag.as_bytes();
    let needle = attr_name.as_bytes();
    let mut i = 0;
    while i + needle.len() < bytes.len() {
        let boundary_ok = i == 0 || bytes[i - 1].is_ascii_whitespace() || bytes[i - 1] == b'/' || bytes[i - 1] == b'"' || bytes[i - 1] == b'\'';
        if boundary_ok && bytes[i..i + needle.len()].eq_ignore_ascii_case(needle) {
            let mut j = i + needle.len();
            while j < bytes.len() && bytes[j].is_ascii_whitespace() {
                j += 1;
            }
            if j < bytes.len() && bytes[j] == b'=' {
                j += 1;
                while j < bytes.len() && bytes[j].is_ascii_whitespace() {
                    j += 1;
                }
                if j >= bytes.len() {
                    return None;
                }
                let rest = &tag[j..];
                if let Some(q) = rest.strip_prefix('"') {
                    let end = q.find('"').unwrap_or(q.len());
                    return Some(q[..end].to_string());
                } else if let Some(q) = rest.strip_prefix('\'') {
                    let end = q.find('\'').unwrap_or(q.len());
                    return Some(q[..end].to_string());
                } else {
                    let end = rest.find(|c: char| c.is_ascii_whitespace() || c == '>').unwrap_or(rest.len());
                    return Some(rest[..end].to_string());
                }
            }
        }
        i += 1;
    }
    None
}

fn strip_html(html: &str) -> String {
    let mut out = String::with_capacity(html.len());
    let mut skip_block: Option<&str> = None;
    let mut i = 0;

    while i < html.len() {
        let rest = &html[i..];
        if rest.starts_with("<!--") {
            if let Some(end) = rest.find("-->") {
                i += end + 3;
                continue;
            }
            break;
        }
        if rest.starts_with('<') {
            if let Some(close) = rest.find('>') {
                let raw_tag = rest[1..close].trim();
                let tag_name: String = raw_tag
                    .chars()
                    .take_while(|c| !c.is_ascii_whitespace() && *c != '>')
                    .collect::<String>()
                    .to_ascii_lowercase();
                if let Some(end_tag) = skip_block {
                    if tag_name == end_tag {
                        skip_block = None;
                    }
                } else if tag_name == "style" {
                    skip_block = Some("/style");
                } else if tag_name == "script" {
                    skip_block = Some("/script");
                } else if tag_name == "title" {
                    skip_block = Some("/title");
                } else if matches!(
                    tag_name.as_str(),
                    "br" | "br/" | "/p" | "/div" | "/tr" | "/li" | "/h1" | "/h2" | "/h3" | "/h4" | "/h5" | "/h6" | "hr" | "hr/"
                ) {
                    out.push('\n');
                } else if matches!(tag_name.as_str(), "/td" | "/th") {
                    out.push(' ');
                }
                i += close + 1;
                continue;
            }
            break;
        }
        let ch = rest.chars().next().unwrap();
        if skip_block.is_none() {
            out.push(ch);
        }
        i += ch.len_utf8();
    }

    clean_invisible_chars(&decode_html_entities(&out))
}

fn decode_html_entities(input: &str) -> String {
    let mut out = String::with_capacity(input.len());
    let mut i = 0;
    while i < input.len() {
        let rest = &input[i..];
        if rest.starts_with('&')
            && let Some(semi) = rest[1..].find(';')
            && semi > 0
            && semi <= 16
        {
            let entity = &rest[1..1 + semi];
            if let Some(decoded) = resolve_html_entity(entity) {
                out.push_str(decoded.as_str());
                i += semi + 2;
                continue;
            }
        }
        let ch = rest.chars().next().unwrap();
        out.push(ch);
        i += ch.len_utf8();
    }
    out
}

fn resolve_html_entity(entity: &str) -> Option<String> {
    if let Some(num) = entity.strip_prefix('#') {
        let code = if let Some(hex) = num.strip_prefix('x').or_else(|| num.strip_prefix('X')) {
            u32::from_str_radix(hex, 16).ok()?
        } else {
            num.parse::<u32>().ok()?
        };
        if matches!(code, 0x00AD | 0x034F | 0x200B | 0x200C | 0x200D | 0xFEFF) {
            return Some(String::new());
        }
        if code == 0x00A0 {
            return Some(" ".into());
        }
        return char::from_u32(code).map(|c| c.to_string());
    }
    let named = match entity.to_ascii_lowercase().as_str() {
        "nbsp" | "ensp" | "emsp" | "thinsp" => " ",
        "amp" => "&",
        "lt" => "<",
        "gt" => ">",
        "quot" => "\"",
        "apos" => "'",
        "zwnj" | "zwj" | "shy" | "lrm" | "rlm" => "",
        "ndash" => "–",
        "mdash" => "—",
        "hellip" => "…",
        "lsquo" => "‘",
        "rsquo" => "’",
        "ldquo" => "“",
        "rdquo" => "”",
        "bull" => "•",
        "middot" => "·",
        "copy" => "©",
        "reg" => "®",
        "trade" => "™",
        "yen" => "¥",
        "euro" => "€",
        "pound" => "£",
        "times" => "×",
        "divide" => "÷",
        "laquo" => "«",
        "raquo" => "»",
        _ => return None,
    };
    Some(named.to_string())
}

fn clean_invisible_chars(input: &str) -> String {
    input
        .chars()
        .filter(|&c| !matches!(c, '\u{200B}' | '\u{200C}' | '\u{200D}' | '\u{FEFF}' | '\u{034F}' | '\u{00AD}'))
        .collect()
}

fn normalize_body_lines(text: &str) -> String {
    let mut lines = Vec::new();
    let mut prev_blank = true;
    for raw in text.lines() {
        let trimmed = raw.trim();
        if trimmed.is_empty() {
            if !prev_blank {
                lines.push(String::new());
                prev_blank = true;
            }
        } else {
            lines.push(trimmed.to_string());
            prev_blank = false;
        }
    }
    lines.join("\n").trim().to_string()
}

fn format_short_date(raw: &str) -> String {
    let trimmed = raw.trim();
    // E.g. "13-Dec-2026 14:30:00 +0800" -> "13 Dec 14:30"
    let parts: Vec<&str> = trimmed.split_whitespace().collect();
    if parts.len() >= 2 && parts[0].contains('-') {
        let d: Vec<&str> = parts[0].split('-').collect();
        if d.len() >= 2 {
            let hhmm = parts[1].get(..5).unwrap_or(parts[1]);
            return format!("{} {} {}", d[0], d[1], hhmm);
        }
    }
    // RFC 2822 e.g. "Sun, 13 Dec 2026 14:30:00 +0800"
    if parts.len() >= 5 {
        let hhmm = parts[4].get(..5).unwrap_or(parts[4]);
        return format!("{} {} {}", parts[1], parts[2], hhmm);
    }
    trimmed.chars().take(20).collect()
}

fn parse_date_timestamp(raw: &str) -> Option<i64> {
    let parts: Vec<&str> = raw.split_whitespace().collect();
    let (day, month_str, year, time_str) = if parts.len() >= 2 && parts[0].contains('-') {
        let d: Vec<&str> = parts[0].split('-').collect();
        if d.len() != 3 {
            return None;
        }
        (d[0].parse::<i64>().ok()?, d[1], d[2].parse::<i64>().ok()?, parts[1])
    } else if parts.len() >= 5 {
        let offset = usize::from(parts[0].ends_with(','));
        if parts.len() < offset + 4 {
            return None;
        }
        (
            parts[offset].parse::<i64>().ok()?,
            parts[offset + 1],
            parts[offset + 2].parse::<i64>().ok()?,
            parts[offset + 3],
        )
    } else {
        return None;
    };
    let month = match month_str.to_ascii_lowercase().as_str() {
        "jan" => 1,
        "feb" => 2,
        "mar" => 3,
        "apr" => 4,
        "may" => 5,
        "jun" => 6,
        "jul" => 7,
        "aug" => 8,
        "sep" => 9,
        "oct" => 10,
        "nov" => 11,
        "dec" => 12,
        _ => return None,
    };
    let t: Vec<&str> = time_str.split(':').collect();
    let hour = t.first()?.parse::<i64>().ok()?;
    let min = t.get(1)?.parse::<i64>().ok()?;
    let sec = t.get(2).and_then(|s| s.parse::<i64>().ok()).unwrap_or(0);
    // Howard Hinnant civil-to-days algorithm (UTC approximation for chronological sorting).
    let y = if month <= 2 { year - 1 } else { year };
    let era = if y >= 0 { y } else { y - 399 } / 400;
    let yoe = y - era * 400;
    let mp = if month > 2 { month - 3 } else { month + 9 };
    let doy = (153 * mp + 2) / 5 + day - 1;
    let doe = yoe * 365 + yoe / 4 - yoe / 100 + doy;
    let days = era * 146_097 + doe - 719_468;
    Some(days * 86_400 + hour * 3600 + min * 60 + sec)
}

fn unix_now() -> i64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_secs() as i64).unwrap_or(0)
}

// -------------------------------------------------------------------------------------------------
// Background watcher (merges game mails + 2-minute read-only IMAP polling)
// -------------------------------------------------------------------------------------------------

enum MailEvent {
    GameMails(Vec<MailItem>),
    RefreshNow,
}

pub struct MailWatch {
    pub updates: Receiver<MailSnapshot>,
    events: Sender<MailEvent>,
    stop: Arc<AtomicBool>,
}

impl MailWatch {
    pub fn start(data_dir: PathBuf, changed: Arc<AtomicU64>) -> Self {
        let (out_tx, updates) = mpsc::channel();
        let (ev_tx, ev_rx) = mpsc::channel::<MailEvent>();
        let stop = Arc::new(AtomicBool::new(false));
        let stop_thread = stop.clone();

        let _ = std::thread::Builder::new().name("westplay-mail".into()).spawn(move || {
            let mut snapshot = MailSnapshot::default();
            let mut last_changed = changed.load(Ordering::Acquire);
            let mut last_imap_poll: Option<Instant> = None;

            let initial_info = public_account_info(&data_dir);
            snapshot.imap_configured = initial_info.configured;
            snapshot.imap_email = initial_info.configured.then_some(initial_info.email);
            let _ = out_tx.send(snapshot.clone());

            while !stop_thread.load(Ordering::Relaxed) {
                let mut need_poll = false;
                let mut dirty = false;

                let cur_changed = changed.load(Ordering::Acquire);
                if cur_changed != last_changed {
                    last_changed = cur_changed;
                    need_poll = true;
                }

                match ev_rx.recv_timeout(Duration::from_secs(2)) {
                    Ok(first) => {
                        for event in std::iter::once(first).chain(ev_rx.try_iter()) {
                            match event {
                                MailEvent::GameMails(game) => {
                                    if snapshot.game != game {
                                        snapshot.game = game;
                                        dirty = true;
                                    }
                                }
                                MailEvent::RefreshNow => need_poll = true,
                            }
                        }
                    }
                    Err(RecvTimeoutError::Timeout) => {}
                    Err(RecvTimeoutError::Disconnected) => return,
                }

                let due = last_imap_poll.is_none_or(|t| t.elapsed() >= IMAP_POLL_EVERY);
                if need_poll || due {
                    match load_decrypted_account(&data_dir) {
                        Ok(Some(account)) => {
                            last_imap_poll = Some(Instant::now());
                            snapshot.imap_configured = true;
                            snapshot.imap_email = Some(account.email.clone());
                            match fetch_imap_inbox(
                                &account.host,
                                account.port,
                                &account.email,
                                &account.password,
                                IMAP_FETCH_LIMIT,
                            ) {
                                Ok(items) => {
                                    snapshot.imap = items;
                                    snapshot.imap_error = None;
                                    snapshot.imap_updated_at = Some(unix_now());
                                    dirty = true;
                                }
                                Err(err) => {
                                    log!("[mail] IMAP read failed: {err}");
                                    snapshot.imap_error = Some(err);
                                    dirty = true;
                                }
                            }
                        }
                        Ok(None) => {
                            last_imap_poll = Some(Instant::now());
                            if snapshot.imap_configured || !snapshot.imap.is_empty() || snapshot.imap_error.is_some() {
                                snapshot.imap_configured = false;
                                snapshot.imap_email = None;
                                snapshot.imap.clear();
                                snapshot.imap_error = None;
                                snapshot.imap_updated_at = None;
                                dirty = true;
                            }
                        }
                        Err(err) => {
                            last_imap_poll = Some(Instant::now());
                            snapshot.imap_configured = true;
                            snapshot.imap_error = Some(err);
                            dirty = true;
                        }
                    }
                }

                if dirty && out_tx.send(snapshot.clone()).is_err() {
                    return;
                }
            }
        });

        Self { updates, events: ev_tx, stop }
    }

    pub fn set_game_mails(&self, mails: Vec<MailItem>) {
        let _ = self.events.send(MailEvent::GameMails(mails));
    }

    pub fn refresh_now(&self) {
        let _ = self.events.send(MailEvent::RefreshNow);
    }
}

impl Drop for MailWatch {
    fn drop(&mut self) {
        self.stop.store(true, Ordering::Relaxed);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn decodes_rfc2047_base64_and_quoted_printable_headers() {
        let b64 = "=?UTF-8?B?5pel5pys6Kqe?= =?UTF-8?B?44OG44K544OI?=";
        assert_eq!(decode_mime_words(b64), "日本語テスト");

        let qp = "=?UTF-8?Q?Hello_=E4=B8=96=E7=95=8C?=";
        assert_eq!(decode_mime_words(qp), "Hello 世界");

        assert_eq!(clean_sender("\"MarkPlay Bot\" <bot@example.com>"), "MarkPlay Bot");
        assert_eq!(clean_sender("<driver@example.com>"), "driver@example.com");
    }

    #[test]
    fn decodes_quoted_printable_and_strips_html_bodies() {
        let qp_raw = b"Hello=20World=\r\n=E4=BD=A0=E5=A5=BD";
        let text = extract_readable_body(qp_raw, "text/plain; charset=utf-8", "quoted-printable");
        assert_eq!(text, "Hello World你好");

        let html_raw = b"<html><style>body{color:red}</style><body><p>Line 1</p><p>Line &amp; 2</p></body></html>";
        let plain = extract_readable_body(html_raw, "text/html; charset=utf-8", "7bit");
        assert_eq!(plain, "Line 1\nLine & 2");
    }

    #[test]
    fn parses_imap_fetch_records_with_literals() {
        let header = b"From: =?UTF-8?B?5Y+w54Gj5Ye656uZ?= <ops@example.com>\r\nSubject: =?UTF-8?Q?Route_=E9=80=9A=E7=9F=A5?=\r\nDate: Sun, 13 Dec 2026 14:30:00 +0800\r\nContent-Type: text/plain; charset=utf-8\r\n\r\n";
        let body = b"Convoy departs at 20:30.";
        let rec = ImapRecord {
            line: "* 12 FETCH (UID 409 FLAGS () INTERNALDATE \"13-Dec-2026 14:30:00 +0800\" BODY[HEADER.FIELDS (FROM SUBJECT DATE CONTENT-TYPE CONTENT-TRANSFER-ENCODING)] {150}\r\n BODY[TEXT]<0> {24}\r\n)\r\n".into(),
            literals: vec![header.to_vec(), body.to_vec()],
        };
        let item = parse_fetch_record(&rec).expect("parsed mail");
        assert_eq!(item.id, "imap:409");
        assert_eq!(item.source, MailSource::Imap);
        assert_eq!(item.sender, "台灣出站");
        assert_eq!(item.subject, "Route 通知");
        assert_eq!(item.body, "Convoy departs at 20:30.");
        assert!(item.unread);
    }

    #[test]
    fn parses_gmail_reversed_literal_order_body_before_headers() {
        let header = b"From: \"GitHub\" <noreply@github.com>\r\nSubject: =?UTF-8?B?5pu05paw6YCa55+l?=\r\nDate: Sun, 13 Dec 2026 14:35:00 +0800\r\nContent-Type: text/plain; charset=utf-8\r\n\r\n";
        let body = b"Build succeeded.";
        let rec = ImapRecord {
            line: "* 15 FETCH (UID 901 FLAGS (\\Seen) INTERNALDATE \"13-Dec-2026 14:35:00 +0800\" BODY[TEXT]<0> {16}\r\n BODY[HEADER.FIELDS (FROM SUBJECT DATE CONTENT-TYPE CONTENT-TRANSFER-ENCODING)] {130}\r\n)\r\n".into(),
            literals: vec![body.to_vec(), header.to_vec()],
        };
        let item = parse_fetch_record(&rec).expect("parsed gmail mail");
        assert_eq!(item.id, "imap:901");
        assert_eq!(item.sender, "GitHub");
        assert_eq!(item.subject, "更新通知");
        assert_eq!(item.body, "Build succeeded.");
        assert!(!item.unread);
    }

    #[test]
    fn parses_scs_game_save_mail_ctrl_and_mail_def_units() {
        let save_text = r#"
SiiNunit
{
mail_ctrl : _nameless.1 {
 inbox: 2
 inbox[0]: _nameless.m1
 inbox[1]: _nameless.m2
}
mail_def : _nameless.m1 {
 id: 10
 mail_text_ref: "mailtext.bank.offer"
 param_keys: 1
 param_keys[0]: "$AMOUNT$"
 param_values: 1
 param_values[0]: "400,000"
 read: true
}
mail_def : _nameless.m2 {
 id: 11
 mail_text_ref: "mailtext.ovs.upd_routes"
 param_keys: 1
 param_keys[0]: "$CITIES$"
 param_values: 1
 param_values[0]: "Berlin, Hamburg"
 read: false
}
}
"#;
        let units = sii::parse(save_text);
        let mut templates = HashMap::new();
        templates.insert(
            "mailtext.ovs.upd_routes".into(),
            MailTemplate {
                sender: "Special Transport".into(),
                subject: "New Routes".into(),
                body: "<color value=FF00FF00>Available in</color><br>$CITIES$".into(),
            },
        );
        let items = parse_game_mails(&units, &templates, None, Some("en_us"));
        assert_eq!(items.len(), 2);
        assert_eq!(items[0].subject, "New Routes");
        assert_eq!(items[0].body, "Available in\nBerlin, Hamburg");
        assert!(items[0].unread);
        assert_eq!(items[1].sender, "Bank");
        assert!(!items[1].unread);

        // Built-in localized fallback when `.sii` templates are absent and `param_values` are empty.
        let zh_items = parse_game_mails(&units, &HashMap::new(), None, Some("zh_tw"));
        assert_eq!(zh_items[0].sender, "特種運輸部門");
        assert_eq!(zh_items[0].subject, "特種運輸新路線開放通知");
        assert!(zh_items[0].body.contains("Berlin, Hamburg"));
    }

    #[test]
    fn decodes_nested_multipart_mixed_alternative_base64_body() {
        let raw = concat!(
            "--outer\r\n",
            "Content-Type: multipart/alternative; boundary=\"inner\"\r\n\r\n",
            "--inner\r\n",
            "Content-Type: text/plain; charset=utf-8\r\n",
            "Content-Transfer-Encoding: base64\r\n\r\n",
            "5pu05paw6YCa55+l\r\n",
            "--inner--\r\n",
            "--outer--\r\n"
        );
        let text = extract_readable_body(raw.as_bytes(), "multipart/mixed; boundary=\"outer\"", "7bit");
        assert_eq!(text, "更新通知");
    }

    #[test]
    fn decodes_big5_body_headers_and_raw_multipart_parts() {
        // Real Big5 bytes for "親愛的" (BF CB B7 52 AA BA) and "臺幣轉帳金額" (BB 4F B9 F4 C2 E0 B1 62 AA F7 C3 42).
        let big5_greeting: &[u8] = &[0xBF, 0xCB, 0xB7, 0x52, 0xAA, 0xBA, b' ', b'M', b'a', b'r', b'k'];
        let text = extract_readable_body(big5_greeting, "text/plain; charset=\"big5\"", "8bit");
        assert_eq!(text, "親愛的 Mark");

        // Raw 8-bit Big5 inside a multipart HTML part with `<meta charset=big5>` fallback.
        let mut raw_multipart = Vec::new();
        raw_multipart.extend_from_slice(b"--bnd\r\nContent-Type: text/html; charset=big5\r\nContent-Transfer-Encoding: 8bit\r\n\r\n<p>");
        raw_multipart.extend_from_slice(&[0xBB, 0x4F, 0xB9, 0xF4, 0xC2, 0xE0, 0xB1, 0x62, 0xAA, 0xF7, 0xC3, 0x42]);
        raw_multipart.extend_from_slice(b"</p>\r\n--bnd--\r\n");
        let parsed = extract_readable_body(&raw_multipart, "multipart/alternative; boundary=bnd", "7bit");
        assert_eq!(parsed, "臺幣轉帳金額");

        // RFC 2047 Big5 Base64 header ("親愛的" = v8u3Uqq6).
        assert_eq!(decode_mime_words("=?BIG5?B?v8u3Uqq6?="), "親愛的");
    }

    #[test]
    fn strips_html_entities_zwnj_truncated_qp_and_extracts_images() {
        // Truncated QP tail (`=8`) after valid UTF-8 text must be dropped cleanly.
        let qp_cut = b"Hello=20=E4=B8=96=E7=95=8C=8";
        let text = extract_readable_body(qp_cut, "text/plain; charset=utf-8", "quoted-printable");
        assert_eq!(text, "Hello 世界");

        // Multipart/alternative: plain text body + HTML with real photo + 1x1 tracking pixel + `&zwnj;` preheader.
        let raw = concat!(
            "--mix\r\n",
            "Content-Type: text/plain; charset=utf-8\r\n\r\n",
            "Selfie post\r\n",
            "--mix\r\n",
            "Content-Type: text/html; charset=utf-8\r\n\r\n",
            "<html><body>",
            "<!-- MSO comment hidden -->",
            "<p>Promo&zwnj;&zwnj;&#8204; &#x4E2D;&#25991;</p>",
            "<img src=\"https://cdn.example.com/pixel.gif\" width=\"1\" height=\"1\" />",
            "<img src=\"https://cdn.example.com/photo.jpg?a=1&amp;b=2\" width=\"600\" />",
            "</body></html>\r\n",
            "--mix--\r\n"
        );
        let (body, images) = extract_mail_content(raw.as_bytes(), "multipart/alternative; boundary=mix", "7bit");
        assert_eq!(body, "Selfie post");
        assert_eq!(images, vec!["https://cdn.example.com/photo.jpg?a=1&b=2".to_string()]);

        // HTML-only email strips `&zwnj;` and decodes numeric entities cleanly.
        let html_only = b"<p>UNIQLO&zwnj;&zwnj; &#x53F0;&#28771;</p>";
        assert_eq!(extract_readable_body(html_only, "text/html; charset=utf-8", "7bit"), "UNIQLO 台灣");
    }

    #[test]
    fn quotes_imap_strings_and_roundtrips_dpapi() {
        assert_eq!(imap_quote(r#"a"b\c"#), r#""a\"b\\c""#);
        let secret = b"abcd efgh ijkl mnop";
        let enc = dpapi_encrypt(secret).expect("dpapi encrypt");
        assert_ne!(enc.as_slice(), secret);
        let dec = dpapi_decrypt(&enc).expect("dpapi decrypt");
        assert_eq!(dec.as_slice(), secret);
    }
}
