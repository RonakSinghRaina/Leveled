import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useGames } from '../context/GamesContext';
import { computeCollectionStats, formatRating } from '../utils/gameCalculations';

export function StatsPage() {
  const { games, loading, dbError, hasSampleEntries } = useGames();
  const [includeSamples, setIncludeSamples] = useState(true);

  useEffect(() => {
    document.title = 'Stats — Leveled';
  }, []);

  const scopedGames = useMemo(() => {
    if (includeSamples) return games;
    return games.filter((g) => !g.isSample);
  }, [games, includeSamples]);

  const stats = useMemo(() => computeCollectionStats(scopedGames), [scopedGames]);

  return (
    <div className="mx-auto max-w-6xl px-4 pt-8 pb-20 sm:px-6 lg:px-8 space-y-10">
      <header className="space-y-4 border-b border-white/[0.08] pb-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <p className="font-mono text-xs tracking-[0.18em] text-[#D4AF6A] uppercase">
              Live Archive Telemetry
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-medium tracking-tight text-[#F2F0EB]">
              Collection Statistics
            </h1>
            <p className="text-sm sm:text-base text-[#9BA3B0] max-w-xl leading-relaxed">
              Every figure below is computed directly from your Firestore game entries and updates automatically as your library grows.
            </p>
          </div>

          {hasSampleEntries && (
            <div className="flex items-center gap-2 text-xs text-[#9BA3B0]">
              <button
                type="button"
                role="switch"
                aria-checked={includeSamples}
                onClick={() => setIncludeSamples((v) => !v)}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
                  includeSamples
                    ? 'border-[#D4AF6A]/60 bg-[#D4AF6A]/25'
                    : 'border-white/15 bg-white/[0.05]'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 rounded-full bg-[#D4AF6A] transition-transform ${
                    includeSamples ? 'translate-x-5.5' : 'translate-x-1'
                  }`}
                />
              </button>
              <span>Include sample demo entries</span>
            </div>
          )}
        </div>

        {hasSampleEntries && includeSamples && (
          <p className="text-xs text-[#D4AF6A]/90">
            Note: Sample entries are currently included in these figures for preview purposes. Toggle off above or remove sample entries in Owner Mode to view only your personal history.
          </p>
        )}
      </header>

      {dbError ? (
        <div className="glass-panel rounded-2xl p-8 text-center text-sm text-[#9BA3B0]">
          {dbError}
        </div>
      ) : loading ? (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-[#131720]" />
          ))}
        </div>
      ) : stats.totalGames === 0 ? (
        <div className="glass-panel rounded-2xl px-6 py-16 text-center space-y-3">
          <h2 className="font-display text-2xl text-[#F2F0EB]">Not enough data yet</h2>
          <p className="text-sm text-[#9BA3B0] max-w-md mx-auto">
            {hasSampleEntries && !includeSamples
              ? 'You have no personal games logged yet beyond the sample entries. Add your first game or toggle sample entries back on to preview the charts.'
              : 'Add games to your collection to generate live ratings, playtime, genre, and yearly completion charts.'}
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Primary KPI Strip */}
          <section aria-label="Core statistics" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="glass-panel rounded-2xl p-5 space-y-2">
              <p className="text-xs text-[#9BA3B0]">Total Games Logged</p>
              <p className="font-mono text-3xl sm:text-4xl font-semibold tabular-nums text-[#F2F0EB]">
                {stats.totalGames}
              </p>
              <p className="text-xs text-[#697282] tabular-nums">
                {stats.ratedCount} rated · {stats.unratedCount} unrated
              </p>
            </div>

            <div className="glass-panel rounded-2xl p-5 space-y-2">
              <p className="text-xs text-[#9BA3B0]">Average Rating</p>
              <p className="font-mono text-3xl sm:text-4xl font-semibold tabular-nums text-[#D4AF6A]">
                {stats.averageRating !== null ? stats.averageRating.toFixed(2) : '—'}
              </p>
              <p className="text-xs text-[#697282]">
                {stats.ratedCount > 0 ? 'Out of 10 across rated titles' : 'No ratings recorded yet'}
              </p>
            </div>

            <div className="glass-panel rounded-2xl p-5 space-y-2">
              <p className="text-xs text-[#9BA3B0]">Total Hours Played</p>
              <p className="font-mono text-3xl sm:text-4xl font-semibold tabular-nums text-[#F2F0EB]">
                {stats.totalHoursPlayed.toLocaleString()}
                <span className="ml-1 text-lg text-[#9BA3B0]">h</span>
              </p>
              <p className="text-xs text-[#697282]">Across entries with hours logged</p>
            </div>

            <div className="glass-panel rounded-2xl p-5 space-y-2">
              <p className="text-xs text-[#9BA3B0]">Highest-Rated</p>
              {stats.highestRatedGames.length > 0 ? (
                <>
                  <Link
                    to={`/games/${stats.highestRatedGames[0].slug}`}
                    className="block font-display text-lg sm:text-xl font-medium text-[#F2F0EB] hover:text-[#D4AF6A] transition-colors line-clamp-1"
                  >
                    {stats.highestRatedGames[0].title}
                  </Link>
                  <p className="text-xs font-mono tabular-nums text-[#D4AF6A]">
                    {formatRating(stats.highestRatedGames[0].rating)} / 10
                    {stats.highestRatedGames.length > 1
                      ? ` (+${stats.highestRatedGames.length - 1} tied)`
                      : ''}
                  </p>
                </>
              ) : (
                <p className="font-mono text-2xl text-[#697282]">—</p>
              )}
            </div>
          </section>

          {/* Status Breakdown & Key Highlights */}
          <section
            aria-label="Status counts and highlights"
            className="grid grid-cols-1 gap-4 lg:grid-cols-12"
          >
            <div className="glass-panel rounded-2xl p-6 lg:col-span-7 space-y-4">
              <h2 className="font-display text-lg font-medium text-[#F2F0EB]">
                Play Status Breakdown
              </h2>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
                {[
                  { label: 'Completed', value: stats.completedCount },
                  { label: 'Playing', value: stats.playingCount },
                  { label: 'Replaying', value: stats.replayingCount },
                  { label: 'Dropped', value: stats.droppedCount },
                  { label: 'Unrated', value: stats.unratedCount },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="border-t border-white/[0.08] pt-3 space-y-1"
                  >
                    <p className="font-mono text-2xl font-semibold tabular-nums text-[#F2F0EB]">
                      {item.value}
                    </p>
                    <p className="text-xs text-[#9BA3B0]">{item.label}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="glass-panel rounded-2xl p-6 lg:col-span-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-1">
              <div className="space-y-1">
                <p className="text-xs text-[#9BA3B0]">Most-Played Platform</p>
                {stats.mostPlayedPlatform ? (
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="font-display text-xl text-[#F2F0EB]">
                      {stats.mostPlayedPlatform.name}
                    </p>
                    <span className="font-mono text-xs tabular-nums text-[#D4AF6A]">
                      {stats.mostPlayedPlatform.count}{' '}
                      {stats.mostPlayedPlatform.count === 1 ? 'game' : 'games'}
                    </span>
                  </div>
                ) : (
                  <p className="text-sm text-[#697282]">No platform data</p>
                )}
              </div>

              <div className="border-t border-white/[0.07] pt-4 space-y-1">
                <p className="text-xs text-[#9BA3B0]">Most Common Genre</p>
                {stats.mostCommonGenre ? (
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="font-display text-xl text-[#F2F0EB]">
                      {stats.mostCommonGenre.name}
                    </p>
                    <span className="font-mono text-xs tabular-nums text-[#D4AF6A]">
                      {stats.mostCommonGenre.count}{' '}
                      {stats.mostCommonGenre.count === 1 ? 'game' : 'games'}
                    </span>
                  </div>
                ) : (
                  <p className="text-sm text-[#697282]">No genre tags yet</p>
                )}
              </div>
            </div>
          </section>

          {/* Charts Row 1: Rating Distribution & Completed Per Year */}
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="glass-panel rounded-2xl p-6 space-y-5">
              <div>
                <h2 className="font-display text-lg font-medium text-[#F2F0EB]">
                  Rating Distribution
                </h2>
                <p className="text-xs text-[#9BA3B0]">
                  Count of rated titles grouped by score (1–10)
                </p>
              </div>
              {stats.ratedCount > 0 ? (
                <div className="h-60 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={stats.ratingDistribution}
                      margin={{ top: 8, right: 8, left: -24, bottom: 0 }}
                    >
                      <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                      <XAxis
                        dataKey="label"
                        tick={{ fill: '#9BA3B0', fontSize: 12 }}
                        axisLine={{ stroke: 'rgba(255,255,255,0.08)' }}
                        tickLine={false}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fill: '#697282', fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        cursor={{ fill: 'rgba(212, 175, 106, 0.08)' }}
                        contentStyle={{
                          backgroundColor: '#11141B',
                          border: '1px solid rgba(255,255,255,0.12)',
                          borderRadius: '10px',
                          fontSize: '12px',
                          color: '#F2F0EB',
                        }}
                      />
                      <Bar
                        dataKey="count"
                        name="Games"
                        fill="#D4AF6A"
                        radius={[6, 6, 0, 0]}
                        maxBarSize={34}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="py-12 text-center text-sm text-[#697282]">
                  Add ratings to see your score distribution.
                </p>
              )}
            </div>

            <div className="glass-panel rounded-2xl p-6 space-y-5">
              <div>
                <h2 className="font-display text-lg font-medium text-[#F2F0EB]">
                  Games Completed Per Year
                </h2>
                <p className="text-xs text-[#9BA3B0]">
                  Based on logged completion dates
                </p>
              </div>
              {stats.completedPerYear.length > 0 ? (
                <div className="h-60 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={stats.completedPerYear}
                      margin={{ top: 8, right: 8, left: -24, bottom: 0 }}
                    >
                      <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                      <XAxis
                        dataKey="year"
                        tick={{ fill: '#9BA3B0', fontSize: 12 }}
                        axisLine={{ stroke: 'rgba(255,255,255,0.08)' }}
                        tickLine={false}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fill: '#697282', fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        cursor={{ fill: 'rgba(212, 175, 106, 0.08)' }}
                        contentStyle={{
                          backgroundColor: '#11141B',
                          border: '1px solid rgba(255,255,255,0.12)',
                          borderRadius: '10px',
                          fontSize: '12px',
                          color: '#F2F0EB',
                        }}
                      />
                      <Bar
                        dataKey="count"
                        name="Finished"
                        fill="#D4AF6A"
                        radius={[6, 6, 0, 0]}
                        maxBarSize={42}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="py-12 text-center text-sm text-[#697282]">
                  Add completion dates to entries to track your yearly gaming history.
                </p>
              )}
            </div>
          </section>

          {/* Row 2: Top Genres & Average Rating by Genre + Average Rating by Platform */}
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Genres */}
            <div className="glass-panel rounded-2xl p-6 space-y-5">
              <div>
                <h2 className="font-display text-lg font-medium text-[#F2F0EB]">
                  Top Genres &amp; Average Rating
                </h2>
                <p className="text-xs text-[#9BA3B0]">
                  Volume and average score across your genres
                </p>
              </div>
              {stats.genreMetrics.length > 0 ? (
                <div className="space-y-3.5">
                  {stats.genreMetrics.slice(0, 8).map((g) => {
                    const maxCount = stats.genreMetrics[0]?.count || 1;
                    const widthPct = Math.max(8, Math.round((g.count / maxCount) * 100));
                    return (
                      <div key={g.name} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-[#F2F0EB] font-medium">{g.name}</span>
                          <span className="font-mono tabular-nums text-[#9BA3B0]">
                            {g.count} {g.count === 1 ? 'game' : 'games'}
                            {g.averageRating !== null && (
                              <span className="ml-2 text-[#D4AF6A]">
                                · Avg {g.averageRating.toFixed(1)}
                              </span>
                            )}
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                          <div
                            className="h-full rounded-full bg-[#D4AF6A]/85"
                            style={{ width: `${widthPct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="py-8 text-center text-sm text-[#697282]">
                  No genres logged yet.
                </p>
              )}
            </div>

            {/* Platforms */}
            <div className="glass-panel rounded-2xl p-6 space-y-5">
              <div>
                <h2 className="font-display text-lg font-medium text-[#F2F0EB]">
                  Platforms &amp; Average Rating
                </h2>
                <p className="text-xs text-[#9BA3B0]">
                  Library count and average rating by platform
                </p>
              </div>
              {stats.platformMetrics.length > 0 ? (
                <div className="space-y-3.5">
                  {stats.platformMetrics.map((p) => {
                    const maxCount = stats.platformMetrics[0]?.count || 1;
                    const widthPct = Math.max(8, Math.round((p.count / maxCount) * 100));
                    return (
                      <div key={p.name} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-[#F2F0EB] font-medium">{p.name}</span>
                          <span className="font-mono tabular-nums text-[#9BA3B0]">
                            {p.count} {p.count === 1 ? 'game' : 'games'}
                            {p.averageRating !== null && (
                              <span className="ml-2 text-[#D4AF6A]">
                                · Avg {p.averageRating.toFixed(1)}
                              </span>
                            )}
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                          <div
                            className="h-full rounded-full bg-[#D4AF6A]/85"
                            style={{ width: `${widthPct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="py-8 text-center text-sm text-[#697282]">
                  No platform entries logged yet.
                </p>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
