import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Copy,
  Edit3,
  Link2,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useGames } from '../context/GamesContext';
import { useAuth } from '../context/AuthContext';
import {
  formatDateReadable,
  formatRating,
  getDisplayPlatform,
} from '../utils/gameCalculations';
import { CoverArtwork } from '../components/CoverArtwork';
import { RatingRing } from '../components/RatingRing';
import { SpoilerGuard } from '../components/SpoilerGuard';
import { ConfirmDialog } from '../components/ConfirmDialog';

const CATEGORY_LABELS: { key: keyof import('../types/game').CategoryRatings; label: string }[] = [
  { key: 'story', label: 'Story' },
  { key: 'gameplay', label: 'Gameplay' },
  { key: 'graphics', label: 'Graphics & Visuals' },
  { key: 'soundtrack', label: 'Soundtrack' },
  { key: 'worldBuilding', label: 'World-Building' },
];

export function GameDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const {
    games,
    loading,
    featuredGame,
    isUsingPreviewSamples,
    openEditGame,
    openDuplicateGame,
    removeGame,
    chooseFeaturedGame,
    showToast,
  } = useGames();
  const { isOwner } = useAuth();

  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const game = useMemo(
    () => games.find((g) => g.slug === slug || g.id === slug) || null,
    [games, slug]
  );

  // Sync page title & OpenGraph metadata for shareable individual game URLs
  useEffect(() => {
    if (!game) {
      document.title = 'Entry Not Found — Leveled';
      return;
    }
    const ratingSuffix = game.rating !== null ? ` (${formatRating(game.rating)}/10)` : '';
    document.title = `${game.title}${ratingSuffix} — Leveled`;

    const descMeta = document.querySelector('meta[name="description"]');
    const ogTitle = document.querySelector('meta[property="og:title"]');
    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (descMeta && game.overallThoughts) {
      descMeta.setAttribute('content', game.overallThoughts.slice(0, 160));
    }
    if (ogTitle) ogTitle.setAttribute('content', `${game.title}${ratingSuffix} — Leveled`);
    if (ogDesc && game.overallThoughts) {
      ogDesc.setAttribute('content', game.overallThoughts.slice(0, 160));
    }
  }, [game]);

  // Keyboard navigation for screenshot lightbox
  useEffect(() => {
    if (lightboxIndex === null || !game) return;
    const total = game.screenshots.length;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowRight') setLightboxIndex((idx) => (idx === null ? null : (idx + 1) % total));
      if (e.key === 'ArrowLeft')
        setLightboxIndex((idx) => (idx === null ? null : (idx - 1 + total) % total));
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIndex, game]);

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast('Shareable link copied to clipboard.', 'success');
    } catch {
      showToast('Could not copy link automatically. Copy the URL from your address bar.', 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!game) return;
    setDeleting(true);
    try {
      await removeGame(game);
      setDeleteConfirmOpen(false);
      navigate('/');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete game.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
        <div className="h-72 w-full animate-pulse rounded-2xl bg-[#131720]" />
        <div className="h-44 w-full animate-pulse rounded-2xl bg-[#11141B]" />
      </div>
    );
  }

  if (!game) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center space-y-5">
        <h1 className="font-display text-3xl text-[#F2F0EB]">Game entry not found</h1>
        <p className="text-sm text-[#9BA3B0]">
          This entry may have been removed or the URL slug may have changed.
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-lg bg-[#D4AF6A] px-5 py-2.5 text-sm font-semibold text-[#0A0B0E] hover:bg-[#E4C88E] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Return to Collection</span>
        </Link>
      </div>
    );
  }

  const platformLabel = getDisplayPlatform(game);
  const facts: { label: string; value: string }[] = [
    { label: 'Platform', value: platformLabel },
    { label: 'Release Year', value: String(game.releaseYear) },
    { label: 'Genres', value: game.genres.join(', ') },
    { label: 'Developer', value: game.developer },
    { label: 'Franchise', value: game.franchise },
    {
      label: 'Hours Played',
      value: game.hoursPlayed !== null ? `${game.hoursPlayed} hours` : '',
    },
    { label: 'Date Started', value: formatDateReadable(game.dateStarted) },
    { label: 'Date Finished', value: formatDateReadable(game.dateFinished) },
    {
      label: 'Playthroughs',
      value:
        game.playthroughs !== null && game.playthroughs > 0
          ? `${game.playthroughs}${game.playthroughs === 1 ? 'st playthrough' : ' playthroughs'}`
          : '',
    },
    { label: 'Replay Value', value: game.replayValue },
  ].filter((f) => Boolean(f.value && f.value.trim()));

  const activeCategoryRatings = CATEGORY_LABELS.filter(
    (c) => game.categoryRatings[c.key] !== null
  );

  const isCurrentlyFeatured = featuredGame?.id === game.id;

  return (
    <article className="pb-24">
      {/* Wide Banner Backdrop */}
      <div className="relative h-64 sm:h-80 lg:h-[400px] w-full overflow-hidden border-b border-white/[0.07] bg-[#0D0F14]">
        {(game.bannerUrl || game.coverUrl) && (
          <img
            src={game.bannerUrl || game.coverUrl}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-center opacity-55"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0A0B0E] via-[#0A0B0E]/55 to-[#0A0B0E]/20" />

        <div className="absolute top-6 right-0 left-0 mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-lg bg-[#0A0B0E]/70 px-3.5 py-2 text-xs font-medium text-[#F2F0EB] backdrop-blur-md border border-white/10 hover:border-[#D4AF6A]/45 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Collection</span>
          </Link>

          <button
            type="button"
            onClick={() => void handleCopyShareLink()}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0A0B0E]/70 px-3.5 py-2 text-xs font-medium text-[#F2F0EB] backdrop-blur-md border border-white/10 hover:border-[#D4AF6A]/45 hover:text-[#D4AF6A] transition-colors cursor-pointer"
          >
            <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Copy Share Link</span>
          </button>
        </div>
      </div>

      {/* Main Content Container */}
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        {/* Header Overlap with Sharp Portrait Cover & Title */}
        <header className="relative -mt-28 sm:-mt-36 grid grid-cols-1 gap-6 sm:grid-cols-[190px_1fr] md:grid-cols-[230px_1fr] sm:gap-8 items-end pb-10 border-b border-white/[0.08]">
          <motion.div
            layoutId={`cover-${game.id}`}
            className="w-40 sm:w-full overflow-hidden rounded-xl border border-white/15 shadow-[0_24px_56px_-12px_rgba(0,0,0,0.92)]"
          >
            <CoverArtwork
              src={game.coverUrl}
              alt={`${game.title} cover artwork`}
              title={game.title}
              subtitle={`${platformLabel} · ${game.releaseYear}`}
              aspect="portrait"
              priority
            />
          </motion.div>

          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-[#9BA3B0]">
              <span className="font-medium text-[#F2F0EB]">{game.status}</span>
              <span aria-hidden="true" className="text-white/25">
                ·
              </span>
              <span>{platformLabel}</span>
              <span aria-hidden="true" className="text-white/25">
                ·
              </span>
              <span className="font-mono tabular-nums">{game.releaseYear}</span>
              {game.isFavorite && (
                <>
                  <span aria-hidden="true" className="text-white/25">
                    ·
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#D4AF6A] font-medium">
                    <Star className="h-3.5 w-3.5 fill-[#D4AF6A]" aria-hidden="true" />
                    <span>Favourite</span>
                  </span>
                </>
              )}
              {game.isSample && (
                <>
                  <span aria-hidden="true" className="text-white/25">
                    ·
                  </span>
                  <span className="text-[#D4AF6A]/90">Sample Entry</span>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-5">
              <h1 className="font-display text-3xl sm:text-5xl font-medium tracking-tight text-[#F2F0EB] leading-[1.08]">
                {game.title}
              </h1>
              <div className="flex items-center gap-3">
                <RatingRing rating={game.rating} size="lg" />
                <div className="text-xs text-[#9BA3B0]">
                  <p className="font-medium text-[#F2F0EB]">
                    {game.rating !== null ? 'Overall Score' : 'Not Yet Rated'}
                  </p>
                  <p>{game.rating !== null ? 'Out of 10' : 'In progress'}</p>
                </div>
              </div>
            </div>

            {/* Owner Management Controls (strictly hidden from public visitors) */}
            {isOwner && (
              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => openEditGame(game)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#D4AF6A] px-3.5 py-2 text-xs font-semibold text-[#0A0B0E] hover:bg-[#E4C88E] transition-colors cursor-pointer"
                >
                  <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Edit Entry</span>
                </button>
                <button
                  type="button"
                  onClick={() => openDuplicateGame(game)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-white/12 px-3.5 py-2 text-xs font-medium text-[#F2F0EB] hover:border-[#D4AF6A]/45 transition-colors cursor-pointer"
                >
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Duplicate</span>
                </button>
                {game.isFavorite && !isUsingPreviewSamples && !isCurrentlyFeatured && (
                  <button
                    type="button"
                    onClick={() => void chooseFeaturedGame(game.id)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#D4AF6A]/35 px-3.5 py-2 text-xs font-medium text-[#D4AF6A] hover:bg-[#D4AF6A]/10 transition-colors cursor-pointer"
                  >
                    <Star className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Set as Home Featured</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setDeleteConfirmOpen(true)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-rose-500/30 px-3.5 py-2 text-xs font-medium text-rose-300 hover:bg-rose-950/40 transition-colors cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Delete</span>
                </button>
              </div>
            )}
          </div>
        </header>

        {/* Body Layout */}
        <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Primary Review Column */}
          <div className="lg:col-span-8 space-y-8">
            <SpoilerGuard
              isSpoiler={game.spoilers.wholeReview}
              label={`The entire review for ${game.title} is marked as containing spoilers.`}
            >
              <div className="space-y-8">
                {/* Overall Thoughts */}
                {game.overallThoughts && (
                  <section className="glass-panel rounded-2xl p-6 sm:p-8 space-y-3">
                    <h2 className="text-xs font-medium tracking-[0.16em] text-[#D4AF6A] uppercase">
                      Overall Thoughts
                    </h2>
                    <SpoilerGuard
                      isSpoiler={game.spoilers.overallThoughts}
                      label="Overall thoughts contain story spoilers."
                    >
                      <p className="text-base text-[#E6E8EC] leading-[1.8] max-w-[68ch] whitespace-pre-line">
                        {game.overallThoughts}
                      </p>
                    </SpoilerGuard>
                  </section>
                )}

                {/* Liked & Disliked Side-by-Side on Desktop, Stacked on Mobile */}
                {(game.liked.length > 0 || game.disliked.length > 0) && (
                  <section className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    {game.liked.length > 0 && (
                      <div className="glass-panel rounded-2xl p-6 space-y-4">
                        <h2 className="text-xs font-medium tracking-[0.16em] text-[#D4AF6A] uppercase">
                          What I Liked
                        </h2>
                        <SpoilerGuard
                          isSpoiler={game.spoilers.liked}
                          label="Highlights list contains spoilers."
                        >
                          <ul className="space-y-3 text-sm text-[#DDE2EA] leading-relaxed">
                            {game.liked.map((point, idx) => (
                              <li key={idx} className="flex items-start gap-3">
                                <span
                                  aria-hidden="true"
                                  className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#D4AF6A]"
                                />
                                <span>{point}</span>
                              </li>
                            ))}
                          </ul>
                        </SpoilerGuard>
                      </div>
                    )}

                    {game.disliked.length > 0 && (
                      <div className="glass-panel rounded-2xl p-6 space-y-4">
                        <h2 className="text-xs font-medium tracking-[0.16em] text-[#9BA3B0] uppercase">
                          What I Didn&apos;t Like
                        </h2>
                        <SpoilerGuard
                          isSpoiler={game.spoilers.disliked}
                          label="Criticisms list contains spoilers."
                        >
                          <ul className="space-y-3 text-sm text-[#BAC2CE] leading-relaxed">
                            {game.disliked.map((point, idx) => (
                              <li key={idx} className="flex items-start gap-3">
                                <span
                                  aria-hidden="true"
                                  className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-white/35"
                                />
                                <span>{point}</span>
                              </li>
                            ))}
                          </ul>
                        </SpoilerGuard>
                      </div>
                    )}
                  </section>
                )}

                {/* Favourite Moment */}
                {game.favoriteMoment && (
                  <section className="glass-panel rounded-2xl p-6 sm:p-8 space-y-4">
                    <h2 className="text-xs font-medium tracking-[0.16em] text-[#D4AF6A] uppercase">
                      Favourite Moment
                    </h2>
                    <SpoilerGuard
                      isSpoiler={game.spoilers.favoriteMoment}
                      label="This memorable scene contains spoilers."
                    >
                      <blockquote className="font-display italic text-lg sm:text-xl text-[#F2F0EB] leading-relaxed">
                        &ldquo;{game.favoriteMoment}&rdquo;
                      </blockquote>
                    </SpoilerGuard>
                  </section>
                )}

                {/* Optional Category Ratings (Independent of Manual Overall Score) */}
                {activeCategoryRatings.length > 0 && (
                  <section className="glass-panel rounded-2xl p-6 sm:p-8 space-y-5">
                    <div className="flex items-baseline justify-between gap-2">
                      <h2 className="text-xs font-medium tracking-[0.16em] text-[#D4AF6A] uppercase">
                        Category Breakdown
                      </h2>
                      <span className="text-[11px] text-[#697282]">
                        Independent of overall score
                      </span>
                    </div>
                    <div className="space-y-4">
                      {activeCategoryRatings.map(({ key, label }) => {
                        const score = game.categoryRatings[key] as number;
                        return (
                          <div key={key} className="space-y-1.5">
                            <div className="flex items-center justify-between text-sm">
                              <span className="text-[#E6E8EC]">{label}</span>
                              <span className="font-mono font-medium tabular-nums text-[#D4AF6A]">
                                {formatRating(score)}
                                <span className="text-[#697282]"> / 10</span>
                              </span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
                              <div
                                className="h-full rounded-full bg-[#D4AF6A]"
                                style={{ width: `${(score / 10) * 100}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                )}

                {/* Personal Tags */}
                {game.personalTags.length > 0 && (
                  <section className="space-y-2 border-t border-white/[0.08] pt-6">
                    <h2 className="text-xs font-medium tracking-[0.16em] text-[#697282] uppercase">
                      Personal Tags
                    </h2>
                    <p className="text-sm text-[#C7CDD6]">
                      {game.personalTags.join(' · ')}
                    </p>
                  </section>
                )}
              </div>
            </SpoilerGuard>
          </div>

          {/* Right Sidebar: Hairline Game Facts Definition List */}
          <aside className="lg:col-span-4 space-y-6">
            <div className="glass-panel rounded-2xl p-6 space-y-4">
              <h2 className="text-xs font-medium tracking-[0.16em] text-[#9BA3B0] uppercase">
                Game Facts
              </h2>
              <dl className="divide-y divide-white/[0.07]">
                {facts.map((fact) => (
                  <div
                    key={fact.label}
                    className="flex items-baseline justify-between gap-4 py-3 text-sm"
                  >
                    <dt className="text-[#9BA3B0] shrink-0">{fact.label}</dt>
                    <dd className="text-right font-medium text-[#F2F0EB] break-words">
                      {fact.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </aside>
        </div>

        {/* Screenshots Gallery */}
        {game.screenshots.length > 0 && (
          <section aria-label="Screenshots gallery" className="mt-14 space-y-5">
            <div className="flex items-baseline justify-between border-t border-white/[0.08] pt-8">
              <h2 className="font-display text-2xl font-medium text-[#F2F0EB]">
                Screenshots
              </h2>
              <span className="font-mono text-xs text-[#697282] tabular-nums">
                {game.screenshots.length}{' '}
                {game.screenshots.length === 1 ? 'image' : 'images'}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {game.screenshots.map((url, idx) => (
                <button
                  key={`${url}-${idx}`}
                  type="button"
                  onClick={() => setLightboxIndex(idx)}
                  aria-label={`View screenshot ${idx + 1} of ${game.title} fullscreen`}
                  className="group overflow-hidden rounded-xl border border-white/10 text-left transition-colors hover:border-[#D4AF6A]/50 cursor-pointer"
                >
                  <CoverArtwork
                    src={url}
                    alt={`${game.title} screenshot ${idx + 1}`}
                    title={game.title}
                    aspect="screenshot"
                    className="group-hover:[&_img]:scale-[1.03]"
                  />
                </button>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Fullscreen Lightbox */}
      {lightboxIndex !== null && game.screenshots[lightboxIndex] && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Screenshot viewer"
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/92 p-4 sm:p-8 backdrop-blur-md"
          onClick={() => setLightboxIndex(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxIndex(null)}
            aria-label="Close screenshot viewer"
            className="fixed top-5 right-5 flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/60 text-[#F2F0EB] hover:border-[#D4AF6A] hover:text-[#D4AF6A] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>

          {game.screenshots.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIndex(
                    (lightboxIndex - 1 + game.screenshots.length) % game.screenshots.length
                  );
                }}
                aria-label="Previous screenshot"
                className="fixed left-4 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/60 text-[#F2F0EB] hover:border-[#D4AF6A] cursor-pointer"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIndex((lightboxIndex + 1) % game.screenshots.length);
                }}
                aria-label="Next screenshot"
                className="fixed right-4 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/60 text-[#F2F0EB] hover:border-[#D4AF6A] cursor-pointer"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}

          <div
            className="max-h-[85vh] max-w-5xl space-y-3 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={game.screenshots[lightboxIndex]}
              alt={`${game.title} screenshot ${lightboxIndex + 1}`}
              referrerPolicy="no-referrer"
              className="max-h-[78vh] w-auto max-w-full rounded-xl border border-white/15 object-contain mx-auto"
            />
            <p className="font-mono text-xs text-[#9BA3B0] tabular-nums">
              {game.title} · {lightboxIndex + 1} / {game.screenshots.length}
            </p>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={deleteConfirmOpen}
        title={`Delete "${game.title}"?`}
        description="This permanently removes the game entry, ratings, and written review from Firestore. This action cannot be undone."
        confirmLabel="Delete Permanently"
        destructive
        busy={deleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteConfirmOpen(false)}
      />
    </article>
  );
}
