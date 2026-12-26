import {
  ArrowDown,
  ArrowUp,
  Check,
  Disc3,
  Heart,
  ListOrdered,
  MessageSquareText,
  Trash2,
  X,
} from 'lucide-react';
import React from 'react';
import { formatFileSize, formatTime } from '../../constants/presets';
import {
  AudioTrack,
  DesktopSettings,
  EqualizerConfig,
  LyricLine,
  PlaybackState,
  RightPanelTab,
  VisualizerFrame,
} from '../../types';
import { CoverArt } from '../common/CoverArt';
import { VisualizerCanvas } from '../visualizer/VisualizerCanvas';

interface RightPanelProps {
  open: boolean;
  tab: RightPanelTab;
  onChangeTab: (tab: RightPanelTab) => void;
  onClose: () => void;
  playback: PlaybackState;
  currentTrack: AudioTrack | null;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  lyrics: LyricLine[];
  settings: DesktopSettings;
  equalizer: EqualizerConfig;
  accentPrimary: string;
  accentSecondary: string;
  frameRef: React.MutableRefObject<VisualizerFrame | null>;
  onJumpToQueueIndex: (index: number) => void;
  onMoveQueueItem: (fromIndex: number, toIndex: number) => void;
  onRemoveFromQueue: (index: number) => void;
  onClearQueue: () => void;
  onSaveQueueAsPlaylist: () => void;
  onSeekToMs: (ms: number) => void;
}

