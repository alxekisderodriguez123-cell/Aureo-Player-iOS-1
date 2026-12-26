import { RotateCcw } from 'lucide-react';
import React from 'react';
import { ACCENT_OPTIONS } from '../constants/presets';
import { DesktopSettings, RuntimeStatus, ThemeMode } from '../types';

interface SettingsScreenProps {
  settings: DesktopSettings;
  runtime: RuntimeStatus;
  onUpdateSettings: (patch: Partial<DesktopSettings>) => void;
  onResetSettings: () => void;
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
  onUpdateSettings,
  onResetSettings,
}: SettingsScreenProps) {
  const themeChoices: Array<{ id: ThemeMode; label: string }> = [
    { id: 'dark', label: 'Oscuro' },
    { id: 'light', label: 'Claro' },
    { id: 'auto', label: 'Sistema' },
  ];

  return (
    <div className="p-6 max-w-4xl mx-auto flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--text-primary)] tracking-tight">
            Ajustes
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            Apariencia ligera, reproducción y preferencias de escritorio.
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
      <section className="rounded-lg border border-[var(--surface-border)] bg-[var(--surface-elevated)] p-5 flex flex-col gap-4">
        <h2 className="font-display text-sm font-semibold text-[var(--text-primary)]">
          Apariencia
        </h2>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-sm font-medium text-[var(--text-primary)]">Tema</div>
            <div className="text-xs text-[var(--text-secondary)]">
              Colores sólidos de alto contraste sin desenfoques ni transparencias costosas.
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
            description="Extrae un acento ligero desde la portada activa mediante muestreo reducido."
            checked={settings.ambientCoverColors}
            onToggle={() =>
              onUpdateSettings({ ambientCoverColors: !settings.ambientCoverColors })
            }
          />
          <ToggleRow
            title="Reducir animaciones"
            description="Desactiva transiciones breves para equipos modestos o preferencia de accesibilidad."
            checked={settings.reducedMotion}
            onToggle={() => onUpdateSettings({ reducedMotion: !settings.reducedMotion })}
          />
          <ToggleRow
            title="Visualizador de audio"
            description="Desactívalo para ahorrar CPU y GPU cuando no necesites análisis en pantalla."
            checked={settings.visualizerEnabled}
            onToggle={() =>
              onUpdateSettings({ visualizerEnabled: !settings.visualizerEnabled })
            }
          />
        </div>
      </section>

      {/* Playback */}
      <section className="rounded-lg border border-[var(--surface-border)] bg-[var(--surface-elevated)] p-5">
        <h2 className="font-display text-sm font-semibold text-[var(--text-primary)] mb-2">
          Reproducción y letras
        </h2>
        <ToggleRow
          title="Reproducción sin pausas (gapless)"
          description="Se aplicará sobre el pipeline GStreamer en la Fase 3."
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
          description="Muestra progreso palabra por palabra cuando el LRC incluye marcas temporales."
          checked={settings.lyricsKaraoke}
          onToggle={() =>
            onUpdateSettings({ lyricsKaraoke: !settings.lyricsKaraoke })
          }
        />
      </section>

      {/* Desktop integration status */}
      <section className="rounded-lg border border-[var(--surface-border)] bg-[var(--surface-elevated)] p-5">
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
              {runtime.libraryBackend === 'sqlite' ? 'SQLite' : 'Pendiente (Fase 2)'}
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
