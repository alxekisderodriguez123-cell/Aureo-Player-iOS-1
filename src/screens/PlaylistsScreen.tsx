import { Check, ListMusic, Pencil, Plus, Trash2, X } from 'lucide-react';
import React, { useState } from 'react';
import { EmptyState } from '../components/common/EmptyState';
import { Playlist } from '../types';

interface PlaylistsScreenProps {
  playlists: Playlist[];
  tauriAvailable: boolean;
  onCreatePlaylist: (name: string) => void;
  onRenamePlaylist: (id: string, name: string) => void;
  onDeletePlaylist: (id: string) => void;
  onNotify: (message: string) => void;
}

export function PlaylistsScreen({
  playlists,
  tauriAvailable,
  onCreatePlaylist,
  onRenamePlaylist,
  onDeletePlaylist,
  onNotify,
}: PlaylistsScreenProps) {
  const [name, setName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onCreatePlaylist(trimmed);
    setName('');
  };

  const startEdit = (pl: Playlist) => {
    setEditingId(pl.id);
    setEditingName(pl.name);
  };

  const commitEdit = (id: string) => {
    const trimmed = editingName.trim();
    if (!trimmed) return;
    onRenamePlaylist(id, trimmed);
    setEditingId(null);
    setEditingName('');
  };

  return (
    <div className="p-6 max-w-6xl mx-auto flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--text-primary)] tracking-tight">
            Playlists
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            {tauriAvailable
              ? 'Tus listas locales se guardan permanentemente en SQLite.'
              : 'La persistencia SQLite de playlists requiere ejecutar la app de escritorio Tauri 2.'}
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
            className="h-9 px-3.5 rounded-md text-sm font-medium flex items-center gap-1.5 disabled:opacity-40 hover:opacity-90 transition-opacity cursor-pointer"
            style={{
              backgroundColor: 'var(--aureo-accent)',
              color: 'var(--aureo-on-accent)',
            }}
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
          description={
            tauriAvailable
              ? 'Crea tu primera playlist arriba o guarda la cola de reproducción como lista persistente.'
              : 'Ejecuta Aureo Player en Tauri 2 (Linux) para crear y conservar playlists en SQLite.'
          }
          secondaryLabel="Importación JSON/M3U"
          onSecondaryAction={() =>
            onNotify('La importación y exportación JSON/M3U8 se implementará en la Fase 5.')
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {playlists.map((pl) => {
            const isEditing = editingId === pl.id;
            return (
              <div
                key={pl.id}
                className="p-4 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-elevated)] flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <span className="w-10 h-10 rounded-md bg-[var(--surface-frame)] border border-[var(--surface-border)] flex items-center justify-center text-[var(--text-secondary)] shrink-0">
                    <ListMusic size={18} />
                  </span>
                  <div className="min-w-0 flex-1">
                    {isEditing ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') commitEdit(pl.id);
                            if (e.key === 'Escape') setEditingId(null);
                          }}
                          autoFocus
                          className="h-7 px-2 w-full min-w-0 rounded border border-[var(--aureo-accent)] bg-[var(--surface-frame)] text-sm text-[var(--text-primary)] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => commitEdit(pl.id)}
                          aria-label="Guardar nombre"
                          className="p-1 rounded text-[var(--text-primary)] hover:bg-[var(--surface-hover)] cursor-pointer shrink-0"
                        >
                          <Check size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          aria-label="Cancelar"
                          className="p-1 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] cursor-pointer shrink-0"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ) : (
                      <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
                        {pl.name}
                      </div>
                    )}
                    <div className="text-xs text-[var(--text-secondary)] tabular-nums mt-0.5">
                      {pl.trackIds.length} pista(s)
                    </div>
                  </div>
                </div>
                {!isEditing && (
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEdit(pl)}
                      aria-label={`Renombrar ${pl.name}`}
                      className="p-1.5 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] cursor-pointer"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeletePlaylist(pl.id)}
                      aria-label={`Eliminar ${pl.name}`}
                      className="p-1.5 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] cursor-pointer"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
