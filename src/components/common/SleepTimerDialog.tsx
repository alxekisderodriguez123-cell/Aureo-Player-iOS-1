import { Clock, X } from 'lucide-react';
import React from 'react';
import { formatTime } from '../../constants/presets';

interface SleepTimerDialogProps {
  open: boolean;
  active: boolean;
  remainingSeconds: number;
  onSelectMinutes: (minutes: number) => void;
  onClose: () => void;
}

const PRESET_MINUTES = [10, 15, 30, 45, 60];

export function SleepTimerDialog({
  open,
  active,
  remainingSeconds,
  onSelectMinutes,
  onClose,
}: SleepTimerDialogProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Temporizador de apagado"
        className="w-full max-w-sm rounded-xl border border-[var(--surface-border)] bg-[var(--surface-elevated)] p-5 flex flex-col gap-4"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Clock size={17} style={{ color: 'var(--aureo-accent)' }} />
            <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
              Temporizador de apagado
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar temporizador"
            className="p-1 rounded text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {active && (
          <div className="px-3 py-2 rounded-lg border border-[var(--aureo-accent-border)] bg-[var(--aureo-accent-tint)] text-xs text-[var(--text-primary)] flex items-center justify-between">
            <span>Tiempo restante</span>
            <span className="font-mono font-semibold tabular-nums">
              {formatTime(remainingSeconds * 1000)}
            </span>
          </div>
        )}

        <div className="flex flex-col gap-1.5">
          {PRESET_MINUTES.map((mins) => (
            <button
              key={mins}
              type="button"
              onClick={() => {
                onSelectMinutes(mins);
                onClose();
              }}
              className="w-full h-10 px-3.5 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-frame)] hover:bg-[var(--surface-hover)] text-left text-sm font-medium text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              {mins} minutos
            </button>
          ))}
        </div>

        <div className="flex items-center justify-end gap-2 pt-1">
          {active && (
            <button
              type="button"
              onClick={() => {
                onSelectMinutes(0);
                onClose();
              }}
              className="h-8 px-3 rounded-md border border-[var(--surface-border)] text-xs font-medium text-rose-400 hover:bg-[var(--surface-hover)] cursor-pointer"
            >
              Desactivar
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="h-8 px-3.5 rounded-md bg-[var(--surface-active)] text-xs font-medium text-[var(--text-primary)] hover:opacity-90 cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
