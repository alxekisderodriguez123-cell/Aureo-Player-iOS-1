pub mod equalizer;
pub mod library;
pub mod playback;
pub mod playlists;

use crate::core::models::RuntimeStatus;

#[tauri::command]
pub fn get_runtime_status() -> RuntimeStatus {
    RuntimeStatus::default()
}