export function RightPanel({
  open,
  tab,
  onChangeTab,
  onClose,
  playback,
  currentTrack,
  isFavorite,
  onToggleFavorite,
  lyrics,
  settings,
  equalizer,
  accentPrimary,
  accentSecondary,
  frameRef,
  onJumpToQueueIndex,
  onMoveQueueItem,
  onRemoveFromQueue,
  onClearQueue,
  onSaveQueueAsPlaylist,
  onSeekToMs,
}: RightPanelProps) {
  if (!open) return null;

  let activeLyricIndex = -1;
  for (let i = 0; i < lyrics.length; i++) {
    if (playback.positionMs >= lyrics[i].timeMs) activeLyricIndex = i;
    else break;
  }

  return (
    <aside className="hidden md:flex w-[296px] h-full flex-col rounded-xl border border-[var(--surface-border)] bg-[var(--surface-frame)] shrink-0 overflow-hidden">
      {/* Header matching reference right card */}
      <div className="h-12 px-3.5 flex items-center justify-between gap-2 border-b border-[var(--surface-border)] shrink-0">
        <span className="text-[13px] font-semibold text-[var(--text-primary)] truncate">
          {playback.currentItem?.title ?? 'Ahora suena'}
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar panel derecho"
          className="p-1 rounded text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] cursor-pointer shrink-0"
        >
          <X size={15} />
        </button>
      </div>

      {/* Compact tab bar */}
      <div className="px-3 pt-2.5 pb-2 shrink-0">
        <div className="grid grid-cols-3 gap-1 bg-[var(--surface-outer)] p-0.5 rounded-lg border border-[var(--surface-border)]">
          {(
            [
              { id: 'now', label: 'Vista', icon: Disc3 },
              { id: 'queue', label: 'Cola', icon: ListOrdered },
              { id: 'lyrics', label: 'Letras', icon: MessageSquareText },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeTab(item.id)}
                className={`h-7 rounded-md text-[11.5px] font-medium flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--surface-active)] text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon size={12} />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Panel body */}
      <div className="flex-1 min-h-0 overflow-y-auto aureo-scroll px-3.5 pb-3.5 flex flex-col gap-3">
        {tab === 'now' && (
          <>
            <CoverArt
              src={playback.currentItem?.coverUrl ?? null}
              alt={playback.currentItem?.title ?? 'Sin reproducción'}
              size="lg"
              kind={playback.currentItem?.kind ?? 'audio'}
              className="rounded-xl"
            />

            <div className="flex items-start justify-between gap-2 px-0.5">
              <div className="min-w-0">
                <div className="font-display text-base font-bold text-[var(--text-primary)] truncate">
                  {playback.currentItem?.title ?? 'Sin pista activa'}
                </div>
                <div className="text-xs text-[var(--text-secondary)] truncate mt-0.5">
                  {playback.currentItem?.subtitle ?? 'Selecciona una canción de tu biblioteca'}
                </div>
              </div>
              {playback.currentItem && (
                <button
                  type="button"
                  onClick={onToggleFavorite}
                  aria-label={isFavorite ? 'Quitar de favoritos' : 'Añadir a favoritos'}
                  className="p-1.5 rounded-full hover:bg-[var(--surface-hover)] cursor-pointer shrink-0"
                >
                  {isFavorite ? (
                    <span className="w-5 h-5 rounded-full bg-emerald-500 text-black flex items-center justify-center">
                      <Check size={12} strokeWidth={3} />
                    </span>
                  ) : (
                    <Heart size={16} className="text-[var(--text-secondary)]" />
                  )}
                </button>
              )}
            </div>

            {settings.visualizerEnabled && (
              <div className="rounded-lg border border-[var(--surface-border)] bg-[var(--surface-elevated)] p-2.5">
                <VisualizerCanvas
                  mode={settings.visualizerMode}
                  isPlaying={playback.isPlaying}
                  enabled={settings.visualizerEnabled}
                  accentPrimary={accentPrimary}
                  accentSecondary={accentSecondary}
                  fpsCap={settings.visualizerFpsCap}
                  height={52}
                  frameRef={frameRef}
                />
              </div>
            )}

            {/* Honest replacement for Spotify's "Acerca del artista": real Android AudioTrack metadata */}
            <div className="rounded-lg border border-[var(--surface-border)] bg-[var(--surface-elevated)] p-3.5 flex flex-col gap-2">
              <h3 className="font-display text-xs font-semibold text-[var(--text-primary)]">
                Información de la pista
              </h3>
              <dl className="flex flex-col gap-1.5 text-[11.5px]">
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--text-muted)]">Artista</dt>
                  <dd className="text-[var(--text-primary)] truncate">{currentTrack?.artist || '—'}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--text-muted)]">Álbum</dt>
                  <dd className="text-[var(--text-primary)] truncate">{currentTrack?.album || '—'}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--text-muted)]">Duración</dt>
                  <dd className="text-[var(--text-primary)] tabular-nums">
                    {playback.durationMs > 0 ? formatTime(playback.durationMs) : '—'}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--text-muted)]">Formato</dt>
                  <dd className="text-[var(--text-primary)] truncate">{currentTrack?.mimeType || '—'}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--text-muted)]">Bitrate</dt>
                  <dd className="text-[var(--text-primary)] tabular-nums">
                    {currentTrack?.bitrateKbps ? `${currentTrack.bitrateKbps} kbps` : '—'}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--text-muted)]">Tamaño</dt>
                  <dd className="text-[var(--text-primary)] tabular-nums">
                    {formatFileSize(currentTrack?.sizeBytes)}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Honest replacement for Spotify's "Créditos": real playback settings summary */}
            <div className="rounded-lg border border-[var(--surface-border)] bg-[var(--surface-elevated)] p-3.5 flex flex-col gap-2">
              <h3 className="font-display text-xs font-semibold text-[var(--text-primary)]">
                Estado de reproducción
              </h3>
              <dl className="flex flex-col gap-1.5 text-[11.5px]">
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--text-muted)]">Ecualizador</dt>
                  <dd className="text-[var(--text-primary)] truncate">
                    {equalizer.enabled ? equalizer.preset : 'Desactivado'}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--text-muted)]">Gapless</dt>
                  <dd className="text-[var(--text-primary)]">
                    {settings.gaplessPlayback ? 'Activo' : 'Inactivo'}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--text-muted)]">Crossfade</dt>
                  <dd className="text-[var(--text-primary)] tabular-nums">
                    {settings.crossfadeSec > 0 ? `${settings.crossfadeSec} s` : 'Desactivado'}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--text-muted)]">Temporizador</dt>
                  <dd className="text-[var(--text-primary)] tabular-nums">
                    {playback.sleepTimer.active
                      ? formatTime(playback.sleepTimer.remainingSeconds * 1000)
                      : 'Desactivado'}
                  </dd>
                </div>
              </dl>
            </div>
          </>
        )}

        {tab === 'queue' &&
          (playback.queue.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center px-3 py-10">
              <ListOrdered size={26} className="text-[var(--text-muted)] mb-3" />
              <p className="text-sm font-medium text-[var(--text-primary)]">
                La cola está vacía
              </p>
              <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                Aquí podrás ver, reordenar o guardar como playlist las pistas en reproducción.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2 px-0.5">
                <span className="text-xs text-[var(--text-muted)] tabular-nums">
                  {playback.queue.length} elemento(s)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onSaveQueueAsPlaylist}
                    className="text-[11.5px] font-medium hover:underline cursor-pointer"
                    style={{ color: 'var(--aureo-accent)' }}
                  >
                    Guardar lista
                  </button>
                  <button
                    type="button"
                    onClick={onClearQueue}
                    className="text-[11.5px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 size={12} />
                    Vaciar
                  </button>
                </div>
              </div>

              {playback.queue.map((item, idx) => {
                const isCurrent = idx === playback.queueIndex;
                return (
                  <div
                    key={`${item.id}-${idx}`}
                    className={`group flex items-center gap-2 p-1.5 rounded-lg border transition-colors ${
                      isCurrent
                        ? 'border-[var(--aureo-accent-border)] bg-[var(--aureo-accent-tint)]'
                        : 'border-transparent hover:bg-[var(--surface-hover)]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onJumpToQueueIndex(idx)}
                      className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <CoverArt src={item.coverUrl} alt={item.title} size="xs" kind={item.kind} />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-medium text-[var(--text-primary)] truncate">
                          {item.title}
                        </div>
                        <div className="text-[11px] text-[var(--text-secondary)] truncate">
                          {item.subtitle}
                        </div>
                      </div>
                    </button>
                    <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => onMoveQueueItem(idx, idx - 1)}
                        aria-label="Subir en cola"
                        className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp size={12} />
                      </button>
                      <button
                        type="button"
                        disabled={idx === playback.queue.length - 1}
                        onClick={() => onMoveQueueItem(idx, idx + 1)}
                        aria-label="Bajar en cola"
                        className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown size={12} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveFromQueue(idx)}
                        aria-label={`Quitar ${item.title}`}
                        className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ))}

        {tab === 'lyrics' &&
          (lyrics.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center px-3 py-10">
              <MessageSquareText size={26} className="text-[var(--text-muted)] mb-3" />
              <p className="text-sm font-medium text-[var(--text-primary)]">
                Sin letras disponibles
              </p>
              <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                Soporte para archivos .lrc (karaoke por palabra), .txt con marcas y etiquetas ID3 SYLT/USLT cuando el escáner nativo esté conectado.
              </p>
            </div>
          ) : (
            <div
              className="flex flex-col gap-2.5 py-1"
              style={{ fontSize: `${Math.round(14 * settings.lyricsFontScale)}px` }}
            >
              {lyrics.map((line, idx) => {
                const isCurrent = idx === activeLyricIndex;
                return (
                  <button
                    key={`${line.timeMs}-${idx}`}
                    type="button"
                    onClick={() => onSeekToMs(line.timeMs)}
                    className={`text-left px-2 py-1 rounded transition-colors cursor-pointer leading-snug ${
                      isCurrent
                        ? 'font-semibold text-[var(--text-primary)] bg-[var(--surface-elevated)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
                    }`}
                  >
                    {isCurrent && settings.lyricsKaraoke && line.words && line.words.length > 0
                      ? line.words.map((word, wIdx) => (
                          <span
                            key={`${word.startMs}-${wIdx}`}
                            style={
                              playback.positionMs >= word.startMs
                                ? { color: 'var(--aureo-accent)' }
                                : undefined
                            }
                          >
                            {word.text}
                          </span>
                        ))
                      : line.text}
                  </button>
                );
              })}
            </div>
          ))}
      </div>
    </aside>
  );
}
