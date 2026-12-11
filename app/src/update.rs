//! MarkPlay updates: upstream WestPlay auto-updates are intentionally disabled so official closed-source
//! releases never overwrite MarkPlay.

use serde::Serialize;
use tauri::{AppHandle, State};

/// Placeholder state kept for Tauri state management compatibility.
#[derive(Default)]
pub struct Updates;

/// An update offer, kept for companion IPC compatibility.
#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Offer {
    version: String,
    notes: String,
    date: Option<String>,
}

/// Auto-update checks are disabled in MarkPlay.
pub fn watch(_app: &AppHandle) {}

#[tauri::command]
pub fn update_offer(_updates: State<Updates>) -> Option<Offer> {
    None
}

#[tauri::command]
pub async fn look_for_update(_app: AppHandle) -> Option<Offer> {
    None
}

#[tauri::command]
pub async fn install_update(_app: AppHandle) -> Result<(), String> {
    Err("disabled".into())
}
