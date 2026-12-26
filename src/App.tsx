import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { EMPTY_LIBRARY, tauriBridge } from './api/tauriBridge';
import { SleepTimerDialog } from './components/common/SleepTimerDialog';
import { BottomPlayerBar } from './components/layout/BottomPlayerBar';
import { RightPanel } from './components/layout/RightPanel';
import { Sidebar } from './components/layout/Sidebar';
import { TopBar } from './components/layout/TopBar';
import { ACCENT_OPTIONS, formatTime } from './constants/presets';
import { useDesktopPreferences } from './hooks/useDesktopPreferences';
import { AlbumsScreen } from './screens/AlbumsScreen';
import { ArtistsScreen } from './screens/ArtistsScreen';
import { EqualizerScreen } from './screens/EqualizerScreen';
import { HomeScreen } from './screens/HomeScreen';
import { LibraryScreen } from './screens/LibraryScreen';
import { PlaylistsScreen } from './screens/PlaylistsScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { SongsScreen } from './screens/SongsScreen';
import { VideosScreen } from './screens/VideosScreen';
import { YouTubeScreen } from './screens/YouTubeScreen';
import {
  AlbumSummary,
  ArtistSummary,
  AudioTrack,
  LibrarySnapshot,
  LyricLine,
  NavSection,
  PlaybackState,
  QueueItem,
  RightPanelTab,
  RuntimeStatus,
  ScanProgressEvent,
  ScanReport,
  VideoMediaItem,
  VisualizerFrame,
} from './types';

const INITIAL_PLAYBACK: PlaybackState = {
  currentItem: null,
  isPlaying: false,
  positionMs: 0,
  durationMs: 0,
  volume: 0.85,
  muted: false,
  shuffle: false,
  repeatMode: 'off',
  queue: [],
  queueIndex: -1,
  sleepTimer: {
    active: false,
    totalMinutes: 0,
    remainingSeconds: 0,
  },
};

