import { invoke } from '@tauri-apps/api/core';
import { listen, UnlistenFn } from '@tauri-apps/api/event';
import {
  BackendCommandResult,
  EqualizerConfig,
  LibrarySnapshot,
  LyricLine,
  Playlist,
  RuntimeStatus,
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

async function safeInvoke<T>(
  command: string,
  args?: Record<string, unknown>
): Promise<BackendCommandResult<T>> {
  if (!isTauriRuntime()) {
    return {
      ok: false,
      error: 'Entorno de vista previa web: ejecuta Aureo Player dentro de Tauri 2 en Linux para acceder a archivos y audio nativo.',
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
        libraryBackend: 'sqlite-pending',
        mprisBackend: 'dbus-pending',
      }
    );
  },

  loadLibrary: () => safeInvoke<LibrarySnapshot>('load_library'),
  scanLibrary: (folders: string[]) =>
    safeInvoke<LibrarySnapshot>('scan_library', { folders }),
  getLyrics: (filePath: string) =>
    safeInvoke<LyricLine[]>('get_lyrics', { filePath }),

  createPlaylist: (name: string) =>
    safeInvoke<Playlist>('create_playlist', { name }),
  renamePlaylist: (id: string, name: string) =>
    safeInvoke<Playlist>('rename_playlist', { id, name }),
  deletePlaylist: (id: string) =>
    safeInvoke<boolean>('delete_playlist', { id }),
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
