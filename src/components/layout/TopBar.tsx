import {
  ChevronLeft,
  ChevronRight,
  ListOrdered,
  Menu,
  MessageSquareText,
  Search,
  X,
} from 'lucide-react';
import React from 'react';
import { RightPanelTab } from '../../types';

interface TopBarProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  canGoBack: boolean;
  canGoForward: boolean;
  onGoBack: () => void;
  onGoForward: () => void;
  rightPanelOpen: boolean;
  rightPanelTab: RightPanelTab;
  onToggleRightPanel: (tab: RightPanelTab) => void;
  onOpenMobileSidebar: () => void;
}

export function TopBar({
  searchQuery,
  onSearchChange,
  canGoBack,
  canGoForward,
  onGoBack,
  onGoForward,
  rightPanelOpen,
  rightPanelTab,
  onToggleRightPanel,
  onOpenMobileSidebar,
}: TopBarProps) {
  return (
    <header className="h-14 px-4 flex items-center justify-between gap-3 bg-[var(--surface-main)] border-b border-[var(--surface-border)] shrink-0">
      <div className="flex items-center gap-2 min-w-0 flex-1 max-w-xl">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          aria-label="Abrir navegación"
          className="lg:hidden p-2 rounded-md text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] cursor-pointer shrink-0"
        >
          <Menu size={18} />
        </button>

        <div className="hidden sm:flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onGoBack}
            disabled={!canGoBack}
            aria-label="Atrás"
            className="w-8 h-8 rounded-md flex items-center justify-center border border-[var(--surface-border)] bg-[var(--surface-elevated)] text-[var(--text-primary)] disabled:opacity-35 disabled:cursor-default hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            onClick={onGoForward}
            disabled={!canGoForward}
            aria-label="Adelante"
            className="w-8 h-8 rounded-md flex items-center justify-center border border-[var(--surface-border)] bg-[var(--surface-elevated)] text-[var(--text-primary)] disabled:opacity-35 disabled:cursor-default hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
          >
            <ChevronRight size={16} />
          </button>
        </div>

        <label className="relative flex-1 min-w-0">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Buscar canciones, álbumes, artistas o vídeos..."
            className="w-full h-9 pl-9 pr-8 rounded-md border border-[var(--surface-border)] bg-[var(--surface-elevated)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--aureo-accent)]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Limpiar búsqueda"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X size={14} />
            </button>
          )}
        </label>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={() => onToggleRightPanel('lyrics')}
          title="Letras"
          className={`h-8 px-2.5 rounded-md border text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
            rightPanelOpen && rightPanelTab === 'lyrics'
              ? 'border-[var(--aureo-accent)] text-[var(--text-primary)] bg-[var(--aureo-accent-tint)]'
              : 'border-[var(--surface-border)] bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)]'
          }`}
        >
          <MessageSquareText size={14} />
          <span className="hidden md:inline">Letras</span>
        </button>

        <button
          type="button"
          onClick={() => onToggleRightPanel('queue')}
          title="Cola de reproducción"
          className={`h-8 px-2.5 rounded-md border text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
            rightPanelOpen && rightPanelTab === 'queue'
              ? 'border-[var(--aureo-accent)] text-[var(--text-primary)] bg-[var(--aureo-accent-tint)]'
              : 'border-[var(--surface-border)] bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)]'
          }`}
        >
          <ListOrdered size={14} />
          <span className="hidden md:inline">Cola</span>
        </button>
      </div>
    </header>
  );
}
