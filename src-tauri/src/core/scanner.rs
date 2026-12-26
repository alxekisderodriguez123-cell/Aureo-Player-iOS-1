use std::collections::{HashMap, HashSet};
use std::fs;
use std::path::{Path, PathBuf};
use std::time::{Instant, UNIX_EPOCH};

use lofty::file::{AudioFile, TaggedFileExt};
use lofty::picture::{MimeType, PictureType};
use lofty::probe::Probe;
use lofty::tag::{Accessor, ItemKey};
use sha2::{Digest, Sha256};
use walkdir::WalkDir;

use super::db::{
    normalize_path, now_ms, stable_id_for_path, AudioTrackRecord, ExistingMediaMeta, VideoRecord,
};
use super::models::{ScanProgressEvent, ScanReport};

/// Upper bound for caching an embedded cover image (8 MiB) to protect RAM on modest hardware.
const MAX_ARTWORK_BYTES: usize = 8 * 1024 * 1024;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum MediaExtensionKind {
    Audio,
    Video,
}

fn classify_extension(ext: &str) -> Option<(MediaExtensionKind, &'static str)> {
    match ext {
        // Audio formats
        "mp3" => Some((MediaExtensionKind::Audio, "audio/mpeg")),
        "flac" => Some((MediaExtensionKind::Audio, "audio/flac")),
        "wav" => Some((MediaExtensionKind::Audio, "audio/wav")),
        "ogg" => Some((MediaExtensionKind::Audio, "audio/ogg")),
        "opus" => Some((MediaExtensionKind::Audio, "audio/opus")),
        "m4a" => Some((MediaExtensionKind::Audio, "audio/mp4")),
        "aac" => Some((MediaExtensionKind::Audio, "audio/aac")),
        "wma" => Some((MediaExtensionKind::Audio, "audio/x-ms-wma")),
        "aiff" | "aif" => Some((MediaExtensionKind::Audio, "audio/aiff")),
        "ape" => Some((MediaExtensionKind::Audio, "audio/ape")),
        "mpc" => Some((MediaExtensionKind::Audio, "audio/mpc")),
        "wv" => Some((MediaExtensionKind::Audio, "audio/wavpack")),
        // Video formats
        "mp4" => Some((MediaExtensionKind::Video, "video/mp4")),
        "mkv" => Some((MediaExtensionKind::Video, "video/x-matroska")),
        "webm" => Some((MediaExtensionKind::Video, "video/webm")),
        "avi" => Some((MediaExtensionKind::Video, "video/x-msvideo")),
        "mov" => Some((MediaExtensionKind::Video, "video/quicktime")),
        "m4v" => Some((MediaExtensionKind::Video, "video/x-m4v")),
        "wmv" => Some((MediaExtensionKind::Video, "video/x-ms-wmv")),
        "flv" => Some((MediaExtensionKind::Video, "video/x-flv")),
        "ogv" => Some((MediaExtensionKind::Video, "video/ogg")),
        "mpg" | "mpeg" => Some((MediaExtensionKind::Video, "video/mpeg")),
        "ts" => Some((MediaExtensionKind::Video, "video/mp2t")),
        "3gp" => Some((MediaExtensionKind::Video, "video/3gpp")),
        _ => None,
    }
}

fn is_excluded(path: &Path, excluded_prefixes: &[PathBuf]) -> bool {
    excluded_prefixes.iter().any(|prefix| path.starts_with(prefix))
}

fn file_mtime_ms(meta: &fs::Metadata) -> Option<i64> {
    meta.modified()
        .ok()
        .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
        .map(|d| d.as_millis() as i64)
}

fn file_stem_fallback(path: &Path) -> String {
    path.file_stem()
        .and_then(|s| s.to_str())
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
        .unwrap_or_else(|| "Sin título".to_string())
}

