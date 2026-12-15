import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Search, Star } from 'lucide-react';
import { GAME_STATUSES } from '../types/game';
import { useGames } from '../context/GamesContext';
import {
  filterAndSortGames,
  formatDateReadable,
  getDisplayPlatform,
} from '../utils/gameCalculations';
import { CoverArtwork } from '../components/CoverArtwork';
import { RatingRing } from '../components/RatingRing';
import { SpoilerGuard } from '../components/SpoilerGuard';

export function JournalPage() {
  const { games, loading, dbError } = useGames();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  useEffect(() => {
    document.title = 'Journal — Leveled';
  }, []);

  const entries = useMemo(() => {
    return filterAndSortGames(games, {
      search,
      platform: 'All',
      genre: 'All',
      status: statusFilter,
      sortBy: 'finished-desc',
    });
  }, [games, search, statusFilter]);

  return (
    <div className="mx-auto max-w-5xl px-4 pt-8 pb-20 sm:px-6 lg:px-8 space-y-10">
      {/* Editorial Page Header */}
      <header className="space-y-4 border-b border-white/[0.08] pb-8">
        <div className="space-y-2">
          <p className="font-mono text-xs tracking-[0.18em] text-[#D4AF6A] uppercase">
            Personal Gaming Diary
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-medium tracking-tight text-[#F2F0EB]">
            The Review Journal
          </h1>
          <p className="text-sm sm:text-base text-[#9BA3B0] max-w-2xl leading-relaxed">
            Long-form reflections, highlights, frustrations, and moments that lingered after the credits.
          </p>
        </div>

        {/* Compact Journal Filter Controls */}
        <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center">
          <div className="relative flex-1 max-w-sm">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#697282]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search journal entries..."
              aria-label="Search journal entries"
              className="min-h-[42px] w-full rounded-lg border border-white/[0.08] bg-[#11141B]/90 pr-3 pl-10 text-sm text-[#F2F0EB] placeholder:text-[#697282] focus:border-[#D4AF6A]/60 focus:outline-none"
            />
          </div>

          <div
            role="group"
            aria-label="Filter journal by status"
            className="flex flex-wrap items-center gap-1 rounded-lg border border-white/[0.08] bg-[#11141B]/90 p-1"
          >
            {['All', ...GAME_STATUSES].map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  statusFilter === status
                    ? 'bg-[#D4AF6A] text-[#0A0B0E]'
                    : 'text-[#9BA3B0] hover:text-[#F2F0EB]'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>
      </header>

      {dbError ? (
        <div className="glass-panel rounded-2xl p-8 text-center text-sm text-[#9BA3B0]">
          {dbError}
        </div>
      ) : loading ? (
        <div className="space-y-8">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="glass-panel h-72 animate-pulse rounded-2xl border border-white/[0.06]"
            />
          ))}
        </div>
      ) : entries.length === 0 ? (
        <div className="glass-panel rounded-2xl px-6 py-16 text-center space-y-3">
          <h2 className="font-display text-2xl text-[#F2F0EB]">No journal entries match</h2>
          <p className="text-sm text-[#9BA3B0]">
            {games.length === 0
              ? 'Once you log games with your reviews, they will unfold here like diary spreads.'
              : 'Adjust your search or status filter to read other entries.'}
          </p>
        </div>
      ) : (
        <div className="space-y-12">
          {entries.map((game) => {
            const platformLabel = getDisplayPlatform(game);
            const excerpt =
              game.overallThoughts.length > 220
                ? `${game.overallThoughts.slice(0, 220).trimEnd()}...`
                : game.overallThoughts;

            return (
              <article
                key={game.id}
                className="glass-panel rounded-2xl p-5 sm:p-8 space-y-7"
              >
                {/* Top Spread: Cover-Left, Summary-Right (compact side-by-side preserved on mobile!) */}
                <div className="grid grid-cols-[100px_1fr] gap-4 sm:grid-cols-[170px_1fr] sm:gap-7 md:grid-cols-[200px_1fr] md:gap-8 items-start">
                  <Link
                    to={`/games/${game.slug}`}
                    className="group block overflow-hidden rounded-xl border border-white/10 shadow-[0_18px_38px_-14px_rgba(0,0,0,0.85)] transition-colors hover:border-[#D4AF6A]/45"
                  >
                    <CoverArtwork
                      src={game.coverUrl}
                      alt={`${game.title} cover artwork`}
                      title={game.title}
                      subtitle={platformLabel}
                      aspect="portrait"
                      className="group-hover:[&_img]:scale-[1.03]"
                    />
                  </Link>

                  <div className="min-w-0 space-y-3 sm:space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2">
                          <Link
                            to={`/games/${game.slug}`}
                            className="font-display text-xl sm:text-3xl font-medium text-[#F2F0EB] hover:text-[#E4C88E] transition-colors leading-tight"
                          >
                            {game.title}
                          </Link>
                          {game.isFavorite && (
                            <Star
                              className="h-4 w-4 shrink-0 fill-[#D4AF6A] text-[#D4AF6A]"
                              aria-label="Favourite"
                            />
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-sm text-[#9BA3B0]">
                          <span className="text-[#F2F0EB]/90">{game.status}</span>
                          <span aria-hidden="true" className="text-white/25">
                            ·
                          </span>
                          <span>{platformLabel}</span>
                          {game.dateFinished && (
                            <>
                              <span aria-hidden="true" className="text-white/25">
                                ·
                              </span>
                              <span>Finished {formatDateReadable(game.dateFinished)}</span>
                            </>
                          )}
                          {game.hoursPlayed !== null && (
                            <>
                              <span aria-hidden="true" className="text-white/25">
                                ·
                              </span>
                              <span className="font-mono tabular-nums">{game.hoursPlayed}h</span>
                            </>
                          )}
                          {game.isSample && (
                            <>
                              <span aria-hidden="true" className="text-white/25">
                                ·
                              </span>
                              <span className="text-[#D4AF6A]">Sample Entry</span>
                            </>
                          )}
                        </div>
                      </div>

                      <RatingRing rating={game.rating} size="md" className="shrink-0" />
                    </div>

                    {/* Short introduction / excerpt on desktop right column */}
                    {excerpt && !game.spoilers.wholeReview && !game.spoilers.overallThoughts && (
                      <p className="hidden sm:block text-sm sm:text-[15px] text-[#C8CED8] leading-relaxed max-w-[65ch]">
                        {excerpt}
                      </p>
                    )}

                    {game.genres.length > 0 && (
                      <p className="text-xs text-[#697282]">
                        {game.genres.join(' · ')}
                      </p>
                    )}

                    <div className="pt-1">
                      <Link
                        to={`/games/${game.slug}`}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D4AF6A] hover:text-[#E4C88E] transition-colors"
                      >
                        <span>Open full game page</span>
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </div>

                {/* Review Body Sections */}
                <div className="border-t border-white/[0.07] pt-6 space-y-6">
                  <SpoilerGuard
                    isSpoiler={game.spoilers.wholeReview}
                    label={`The full review for ${game.title} is marked as containing spoilers.`}
                  >
                    <div className="space-y-6">
                      {/* Overall Thoughts */}
                      {game.overallThoughts && (
                        <SpoilerGuard
                          isSpoiler={game.spoilers.overallThoughts}
                          label="Overall thoughts are marked as containing spoilers."
                        >
                          <div className="space-y-2">
                            <h3 className="text-xs font-medium tracking-[0.14em] text-[#9BA3B0] uppercase">
                              Overall Thoughts
                            </h3>
                            <p className="text-sm sm:text-[15px] text-[#E6E8EC] leading-[1.75] max-w-[70ch] whitespace-pre-line">
                              {game.overallThoughts}
                            </p>
                          </div>
                        </SpoilerGuard>
                      )}

                      {/* Liked & Disliked Side-by-Side on Desktop, Stacked on Mobile */}
                      {(game.liked.length > 0 || game.disliked.length > 0) && (
                        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 pt-1">
                          {game.liked.length > 0 && (
                            <SpoilerGuard
                              isSpoiler={game.spoilers.liked}
                              label="What I liked contains spoilers."
                            >
                              <div className="space-y-2.5 border-t border-white/[0.07] pt-4">
                                <h3 className="text-xs font-medium tracking-[0.14em] text-[#D4AF6A] uppercase">
                                  What I Liked
                                </h3>
                                <ul className="space-y-2 text-sm text-[#D8DDE6] leading-relaxed">
                                  {game.liked.map((point, idx) => (
                                    <li key={idx} className="flex items-start gap-2.5">
                                      <span
                                        aria-hidden="true"
                                        className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#D4AF6A]"
                                      />
                                      <span>{point}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            </SpoilerGuard>
                          )}

                          {game.disliked.length > 0 && (
                            <SpoilerGuard
                              isSpoiler={game.spoilers.disliked}
                              label="What I didn't like contains spoilers."
                            >
                              <div className="space-y-2.5 border-t border-white/[0.07] pt-4">
                                <h3 className="text-xs font-medium tracking-[0.14em] text-[#9BA3B0] uppercase">
                                  What I Didn&apos;t Like
                                </h3>
                                <ul className="space-y-2 text-sm text-[#B7BFC9] leading-relaxed">
                                  {game.disliked.map((point, idx) => (
                                    <li key={idx} className="flex items-start gap-2.5">
                                      <span
                                        aria-hidden="true"
                                        className="mt-2 h-1 w-1 shrink-0 rounded-full bg-white/35"
                                      />
                                      <span>{point}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            </SpoilerGuard>
                          )}
                        </div>
                      )}

                      {/* Favourite Moment */}
                      {game.favoriteMoment && (
                        <SpoilerGuard
                          isSpoiler={game.spoilers.favoriteMoment}
                          label="Memorable moment contains story spoilers."
                        >
                          <div className="border-y border-white/[0.07] py-5 space-y-2">
                            <h3 className="text-xs font-medium tracking-[0.14em] text-[#D4AF6A] uppercase">
                              Favourite Moment
                            </h3>
                            <blockquote className="font-display italic text-base sm:text-lg text-[#F2F0EB] leading-relaxed max-w-[65ch]">
                              &ldquo;{game.favoriteMoment}&rdquo;
                            </blockquote>
                          </div>
                        </SpoilerGuard>
                      )}

                      {/* Personal Tags (Unboxed clean typographic metadata) */}
                      {game.personalTags.length > 0 && (
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#9BA3B0]">
                          <span className="text-[#697282]">Notes:</span>
                          {game.personalTags.map((tag, i) => (
                            <span key={tag} className="inline-flex items-center gap-2.5">
                              <span>{tag}</span>
                              {i < game.personalTags.length - 1 && (
                                <span aria-hidden="true" className="text-white/20">
                                  ·
                                </span>
                              )}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </SpoilerGuard>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
