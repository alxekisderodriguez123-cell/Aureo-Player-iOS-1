pub mod commands;
pub mod core;

use tauri::Manager;

use core::db;
use core::state::AppState;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .setup(|app| {
            let app_data_dir = app
                .path()
                .app_data_dir()
                .map_err(|e| format!("No se pudo obtener el directorio de datos de Aureo Player: {e}"))?;
            let db_path = app_data_dir.join("aureo_library.db");
            let artwork_dir = app_data_dir.join("artwork");

            std::fs::create_dir_all(&artwork_dir)?;
            let conn = db::open_database(&db_path)?;

            app.manage(AppState::new(conn, artwork_dir));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::get_runtime_status,
            commands::library::load_library,
            commands::library::scan_library,
            commands::library::pick_folder,
            commands::library::add_indexed_folder,
            commands::library::remove_indexed_folder,
            commands::library::add_excluded_path,
            commands::library::remove_excluded_path,
            commands::library::toggle_favorite,
            commands::library::find_duplicates,
            commands::library::get_lyrics,
            commands::playlists::create_playlist,
            commands::playlists::rename_playlist,
            commands::playlists::delete_playlist,
            commands::playlists::add_tracks_to_playlist,
            commands::playlists::remove_track_from_playlist,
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
