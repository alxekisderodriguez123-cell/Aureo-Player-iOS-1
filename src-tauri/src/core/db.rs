use std::collections::{HashMap, HashSet};
use std::path::{Path, PathBuf};
use std::time::{SystemTime, UNIX_EPOCH};

use rusqlite::{params, Connection, OptionalExtension, Transaction};
use sha2::{Digest, Sha256};
use uuid::Uuid;

use super::models::{AudioTrack, DuplicateGroup, LibrarySnapshot, Playlist, VideoMediaItem};

const CURRENT_SCHEMA_VERSION: i64 = 1;

pub fn now_ms() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as i64)
        .unwrap_or(0)
}

/// Generates a stable 32-hex-char identifier from a normalized absolute file path.
pub fn stable_id_for_path(normalized_path: &str) -> String {
    let mut hasher = Sha256::new();
    hasher.update(normalized_path.as_bytes());
    let digest = hasher.finalize();
    let mut out = String::with_capacity(32);
    for byte in &digest[..16] {
        out.push_str(&format!("{:02x}", byte));
    }
    out
}

/// Normalizes a filesystem path by removing redundant separators and resolving
/// symlinks when the path currently exists.
pub fn normalize_path(path: &Path) -> String {
    let resolved = std::fs::canonicalize(path).unwrap_or_else(|_| path.to_path_buf());
    let raw = resolved.to_string_lossy();
    let trimmed = raw.trim_end_matches('/');
    if trimmed.is_empty() && raw.starts_with('/') {
        "/".to_string()
    } else {
        trimmed.to_string()
    }
}

#[derive(Debug, Clone)]
pub struct ExistingMediaMeta {
    pub id: String,
    pub source_folder: String,
    pub size_bytes: Option<u64>,
    pub modified_at: Option<i64>,
}

#[derive(Debug, Clone)]
pub struct AudioTrackRecord {
    pub id: String,
    pub file_path: String,
    pub source_folder: String,
    pub title: String,
    pub artist: String,
    pub album: String,
    pub duration_ms: u64,
    pub cover_path: Option<String>,
    pub added_at: i64,
    pub modified_at: Option<i64>,
    pub size_bytes: Option<u64>,
    pub mime_type: Option<String>,
    pub bitrate_kbps: Option<u32>,
    pub sample_rate_hz: Option<u32>,
    pub has_embedded_lyrics: bool,
}

#[derive(Debug, Clone)]
pub struct VideoRecord {
    pub id: String,
    pub file_path: String,
    pub source_folder: String,
    pub title: String,
    pub folder: String,
    pub duration_ms: Option<u64>,
    pub width: Option<u32>,
    pub height: Option<u32>,
    pub size_bytes: Option<u64>,
    pub modified_at: Option<i64>,
    pub mime_type: Option<String>,
    pub thumbnail_path: Option<String>,
    pub added_at: i64,
}

pub fn open_database(db_path: &Path) -> Result<Connection, String> {
    if let Some(parent) = db_path.parent() {
        std::fs::create_dir_all(parent)
            .map_err(|e| format!("No se pudo crear el directorio de base de datos: {e}"))?;
    }

    let conn = Connection::open(db_path)
        .map_err(|e| format!("No se pudo abrir la base de datos SQLite: {e}"))?;

    conn.execute_batch(
        "
        PRAGMA foreign_keys = ON;
        PRAGMA journal_mode = WAL;
        PRAGMA synchronous = NORMAL;
        PRAGMA busy_timeout = 5000;
        ",
    )
    .map_err(|e| format!("No se pudo configurar SQLite: {e}"))?;

    run_migrations(&conn)?;
    seed_default_folders(&conn)?;
    Ok(conn)
}

pub fn run_migrations(conn: &Connection) -> Result<(), String> {
    conn.execute_batch(
        "
        CREATE TABLE IF NOT EXISTS schema_migrations (
            version INTEGER PRIMARY KEY,
            applied_at INTEGER NOT NULL
        );
        ",
    )
    .map_err(|e| format!("No se pudo inicializar tabla de migraciones: {e}"))?;

    let applied_version: i64 = conn
        .query_row(
            "SELECT COALESCE(MAX(version), 0) FROM schema_migrations",
            [],
            |row| row.get(0),
        )
        .map_err(|e| format!("No se pudo consultar versión del esquema: {e}"))?;

    if applied_version < 1 {
        let tx = conn
            .unchecked_transaction()
            .map_err(|e| format!("No se pudo iniciar transacción de migración v1: {e}"))?;
        apply_migration_v1(&tx)?;
        tx.execute(
            "INSERT INTO schema_migrations (version, applied_at) VALUES (?1, ?2)",
            params![CURRENT_SCHEMA_VERSION, now_ms()],
        )
        .map_err(|e| format!("No se pudo registrar migración v1: {e}"))?;
        tx.commit()
            .map_err(|e| format!("No se pudo confirmar migración v1: {e}"))?;
    }

    Ok(())
}

