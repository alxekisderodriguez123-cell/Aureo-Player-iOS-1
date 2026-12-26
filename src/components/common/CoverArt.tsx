import { Disc3, Film } from 'lucide-react';
import React, { useState } from 'react';

interface CoverArtProps {
  src: string | null | undefined;
  alt: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  kind?: 'audio' | 'video';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<CoverArtProps['size']>, string> = {
  xs: 'w-9 h-9 rounded',
  sm: 'w-11 h-11 rounded-md',
  md: 'w-14 h-14 rounded-md',
  lg: 'w-full aspect-square rounded-md',
  xl: 'w-44 h-44 rounded-lg',
};

const ICON_SIZES: Record<NonNullable<CoverArtProps['size']>, number> = {
  xs: 15,
  sm: 18,
  md: 20,
  lg: 28,
  xl: 42,
};

export const CoverArt = React.memo(function CoverArt({
  src,
  alt,
  size = 'sm',
  kind = 'audio',
  className = '',
}: CoverArtProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(src) && src !== failedSrc;

  return (
    <div
      className={`shrink-0 overflow-hidden border border-[var(--surface-border)] bg-[var(--surface-hover)] flex items-center justify-center ${SIZE_CLASSES[size]} ${className}`}
    >
      {showImage ? (
        <img
          src={src!}
          alt={alt}
          loading="lazy"
          decoding="async"
          onError={() => setFailedSrc(src ?? null)}
          className="w-full h-full object-cover block"
        />
      ) : kind === 'video' ? (
        <Film size={ICON_SIZES[size]} className="text-[var(--text-muted)]" />
      ) : (
        <Disc3 size={ICON_SIZES[size]} className="text-[var(--text-muted)]" />
      )}
    </div>
  );
});