fn cache_artwork(
    artwork_dir: &Path,
    data: &[u8],
    mime: Option<&MimeType>,
) -> Option<String> {
    if data.is_empty() || data.len() > MAX_ARTWORK_BYTES {
        return None;
    }

    let ext = match mime {
        Some(MimeType::Jpeg) => "jpg",
        Some(MimeType::Png) => "png",
        Some(MimeType::Gif) => "gif",
        Some(MimeType::Bmp) => "bmp",
        Some(MimeType::Tiff) => "tiff",
        Some(MimeType::Unknown(s)) if s.eq_ignore_ascii_case("image/webp") => "webp",
        _ => "bin",
    };

    let mut hasher = Sha256::new();
    hasher.update(data);
    let digest = hasher.finalize();
    let mut name = String::with_capacity(32 + ext.len() + 1);
    for byte in &digest[..16] {
        name.push_str(&format!("{:02x}", byte));
    }
    name.push('.');
    name.push_str(ext);

    let dest = artwork_dir.join(&name);
    if !dest.exists() {
        if let Err(_) = fs::create_dir_all(artwork_dir) {
            return None;
        }
        if let Err(_) = fs::write(&dest, data) {
            return None;
        }
    }

    Some(dest.to_string_lossy().to_string())
}

fn extract_audio_record(
    file_path: &Path,
    normalized_path: String,
    source_folder: String,
    mime_type: &'static str,
    size_bytes: u64,
    modified_at: Option<i64>,
    artwork_dir: &Path,
    existing_id: Option<String>,
) -> AudioTrackRecord {
    let fallback_title = file_stem_fallback(file_path);
    let mut title = fallback_title;
    let mut artist = String::new();
    let mut album = String::new();
    let mut duration_ms = 0u64;
    let mut bitrate_kbps: Option<u32> = None;
    let mut sample_rate_hz: Option<u32> = None;
    let mut cover_path: Option<String> = None;
    let mut has_embedded_lyrics = false;

    if let Ok(probe) = Probe::open(file_path).and_then(|p| p.guess_file_type()) {
        if let Ok(tagged) = probe.read() {
            let props = tagged.properties();
            duration_ms = props.duration().as_millis() as u64;
            bitrate_kbps = props.audio_bitrate();
            sample_rate_hz = props.sample_rate();

            if let Some(tag) = tagged.primary_tag().or_else(|| tagged.first_tag()) {
                if let Some(t) = tag.title() {
                    let trimmed = t.trim();
                    if !trimmed.is_empty() {
                        title = trimmed.to_string();
                    }
                }
                if let Some(a) = tag.artist() {
                    let trimmed = a.trim();
                    if !trimmed.is_empty() {
                        artist = trimmed.to_string();
                    }
                }
                if let Some(al) = tag.album() {
                    let trimmed = al.trim();
                    if !trimmed.is_empty() {
                        album = trimmed.to_string();
                    }
                }

                has_embedded_lyrics = tag.items().any(|item| *item.key() == ItemKey::Lyrics);

                let picture = tag
                    .get_picture_type(PictureType::CoverFront)
                    .or_else(|| tag.pictures().first());
                if let Some(pic) = picture {
                    cover_path = cache_artwork(artwork_dir, pic.data(), pic.mime_type());
                }
            }
        }
    }

    let id = existing_id.unwrap_or_else(|| stable_id_for_path(&normalized_path));

    AudioTrackRecord {
        id,
        file_path: normalized_path,
        source_folder,
        title,
        artist,
        album,
        duration_ms,
        cover_path,
        added_at: now_ms(),
        modified_at,
        size_bytes: Some(size_bytes),
        mime_type: Some(mime_type.to_string()),
        bitrate_kbps,
        sample_rate_hz,
        has_embedded_lyrics,
    }
}

fn extract_video_record(
    file_path: &Path,
    normalized_path: String,
    source_folder: String,
    mime_type: &'static str,
    size_bytes: u64,
    modified_at: Option<i64>,
    existing_id: Option<String>,
) -> VideoRecord {
    let title = file_stem_fallback(file_path);
    let folder = file_path
        .parent()
        .and_then(|p| p.file_name())
        .and_then(|s| s.to_str())
        .map(|s| s.to_string())
        .unwrap_or_else(|| source_folder.clone());
    let id = existing_id.unwrap_or_else(|| stable_id_for_path(&normalized_path));

    VideoRecord {
        id,
        file_path: normalized_path,
        source_folder,
        title,
        folder,
        // Video duration requires a media demuxer (GStreamer in Phase 3); keep unknown honestly.
        duration_ms: None,
        width: None,
        height: None,
        size_bytes: Some(size_bytes),
        modified_at,
        mime_type: Some(mime_type.to_string()),
        thumbnail_path: None,
        added_at: now_ms(),
    }
}

