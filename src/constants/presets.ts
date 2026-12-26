import { AccentOption, DesktopSettings, EqualizerConfig, VisualizerMode } from '../types';

export const APP_NAME = 'Aureo Player';
export const APP_SUBTITLE = 'Escritorio Linux';

export const ACCENT_OPTIONS: AccentOption[] = [
  { id: 'gold', label: 'Oro Aureo', primary: '#E2B45E', secondary: '#F0CF8E' },
  { id: 'sky', label: 'Azul Aureo', primary: '#3FA9FF', secondary: '#7CE8FF' },
  { id: 'indigo', label: 'Índigo', primary: '#6366F1', secondary: '#A5B4FC' },
  { id: 'violet', label: 'Violeta', primary: '#8B5CF6', secondary: '#C4B5FD' },
  { id: 'emerald', label: 'Esmeralda', primary: '#10B981', secondary: '#6EE7B7' },
  { id: 'amber', label: 'Ámbar', primary: '#F59E0B', secondary: '#FCD34D' },
  { id: 'rose', label: 'Rosa', primary: '#F43F5E', secondary: '#FDA4AF' },
  { id: 'slate', label: 'Platino', primary: '#94A3B8', secondary: '#CBD5E1' },
];

export const EQ_FREQUENCIES = ['60', '170', '310', '600', '1k', '3k', '6k', '12k', '14k', '16k'];

export const EQ_PRESETS: Record<string, number[]> = {
  Normal: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  Pop: [-1.5, 1.5, 3.5, 4.5, 3, -1, -1.5, 1, 2.5, 3],
  Rock: [5, 3.5, 1.5, -1.5, -2.5, 1, 3.5, 5, 5.5, 5],
  Jazz: [3.5, 2.5, 1, 2, -2, -1.5, 1, 2.5, 3.5, 4],
  'Clásico': [4.5, 3.5, 2, 1, -1, -0.5, 2, 3.5, 4, 4.5],
  'Electrónica': [6, 4.5, 1.5, 0, -2, 2, 3.5, 5.5, 6.5, 6],
  Voz: [-2, -1, 1.5, 3.5, 4.5, 3.5, 1, -1, -2, -2],
  Personalizado: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
};

export const VISUALIZER_MODES: Array<{ id: VisualizerMode; label: string }> = [
  { id: 'bars', label: 'Barras' },
  { id: 'spectrum', label: 'Espectro' },
  { id: 'waveform', label: 'Onda' },
  { id: 'circular', label: 'Circular' },
  { id: 'animated_waves', label: 'Ondas' },
];

export const DEFAULT_SETTINGS: DesktopSettings = {
  themeMode: 'dark',
  accentId: 'gold',
  ambientCoverColors: true,
  reducedMotion: false,
  visualizerEnabled: true,
  visualizerMode: 'bars',
  visualizerFpsCap: 30,
  lyricsAutoScroll: true,
  lyricsKaraoke: true,
  lyricsFontScale: 1.0,
  gaplessPlayback: true,
  crossfadeSec: 0,
  resumeOnStart: true,
  queueBehavior: 'replace',
  autoScanOnStart: true,
  continueVideoAudioInBackground: false,
  videoResizeMode: 'fit',
  rightPanelOpen: true,
  rightPanelTab: 'now',
  sidebarCollapsed: false,
  sidebarLibraryTab: 'songs',
  sidebarSortMode: 'recent',
  youtubeFallbackMode: 'confirm',
};

export const DEFAULT_EQUALIZER: EqualizerConfig = {
  enabled: true,
  preset: 'Normal',
  bandsDb: [...EQ_PRESETS.Normal],
  bassBoost: 0,
  spatialEffect: 0,
};

export function formatTime(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  if (hours > 0) {
    return `${hours}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}
