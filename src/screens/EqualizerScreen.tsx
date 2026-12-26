import { RotateCcw } from 'lucide-react';
import React from 'react';
import { RotaryKnob } from '../components/equalizer/RotaryKnob';
import { VisualizerCanvas } from '../components/visualizer/VisualizerCanvas';
import {
  EQ_FREQUENCIES,
  EQ_PRESETS,
  VISUALIZER_MODES,
} from '../constants/presets';
import {
  AccentOption,
  DesktopSettings,
  EqualizerConfig,
  VisualizerFrame,
} from '../types';

interface EqualizerScreenProps {
  equalizer: EqualizerConfig;
  settings: DesktopSettings;
  accent: AccentOption;
  isPlaying: boolean;
  frameRef: React.MutableRefObject<VisualizerFrame | null>;
  onUpdateEqualizer: (patch: Partial<EqualizerConfig>) => void;
  onUpdateSettings: (patch: Partial<DesktopSettings>) => void;
}

export function EqualizerScreen({
  equalizer,
  settings,
  accent,
  isPlaying,
  frameRef,
  onUpdateEqualizer,
  onUpdateSettings,
}: EqualizerScreenProps) {
  const applyPreset = (presetName: string) => {
    const presetBands = EQ_PRESETS[presetName];
    if (!presetBands) return;
    onUpdateEqualizer({
      preset: presetName,
      bandsDb: [...presetBands],
    });
  };

  const setBand = (index: number, db: number) => {
    const next = [...equalizer.bandsDb];
    next[index] = db;
    onUpdateEqualizer({ preset: 'Personalizado', bandsDb: next });
  };

  return (
    <div className="p-6 max-w-5xl mx-auto flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--text-primary)] tracking-tight">
            Ecualizador
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            10 bandas, refuerzo de graves, efecto espacial y visualizador opcional de bajo consumo.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              onUpdateEqualizer({
                preset: 'Normal',
                bandsDb: [...EQ_PRESETS.Normal],
                bassBoost: 0,
                spatialEffect: 0,
              })
            }
            className="h-9 px-3 rounded-md border border-[var(--surface-border)] bg-[var(--surface-elevated)] hover:bg-[var(--surface-hover)] text-xs font-medium text-[var(--text-primary)] flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw size={14} />
            Restablecer
          </button>

          <button
            type="button"
            onClick={() => onUpdateEqualizer({ enabled: !equalizer.enabled })}
            className={`h-9 px-4 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
              equalizer.enabled
                ? 'text-white'
                : 'border border-[var(--surface-border)] bg-[var(--surface-elevated)] text-[var(--text-secondary)]'
            }`}
            style={equalizer.enabled ? { backgroundColor: accent.primary } : undefined}
          >
            {equalizer.enabled ? 'Activo' : 'Desactivado'}
          </button>
        </div>
      </div>

      {/* Presets */}
      <div className="flex flex-wrap gap-1.5">
        {Object.keys(EQ_PRESETS).map((presetName) => {
          const active = equalizer.preset === presetName;
          return (
            <button
              key={presetName}
              type="button"
              onClick={() => applyPreset(presetName)}
              className={`h-8 px-3 rounded-md border text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? 'border-[var(--aureo-accent)] bg-[var(--aureo-accent-tint)] text-[var(--text-primary)]'
                  : 'border-[var(--surface-border)] bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {presetName}
            </button>
          );
        })}
      </div>

      {/* 10-band EQ + rotary effects */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_240px] gap-4">
        <section className="rounded-lg border border-[var(--surface-border)] bg-[var(--surface-elevated)] p-5 overflow-x-auto">
          <div className="grid grid-cols-10 gap-2 min-w-[520px]">
            {EQ_FREQUENCIES.map((freq, idx) => {
              const db = equalizer.bandsDb[idx] ?? 0;
              return (
                <div key={freq} className="flex flex-col items-center gap-3">
                  <span className="text-[11px] tabular-nums text-[var(--text-secondary)]">
                    {db > 0 ? `+${db}` : db} dB
                  </span>
                  <div className="h-44 flex items-center justify-center">
                    <input
                      type="range"
                      min={-12}
                      max={12}
                      step={0.5}
                      value={db}
                      disabled={!equalizer.enabled}
                      onChange={(e) => setBand(idx, Number(e.target.value))}
                      aria-label={`Banda ${freq} Hz`}
                      className="aureo-range w-36 -rotate-90 origin-center disabled:opacity-40"
                    />
                  </div>
                  <span className="text-xs font-mono text-[var(--text-muted)]">
                    {freq}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-lg border border-[var(--surface-border)] bg-[var(--surface-elevated)] p-5 flex flex-row lg:flex-col items-center justify-around gap-5">
          <RotaryKnob
            label="Refuerzo de graves"
            value={equalizer.bassBoost}
            accentPrimary={accent.primary}
            disabled={!equalizer.enabled}
            onChange={(bassBoost) => onUpdateEqualizer({ bassBoost })}
          />
          <RotaryKnob
            label="Efecto espacial 3D"
            value={equalizer.spatialEffect}
            accentPrimary={accent.primary}
            disabled={!equalizer.enabled}
            onChange={(spatialEffect) => onUpdateEqualizer({ spatialEffect })}
          />
        </section>
      </div>

      {/* Visualizer panel */}
      <section className="rounded-lg border border-[var(--surface-border)] bg-[var(--surface-elevated)] p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-sm font-semibold text-[var(--text-primary)]">
              Visualizador de audio
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Frecuencia limitada para reducir carga en Intel HD 620. Se detiene automáticamente al pausar o desactivarlo.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={settings.visualizerFpsCap}
              onChange={(e) =>
                onUpdateSettings({ visualizerFpsCap: Number(e.target.value) as 20 | 30 })
              }
              aria-label="Límite de FPS del visualizador"
              className="h-8 px-2.5 rounded-md border border-[var(--surface-border)] bg-[var(--surface-frame)] text-xs text-[var(--text-primary)]"
            >
              <option value={20}>20 FPS (ahorro)</option>
              <option value={30}>30 FPS (equilibrado)</option>
            </select>

            <button
              type="button"
              onClick={() =>
                onUpdateSettings({ visualizerEnabled: !settings.visualizerEnabled })
              }
              className={`h-8 px-3 rounded-md border text-xs font-medium cursor-pointer ${
                settings.visualizerEnabled
                  ? 'border-[var(--aureo-accent)] bg-[var(--aureo-accent-tint)] text-[var(--text-primary)]'
                  : 'border-[var(--surface-border)] bg-[var(--surface-frame)] text-[var(--text-secondary)]'
              }`}
            >
              {settings.visualizerEnabled ? 'Activado' : 'Desactivado'}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {VISUALIZER_MODES.map((m) => {
            const active = settings.visualizerMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onUpdateSettings({ visualizerMode: m.id })}
                className={`h-7 px-2.5 rounded border text-xs font-medium cursor-pointer ${
                  active
                    ? 'border-[var(--aureo-accent)] bg-[var(--aureo-accent-tint)] text-[var(--text-primary)]'
                    : 'border-[var(--surface-border)] bg-[var(--surface-frame)] text-[var(--text-secondary)]'
                }`}
              >
                {m.label}
              </button>
            );
          })}
        </div>

        <div className="rounded-md border border-[var(--surface-border)] bg-[var(--surface-frame)] p-3">
          <VisualizerCanvas
            mode={settings.visualizerMode}
            isPlaying={isPlaying}
            enabled={settings.visualizerEnabled}
            accentPrimary={accent.primary}
            accentSecondary={accent.secondary}
            fpsCap={settings.visualizerFpsCap}
            height={110}
            frameRef={frameRef}
          />
        </div>
      </section>
    </div>
  );
}