pub struct ScanOutput {
    pub upserted_audio: Vec<AudioTrackRecord>,
    pub removed_audio_paths: HashSet<String>,
    pub upserted_videos: Vec<VideoRecord>,
    pub removed_video_paths: HashSet<String>,
    pub report: ScanReport,
}

/// Runs an incremental, cycle-safe scan over `folders`, skipping excluded paths
/// and preserving records for folders that are temporarily unavailable or unreadable.
pub fn run_incremental_scan<F>(
    folders: &[String],
    excluded_paths: &[String],
    artwork_dir: &Path,
    existing_audio: &HashMap<String, ExistingMediaMeta>,
    existing_videos: &HashMap<String, ExistingMediaMeta>,
    mut on_progress: F,
) -> ScanOutput
where
    F: FnMut(ScanProgressEvent),
{
    let started = Instant::now();
    let mut report = ScanReport::default();

    let excluded_prefixes: Vec<PathBuf> = excluded_paths
        .iter()
        .filter(|s| !s.trim().is_empty())
        .map(|s| PathBuf::from(normalize_path(Path::new(s.trim()))))
        .collect();

    let mut readable_roots: HashSet<String> = HashSet::new();
    let mut seen_audio: HashSet<String> = HashSet::new();
    let mut seen_videos: HashSet<String> = HashSet::new();
    let mut upserted_audio: Vec<AudioTrackRecord> = Vec::new();
    let mut upserted_videos: Vec<VideoRecord> = Vec::new();
    let mut scanned_count = 0usize;

    on_progress(ScanProgressEvent {
        phase: "scanning".to_string(),
        scanned: 0,
        added: 0,
        updated: 0,
        current_path: String::new(),
    });

    for raw_folder in folders {
        let trimmed = raw_folder.trim();
        if trimmed.is_empty() {
            continue;
        }
        let root_path = Path::new(trimmed);
        if !root_path.exists() {
            report
                .warnings
                .push(format!("La carpeta no existe y se conservan sus registros: {trimmed}"));
            continue;
        }
        let root_canonical = match fs::canonicalize(root_path) {
            Ok(p) => p,
            Err(e) => {
                report.warnings.push(format!(
                    "No se pudo acceder a la carpeta '{trimmed}': {e}"
                ));
                continue;
            }
        };
        if !root_canonical.is_dir() {
            report
                .warnings
                .push(format!("La ruta no es un directorio: {trimmed}"));
            continue;
        }
        if is_excluded(&root_canonical, &excluded_prefixes) {
            continue;
        }

        let source_folder = normalize_path(&root_canonical);
        // Verify we can actually read the root directory before marking it readable for deletion diff.
        if let Err(e) = fs::read_dir(&root_canonical) {
            report.warnings.push(format!(
                "Sin permisos para leer '{source_folder}': {e}"
            ));
            continue;
        }
        readable_roots.insert(source_folder.clone());

        let walker = WalkDir::new(&root_canonical)
            .follow_links(false)
            .into_iter()
            .filter_entry(|entry| {
                let p = entry.path();
                !is_excluded(p, &excluded_prefixes)
            });

        for entry_res in walker {
            let entry = match entry_res {
                Ok(e) => e,
                Err(e) => {
                    report.warnings.push(format!("Entrada inaccesible omitida: {e}"));
                    continue;
                }
            };

            if !entry.file_type().is_file() {
                continue;
            }

            let entry_path = entry.path();
            // Ensure file remains strictly inside the authorized root directory.
            if !entry_path.starts_with(&root_canonical) {
                continue;
            }
            if is_excluded(entry_path, &excluded_prefixes) {
                continue;
            }

            let ext = match entry_path.extension().and_then(|s| s.to_str()) {
                Some(s) => s.to_ascii_lowercase(),
                None => continue,
            };
            let (kind, mime_type) = match classify_extension(&ext) {
                Some(info) => info,
                None => continue,
            };

            let meta = match entry.metadata() {
                Ok(m) => m,
                Err(e) => {
                    report.warnings.push(format!(
                        "No se pudieron leer atributos de '{}': {e}",
                        entry_path.display()
                    ));
                    continue;
                }
            };
            let size_bytes = meta.len();
            let modified_at = file_mtime_ms(&meta);
            let normalized = normalize_path(entry_path);

            scanned_count += 1;

            match kind {
                MediaExtensionKind::Audio => {
                    if !seen_audio.insert(normalized.clone()) {
                        continue;
                    }
                    if let Some(existing) = existing_audio.get(&normalized) {
                        if existing.size_bytes == Some(size_bytes)
                            && existing.modified_at == modified_at
                        {
                            report.unchanged_audio += 1;
                            continue;
                        }
                        let rec = extract_audio_record(
                            entry_path,
                            normalized,
                            source_folder.clone(),
                            mime_type,
                            size_bytes,
                            modified_at,
                            artwork_dir,
                            Some(existing.id.clone()),
                        );
                        upserted_audio.push(rec);
                        report.updated_audio += 1;
                    } else {
                        let rec = extract_audio_record(
                            entry_path,
                            normalized,
                            source_folder.clone(),
                            mime_type,
                            size_bytes,
                            modified_at,
                            artwork_dir,
                            None,
                        );
                        upserted_audio.push(rec);
                        report.added_audio += 1;
                    }
                }
                MediaExtensionKind::Video => {
                    if !seen_videos.insert(normalized.clone()) {
                        continue;
                    }
                    if let Some(existing) = existing_videos.get(&normalized) {
                        if existing.size_bytes == Some(size_bytes)
                            && existing.modified_at == modified_at
                        {
                            report.unchanged_videos += 1;
                            continue;
                        }
                        let rec = extract_video_record(
                            entry_path,
                            normalized,
                            source_folder.clone(),
                            mime_type,
                            size_bytes,
                            modified_at,
                            Some(existing.id.clone()),
                        );
                        upserted_videos.push(rec);
                        report.updated_videos += 1;
                    } else {
                        let rec = extract_video_record(
                            entry_path,
                            normalized,
                            source_folder.clone(),
                            mime_type,
                            size_bytes,
                            modified_at,
                            None,
                        );
                        upserted_videos.push(rec);
                        report.added_videos += 1;
                    }
                }
            }

            if scanned_count % 20 == 0 {
                on_progress(ScanProgressEvent {
                    phase: "scanning".to_string(),
                    scanned: scanned_count,
                    added: report.added_audio + report.added_videos,
                    updated: report.updated_audio + report.updated_videos,
                    current_path: entry_path.to_string_lossy().to_string(),
                });
            }
        }
    }

    // Only purge missing records that belonged to readable roots scanned in this run.
    let mut removed_audio_paths = HashSet::new();
    for (path, meta) in existing_audio {
        let should_check = readable_roots.contains(&meta.source_folder);
        if should_check && !seen_audio.contains(path) {
            removed_audio_paths.insert(path.clone());
        }
    }
    report.removed_audio = removed_audio_paths.len();

    let mut removed_video_paths = HashSet::new();
    for (path, meta) in existing_videos {
        let should_check = readable_roots.contains(&meta.source_folder);
        if should_check && !seen_videos.contains(path) {
            removed_video_paths.insert(path.clone());
        }
    }
    report.removed_videos = removed_video_paths.len();

    report.duration_ms = started.elapsed().as_millis() as u64;

    on_progress(ScanProgressEvent {
        phase: "done".to_string(),
        scanned: scanned_count,
        added: report.added_audio + report.added_videos,
        updated: report.updated_audio + report.updated_videos,
        current_path: String::new(),
    });

    ScanOutput {
        upserted_audio,
        removed_audio_paths,
        upserted_videos,
        removed_video_paths,
        report,
    }
}
