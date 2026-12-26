import {
  Disc3,
  Film,
  FolderOpen,
  Heart,
  History,
  ListMusic,
  Music2,
  SlidersHorizontal,
} from 'lucide-react';
import React from 'react';
import { CoverArt } from '../components/common/CoverArt';
import { EmptyState } from '../components/common/EmptyState';
import { AudioTrack, NavSection, Playlist, VideoMediaItem } from '../types';

interface HomeScreenProps {
  tracks: AudioTrack[];
  videos: VideoMediaItem[];
  playlists: Playlist[];
  favoriteIds: string[];
  historyIds: string[];
  watchedFolders: string[];
  onNavigate: (section: NavSection) => void;
  onPlayTrack: (track: AudioTrack) => void;
  onRequestScan: () => void;
}

export function HomeScreen({
  tracks,
  videos,
  playlists,
  favoriteIds,
  historyIds,
  watchedFolders,
  onNavigate,
  onPlayTrack,
  onRequestScan,
}: HomeScreenProps) {
  const recentTracks = historyIds
    .map((id) => tracks.find((t) => t.id === id))
    .filter((t): t is AudioTrack => Boolean(t))
    .slice(0, 6);

  const summaryCards: Array<{
    label: string;
    value: number;
    section: NavSection;
    icon: React.ComponentType<{ size?: number }>;
  }> = [
    { label: 'Canciones', value: tracks.length, section: 'songs', icon: Music2 },
    { label: 'Vídeos', value: videos.length, section: 'videos', icon: Film },
    { label: 'Playlists', value: playlists.length, section: 'playlists', icon: ListMusic },
    { label: 'Favoritos', value: favoriteIds.length, section: 'songs', icon: Heart },
  ];

  return (
    <div className="p-6 max-w-6xl mx-auto flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--text-primary)] tracking-tight">
            Inicio
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            {watchedFolders.length > 0
              ? `${watchedFolders.length} carpeta(s) vinculada(s) en tu equipo.`
              : 'Conecta tus carpetas locales de música y vídeo para empezar.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('equalizer')}
            className="h-9 px-3.5 rounded-md border border-[var(--surface-border)] bg-[var(--surface-elevated)] hover:bg-[var(--surface-hover)] text-sm font-medium text-[var(--text-primary)] flex items-center gap-2 transition-colors cursor-pointer"
          >
            <SlidersHorizontal size={15} />
            Ecualizador
          </button>
          <button
            type="button"
            onClick={onRequestScan}
            className="h-9 px-4 rounded-md text-sm font-medium text-white flex items-center gap-2 hover:opacity-90 transition-opacity cursor-pointer"
            style={{ backgroundColor: 'var(--aureo-accent)' }}
          >
            <FolderOpen size={15} />
            Añadir carpeta
          </button>
        </div>
      </div>

      <section className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => onNavigate(card.section)}
              className="p-4 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-elevated)] hover:bg-[var(--surface-hover)] text-left transition-colors cursor-pointer flex items-center justify-between gap-3"
            >
              <div>
                <div className="text-xs font-medium text-[var(--text-secondary)]">
                  {card.label}
                </div>
                <div className="font-display text-2xl font-bold tabular-nums text-[var(--text-primary)] mt-1">
                  {card.value}
                </div>
              </div>
              <span className="w-9 h-9 rounded-md bg-[var(--surface-frame)] border border-[var(--surface-border)] flex items-center justify-center text-[var(--text-secondary)] shrink-0">
                <Icon size={17} />
              </span>
            </button>
          );
        })}
      </section>

      {tracks.length === 0 && videos.length === 0 ? (
        <EmptyState
          icon={<Disc3 size={22} />}
          title="Tu biblioteca local está vacía"
          description="Aureo Player no incluye pistas de demostración. En la siguiente fase se conectará el escáner nativo en Rust y la base de datos SQLite para indexar tus archivos FLAC, MP3, OGG, Opus, M4A y vídeos."
          actionLabel="Explorar ajustes"
          onAction={() => onNavigate('settings')}
          secondaryLabel="Abrir ecualizador"
          onSecondaryAction={() => onNavigate('equalizer')}
        />
      ) : (
        <section className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <History size={16} className="text-[var(--text-secondary)]" />
            <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
              Reproducido recientemente
            </h2>
          </div>

          {recentTracks.length === 0 ? (
            <p className="text-sm text-[var(--text-secondary)]">
              Aún no has reproducido ninguna pista.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {recentTracks.map((track) => (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => onPlayTrack(track)}
                  className="flex items-center gap-3 p-2.5 rounded-md border border-[var(--surface-border)] bg-[var(--surface-elevated)] hover:bg-[var(--surface-hover)] text-left transition-colors cursor-pointer"
                >
                  <CoverArt src={track.coverUrl} alt={track.title} size="md" />
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[var(--text-primary)] truncate">
                      {track.title}
                    </div>
                    <div className="text-xs text-[var(--text-secondary)] truncate">
                      {track.artist || 'Artista desconocido'}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
