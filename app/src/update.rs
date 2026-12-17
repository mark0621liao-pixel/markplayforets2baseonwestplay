//! MarkPlay auto-updater powered by `tauri-plugin-updater` v2.
//! Checks the main repository's GitHub Release feed (`latest.json` for stable releases, plus
//! `beta.json` when the user opts in to Beta updates), verifies Ed25519 Minisign signatures using
//! the embedded public key, streams download progress to the companion UI, stops the WebView2 host
//! cleanly before launching the installer, and restarts MarkPlay.

use std::cmp::Ordering;
use std::sync::Mutex;
use std::time::Duration;

use serde::Serialize;
use tauri::{AppHandle, Emitter, Manager, State, Url};
use tauri_plugin_updater::{Update, Updater, UpdaterExt};

/// Delay before the first background update check after startup, and interval between periodic checks.
const INITIAL_DELAY: Duration = Duration::from_secs(5);
const CHECK_EVERY: Duration = Duration::from_secs(4 * 60 * 60);

const STABLE_FEED: &str =
    "https://github.com/markliao9453-pixelneon/markplayforets2baseonwestplay/releases/latest/download/latest.json";
const BETA_FEED: &str =
    "https://github.com/markliao9453-pixelneon/markplayforets2baseonwestplay/releases/latest/download/beta.json";

#[derive(Default)]
pub struct Updates {
    offer: Mutex<Option<Offer>>,
}

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Offer {
    pub version: String,
    pub notes: String,
    pub date: Option<String>,
}

#[derive(Clone, Debug, Serialize)]
struct Progress {
    done: u64,
    total: Option<u64>,
}

fn offer_from(update: &Update) -> Offer {
    let date = update
        .date
        .as_ref()
        .and_then(|d| d.to_string().split(' ').next().map(str::to_owned));
    Offer {
        version: update.version.clone(),
        notes: update.body.clone().unwrap_or_default(),
        date,
    }
}

fn is_prerelease(version: &str) -> bool {
    version.split('+').next().unwrap_or(version).contains('-')
}

fn split_version(raw: &str) -> (Vec<u64>, Option<Vec<&str>>) {
    let clean = raw.trim().trim_start_matches(['v', 'V']);
    let without_build = clean.split('+').next().unwrap_or(clean);
    let (core_str, pre_str) = match without_build.split_once('-') {
        Some((core, pre)) if !pre.is_empty() => (core, Some(pre)),
        Some((core, _)) => (core, None),
        None => (without_build, None),
    };
    let core = core_str.split('.').map(|part| part.parse::<u64>().unwrap_or(0)).collect();
    let pre = pre_str.map(|s| s.split('.').collect());
    (core, pre)
}

/// SemVer 2.0 ordering including `-beta.N` prereleases (`2.5.0` > `2.5.0-beta.10` > `2.5.0-beta.2` > `2.4.10`).
fn compare_versions(a: &str, b: &str) -> Ordering {
    let (ca, pa) = split_version(a);
    let (cb, pb) = split_version(b);
    let core_len = ca.len().max(cb.len());
    for i in 0..core_len {
        let ord = ca.get(i).copied().unwrap_or(0).cmp(&cb.get(i).copied().unwrap_or(0));
        if ord != Ordering::Equal {
            return ord;
        }
    }
    match (pa, pb) {
        (None, None) => Ordering::Equal,
        (None, Some(_)) => Ordering::Greater,
        (Some(_), None) => Ordering::Less,
        (Some(va), Some(vb)) => {
            let pre_len = va.len().max(vb.len());
            for i in 0..pre_len {
                match (va.get(i), vb.get(i)) {
                    (None, Some(_)) => return Ordering::Less,
                    (Some(_), None) => return Ordering::Greater,
                    (Some(sa), Some(sb)) => {
                        let ord = match (sa.parse::<u64>(), sb.parse::<u64>()) {
                            (Ok(na), Ok(nb)) => na.cmp(&nb),
                            (Ok(_), Err(_)) => Ordering::Less,
                            (Err(_), Ok(_)) => Ordering::Greater,
                            (Err(_), Err(_)) => sa.cmp(sb),
                        };
                        if ord != Ordering::Equal {
                            return ord;
                        }
                    }
                    (None, None) => {}
                }
            }
            Ordering::Equal
        }
    }
}

fn build_updater(app: &AppHandle, endpoint: &str) -> Result<Updater, String> {
    let url = Url::parse(endpoint).map_err(|e| e.to_string())?;
    app.updater_builder()
        .endpoints(vec![url])
        .map_err(|e| e.to_string())?
        .build()
        .map_err(|e| e.to_string())
}

async fn check_endpoint(app: &AppHandle, endpoint: &str) -> Result<Option<Update>, String> {
    let updater = build_updater(app, endpoint)?;
    updater.check().await.map_err(|e| e.to_string())
}

