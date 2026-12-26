import React, { useRef } from 'react';

interface RotaryKnobProps {
  label: string;
  value: number; // 0..100
  accentPrimary: string;
  onChange: (value: number) => void;
  disabled?: boolean;
}

export function RotaryKnob({
  label,
  value,
  accentPrimary,
  onChange,
  disabled = false,
}: RotaryKnobProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  const updateFromPointer = (clientX: number, clientY: number) => {
    if (disabled) return;
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let deg = (Math.atan2(clientY - cy, clientX - cx) * 180) / Math.PI;
    deg = (deg + 450) % 360;
    let norm = 0;
    if (deg >= 225) norm = (deg - 225) / 270;
    else if (deg <= 135) norm = (deg + 135) / 270;
    else norm = deg < 180 ? 1 : 0;
    onChange(Math.round(Math.max(0, Math.min(1, norm)) * 100));
  };

  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const arcLength = circumference * 0.75;
  const activeLength = arcLength * (value / 100);
  const angleRad = ((135 + 270 * (value / 100)) * Math.PI) / 180;
  const dotX = 50 + 21 * Math.cos(angleRad);
  const dotY = 50 + 21 * Math.sin(angleRad);

  return (
    <div className="flex flex-col items-center gap-2 select-none">
      <div
        ref={containerRef}
        onPointerDown={(e) => {
          if (disabled) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          updateFromPointer(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (disabled || e.buttons !== 1) return;
          updateFromPointer(e.clientX, e.clientY);
        }}
        role="slider"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
        aria-disabled={disabled}
        tabIndex={disabled ? -1 : 0}
        onKeyDown={(e) => {
          if (disabled) return;
          if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
            e.preventDefault();
            onChange(Math.min(100, value + 5));
          } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
            e.preventDefault();
            onChange(Math.max(0, value - 5));
          }
        }}
        className={`relative w-22 h-22 rounded-full focus-visible:outline-2 focus-visible:outline-[var(--aureo-accent)] ${
          disabled ? 'opacity-45 cursor-not-allowed' : 'cursor-pointer touch-none'
        }`}
      >
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke="var(--surface-active)"
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={`${arcLength} ${circumference}`}
            transform="rotate(135 50 50)"
          />
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke={accentPrimary}
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={`${activeLength} ${circumference}`}
            transform="rotate(135 50 50)"
          />
          <circle
            cx="50"
            cy="50"
            r="28"
            fill="var(--surface-hover)"
            stroke="var(--surface-border)"
            strokeWidth="1.5"
          />
          <circle cx={dotX} cy={dotY} r="3" fill={accentPrimary} />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center text-xs font-semibold tabular-nums text-[var(--text-primary)] pointer-events-none">
          {value}%
        </span>
      </div>
      <span className="text-xs font-medium text-[var(--text-secondary)]">{label}</span>
    </div>
  );
}
