import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import { useGames } from '../context/GamesContext';
import {
  computeRankings,
  formatDateReadable,
  getDisplayPlatform,
} from '../utils/gameCalculations';
import { CoverArtwork } from '../components/CoverArtwork';
import { RatingRing } from '../components/RatingRing';

export function RankingsPage() {
  const { games, loading, dbError } = useGames();
  const [showComplete, setShowComplete] = useState(false);

  useEffect(() => {
    document.title = 'Rankings — Leveled';
  }, []);

  const rankedGames = useMemo(() => computeRankings(games), [games]);
  const unratedCount = useMemo(
    () => games.filter((g) => g.rating === null).length,
    [games]
  );

  const topTen = useMemo(() => rankedGames.slice(0, 10), [rankedGames]);
  const beyondTopTen = useMemo(() => rankedGames.slice(10), [rankedGames]);

  return (
    <div className="mx-auto max-w-5xl px-4 pt-8 pb-20 sm:px-6 lg:px-8 space-y-10">
      <header className="space-y-3 border-b border-white/[0.08] pb-8">
        <p className="font-mono text-xs tracking-[0.18em] text-[#D4AF6A] uppercase">
          Curated Order
        </p>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <h1 className="font-display text-3xl sm:text-5xl font-medium tracking-tight text-[#F2F0EB]">
              Personal Rankings
            </h1>
            <p className="text-sm sm:text-base text-[#9BA3B0] max-w-xl leading-relaxed">
              Every rated game ordered by personal score. Identical scores share the exact same rank; unrated games are excluded.
            </p>
          </div>
          {!loading && (
            <p className="text-xs font-mono tabular-nums text-[#9BA3B0]">
              {rankedGames.length} rated{unratedCount > 0 ? ` · ${unratedCount} unrated excluded` : ''}
            </p>
          )}
        </div>
      </header>

      {dbError ? (
        <div className="glass-panel rounded-2xl p-8 text-center text-sm text-[#9BA3B0]">
          {dbError}
        </div>
      ) : loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl bg-[#131720]" />
          ))}
        </div>
      ) : rankedGames.length === 0 ? (
        <div className="glass-panel rounded-2xl px-6 py-16 text-center space-y-3">
          <h2 className="font-display text-2xl text-[#F2F0EB]">No rated games yet</h2>
          <p className="text-sm text-[#9BA3B0] max-w-md mx-auto">
            Games appear in your rankings as soon as they receive an overall rating out of 10.
          </p>
        </div>
      ) : (
        <div className="space-y-10">
          {/* Top 10 Section */}
          <section aria-label="Top 10 highest-rated games" className="space-y-5">
            <div className="flex items-baseline justify-between">
              <h2 className="font-display text-xl sm:text-2xl font-medium text-[#F2F0EB]">
                Top 10 Highest-Rated
              </h2>
              <span className="font-mono text-xs text-[#697282] tabular-nums">
                Showing {topTen.length} of {rankedGames.length}
              </span>
            </div>

            <ol className="space-y-3">
              {topTen.map(({ game, rank, isTied }) => (
                <li key={game.id}>
                  <Link
                    to={`/games/${game.slug}`}
                    className="group glass-panel flex items-center gap-4 rounded-2xl p-3.5 sm:gap-6 sm:p-5 transition-colors hover:border-[#D4AF6A]/45"
                  >
                    {/* Editorial Rank Numeral */}
                    <div className="w-12 sm:w-16 shrink-0 text-center">
                      <span
                        className={`block font-display text-2xl sm:text-4xl font-medium tabular-nums leading-none ${
                          rank === 1 ? 'text-[#D4AF6A]' : 'text-[#F2F0EB]/80 group-hover:text-[#E4C88E]'
                        }`}
                      >
                        {String(rank).padStart(2, '0')}
                      </span>
                      {isTied && (
                        <span className="mt-1 block font-mono text-[10px] tracking-wider text-[#9BA3B0] uppercase">
                          Tied
                        </span>
                      )}
                    </div>

                    {/* Sharp Portrait Cover */}
                    <div className="w-14 sm:w-[72px] shrink-0 overflow-hidden rounded-lg border border-white/10 shadow-lg">
                      <CoverArtwork
                        src={game.coverUrl}
                        alt={`${game.title} cover artwork`}
                        title={game.title}
                        aspect="portrait"
                        className="group-hover:[&_img]:scale-[1.04]"
                      />
                    </div>

                    {/* Game Details */}
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-center gap-2">
                        <h3 className="font-display text-lg sm:text-2xl font-medium text-[#F2F0EB] group-hover:text-[#E4C88E] transition-colors truncate">
                          {game.title}
                        </h3>
                        {game.isFavorite && (
                          <Star
                            className="h-4 w-4 shrink-0 fill-[#D4AF6A] text-[#D4AF6A]"
                            aria-label="Favourite"
                          />
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs sm:text-sm text-[#9BA3B0]">
                        <span>{getDisplayPlatform(game)}</span>
                        <span aria-hidden="true" className="text-white/25">
                          ·
                        </span>
                        <span>{game.status}</span>
                        <span aria-hidden="true" className="text-white/25 hidden sm:inline">
                          ·
                        </span>
                        <span className="font-mono tabular-nums hidden sm:inline">
                          {game.releaseYear}
                        </span>
                        {game.dateFinished && (
                          <>
                            <span aria-hidden="true" className="text-white/25 hidden md:inline">
                              ·
                            </span>
                            <span className="hidden md:inline">
                              Finished {formatDateReadable(game.dateFinished)}
                            </span>
                          </>
                        )}
                        {game.isSample && (
                          <>
                            <span aria-hidden="true" className="text-white/25">
                              ·
                            </span>
                            <span className="text-[#D4AF6A]/90">Sample</span>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Animated Rating Ring */}
                    <RatingRing rating={game.rating} size="md" />
                  </Link>
                </li>
              ))}
            </ol>
          </section>

          {/* Complete Ranking Beyond Top 10 */}
          {beyondTopTen.length > 0 && (
            <section aria-label="Complete ranking beyond Top 10" className="space-y-5">
              <div className="flex items-center justify-between border-t border-white/[0.08] pt-8">
                <div>
                  <h2 className="font-display text-xl sm:text-2xl font-medium text-[#F2F0EB]">
                    Complete Ranking
                  </h2>
                  <p className="text-xs text-[#9BA3B0]">
                    {beyondTopTen.length} additional rated{' '}
                    {beyondTopTen.length === 1 ? 'title' : 'titles'} ranked below Top 10
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowComplete((v) => !v)}
                  className="rounded-lg border border-white/12 px-4 py-2 text-xs font-medium text-[#F2F0EB] hover:border-[#D4AF6A]/50 hover:text-[#D4AF6A] transition-colors cursor-pointer"
                >
                  {showComplete ? 'Collapse List' : `Show All ${rankedGames.length} Games`}
                </button>
              </div>

              {showComplete && (
                <ol className="divide-y divide-white/[0.07] rounded-2xl glass-panel overflow-hidden">
                  {beyondTopTen.map(({ game, rank, isTied }) => (
                    <li key={game.id}>
                      <Link
                        to={`/games/${game.slug}`}
                        className="group flex items-center gap-4 px-4 py-3.5 sm:px-6 hover:bg-white/[0.03] transition-colors"
                      >
                        <div className="w-11 shrink-0 text-center font-mono text-sm tabular-nums text-[#9BA3B0]">
                          <span>#{rank}</span>
                          {isTied && (
                            <span className="block text-[10px] text-[#697282]">Tied</span>
                          )}
                        </div>
                        <div className="w-11 shrink-0 overflow-hidden rounded-md border border-white/10">
                          <CoverArtwork
                            src={game.coverUrl}
                            alt={`${game.title} cover artwork`}
                            title={game.title}
                            aspect="portrait"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-display text-base font-medium text-[#F2F0EB] group-hover:text-[#E4C88E] truncate">
                            {game.title}
                          </p>
                          <p className="text-xs text-[#9BA3B0] truncate">
                            {getDisplayPlatform(game)} · {game.status}
                          </p>
                        </div>
                        <RatingRing rating={game.rating} size="sm" />
                      </Link>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}
