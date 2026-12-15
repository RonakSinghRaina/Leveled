import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { LayoutGroup, motion } from 'motion/react';
import {
  ArrowRight,
  LayoutGrid,
  ListOrdered,
  Plus,
  RotateCcw,
  Search,
  Star,
} from 'lucide-react';
import {
  GAME_PLATFORMS,
  GAME_STATUSES,
  type CollectionViewMode,
  type GameFilterState,
  type SortOption,
} from '../types/game';
import { useGames } from '../context/GamesContext';
import { useAuth } from '../context/AuthContext';
import {
  filterAndSortGames,
  formatDateReadable,
  getDisplayPlatform,
} from '../utils/gameCalculations';
import { CoverArtwork } from '../components/CoverArtwork';
import { GameCard } from '../components/GameCard';
import { RatingRing } from '../components/RatingRing';
import { useMotionPreferences } from '../hooks/useMotionPreferences';

const VIEW_MODE_KEY = 'ronak_gamelog_home_view';

const INITIAL_FILTERS: GameFilterState = {
  search: '',
  platform: 'All',
  genre: 'All',
  status: 'All',
  sortBy: 'rating-desc',
};

export function HomePage() {
  const {
    games,
    loading,
    dbError,
    featuredGame,
    hasSampleEntries,
    isUsingPreviewSamples,
    openAddGame,
    chooseFeaturedGame,
  } = useGames();
  const { isOwner } = useAuth();
  const { prefersReducedMotion } = useMotionPreferences();

  const [filters, setFilters] = useState<GameFilterState>(INITIAL_FILTERS);
  const [viewMode, setViewMode] = useState<CollectionViewMode>(() => {
    try {
      const stored = localStorage.getItem(VIEW_MODE_KEY);
      return stored === 'list' ? 'list' : 'grid';
    } catch {
      return 'grid';
    }
  });

  useEffect(() => {
    document.title = 'Leveled — Personal Video Game Collection & Review Journal';
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(VIEW_MODE_KEY, viewMode);
    } catch {
      // ignore storage quota errors
    }
  }, [viewMode]);

  const availablePlatforms = useMemo(() => {
    const set = new Set<string>(GAME_PLATFORMS.filter((p) => p !== 'Custom'));
    games.forEach((g) => set.add(getDisplayPlatform(g)));
    return Array.from(set);
  }, [games]);

  const availableGenres = useMemo(() => {
    const set = new Set<string>();
    games.forEach((g) => g.genres.forEach((genre) => set.add(genre)));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [games]);

  const favoriteGames = useMemo(
    () => games.filter((g) => g.isFavorite),
    [games]
  );

  const filteredGames = useMemo(
    () => filterAndSortGames(games, filters),
    [games, filters]
  );

  const hasActiveFilters =
    filters.search.trim() !== '' ||
    filters.platform !== 'All' ||
    filters.genre !== 'All' ||
    filters.status !== 'All';

  const clearFilters = () => setFilters(INITIAL_FILTERS);

  if (dbError) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="glass-panel rounded-2xl p-8 text-center space-y-4">
          <h1 className="font-display text-2xl text-[#F2F0EB]">Unable to load the collection</h1>
          <p className="text-sm text-[#9BA3B0] max-w-md mx-auto leading-relaxed">{dbError}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-lg bg-[#D4AF6A] px-5 py-2.5 text-sm font-semibold text-[#0A0B0E] hover:bg-[#E4C88E] transition-colors cursor-pointer"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 pb-16 sm:px-6 lg:px-8 space-y-12">
      {/* Sample Mode Notice */}
      {hasSampleEntries && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] pb-4 text-xs text-[#9BA3B0]">
          <p>
            <span className="font-medium text-[#D4AF6A]">Sample Showcase</span>
            <span className="mx-2 text-white/25">·</span>
            {isUsingPreviewSamples
              ? 'Displaying 3 clearly marked sample entries so you can explore the archive layout. Sign in as owner to save them or begin logging your own games.'
              : 'Your collection currently includes clearly marked sample entries that can be deleted individually or all at once from Owner Mode.'}
          </p>
        </div>
      )}

      {/* Featured Favourite Cinematic Banner */}
      {loading ? (
        <section
          aria-label="Loading featured game"
          className="h-[340px] sm:h-[400px] w-full animate-pulse rounded-2xl border border-white/[0.06] bg-[#12151C]"
        />
      ) : featuredGame ? (
        <section aria-label="Featured favourite game" className="relative">
          <div className="relative overflow-hidden rounded-2xl border border-white/[0.09] bg-[#11131A] shadow-[0_28px_70px_-24px_rgba(0,0,0,0.85)]">
            {/* Wide Banner Backdrop */}
            <div className="absolute inset-0">
              <img
                src={featuredGame.bannerUrl || featuredGame.coverUrl}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-center opacity-55"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#0A0B0E] via-[#0A0B0E]/82 to-[#0A0B0E]/35" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0A0B0E] via-transparent to-[#0A0B0E]/30" />
            </div>

            {/* Banner Content */}
            <div className="relative grid grid-cols-1 items-end gap-8 p-6 sm:p-10 lg:grid-cols-[1fr_210px] lg:items-center lg:p-12">
              <div className="space-y-5 max-w-2xl">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#D4AF6A]">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <Star className="h-3.5 w-3.5 fill-[#D4AF6A]" aria-hidden="true" />
                    <span>Featured Favourite</span>
                  </span>
                  <span aria-hidden="true" className="text-white/25">
                    ·
                  </span>
                  <span className="text-[#9BA3B0]">{getDisplayPlatform(featuredGame)}</span>
                  <span aria-hidden="true" className="text-white/25">
                    ·
                  </span>
                  <span className="font-mono tabular-nums text-[#9BA3B0]">
                    {featuredGame.releaseYear}
                  </span>
                  {featuredGame.isSample && (
                    <>
                      <span aria-hidden="true" className="text-white/25">
                        ·
                      </span>
                      <span className="text-[#D4AF6A]/85">Sample Entry</span>
                    </>
                  )}
                </div>

                <h1 className="font-display text-3xl sm:text-5xl font-medium tracking-tight text-[#F2F0EB] leading-[1.08]">
                  {featuredGame.title}
                </h1>

                {featuredGame.overallThoughts && (
                  <p className="text-sm sm:text-base text-[#C7CDD6] leading-relaxed line-clamp-3 max-w-xl">
                    {featuredGame.spoilers.wholeReview || featuredGame.spoilers.overallThoughts
                      ? 'Review contains spoilers — open the full entry to read.'
                      : featuredGame.overallThoughts}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-5 pt-2">
                  <RatingRing rating={featuredGame.rating} size="md" />
                  <Link
                    to={`/games/${featuredGame.slug}`}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#D4AF6A] px-5 py-2.5 text-sm font-semibold text-[#0A0B0E] hover:bg-[#E4C88E] transition-colors"
                  >
                    <span>Read Entry</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>

                  {isOwner && !isUsingPreviewSamples && favoriteGames.length > 1 && (
                    <label className="flex items-center gap-2 text-xs text-[#9BA3B0]">
                      <span className="sr-only">Change featured favourite</span>
                      <select
                        value={featuredGame.id}
                        onChange={(e) => void chooseFeaturedGame(e.target.value)}
                        className="rounded-lg border border-white/12 bg-[#0A0B0E]/80 px-3 py-2 text-xs text-[#F2F0EB] hover:border-[#D4AF6A]/45 cursor-pointer"
                      >
                        {favoriteGames.map((fav) => (
                          <option key={fav.id} value={fav.id} className="bg-[#11131A]">
                            Feature: {fav.title}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                </div>
              </div>

              {/* Sharp Portrait Cover Showcase (Desktop) */}
              <div className="hidden lg:block">
                <Link
                  to={`/games/${featuredGame.slug}`}
                  className="block overflow-hidden rounded-xl border border-white/15 shadow-[0_24px_48px_-12px_rgba(0,0,0,0.9)] transition-transform duration-300 hover:-translate-y-1"
                >
                  <CoverArtwork
                    src={featuredGame.coverUrl}
                    alt={`${featuredGame.title} cover artwork`}
                    title={featuredGame.title}
                    aspect="portrait"
                    priority
                  />
                </Link>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {/* Collection Header & Glass Filter Bar */}
      <section aria-label="Game collection" className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#F2F0EB]">
              The Collection
            </h2>
            <p className="text-sm text-[#9BA3B0]">
              {loading
                ? 'Loading archive...'
                : `${filteredGames.length} of ${games.length} ${games.length === 1 ? 'title' : 'titles'} shown`}
            </p>
          </div>

          {/* Grid vs. Ranked List View Switcher */}
          <div
            role="group"
            aria-label="Collection view mode"
            className="inline-flex self-start rounded-lg border border-white/[0.08] bg-[#12151C]/90 p-1"
          >
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-pressed={viewMode === 'grid'}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-[#D4AF6A] text-[#0A0B0E]'
                  : 'text-[#9BA3B0] hover:text-[#F2F0EB]'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Cover Grid</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-pressed={viewMode === 'list'}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-[#D4AF6A] text-[#0A0B0E]'
                  : 'text-[#9BA3B0] hover:text-[#F2F0EB]'
              }`}
            >
              <ListOrdered className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Ranked List</span>
            </button>
          </div>
        </div>

        {/* Glass Search, Filter & Sort Toolbar */}
        <div className="glass-panel rounded-xl p-4 space-y-3">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            {/* Search Input */}
            <div className="relative md:col-span-4">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#697282]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={filters.search}
                onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
                placeholder="Search titles, studios, tags..."
                aria-label="Search games by title"
                className="min-h-[42px] w-full rounded-lg border border-white/[0.08] bg-[#0B0D12]/80 pr-3 pl-10 text-sm text-[#F2F0EB] placeholder:text-[#697282] focus:border-[#D4AF6A]/60 focus:outline-none"
              />
            </div>

            {/* Platform Filter */}
            <div className="md:col-span-2">
              <select
                aria-label="Filter by platform"
                value={filters.platform}
                onChange={(e) => setFilters((prev) => ({ ...prev, platform: e.target.value }))}
                className="min-h-[42px] w-full rounded-lg border border-white/[0.08] bg-[#0B0D12]/80 px-3 text-sm text-[#F2F0EB] focus:border-[#D4AF6A]/60 focus:outline-none cursor-pointer"
              >
                <option value="All">All Platforms</option>
                {availablePlatforms.map((p) => (
                  <option key={p} value={p} className="bg-[#11131A]">
                    {p}
                  </option>
                ))}
              </select>
            </div>

            {/* Genre Filter */}
            <div className="md:col-span-2">
              <select
                aria-label="Filter by genre"
                value={filters.genre}
                onChange={(e) => setFilters((prev) => ({ ...prev, genre: e.target.value }))}
                className="min-h-[42px] w-full rounded-lg border border-white/[0.08] bg-[#0B0D12]/80 px-3 text-sm text-[#F2F0EB] focus:border-[#D4AF6A]/60 focus:outline-none cursor-pointer"
              >
                <option value="All">All Genres</option>
                {availableGenres.map((g) => (
                  <option key={g} value={g} className="bg-[#11131A]">
                    {g}
                  </option>
                ))}
              </select>
            </div>

            {/* Status Filter */}
            <div className="md:col-span-2">
              <select
                aria-label="Filter by status"
                value={filters.status}
                onChange={(e) => setFilters((prev) => ({ ...prev, status: e.target.value }))}
                className="min-h-[42px] w-full rounded-lg border border-white/[0.08] bg-[#0B0D12]/80 px-3 text-sm text-[#F2F0EB] focus:border-[#D4AF6A]/60 focus:outline-none cursor-pointer"
              >
                <option value="All">All Statuses</option>
                {GAME_STATUSES.map((s) => (
                  <option key={s} value={s} className="bg-[#11131A]">
                    {s}
                  </option>
                ))}
              </select>
            </div>

            {/* Sort By */}
            <div className="md:col-span-2">
              <select
                aria-label="Sort games"
                value={filters.sortBy}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, sortBy: e.target.value as SortOption }))
                }
                className="min-h-[42px] w-full rounded-lg border border-white/[0.08] bg-[#0B0D12]/80 px-3 text-sm text-[#F2F0EB] focus:border-[#D4AF6A]/60 focus:outline-none cursor-pointer"
              >
                <option value="rating-desc">Highest Rated</option>
                <option value="rating-asc">Lowest Rated</option>
                <option value="finished-desc">Recently Finished</option>
                <option value="finished-asc">Oldest Finished</option>
                <option value="title-asc">Title (A–Z)</option>
                <option value="title-desc">Title (Z–A)</option>
              </select>
            </div>
          </div>

          {hasActiveFilters && (
            <div className="flex items-center justify-between pt-1 text-xs">
              <span className="text-[#9BA3B0]">
                Filtering by active criteria
              </span>
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1.5 font-medium text-[#D4AF6A] hover:text-[#E4C88E] transition-colors cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear all filters</span>
              </button>
            </div>
          )}
        </div>

        {/* Loading Placeholders */}
        {loading ? (
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div key={idx} className="space-y-3">
                <div className="aspect-[3/4] w-full animate-pulse rounded-xl bg-[#131720] border border-white/[0.05]" />
                <div className="h-4 w-3/4 animate-pulse rounded bg-[#171B24]" />
                <div className="h-3 w-1/2 animate-pulse rounded bg-[#141720]" />
              </div>
            ))}
          </div>
        ) : games.length === 0 ? (
          /* Empty Collection State */
          <div className="glass-panel rounded-2xl px-6 py-16 text-center space-y-4">
            <h3 className="font-display text-2xl text-[#F2F0EB]">Your game log is empty</h3>
            <p className="text-sm text-[#9BA3B0] max-w-md mx-auto leading-relaxed">
              No games have been logged yet. When you add your first title, its cover artwork,
              rating, and personal review will appear here automatically.
            </p>
            {isOwner && (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={openAddGame}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#D4AF6A] px-5 py-2.5 text-sm font-semibold text-[#0A0B0E] hover:bg-[#E4C88E] transition-colors cursor-pointer"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Add Your First Game</span>
                </button>
              </div>
            )}
          </div>
        ) : filteredGames.length === 0 ? (
          /* Empty Search Results State */
          <div className="glass-panel rounded-2xl px-6 py-14 text-center space-y-4">
            <h3 className="font-display text-xl text-[#F2F0EB]">No matching games found</h3>
            <p className="text-sm text-[#9BA3B0] max-w-md mx-auto">
              Try broadening your search terms or clearing one of your active filters.
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-2 rounded-lg border border-[#D4AF6A]/40 px-4 py-2 text-xs font-medium text-[#D4AF6A] hover:bg-[#D4AF6A]/10 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear All Filters</span>
            </button>
          </div>
        ) : viewMode === 'grid' ? (
          /* Cover-Art Grid View */
          <LayoutGroup>
            <motion.div
              layout={!prefersReducedMotion}
              className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4 xl:grid-cols-5"
            >
              {filteredGames.map((game) => (
                <GameCard key={game.id} game={game} />
              ))}
            </motion.div>
          </LayoutGroup>
        ) : (
          /* Ranked List View */
          <LayoutGroup>
            <div className="divide-y divide-white/[0.07] rounded-2xl glass-panel overflow-hidden">
              {filteredGames.map((game, index) => (
                <motion.div
                  key={game.id}
                  layout={!prefersReducedMotion}
                  transition={{ duration: 0.2 }}
                >
                  <Link
                    to={`/games/${game.slug}`}
                    className="group flex items-center gap-4 px-4 py-4 sm:gap-6 sm:px-6 hover:bg-white/[0.03] transition-colors"
                  >
                    <span className="w-7 shrink-0 font-mono text-sm font-medium tabular-nums text-[#697282] group-hover:text-[#D4AF6A] transition-colors">
                      {String(index + 1).padStart(2, '0')}
                    </span>

                    <div className="w-12 sm:w-14 shrink-0 overflow-hidden rounded-lg border border-white/10">
                      <CoverArtwork
                        src={game.coverUrl}
                        alt={`${game.title} cover artwork`}
                        title={game.title}
                        aspect="portrait"
                      />
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2">
                        <h3 className="font-display text-base sm:text-lg font-medium text-[#F2F0EB] group-hover:text-[#E4C88E] transition-colors truncate">
                          {game.title}
                        </h3>
                        {game.isFavorite && (
                          <Star
                            className="h-3.5 w-3.5 shrink-0 fill-[#D4AF6A] text-[#D4AF6A]"
                            aria-label="Favourite"
                          />
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#9BA3B0]">
                        <span>{game.status}</span>
                        <span aria-hidden="true" className="text-white/25">
                          ·
                        </span>
                        <span>{getDisplayPlatform(game)}</span>
                        {game.dateFinished && (
                          <>
                            <span aria-hidden="true" className="text-white/25 hidden sm:inline">
                              ·
                            </span>
                            <span className="hidden sm:inline">
                              Finished {formatDateReadable(game.dateFinished)}
                            </span>
                          </>
                        )}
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

                    <RatingRing rating={game.rating} size="sm" />
                  </Link>
                </motion.div>
              ))}
            </div>
          </LayoutGroup>
        )}
      </section>
    </div>
  );
}
