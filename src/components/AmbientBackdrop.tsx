import { useEffect, useState } from 'react';
import { extractAmbientPalette, type AmbientColors } from '../utils/gameCalculations';

interface AmbientBackdropProps {
  sourceImageUrl?: string;
}

export function AmbientBackdrop({ sourceImageUrl }: AmbientBackdropProps) {
  const [palette, setPalette] = useState<AmbientColors>({
    primary: 'rgba(184, 134, 68, 0.14)',
    secondary: 'rgba(72, 88, 106, 0.11)',
  });

  useEffect(() => {
    let active = true;
    if (!sourceImageUrl) return;
    void extractAmbientPalette(sourceImageUrl).then((colors) => {
      if (active) setPalette(colors);
    });
    return () => {
      active = false;
    };
  }, [sourceImageUrl]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#0A0B0E]"
    >
      <div
        className="ambient-drift absolute -top-[18%] -left-[10%] h-[58vh] w-[58vw] rounded-full blur-[110px] transition-colors duration-1000"
        style={{ background: `radial-gradient(circle, ${palette.primary} 0%, transparent 72%)` }}
      />
      <div
        className="ambient-drift absolute top-[24%] -right-[12%] h-[52vh] w-[52vw] rounded-full blur-[120px] transition-colors duration-1000"
        style={{
          background: `radial-gradient(circle, ${palette.secondary} 0%, transparent 74%)`,
          animationDelay: '-9s',
        }}
      />
      <div
        className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage:
            'radial-gradient(rgba(242, 240, 235, 0.75) 0.5px, transparent 0.5px)',
          backgroundSize: '24px 24px',
        }}
      />
    </div>
  );
}
