export type NavSection =
  | 'home'
  | 'library'
  | 'songs'
  | 'albums'
  | 'artists'
  | 'videos'
  | 'playlists'
  | 'youtube'
  | 'equalizer'
  | 'settings';

export type RightPanelTab = 'now' | 'queue' | 'lyrics';

export type VisualizerMode =
  | 'spectrum'
  | 'bars'
  | 'waveform'
  | 'circular'
  | 'animated_waves';

export type RepeatMode = 'off' | 'all' | 'one';
export type ThemeMode = 'dark' | 'light' | 'auto';
export type SortKey = 'recent' | 'title' | 'artist' | 'album' | 'duration';
export type DurationFilter = 'all' | 'short' | 'medium' | 'long';
export type QueueBehavior = 'replace' | 'next';
export type VideoResizeMode = 'fit' | 'fill' | 'zoom';

export interface AccentOption {
  id: string;
  label: string;
  primary: string;
  secondary: string;
}

export interface LyricWord {
  startMs: number;
  endMs: number;
  text: string;
}

export interface LyricLine {
  timeMs: number;
  endTimeMs?: number;
  text: string;
  words?: LyricWord[];
  isSynchronized: boolean;
}

export interface AudioTrack {
  id: string;
  filePath: string;
  title: string;
  artist: string;
  album: string;
  durationMs: number;
  coverUrl: string | null;
  addedAt: number;
  modifiedAt?: number;
  sizeBytes?: number;
  mimeType?: string;
  bitrateKbps?: number;
  sampleRateHz?: number;
  hasEmbeddedLyrics?: boolean;
}

export interface VideoMediaItem {
  id: string;
  filePath: string;
  title: string;
  folder: string;
  durationMs: number | null;
  width?: number;
  height?: number;
  sizeBytes?: number;
  mimeType?: string;
  thumbnailUrl: string | null;
  addedAt: number;
}

export interface AlbumSummary {
  id: string;
  name: string;
  artist: string;
  coverUrl: string | null;
  trackCount: number;
  totalDurationMs: number;
  tracks: AudioTrack[];
}

export interface ArtistSummary {
  name: string;
  coverUrl: string | null;
  trackCount: number;
  albumCount: number;
  tracks: AudioTrack[];
}

export interface Playlist {
  id: string;
  name: string;
  createdAt: number;
  trackIds: string[];
}

export interface DuplicateGroup {
  signature: string;
  tracks: AudioTrack[];
}

export interface QueueItem {
  id: string;
  kind: 'audio' | 'video';
  title: string;
  subtitle: string;
  durationMs: number;
  filePath: string;
  coverUrl: string | null;
}

export interface EqualizerConfig {
  enabled: boolean;
  preset: string;
  /** 10 bands in dB (-12..+12): 60, 170, 310, 600, 1k, 3k, 6k, 12k, 14k, 16k */
  bandsDb: number[];
  /** 0..100 */
  bassBoost: number;
  /** 0..100 (spatial stereo widening) */
  spatialEffect: number;
}

export interface SleepTimerState {
  active: boolean;
  totalMinutes: number;
  remainingSeconds: number;
}

export interface PlaybackState {
  currentItem: QueueItem | null;
  isPlaying: boolean;
  positionMs: number;
  durationMs: number;
  volume: number; // 0..1
  muted: boolean;
  shuffle: boolean;
  repeatMode: RepeatMode;
  queue: QueueItem[];
  queueIndex: number;
  sleepTimer: SleepTimerState;
}

export interface VisualizerFrame {
  spectrum: number[]; // 32 normalized bins 0..1
  waveform: number[]; // 64 normalized samples -1..1
  energy: number;
}

export interface LibrarySnapshot {
  tracks: AudioTrack[];
  videos: VideoMediaItem[];
  playlists: Playlist[];
  favoriteIds: string[];
  historyIds: string[];
  watchedFolders: string[];
  excludedPaths: string[];
  lastScannedAt: number | null;
}

export interface ScanReport {
  addedAudio: number;
  updatedAudio: number;
  removedAudio: number;
  unchangedAudio: number;
  addedVideos: number;
  updatedVideos: number;
  removedVideos: number;
  unchangedVideos: number;
  warnings: string[];
  durationMs: number;
}

export interface ScanResult {
  snapshot: LibrarySnapshot;
  report: ScanReport;
}

export interface ScanProgressEvent {
  phase: 'scanning' | 'done' | string;
  scanned: number;
  added: number;
  updated: number;
  currentPath: string;
}

export interface DesktopSettings {
  themeMode: ThemeMode;
  accentId: string;
  ambientCoverColors: boolean;
  reducedMotion: boolean;
  visualizerEnabled: boolean;
  visualizerMode: VisualizerMode;
  visualizerFpsCap: 20 | 30;
  lyricsAutoScroll: boolean;
  lyricsKaraoke: boolean;
  lyricsFontScale: number;
  gaplessPlayback: boolean;
  crossfadeSec: number; // 0..12
  resumeOnStart: boolean;
  queueBehavior: QueueBehavior;
  autoScanOnStart: boolean;
  continueVideoAudioInBackground: boolean;
  videoResizeMode: VideoResizeMode;
  rightPanelOpen: boolean;
  rightPanelTab: RightPanelTab;
  sidebarCollapsed: boolean;
  sidebarLibraryTab: 'songs' | 'albums' | 'artists';
  sidebarSortMode: 'recent' | 'title';
  youtubeFallbackMode: 'confirm' | 'auto';
}

export interface BackendCommandResult<T> {
  ok: boolean;
  data?: T;
  error?: string;
}

export interface RuntimeStatus {
  tauriAvailable: boolean;
  audioBackend: 'gstreamer-pending' | 'gstreamer' | 'unavailable';
  libraryBackend: 'sqlite-pending' | 'sqlite' | 'unavailable';
  mprisBackend: 'dbus-pending' | 'dbus' | 'unavailable';
}
