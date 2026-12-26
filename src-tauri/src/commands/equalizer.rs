use tauri::State;

use crate::core::models::EqualizerConfig;
use crate::core::state::AppState;

#[tauri::command]
pub fn apply_equalizer(
    state: State<'_, AppState>,
    config: EqualizerConfig,
) -> Result<(), String> {
    let mut guard = state
        .equalizer
        .lock()
        .map_err(|_| "No se pudo actualizar la configuración del ecualizador.".to_string())?;
    *guard = Some(config);
    Ok(())
}