/// Picks the newest available update for the user's selected channel (`latest.json` only for Stable;
/// both `latest.json` and `beta.json` when Beta updates are enabled).
async fn find_update(app: &AppHandle) -> Result<Option<Update>, String> {
    let want_beta = crate::receive_beta_updates(app);
    let stable_res = check_endpoint(app, STABLE_FEED).await;
    if !want_beta {
        return match stable_res {
            Ok(Some(u)) if is_prerelease(&u.version) => Ok(None),
            other => other,
        };
    }

    let (stable, stable_err) = match stable_res {
        Ok(found) => (found, None),
        Err(error) => {
            westplay_host::log!("[update] stable feed check failed: {error}");
            (None, Some(error))
        }
    };

    let (beta, beta_err) = match check_endpoint(app, BETA_FEED).await {
        Ok(found) => (found, None),
        Err(error) => {
            westplay_host::log!("[update] beta feed check failed: {error}");
            (None, Some(error))
        }
    };

    match (stable, beta) {
        (Some(s), Some(b)) => {
            if compare_versions(&b.version, &s.version) == Ordering::Greater {
                Ok(Some(b))
            } else {
                Ok(Some(s))
            }
        }
        (Some(s), None) => Ok(Some(s)),
        (None, Some(b)) => Ok(Some(b)),
        (None, None) => match (stable_err, beta_err) {
            (Some(err), Some(_)) => Err(err),
            _ => Ok(None),
        },
    }
}

async fn check_once(app: &AppHandle) -> Option<Offer> {
    let _guard = crate::auto_exit::guard_updating(app);
    let found = match find_update(app).await {
        Ok(found) => found,
        Err(error) => {
            westplay_host::log!("[update] check failed: {error}");
            return None;
        }
    };
    let offer = found.as_ref().map(offer_from);
    if let Some(state) = app.try_state::<Updates>()
        && let Ok(mut slot) = state.offer.lock()
    {
        *slot = offer.clone();
    }
    if let Some(ref offer) = offer {
        westplay_host::log!("[update] found MarkPlay {}", offer.version);
        let _ = app.emit("update-found", offer);
    } else {
        let _ = app.emit("update-cleared", ());
    }
    offer
}

/// Triggers an immediate background re-check (used when the user toggles the Beta channel switch).
pub fn recheck_in_background(app: &AppHandle) {
    let handle = app.clone();
    tauri::async_runtime::spawn(async move {
        let _ = check_once(&handle).await;
    });
}

/// Starts periodic background update checks (initial check after a short delay, then every 4 hours).
pub fn watch(app: &AppHandle) {
    let handle = app.clone();
    let _ = std::thread::Builder::new().name("markplay-updater".into()).spawn(move || {
        std::thread::sleep(INITIAL_DELAY);
        loop {
            let _ = tauri::async_runtime::block_on(check_once(&handle));
            std::thread::sleep(CHECK_EVERY);
        }
    });
}

#[tauri::command]
pub fn update_offer(updates: State<Updates>) -> Option<Offer> {
    updates.offer.lock().ok().and_then(|slot| slot.clone())
}

#[tauri::command]
pub async fn look_for_update(app: AppHandle) -> Option<Offer> {
    check_once(&app).await
}

#[tauri::command]
pub async fn install_update(app: AppHandle) -> Result<(), String> {
    let _guard = crate::auto_exit::guard_updating(&app);
    if crate::setup::game_running() {
        return Err("gameRunning".into());
    }
    let update = find_update(&app).await?.ok_or_else(|| "no update available".to_owned())?;

    let mut done: u64 = 0;
    let progress_app = app.clone();
    let finish_app = app.clone();
    update
        .download_and_install(
            move |chunk, total| {
                done = done.saturating_add(chunk as u64);
                let _ = progress_app.emit("update-progress", Progress { done, total });
            },
            move || {
                westplay_host::log!("[update] download complete, stopping host for installer");
                crate::stop_host(&finish_app);
            },
        )
        .await
        .map_err(|e| e.to_string())?;

    app.restart();
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn distinguishes_stable_and_prerelease_versions() {
        assert!(!is_prerelease("2.5.0"));
        assert!(!is_prerelease("2.5.1"));
        assert!(!is_prerelease("2.5.0+build.1"));
        assert!(is_prerelease("2.5.0-beta.1"));
        assert!(is_prerelease("2.6.0-rc.1+abc"));
    }

    #[test]
    fn orders_stable_and_beta_versions_by_semver() {
        assert_eq!(compare_versions("2.5.0", "2.5.0-beta.2"), Ordering::Greater);
        assert_eq!(compare_versions("2.5.0-beta.10", "2.5.0-beta.2"), Ordering::Greater);
        assert_eq!(compare_versions("2.5.0-beta.2", "2.5.0-beta.1"), Ordering::Greater);
        assert_eq!(compare_versions("2.5.0-beta.1", "2.4.10"), Ordering::Greater);
        assert_eq!(compare_versions("2.6.0-beta.1", "2.5.1"), Ordering::Greater);
        assert_eq!(compare_versions("2.5.0", "2.5.0"), Ordering::Equal);
    }
}
