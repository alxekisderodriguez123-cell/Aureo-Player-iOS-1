import {
  ChevronLeft,
  ChevronRight,
  Clock,
  FolderOpen,
  Heart,
  ListOrdered,
  Menu,
  PlaySquare,
  RefreshCw,
  Search,
  Settings,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import React, { useRef } from 'react';
import { NavSection, RightPanelTab } from '../../types';

interface TopBarProps {
  activeSection: NavSection;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  canGoBack: boolean;
  canGoForward: boolean;
  onGoBack: () => void;
  onGoForward: () => void;
  rightPanelOpen: boolean;
  rightPanelTab: RightPanelTab;
  sleepTimerActive: boolean;
  sleepTimerLabel: string;
  onToggleRightPanel: (tab: RightPanelTab) => void;
  onOpenMobileSidebar: () => void;
  onNavigate: (section: NavSection) => void;
  onSelectFavorites: () => void;
  onRequestScan: () => void;
  onOpenSleepTimer: () => void;
}

export function TopBar({
  activeSection,
  searchQuery,
  onSearchChange,
  canGoBack,
  canGoForward,
  onGoBack,
  onGoForward,
  rightPanelOpen,
  rightPanelTab,
  sleepTimerActive,
  sleepTimerLabel,
  onToggleRightPanel,
  onOpenMobileSidebar,
  onNavigate,
  onSelectFavorites,
  onRequestScan,
  onOpenSleepTimer,
}: TopBarProps) {
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  return (
    <header className="h-14 px-2 flex items-center justify-between gap-2.5 shrink-0">
      <div className="flex items-center gap-2 min-w-0 flex-1">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          aria-label="Abrir navegación"
          className="lg:hidden p-2 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] cursor-pointer shrink-0"
        >
          <Menu size={18} />
        </button>

        <div className="hidden sm:flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onGoBack}
            disabled={!canGoBack}
            aria-label="Atrás"
            className="w-8 h-8 rounded-full flex items-center justify-center bg-[var(--surface-frame)] border border-[var(--surface-border)] text-[var(--text-primary)] disabled:opacity-35 disabled:cursor-default hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            onClick={onGoForward}
            disabled={!canGoForward}
            aria-label="Adelante"
            className="w-8 h-8 rounded-full flex items-center justify-center bg-[var(--surface-frame)] border border-[var(--surface-border)] text-[var(--text-primary)] disabled:opacity-35 disabled:cursor-default hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
          >
            <ChevronRight size={16} />
          </button>
        </div>

        {/* Search input matching reference pill bar */}
        <label className="relative flex-1 min-w-[160px] max-w-md flex items-center">
          <Search
            size={15}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none"
          />
          <input
            ref={searchInputRef}
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="¿Qué quieres reproducir?"
            className="w-full h-9 pl-9 pr-16 rounded-full border border-[var(--surface-border)] bg-[var(--surface-frame)] text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--aureo-accent)]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Limpiar búsqueda"
              className="absolute right-9 top-1/2 -translate-y-1/2 p-1 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X size={13} />
            </button>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              onRequestScan();
            }}
            title="Añadir o escanear carpeta local"
            aria-label="Añadir carpeta local"
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] border-l border-[var(--surface-border)] pl-2 cursor-pointer"
          >
            <FolderOpen size={14} />
          </button>
        </label>

        {/* Reference horizontal action chips mapped strictly to real Android features */}
        <div className="hidden xl:flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => searchInputRef.current?.focus()}
            className="h-8 px-3 rounded-full border border-[var(--surface-border)] bg-[var(--surface-frame)] hover:bg-[var(--surface-hover)] text-xs font-medium text-[var(--text-primary)] flex items-center gap-1.5 cursor-pointer"
          >
            <Search size={13} className="text-[var(--text-secondary)]" />
            Buscar
          </button>

          <button
            type="button"
            onClick={() => onNavigate('songs')}
            className={`h-8 px-3 rounded-full border text-xs font-medium flex items-center gap-1.5 cursor-pointer ${
              activeSection === 'songs'
                ? 'border-[var(--aureo-accent-border)] bg-[var(--aureo-accent-tint)] text-[var(--text-primary)]'
                : 'border-[var(--surface-border)] bg-[var(--surface-frame)] hover:bg-[var(--surface-hover)] text-[var(--text-primary)]'
            }`}
          >
            <SlidersHorizontal size={13} className="text-[var(--text-secondary)]" />
            Filtros
          </button>

          <button
            type="button"
            onClick={onSelectFavorites}
            className="h-8 px-3 rounded-full border border-[var(--surface-border)] bg-[var(--surface-frame)] hover:bg-[var(--surface-hover)] text-xs font-medium text-[var(--text-primary)] flex items-center gap-1.5 cursor-pointer"
          >
            <Heart size={13} className="text-[var(--text-secondary)]" />
            Favoritos
          </button>

          <button
            type="button"
            onClick={() => onToggleRightPanel('queue')}
            className={`h-8 px-3 rounded-full border text-xs font-medium flex items-center gap-1.5 cursor-pointer ${
              rightPanelOpen && rightPanelTab === 'queue'
                ? 'border-[var(--aureo-accent-border)] bg-[var(--aureo-accent-tint)] text-[var(--text-primary)]'
                : 'border-[var(--surface-border)] bg-[var(--surface-frame)] hover:bg-[var(--surface-hover)] text-[var(--text-primary)]'
            }`}
          >
            <ListOrdered size={13} className="text-[var(--text-secondary)]" />
            Cola
          </button>

          <button
            type="button"
            onClick={() => onNavigate('youtube')}
            className={`h-8 px-3 rounded-full border text-xs font-medium flex items-center gap-1.5 cursor-pointer ${
              activeSection === 'youtube'
                ? 'border-[var(--aureo-accent-border)] bg-[var(--aureo-accent-tint)] text-[var(--text-primary)]'
                : 'border-[var(--surface-border)] bg-[var(--surface-frame)] hover:bg-[var(--surface-hover)] text-[var(--text-primary)]'
            }`}
          >
            <PlaySquare size={13} className="text-red-400" />
            YouTube
          </button>
        </div>
      </div>

      {/* Right utility icons matching reference */}
      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={onRequestScan}
          title="Actualizar biblioteca"
          aria-label="Actualizar biblioteca"
          className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] cursor-pointer"
        >
          <RefreshCw size={15} />
        </button>

        <button
          type="button"
          onClick={onOpenSleepTimer}
          title={sleepTimerActive ? `Temporizador: ${sleepTimerLabel}` : 'Temporizador de apagado'}
          aria-label="Temporizador de apagado"
          className={`h-8 px-2 rounded-full flex items-center gap-1 text-xs cursor-pointer ${
            sleepTimerActive
              ? 'bg-[var(--aureo-accent-tint)] text-[var(--text-primary)] border border-[var(--aureo-accent-border)]'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)]'
          }`}
        >
          <Clock size={15} style={sleepTimerActive ? { color: 'var(--aureo-accent)' } : undefined} />
          {sleepTimerActive && <span className="tabular-nums">{sleepTimerLabel}</span>}
        </button>

        <button
          type="button"
          onClick={() => onNavigate('settings')}
          title="Ajustes"
          aria-label="Abrir ajustes"
          className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] cursor-pointer"
        >
          <Settings size={16} />
        </button>
      </div>
    </header>
  );
}
