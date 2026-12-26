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

  const visualizerFrameRef = useRef<VisualizerFrame | null>(null);
  const noticeTimerRef = useRef<number | null>(null);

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
    }, 3200);
  }, []);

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

  // Query Tauri runtime & subscribe to visualizer frames when available
  useEffect(() => {
    let active = true;
    let unlisten: (() => void) | undefined;

    void tauriBridge.getRuntimeStatus().then((status) => {
      if (active) setRuntime(status);
    });

    void tauriBridge
      .onVisualizerFrame((frame) => {
        visualizerFrameRef.current = frame;
      })
      .then((fn) => {
        if (active) unlisten = fn;
        else fn();
      });

    return () => {
      active = false;
      if (unlisten) unlisten();
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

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

  const handleRequestScan = () => {
    if (!runtime.tauriAvailable) {
      notify(
        'El escáner de carpetas nativo se habilitará en Fase 2 dentro de Tauri 2 (Linux).'
      );
      return;
    }
    void tauriBridge.scanLibrary(library.watchedFolders).then((res) => {
      if (!res.ok) {
        notify(res.error ?? 'Escáner aún no implementado.');
        return;
      }
      if (res.data) setLibrary(res.data);
    });
  };

  const handleCheckDuplicates = () => {
    notify(
      'La detección de duplicados sobre SQLite se habilitará al conectar el escáner nativo (Fase 2).'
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
        notify(res.error ?? 'Reproducción de vídeo pendiente (Fase 5).');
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

  const handleSaveQueueAsPlaylist = () => {
    if (playback.queue.length === 0) return;
    const name = `Cola (${playback.queue.length})`;
    setLibrary((prev) => ({
      ...prev,
      playlists: [
        {
          id: `queue-${Date.now()}`,
          name,
          createdAt: Date.now(),
          trackIds: playback.queue
            .filter((q) => q.kind === 'audio')
            .map((q) => q.id),
        },
        ...prev.playlists,
      ],
    }));
    notify(`Playlist "${name}" creada en sesión (persistencia SQLite en Fase 2).`);
  };

  const handleToggleFavorite = (trackId: string) => {
    setLibrary((prev) => {
      const exists = prev.favoriteIds.includes(trackId);
      return {
        ...prev,
        favoriteIds: exists
          ? prev.favoriteIds.filter((id) => id !== trackId)
          : [trackId, ...prev.favoriteIds],
      };
    });
  };

  const handleCreatePlaylist = (name: string) => {
    setLibrary((prev) => ({
      ...prev,
      playlists: [
        {
          id: `local-${Date.now()}`,
          name,
          createdAt: Date.now(),
          trackIds: [],
        },
        ...prev.playlists,
      ],
    }));
    notify(`Playlist "${name}" creada en sesión (persistencia SQLite en Fase 2).`);
  };

  const handleDeletePlaylist = (id: string) => {
    setLibrary((prev) => ({
      ...prev,
      playlists: prev.playlists.filter((p) => p.id !== id),
    }));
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
            onNavigate={navigate}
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
            onCreatePlaylist={handleCreatePlaylist}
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
                  handleToggleFavorite(playback.currentItem.id);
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
              onSaveQueueAsPlaylist={handleSaveQueueAsPlaylist}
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
            handleToggleFavorite(playback.currentItem.id);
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
