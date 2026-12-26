use std::sync::Mutex;

use super::models::{EqualizerConfig, LibrarySnapshot};

#[derive(Default)]
pub struct AppState {
    pub library: Mutex<LibrarySnapshot>,
    pub equalizer: Mutex<Option<EqualizerConfig>>,
}
