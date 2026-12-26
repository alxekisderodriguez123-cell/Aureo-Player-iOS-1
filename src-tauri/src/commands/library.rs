use tauri::{AppHandle, Emitter, Manager, State};
use tauri_plugin_dialog::DialogExt;

use crate::core::db;
use crate::core::models::{DuplicateGroup, LibrarySnapshot, LyricLine, ScanResult};
use crate::core::scanner;
use crate::core::state::AppState;

#[tauri::command]
pub fn load_library(state: State<'_, AppState>) -> Result<LibrarySnapshot, String> {
    let conn = state
        .db
        .lock()
        .map_err(|_| "No se pudo acceder a la base de datos SQLite.".to_string())?;
    db::load_library_snapshot(&conn)
}

#[tauri::command]
pub async fn scan_library(
    app: AppHandle,
    folders: Option<Vec<String>>,
) -> Result<ScanResult, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let state = app.state::<AppState>();

        // Prevent overlapping scans cleanly.
        {
            let mut active = state
                .scan_in_progress
                .lock()
                .map_err(|_| "No se pudo verificar el estado del escaneo.".to_string())?;
            if *active {
                return Err("Ya hay un escaneo de biblioteca en curso.".to_string());
            }
            *active = true;
        }

        let result = (|| -> Result<ScanResult, String> {
            let (target_folders, excluded_paths, existing_audio, existing_videos) = {
                let conn = state
                    .db
                    .lock()
                    .map_err(|_| "No se pudo abrir la conexión SQLite.".to_string())?;
                let saved_folders = db::load_indexed_folders(&conn)?;
                let target = match folders {
                    Some(list) if !list.is_empty() => list,
                    _ => saved_folders,
                };
                let excluded = db::load_excluded_paths(&conn)?;
                let audio_meta = db::load_existing_audio_meta(&conn)?;
                let video_meta = db::load_existing_video_meta(&conn)?;
                (target, excluded, audio_meta, video_meta)
            };

            let app_for_events = app.clone();
            let scan_output = scanner::run_incremental_scan(
                &target_folders,
                &excluded_paths,
                &state.artwork_dir,
                &existing_audio,
                &existing_videos,
                |progress| {
                    let _ = app_for_events.emit("library://scan-progress", progress);
                },
            );

            let scanned_at = db::now_ms();
            let snapshot = {
                let conn = state
                    .db
                    .lock()
                    .map_err(|_| "No se pudo guardar el resultado del escaneo.".to_string())?;
                db::apply_scan_changes(
                    &conn,
                    &scan_output.upserted_audio,
                    &scan_output.removed_audio_paths,
                    &scan_output.upserted_videos,
                    &scan_output.removed_video_paths,
                    scanned_at,
                )?;
                db::load_library_snapshot(&conn)?
            };

            Ok(ScanResult {
                snapshot,
                report: scan_output.report,
            })
        })();

        if let Ok(mut active) = state.scan_in_progress.lock() {
            *active = false;
        }

        result
    })
    .await
    .map_err(|e| format!("Error ejecutando el escaneo en segundo plano: {e}"))?
}

#[tauri::command]
pub async fn pick_folder(app: AppHandle) -> Result<Option<String>, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let picked = app
            .dialog()
            .file()
            .set_title("Seleccionar carpeta multimedia")
            .blocking_pick_folder();

        Ok(picked.and_then(|fp| fp.as_path().map(|p| p.to_string_lossy().to_string())))
    })
    .await
    .map_err(|e| format!("No se pudo abrir el selector de carpetas: {e}"))?
}

#[tauri::command]
pub fn add_indexed_folder(
    state: State<'_, AppState>,
    folder_path: String,
) -> Result<Vec<String>, String> {
    let conn = state
        .db
        .lock()
        .map_err(|_| "No se pudo acceder a la base de datos SQLite.".to_string())?;
    db::add_indexed_folder(&conn, &folder_path)
}

#[tauri::command]
pub fn remove_indexed_folder(
    state: State<'_, AppState>,
    folder_path: String,
    remove_items: bool,
) -> Result<LibrarySnapshot, String> {
    let conn = state
        .db
        .lock()
        .map_err(|_| "No se pudo acceder a la base de datos SQLite.".to_string())?;
    db::remove_indexed_folder(&conn, &folder_path, remove_items)
}

#[tauri::command]
pub fn add_excluded_path(
    state: State<'_, AppState>,
    path_prefix: String,
) -> Result<Vec<String>, String> {
    let conn = state
        .db
        .lock()
        .map_err(|_| "No se pudo acceder a la base de datos SQLite.".to_string())?;
    db::add_excluded_path(&conn, &path_prefix)
}

#[tauri::command]
pub fn remove_excluded_path(
    state: State<'_, AppState>,
    path_prefix: String,
) -> Result<Vec<String>, String> {
    let conn = state
        .db
        .lock()
        .map_err(|_| "No se pudo acceder a la base de datos SQLite.".to_string())?;
    db::remove_excluded_path(&conn, &path_prefix)
}

#[tauri::command]
pub fn toggle_favorite(
    state: State<'_, AppState>,
    track_id: String,
) -> Result<Vec<String>, String> {
    let conn = state
        .db
        .lock()
        .map_err(|_| "No se pudo acceder a la base de datos SQLite.".to_string())?;
    db::toggle_favorite(&conn, &track_id)
}

#[tauri::command]
pub fn find_duplicates(state: State<'_, AppState>) -> Result<Vec<DuplicateGroup>, String> {
    let conn = state
        .db
        .lock()
        .map_err(|_| "No se pudo acceder a la base de datos SQLite.".to_string())?;
    db::find_duplicate_tracks(&conn)
}

#[tauri::command]
pub fn get_lyrics(_file_path: String) -> Result<Vec<LyricLine>, String> {
    Err("El lector nativo de letras (.lrc / SYLT / USLT) se implementará en la Fase 3.".to_string())
}
