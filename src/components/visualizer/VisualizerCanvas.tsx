import React, { useEffect, useRef } from 'react';
import { VisualizerFrame, VisualizerMode } from '../../types';

interface VisualizerCanvasProps {
  mode: VisualizerMode;
  isPlaying: boolean;
  enabled: boolean;
  accentPrimary: string;
  accentSecondary: string;
  fpsCap?: 20 | 30;
  height?: number;
  frameRef: React.MutableRefObject<VisualizerFrame | null>;
}

const EMPTY_SPECTRUM = new Array<number>(32).fill(0);
const EMPTY_WAVEFORM = new Array<number>(64).fill(0);

export function VisualizerCanvas({
  mode,
  isPlaying,
  enabled,
  accentPrimary,
  accentSecondary,
  fpsCap = 30,
  height = 80,
  frameRef,
}: VisualizerCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const minFrameMs = 1000 / Math.max(10, Math.min(30, fpsCap));
    let lastDraw = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return false;
      const targetW = Math.floor(rect.width * dpr);
      const targetH = Math.floor(rect.height * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      return true;
    };

    const draw = () => {
      if (!resize()) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      if (!enabled) {
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1.5 * dpr;
        ctx.beginPath();
        ctx.moveTo(0, h / 2);
        ctx.lineTo(w, h / 2);
        ctx.stroke();
        return;
      }

      const frame = frameRef.current;
      const spectrum = isPlaying && frame ? frame.spectrum : EMPTY_SPECTRUM;
      const waveform = isPlaying && frame ? frame.waveform : EMPTY_WAVEFORM;

      if (mode === 'bars') {
        const count = 24;
        const slot = w / count;
        const barW = slot * 0.62;
        const gap = slot - barW;
        ctx.fillStyle = accentPrimary;
        for (let i = 0; i < count; i++) {
          const idx = Math.floor((i * spectrum.length) / count);
          const val = isPlaying ? Math.max(0.05, spectrum[idx] ?? 0) : 0.04;
          const barH = val * h * 0.88;
          ctx.fillRect(i * slot + gap / 2, h - barH, barW, barH);
        }
      } else if (mode === 'spectrum') {
        const count = spectrum.length;
        const slot = w / count;
        const barW = slot * 0.56;
        const gap = slot - barW;
        const midY = h * 0.5;
        ctx.fillStyle = accentPrimary;
        for (let i = 0; i < count; i++) {
          const val = isPlaying ? Math.max(0.05, spectrum[i] ?? 0) : 0.04;
          const barH = val * h * 0.82;
          ctx.fillRect(i * slot + gap / 2, midY - barH / 2, barW, barH);
        }
      } else if (mode === 'waveform') {
        ctx.strokeStyle = accentPrimary;
        ctx.lineWidth = 2 * dpr;
        ctx.beginPath();
        const step = w / (waveform.length - 1);
        for (let i = 0; i < waveform.length; i++) {
          const amp = isPlaying ? (waveform[i] ?? 0) : 0;
          const x = i * step;
          const y = h / 2 + amp * h * 0.4;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      } else if (mode === 'circular') {
        const cx = w / 2;
        const cy = h / 2;
        const baseR = Math.min(w, h) * 0.25;
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1.5 * dpr;
        ctx.beginPath();
        ctx.arc(cx, cy, baseR, 0, Math.PI * 2);
        ctx.stroke();

        const count = spectrum.length;
        ctx.lineWidth = 2.5 * dpr;
        for (let i = 0; i < count; i++) {
          const angle = (Math.PI * 2 * i) / count - Math.PI / 2;
          const val = isPlaying ? Math.max(0.05, spectrum[i] ?? 0) : 0.04;
          const len = val * Math.min(w, h) * 0.22;
          ctx.strokeStyle = i % 2 === 0 ? accentPrimary : accentSecondary;
          ctx.beginPath();
          ctx.moveTo(cx + baseR * Math.cos(angle), cy + baseR * Math.sin(angle));
          ctx.lineTo(
            cx + (baseR + len) * Math.cos(angle),
            cy + (baseR + len) * Math.sin(angle)
          );
          ctx.stroke();
        }
      } else {
        const midY = h / 2;
        const points = 32;
        const stepX = w / (points - 1);
        ctx.strokeStyle = accentPrimary;
        ctx.lineWidth = 2 * dpr;
        ctx.beginPath();
        for (let i = 0; i < points; i++) {
          const t = i / (points - 1);
          const env = Math.sin(t * Math.PI);
          const band = spectrum[Math.floor(t * (spectrum.length - 1))] ?? 0;
          const y = midY + Math.sin(t * Math.PI * 4) * band * h * 0.42 * env;
          if (i === 0) ctx.moveTo(i * stepX, y);
          else ctx.lineTo(i * stepX, y);
        }
        ctx.stroke();
      }
    };

    draw();
    if (!enabled || !isPlaying) {
      return;
    }

    let rafId = 0;
    const loop = (now: number) => {
      if (!document.hidden && now - lastDraw >= minFrameMs) {
        lastDraw = now;
        draw();
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [mode, isPlaying, enabled, accentPrimary, accentSecondary, fpsCap, frameRef]);

  return (
    <canvas
      ref={canvasRef}
      style={{ height: `${height}px` }}
      className="w-full block"
      aria-label="Visualizador de audio"
    />
  );
}
