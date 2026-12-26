import {
  Disc3,
  Film,
  FolderOpen,
  Library,
  ListMusic,
  Music2,
  UserRound,
} from 'lucide-react';
import React from 'react';
import { EmptyState } from '../components/common/EmptyState';
import { NavSection } from '../types';

interface LibraryScreenProps {
  trackCount: number;
  albumCount: number;
  artistCount: number;
  videoCount: number;
  playlistCount: number;
  watchedFolders: string[];
  excludedPaths: string[];
  onNavigate: (section: NavSection) => void;
  onRequestScan: () => void;
}

export function LibraryScreen({
  trackCount,
  albumCount,
  artistCount,
  videoCount,
  playlistCount,
  watchedFolders,
  excludedPaths,
  onNavigate,
  onRequestScan,
}: LibraryScreenProps) {
  const categories: Array<{
    section: NavSection;
    label: string;
    detail: string;
    count: number;
    icon: React.ComponentType<{ size?: number }>;
  }> = [
    { section: 'songs', label: 'Canciones', detail: 'Lista completa virtualizada', count: trackCount, icon: Music2 },
    { section: 'albums', label: 'Álbumes', detail: 'Agrupados por álbum y artista', count: albumCount, icon: Disc3 },
    { section: 'artists', label: 'Artistas', detail: 'Índice alfabético local', count: artistCount, icon: UserRound },
    { section: 'videos', label: 'Vídeos', detail: 'Archivos locales y modo solo audio', count: videoCount, icon: Film },
    { section: 'playlists', label: 'Playlists', detail: 'Listas locales y formato JSON/M3U', count: playlistCount, icon: ListMusic },
  ];

  return (
    <div className="p-6 max-w-6xl mx-auto flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--text-primary)] tracking-tight">
            Biblioteca
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Resumen de tu colección local y carpetas vigiladas.
          </p>
        </div>

        <button
          type="button"
          onClick={onRequestScan}
          className="h-9 px-4 rounded-md text-sm font-medium text-white flex items-center gap-2 hover:opacity-90 transition-opacity cursor-pointer"
          style={{ backgroundColor: 'var(--aureo-accent)' }}
        >
          <FolderOpen size={15} />
          Gestionar carpetas
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {categories.map((cat) => {
          const Icon = cat.icon;
          return (
            <button
              key={cat.section}
              type="button"
              onClick={() => onNavigate(cat.section)}
              className="p-4 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-elevated)] hover:bg-[var(--surface-hover)] text-left transition-colors cursor-pointer flex items-start justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="text-sm font-semibold text-[var(--text-primary)]">
                  {cat.label}
                </div>
                <div className="text-xs text-[var(--text-secondary)] mt-1">
                  {cat.detail}
                </div>
                <div className="text-xs font-medium tabular-nums text-[var(--text-muted)] mt-3">
                  {cat.count} elemento(s)
                </div>
              </div>
              <span className="w-9 h-9 rounded-md bg-[var(--surface-frame)] border border-[var(--surface-border)] flex items-center justify-center text-[var(--text-secondary)] shrink-0">
                <Icon size={17} />
              </span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-lg border border-[var(--surface-border)] bg-[var(--surface-elevated)] p-4">
          <h2 className="font-display text-sm font-semibold text-[var(--text-primary)] mb-2">
            Carpetas indexadas
          </h2>
          {watchedFolders.length === 0 ? (
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Ninguna carpeta configurada todavía. En Fase 2 se usarán por defecto tus rutas XDG (~/Música y ~/Vídeos) y podrás añadir o quitar carpetas con el selector nativo.
            </p>
          ) : (
            <ul className="flex flex-col gap-1.5 text-xs font-mono text-[var(--text-secondary)]">
              {watchedFolders.map((folder) => (
                <li key={folder} className="truncate px-2.5 py-1.5 rounded bg-[var(--surface-frame)] border border-[var(--surface-border)]">
                  {folder}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-lg border border-[var(--surface-border)] bg-[var(--surface-elevated)] p-4">
          <h2 className="font-display text-sm font-semibold text-[var(--text-primary)] mb-2">
            Rutas excluidas
          </h2>
          {excludedPaths.length === 0 ? (
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              No hay rutas excluidas. Las exclusiones se persistirán en SQLite para evitar indexar efectos, notas de voz o carpetas temporales.
            </p>
          ) : (
            <ul className="flex flex-col gap-1.5 text-xs font-mono text-[var(--text-secondary)]">
              {excludedPaths.map((path) => (
                <li key={path} className="truncate px-2.5 py-1.5 rounded bg-[var(--surface-frame)] border border-[var(--surface-border)]">
                  {path}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {trackCount === 0 && videoCount === 0 && (
        <EmptyState
          icon={<Library size={22} />}
          title="Listo para indexar archivos locales"
          description="El escáner incremental (`walkdir` + `notify` + `lofty`) se implementará en la Fase 2 sobre el backend Rust."
        />
      )}
    </div>
  );
}
