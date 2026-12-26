import {
  ArrowDownAZ,
  ArrowUpAZ,
  CopyCheck,
  Disc3,
  Heart,
  Music2,
  UserRound,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { EmptyState } from '../components/common/EmptyState';
import { VirtualizedTrackList } from '../components/common/VirtualizedTrackList';
import { AudioTrack, DurationFilter, NavSection, SortKey } from '../types';

interface SongsScreenProps {
  tracks: AudioTrack[];
  searchQuery: string;
  currentTrackId: string | null;
  isPlaying: boolean;
  favoriteIds: Set<string>;
  onlyFavorites: boolean;
  onToggleOnlyFavorites: () => void;
  onNavigateTab: (section: NavSection) => void;
  onPlayTrack: (track: AudioTrack) => void;
  onToggleFavorite: (trackId: string) => void;
  onRequestScan: () => void;
  onCheckDuplicates: () => void;
}

export function SongsScreen({
  tracks,
  searchQuery,
  currentTrackId,
  isPlaying,
  favoriteIds,
  onlyFavorites,
  onToggleOnlyFavorites,
  onNavigateTab,
  onPlayTrack,
  onToggleFavorite,
  onRequestScan,
  onCheckDuplicates,
}: SongsScreenProps) {
  const [sortKey, setSortKey] = useState<SortKey>('title');
  const [sortAsc, setSortAsc] = useState(true);
  const [durationFilter, setDurationFilter] = useState<DurationFilter>('all');

  const visibleTracks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = tracks.filter((t) => {
      if (onlyFavorites && !favoriteIds.has(t.id)) return false;
      if (durationFilter === 'short' && t.durationMs >= 120_000) return false;
      if (durationFilter === 'medium' && (t.durationMs < 120_000 || t.durationMs > 300_000)) return false;
      if (durationFilter === 'long' && t.durationMs <= 300_000) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q) ||
        t.album.toLowerCase().includes(q)
      );
    });

    list.sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'title') cmp = a.title.localeCompare(b.title);
      else if (sortKey === 'artist') cmp = a.artist.localeCompare(b.artist);
      else if (sortKey === 'album') cmp = a.album.localeCompare(b.album);
      else if (sortKey === 'duration') cmp = a.durationMs - b.durationMs;
      else cmp = a.addedAt - b.addedAt;
      return sortAsc ? cmp : -cmp;
    });
    return list;
  }, [tracks, searchQuery, sortKey, sortAsc, durationFilter, onlyFavorites, favoriteIds]);

  return (
    <div className="p-5 h-full flex flex-col gap-4 max-w-[1280px] mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--text-primary)] tracking-tight">
            Música
          </h1>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5 tabular-nums">
            {visibleTracks.length} de {tracks.length} pista(s)
          </p>
        </div>

        {/* Sub-tabs matching Android MusicLibraryScreen: Canciones / Álbumes / Artistas */}
        <div className="flex items-center gap-1 p-1 rounded-full border border-[var(--surface-border)] bg-[var(--surface-frame)]">
          <button
            type="button"
            className="h-7 px-3 rounded-full text-xs font-semibold bg-[var(--surface-active)] text-[var(--text-primary)] flex items-center gap-1.5 cursor-pointer"
          >
            <Music2 size={13} />
            Canciones
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('albums')}
            className="h-7 px-3 rounded-full text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-1.5 cursor-pointer"
          >
            <Disc3 size={13} />
            Álbumes
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('artists')}
            className="h-7 px-3 rounded-full text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-1.5 cursor-pointer"
          >
            <UserRound size={13} />
            Artistas
          </button>
        </div>
      </div>

      {/* Filters toolbar matching real Android capabilities */}
      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onToggleOnlyFavorites}
          className={`h-8 px-3 rounded-full border text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
            onlyFavorites
              ? 'border-[var(--aureo-accent-border)] bg-[var(--aureo-accent-tint)] text-[var(--text-primary)]'
              : 'border-[var(--surface-border)] bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          <Heart size={13} className={onlyFavorites ? 'fill-current' : ''} />
          Favoritas
        </button>

        <select
          value={durationFilter}
          onChange={(e) => setDurationFilter(e.target.value as DurationFilter)}
          aria-label="Filtrar por duración"
          className="h-8 px-2.5 rounded-full border border-[var(--surface-border)] bg-[var(--surface-elevated)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--aureo-accent)]"
        >
          <option value="all">Todas las duraciones</option>
          <option value="short">Cortas (&lt; 2 min)</option>
          <option value="medium">Medias (2–5 min)</option>
          <option value="long">Largas (&gt; 5 min)</option>
        </select>

        <select
          value={sortKey}
          onChange={(e) => setSortKey(e.target.value as SortKey)}
          aria-label="Ordenar por"
          className="h-8 px-2.5 rounded-full border border-[var(--surface-border)] bg-[var(--surface-elevated)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--aureo-accent)]"
        >
          <option value="title">Orden: Título</option>
          <option value="artist">Orden: Artista</option>
          <option value="album">Orden: Álbum</option>
          <option value="duration">Orden: Duración</option>
          <option value="recent">Orden: Recientes</option>
        </select>

        <button
          type="button"
          onClick={() => setSortAsc((v) => !v)}
          aria-label="Invertir orden"
          className="w-8 h-8 rounded-full border border-[var(--surface-border)] bg-[var(--surface-elevated)] hover:bg-[var(--surface-hover)] flex items-center justify-center text-[var(--text-primary)] cursor-pointer"
        >
          {sortAsc ? <ArrowUpAZ size={14} /> : <ArrowDownAZ size={14} />}
        </button>

        <button
          type="button"
          onClick={onCheckDuplicates}
          className="ml-auto h-8 px-3 rounded-full border border-[var(--surface-border)] bg-[var(--surface-elevated)] hover:bg-[var(--surface-hover)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-1.5 cursor-pointer"
        >
          <CopyCheck size={13} />
          Buscar duplicados
        </button>
      </div>

      {tracks.length === 0 ? (
        <EmptyState
          icon={<Music2 size={22} />}
          title={onlyFavorites ? 'No tienes canciones favoritas' : 'No hay canciones indexadas'}
          description="Cuando conectes tus carpetas de música en la Fase 2, esta vista mostrará tu biblioteca completa con desplazamiento virtualizado, edición de metadatos, exclusiones y detección de duplicados."
          actionLabel="Añadir carpeta"
          onAction={onRequestScan}
        />
      ) : visibleTracks.length === 0 ? (
        <EmptyState
          icon={<Music2 size={22} />}
          title="Sin coincidencias"
          description="Ajusta los filtros o el texto de búsqueda para ver más canciones."
        />
      ) : (
        <VirtualizedTrackList
          tracks={visibleTracks}
          currentTrackId={currentTrackId}
          isPlaying={isPlaying}
          favoriteIds={favoriteIds}
          onPlayTrack={onPlayTrack}
          onToggleFavorite={onToggleFavorite}
        />
      )}
    </div>
  );
}
