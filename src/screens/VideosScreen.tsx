import { Film } from 'lucide-react';
import React from 'react';
import { CoverArt } from '../components/common/CoverArt';
import { EmptyState } from '../components/common/EmptyState';
import { formatFileSize, formatTime } from '../constants/presets';
import { VideoMediaItem } from '../types';

interface VideosScreenProps {
  videos: VideoMediaItem[];
  onPlayVideo: (video: VideoMediaItem) => void;
  onRequestScan: () => void;
}

export function VideosScreen({
  videos,
  onPlayVideo,
  onRequestScan,
}: VideosScreenProps) {
  return (
    <div className="p-6 max-w-6xl mx-auto flex flex-col gap-5">
      <div>
        <h1 className="font-display text-2xl font-bold text-[var(--text-primary)] tracking-tight">
          Vídeos
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-0.5 tabular-nums">
          {videos.length} vídeo(s) local(es)
        </p>
      </div>

      {videos.length === 0 ? (
        <EmptyState
          icon={<Film size={22} />}
          title="Sin vídeos locales"
          description="El soporte de vídeo nativo y las miniaturas en caché se conectarán en fases posteriores sobre GStreamer."
          actionLabel="Añadir carpeta"
          onAction={onRequestScan}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {videos.map((video) => (
            <button
              key={video.id}
              type="button"
              onClick={() => onPlayVideo(video)}
              className="rounded-lg border border-[var(--surface-border)] bg-[var(--surface-elevated)] hover:bg-[var(--surface-hover)] overflow-hidden text-left transition-colors cursor-pointer flex flex-col"
            >
              <div className="aspect-video w-full bg-[var(--surface-frame)] flex items-center justify-center overflow-hidden">
                <CoverArt
                  src={video.thumbnailUrl}
                  alt={video.title}
                  size="lg"
                  kind="video"
                  className="rounded-none border-0 h-full w-full"
                />
              </div>
              <div className="p-3 min-w-0">
                <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
                  {video.title}
                </div>
                <div className="text-xs text-[var(--text-secondary)] mt-1 flex items-center justify-between gap-2 tabular-nums">
                  <span className="truncate">{video.folder}</span>
                  <span className="shrink-0">
                    {video.durationMs !== null && video.durationMs > 0
                      ? formatTime(video.durationMs)
                      : '—'}
                  </span>
                </div>
                <div className="text-[11px] text-[var(--text-muted)] mt-1 tabular-nums">
                  {video.width && video.height ? `${video.width}×${video.height}` : '—'} ·{' '}
                  {formatFileSize(video.sizeBytes)}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
