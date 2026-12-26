import {
  Disc3,
  Film,
  Home,
  Library,
  ListMusic,
  Music2,
  Settings,
  SlidersHorizontal,
  UserRound,
  X,
} from 'lucide-react';
import React from 'react';
import { APP_NAME, APP_SUBTITLE } from '../../constants/presets';
import { NavSection } from '../../types';

interface SidebarProps {
  activeSection: NavSection;
  onSelect: (section: NavSection) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  playlistCount: number;
  trackCount: number;
}

const PRIMARY_ITEMS: Array<{ id: NavSection; label: string; icon: React.ComponentType<{ size?: number }> }> = [
  { id: 'home', label: 'Inicio', icon: Home },
  { id: 'library', label: 'Biblioteca', icon: Library },
  { id: 'songs', label: 'Canciones', icon: Music2 },
  { id: 'albums', label: 'Álbumes', icon: Disc3 },
  { id: 'artists', label: 'Artistas', icon: UserRound },
  { id: 'videos', label: 'Vídeos', icon: Film },
  { id: 'playlists', label: 'Playlists', icon: ListMusic },
];

const TOOL_ITEMS: Array<{ id: NavSection; label: string; icon: React.ComponentType<{ size?: number }> }> = [
  { id: 'equalizer', label: 'Ecualizador', icon: SlidersHorizontal },
  { id: 'settings', label: 'Ajustes', icon: Settings },
];

export function Sidebar({
  activeSection,
  onSelect,
  mobileOpen,
  onCloseMobile,
  playlistCount,
  trackCount,
}: SidebarProps) {
  const renderNavItem = (item: (typeof PRIMARY_ITEMS)[number]) => {
    const Icon = item.icon;
    const isActive = activeSection === item.id;
    const badge =
      item.id === 'playlists' && playlistCount > 0
        ? playlistCount
        : item.id === 'songs' && trackCount > 0
        ? trackCount
        : null;

    return (
      <button
        key={item.id}
        type="button"
        onClick={() => {
          onSelect(item.id);
          onCloseMobile();
        }}
        className={`w-full h-9 px-3 rounded-md flex items-center justify-between gap-2.5 text-sm transition-colors cursor-pointer ${
          isActive
            ? 'font-semibold text-[var(--text-primary)] bg-[var(--surface-active)]'
            : 'font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)]'
        }`}
      >
        <span className="flex items-center gap-3 min-w-0">
          <span
            className="shrink-0 flex items-center"
            style={isActive ? { color: 'var(--aureo-accent)' } : undefined}
          >
            <Icon size={18} />
          </span>
          <span className="truncate">{item.label}</span>
        </span>
        {badge !== null && (
          <span className="text-xs tabular-nums text-[var(--text-muted)] shrink-0">
            {badge}
          </span>
        )}
      </button>
    );
  };

  const content = (
    <aside className="w-[232px] h-full flex flex-col bg-[var(--surface-frame)] border-r border-[var(--surface-border)] shrink-0 select-none">
      <div className="h-14 px-4 flex items-center justify-between border-b border-[var(--surface-border)] shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className="w-7 h-7 rounded-md flex items-center justify-center text-white shrink-0"
            style={{ backgroundColor: 'var(--aureo-accent)' }}
          >
            <Disc3 size={16} />
          </span>
          <div className="min-w-0 leading-tight">
            <div className="font-display text-sm font-bold text-[var(--text-primary)] truncate">
              {APP_NAME}
            </div>
            <div className="text-[11px] text-[var(--text-muted)] truncate">
              {APP_SUBTITLE}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Cerrar navegación"
          className="lg:hidden p-1.5 rounded text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] cursor-pointer"
        >
          <X size={16} />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto aureo-scroll px-2.5 py-3 flex flex-col gap-5">
        <div className="flex flex-col gap-0.5">
          {PRIMARY_ITEMS.map(renderNavItem)}
        </div>

        <div className="border-t border-[var(--surface-border)] pt-3 flex flex-col gap-0.5">
          <div className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Audio y sistema
          </div>
          {TOOL_ITEMS.map(renderNavItem)}
        </div>
      </nav>
    </aside>
  );

  return (
    <>
      <div className="hidden lg:block h-full shrink-0">{content}</div>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div className="relative z-10 h-full">{content}</div>
          <button
            type="button"
            aria-label="Cerrar menú lateral"
            onClick={onCloseMobile}
            className="flex-1 bg-black/60 cursor-pointer"
          />
        </div>
      )}
    </>
  );
}
