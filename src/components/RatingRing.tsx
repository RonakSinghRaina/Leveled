import { motion } from 'motion/react';
import { useMotionPreferences } from '../hooks/useMotionPreferences';

interface RatingRingProps {
  rating: number | null;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP = {
  sm: { px: 42, stroke: 2.5, textClass: 'text-xs' },
  md: { px: 54, stroke: 3, textClass: 'text-sm' },
  lg: { px: 76, stroke: 3.5, textClass: 'text-xl' },
} as const;

export function RatingRing({ rating, size = 'md', className = '' }: RatingRingProps) {
  const { prefersReducedMotion } = useMotionPreferences();
  const { px, stroke, textClass } = SIZE_MAP[size];
  const radius = (px - stroke * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = rating !== null ? Math.min(1, Math.max(0, rating / 10)) : 0;
  const targetOffset = circumference * (1 - progress);

  const label =
    rating === null ? '—' : Number.isInteger(rating) ? `${rating}` : rating.toFixed(1);

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center rounded-full bg-[#0A0B0E]/80 backdrop-blur-sm ${className}`}
      style={{ width: px, height: px }}
      aria-label={rating !== null ? `Rated ${rating} out of 10` : 'Not yet rated'}
    >
      <svg
        width={px}
        height={px}
        viewBox={`0 0 ${px} ${px}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={px / 2}
          cy={px / 2}
          r={radius}
          fill="none"
          stroke="rgba(255, 255, 255, 0.1)"
          strokeWidth={stroke}
        />
        {rating !== null && (
          <motion.circle
            cx={px / 2}
            cy={px / 2}
            r={radius}
            fill="none"
            stroke="#D4AF6A"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={
              prefersReducedMotion
                ? { strokeDashoffset: targetOffset }
                : { strokeDashoffset: circumference }
            }
            animate={{ strokeDashoffset: targetOffset }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { duration: 0.75, ease: [0.16, 1, 0.3, 1] }
            }
          />
        )}
      </svg>
      <span
        className={`absolute font-mono font-semibold tabular-nums tracking-tight ${
          rating !== null ? 'text-[#F2F0EB]' : 'text-[#697282]'
        } ${textClass}`}
      >
        {label}
      </span>
    </div>
  );
}