export default function App() {
  const { settings, equalizer, updateSettings, resetSettings, updateEqualizer } =
    useDesktopPreferences();

  const [history, setHistory] = useState<NavSection[]>(['home']);
  const [historyIdx, setHistoryIdx] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [sleepDialogOpen, setSleepDialogOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const [runtime, setRuntime] = useState<RuntimeStatus>({
    tauriAvailable: false,
    audioBackend: 'unavailable',
    libraryBackend: 'unavailable',
    mprisBackend: 'unavailable',
  });
  const [library, setLibrary] = useState<LibrarySnapshot>(EMPTY_LIBRARY);
  const [playback, setPlayback] = useState<PlaybackState>(INITIAL_PLAYBACK);
  const [lyrics] = useState<LyricLine[]>([]);

  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState<ScanProgressEvent | null>(null);
  const [lastScanReport, setLastScanReport] = useState<ScanReport | null>(null);

  const visualizerFrameRef = useRef<VisualizerFrame | null>(null);
  const noticeTimerRef = useRef<number | null>(null);
  const startupRanRef = useRef(false);
  const scanInFlightRef = useRef(false);
  const autoScanOnStartRef = useRef(settings.autoScanOnStart);

  useEffect(() => {
    autoScanOnStartRef.current = settings.autoScanOnStart;
  }, [settings.autoScanOnStart]);

  const activeSection = history[historyIdx] ?? 'home';
  const accent =
    ACCENT_OPTIONS.find((a) => a.id === settings.accentId) ?? ACCENT_OPTIONS[0];

  const notify = useCallback((message: string) => {
    setNotice(message);
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => {
      setNotice(null);
    }, 3600);
  }, []);

  const runIncrementalScan = useCallback(
    async (folders?: string[], silentIfEmpty = false) => {
      if (scanInFlightRef.current) return;
      scanInFlightRef.current = true;
      setIsScanning(true);
      setScanProgress({
        phase: 'scanning',
        scanned: 0,
        added: 0,
        updated: 0,
        currentPath: '',
      });

      try {
        const res = await tauriBridge.scanLibrary(folders);
        if (!res.ok || !res.data) {
          if (!silentIfEmpty) {
            notify(res.error ?? 'No se pudo completar el escaneo de biblioteca.');
          }
          return;
        }
        setLibrary(res.data.snapshot);
        setLastScanReport(res.data.report);
        const r = res.data.report;
        const delta =
          r.addedAudio + r.updatedAudio + r.removedAudio + r.addedVideos + r.updatedVideos + r.removedVideos;
        if (!silentIfEmpty || delta > 0 || r.warnings.length > 0) {
          notify(
            `Escaneo completado: +${r.addedAudio} audio, +${r.addedVideos} vídeo, ${r.updatedAudio + r.updatedVideos} actualizado(s), ${r.removedAudio + r.removedVideos} eliminado(s).`
          );
        }
      } finally {
        scanInFlightRef.current = false;
        setIsScanning(false);
        setScanProgress(null);
      }
    },
    [notify]
  );

  // Apply solid theme, Aureo accent tokens, and reduced motion
  useEffect(() => {
    const root = document.documentElement;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');

    const applyTheme = () => {
      const dark =
        settings.themeMode === 'dark' ||
        (settings.themeMode === 'auto' && mq.matches);
      root.classList.toggle('dark', dark);
    };

    applyTheme();
    mq.addEventListener('change', applyTheme);
    root.style.setProperty('--aureo-accent', accent.primary);
    root.style.setProperty('--aureo-accent-soft', accent.secondary);
    root.style.setProperty('--aureo-accent-tint', `${accent.primary}22`);
    root.style.setProperty('--aureo-accent-border', `${accent.primary}66`);
    root.style.setProperty(
      '--aureo-on-accent',
      accent.id === 'gold' || accent.id === 'amber' || accent.id === 'slate'
        ? '#14120d'
        : '#ffffff'
    );
    root.dataset.reducedMotion = settings.reducedMotion ? 'on' : 'off';

    return () => mq.removeEventListener('change', applyTheme);
  }, [
    settings.themeMode,
    settings.reducedMotion,
    accent.id,
    accent.primary,
    accent.secondary,
  ]);

  // Startup sequence:
  // 1. Check runtime status
  // 2. Load persisted SQLite library
  // 3. Render recovered snapshot immediately
  // 4. If autoScanOnStart is enabled and folders exist, run one incremental scan
  // 5. Update state strictly from confirmed backend results
  useEffect(() => {
    let active = true;
    let unlistenVisualizer: (() => void) | undefined;
    let unlistenScan: (() => void) | undefined;

    void tauriBridge
      .onVisualizerFrame((frame) => {
        visualizerFrameRef.current = frame;
      })
      .then((fn) => {
        if (active) unlistenVisualizer = fn;
        else fn();
      });

    void tauriBridge
      .onScanProgress((event) => {
        if (active) setScanProgress(event);
      })
      .then((fn) => {
        if (active) unlistenScan = fn;
        else fn();
      });

    if (!startupRanRef.current) {
      startupRanRef.current = true;
      void (async () => {
        const status = await tauriBridge.getRuntimeStatus();
        if (!active) return;
        setRuntime(status);

        if (!status.tauriAvailable) {
          return;
        }

        const loaded = await tauriBridge.loadLibrary();
        if (!active) return;

        if (!loaded.ok || !loaded.data) {
          notify(loaded.error ?? 'No se pudo cargar la biblioteca desde SQLite.');
          return;
        }

        setLibrary(loaded.data);

        if (autoScanOnStartRef.current && loaded.data.watchedFolders.length > 0) {
          await runIncrementalScan(loaded.data.watchedFolders, true);
        }
      })();
    }

    return () => {
      active = false;
      if (unlistenVisualizer) unlistenVisualizer();
      if (unlistenScan) unlistenScan();
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
    };
  }, [notify, runIncrementalScan]);

  // Real sleep timer countdown
  useEffect(() => {
    if (!playback.sleepTimer.active) return;
    const timer = window.setInterval(() => {
      setPlayback((prev) => {
        if (!prev.sleepTimer.active) return prev;
        if (prev.sleepTimer.remainingSeconds <= 1) {
          void tauriBridge.playbackStop();
          return {
            ...prev,
            isPlaying: false,
            sleepTimer: { active: false, totalMinutes: 0, remainingSeconds: 0 },
          };
        }
        return {
          ...prev,
          sleepTimer: {
            ...prev.sleepTimer,
            remainingSeconds: prev.sleepTimer.remainingSeconds - 1,
          },
        };
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [playback.sleepTimer.active]);

  // Close SleepTimer modal with Escape
  useEffect(() => {
    if (!sleepDialogOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSleepDialogOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sleepDialogOpen]);

  const navigate = useCallback(
    (section: NavSection) => {
      setHistory((prev) => {
        if (prev[historyIdx] === section) return prev;
        const sliced = prev.slice(0, historyIdx + 1);
        sliced.push(section);
        setHistoryIdx(sliced.length - 1);
        return sliced;
      });
    },
    [historyIdx]
  );

  const openFavoritesView = () => {
    setOnlyFavorites(true);
    navigate('songs');
  };

  const goBack = () => setHistoryIdx((i) => Math.max(0, i - 1));
  const goForward = () =>
    setHistoryIdx((i) => Math.min(history.length - 1, i + 1));

  const toggleRightPanel = (tab: RightPanelTab) => {
    if (settings.rightPanelOpen && settings.rightPanelTab === tab) {
      updateSettings({ rightPanelOpen: false });
    } else {
      updateSettings({ rightPanelOpen: true, rightPanelTab: tab });
    }
  };

  const favoriteSet = useMemo(
    () => new Set(library.favoriteIds),
    [library.favoriteIds]
  );

  const currentTrack = useMemo(() => {
    if (!playback.currentItem || playback.currentItem.kind !== 'audio') {
      return null;
    }
    return library.tracks.find((t) => t.id === playback.currentItem?.id) ?? null;
  }, [library.tracks, playback.currentItem]);

  const albums = useMemo<AlbumSummary[]>(() => {
    const map = new Map<string, AlbumSummary>();
    for (const track of library.tracks) {
      const albumName = track.album || 'Álbum desconocido';
      const key = `${albumName.toLowerCase()}::${(track.artist || '').toLowerCase()}`;
      const existing = map.get(key);
      if (existing) {
        existing.tracks.push(track);
        existing.trackCount += 1;
        existing.totalDurationMs += track.durationMs;
        if (!existing.coverUrl && track.coverUrl) existing.coverUrl = track.coverUrl;
      } else {
        map.set(key, {
          id: key,
          name: albumName,
          artist: track.artist || 'Artista desconocido',
          coverUrl: track.coverUrl,
          trackCount: 1,
          totalDurationMs: track.durationMs,
          tracks: [track],
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [library.tracks]);

  const artists = useMemo<ArtistSummary[]>(() => {
    const map = new Map<string, { artist: ArtistSummary; albums: Set<string> }>();
    for (const track of library.tracks) {
      const name = track.artist || 'Artista desconocido';
      const existing = map.get(name);
      if (existing) {
        existing.artist.tracks.push(track);
        existing.artist.trackCount += 1;
        existing.albums.add(track.album || '');
        existing.artist.albumCount = existing.albums.size;
      } else {
        const albumSet = new Set([track.album || '']);
        map.set(name, {
          albums: albumSet,
          artist: {
            name,
            coverUrl: track.coverUrl,
            trackCount: 1,
            albumCount: 1,
            tracks: [track],
          },
        });
      }
    }
    return Array.from(map.values())
      .map((entry) => entry.artist)
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [library.tracks]);

  const requireDesktop = useCallback((): boolean => {
    if (!runtime.tauriAvailable) {
      notify(
        'El acceso a archivos locales y SQLite requiere la aplicación de escritorio Tauri 2 (Linux).'
      );
      return false;
    }
    return true;
  }, [runtime.tauriAvailable, notify]);

  const handleRequestScan = () => {
    if (!requireDesktop()) return;
    if (library.watchedFolders.length === 0) {
      void handleAddFolder();
      return;
    }
    void runIncrementalScan(library.watchedFolders, false);
  };

  const handleAddFolder = async () => {
    if (!requireDesktop()) return;
    const picked = await tauriBridge.pickFolder();
    if (!picked.ok) {
      notify(picked.error ?? 'No se pudo abrir el selector de carpetas.');
      return;
    }
    if (!picked.data) return;

    const added = await tauriBridge.addIndexedFolder(picked.data);
    if (!added.ok || !added.data) {
      notify(added.error ?? 'No se pudo guardar la carpeta en SQLite.');
      return;
    }

    const updatedFolders = added.data;
    setLibrary((prev) => ({ ...prev, watchedFolders: updatedFolders }));
    notify(`Carpeta añadida: ${picked.data}`);
    await runIncrementalScan(updatedFolders, false);
  };

  const handleRemoveFolder = async (folderPath: string, removeItems: boolean) => {
    if (!requireDesktop()) return;
    const res = await tauriBridge.removeIndexedFolder(folderPath, removeItems);
    if (!res.ok || !res.data) {
      notify(res.error ?? 'No se pudo quitar la carpeta.');
      return;
    }
    setLibrary(res.data);
    notify(
      removeItems
        ? 'Carpeta quitada y sus registros eliminados de SQLite.'
        : 'Carpeta quitada del índice (sus registros actuales se conservan).'
    );
  };

  const handleAddExcludedPath = async () => {
    if (!requireDesktop()) return;
    const picked = await tauriBridge.pickFolder();
    if (!picked.ok || !picked.data) return;
    const res = await tauriBridge.addExcludedPath(picked.data);
    if (!res.ok || !res.data) {
      notify(res.error ?? 'No se pudo guardar la ruta excluida.');
      return;
    }
    setLibrary((prev) => ({ ...prev, excludedPaths: res.data! }));
    notify(`Ruta excluida añadida: ${picked.data}`);
  };

  const handleRemoveExcludedPath = async (pathPrefix: string) => {
    if (!requireDesktop()) return;
    const res = await tauriBridge.removeExcludedPath(pathPrefix);
    if (!res.ok || !res.data) {
      notify(res.error ?? 'No se pudo eliminar la ruta excluida.');
      return;
    }
    setLibrary((prev) => ({ ...prev, excludedPaths: res.data! }));
    notify('Ruta excluida eliminada.');
  };

  const handleCheckDuplicates = async () => {
    if (!requireDesktop()) return;
    const res = await tauriBridge.findDuplicates();
    if (!res.ok || !res.data) {
      notify(res.error ?? 'No se pudo consultar duplicados en SQLite.');
      return;
    }
    if (res.data.length === 0) {
      notify('No se detectaron canciones duplicadas en tu biblioteca.');
      return;
    }
    const totalDupes = res.data.reduce((sum, g) => sum + g.tracks.length, 0);
    notify(
      `Se encontraron ${res.data.length} grupo(s) posibles de duplicados (${totalDupes} archivos).`
    );
  };

  const handlePlayTrack = (track: AudioTrack) => {
    void tauriBridge.playbackPlay(track.filePath).then((res) => {
      if (!res.ok) {
        notify(res.error ?? 'Motor de audio pendiente (Fase 3).');
      }
    });
  };

  const handlePlayVideo = (video: VideoMediaItem) => {
    void tauriBridge.playbackPlay(video.filePath).then((res) => {
      if (!res.ok) {
        notify(res.error ?? 'Reproducción de vídeo pendiente (Fase 3).');
      }
    });
  };

  const handleAddToQueue = (track: AudioTrack) => {
    const item: QueueItem = {
      id: track.id,
      kind: 'audio',
      title: track.title,
      subtitle: track.artist || 'Artista desconocido',
      durationMs: track.durationMs,
      filePath: track.filePath,
      coverUrl: track.coverUrl,
    };
    setPlayback((prev) => ({ ...prev, queue: [...prev.queue, item] }));
    notify(`"${track.title}" añadida a la cola.`);
  };

  const handleMoveQueueItem = (fromIdx: number, toIdx: number) => {
    setPlayback((prev) => {
      if (toIdx < 0 || toIdx >= prev.queue.length) return prev;
      const next = [...prev.queue];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return { ...prev, queue: next };
    });
  };

  const handleSaveQueueAsPlaylist = async () => {
    if (playback.queue.length === 0) return;
    if (!requireDesktop()) return;
    const name = `Cola (${playback.queue.length})`;
    const trackIds = playback.queue
      .filter((q) => q.kind === 'audio')
      .map((q) => q.id);

    const res = await tauriBridge.createPlaylist(name, trackIds);
    if (!res.ok || !res.data) {
      notify(res.error ?? 'No se pudo guardar la cola como playlist.');
      return;
    }
    setLibrary((prev) => ({
      ...prev,
      playlists: [res.data!, ...prev.playlists],
    }));
    notify(`Playlist "${res.data.name}" guardada en SQLite.`);
  };

  const handleToggleFavorite = async (trackId: string) => {
    if (!requireDesktop()) return;
    const res = await tauriBridge.toggleFavorite(trackId);
    if (!res.ok || !res.data) {
      notify(res.error ?? 'No se pudo actualizar el favorito en SQLite.');
      return;
    }
    setLibrary((prev) => ({ ...prev, favoriteIds: res.data! }));
  };

  const handleCreatePlaylist = async (name: string) => {
    if (!requireDesktop()) return;
    const res = await tauriBridge.createPlaylist(name);
    if (!res.ok || !res.data) {
      notify(res.error ?? 'No se pudo crear la playlist en SQLite.');
      return;
    }
    setLibrary((prev) => ({
      ...prev,
      playlists: [res.data!, ...prev.playlists],
    }));
    notify(`Playlist "${res.data.name}" guardada en SQLite.`);
  };

  const handleRenamePlaylist = async (id: string, name: string) => {
    if (!requireDesktop()) return;
    const res = await tauriBridge.renamePlaylist(id, name);
    if (!res.ok || !res.data) {
      notify(res.error ?? 'No se pudo renombrar la playlist.');
      return;
    }
    setLibrary((prev) => ({
      ...prev,
      playlists: prev.playlists.map((p) => (p.id === id ? res.data! : p)),
    }));
    notify(`Playlist renombrada a "${res.data.name}".`);
  };

  const handleDeletePlaylist = async (id: string) => {
    if (!requireDesktop()) return;
    const res = await tauriBridge.deletePlaylist(id);
    if (!res.ok) {
      notify(res.error ?? 'No se pudo eliminar la playlist.');
      return;
    }
    setLibrary((prev) => ({
      ...prev,
      playlists: prev.playlists.filter((p) => p.id !== id),
    }));
    notify('Playlist eliminada de SQLite.');
  };

  const handleSetSleepTimer = (minutes: number) => {
    if (minutes <= 0) {
      setPlayback((prev) => ({
        ...prev,
        sleepTimer: { active: false, totalMinutes: 0, remainingSeconds: 0 },
      }));
      notify('Temporizador de apagado desactivado.');
      return;
    }
    setPlayback((prev) => ({
      ...prev,
      sleepTimer: {
        active: true,
        totalMinutes: minutes,
        remainingSeconds: minutes * 60,
      },
    }));
    notify(`Temporizador configurado para ${minutes} minutos.`);
  };

  const handleTogglePlay = () => {
    if (!playback.currentItem) {
      notify('No hay pista activa. El motor GStreamer se conectará en la Fase 3.');
      return;
    }
    void tauriBridge.playbackToggle();
  };

  const renderSection = () => {
    switch (activeSection) {
      case 'home':
        return (
          <HomeScreen
            tracks={library.tracks}
            historyIds={library.historyIds}
            favoriteIds={favoriteSet}
            playback={playback}
            currentTrack={currentTrack}
            onNavigate={navigate}
            onSelectFavorites={openFavoritesView}
            onPlayTrack={handlePlayTrack}
            onTogglePlay={handleTogglePlay}
            onToggleFavorite={handleToggleFavorite}
            onAddToQueue={handleAddToQueue}
            onOpenSleepTimer={() => setSleepDialogOpen(true)}
            onOpenQueue={() => updateSettings({ rightPanelOpen: true, rightPanelTab: 'queue' })}
            onRequestScan={handleRequestScan}
          />
        );
      case 'library':
        return (
          <LibraryScreen
            trackCount={library.tracks.length}
            albumCount={albums.length}
            artistCount={artists.length}
            videoCount={library.videos.length}
            playlistCount={library.playlists.length}
            watchedFolders={library.watchedFolders}
            excludedPaths={library.excludedPaths}
            lastScannedAt={library.lastScannedAt}
            tauriAvailable={runtime.tauriAvailable}
            isScanning={isScanning}
            scanProgress={scanProgress}
            lastScanReport={lastScanReport}
            onNavigate={navigate}
            onAddFolder={handleAddFolder}
            onRemoveFolder={handleRemoveFolder}
            onAddExcludedPath={handleAddExcludedPath}
            onRemoveExcludedPath={handleRemoveExcludedPath}
            onRequestScan={handleRequestScan}
          />
        );
      case 'songs':
        return (
          <SongsScreen
            tracks={library.tracks}
            searchQuery={searchQuery}
            currentTrackId={playback.currentItem?.id ?? null}
            isPlaying={playback.isPlaying}
            favoriteIds={favoriteSet}
            onlyFavorites={onlyFavorites}
            onToggleOnlyFavorites={() => setOnlyFavorites((v) => !v)}
            onNavigateTab={navigate}
            onPlayTrack={handlePlayTrack}
            onToggleFavorite={handleToggleFavorite}
            onRequestScan={handleRequestScan}
            onCheckDuplicates={handleCheckDuplicates}
          />
        );
      case 'albums':
        return (
          <AlbumsScreen
            albums={albums}
            onNavigateTab={navigate}
            onPlayTrack={handlePlayTrack}
            onRequestScan={handleRequestScan}
          />
        );
      case 'artists':
        return (
          <ArtistsScreen
            artists={artists}
            onNavigateTab={navigate}
            onPlayTrack={handlePlayTrack}
            onRequestScan={handleRequestScan}
          />
        );
      case 'videos':
        return (
          <VideosScreen
            videos={library.videos}
            onPlayVideo={handlePlayVideo}
            onRequestScan={handleRequestScan}
          />
        );
      case 'playlists':
        return (
          <PlaylistsScreen
            playlists={library.playlists}
            tauriAvailable={runtime.tauriAvailable}
            onCreatePlaylist={handleCreatePlaylist}
            onRenamePlaylist={handleRenamePlaylist}
            onDeletePlaylist={handleDeletePlaylist}
            onNotify={notify}
          />
        );
      case 'youtube':
        return (
          <YouTubeScreen
            initialQuery={searchQuery}
            fallbackMode={settings.youtubeFallbackMode}
            onNotify={notify}
          />
        );
      case 'equalizer':
        return (
          <EqualizerScreen
            equalizer={equalizer}
            settings={settings}
            accent={accent}
            isPlaying={playback.isPlaying}
            frameRef={visualizerFrameRef}
            onUpdateEqualizer={(patch) => {
              updateEqualizer(patch);
              if (runtime.tauriAvailable) {
                void tauriBridge.applyEqualizer({ ...equalizer, ...patch });
              }
            }}
            onUpdateSettings={updateSettings}
          />
        );
      case 'settings':
        return (
          <SettingsScreen
            settings={settings}
            runtime={runtime}
            excludedPaths={library.excludedPaths}
            onUpdateSettings={updateSettings}
            onResetSettings={resetSettings}
            onCheckDuplicates={handleCheckDuplicates}
          />
        );
    }
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-[var(--surface-outer)] text-[var(--text-primary)] overflow-hidden p-2 gap-2">
      <div className="flex-1 min-h-0 flex gap-2 overflow-hidden">
        <Sidebar
          activeSection={activeSection}
          onSelect={(sec) => {
            if (sec === 'songs') setOnlyFavorites(false);
            navigate(sec);
          }}
          onSelectFavorites={openFavoritesView}
          mobileOpen={mobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
          libraryTab={settings.sidebarLibraryTab}
          onChangeLibraryTab={(tab) => updateSettings({ sidebarLibraryTab: tab })}
          sortMode={settings.sidebarSortMode}
          onToggleSortMode={() =>
            updateSettings({
              sidebarSortMode:
                settings.sidebarSortMode === 'recent' ? 'title' : 'recent',
            })
          }
          tracks={library.tracks}
          albums={albums}
          artists={artists}
          playlists={library.playlists}
          favoriteCount={library.favoriteIds.length}
          onPlayTrack={handlePlayTrack}
          onOpenLibraryExpand={() => navigate('library')}
        />

        <div className="flex-1 min-w-0 flex flex-col gap-1.5 overflow-hidden">
          <TopBar
            activeSection={activeSection}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            canGoBack={historyIdx > 0}
            canGoForward={historyIdx < history.length - 1}
            onGoBack={goBack}
            onGoForward={goForward}
            rightPanelOpen={settings.rightPanelOpen}
            rightPanelTab={settings.rightPanelTab}
            sleepTimerActive={playback.sleepTimer.active}
            sleepTimerLabel={formatTime(playback.sleepTimer.remainingSeconds * 1000)}
            onToggleRightPanel={toggleRightPanel}
            onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
            onNavigate={navigate}
            onSelectFavorites={openFavoritesView}
            onRequestScan={handleRequestScan}
            onOpenSleepTimer={() => setSleepDialogOpen(true)}
          />

          <div className="flex-1 min-h-0 flex gap-2 overflow-hidden">
            <main
              className={`flex-1 min-w-0 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-main)] ${
                activeSection === 'songs'
                  ? 'overflow-hidden'
                  : 'overflow-y-auto aureo-scroll'
              }`}
            >
              {renderSection()}
            </main>

            <RightPanel
              open={settings.rightPanelOpen}
              tab={settings.rightPanelTab}
              onChangeTab={(tab) => updateSettings({ rightPanelTab: tab })}
              onClose={() => updateSettings({ rightPanelOpen: false })}
              playback={playback}
              currentTrack={currentTrack}
              isFavorite={
                playback.currentItem
                  ? favoriteSet.has(playback.currentItem.id)
                  : false
              }
              onToggleFavorite={() => {
                if (playback.currentItem) {
                  void handleToggleFavorite(playback.currentItem.id);
                }
              }}
              lyrics={lyrics}
              settings={settings}
              equalizer={equalizer}
              accentPrimary={accent.primary}
              accentSecondary={accent.secondary}
              frameRef={visualizerFrameRef}
              onJumpToQueueIndex={(idx) =>
                setPlayback((prev) => ({
                  ...prev,
                  queueIndex: idx,
                  currentItem: prev.queue[idx] ?? null,
                }))
              }
              onMoveQueueItem={handleMoveQueueItem}
              onRemoveFromQueue={(idx) =>
                setPlayback((prev) => ({
                  ...prev,
                  queue: prev.queue.filter((_, i) => i !== idx),
                }))
              }
              onClearQueue={() =>
                setPlayback((prev) => ({
                  ...prev,
                  queue: [],
                  queueIndex: -1,
                }))
              }
              onSaveQueueAsPlaylist={() => {
                void handleSaveQueueAsPlaylist();
              }}
              onSeekToMs={(ms) =>
                setPlayback((prev) => ({ ...prev, positionMs: ms }))
              }
            />
          </div>
        </div>
      </div>

      <BottomPlayerBar
        playback={playback}
        isFavorite={
          playback.currentItem ? favoriteSet.has(playback.currentItem.id) : false
        }
        rightPanelOpen={settings.rightPanelOpen}
        rightPanelTab={settings.rightPanelTab}
        onTogglePlay={handleTogglePlay}
        onPrev={() => notify('Anterior pista disponible cuando haya cola activa.')}
        onNext={() => notify('Siguiente pista disponible cuando haya cola activa.')}
        onToggleShuffle={() =>
          setPlayback((prev) => ({ ...prev, shuffle: !prev.shuffle }))
        }
        onCycleRepeat={() =>
          setPlayback((prev) => ({
            ...prev,
            repeatMode:
              prev.repeatMode === 'off'
                ? 'all'
                : prev.repeatMode === 'all'
                ? 'one'
                : 'off',
          }))
        }
        onSeek={(positionMs) =>
          setPlayback((prev) => ({ ...prev, positionMs }))
        }
        onVolumeChange={(volume) => {
          setPlayback((prev) => ({ ...prev, volume, muted: volume === 0 }));
          if (runtime.tauriAvailable) {
            void tauriBridge.playbackSetVolume(volume);
          }
        }}
        onToggleMute={() =>
          setPlayback((prev) => ({ ...prev, muted: !prev.muted }))
        }
        onToggleFavorite={() => {
          if (playback.currentItem) {
            void handleToggleFavorite(playback.currentItem.id);
          }
        }}
        onToggleRightPanel={toggleRightPanel}
        onOpenEqualizer={() => navigate('equalizer')}
        onOpenSleepTimer={() => setSleepDialogOpen(true)}
      />

      <SleepTimerDialog
        open={sleepDialogOpen}
        active={playback.sleepTimer.active}
        remainingSeconds={playback.sleepTimer.remainingSeconds}
        onSelectMinutes={handleSetSleepTimer}
        onClose={() => setSleepDialogOpen(false)}
      />

      {notice && (
        <div
          role="status"
          className="fixed bottom-24 right-4 z-50 max-w-sm px-4 py-2.5 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-elevated)] text-xs font-medium text-[var(--text-primary)]"
        >
          {notice}
        </div>
      )}
    </div>
  );
}
