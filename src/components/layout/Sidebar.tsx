import {
  Disc3,
  Film,
  Heart,
  Home,
  LayoutGrid,
  List,
  ListMusic,
  Maximize2,
  Music2,
  Search,
  Settings,
  SlidersHorizontal,
  UserRound,
  X,
} from 'lucide-react';
import React, { useState } from 'react';
import { APP_NAME } from '../../constants/presets';
import {
  AlbumSummary,
  ArtistSummary,
  AudioTrack,
  NavSection,
  Playlist,
} from '../../types';
import { CoverArt } from '../common/CoverArt';

interface SidebarProps {
  activeSection: NavSection;
  onSelect: (section: NavSection) => void;
  onSelectFavorites: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  libraryTab: 'songs' | 'albums' | 'artists';
  onChangeLibraryTab: (tab: 'songs' | 'albums' | 'artists') => void;
  sortMode: 'recent' | 'title';
  onToggleSortMode: () => void;
  tracks: AudioTrack[];
  albums: AlbumSummary[];
  artists: ArtistSummary[];
  playlists: Playlist[];
  favoriteCount: number;
  onPlayTrack: (track: AudioTrack) => void;
  onOpenLibraryExpand: () => void;
}

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ size?: number }>;
}> = [
  { id: 'home', label: 'Inicio', icon: Home },
  { id: 'songs', label: 'Música', icon: Music2 },
  { id: 'videos', label: 'Vídeos', icon: Film },
  { id: 'playlists', label: 'Playlists', icon: ListMusic },
  { id: 'equalizer', label: 'Ecualizador', icon: SlidersHorizontal },
  { id: 'settings', label: 'Ajustes', icon: Settings },
];

