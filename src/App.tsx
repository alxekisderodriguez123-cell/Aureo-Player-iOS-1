import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { EMPTY_LIBRARY, tauriBridge } from './api/tauriBridge';
import { BottomPlayerBar } from './components/layout/BottomPlayerBar';
import { RightPanel } from './components/layout/RightPanel';
import { Sidebar } from './components/layout/Sidebar';
import { TopBar } from './components/layout/TopBar';
import { ACCENT_OPTIONS } from './constants/presets';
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
import {
  AlbumSummary,
  ArtistSummary,
  AudioTrack,
  LibrarySnapshot,
  LyricLine,
  NavSection,
  PlaybackState,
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
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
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

  // Apply theme, accent, and reduced-motion tokens directly to <html>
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
    root.dataset.reducedMotion = settings.reducedMotion ? 'on' : 'off';

    return () => mq.removeEventListener('change', applyTheme);
  }, [settings.themeMode, settings.reducedMotion, accent.primary, accent.secondary]);

  // Query Tauri runtime & subscribe to visualizer frames when available
  useEffect(() => {
    let active = true;
    let unlisten: (() => void) | undefined;

    void tauriBridge.getRuntimeStatus().then((status) => {
      if (active) setRuntime(status);
    });

    void tauriBridge.onVisualizerFrame((frame) => {
      visualizerFrameRef.current = frame;
    }).then((fn) => {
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
    const created = {
      id: `local-${Date.now()}`,
      name,
      createdAt: Date.now(),
      trackIds: [],
    };
    setLibrary((prev) => ({
      ...prev,
      playlists: [created, ...prev.playlists],
    }));
    notify(`Playlist "${name}" creada en sesión (persistencia SQLite en Fase 2).`);
  };

  const handleDeletePlaylist = (id: string) => {
    setLibrary((prev) => ({
      ...prev,
      playlists: prev.playlists.filter((p) => p.id !== id),
    }));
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
            videos={library.videos}
            playlists={library.playlists}
            favoriteIds={library.favoriteIds}
            historyIds={library.historyIds}
            watchedFolders={library.watchedFolders}
            onNavigate={navigate}
            onPlayTrack={handlePlayTrack}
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
            onPlayTrack={handlePlayTrack}
            onToggleFavorite={handleToggleFavorite}
            onRequestScan={handleRequestScan}
          />
        );
      case 'albums':
        return (
          <AlbumsScreen
            albums={albums}
            onPlayTrack={handlePlayTrack}
            onRequestScan={handleRequestScan}
          />
        );
      case 'artists':
        return (
          <ArtistsScreen
            artists={artists}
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
            onUpdateSettings={updateSettings}
            onResetSettings={resetSettings}
          />
        );
    }
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-[var(--surface-frame)] text-[var(--text-primary)] overflow-hidden">
      <div className="flex-1 min-h-0 flex overflow-hidden">
        <Sidebar
          activeSection={activeSection}
          onSelect={navigate}
          mobileOpen={mobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
          playlistCount={library.playlists.length}
          trackCount={library.tracks.length}
        />

        <div className="flex-1 min-w-0 flex flex-col bg-[var(--surface-main)] overflow-hidden">
          <TopBar
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            canGoBack={historyIdx > 0}
            canGoForward={historyIdx < history.length - 1}
            onGoBack={goBack}
            onGoForward={goForward}
            rightPanelOpen={settings.rightPanelOpen}
            rightPanelTab={settings.rightPanelTab}
            onToggleRightPanel={toggleRightPanel}
            onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
          />

          <main
            className={`flex-1 min-h-0 ${
              activeSection === 'songs' ? 'overflow-hidden' : 'overflow-y-auto aureo-scroll'
            }`}
          >
            {renderSection()}
          </main>
        </div>

        <RightPanel
          open={settings.rightPanelOpen}
          tab={settings.rightPanelTab}
          onChangeTab={(tab) => updateSettings({ rightPanelTab: tab })}
          onClose={() => updateSettings({ rightPanelOpen: false })}
          queue={playback.queue}
          queueIndex={playback.queueIndex}
          lyrics={lyrics}
          positionMs={playback.positionMs}
          lyricsKaraoke={settings.lyricsKaraoke}
          lyricsFontScale={settings.lyricsFontScale}
          onJumpToQueueIndex={(idx) =>
            setPlayback((prev) => ({
              ...prev,
              queueIndex: idx,
              currentItem: prev.queue[idx] ?? null,
            }))
          }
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
          onSeekToMs={(ms) => setPlayback((prev) => ({ ...prev, positionMs: ms }))}
        />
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
      />

      {notice && (
        <div
          role="status"
          className="fixed bottom-24 right-4 z-50 max-w-sm px-4 py-2.5 rounded-md border border-[var(--surface-border)] bg-[var(--surface-elevated)] text-xs font-medium text-[var(--text-primary)]"
        >
          {notice}
        </div>
      )}
    </div>
  );
}
