import { ListOrdered, MessageSquareText, Trash2, X } from 'lucide-react';
import React from 'react';
import { formatTime } from '../../constants/presets';
import { LyricLine, QueueItem, RightPanelTab } from '../../types';
import { CoverArt } from '../common/CoverArt';

interface RightPanelProps {
  open: boolean;
  tab: RightPanelTab;
  onChangeTab: (tab: RightPanelTab) => void;
  onClose: () => void;
  queue: QueueItem[];
  queueIndex: number;
  lyrics: LyricLine[];
  positionMs: number;
  lyricsKaraoke: boolean;
  lyricsFontScale: number;
  onJumpToQueueIndex: (index: number) => void;
  onRemoveFromQueue: (index: number) => void;
  onClearQueue: () => void;
  onSeekToMs: (ms: number) => void;
}

export function RightPanel({
  open,
  tab,
  onChangeTab,
  onClose,
  queue,
  queueIndex,
  lyrics,
  positionMs,
  lyricsKaraoke,
  lyricsFontScale,
  onJumpToQueueIndex,
  onRemoveFromQueue,
  onClearQueue,
  onSeekToMs,
}: RightPanelProps) {
  if (!open) return null;

  let activeLyricIndex = -1;
  for (let i = 0; i < lyrics.length; i++) {
    if (positionMs >= lyrics[i].timeMs) activeLyricIndex = i;
    else break;
  }

  return (
    <aside className="w-80 h-full flex flex-col bg-[var(--surface-frame)] border-l border-[var(--surface-border)] shrink-0">
      <div className="h-14 px-3 flex items-center justify-between gap-2 border-b border-[var(--surface-border)] shrink-0">
        <div className="flex items-center gap-1 bg-[var(--surface-elevated)] p-0.5 rounded-md border border-[var(--surface-border)]">
          <button
            type="button"
            onClick={() => onChangeTab('queue')}
            className={`px-2.5 h-7 rounded text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
              tab === 'queue'
                ? 'bg-[var(--surface-active)] text-[var(--text-primary)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <ListOrdered size={13} />
            Cola
          </button>
          <button
            type="button"
            onClick={() => onChangeTab('lyrics')}
            className={`px-2.5 h-7 rounded text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
              tab === 'lyrics'
                ? 'bg-[var(--surface-active)] text-[var(--text-primary)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <MessageSquareText size={13} />
            Letras
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar panel derecho"
          className="p-1.5 rounded text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] cursor-pointer"
        >
          <X size={16} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto aureo-scroll p-3">
        {tab === 'queue' ? (
          queue.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-4 py-12">
              <ListOrdered size={26} className="text-[var(--text-muted)] mb-3" />
              <p className="text-sm font-medium text-[var(--text-primary)]">
                La cola está vacía
              </p>
              <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                Las pistas que selecciones aparecerán aquí en orden de reproducción.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between px-1 pb-1">
                <span className="text-xs text-[var(--text-muted)] tabular-nums">
                  {queue.length} elemento(s)
                </span>
                <button
                  type="button"
                  onClick={onClearQueue}
                  className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 size={12} />
                  Vaciar
                </button>
              </div>
              {queue.map((item, idx) => {
                const isCurrent = idx === queueIndex;
                return (
                  <div
                    key={`${item.id}-${idx}`}
                    className={`group flex items-center gap-2.5 p-2 rounded-md border transition-colors ${
                      isCurrent
                        ? 'border-[var(--aureo-accent)] bg-[var(--aureo-accent-tint)]'
                        : 'border-transparent hover:bg-[var(--surface-hover)]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onJumpToQueueIndex(idx)}
                      className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <CoverArt src={item.coverUrl} alt={item.title} size="xs" kind={item.kind} />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-medium text-[var(--text-primary)] truncate">
                          {item.title}
                        </div>
                        <div className="text-[11px] text-[var(--text-secondary)] truncate">
                          {item.subtitle}
                        </div>
                      </div>
                      <span className="text-[11px] tabular-nums text-[var(--text-muted)] shrink-0">
                        {formatTime(item.durationMs)}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveFromQueue(idx)}
                      aria-label={`Quitar ${item.title} de la cola`}
                      className="p-1 rounded text-[var(--text-muted)] opacity-0 group-hover:opacity-100 hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <X size={13} />
                    </button>
                  </div>
                );
              })}
            </div>
          )
        ) : lyrics.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-4 py-12">
            <MessageSquareText size={26} className="text-[var(--text-muted)] mb-3" />
            <p className="text-sm font-medium text-[var(--text-primary)]">
              Sin letras disponibles
            </p>
            <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
              Compatible con archivos .lrc adyacentes (con karaoke por palabra) y etiquetas ID3 SYLT/USLT cuando el lector nativo esté conectado.
            </p>
          </div>
        ) : (
          <div
            className="flex flex-col gap-3 py-2"
            style={{ fontSize: `${Math.round(14 * lyricsFontScale)}px` }}
          >
            {lyrics.map((line, idx) => {
              const isCurrent = idx === activeLyricIndex;
              return (
                <button
                  key={`${line.timeMs}-${idx}`}
                  type="button"
                  onClick={() => onSeekToMs(line.timeMs)}
                  className={`text-left px-2 py-1 rounded transition-colors cursor-pointer leading-snug ${
                    isCurrent
                      ? 'font-semibold text-[var(--text-primary)] bg-[var(--surface-elevated)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
                  }`}
                >
                  {isCurrent && lyricsKaraoke && line.words && line.words.length > 0 ? (
                    line.words.map((word, wIdx) => {
                      const activeWord = positionMs >= word.startMs;
                      return (
                        <span
                          key={`${word.startMs}-${wIdx}`}
                          style={
                            activeWord ? { color: 'var(--aureo-accent)' } : undefined
                          }
                        >
                          {word.text}
                        </span>
                      );
                    })
                  ) : (
                    line.text
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
}
