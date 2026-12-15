import { useEffect, useState } from 'react';

interface CoverArtworkProps {
  src?: string;
  alt: string;
  title: string;
  subtitle?: string;
  aspect?: 'portrait' | 'banner' | 'screenshot';
  className?: string;
  priority?: boolean;
}

export function CoverArtwork({
  src,
  alt,
  title,
  subtitle,
  aspect = 'portrait',
  className = '',
  priority = false,
}: CoverArtworkProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const aspectClass =
    aspect === 'banner'
      ? 'aspect-[16/9]'
      : aspect === 'screenshot'
        ? 'aspect-[16/10]'
        : 'aspect-[3/4]';

  const hasValidSrc = Boolean(src && src.trim() && !failed);

  return (
    <div
      className={`relative overflow-hidden bg-[#12151C] ${aspectClass} ${className}`}
    >
      {hasValidSrc ? (
        <img
          src={src}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover object-center transition-transform duration-500 ease-out"
        />
      ) : (
        <div className="flex h-full w-full flex-col justify-between bg-gradient-to-br from-[#191D26] via-[#12151C] to-[#0D0F14] p-5 border border-white/[0.06]">
          <div className="flex items-center justify-between">
            <span className="h-px w-8 bg-[#D4AF6A]/60" />
            <span className="font-mono text-[10px] tracking-[0.2em] text-[#9BA3B0] uppercase">
              Archive
            </span>
          </div>
          <div className="space-y-1.5">
            <p className="font-display text-lg leading-snug text-[#F2F0EB] line-clamp-3">
              {title || 'Untitled Entry'}
            </p>
            {subtitle && (
              <p className="text-xs text-[#9BA3B0] truncate">{subtitle}</p>
            )}
          </div>
          <div className="h-px w-full bg-gradient-to-r from-[#D4AF6A]/40 via-white/10 to-transparent" />
        </div>
      )}
    </div>
  );
}
