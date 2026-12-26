import { PlaySquare, Search } from 'lucide-react';
import React, { useState } from 'react';
import { EmptyState } from '../components/common/EmptyState';

interface YouTubeScreenProps {
  initialQuery: string;
  fallbackMode: 'confirm' | 'auto';
  onNotify: (message: string) => void;
}

export function YouTubeScreen({
  initialQuery,
  fallbackMode,
  onNotify,
}: YouTubeScreenProps) {
  const [query, setQuery] = useState(initialQuery);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = query.trim();
    if (!clean) return;
    onNotify(
      'La integración opcional de YouTube Data API v3 en Linux aún no está conectada.'
    );
  };

  return (
    <div className="p-5 max-w-[1280px] mx-auto flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--text-primary)] tracking-tight flex items-center gap-2.5">
            <PlaySquare size={22} className="text-red-400" />
            YouTube
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Módulo presente en Aureo Player Mobile (búsqueda con API v3 y reproducción integrada).
          </p>
        </div>

        <span className="text-xs px-3 py-1.5 rounded-full border border-[var(--surface-border)] bg-[var(--surface-elevated)] text-[var(--text-secondary)]">
          Fallback sin resultados locales:{' '}
          <strong className="text-[var(--text-primary)]">
            {fallbackMode === 'auto' ? 'Automático' : 'Confirmar'}
          </strong>
        </span>
      </div>

      <form
        onSubmit={handleSearch}
        className="flex items-center gap-2 max-w-xl"
      >
        <label className="relative flex-1 min-w-0">
          <Search
            size={15}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar vídeos o música en YouTube..."
            className="w-full h-10 pl-10 pr-4 rounded-full border border-[var(--surface-border)] bg-[var(--surface-frame)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--aureo-accent)]"
          />
        </label>
        <button
          type="submit"
          className="h-10 px-5 rounded-full text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer"
          style={{
            backgroundColor: 'var(--aureo-accent)',
            color: 'var(--aureo-on-accent)',
          }}
        >
          Buscar
        </button>
      </form>

      <EmptyState
        icon={<PlaySquare size={22} />}
        title="Módulo opcional pendiente en Linux"
        description="Aureo Player Linux no incluye resultados simulados ni extracción no oficial. La búsqueda real requiere configurar tu propia clave de YouTube Data API v3 en fases posteriores, sin afectar la reproducción local offline."
      />
    </div>
  );
}
