import { convertFileSrc, invoke } from '@tauri-apps/api/core';
import { listen, UnlistenFn } from '@tauri-apps/api/event';
import {
  BackendCommandResult,
  DuplicateGroup,
  EqualizerConfig,
  LibrarySnapshot,
  LyricLine,
  Playlist,
  RuntimeStatus,
  ScanProgressEvent,
  ScanResult,
  VisualizerFrame,
} from '../types';

export function isTauriRuntime(): boolean {
  return (
    typeof window !== 'undefined' &&
    '__TAURI_INTERNALS__' in (window as unknown as Record<string, unknown>)
  );
}

export const EMPTY_LIBRARY: LibrarySnapshot = {
  tracks: [],
  videos: [],
  playlists: [],
  favoriteIds: [],
  historyIds: [],
  watchedFolders: [],
  excludedPaths: [],
  lastScannedAt: null,
};

function toAssetUrl(pathOrUrl: string | null | undefined): string | null {
  if (!pathOrUrl) return null;
  if (
    pathOrUrl.startsWith('http://') ||
    pathOrUrl.startsWith('https://') ||
    pathOrUrl.startsWith('data:') ||
    pathOrUrl.startsWith('blob:') ||
    pathOrUrl.startsWith('asset://')
  ) {
    return pathOrUrl;
  }
  if (isTauriRuntime() && pathOrUrl.startsWith('/')) {
    try {
      return convertFileSrc(pathOrUrl);
    } catch {
      return null;
    }
  }
  return pathOrUrl;
}

function hydrateSnapshot(snapshot: LibrarySnapshot): LibrarySnapshot {
  return {
    ...snapshot,
    tracks: snapshot.tracks.map((track) => ({
      ...track,
      coverUrl: toAssetUrl(track.coverUrl),
    })),
    videos: snapshot.videos.map((video) => ({
      ...video,
      thumbnailUrl: toAssetUrl(video.thumbnailUrl),
    })),
  };
}

function hydrateDuplicateGroups(groups: DuplicateGroup[]): DuplicateGroup[] {
  return groups.map((group) => ({
    ...group,
    tracks: group.tracks.map((track) => ({
      ...track,
      coverUrl: toAssetUrl(track.coverUrl),
    })),
  }));
}

async function safeInvoke<T>(
  command: string,
  args?: Record<string, unknown>
): Promise<BackendCommandResult<T>> {
  if (!isTauriRuntime()) {
    return {
      ok: false,
      error:
        'Entorno de vista previa web: ejecuta Aureo Player dentro de Tauri 2 en Linux para acceder a archivos locales y SQLite.',
    };
  }
  try {
    const data = await invoke<T>(command, args);
    return { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

export const tauriBridge = {
  async getRuntimeStatus(): Promise<RuntimeStatus> {
    if (!isTauriRuntime()) {
      return {
        tauriAvailable: false,
        audioBackend: 'unavailable',
        libraryBackend: 'unavailable',
        mprisBackend: 'unavailable',
      };
    }
    const res = await safeInvoke<RuntimeStatus>('get_runtime_status');
    return (
      res.data ?? {
        tauriAvailable: true,
        audioBackend: 'gstreamer-pending',
        libraryBackend: 'sqlite',
        mprisBackend: 'dbus-pending',
      }
    );
  },

  async loadLibrary(): Promise<BackendCommandResult<LibrarySnapshot>> {
    const res = await safeInvoke<LibrarySnapshot>('load_library');
    if (res.ok && res.data) {
      return { ok: true, data: hydrateSnapshot(res.data) };
    }
    return res;
  },

  async scanLibrary(
    folders?: string[]
  ): Promise<BackendCommandResult<ScanResult>> {
    const res = await safeInvoke<ScanResult>('scan_library', {
      folders: folders && folders.length > 0 ? folders : null,
    });
    if (res.ok && res.data) {
      return {
        ok: true,
        data: {
          snapshot: hydrateSnapshot(res.data.snapshot),
          report: res.data.report,
        },
      };
    }
    return res;
  },

  pickFolder: () => safeInvoke<string | null>('pick_folder'),
  addIndexedFolder: (folderPath: string) =>
    safeInvoke<string[]>('add_indexed_folder', { folderPath }),
  async removeIndexedFolder(
    folderPath: string,
    removeItems: boolean
  ): Promise<BackendCommandResult<LibrarySnapshot>> {
    const res = await safeInvoke<LibrarySnapshot>('remove_indexed_folder', {
      folderPath,
      removeItems,
    });
    if (res.ok && res.data) {
      return { ok: true, data: hydrateSnapshot(res.data) };
    }
    return res;
  },

  addExcludedPath: (pathPrefix: string) =>
    safeInvoke<string[]>('add_excluded_path', { pathPrefix }),
  removeExcludedPath: (pathPrefix: string) =>
    safeInvoke<string[]>('remove_excluded_path', { pathPrefix }),

  toggleFavorite: (trackId: string) =>
    safeInvoke<string[]>('toggle_favorite', { trackId }),

  async findDuplicates(): Promise<BackendCommandResult<DuplicateGroup[]>> {
    const res = await safeInvoke<DuplicateGroup[]>('find_duplicates');
    if (res.ok && res.data) {
      return { ok: true, data: hydrateDuplicateGroups(res.data) };
    }
    return res;
  },

  getLyrics: (filePath: string) =>
    safeInvoke<LyricLine[]>('get_lyrics', { filePath }),

  createPlaylist: (name: string, trackIds?: string[]) =>
    safeInvoke<Playlist>('create_playlist', {
      name,
      trackIds: trackIds ?? null,
    }),
  renamePlaylist: (id: string, name: string) =>
    safeInvoke<Playlist>('rename_playlist', { id, name }),
  deletePlaylist: (id: string) =>
    safeInvoke<boolean>('delete_playlist', { id }),
  addTracksToPlaylist: (playlistId: string, trackIds: string[]) =>
    safeInvoke<Playlist>('add_tracks_to_playlist', { playlistId, trackIds }),
  removeTrackFromPlaylist: (playlistId: string, trackId: string) =>
    safeInvoke<Playlist>('remove_track_from_playlist', { playlistId, trackId }),
  exportPlaylist: (id: string, format: 'json' | 'm3u') =>
    safeInvoke<string>('export_playlist', { id, format }),

  playbackPlay: (filePath: string) =>
    safeInvoke<void>('playback_play', { filePath }),
  playbackToggle: () => safeInvoke<void>('playback_toggle'),
  playbackSeek: (positionMs: number) =>
    safeInvoke<void>('playback_seek', { positionMs }),
  playbackSetVolume: (volume: number) =>
    safeInvoke<void>('playback_set_volume', { volume }),
  playbackStop: () => safeInvoke<void>('playback_stop'),

  applyEqualizer: (config: EqualizerConfig) =>
    safeInvoke<void>('apply_equalizer', { config }),

  async onScanProgress(
    handler: (event: ScanProgressEvent) => void
  ): Promise<UnlistenFn> {
    if (!isTauriRuntime()) {
      return () => undefined;
    }
    return listen<ScanProgressEvent>('library://scan-progress', (event) => {
      handler(event.payload);
    });
  },

  async onVisualizerFrame(
    handler: (frame: VisualizerFrame) => void
  ): Promise<UnlistenFn> {
    if (!isTauriRuntime()) {
      return () => undefined;
    }
    return listen<VisualizerFrame>('visualizer://frame', (event) => {
      handler(event.payload);
    });
  },
};
