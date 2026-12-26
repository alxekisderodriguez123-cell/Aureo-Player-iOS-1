import { ListMusic, Plus, Trash2 } from 'lucide-react';
import React, { useState } from 'react';
import { EmptyState } from '../components/common/EmptyState';
import { Playlist } from '../types';

interface PlaylistsScreenProps {
  playlists: Playlist[];
  onCreatePlaylist: (name: string) => void;
  onDeletePlaylist: (id: string) => void;
  onNotify: (message: string) => void;
}

export function PlaylistsScreen({
  playlists,
  onCreatePlaylist,
  onDeletePlaylist,
  onNotify,
}: PlaylistsScreenProps) {
  const [name, setName] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onCreatePlaylist(trimmed);
    setName('');
  };

  return (
    <div className="p-6 max-w-6xl mx-auto flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--text-primary)] tracking-tight">
            Playlists
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            Gestiona tus listas locales (compatible con JSON y M3U/M3U8 en SQLite).
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nueva playlist..."
            className="h-9 px-3 rounded-md border border-[var(--surface-border)] bg-[var(--surface-elevated)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--aureo-accent)]"
          />
          <button
            type="submit"
            disabled={!name.trim()}
            className="h-9 px-3.5 rounded-md text-sm font-medium text-white flex items-center gap-1.5 disabled:opacity-40 hover:opacity-90 transition-opacity cursor-pointer"
            style={{ backgroundColor: 'var(--aureo-accent)' }}
          >
            <Plus size={15} />
            Crear
          </button>
        </form>
      </div>

      {playlists.length === 0 ? (
        <EmptyState
          icon={<ListMusic size={22} />}
          title="Todavía no tienes playlists"
          description="Las playlists creadas ahora viven en memoria hasta que se conecte la persistencia SQLite nativa en Rust (Fase 2)."
          secondaryLabel="Probar importación JSON/M3U"
          onSecondaryAction={() =>
            onNotify('La importación nativa JSON/M3U8 se conectará en la Fase 2.')
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {playlists.map((pl) => (
            <div
              key={pl.id}
              className="p-4 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-elevated)] flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-10 h-10 rounded-md bg-[var(--surface-frame)] border border-[var(--surface-border)] flex items-center justify-center text-[var(--text-secondary)] shrink-0">
                  <ListMusic size={18} />
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
                    {pl.name}
                  </div>
                  <div className="text-xs text-[var(--text-secondary)] tabular-nums">
                    {pl.trackIds.length} pista(s)
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onDeletePlaylist(pl.id)}
                aria-label={`Eliminar ${pl.name}`}
                className="p-1.5 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] cursor-pointer shrink-0"
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