export function Sidebar({
  activeSection,
  onSelect,
  onSelectFavorites,
  mobileOpen,
  onCloseMobile,
  libraryTab,
  onChangeLibraryTab,
  sortMode,
  onToggleSortMode,
  tracks,
  albums,
  artists,
  playlists,
  favoriteCount,
  onPlayTrack,
  onOpenLibraryExpand,
}: SidebarProps) {
  const [filterOpen, setFilterOpen] = useState(false);
  const [filterText, setFilterText] = useState('');
  const [gridView, setGridView] = useState(false);

  const q = filterText.trim().toLowerCase();

  const sortedTracks = [...tracks]
    .filter(
      (t) =>
        !q ||
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q)
    )
    .sort((a, b) =>
      sortMode === 'recent' ? b.addedAt - a.addedAt : a.title.localeCompare(b.title)
    )
    .slice(0, 12);

  const sortedAlbums = [...albums]
    .filter(
      (a) =>
        !q ||
        a.name.toLowerCase().includes(q) ||
        a.artist.toLowerCase().includes(q)
    )
    .slice(0, 12);

  const sortedArtists = [...artists]
    .filter((a) => !q || a.name.toLowerCase().includes(q))
    .slice(0, 12);

  const isMusicActive =
    activeSection === 'songs' ||
    activeSection === 'albums' ||
    activeSection === 'artists' ||
    activeSection === 'library';

  const content = (
    <aside className="w-[258px] h-full flex flex-col gap-2 shrink-0 select-none">
      {/* Top navigation card matching Aureo reference */}
      <div className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-frame)] p-2.5 flex flex-col gap-1 shrink-0">
        <div className="px-2 py-2 flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="w-8 h-8 rounded-full flex items-center justify-center border shrink-0 bg-[var(--surface-outer)]"
              style={{ borderColor: 'var(--aureo-accent-border)' }}
            >
              <Disc3 size={17} style={{ color: 'var(--aureo-accent)' }} />
            </span>
            <span className="font-display text-[15px] font-bold text-[var(--text-primary)] tracking-tight truncate">
              {APP_NAME}
            </span>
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

        <nav className="flex flex-col gap-0.5 mt-0.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.id === 'songs' ? isMusicActive : activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelect(item.id);
                  onCloseMobile();
                }}
                className={`w-full h-9 px-3 rounded-lg flex items-center gap-3 text-[13.5px] transition-colors cursor-pointer ${
                  active
                    ? 'font-semibold text-[var(--text-primary)] bg-[var(--surface-active)]'
                    : 'font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)]'
                }`}
              >
                <span
                  className="shrink-0 flex items-center"
                  style={active ? { color: 'var(--aureo-accent)' } : undefined}
                >
                  <Icon size={17} />
                </span>
                <span className="truncate">{item.label}</span>
                {item.id === 'playlists' && playlists.length > 0 && (
                  <span className="ml-auto text-[11px] tabular-nums text-[var(--text-muted)]">
                    {playlists.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom "Tu biblioteca" card matching reference */}
      <div className="flex-1 min-h-0 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-frame)] flex flex-col overflow-hidden">
        <div className="px-3.5 pt-3 pb-2 flex items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              onSelect('library');
              onCloseMobile();
            }}
            className="text-[13.5px] font-semibold text-[var(--text-primary)] hover:underline cursor-pointer truncate"
          >
            Tu biblioteca
          </button>
          <button
            type="button"
            onClick={() => {
              onOpenLibraryExpand();
              onCloseMobile();
            }}
            title="Expandir biblioteca"
            aria-label="Expandir biblioteca"
            className="p-1.5 rounded-md text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] cursor-pointer shrink-0"
          >
            <Maximize2 size={14} />
          </button>
        </div>

        {/* 3 filter tabs: Canciones / Álbumes / Artistas */}
        <div className="px-3 pb-2 flex items-center gap-1.5 shrink-0">
          {(
            [
              { id: 'songs', label: 'Canciones' },
              { id: 'albums', label: 'Álbumes' },
              { id: 'artists', label: 'Artistas' },
            ] as const
          ).map((tab) => {
            const active = libraryTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeLibraryTab(tab.id)}
                className={`h-7 px-2.5 rounded-full text-[11.5px] font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--surface-active)] text-[var(--text-primary)]'
                    : 'bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Search + Sort + Grid/List row */}
        <div className="px-3 pb-2 flex items-center justify-between gap-2 shrink-0">
          {filterOpen ? (
            <div className="flex items-center gap-1.5 flex-1 min-w-0 h-7 px-2 rounded-md border border-[var(--surface-border)] bg-[var(--surface-elevated)]">
              <Search size={12} className="text-[var(--text-muted)] shrink-0" />
              <input
                type="text"
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                placeholder="Filtrar..."
                autoFocus
                className="w-full bg-transparent text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  setFilterText('');
                  setFilterOpen(false);
                }}
                aria-label="Cerrar filtro"
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X size={12} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setFilterOpen(true)}
              aria-label="Filtrar en biblioteca"
              className="p-1 rounded text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] cursor-pointer"
            >
              <Search size={14} />
            </button>
          )}

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onToggleSortMode}
              className="text-[11.5px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              {sortMode === 'recent' ? 'Recientes' : 'A–Z'}
            </button>
            <button
              type="button"
              onClick={() => setGridView((v) => !v)}
              aria-label="Cambiar vista de biblioteca"
              className="p-1 rounded text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] cursor-pointer"
            >
              {gridView ? <List size={14} /> : <LayoutGrid size={14} />}
            </button>
          </div>
        </div>

        {/* Scrollable library items */}
        <div className="flex-1 min-h-0 overflow-y-auto aureo-scroll px-2 pb-2 flex flex-col gap-1">
          {/* Pinned "Tus me gusta" item matching reference */}
          <button
            type="button"
            onClick={() => {
              onSelectFavorites();
              onCloseMobile();
            }}
            className="w-full p-2 rounded-lg hover:bg-[var(--surface-hover)] flex items-center gap-2.5 text-left transition-colors cursor-pointer"
          >
            <span
              className="w-10 h-10 rounded-md flex items-center justify-center shrink-0"
              style={{
                background: 'linear-gradient(135deg, #5b4b8a 0%, #3a5a8c 100%)',
              }}
            >
              <Heart size={16} className="text-white fill-white" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-semibold text-[var(--text-primary)] truncate">
                Tus me gusta
              </div>
              <div className="text-[11.5px] text-[var(--text-secondary)] tabular-nums truncate">
                Playlist · {favoriteCount} {favoriteCount === 1 ? 'canción' : 'canciones'}
              </div>
            </div>
          </button>

          {playlists.map((pl) => (
            <button
              key={pl.id}
              type="button"
              onClick={() => {
                onSelect('playlists');
                onCloseMobile();
              }}
              className="w-full p-2 rounded-lg hover:bg-[var(--surface-hover)] flex items-center gap-2.5 text-left transition-colors cursor-pointer"
            >
              <span className="w-10 h-10 rounded-md bg-[var(--surface-elevated)] border border-[var(--surface-border)] flex items-center justify-center text-[var(--text-secondary)] shrink-0">
                <ListMusic size={16} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-[13px] font-medium text-[var(--text-primary)] truncate">
                  {pl.name}
                </div>
                <div className="text-[11.5px] text-[var(--text-secondary)] tabular-nums truncate">
                  Playlist · {pl.trackIds.length} pista(s)
                </div>
              </div>
            </button>
          ))}

          {libraryTab === 'songs' && sortedTracks.length > 0 && (
            <div className={gridView ? 'grid grid-cols-2 gap-1.5 px-1 pt-1' : 'flex flex-col gap-0.5 pt-1'}>
              {sortedTracks.map((track) => (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => {
                    onPlayTrack(track);
                    onCloseMobile();
                  }}
                  className={
                    gridView
                      ? 'p-1.5 rounded-lg hover:bg-[var(--surface-hover)] text-left cursor-pointer'
                      : 'w-full p-2 rounded-lg hover:bg-[var(--surface-hover)] flex items-center gap-2.5 text-left cursor-pointer'
                  }
                >
                  <CoverArt
                    src={track.coverUrl}
                    alt={track.title}
                    size={gridView ? 'lg' : 'xs'}
                  />
                  <div className="min-w-0 flex-1 mt-0.5">
                    <div className="text-[12.5px] font-medium text-[var(--text-primary)] truncate">
                      {track.title}
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)] truncate">
                      {track.artist || 'Artista desconocido'}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}

          {libraryTab === 'albums' && sortedAlbums.length > 0 && (
            <div className="flex flex-col gap-0.5 pt-1">
              {sortedAlbums.map((album) => (
                <button
                  key={album.id}
                  type="button"
                  onClick={() => {
                    onSelect('albums');
                    onCloseMobile();
                  }}
                  className="w-full p-2 rounded-lg hover:bg-[var(--surface-hover)] flex items-center gap-2.5 text-left cursor-pointer"
                >
                  <CoverArt src={album.coverUrl} alt={album.name} size="xs" />
                  <div className="min-w-0 flex-1">
                    <div className="text-[12.5px] font-medium text-[var(--text-primary)] truncate">
                      {album.name}
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)] truncate">
                      Álbum · {album.artist}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}

          {libraryTab === 'artists' && sortedArtists.length > 0 && (
            <div className="flex flex-col gap-0.5 pt-1">
              {sortedArtists.map((artist) => (
                <button
                  key={artist.name}
                  type="button"
                  onClick={() => {
                    onSelect('artists');
                    onCloseMobile();
                  }}
                  className="w-full p-2 rounded-lg hover:bg-[var(--surface-hover)] flex items-center gap-2.5 text-left cursor-pointer"
                >
                  <span className="w-9 h-9 rounded-full bg-[var(--surface-elevated)] border border-[var(--surface-border)] flex items-center justify-center text-[var(--text-muted)] shrink-0">
                    <UserRound size={15} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-[12.5px] font-medium text-[var(--text-primary)] truncate">
                      {artist.name}
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)] truncate">
                      Artista · {artist.trackCount} pista(s)
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}

          {tracks.length === 0 && playlists.length === 0 && (
            <div className="mx-2 mt-2 p-3 rounded-lg border border-dashed border-[var(--surface-border)] text-[11.5px] text-[var(--text-muted)] leading-relaxed">
              Sin elementos locales indexados. El escáner nativo se conectará en la Fase 2.
            </div>
          )}
        </div>
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden lg:block h-full shrink-0">{content}</div>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex p-2">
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
