import { CopyCheck, RotateCcw } from 'lucide-react';
import React from 'react';
import { ACCENT_OPTIONS } from '../constants/presets';
import {
  DesktopSettings,
  QueueBehavior,
  RuntimeStatus,
  ThemeMode,
  VideoResizeMode,
} from '../types';

interface SettingsScreenProps {
  settings: DesktopSettings;
  runtime: RuntimeStatus;
  excludedPaths: string[];
  onUpdateSettings: (patch: Partial<DesktopSettings>) => void;
  onResetSettings: () => void;
  onCheckDuplicates: () => void;
}

function ToggleRow({
  title,
  description,
  checked,
  onToggle,
}: {
  title: string;
  description: string;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3 border-b border-[var(--surface-border)] last:border-b-0">
      <div className="min-w-0">
        <div className="text-sm font-medium text-[var(--text-primary)]">{title}</div>
        <div className="text-xs text-[var(--text-secondary)] mt-0.5">{description}</div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={onToggle}
        className={`w-10 h-6 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 flex items-center ${
          checked ? '' : 'bg-[var(--surface-active)]'
        }`}
        style={checked ? { backgroundColor: 'var(--aureo-accent)' } : undefined}
      >
        <span
          className={`w-5 h-5 rounded-full bg-white transition-transform ${
            checked ? 'translate-x-4' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );
}

export function SettingsScreen({
  settings,
  runtime,
  excludedPaths,
  onUpdateSettings,
  onResetSettings,
  onCheckDuplicates,
}: SettingsScreenProps) {
  const themeChoices: Array<{ id: ThemeMode; label: string }> = [
    { id: 'dark', label: 'Oscuro' },
    { id: 'light', label: 'Claro' },
    { id: 'auto', label: 'Sistema' },
  ];

  return (
    <div className="p-5 max-w-4xl mx-auto flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--text-primary)] tracking-tight">
            Ajustes
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            Configuración de apariencia, reproducción, vídeo, biblioteca y letras.
          </p>
        </div>

        <button
          type="button"
          onClick={onResetSettings}
          className="h-9 px-3 rounded-md border border-[var(--surface-border)] bg-[var(--surface-elevated)] hover:bg-[var(--surface-hover)] text-xs font-medium text-[var(--text-primary)] flex items-center gap-1.5 cursor-pointer"
        >
          <RotateCcw size={14} />
          Restaurar ajustes
        </button>
      </div>

      {/* Theme & accent */}
      <section className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-elevated)] p-5 flex flex-col gap-4">
        <h2 className="font-display text-sm font-semibold text-[var(--text-primary)]">
          Apariencia y rendimiento
        </h2>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-sm font-medium text-[var(--text-primary)]">Tema</div>
            <div className="text-xs text-[var(--text-secondary)]">
              Superficies sólidas de alto contraste sin desenfoques ni cristal.
            </div>
          </div>
          <div className="flex items-center gap-1 bg-[var(--surface-frame)] p-1 rounded-md border border-[var(--surface-border)]">
            {themeChoices.map((choice) => {
              const active = settings.themeMode === choice.id;
              return (
                <button
                  key={choice.id}
                  type="button"
                  onClick={() => onUpdateSettings({ themeMode: choice.id })}
                  className={`h-7 px-3 rounded text-xs font-medium cursor-pointer ${
                    active
                      ? 'bg-[var(--surface-active)] text-[var(--text-primary)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {choice.label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="text-sm font-medium text-[var(--text-primary)] mb-2">
            Color de acento
          </div>
          <div className="flex flex-wrap gap-2">
            {ACCENT_OPTIONS.map((opt) => {
              const active = settings.accentId === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdateSettings({ accentId: opt.id })}
                  className={`h-8 px-3 rounded-md border text-xs font-medium flex items-center gap-2 cursor-pointer ${
                    active
                      ? 'border-[var(--text-primary)] bg-[var(--surface-active)] text-[var(--text-primary)]'
                      : 'border-[var(--surface-border)] bg-[var(--surface-frame)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: opt.primary }}
                  />
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="border-t border-[var(--surface-border)] pt-1">
          <ToggleRow
            title="Colores ambientales de portada"
            description="Extrae un acento ligero desde la portada activa."
            checked={settings.ambientCoverColors}
            onToggle={() =>
              onUpdateSettings({ ambientCoverColors: !settings.ambientCoverColors })
            }
          />
          <ToggleRow
            title="Reducir animaciones"
            description="Desactiva transiciones breves para equipos modestos."
            checked={settings.reducedMotion}
            onToggle={() => onUpdateSettings({ reducedMotion: !settings.reducedMotion })}
          />
          <ToggleRow
            title="Visualizador de audio"
            description="Desactívalo para ahorrar CPU y GPU cuando no se necesite."
            checked={settings.visualizerEnabled}
            onToggle={() =>
              onUpdateSettings({ visualizerEnabled: !settings.visualizerEnabled })
            }
          />
        </div>
      </section>

      {/* Playback & Lyrics */}
      <section className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-elevated)] p-5">
        <h2 className="font-display text-sm font-semibold text-[var(--text-primary)] mb-2">
          Reproducción y letras
        </h2>
        <ToggleRow
          title="Reproducción sin pausas (gapless)"
          description="Se aplicará sobre GStreamer en la Fase 3."
          checked={settings.gaplessPlayback}
          onToggle={() =>
            onUpdateSettings({ gaplessPlayback: !settings.gaplessPlayback })
          }
        />
        <div className="flex flex-wrap items-center justify-between gap-4 py-3 border-b border-[var(--surface-border)]">
          <div>
            <div className="text-sm font-medium text-[var(--text-primary)]">
              Crossfade ({settings.crossfadeSec} s)
            </div>
            <div className="text-xs text-[var(--text-secondary)]">
              Transición gradual entre pistas (0 desactivado, hasta 12 s).
            </div>
          </div>
          <input
            type="range"
            min={0}
            max={12}
            step={1}
            value={settings.crossfadeSec}
            onChange={(e) => onUpdateSettings({ crossfadeSec: Number(e.target.value) })}
            className="aureo-range w-40"
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 py-3 border-b border-[var(--surface-border)]">
          <div>
            <div className="text-sm font-medium text-[var(--text-primary)]">
              Comportamiento de cola
            </div>
            <div className="text-xs text-[var(--text-secondary)]">
              Al reproducir una canción desde una lista.
            </div>
          </div>
          <select
            value={settings.queueBehavior}
            onChange={(e) =>
              onUpdateSettings({ queueBehavior: e.target.value as QueueBehavior })
            }
            className="h-8 px-2.5 rounded-md border border-[var(--surface-border)] bg-[var(--surface-frame)] text-xs text-[var(--text-primary)]"
          >
            <option value="replace">Reemplazar cola con la lista</option>
            <option value="next">Insertar solo la pista elegida</option>
          </select>
        </div>
        <ToggleRow
          title="Reanudar sesión al iniciar"
          description="Restaura la última cola y posición guardada."
          checked={settings.resumeOnStart}
          onToggle={() => onUpdateSettings({ resumeOnStart: !settings.resumeOnStart })}
        />
        <ToggleRow
          title="Escaneo automático al iniciar"
          description="Detecta cambios en tus carpetas vigiladas al abrir la app."
          checked={settings.autoScanOnStart}
          onToggle={() =>
            onUpdateSettings({ autoScanOnStart: !settings.autoScanOnStart })
          }
        />
        <ToggleRow
          title="Desplazamiento automático de letras"
          description="Sigue la línea activa al reproducir archivos .lrc o etiquetas SYLT."
          checked={settings.lyricsAutoScroll}
          onToggle={() =>
            onUpdateSettings({ lyricsAutoScroll: !settings.lyricsAutoScroll })
          }
        />
        <ToggleRow
          title="Resaltado karaoke por palabra"
          description="Anima palabra por palabra cuando el LRC incluye marcas."
          checked={settings.lyricsKaraoke}
          onToggle={() =>
            onUpdateSettings({ lyricsKaraoke: !settings.lyricsKaraoke })
          }
        />
        <div className="flex flex-wrap items-center justify-between gap-4 py-3">
          <div>
            <div className="text-sm font-medium text-[var(--text-primary)]">
              Tamaño de letras ({Math.round(settings.lyricsFontScale * 100)}%)
            </div>
            <div className="text-xs text-[var(--text-secondary)]">
              Escala de fuente en el panel de letras sincronizadas.
            </div>
          </div>
          <input
            type="range"
            min={0.85}
            max={1.35}
            step={0.05}
            value={settings.lyricsFontScale}
            onChange={(e) =>
              onUpdateSettings({ lyricsFontScale: Number(e.target.value) })
            }
            className="aureo-range w-40"
          />
        </div>
      </section>

      {/* Video, Library & YouTube */}
      <section className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-elevated)] p-5">
        <h2 className="font-display text-sm font-semibold text-[var(--text-primary)] mb-2">
          Vídeo, biblioteca y YouTube
        </h2>
        <div className="flex flex-wrap items-center justify-between gap-4 py-3 border-b border-[var(--surface-border)]">
          <div>
            <div className="text-sm font-medium text-[var(--text-primary)]">
              Ajuste de vídeo
            </div>
            <div className="text-xs text-[var(--text-secondary)]">
              Equivalente al modo de escala del reproductor Android.
            </div>
          </div>
          <select
            value={settings.videoResizeMode}
            onChange={(e) =>
              onUpdateSettings({ videoResizeMode: e.target.value as VideoResizeMode })
            }
            className="h-8 px-2.5 rounded-md border border-[var(--surface-border)] bg-[var(--surface-frame)] text-xs text-[var(--text-primary)]"
          >
            <option value="fit">Ajustar</option>
            <option value="fill">Rellenar</option>
            <option value="zoom">Adaptar</option>
          </select>
        </div>
        <ToggleRow
          title="Continuar audio de vídeo en segundo plano"
          description="Permite minimizar el vídeo manteniendo solo el audio."
          checked={settings.continueVideoAudioInBackground}
          onToggle={() =>
            onUpdateSettings({
              continueVideoAudioInBackground: !settings.continueVideoAudioInBackground,
            })
          }
        />
        <div className="flex flex-wrap items-center justify-between gap-4 py-3 border-b border-[var(--surface-border)]">
          <div>
            <div className="text-sm font-medium text-[var(--text-primary)]">
              Búsqueda alternativa en YouTube
            </div>
            <div className="text-xs text-[var(--text-secondary)]">
              Qué hacer cuando una búsqueda local no tiene coincidencias.
            </div>
          </div>
          <select
            value={settings.youtubeFallbackMode}
            onChange={(e) =>
              onUpdateSettings({
                youtubeFallbackMode: e.target.value as 'confirm' | 'auto',
              })
            }
            className="h-8 px-2.5 rounded-md border border-[var(--surface-border)] bg-[var(--surface-frame)] text-xs text-[var(--text-primary)]"
          >
            <option value="confirm">Confirmar antes de buscar</option>
            <option value="auto">Búsqueda automática</option>
          </select>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 py-3 border-b border-[var(--surface-border)]">
          <div>
            <div className="text-sm font-medium text-[var(--text-primary)]">
              Carpetas excluidas
            </div>
            <div className="text-xs text-[var(--text-secondary)]">
              {excludedPaths.length === 0
                ? 'Ninguna ruta excluida. Puedes gestionarlas desde Biblioteca.'
                : `${excludedPaths.length} ruta(s) excluida(s) en SQLite.`}
            </div>
          </div>
          <button
            type="button"
            onClick={onCheckDuplicates}
            className="h-8 px-3 rounded-md border border-[var(--surface-border)] bg-[var(--surface-frame)] hover:bg-[var(--surface-hover)] text-xs font-medium text-[var(--text-primary)] flex items-center gap-1.5 cursor-pointer"
          >
            <CopyCheck size={14} />
            Buscar duplicados
          </button>
        </div>
      </section>

      {/* Backend status */}
      <section className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-elevated)] p-5">
        <h2 className="font-display text-sm font-semibold text-[var(--text-primary)] mb-3">
          Estado del backend nativo
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
          <div className="p-3 rounded-md bg-[var(--surface-frame)] border border-[var(--surface-border)] flex justify-between gap-2">
            <span className="text-[var(--text-secondary)]">Contenedor Tauri 2</span>
            <span className="font-medium text-[var(--text-primary)]">
              {runtime.tauriAvailable ? 'Conectado' : 'Vista previa web'}
            </span>
          </div>
          <div className="p-3 rounded-md bg-[var(--surface-frame)] border border-[var(--surface-border)] flex justify-between gap-2">
            <span className="text-[var(--text-secondary)]">Motor de audio</span>
            <span className="font-medium text-[var(--text-primary)]">
              {runtime.audioBackend === 'gstreamer' ? 'GStreamer' : 'Pendiente (Fase 3)'}
            </span>
          </div>
          <div className="p-3 rounded-md bg-[var(--surface-frame)] border border-[var(--surface-border)] flex justify-between gap-2">
            <span className="text-[var(--text-secondary)]">Base de datos local</span>
            <span className="font-medium text-[var(--text-primary)]">
              {runtime.libraryBackend === 'sqlite'
                ? 'SQLite conectado'
                : runtime.tauriAvailable
                ? 'Pendiente'
                : 'Requiere app de escritorio'}
            </span>
          </div>
          <div className="p-3 rounded-md bg-[var(--surface-frame)] border border-[var(--surface-border)] flex justify-between gap-2">
            <span className="text-[var(--text-secondary)]">Controles MPRIS2</span>
            <span className="font-medium text-[var(--text-primary)]">
              {runtime.mprisBackend === 'dbus' ? 'D-Bus activo' : 'Pendiente (Fase 4)'}
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
