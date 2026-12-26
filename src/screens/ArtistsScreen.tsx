import { Disc3, Music2, UserRound } from 'lucide-react';
import React from 'react';
import { CoverArt } from '../components/common/CoverArt';
import { EmptyState } from '../components/common/EmptyState';
import { ArtistSummary, AudioTrack, NavSection } from '../types';

interface ArtistsScreenProps {
  artists: ArtistSummary[];
  onNavigateTab: (section: NavSection) => void;
  onPlayTrack: (track: AudioTrack) => void;
  onRequestScan: () => void;
}

export function ArtistsScreen({
  artists,
  onNavigateTab,
  onPlayTrack,
  onRequestScan,
}: ArtistsScreenProps) {
  return (
    <div className="p-5 max-w-[1280px] mx-auto flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--text-primary)] tracking-tight">
            Artistas
          </h1>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5 tabular-nums">
            {artists.length} artista(s)
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-full border border-[var(--surface-border)] bg-[var(--surface-frame)]">
          <button
            type="button"
            onClick={() => onNavigateTab('songs')}
            className="h-7 px-3 rounded-full text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-1.5 cursor-pointer"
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
            className="h-7 px-3 rounded-full text-xs font-semibold bg-[var(--surface-active)] text-[var(--text-primary)] flex items-center gap-1.5 cursor-pointer"
          >
            <UserRound size={13} />
            Artistas
          </button>
        </div>
      </div>

      {artists.length === 0 ? (
        <EmptyState
          icon={<UserRound size={22} />}
          title="Sin artistas indexados"
          description="Cuando tu carpeta de música sea analizada, aquí se agruparán tus artistas por metadatos reales."
          actionLabel="Añadir carpeta"
          onAction={onRequestScan}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {artists.map((artist) => (
            <button
              key={artist.name}
              type="button"
              onClick={() => artist.tracks[0] && onPlayTrack(artist.tracks[0])}
              className="p-3 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-elevated)] hover:bg-[var(--surface-hover)] flex items-center gap-3 text-left transition-colors cursor-pointer"
            >
              <CoverArt
                src={artist.coverUrl}
                alt={artist.name}
                size="md"
                className="rounded-full"
              />
              <div className="min-w-0">
                <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
                  {artist.name}
                </div>
                <div className="text-xs text-[var(--text-secondary)] tabular-nums mt-0.5">
                  {artist.albumCount} álbum(es) · {artist.trackCount} pista(s)
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
