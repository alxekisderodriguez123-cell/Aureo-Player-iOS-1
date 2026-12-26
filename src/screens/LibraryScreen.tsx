import {
  Disc3,
  Film,
  FolderPlus,
  Library,
  ListMusic,
  Music2,
  RefreshCw,
  Trash2,
  UserRound,
} from 'lucide-react';
import React, { useState } from 'react';
import { EmptyState } from '../components/common/EmptyState';
import { NavSection, ScanProgressEvent, ScanReport } from '../types';

interface LibraryScreenProps {
  trackCount: number;
  albumCount: number;
  artistCount: number;
  videoCount: number;
  playlistCount: number;
  watchedFolders: string[];
  excludedPaths: string[];
  lastScannedAt: number | null;
  tauriAvailable: boolean;
  isScanning: boolean;
  scanProgress: ScanProgressEvent | null;
  lastScanReport: ScanReport | null;
  onNavigate: (section: NavSection) => void;
  onAddFolder: () => void;
  onRemoveFolder: (folderPath: string, removeItems: boolean) => void;
  onAddExcludedPath: () => void;
  onRemoveExcludedPath: (pathPrefix: string) => void;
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
  lastScannedAt,
  tauriAvailable,
  isScanning,
  scanProgress,
  lastScanReport,
  onNavigate,
  onAddFolder,
  onRemoveFolder,
  onAddExcludedPath,
  onRemoveExcludedPath,
  onRequestScan,
}: LibraryScreenProps) {
  const [confirmRemoveFolder, setConfirmRemoveFolder] = useState<string | null>(null);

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
    { section: 'playlists', label: 'Playlists', detail: 'Listas guardadas en SQLite', count: playlistCount, icon: ListMusic },
  ];

  const lastScanLabel = lastScannedAt
    ? new Date(lastScannedAt).toLocaleString('es-ES', {
        dateStyle: 'short',
        timeStyle: 'short',
      })
    : 'Nunca';

  return (
    <div className="p-6 max-w-6xl mx-auto flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--text-primary)] tracking-tight">
            Biblioteca
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            {tauriAvailable
              ? `Índice local persistido en SQLite · Último escaneo: ${lastScanLabel}.`
              : 'Vista previa web: el acceso a archivos locales y SQLite requiere la aplicación de escritorio Tauri 2.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isScanning}
            onClick={onRequestScan}
            className="h-9 px-3.5 rounded-md border border-[var(--surface-border)] bg-[var(--surface-elevated)] hover:bg-[var(--surface-hover)] text-sm font-medium text-[var(--text-primary)] flex items-center gap-2 disabled:opacity-50 transition-colors cursor-pointer"
          >
            <RefreshCw size={14} className={isScanning ? 'animate-spin' : ''} />
            {isScanning ? 'Escaneando...' : 'Volver a escanear'}
          </button>

          <button
            type="button"
            disabled={isScanning}
            onClick={onAddFolder}
            className="h-9 px-4 rounded-md text-sm font-medium flex items-center gap-2 disabled:opacity-50 hover:opacity-90 transition-opacity cursor-pointer"
            style={{
              backgroundColor: 'var(--aureo-accent)',
              color: 'var(--aureo-on-accent)',
            }}
          >
            <FolderPlus size={15} />
            Añadir carpeta
          </button>
        </div>
      </div>

      {(isScanning && scanProgress) || lastScanReport ? (
        <div className="rounded-lg border border-[var(--surface-border)] bg-[var(--surface-elevated)] px-4 py-3 text-xs text-[var(--text-secondary)] flex flex-col gap-1">
          {isScanning && scanProgress ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-medium text-[var(--text-primary)]">
                Escaneo incremental en progreso…
              </span>
              <span className="tabular-nums">
                {scanProgress.scanned} revisado(s) · {scanProgress.added} nuevo(s) · {scanProgress.updated} actualizado(s)
              </span>
            </div>
          ) : lastScanReport ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium text-[var(--text-primary)]">
                  Último resultado de escaneo ({lastScanReport.durationMs} ms)
                </span>
                <span className="tabular-nums">
                  Audio: +{lastScanReport.addedAudio} / ~{lastScanReport.updatedAudio} / -{lastScanReport.removedAudio} ({lastScanReport.unchangedAudio} sin cambios) · Vídeo: +{lastScanReport.addedVideos} / ~{lastScanReport.updatedVideos} / -{lastScanReport.removedVideos}
                </span>
              </div>
              {lastScanReport.warnings.length > 0 && (
                <div className="text-[var(--text-muted)] pt-1">
                  {lastScanReport.warnings.slice(0, 3).map((warn, i) => (
                    <div key={i} className="truncate">
                      Aviso: {warn}
                    </div>
                  ))}
                  {lastScanReport.warnings.length > 3 && (
                    <div>+{lastScanReport.warnings.length - 3} aviso(s) adicional(es)</div>
                  )}
                </div>
              )}
            </>
          ) : null}
        </div>
      ) : null}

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
        <div className="rounded-lg border border-[var(--surface-border)] bg-[var(--surface-elevated)] p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-sm font-semibold text-[var(--text-primary)]">
              Carpetas indexadas
            </h2>
            <button
              type="button"
              disabled={isScanning}
              onClick={onAddFolder}
              className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-50 cursor-pointer"
            >
              + Añadir
            </button>
          </div>
          {watchedFolders.length === 0 ? (
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              {tauriAvailable
                ? 'Ninguna carpeta indexada todavía. Pulsa "Añadir carpeta" para seleccionar una ruta con el selector nativo del sistema.'
                : 'En la app de escritorio se detectan inicialmente ~/Music y ~/Videos (XDG) y puedes añadir o quitar carpetas.'}
            </p>
          ) : (
            <ul className="flex flex-col gap-1.5 text-xs font-mono text-[var(--text-secondary)]">
              {watchedFolders.map((folder) => {
                const confirming = confirmRemoveFolder === folder;
                return (
                  <li
                    key={folder}
                    className="px-2.5 py-2 rounded bg-[var(--surface-frame)] border border-[var(--surface-border)] flex flex-col gap-2"
                  >
                    <div className="flex items-center justify-between gap-2 min-w-0">
                      <span className="truncate" title={folder}>
                        {folder}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmRemoveFolder(confirming ? null : folder)
                        }
                        aria-label={`Quitar carpeta ${folder}`}
                        className="p-1 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] shrink-0 cursor-pointer"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                    {confirming && (
                      <div className="flex flex-wrap items-center gap-1.5 font-sans text-[11px] pt-1 border-t border-[var(--surface-border)]">
                        <span className="text-[var(--text-muted)] mr-1">
                          Alcance:
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmRemoveFolder(null);
                            onRemoveFolder(folder, false);
                          }}
                          className="px-2 py-1 rounded border border-[var(--surface-border)] bg-[var(--surface-elevated)] hover:bg-[var(--surface-hover)] text-[var(--text-primary)] cursor-pointer"
                        >
                          Solo dejar de indexar
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmRemoveFolder(null);
                            onRemoveFolder(folder, true);
                          }}
                          className="px-2 py-1 rounded border border-[var(--surface-border)] bg-[var(--surface-elevated)] hover:bg-[var(--surface-hover)] text-[var(--text-primary)] cursor-pointer"
                        >
                          Quitar y borrar sus registros
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmRemoveFolder(null)}
                          className="px-2 py-1 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                        >
                          Cancelar
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="rounded-lg border border-[var(--surface-border)] bg-[var(--surface-elevated)] p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-sm font-semibold text-[var(--text-primary)]">
              Rutas excluidas
            </h2>
            <button
              type="button"
              disabled={isScanning}
              onClick={onAddExcludedPath}
              className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-50 cursor-pointer"
            >
              + Excluir
            </button>
          </div>
          {excludedPaths.length === 0 ? (
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              No hay rutas excluidas. Añade carpetas temporales, efectos o notas de voz para omitirlas durante el escaneo incremental.
            </p>
          ) : (
            <ul className="flex flex-col gap-1.5 text-xs font-mono text-[var(--text-secondary)]">
              {excludedPaths.map((path) => (
                <li
                  key={path}
                  className="px-2.5 py-1.5 rounded bg-[var(--surface-frame)] border border-[var(--surface-border)] flex items-center justify-between gap-2 min-w-0"
                >
                  <span className="truncate" title={path}>
                    {path}
                  </span>
                  <button
                    type="button"
                    onClick={() => onRemoveExcludedPath(path)}
                    aria-label={`Eliminar exclusión ${path}`}
                    className="p-1 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] shrink-0 cursor-pointer"
                  >
                    <Trash2 size={13} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {trackCount === 0 && videoCount === 0 && (
        <EmptyState
          icon={<Library size={22} />}
          title={
            tauriAvailable
              ? 'Tu biblioteca local está vacía'
              : 'Vista previa web sin acceso a archivos locales'
          }
          description={
            tauriAvailable
              ? 'Añade una carpeta de música o vídeo y pulsa "Volver a escanear" para indexar tus archivos en SQLite.'
              : 'Ejecuta Aureo Player dentro de Tauri 2 en Linux para escanear carpetas reales y persistir la biblioteca en SQLite.'
          }
        />
      )}
    </div>
  );
}
