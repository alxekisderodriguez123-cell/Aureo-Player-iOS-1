use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LyricWord {
    pub start_ms: u64,
    pub end_ms: u64,
    pub text: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LyricLine {
    pub time_ms: u64,
    pub end_time_ms: Option<u64>,
    pub text: String,
    pub words: Option<Vec<LyricWord>>,
    pub is_synchronized: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AudioTrack {
    pub id: String,
    pub file_path: String,
    pub title: String,
    pub artist: String,
    pub album: String,
    pub duration_ms: u64,
    pub cover_url: Option<String>,
    pub added_at: i64,
    pub modified_at: Option<i64>,
    pub size_bytes: Option<u64>,
    pub mime_type: Option<String>,
    pub bitrate_kbps: Option<u32>,
    pub sample_rate_hz: Option<u32>,
    pub has_embedded_lyrics: Option<bool>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct VideoMediaItem {
    pub id: String,
    pub file_path: String,
    pub title: String,
    pub folder: String,
    /// `None` when video duration could not be reliably extracted.
    pub duration_ms: Option<u64>,
    pub width: Option<u32>,
    pub height: Option<u32>,
    pub size_bytes: Option<u64>,
    pub mime_type: Option<String>,
    pub thumbnail_url: Option<String>,
    pub added_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Playlist {
    pub id: String,
    pub name: String,
    pub created_at: i64,
    pub track_ids: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DuplicateGroup {
    pub signature: String,
    pub tracks: Vec<AudioTrack>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct EqualizerConfig {
    pub enabled: bool,
    pub preset: String,
    pub bands_db: Vec<f32>,
    pub bass_boost: f32,
    pub spatial_effect: f32,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LibrarySnapshot {
    pub tracks: Vec<AudioTrack>,
    pub videos: Vec<VideoMediaItem>,
    pub playlists: Vec<Playlist>,
    pub favorite_ids: Vec<String>,
    pub history_ids: Vec<String>,
    pub watched_folders: Vec<String>,
    pub excluded_paths: Vec<String>,
    pub last_scanned_at: Option<i64>,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ScanReport {
    pub added_audio: usize,
    pub updated_audio: usize,
    pub removed_audio: usize,
    pub unchanged_audio: usize,
    pub added_videos: usize,
    pub updated_videos: usize,
    pub removed_videos: usize,
    pub unchanged_videos: usize,
    pub warnings: Vec<String>,
    pub duration_ms: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ScanResult {
    pub snapshot: LibrarySnapshot,
    pub report: ScanReport,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ScanProgressEvent {
    pub phase: String,
    pub scanned: usize,
    pub added: usize,
    pub updated: usize,
    pub current_path: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RuntimeStatus {
    pub tauri_available: bool,
    pub audio_backend: String,
    pub library_backend: String,
    pub mpris_backend: String,
}

impl Default for RuntimeStatus {
    fn default() -> Self {
        Self {
            tauri_available: true,
            audio_backend: "gstreamer-pending".to_string(),
            library_backend: "sqlite".to_string(),
            mpris_backend: "dbus-pending".to_string(),
        }
    }
}
