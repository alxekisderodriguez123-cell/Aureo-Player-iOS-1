import { Heart, Pause, Play } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { formatTime } from '../../constants/presets';
import { AudioTrack } from '../../types';
import { CoverArt } from './CoverArt';

interface VirtualizedTrackListProps {
  tracks: AudioTrack[];
  currentTrackId: string | null;
  isPlaying: boolean;
  favoriteIds: Set<string>;
  onPlayTrack: (track: AudioTrack) => void;
  onToggleFavorite: (trackId: string) => void;
  rowHeight?: number;
  overscan?: number;
}

export function VirtualizedTrackList({
  tracks,
  currentTrackId,
  isPlaying,
  favoriteIds,
  onPlayTrack,
  onToggleFavorite,
  rowHeight = 56,
  overscan = 6,
}: VirtualizedTrackListProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(480);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    setViewportHeight(el.clientHeight || 480);
    const observer = new ResizeObserver((entries) => {
      const nextH = entries[0]?.contentRect.height;
      if (nextH && nextH > 0) setViewportHeight(nextH);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const totalHeight = tracks.length * rowHeight;
  const startIndex = Math.max(0, Math.floor(scrollTop / rowHeight) - overscan);
  const endIndex = Math.min(
    tracks.length,
    Math.ceil((scrollTop + viewportHeight) / rowHeight) + overscan
  );
  const visibleSlice = tracks.slice(startIndex, endIndex);

  return (
    <div className="rounded-lg border border-[var(--surface-border)] bg-[var(--surface-elevated)] overflow-hidden flex flex-col min-h-0 flex-1">
      <div className="grid grid-cols-[40px_minmax(0,2fr)_minmax(0,1.2fr)_44px_72px] items-center gap-3 px-4 h-10 border-b border-[var(--surface-border)] text-xs font-medium text-[var(--text-muted)] shrink-0">
        <span className="text-center">#</span>
        <span>Título</span>
        <span className="hidden sm:block">Álbum</span>
        <span />
        <span className="text-right">Duración</span>
      </div>

      <div
        ref={scrollRef}
        onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
        className="aureo-scroll overflow-y-auto flex-1 min-h-0 relative"
      >
        <div style={{ height: totalHeight, position: 'relative' }}>
          {visibleSlice.map((track, offset) => {
            const index = startIndex + offset;
            const active = track.id === currentTrackId;
            const isFav = favoriteIds.has(track.id);

            return (
              <div
                key={track.id}
                role="row"
                style={{
                  position: 'absolute',
                  top: index * rowHeight,
                  left: 0,
                  right: 0,
                  height: rowHeight,
                }}
                onDoubleClick={() => onPlayTrack(track)}
                className={`group grid grid-cols-[40px_minmax(0,2fr)_minmax(0,1.2fr)_44px_72px] items-center gap-3 px-4 border-b border-[var(--surface-border)]/50 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--surface-active)]'
                    : 'hover:bg-[var(--surface-hover)]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onPlayTrack(track)}
                  aria-label={active && isPlaying ? `Pausar ${track.title}` : `Reproducir ${track.title}`}
                  className="w-8 h-8 mx-auto rounded flex items-center justify-center text-xs tabular-nums text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  {active && isPlaying ? (
                    <Pause size={14} style={{ color: 'var(--aureo-accent)' }} />
                  ) : (
                    <>
                      <span className="group-hover:hidden">
                        {index + 1}
                      </span>
                      <Play size={14} className="hidden group-hover:block text-[var(--text-primary)]" />
                    </>
                  )}
                </button>

                <div className="flex items-center gap-3 min-w-0">
                  <CoverArt src={track.coverUrl} alt={track.title} size="xs" />
                  <div className="min-w-0">
                    <div
                      className={`text-sm font-medium truncate ${
                        active ? '' : 'text-[var(--text-primary)]'
                      }`}
                      style={active ? { color: 'var(--aureo-accent)' } : undefined}
                    >
                      {track.title}
                    </div>
                    <div className="text-xs text-[var(--text-secondary)] truncate">
                      {track.artist || 'Artista desconocido'}
                    </div>
                  </div>
                </div>

                <span className="hidden sm:block text-xs text-[var(--text-secondary)] truncate">
                  {track.album || '—'}
                </span>

                <button
                  type="button"
                  onClick={() => onToggleFavorite(track.id)}
                  aria-label={isFav ? 'Quitar de favoritos' : 'Añadir a favoritos'}
                  className="w-8 h-8 mx-auto rounded flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <Heart
                    size={15}
                    className={isFav ? 'fill-current' : ''}
                    style={isFav ? { color: 'var(--aureo-accent)' } : undefined}
                  />
                </button>

                <span className="text-right text-xs tabular-nums text-[var(--text-secondary)]">
                  {formatTime(track.durationMs)}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