fn apply_migration_v1(tx: &Transaction<'_>) -> Result<(), String> {
    tx.execute_batch(
        "
        CREATE TABLE IF NOT EXISTS tracks (
            id TEXT PRIMARY KEY,
            file_path TEXT NOT NULL UNIQUE,
            source_folder TEXT NOT NULL,
            title TEXT NOT NULL,
            artist TEXT NOT NULL,
            album TEXT NOT NULL,
            duration_ms INTEGER NOT NULL DEFAULT 0,
            cover_path TEXT,
            added_at INTEGER NOT NULL,
            modified_at INTEGER,
            size_bytes INTEGER,
            mime_type TEXT,
            bitrate_kbps INTEGER,
            sample_rate_hz INTEGER,
            has_embedded_lyrics INTEGER NOT NULL DEFAULT 0
        );

        CREATE INDEX IF NOT EXISTS idx_tracks_album ON tracks(album);
        CREATE INDEX IF NOT EXISTS idx_tracks_artist ON tracks(artist);
        CREATE INDEX IF NOT EXISTS idx_tracks_source_folder ON tracks(source_folder);
        CREATE INDEX IF NOT EXISTS idx_tracks_added_at ON tracks(added_at DESC);
        CREATE INDEX IF NOT EXISTS idx_tracks_dup_sig ON tracks(title, artist, duration_ms);

        CREATE TABLE IF NOT EXISTS videos (
            id TEXT PRIMARY KEY,
            file_path TEXT NOT NULL UNIQUE,
            source_folder TEXT NOT NULL,
            title TEXT NOT NULL,
            folder TEXT NOT NULL,
            duration_ms INTEGER,
            width INTEGER,
            height INTEGER,
            size_bytes INTEGER,
            modified_at INTEGER,
            mime_type TEXT,
            thumbnail_path TEXT,
            added_at INTEGER NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_videos_source_folder ON videos(source_folder);
        CREATE INDEX IF NOT EXISTS idx_videos_added_at ON videos(added_at DESC);

        CREATE TABLE IF NOT EXISTS playlists (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            created_at INTEGER NOT NULL,
            updated_at INTEGER NOT NULL
        );

        CREATE TABLE IF NOT EXISTS playlist_tracks (
            playlist_id TEXT NOT NULL,
            track_id TEXT NOT NULL,
            position INTEGER NOT NULL,
            added_at INTEGER NOT NULL,
            PRIMARY KEY (playlist_id, track_id),
            FOREIGN KEY (playlist_id) REFERENCES playlists(id) ON DELETE CASCADE,
            FOREIGN KEY (track_id) REFERENCES tracks(id) ON DELETE CASCADE
        );

        CREATE INDEX IF NOT EXISTS idx_playlist_tracks_order
            ON playlist_tracks(playlist_id, position ASC);

        CREATE TABLE IF NOT EXISTS favorites (
            track_id TEXT PRIMARY KEY,
            added_at INTEGER NOT NULL,
            FOREIGN KEY (track_id) REFERENCES tracks(id) ON DELETE CASCADE
        );

        CREATE INDEX IF NOT EXISTS idx_favorites_added_at ON favorites(added_at DESC);

        CREATE TABLE IF NOT EXISTS play_history (
            media_id TEXT NOT NULL,
            kind TEXT NOT NULL CHECK(kind IN ('audio', 'video')),
            played_at INTEGER NOT NULL,
            play_count INTEGER NOT NULL DEFAULT 1,
            PRIMARY KEY (media_id, kind)
        );

        CREATE INDEX IF NOT EXISTS idx_play_history_played_at ON play_history(played_at DESC);

        CREATE TABLE IF NOT EXISTS indexed_folders (
            path TEXT PRIMARY KEY,
            added_at INTEGER NOT NULL,
            enabled INTEGER NOT NULL DEFAULT 1
        );

        CREATE TABLE IF NOT EXISTS excluded_paths (
            path_prefix TEXT PRIMARY KEY,
            added_at INTEGER NOT NULL
        );

        CREATE TABLE IF NOT EXISTS library_meta (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL
        );
        ",
    )
    .map_err(|e| format!("Error al aplicar esquema SQLite v1: {e}"))
}

/// Seeds XDG Music and Videos directories once on first launch when they exist.
fn seed_default_folders(conn: &Connection) -> Result<(), String> {
    let already_seeded: Option<String> = conn
        .query_row(
            "SELECT value FROM library_meta WHERE key = 'defaults_seeded'",
            [],
            |row| row.get(0),
        )
        .optional()
        .map_err(|e| format!("No se pudo leer library_meta: {e}"))?;

    if already_seeded.is_some() {
        return Ok(());
    }

    let mut defaults: Vec<PathBuf> = Vec::new();
    if let Some(user_dirs) = directories::UserDirs::new() {
        if let Some(audio_dir) = user_dirs.audio_dir() {
            defaults.push(audio_dir.to_path_buf());
        }
        if let Some(video_dir) = user_dirs.video_dir() {
            defaults.push(video_dir.to_path_buf());
        }
    }

    let ts = now_ms();
    let tx = conn
        .unchecked_transaction()
        .map_err(|e| format!("No se pudo iniciar transacción de carpetas iniciales: {e}"))?;

    for dir in defaults {
        if dir.exists() && dir.is_dir() {
            let norm = normalize_path(&dir);
            tx.execute(
                "INSERT OR IGNORE INTO indexed_folders (path, added_at, enabled) VALUES (?1, ?2, 1)",
                params![norm, ts],
            )
            .map_err(|e| format!("No se pudo guardar carpeta inicial {norm}: {e}"))?;
        }
    }

    tx.execute(
        "INSERT OR REPLACE INTO library_meta (key, value) VALUES ('defaults_seeded', '1')",
        [],
    )
    .map_err(|e| format!("No se pudo registrar defaults_seeded: {e}"))?;

    tx.commit()
        .map_err(|e| format!("No se pudo confirmar carpetas iniciales: {e}"))
}

pub fn load_existing_audio_meta(
    conn: &Connection,
) -> Result<HashMap<String, ExistingMediaMeta>, String> {
    let mut stmt = conn
        .prepare("SELECT file_path, id, source_folder, size_bytes, modified_at FROM tracks")
        .map_err(|e| format!("Error al preparar consulta de metadatos de audio: {e}"))?;

    let rows = stmt
        .query_map([], |row| {
            let file_path: String = row.get(0)?;
            let id: String = row.get(1)?;
            let source_folder: String = row.get(2)?;
            let size_bytes: Option<i64> = row.get(3)?;
            let modified_at: Option<i64> = row.get(4)?;
            Ok((
                file_path,
                ExistingMediaMeta {
                    id,
                    source_folder,
                    size_bytes: size_bytes.and_then(|v| if v >= 0 { Some(v as u64) } else { None }),
                    modified_at,
                },
            ))
        })
        .map_err(|e| format!("Error al consultar metadatos de audio: {e}"))?;

    let mut map = HashMap::new();
    for item in rows {
        let (path, meta) = item.map_err(|e| format!("Error al leer fila de audio: {e}"))?;
        map.insert(path, meta);
    }
    Ok(map)
}

pub fn load_existing_video_meta(
    conn: &Connection,
) -> Result<HashMap<String, ExistingMediaMeta>, String> {
    let mut stmt = conn
        .prepare("SELECT file_path, id, source_folder, size_bytes, modified_at FROM videos")
        .map_err(|e| format!("Error al preparar consulta de metadatos de vídeo: {e}"))?;

    let rows = stmt
        .query_map([], |row| {
            let file_path: String = row.get(0)?;
            let id: String = row.get(1)?;
            let source_folder: String = row.get(2)?;
            let size_bytes: Option<i64> = row.get(3)?;
            let modified_at: Option<i64> = row.get(4)?;
            Ok((
                file_path,
                ExistingMediaMeta {
                    id,
                    source_folder,
                    size_bytes: size_bytes.and_then(|v| if v >= 0 { Some(v as u64) } else { None }),
                    modified_at,
                },
            ))
        })
        .map_err(|e| format!("Error al consultar metadatos de vídeo: {e}"))?;

    let mut map = HashMap::new();
    for item in rows {
        let (path, meta) = item.map_err(|e| format!("Error al leer fila de vídeo: {e}"))?;
        map.insert(path, meta);
    }
    Ok(map)
}

pub fn apply_scan_changes(
    conn: &Connection,
    upserted_audio: &[AudioTrackRecord],
    removed_audio_paths: &HashSet<String>,
    upserted_videos: &[VideoRecord],
    removed_video_paths: &HashSet<String>,
    scanned_at: i64,
) -> Result<(), String> {
    let tx = conn
        .unchecked_transaction()
        .map_err(|e| format!("No se pudo iniciar transacción de escaneo: {e}"))?;

    {
        let mut upsert_audio = tx
            .prepare(
                "
                INSERT INTO tracks (
                    id, file_path, source_folder, title, artist, album,
                    duration_ms, cover_path, added_at, modified_at, size_bytes,
                    mime_type, bitrate_kbps, sample_rate_hz, has_embedded_lyrics
                ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15)
                ON CONFLICT(file_path) DO UPDATE SET
                    source_folder = excluded.source_folder,
                    title = excluded.title,
                    artist = excluded.artist,
                    album = excluded.album,
                    duration_ms = excluded.duration_ms,
                    cover_path = excluded.cover_path,
                    modified_at = excluded.modified_at,
                    size_bytes = excluded.size_bytes,
                    mime_type = excluded.mime_type,
                    bitrate_kbps = excluded.bitrate_kbps,
                    sample_rate_hz = excluded.sample_rate_hz,
                    has_embedded_lyrics = excluded.has_embedded_lyrics
                ",
            )
            .map_err(|e| format!("Error preparando upsert de audio: {e}"))?;

        for rec in upserted_audio {
            upsert_audio
                .execute(params![
                    rec.id,
                    rec.file_path,
                    rec.source_folder,
                    rec.title,
                    rec.artist,
                    rec.album,
                    rec.duration_ms as i64,
                    rec.cover_path,
                    rec.added_at,
                    rec.modified_at,
                    rec.size_bytes.map(|v| v as i64),
                    rec.mime_type,
                    rec.bitrate_kbps.map(|v| v as i64),
                    rec.sample_rate_hz.map(|v| v as i64),
                    if rec.has_embedded_lyrics { 1 } else { 0 },
                ])
                .map_err(|e| format!("Error guardando pista {}: {e}", rec.file_path))?;
        }
    }

    {
        let mut del_audio = tx
            .prepare("DELETE FROM tracks WHERE file_path = ?1")
            .map_err(|e| format!("Error preparando eliminación de audio: {e}"))?;
        for path in removed_audio_paths {
            del_audio
                .execute(params![path])
                .map_err(|e| format!("Error eliminando pista {path}: {e}"))?;
        }
    }

    {
        let mut upsert_video = tx
            .prepare(
                "
                INSERT INTO videos (
                    id, file_path, source_folder, title, folder, duration_ms,
                    width, height, size_bytes, modified_at, mime_type, thumbnail_path, added_at
                ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13)
                ON CONFLICT(file_path) DO UPDATE SET
                    source_folder = excluded.source_folder,
                    title = excluded.title,
                    folder = excluded.folder,
                    duration_ms = excluded.duration_ms,
                    width = excluded.width,
                    height = excluded.height,
                    size_bytes = excluded.size_bytes,
                    modified_at = excluded.modified_at,
                    mime_type = excluded.mime_type,
                    thumbnail_path = excluded.thumbnail_path
                ",
            )
            .map_err(|e| format!("Error preparando upsert de vídeo: {e}"))?;

        for rec in upserted_videos {
            upsert_video
                .execute(params![
                    rec.id,
                    rec.file_path,
                    rec.source_folder,
                    rec.title,
                    rec.folder,
                    rec.duration_ms.map(|v| v as i64),
                    rec.width.map(|v| v as i64),
                    rec.height.map(|v| v as i64),
                    rec.size_bytes.map(|v| v as i64),
                    rec.modified_at,
                    rec.mime_type,
                    rec.thumbnail_path,
                    rec.added_at,
                ])
                .map_err(|e| format!("Error guardando vídeo {}: {e}", rec.file_path))?;
        }
    }

    {
        let mut del_video = tx
            .prepare("DELETE FROM videos WHERE file_path = ?1")
            .map_err(|e| format!("Error preparando eliminación de vídeo: {e}"))?;
        for path in removed_video_paths {
            del_video
                .execute(params![path])
                .map_err(|e| format!("Error eliminando vídeo {path}: {e}"))?;
        }
    }

    tx.execute(
        "INSERT OR REPLACE INTO library_meta (key, value) VALUES ('last_scanned_at', ?1)",
        params![scanned_at.to_string()],
    )
    .map_err(|e| format!("Error actualizando last_scanned_at: {e}"))?;

    tx.commit()
        .map_err(|e| format!("Error confirmando transacción de escaneo: {e}"))
}

pub fn load_library_snapshot(conn: &Connection) -> Result<LibrarySnapshot, String> {
    let tracks = load_all_tracks(conn)?;
    let videos = load_all_videos(conn)?;
    let playlists = load_all_playlists(conn)?;
    let favorite_ids = load_favorite_ids(conn)?;
    let history_ids = load_history_ids(conn)?;
    let watched_folders = load_indexed_folders(conn)?;
    let excluded_paths = load_excluded_paths(conn)?;
    let last_scanned_at = conn
        .query_row(
            "SELECT value FROM library_meta WHERE key = 'last_scanned_at'",
            [],
            |row| row.get::<_, String>(0),
        )
        .optional()
        .map_err(|e| format!("Error leyendo fecha de último escaneo: {e}"))?
        .and_then(|s| s.parse::<i64>().ok());

    Ok(LibrarySnapshot {
        tracks,
        videos,
        playlists,
        favorite_ids,
        history_ids,
        watched_folders,
        excluded_paths,
        last_scanned_at,
    })
}

fn map_audio_track(row: &rusqlite::Row<'_>) -> rusqlite::Result<AudioTrack> {
    let duration_i64: i64 = row.get(5)?;
    let size_i64: Option<i64> = row.get(9)?;
    let bitrate_i64: Option<i64> = row.get(11)?;
    let sample_i64: Option<i64> = row.get(12)?;
    let has_lyrics: i64 = row.get(13)?;

    Ok(AudioTrack {
        id: row.get(0)?,
        file_path: row.get(1)?,
        title: row.get(2)?,
        artist: row.get(3)?,
        album: row.get(4)?,
        duration_ms: duration_i64.max(0) as u64,
        cover_url: row.get(6)?,
        added_at: row.get(7)?,
        modified_at: row.get(8)?,
        size_bytes: size_i64.and_then(|v| if v >= 0 { Some(v as u64) } else { None }),
        mime_type: row.get(10)?,
        bitrate_kbps: bitrate_i64.and_then(|v| if v >= 0 { Some(v as u32) } else { None }),
        sample_rate_hz: sample_i64.and_then(|v| if v >= 0 { Some(v as u32) } else { None }),
        has_embedded_lyrics: Some(has_lyrics != 0),
    })
}

pub fn load_all_tracks(conn: &Connection) -> Result<Vec<AudioTrack>, String> {
    let mut stmt = conn
        .prepare(
            "
            SELECT id, file_path, title, artist, album, duration_ms, cover_path,
                   added_at, modified_at, size_bytes, mime_type, bitrate_kbps,
                   sample_rate_hz, has_embedded_lyrics
            FROM tracks
            ORDER BY added_at DESC, title COLLATE NOCASE ASC
            ",
        )
        .map_err(|e| format!("Error preparando lectura de canciones: {e}"))?;

    let rows = stmt
        .query_map([], map_audio_track)
        .map_err(|e| format!("Error leyendo canciones: {e}"))?;

    rows.collect::<Result<Vec<_>, _>>()
        .map_err(|e| format!("Error mapeando canciones: {e}"))
}

pub fn load_all_videos(conn: &Connection) -> Result<Vec<VideoMediaItem>, String> {
    let mut stmt = conn
        .prepare(
            "
            SELECT id, file_path, title, folder, duration_ms, width, height,
                   size_bytes, mime_type, thumbnail_path, added_at
            FROM videos
            ORDER BY added_at DESC, title COLLATE NOCASE ASC
            ",
        )
        .map_err(|e| format!("Error preparando lectura de vídeos: {e}"))?;

    let rows = stmt
        .query_map([], |row| {
            let duration_i64: Option<i64> = row.get(4)?;
            let width_i64: Option<i64> = row.get(5)?;
            let height_i64: Option<i64> = row.get(6)?;
            let size_i64: Option<i64> = row.get(7)?;
            Ok(VideoMediaItem {
                id: row.get(0)?,
                file_path: row.get(1)?,
                title: row.get(2)?,
                folder: row.get(3)?,
                duration_ms: duration_i64
                    .and_then(|v| if v > 0 { Some(v as u64) } else { None }),
                width: width_i64.and_then(|v| if v > 0 { Some(v as u32) } else { None }),
                height: height_i64.and_then(|v| if v > 0 { Some(v as u32) } else { None }),
                size_bytes: size_i64.and_then(|v| if v >= 0 { Some(v as u64) } else { None }),
                mime_type: row.get(8)?,
                thumbnail_url: row.get(9)?,
                added_at: row.get(10)?,
            })
        })
        .map_err(|e| format!("Error leyendo vídeos: {e}"))?;

    rows.collect::<Result<Vec<_>, _>>()
        .map_err(|e| format!("Error mapeando vídeos: {e}"))
}

pub fn load_all_playlists(conn: &Connection) -> Result<Vec<Playlist>, String> {
    let mut track_map: HashMap<String, Vec<String>> = HashMap::new();
    {
        let mut stmt = conn
            .prepare(
                "SELECT playlist_id, track_id FROM playlist_tracks ORDER BY playlist_id, position ASC",
            )
            .map_err(|e| format!("Error preparando pistas de playlists: {e}"))?;
        let rows = stmt
            .query_map([], |row| {
                Ok((row.get::<_, String>(0)?, row.get::<_, String>(1)?))
            })
            .map_err(|e| format!("Error leyendo pistas de playlists: {e}"))?;
        for item in rows {
            let (pid, tid) = item.map_err(|e| format!("Error mapeando pista de playlist: {e}"))?;
            track_map.entry(pid).or_default().push(tid);
        }
    }

    let mut stmt = conn
        .prepare("SELECT id, name, created_at FROM playlists ORDER BY created_at DESC")
        .map_err(|e| format!("Error preparando lectura de playlists: {e}"))?;

    let rows = stmt
        .query_map([], |row| {
            let id: String = row.get(0)?;
            let name: String = row.get(1)?;
            let created_at: i64 = row.get(2)?;
            let track_ids = track_map.remove(&id).unwrap_or_default();
            Ok(Playlist {
                id,
                name,
                created_at,
                track_ids,
            })
        })
        .map_err(|e| format!("Error leyendo playlists: {e}"))?;

    rows.collect::<Result<Vec<_>, _>>()
        .map_err(|e| format!("Error mapeando playlists: {e}"))
}

pub fn load_favorite_ids(conn: &Connection) -> Result<Vec<String>, String> {
    let mut stmt = conn
        .prepare("SELECT track_id FROM favorites ORDER BY added_at DESC")
        .map_err(|e| format!("Error preparando lectura de favoritos: {e}"))?;
    let rows = stmt
        .query_map([], |row| row.get::<_, String>(0))
        .map_err(|e| format!("Error leyendo favoritos: {e}"))?;
    rows.collect::<Result<Vec<_>, _>>()
        .map_err(|e| format!("Error mapeando favoritos: {e}"))
}

pub fn load_history_ids(conn: &Connection) -> Result<Vec<String>, String> {
    let mut stmt = conn
        .prepare("SELECT media_id FROM play_history ORDER BY played_at DESC LIMIT 80")
        .map_err(|e| format!("Error preparando lectura de historial: {e}"))?;
    let rows = stmt
        .query_map([], |row| row.get::<_, String>(0))
        .map_err(|e| format!("Error leyendo historial: {e}"))?;
    rows.collect::<Result<Vec<_>, _>>()
        .map_err(|e| format!("Error mapeando historial: {e}"))
}

pub fn load_indexed_folders(conn: &Connection) -> Result<Vec<String>, String> {
    let mut stmt = conn
        .prepare("SELECT path FROM indexed_folders WHERE enabled = 1 ORDER BY added_at ASC")
        .map_err(|e| format!("Error preparando lectura de carpetas indexadas: {e}"))?;
    let rows = stmt
        .query_map([], |row| row.get::<_, String>(0))
        .map_err(|e| format!("Error leyendo carpetas indexadas: {e}"))?;
    rows.collect::<Result<Vec<_>, _>>()
        .map_err(|e| format!("Error mapeando carpetas indexadas: {e}"))
}

pub fn load_excluded_paths(conn: &Connection) -> Result<Vec<String>, String> {
    let mut stmt = conn
        .prepare("SELECT path_prefix FROM excluded_paths ORDER BY added_at DESC")
        .map_err(|e| format!("Error preparando lectura de exclusiones: {e}"))?;
    let rows = stmt
        .query_map([], |row| row.get::<_, String>(0))
        .map_err(|e| format!("Error leyendo exclusiones: {e}"))?;
    rows.collect::<Result<Vec<_>, _>>()
        .map_err(|e| format!("Error mapeando exclusiones: {e}"))
}

pub fn add_indexed_folder(conn: &Connection, folder_path: &str) -> Result<Vec<String>, String> {
    let trimmed = folder_path.trim();
    if trimmed.is_empty() {
        return Err("La ruta de la carpeta no puede estar vacía.".to_string());
    }
    let path = Path::new(trimmed);
    if !path.exists() {
        return Err(format!("La carpeta no existe: {trimmed}"));
    }
    if !path.is_dir() {
        return Err(format!("La ruta seleccionada no es una carpeta: {trimmed}"));
    }
    let normalized = normalize_path(path);
    conn.execute(
        "INSERT OR REPLACE INTO indexed_folders (path, added_at, enabled) VALUES (?1, ?2, 1)",
        params![normalized, now_ms()],
    )
    .map_err(|e| format!("Error al guardar carpeta indexada: {e}"))?;
    load_indexed_folders(conn)
}

pub fn remove_indexed_folder(
    conn: &Connection,
    folder_path: &str,
    remove_items: bool,
) -> Result<LibrarySnapshot, String> {
    let normalized = normalize_path(Path::new(folder_path.trim()));
    let tx = conn
        .unchecked_transaction()
        .map_err(|e| format!("Error iniciando transacción al quitar carpeta: {e}"))?;

    tx.execute(
        "DELETE FROM indexed_folders WHERE path = ?1 OR path = ?2",
        params![folder_path.trim(), normalized],
    )
    .map_err(|e| format!("Error quitando carpeta indexada: {e}"))?;

    if remove_items {
        // Strictly scope deletions to records whose source_folder matches the removed folder.
        tx.execute(
            "DELETE FROM tracks WHERE source_folder = ?1 OR source_folder = ?2",
            params![folder_path.trim(), normalized],
        )
        .map_err(|e| format!("Error eliminando canciones de la carpeta: {e}"))?;
        tx.execute(
            "DELETE FROM videos WHERE source_folder = ?1 OR source_folder = ?2",
            params![folder_path.trim(), normalized],
        )
        .map_err(|e| format!("Error eliminando vídeos de la carpeta: {e}"))?;
    }

    tx.commit()
        .map_err(|e| format!("Error confirmando eliminación de carpeta: {e}"))?;

    load_library_snapshot(conn)
}

pub fn add_excluded_path(conn: &Connection, path_prefix: &str) -> Result<Vec<String>, String> {
    let trimmed = path_prefix.trim();
    if trimmed.is_empty() {
        return Err("La ruta excluida no puede estar vacía.".to_string());
    }
    let normalized = normalize_path(Path::new(trimmed));
    conn.execute(
        "INSERT OR REPLACE INTO excluded_paths (path_prefix, added_at) VALUES (?1, ?2)",
        params![normalized, now_ms()],
    )
    .map_err(|e| format!("Error guardando ruta excluida: {e}"))?;
    load_excluded_paths(conn)
}

pub fn remove_excluded_path(conn: &Connection, path_prefix: &str) -> Result<Vec<String>, String> {
    let normalized = normalize_path(Path::new(path_prefix.trim()));
    conn.execute(
        "DELETE FROM excluded_paths WHERE path_prefix = ?1 OR path_prefix = ?2",
        params![path_prefix.trim(), normalized],
    )
    .map_err(|e| format!("Error eliminando ruta excluida: {e}"))?;
    load_excluded_paths(conn)
}

pub fn toggle_favorite(conn: &Connection, track_id: &str) -> Result<Vec<String>, String> {
    let exists: bool = conn
        .query_row(
            "SELECT EXISTS(SELECT 1 FROM favorites WHERE track_id = ?1)",
            params![track_id],
            |row| row.get(0),
        )
        .map_err(|e| format!("Error consultando favorito: {e}"))?;

    if exists {
        conn.execute("DELETE FROM favorites WHERE track_id = ?1", params![track_id])
            .map_err(|e| format!("Error quitando favorito: {e}"))?;
    } else {
        let track_exists: bool = conn
            .query_row(
                "SELECT EXISTS(SELECT 1 FROM tracks WHERE id = ?1)",
                params![track_id],
                |row| row.get(0),
            )
            .map_err(|e| format!("Error verificando pista: {e}"))?;
        if !track_exists {
            return Err("La pista no existe en la biblioteca local.".to_string());
        }
        conn.execute(
            "INSERT OR REPLACE INTO favorites (track_id, added_at) VALUES (?1, ?2)",
            params![track_id, now_ms()],
        )
        .map_err(|e| format!("Error guardando favorito: {e}"))?;
    }
    load_favorite_ids(conn)
}

pub fn create_playlist(
    conn: &Connection,
    name: &str,
    track_ids: &[String],
) -> Result<Playlist, String> {
    let trimmed = name.trim();
    if trimmed.is_empty() {
        return Err("El nombre de la playlist no puede estar vacío.".to_string());
    }
    let id = Uuid::new_v4().to_string();
    let ts = now_ms();

    let tx = conn
        .unchecked_transaction()
        .map_err(|e| format!("Error iniciando transacción de playlist: {e}"))?;

    tx.execute(
        "INSERT INTO playlists (id, name, created_at, updated_at) VALUES (?1, ?2, ?3, ?4)",
        params![id, trimmed, ts, ts],
    )
    .map_err(|e| format!("Error creando playlist: {e}"))?;

    let mut saved_ids = Vec::new();
    for (idx, tid) in track_ids.iter().enumerate() {
        let exists: bool = tx
            .query_row(
                "SELECT EXISTS(SELECT 1 FROM tracks WHERE id = ?1)",
                params![tid],
                |row| row.get(0),
            )
            .unwrap_or(false);
        if exists {
            let inserted = tx
                .execute(
                    "INSERT OR IGNORE INTO playlist_tracks (playlist_id, track_id, position, added_at)
                     VALUES (?1, ?2, ?3, ?4)",
                    params![id, tid, idx as i64, ts],
                )
                .map_err(|e| format!("Error añadiendo pista a playlist: {e}"))?;
            if inserted > 0 {
                saved_ids.push(tid.clone());
            }
        }
    }

    tx.commit()
        .map_err(|e| format!("Error confirmando creación de playlist: {e}"))?;

    Ok(Playlist {
        id,
        name: trimmed.to_string(),
        created_at: ts,
        track_ids: saved_ids,
    })
}

pub fn rename_playlist(conn: &Connection, id: &str, name: &str) -> Result<Playlist, String> {
    let trimmed = name.trim();
    if trimmed.is_empty() {
        return Err("El nombre de la playlist no puede estar vacío.".to_string());
    }
    let updated = conn
        .execute(
            "UPDATE playlists SET name = ?1, updated_at = ?2 WHERE id = ?3",
            params![trimmed, now_ms(), id],
        )
        .map_err(|e| format!("Error renombrando playlist: {e}"))?;
    if updated == 0 {
        return Err("No se encontró la playlist solicitada.".to_string());
    }
    get_playlist(conn, id)
}

pub fn delete_playlist(conn: &Connection, id: &str) -> Result<bool, String> {
    let deleted = conn
        .execute("DELETE FROM playlists WHERE id = ?1", params![id])
        .map_err(|e| format!("Error eliminando playlist: {e}"))?;
    Ok(deleted > 0)
}

pub fn add_tracks_to_playlist(
    conn: &Connection,
    playlist_id: &str,
    track_ids: &[String],
) -> Result<Playlist, String> {
    let tx = conn
        .unchecked_transaction()
        .map_err(|e| format!("Error iniciando transacción de playlist: {e}"))?;

    let exists: bool = tx
        .query_row(
            "SELECT EXISTS(SELECT 1 FROM playlists WHERE id = ?1)",
            params![playlist_id],
            |row| row.get(0),
        )
        .map_err(|e| format!("Error verificando playlist: {e}"))?;
    if !exists {
        return Err("No se encontró la playlist solicitada.".to_string());
    }

    let mut next_pos: i64 = tx
        .query_row(
            "SELECT COALESCE(MAX(position), -1) + 1 FROM playlist_tracks WHERE playlist_id = ?1",
            params![playlist_id],
            |row| row.get(0),
        )
        .map_err(|e| format!("Error obteniendo posición de playlist: {e}"))?;

    let ts = now_ms();
    for tid in track_ids {
        let track_exists: bool = tx
            .query_row(
                "SELECT EXISTS(SELECT 1 FROM tracks WHERE id = ?1)",
                params![tid],
                |row| row.get(0),
            )
            .unwrap_or(false);
        if !track_exists {
            continue;
        }
        let inserted = tx
            .execute(
                "INSERT OR IGNORE INTO playlist_tracks (playlist_id, track_id, position, added_at)
                 VALUES (?1, ?2, ?3, ?4)",
                params![playlist_id, tid, next_pos, ts],
            )
            .map_err(|e| format!("Error guardando pista en playlist: {e}"))?;
        if inserted > 0 {
            next_pos += 1;
        }
    }

    tx.execute(
        "UPDATE playlists SET updated_at = ?1 WHERE id = ?2",
        params![ts, playlist_id],
    )
    .map_err(|e| format!("Error actualizando playlist: {e}"))?;

    tx.commit()
        .map_err(|e| format!("Error confirmando pistas de playlist: {e}"))?;

    get_playlist(conn, playlist_id)
}

pub fn remove_track_from_playlist(
    conn: &Connection,
    playlist_id: &str,
    track_id: &str,
) -> Result<Playlist, String> {
    let tx = conn
        .unchecked_transaction()
        .map_err(|e| format!("Error iniciando transacción de playlist: {e}"))?;

    tx.execute(
        "DELETE FROM playlist_tracks WHERE playlist_id = ?1 AND track_id = ?2",
        params![playlist_id, track_id],
    )
    .map_err(|e| format!("Error quitando pista de playlist: {e}"))?;

    tx.execute(
        "UPDATE playlists SET updated_at = ?1 WHERE id = ?2",
        params![now_ms(), playlist_id],
    )
    .map_err(|e| format!("Error actualizando playlist: {e}"))?;

    tx.commit()
        .map_err(|e| format!("Error confirmando eliminación de pista: {e}"))?;

    get_playlist(conn, playlist_id)
}

fn get_playlist(conn: &Connection, playlist_id: &str) -> Result<Playlist, String> {
    let (id, name, created_at): (String, String, i64) = conn
        .query_row(
            "SELECT id, name, created_at FROM playlists WHERE id = ?1",
            params![playlist_id],
            |row| Ok((row.get(0)?, row.get(1)?, row.get(2)?)),
        )
        .map_err(|e| format!("No se pudo leer la playlist: {e}"))?;

    let mut stmt = conn
        .prepare(
            "SELECT track_id FROM playlist_tracks WHERE playlist_id = ?1 ORDER BY position ASC",
        )
        .map_err(|e| format!("Error preparando pistas de playlist: {e}"))?;
    let track_ids = stmt
        .query_map(params![playlist_id], |row| row.get::<_, String>(0))
        .map_err(|e| format!("Error leyendo pistas de playlist: {e}"))?
        .collect::<Result<Vec<_>, _>>()
        .map_err(|e| format!("Error mapeando pistas de playlist: {e}"))?;

    Ok(Playlist {
        id,
        name,
        created_at,
        track_ids,
    })
}

/// Groups tracks sharing the same normalized title, artist and 2-second duration bucket.
pub fn find_duplicate_tracks(conn: &Connection) -> Result<Vec<DuplicateGroup>, String> {
    let tracks = load_all_tracks(conn)?;
    let mut groups: HashMap<String, Vec<AudioTrack>> = HashMap::new();

    for track in tracks {
        let title_key = track.title.trim().to_lowercase();
        let artist_key = track.artist.trim().to_lowercase();
        let dur_bucket = track.duration_ms / 2000;
        let signature = format!("{title_key}|{artist_key}|{dur_bucket}");
        groups.entry(signature).or_default().push(track);
    }

    let mut duplicates: Vec<DuplicateGroup> = groups
        .into_iter()
        .filter(|(_, items)| items.len() > 1)
        .map(|(signature, tracks)| DuplicateGroup { signature, tracks })
        .collect();

    duplicates.sort_by(|a, b| b.tracks.len().cmp(&a.tracks.len()).then_with(|| a.signature.cmp(&b.signature)));
    Ok(duplicates)
}
