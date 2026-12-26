pub mod commands;
pub mod core;

use core::state::AppState;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(AppState::default())
        .invoke_handler(tauri::generate_handler![
            commands::get_runtime_status,
            commands::library::load_library,
            commands::library::scan_library,
            commands::library::get_lyrics,
            commands::playlists::create_playlist,
            commands::playlists::rename_playlist,
            commands::playlists::delete_playlist,
            commands::playlists::export_playlist,
            commands::playback::playback_play,
            commands::playback::playback_toggle,
            commands::playback::playback_seek,
            commands::playback::playback_set_volume,
            commands::playback::playback_stop,
            commands::equalizer::apply_equalizer,
        ])
        .run(tauri::generate_context!())
        .expect("error al iniciar Aureo Player");
}
