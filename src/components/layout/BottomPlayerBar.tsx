import {
  Check,
  Clock,
  Heart,
  ListOrdered,
  Maximize2,
  MessageSquareText,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from 'lucide-react';
import React from 'react';
import { formatTime } from '../../constants/presets';
import { PlaybackState, RightPanelTab } from '../../types';
import { CoverArt } from '../common/CoverArt';

interface BottomPlayerBarProps {
  playback: PlaybackState;
  isFavorite: boolean;
  rightPanelOpen: boolean;
  rightPanelTab: RightPanelTab;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onSeek: (positionMs: number) => void;
  onVolumeChange: (volume: number) => void;
  onToggleMute: () => void;
  onToggleFavorite: () => void;
  onToggleRightPanel: (tab: RightPanelTab) => void;
  onOpenEqualizer: () => void;
  onOpenSleepTimer: () => void;
}

export function BottomPlayerBar({
  playback,
  isFavorite,
  rightPanelOpen,
  rightPanelTab,
  onTogglePlay,
  onPrev,
  onNext,
  onToggleShuffle,
  onCycleRepeat,
  onSeek,
  onVolumeChange,
  onToggleMute,
  onToggleFavorite,
  onToggleRightPanel,
  onOpenEqualizer,
  onOpenSleepTimer,
}: BottomPlayerBarProps) {
  const hasItem = Boolean(playback.currentItem);
  const progressMax = Math.max(1, playback.durationMs);
  const effectiveVol = playback.muted ? 0 : playback.volume;

  return (
    <footer className="h-[74px] px-3 grid grid-cols-[minmax(160px,1fr)_minmax(260px,1.6fr)_minmax(160px,1fr)] items-center gap-3 bg-[var(--surface-outer)] shrink-0">
      {/* Left: track info */}
      <div className="flex items-center gap-3 min-w-0">
        <CoverArt
          src={playback.currentItem?.coverUrl ?? null}
          alt={playback.currentItem?.title ?? 'Sin reproducción'}
          size="md"
          kind={playback.currentItem?.kind ?? 'audio'}
        />
        <div className="min-w-0 flex-1">
          <div className="text-[13px] font-semibold text-[var(--text-primary)] truncate">
            {playback.currentItem ? playback.currentItem.title : 'Sin reproducción activa'}
          </div>
          <div className="text-[11.5px] text-[var(--text-secondary)] truncate">
            {playback.currentItem ? playback.currentItem.subtitle : 'Aureo Player · Local'}
          </div>
        </div>
        {hasItem && (
          <button
            type="button"
            onClick={onToggleFavorite}
            aria-label={isFavorite ? 'Quitar de favoritos' : 'Añadir a favoritos'}
            className="p-1.5 rounded-full hover:bg-[var(--surface-hover)] cursor-pointer shrink-0 flex items-center gap-1"
          >
            {isFavorite ? (
              <span className="w-4 h-4 rounded-full bg-emerald-500 text-black flex items-center justify-center">
                <Check size={10} strokeWidth={3} />
              </span>
            ) : (
              <Heart size={15} className="text-[var(--text-secondary)]" />
            )}
          </button>
        )}
      </div>

      {/* Center: transport + seek bar matching reference */}
      <div className="flex flex-col items-center justify-center gap-1 min-w-0">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onToggleShuffle}
            aria-label="Aleatorio"
            className="p-1 rounded transition-colors cursor-pointer"
            style={
              playback.shuffle
                ? { color: 'var(--aureo-accent)' }
                : { color: 'var(--text-secondary)' }
            }
          >
            <Shuffle size={15} />
          </button>

          <button
            type="button"
            onClick={onPrev}
            disabled={!hasItem}
            aria-label="Anterior"
            className="p-1 rounded text-[var(--text-primary)] hover:bg-[var(--surface-hover)] disabled:opacity-35 disabled:cursor-default cursor-pointer"
          >
            <SkipBack size={17} />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={playback.isPlaying ? 'Pausar' : 'Reproducir'}
            className="w-9 h-9 rounded-full flex items-center justify-center hover:opacity-90 transition-opacity cursor-pointer"
            style={{
              backgroundColor: 'var(--aureo-accent-soft)',
              color: 'var(--aureo-on-accent)',
            }}
          >
            {playback.isPlaying ? (
              <Pause size={17} fill="currentColor" />
            ) : (
              <Play size={17} fill="currentColor" className="translate-x-[1px]" />
            )}
          </button>

          <button
            type="button"
            onClick={onNext}
            disabled={!hasItem}
            aria-label="Siguiente"
            className="p-1 rounded text-[var(--text-primary)] hover:bg-[var(--surface-hover)] disabled:opacity-35 disabled:cursor-default cursor-pointer"
          >
            <SkipForward size={17} />
          </button>

          <button
            type="button"
            onClick={onCycleRepeat}
            aria-label="Repetir"
            className="p-1 rounded transition-colors cursor-pointer"
            style={
              playback.repeatMode !== 'off'
                ? { color: 'var(--aureo-accent)' }
                : { color: 'var(--text-secondary)' }
            }
          >
            {playback.repeatMode === 'one' ? <Repeat1 size={15} /> : <Repeat size={15} />}
          </button>
        </div>

        <div className="w-full max-w-xl flex items-center gap-2.5">
          <span className="text-[11px] tabular-nums text-[var(--text-muted)] w-9 text-right shrink-0">
            {formatTime(playback.positionMs)}
          </span>
          <input
            type="range"
            min={0}
            max={progressMax}
            value={Math.min(playback.positionMs, progressMax)}
            onChange={(e) => onSeek(Number(e.target.value))}
            disabled={!hasItem}
            aria-label="Progreso de reproducción"
            className="aureo-range flex-1 min-w-0 disabled:opacity-40"
          />
          <span className="text-[11px] tabular-nums text-[var(--text-muted)] w-9 shrink-0">
            {formatTime(playback.durationMs)}
          </span>
        </div>
      </div>

      {/* Right: compact utility controls */}
      <div className="flex items-center justify-end gap-1.5 min-w-0">
        <button
          type="button"
          onClick={() => onToggleRightPanel('lyrics')}
          title="Letras"
          aria-label="Mostrar letras"
          className="hidden md:flex p-1.5 rounded hover:bg-[var(--surface-hover)] cursor-pointer"
          style={
            rightPanelOpen && rightPanelTab === 'lyrics'
              ? { color: 'var(--aureo-accent)' }
              : { color: 'var(--text-secondary)' }
          }
        >
          <MessageSquareText size={15} />
        </button>

        <button
          type="button"
          onClick={() => onToggleRightPanel('queue')}
          title="Cola de reproducción"
          aria-label="Mostrar cola"
          className="hidden md:flex p-1.5 rounded hover:bg-[var(--surface-hover)] cursor-pointer"
          style={
            rightPanelOpen && rightPanelTab === 'queue'
              ? { color: 'var(--aureo-accent)' }
              : { color: 'var(--text-secondary)' }
          }
        >
          <ListOrdered size={15} />
        </button>

        <button
          type="button"
          onClick={onOpenEqualizer}
          title="Ecualizador"
          aria-label="Abrir ecualizador"
          className="hidden sm:flex p-1.5 rounded text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] cursor-pointer"
        >
          <SlidersHorizontal size={15} />
        </button>

        <button
          type="button"
          onClick={onOpenSleepTimer}
          title="Temporizador de apagado"
          aria-label="Temporizador de apagado"
          className="hidden sm:flex p-1.5 rounded hover:bg-[var(--surface-hover)] cursor-pointer"
          style={
            playback.sleepTimer.active
              ? { color: 'var(--aureo-accent)' }
              : { color: 'var(--text-secondary)' }
          }
        >
          <Clock size={15} />
        </button>

        <div className="flex items-center gap-1.5 pl-1 w-24 sm:w-28 shrink-0">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={playback.muted ? 'Activar sonido' : 'Silenciar'}
            className="p-1 rounded text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer shrink-0"
          >
            {effectiveVol === 0 ? <VolumeX size={15} /> : <Volume2 size={15} />}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={effectiveVol}
            onChange={(e) => onVolumeChange(Number(e.target.value))}
            aria-label="Volumen"
            className="aureo-range flex-1 min-w-0"
          />
        </div>

        <button
          type="button"
          onClick={() => onToggleRightPanel('now')}
          title="Mostrar u ocultar panel derecho"
          aria-label="Mostrar u ocultar panel de vista actual"
          className="hidden md:flex p-1.5 rounded hover:bg-[var(--surface-hover)] cursor-pointer"
          style={
            rightPanelOpen && rightPanelTab === 'now'
              ? { color: 'var(--aureo-accent)' }
              : { color: 'var(--text-secondary)' }
          }
        >
          <Maximize2 size={14} />
        </button>
      </div>
    </footer>
  );
}
