use crate::core::models::Playlist;

#[tauri::command]
pub fn create_playlist(_name: String) -> Result<Playlist, String> {
    Err("La persistencia SQLite de playlists se implementará en la Fase 2.".to_string())
}

#[tauri::command]
pub fn rename_playlist(_id: String, _name: String) -> Result<Playlist, String> {
    Err("La persistencia SQLite de playlists se implementará en la Fase 2.".to_string())
}

#[tauri::command]
pub fn delete_playlist(_id: String) -> Result<bool, String> {
    Err("La persistencia SQLite de playlists se implementará en la Fase 2.".to_string())
}

#[tauri::command]
pub fn export_playlist(_id: String, _format: String) -> Result<String, String> {
    Err("La exportación JSON/M3U8 nativa se implementará en la Fase 5.".to_string())
}
