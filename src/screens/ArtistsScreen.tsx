import { UserRound } from 'lucide-react';
import React from 'react';
import { CoverArt } from '../components/common/CoverArt';
import { EmptyState } from '../components/common/EmptyState';
import { ArtistSummary, AudioTrack } from '../types';

interface ArtistsScreenProps {
  artists: ArtistSummary[];
  onPlayTrack: (track: AudioTrack) => void;
  onRequestScan: () => void;
}

export function ArtistsScreen({
  artists,
  onPlayTrack,
  onRequestScan,
}: ArtistsScreenProps) {
  return (
    <div className="p-6 max-w-6xl mx-auto flex flex-col gap-5">
      <div>
        <h1 className="font-display text-2xl font-bold text-[var(--text-primary)] tracking-tight">
          Artistas
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-0.5 tabular-nums">
          {artists.length} artista(s)
        </p>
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
              className="p-3 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-elevated)] hover:bg-[var(--surface-hover)] flex items-center gap-3 text-left transition-colors cursor-pointer"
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
