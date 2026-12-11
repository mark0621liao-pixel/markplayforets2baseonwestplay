//! MarkPlay auto-updater powered by `tauri-plugin-updater` v2.
//! Checks the public `markplay-releases` GitHub Release feed (`latest.json`), verifies Ed25519
//! Minisign signatures using the embedded public key, streams download progress to the companion UI,
//! stops the WebView2 host cleanly before launching the installer, and restarts MarkPlay.

use std::sync::Mutex;
use std::time::Duration;

use serde::Serialize;
use tauri::{AppHandle, Emitter, Manager, State};
use tauri_plugin_updater::UpdaterExt;

/// Delay before the first background update check after startup, and interval between periodic checks.
const INITIAL_DELAY: Duration = Duration::from_secs(5);
const CHECK_EVERY: Duration = Duration::from_secs(4 * 60 * 60);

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

fn offer_from(update: &tauri_plugin_updater::Update) -> Offer {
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

async fn check_once(app: &AppHandle) -> Option<Offer> {
    let updater = match app.updater() {
        Ok(updater) => updater,
        Err(error) => {
            westplay_host::log!("[update] updater unavailable: {error}");
            return None;
        }
    };
    let found = match updater.check().await {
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
    }
    offer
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
    if crate::setup::game_running() {
        return Err("gameRunning".into());
    }
    let updater = app.updater().map_err(|e| e.to_string())?;
    let update = updater
        .check()
        .await
        .map_err(|e| e.to_string())?
        .ok_or_else(|| "no update available".to_owned())?;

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
