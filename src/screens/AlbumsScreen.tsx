import { Disc3, Music2, UserRound } from 'lucide-react';
import React from 'react';
import { CoverArt } from '../components/common/CoverArt';
import { EmptyState } from '../components/common/EmptyState';
import { formatTime } from '../constants/presets';
import { AlbumSummary, AudioTrack, NavSection } from '../types';

interface AlbumsScreenProps {
  albums: AlbumSummary[];
  onNavigateTab: (section: NavSection) => void;
  onPlayTrack: (track: AudioTrack) => void;
  onRequestScan: () => void;
}

export function AlbumsScreen({
  albums,
  onNavigateTab,
  onPlayTrack,
  onRequestScan,
}: AlbumsScreenProps) {
  return (
    <div className="p-5 max-w-[1280px] mx-auto flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--text-primary)] tracking-tight">
            Álbumes
          </h1>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5 tabular-nums">
            {albums.length} álbum(es)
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
            className="h-7 px-3 rounded-full text-xs font-semibold bg-[var(--surface-active)] text-[var(--text-primary)] flex items-center gap-1.5 cursor-pointer"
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

      {albums.length === 0 ? (
        <EmptyState
          icon={<Disc3 size={22} />}
          title="Sin álbumes todavía"
          description="Los álbumes y sus portadas embebidas aparecerán aquí automáticamente al indexar tu biblioteca local."
          actionLabel="Añadir carpeta"
          onAction={onRequestScan}
        />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-4">
          {albums.map((album) => (
            <button
              key={album.id}
              type="button"
              onClick={() => album.tracks[0] && onPlayTrack(album.tracks[0])}
              className="p-3 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-elevated)] hover:bg-[var(--surface-hover)] text-left transition-colors cursor-pointer flex flex-col gap-2.5"
            >
              <CoverArt src={album.coverUrl} alt={album.name} size="lg" />
              <div className="min-w-0">
                <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
                  {album.name}
                </div>
                <div className="text-xs text-[var(--text-secondary)] truncate mt-0.5">
                  {album.artist}
                </div>
                <div className="text-[11px] text-[var(--text-muted)] tabular-nums mt-1">
                  {album.trackCount} pista(s) · {formatTime(album.totalDurationMs)}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
