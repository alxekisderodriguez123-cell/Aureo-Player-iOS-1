use tauri::State;

use crate::core::db;
use crate::core::models::Playlist;
use crate::core::state::AppState;

#[tauri::command]
pub fn create_playlist(
    state: State<'_, AppState>,
    name: String,
    track_ids: Option<Vec<String>>,
) -> Result<Playlist, String> {
    let conn = state
        .db
        .lock()
        .map_err(|_| "No se pudo acceder a la base de datos SQLite.".to_string())?;
    db::create_playlist(&conn, &name, track_ids.as_deref().unwrap_or(&[]))
}

#[tauri::command]
pub fn rename_playlist(
    state: State<'_, AppState>,
    id: String,
    name: String,
) -> Result<Playlist, String> {
    let conn = state
        .db
        .lock()
        .map_err(|_| "No se pudo acceder a la base de datos SQLite.".to_string())?;
    db::rename_playlist(&conn, &id, &name)
}

#[tauri::command]
pub fn delete_playlist(state: State<'_, AppState>, id: String) -> Result<bool, String> {
    let conn = state
        .db
        .lock()
        .map_err(|_| "No se pudo acceder a la base de datos SQLite.".to_string())?;
    db::delete_playlist(&conn, &id)
}

#[tauri::command]
pub fn add_tracks_to_playlist(
    state: State<'_, AppState>,
    playlist_id: String,
    track_ids: Vec<String>,
) -> Result<Playlist, String> {
    let conn = state
        .db
        .lock()
        .map_err(|_| "No se pudo acceder a la base de datos SQLite.".to_string())?;
    db::add_tracks_to_playlist(&conn, &playlist_id, &track_ids)
}

#[tauri::command]
pub fn remove_track_from_playlist(
    state: State<'_, AppState>,
    playlist_id: String,
    track_id: String,
) -> Result<Playlist, String> {
    let conn = state
        .db
        .lock()
        .map_err(|_| "No se pudo acceder a la base de datos SQLite.".to_string())?;
    db::remove_track_from_playlist(&conn, &playlist_id, &track_id)
}

#[tauri::command]
pub fn export_playlist(_id: String, _format: String) -> Result<String, String> {
    Err("La exportación JSON/M3U8 nativa se implementará en la Fase 5.".to_string())
}
