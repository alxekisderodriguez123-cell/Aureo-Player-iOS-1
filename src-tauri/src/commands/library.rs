use tauri::State;

use crate::core::models::{LibrarySnapshot, LyricLine};
use crate::core::state::AppState;

#[tauri::command]
pub fn load_library(state: State<'_, AppState>) -> Result<LibrarySnapshot, String> {
    let guard = state
        .library
        .lock()
        .map_err(|_| "No se pudo acceder al estado de la biblioteca.".to_string())?;
    Ok(guard.clone())
}

#[tauri::command]
pub fn scan_library(_folders: Vec<String>) -> Result<LibrarySnapshot, String> {
    Err("El escáner local (walkdir + notify + lofty) se implementará en la Fase 2.".to_string())
}

#[tauri::command]
pub fn get_lyrics(_file_path: String) -> Result<Vec<LyricLine>, String> {
    Err("El lector nativo de letras (.lrc / SYLT / USLT) se implementará en la Fase 2.".to_string())
}
