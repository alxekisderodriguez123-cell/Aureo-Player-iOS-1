use std::path::PathBuf;
use std::sync::Mutex;

use rusqlite::Connection;

use super::models::EqualizerConfig;

pub struct AppState {
    pub db: Mutex<Connection>,
    pub artwork_dir: PathBuf,
    pub scan_in_progress: Mutex<bool>,
    pub equalizer: Mutex<Option<EqualizerConfig>>,
}

impl AppState {
    pub fn new(conn: Connection, artwork_dir: PathBuf) -> Self {
        Self {
            db: Mutex::new(conn),
            artwork_dir,
            scan_in_progress: Mutex::new(false),
            equalizer: Mutex::new(None),
        }
    }
}
