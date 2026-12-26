import {
  ChevronRight,
  Clock,
  FolderOpen,
  Heart,
  ListPlus,
  MoreHorizontal,
  Pause,
  Play,
  PlaySquare,
  Plus,
  SlidersHorizontal,
} from 'lucide-react';
import React from 'react';
import { CoverArt } from '../components/common/CoverArt';
import { formatTime } from '../constants/presets';
import { AudioTrack, NavSection, PlaybackState } from '../types';

interface HomeScreenProps {
  tracks: AudioTrack[];
  historyIds: string[];
  favoriteIds: Set<string>;
  playback: PlaybackState;
  currentTrack: AudioTrack | null;
  onNavigate: (section: NavSection) => void;
  onSelectFavorites: () => void;
  onPlayTrack: (track: AudioTrack) => void;
  onTogglePlay: () => void;
  onToggleFavorite: (trackId: string) => void;
  onAddToQueue: (track: AudioTrack) => void;
  onOpenSleepTimer: () => void;
  onOpenQueue: () => void;
  onRequestScan: () => void;
}

export function HomeScreen({
  tracks,
  historyIds,
  favoriteIds,
  playback,
  currentTrack,
  onNavigate,
  onSelectFavorites,
  onPlayTrack,
  onTogglePlay,
  onToggleFavorite,
  onAddToQueue,
  onOpenSleepTimer,
  onOpenQueue,
  onRequestScan,
}: HomeScreenProps) {
  const recentTracks = historyIds
    .map((id) => tracks.find((t) => t.id === id))
    .filter((t): t is AudioTrack => Boolean(t));

  const featuredCards = (recentTracks.length > 0 ? recentTracks : tracks).slice(0, 4);
  const tableTracks = tracks.slice(0, 12);
  const heroIsFav = currentTrack ? favoriteIds.has(currentTrack.id) : false;

  return (
    <div className="p-4 sm:p-5 flex flex-col gap-4 max-w-[1280px] mx-auto">
      {/* 1. Hero "Reproducción actual" card matching reference image */}
      <section className="aureo-hero-surface rounded-xl border border-[var(--surface-border)] p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center gap-5">
        <CoverArt
          src={playback.currentItem?.coverUrl ?? null}
          alt={playback.currentItem?.title ?? 'Sin reproducción activa'}
          size="xl"
          kind={playback.currentItem?.kind ?? 'audio'}
          className="w-32 h-32 sm:w-36 sm:h-36 rounded-xl"
        />

        <div className="min-w-0 flex-1 flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-[var(--aureo-accent-soft)] tracking-wide">
            Reproducción actual
          </span>

          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)] tracking-tight truncate">
            {playback.currentItem?.title ?? 'Aureo Player'}
          </h1>

          <p className="text-xs sm:text-sm text-[var(--text-secondary)] truncate">
            {playback.currentItem ? (
              <>
                {playback.currentItem.subtitle}
                {currentTrack?.album ? ` · Álbum: ${currentTrack.album}` : ''}
                {playback.durationMs > 0 ? ` · ${formatTime(playback.durationMs)}` : ''}
              </>
            ) : (
              'Conecta tus carpetas locales de música y vídeo para reproducir sin conexión.'
            )}
          </p>

          <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
            {playback.currentItem ? (
              <button
                type="button"
                onClick={onTogglePlay}
                aria-label={playback.isPlaying ? 'Pausar' : 'Reproducir'}
                className="w-10 h-10 rounded-full flex items-center justify-center hover:opacity-90 transition-opacity cursor-pointer"
                style={{
                  backgroundColor: 'var(--aureo-accent)',
                  color: 'var(--aureo-on-accent)',
                }}
              >
                {playback.isPlaying ? (
                  <Pause size={18} fill="currentColor" />
                ) : (
                  <Play size={18} fill="currentColor" className="translate-x-[1px]" />
                )}
              </button>
            ) : (
              <button
                type="button"
                onClick={onRequestScan}
                className="h-9 px-4 rounded-full text-xs sm:text-sm font-semibold flex items-center gap-2 hover:opacity-90 transition-opacity cursor-pointer"
                style={{
                  backgroundColor: 'var(--aureo-accent)',
                  color: 'var(--aureo-on-accent)',
                }}
              >
                <FolderOpen size={15} />
                Añadir carpeta local
              </button>
            )}

            <button
              type="button"
              disabled={!currentTrack}
              onClick={() => currentTrack && onToggleFavorite(currentTrack.id)}
              title="Favorito"
              aria-label="Marcar como favorito"
              className="w-9 h-9 rounded-full border border-[var(--surface-border)] bg-[var(--surface-outer)]/50 hover:bg-[var(--surface-hover)] flex items-center justify-center text-[var(--text-secondary)] disabled:opacity-40 cursor-pointer"
            >
              <Heart
                size={16}
                className={heroIsFav ? 'fill-current' : ''}
                style={heroIsFav ? { color: 'var(--aureo-accent)' } : undefined}
              />
            </button>

            <button
              type="button"
              disabled={!currentTrack}
              onClick={() => currentTrack && onAddToQueue(currentTrack)}
              title="Añadir a la cola"
              aria-label="Añadir a la cola"
              className="w-9 h-9 rounded-full border border-[var(--surface-border)] bg-[var(--surface-outer)]/50 hover:bg-[var(--surface-hover)] flex items-center justify-center text-[var(--text-secondary)] disabled:opacity-40 cursor-pointer"
            >
              <Plus size={16} />
            </button>

            <button
              type="button"
              onClick={onOpenSleepTimer}
              title="Temporizador de apagado"
              aria-label="Temporizador de apagado"
              className="w-9 h-9 rounded-full border border-[var(--surface-border)] bg-[var(--surface-outer)]/50 hover:bg-[var(--surface-hover)] flex items-center justify-center text-[var(--text-secondary)] cursor-pointer"
            >
              <Clock size={15} />
            </button>

            <button
              type="button"
              onClick={onOpenQueue}
              title="Ver cola"
              aria-label="Ver cola de reproducción"
              className="w-9 h-9 rounded-full border border-[var(--surface-border)] bg-[var(--surface-outer)]/50 hover:bg-[var(--surface-hover)] flex items-center justify-center text-[var(--text-secondary)] cursor-pointer"
            >
              <ListPlus size={16} />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('settings')}
              title="Más opciones"
              aria-label="Más opciones"
              className="w-9 h-9 rounded-full border border-[var(--surface-border)] bg-[var(--surface-outer)]/50 hover:bg-[var(--surface-hover)] flex items-center justify-center text-[var(--text-secondary)] cursor-pointer"
            >
              <MoreHorizontal size={16} />
            </button>
          </div>
        </div>
      </section>

      {/* 2. Three Quick Access cards row (mapped strictly to real Android features) */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <button
          type="button"
          onClick={() => onNavigate('youtube')}
          className="h-[62px] px-3.5 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-elevated)] hover:bg-[var(--surface-hover)] flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-lg bg-red-600/15 border border-red-500/30 flex items-center justify-center text-red-400 shrink-0">
              <PlaySquare size={18} />
            </span>
            <span className="min-w-0">
              <span className="block text-[13.5px] font-semibold text-[var(--text-primary)] truncate">
                YouTube
              </span>
              <span className="block text-[11.5px] text-[var(--text-secondary)] truncate">
                Buscar y ver online
              </span>
            </span>
          </span>
          <ChevronRight size={16} className="text-[var(--text-muted)] shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('equalizer')}
          className="h-[62px] px-3.5 rounded-xl border border-[var(--aureo-accent-border)] bg-[var(--surface-elevated)] hover:bg-[var(--surface-hover)] flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-3 min-w-0">
            <span
              className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
              style={{
                backgroundColor: 'var(--aureo-accent-tint)',
                color: 'var(--aureo-accent)',
              }}
            >
              <SlidersHorizontal size={17} />
            </span>
            <span className="min-w-0">
              <span className="block text-[13.5px] font-semibold text-[var(--text-primary)] truncate">
                Ecualizador
              </span>
              <span className="block text-[11.5px] text-[var(--text-secondary)] truncate">
                10 bandas, Bass Boost y 3D
              </span>
            </span>
          </span>
          <ChevronRight size={16} className="text-[var(--text-muted)] shrink-0" />
        </button>

        <button
          type="button"
          onClick={onSelectFavorites}
          className="h-[62px] px-3.5 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-elevated)] hover:bg-[var(--surface-hover)] flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-lg bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400 shrink-0">
              <Heart size={17} className="fill-current" />
            </span>
            <span className="min-w-0">
              <span className="block text-[13.5px] font-semibold text-[var(--text-primary)] truncate">
                Favoritos
              </span>
              <span className="block text-[11.5px] text-[var(--text-secondary)] tabular-nums truncate">
                {favoriteIds.size} {favoriteIds.size === 1 ? 'canción guardada' : 'canciones guardadas'}
              </span>
            </span>
          </span>
          <ChevronRight size={16} className="text-[var(--text-muted)] shrink-0" />
        </button>
      </section>

      {/* 3. Recientes / Destacados horizontal strip */}
      <section className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-[15px] font-bold text-[var(--text-primary)]">
            Recientes / Destacados
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('songs')}
            className="text-xs font-medium flex items-center gap-0.5 hover:underline cursor-pointer"
            style={{ color: 'var(--aureo-accent)' }}
          >
            Ver todo
            <ChevronRight size={14} />
          </button>
        </div>

        {featuredCards.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--surface-border)] bg-[var(--surface-elevated)] px-5 py-6 text-center">
            <p className="text-sm font-medium text-[var(--text-primary)]">
              Sin pistas recientes todavía
            </p>
            <p className="text-xs text-[var(--text-secondary)] mt-1 max-w-md mx-auto leading-relaxed">
              Aureo Player no carga canciones ficticias. Conecta tus carpetas locales en la Fase 2 (escáner Rust + SQLite) para poblar tus recientes y destacados.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {featuredCards.map((track) => (
              <button
                key={track.id}
                type="button"
                onClick={() => onPlayTrack(track)}
                className="p-2 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-elevated)] hover:bg-[var(--surface-hover)] flex items-center gap-2.5 text-left transition-colors cursor-pointer"
              >
                <CoverArt src={track.coverUrl} alt={track.title} size="md" />
                <div className="min-w-0 flex-1">
                  <div className="text-[12.5px] font-semibold text-[var(--text-primary)] truncate">
                    {track.title}
                  </div>
                  <div className="text-[11px] text-[var(--text-secondary)] truncate mt-0.5">
                    {track.artist || 'Artista desconocido'}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* 4. Track table directly beneath (matching reference hierarchy) */}
      <section className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-frame)] overflow-hidden">
        <div className="grid grid-cols-[40px_minmax(0,2fr)_minmax(0,1.2fr)_72px] items-center gap-3 px-4 h-9 border-b border-[var(--surface-border)] text-[11.5px] font-medium text-[var(--text-muted)]">
          <span className="text-center">#</span>
          <span>Título</span>
          <span className="hidden sm:block">Álbum</span>
          <span className="text-right">Duración</span>
        </div>

        {tableTracks.length === 0 ? (
          <div className="px-5 py-8 text-center">
            <p className="text-xs text-[var(--text-secondary)]">
              La tabla de pistas se llenará automáticamente cuando se indexe tu biblioteca local (Fase 2).
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[var(--surface-border)]/50">
            {tableTracks.map((track, idx) => {
              const active = track.id === playback.currentItem?.id;
              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => onPlayTrack(track)}
                  className={`w-full grid grid-cols-[40px_minmax(0,2fr)_minmax(0,1.2fr)_72px] items-center gap-3 px-4 h-13 text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--aureo-accent-tint)] border border-[var(--aureo-accent-border)]'
                      : 'hover:bg-[var(--surface-hover)] border border-transparent'
                  }`}
                >
                  <span className="text-center text-xs tabular-nums text-[var(--text-muted)]">
                    {idx + 1}
                  </span>
                  <div className="flex items-center gap-3 min-w-0">
                    <CoverArt src={track.coverUrl} alt={track.title} size="xs" />
                    <div className="min-w-0">
                      <div
                        className="text-[13px] font-medium truncate"
                        style={active ? { color: 'var(--aureo-accent-soft)' } : undefined}
                      >
                        {track.title}
                      </div>
                      <div className="text-[11px] text-[var(--text-secondary)] truncate">
                        {track.artist || 'Artista desconocido'}
                      </div>
                    </div>
                  </div>
                  <span className="hidden sm:block text-xs text-[var(--text-secondary)] truncate">
                    {track.album || '—'}
                  </span>
                  <span className="text-right text-xs tabular-nums text-[var(--text-secondary)]">
                    {formatTime(track.durationMs)}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
