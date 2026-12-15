import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { Star } from 'lucide-react';
import type { GameEntry } from '../types/game';
import { getDisplayPlatform } from '../utils/gameCalculations';
import { useMotionPreferences } from '../hooks/useMotionPreferences';
import { CoverArtwork } from './CoverArtwork';
import { RatingRing } from './RatingRing';

interface GameCardProps {
  game: GameEntry;
  previewOnly?: boolean;
}

export function GameCard({ game, previewOnly = false }: GameCardProps) {
  const { allowTilt, prefersReducedMotion } = useMotionPreferences();
  const cardRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0, glareX: 50, glareY: 50, active: false });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!allowTilt || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    setTilt({
      rotateX: (0.5 - y) * 9,
      rotateY: (x - 0.5) * 9,
      glareX: x * 100,
      glareY: y * 100,
      active: true,
    });
  };

  const handleMouseLeave = () => {
    if (!allowTilt) return;
    setTilt({ rotateX: 0, rotateY: 0, glareX: 50, glareY: 50, active: false });
  };

  const platformLabel = getDisplayPlatform(game);

  const cardInner = (
    <motion.article
      ref={cardRef}
      layout={!prefersReducedMotion && !previewOnly}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      animate={
        allowTilt
          ? {
              rotateX: tilt.rotateX,
              rotateY: tilt.rotateY,
              y: tilt.active ? -4 : 0,
            }
          : undefined
      }
      transition={{ type: 'spring', stiffness: 280, damping: 24, mass: 0.6 }}
      style={{ transformPerspective: 900, transformStyle: 'preserve-3d' }}
      className="group relative flex flex-col gap-3 rounded-xl focus-within:ring-2 focus-within:ring-[#D4AF6A] focus-within:ring-offset-4 focus-within:ring-offset-[#0A0B0E]"
    >
      {/* Sharp 3:4 Portrait Cover Frame — no blur, no dark wash over artwork */}
      <motion.div
        layoutId={previewOnly ? undefined : `cover-${game.id}`}
        className="relative overflow-hidden rounded-xl border border-white/[0.09] shadow-[0_14px_34px_-14px_rgba(0,0,0,0.8)] transition-shadow duration-300 group-hover:border-[#D4AF6A]/45 group-hover:shadow-[0_22px_44px_-14px_rgba(0,0,0,0.92)]"
      >
        <CoverArtwork
          src={game.coverUrl}
          alt={`${game.title} cover artwork`}
          title={game.title}
          subtitle={`${platformLabel} · ${game.releaseYear}`}
          aspect="portrait"
          className="group-hover:[&_img]:scale-[1.03]"
        />

        {/* Subtle cursor-tracking light reflection */}
        {allowTilt && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 transition-opacity duration-200"
            style={{
              opacity: tilt.active ? 1 : 0,
              background: `radial-gradient(circle at ${tilt.glareX}% ${tilt.glareY}%, rgba(255, 248, 232, 0.16) 0%, transparent 56%)`,
            }}
          />
        )}

        {/* Corner Rating Ring */}
        <div className="absolute right-2.5 bottom-2.5">
          <RatingRing rating={game.rating} size="sm" />
        </div>

        {/* Subtle Favourite Marker */}
        {game.isFavorite && (
          <div
            className="absolute top-2.5 right-2.5 flex h-7 w-7 items-center justify-center rounded-full bg-[#0A0B0E]/75 backdrop-blur-sm border border-[#D4AF6A]/40 text-[#D4AF6A]"
            title="Favourite game"
          >
            <Star className="h-3.5 w-3.5 fill-[#D4AF6A]" aria-hidden="true" />
          </div>
        )}
      </motion.div>

      {/* Clean Editorial Metadata (Zero Pills) */}
      <div className="space-y-1 px-0.5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-display text-[17px] font-medium leading-snug text-[#F2F0EB] transition-colors group-hover:text-[#E4C88E] line-clamp-1">
            {game.title || 'Untitled Game'}
          </h3>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-[#9BA3B0] truncate">
          <span className="truncate">{game.status}</span>
          <span aria-hidden="true" className="text-white/25">
            ·
          </span>
          <span className="truncate">{platformLabel}</span>
          {game.isSample && (
            <>
              <span aria-hidden="true" className="text-white/25">
                ·
              </span>
              <span className="text-[#D4AF6A]/85">Sample</span>
            </>
          )}
        </div>
      </div>
    </motion.article>
  );

  if (previewOnly) {
    return cardInner;
  }

  return (
    <Link
      to={`/games/${game.slug}`}
      className="block outline-none"
      aria-label={`Open ${game.title}${game.rating !== null ? `, rated ${game.rating} out of 10` : ''}`}
    >
      {cardInner}
    </Link>
  );
}
