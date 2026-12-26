#[tauri::command]
pub fn playback_play(_file_path: String) -> Result<(), String> {
    Err("El motor de reproducción GStreamer se implementará en la Fase 3.".to_string())
}

#[tauri::command]
pub fn playback_toggle() -> Result<(), String> {
    Err("El motor de reproducción GStreamer se implementará en la Fase 3.".to_string())
}

#[tauri::command]
pub fn playback_seek(_position_ms: u64) -> Result<(), String> {
    Err("El motor de reproducción GStreamer se implementará en la Fase 3.".to_string())
}

#[tauri::command]
pub fn playback_set_volume(_volume: f32) -> Result<(), String> {
    Err("El motor de reproducción GStreamer se implementará en la Fase 3.".to_string())
}

#[tauri::command]
pub fn playback_stop() -> Result<(), String> {
    Err("El motor de reproducción GStreamer se implementará en la Fase 3.".to_string())
}
