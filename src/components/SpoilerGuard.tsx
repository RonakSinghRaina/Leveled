import React, { useState } from 'react';
import { Eye, EyeOff, ShieldAlert } from 'lucide-react';

interface SpoilerGuardProps {
  isSpoiler?: boolean;
  label?: string;
  children: React.ReactNode;
}

export function SpoilerGuard({
  isSpoiler = false,
  label = 'This section contains story spoilers',
  children,
}: SpoilerGuardProps) {
  const [revealed, setRevealed] = useState(false);

  if (!isSpoiler) {
    return <>{children}</>;
  }

  if (!revealed) {
    return (
      <div className="rounded-xl border border-[#D4AF6A]/25 bg-[#12151C]/85 px-5 py-6 text-center space-y-3">
        <div className="inline-flex items-center gap-2 text-xs font-medium text-[#D4AF6A]">
          <ShieldAlert className="h-4 w-4" aria-hidden="true" />
          <span>Spoiler Protection</span>
        </div>
        <p className="text-sm text-[#9BA3B0] max-w-md mx-auto">{label}</p>
        <button
          type="button"
          onClick={() => setRevealed(true)}
          className="inline-flex items-center gap-2 rounded-lg border border-white/12 bg-white/[0.04] px-4 py-2 text-xs font-medium text-[#F2F0EB] hover:border-[#D4AF6A]/50 hover:text-[#D4AF6A] transition-colors cursor-pointer"
        >
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Reveal Spoilers</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] pb-2">
        <span className="inline-flex items-center gap-1.5 text-xs text-[#D4AF6A]">
          <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Spoiler Revealed</span>
        </span>
        <button
          type="button"
          onClick={() => setRevealed(false)}
          className="inline-flex items-center gap-1.5 text-xs text-[#9BA3B0] hover:text-[#F2F0EB] transition-colors cursor-pointer"
        >
          <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Hide</span>
        </button>
      </div>
      {children}
    </div>
  );
}
