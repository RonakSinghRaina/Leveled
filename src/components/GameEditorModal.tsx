import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ExternalLink,
  Plus,
  Search,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {
  BLUEPRINT_LIMITS,
  GAME_PLATFORMS,
  GAME_STATUSES,
  REPLAY_VALUES,
  SUGGESTED_GENRES,
  SUGGESTED_PERSONAL_TAGS,
  type CategoryRatings,
  type GameEntry,
  type GameFormValues,
  type GamePlatform,
  type GameStatus,
  type RawgSearchResult,
  type ReplayValue,
} from '../types/game';
import { useGames } from '../context/GamesContext';
import { searchRawgGames } from '../lib/rawg';
import { validateGameForm } from '../utils/gameCalculations';
import { GameCard } from './GameCard';
import { ConfirmDialog } from './ConfirmDialog';

const EMPTY_CATEGORY_RATINGS: CategoryRatings = {
  story: null,
  gameplay: null,
  graphics: null,
  soundtrack: null,
  worldBuilding: null,
};

const HALF_STEP_OPTIONS: number[] = Array.from({ length: 21 }, (_, i) => i * 0.5).reverse();

function buildInitialValues(mode: 'create' | 'edit' | 'duplicate', target: GameEntry | null): GameFormValues {
  if (!target || mode === 'create') {
    return {
      title: '',
      coverUrl: '',
      bannerUrl: '',
      platform: 'PC',
      customPlatform: '',
      genres: [],
      releaseYear: new Date().getFullYear(),
      status: 'Completed',
      rating: null,
      hoursPlayed: null,
      dateStarted: '',
      dateFinished: '',
      liked: [],
      disliked: [],
      overallThoughts: '',
      isFavorite: false,
      developer: '',
      franchise: '',
      playthroughs: 1,
      favoriteMoment: '',
      personalTags: [],
      replayValue: '',
      screenshots: [],
      categoryRatings: { ...EMPTY_CATEGORY_RATINGS },
      spoilers: {
        wholeReview: false,
        overallThoughts: false,
        liked: false,
        disliked: false,
        favoriteMoment: false,
      },
      isSample: false,
    };
  }

  return {
    slug: mode === 'edit' ? target.slug : undefined,
    title: mode === 'duplicate' ? `${target.title} (Copy)` : target.title,
    coverUrl: target.coverUrl,
    bannerUrl: target.bannerUrl,
    platform: target.platform,
    customPlatform: target.customPlatform,
    genres: [...target.genres],
    releaseYear: target.releaseYear,
    status: target.status,
    rating: target.rating,
    hoursPlayed: target.hoursPlayed,
    dateStarted: target.dateStarted,
    dateFinished: target.dateFinished,
    liked: [...target.liked],
    disliked: [...target.disliked],
    overallThoughts: target.overallThoughts,
    isFavorite: target.isFavorite,
    developer: target.developer,
    franchise: target.franchise,
    playthroughs: target.playthroughs,
    favoriteMoment: target.favoriteMoment,
    personalTags: [...target.personalTags],
    replayValue: target.replayValue,
    screenshots: [...target.screenshots],
    categoryRatings: { ...target.categoryRatings },
    spoilers: { ...target.spoilers },
    isSample: mode === 'edit' ? target.isSample : false,
  };
}

export function GameEditorModal() {
  const { editorState, closeEditor, saveGame, showToast } = useGames();
  const navigate = useNavigate();

  const [values, setValues] = useState<GameFormValues>(() =>
    buildInitialValues(editorState.mode, editorState.targetGame)
  );
  const [initialSnapshot, setInitialSnapshot] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [discardDialogOpen, setDiscardDialogOpen] = useState(false);

  // Dynamic input helpers
  const [genreInput, setGenreInput] = useState('');
  const [likedInput, setLikedInput] = useState('');
  const [dislikedInput, setDislikedInput] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [screenshotInput, setScreenshotInput] = useState('');

  // Free personal-use RAWG lookup state
  const [rawgQuery, setRawgQuery] = useState('');
  const [rawgLoading, setRawgLoading] = useState(false);
  const [rawgResults, setRawgResults] = useState<RawgSearchResult[]>([]);
  const [rawgMessage, setRawgMessage] = useState<string | null>(null);

  useEffect(() => {
    if (editorState.open) {
      const next = buildInitialValues(editorState.mode, editorState.targetGame);
      setValues(next);
      setInitialSnapshot(JSON.stringify(next));
      setErrors({});
      setRawgResults([]);
      setRawgMessage(null);
      setRawgQuery(next.title);
      setGenreInput('');
      setLikedInput('');
      setDislikedInput('');
      setTagInput('');
      setScreenshotInput('');
    }
  }, [editorState.open, editorState.mode, editorState.targetGame]);

  const isDirty = useMemo(
    () => editorState.open && JSON.stringify(values) !== initialSnapshot,
    [editorState.open, values, initialSnapshot]
  );

  // Warn browser tab close if unsaved changes exist
  useEffect(() => {
    if (!isDirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isDirty]);

  const attemptClose = () => {
    if (submitting) return;
    if (isDirty) {
      setDiscardDialogOpen(true);
    } else {
      closeEditor();
    }
  };

  useEffect(() => {
    if (!editorState.open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !discardDialogOpen) {
        attemptClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (!editorState.open) return null;

  const previewGame: GameEntry = {
    ...values,
    id: editorState.targetGame?.id || 'live-preview',
    slug: editorState.targetGame?.slug || 'live-preview',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const addGenre = (genre: string) => {
    const clean = genre.trim();
    if (!clean) return;
    if (values.genres.length >= BLUEPRINT_LIMITS.maxGenres) return;
    if (values.genres.some((g) => g.toLowerCase() === clean.toLowerCase())) return;
    setValues((prev) => ({ ...prev, genres: [...prev.genres, clean] }));
    setGenreInput('');
  };

  const addPersonalTag = (tag: string) => {
    const clean = tag.trim();
    if (!clean) return;
    if (values.personalTags.length >= BLUEPRINT_LIMITS.maxPersonalTags) return;
    if (values.personalTags.some((t) => t.toLowerCase() === clean.toLowerCase())) return;
    setValues((prev) => ({ ...prev, personalTags: [...prev.personalTags, clean] }));
    setTagInput('');
  };

  const addBullet = (field: 'liked' | 'disliked', text: string) => {
    const clean = text.trim();
    if (!clean) return;
    const max = field === 'liked' ? BLUEPRINT_LIMITS.maxLiked : BLUEPRINT_LIMITS.maxDisliked;
    if (values[field].length >= max) return;
    setValues((prev) => ({ ...prev, [field]: [...prev[field], clean] }));
    if (field === 'liked') setLikedInput('');
    else setDislikedInput('');
  };

  const addScreenshot = (url: string) => {
    const clean = url.trim();
    if (!clean || values.screenshots.length >= BLUEPRINT_LIMITS.maxScreenshots) return;
    if (values.screenshots.includes(clean)) return;
    setValues((prev) => ({ ...prev, screenshots: [...prev.screenshots, clean] }));
    setScreenshotInput('');
  };

  const handleRawgSearch = async () => {
    const q = (rawgQuery || values.title).trim();
    if (!q) {
      setRawgMessage('Enter a game title first to search RAWG artwork.');
      return;
    }
    setRawgLoading(true);
    setRawgMessage(null);
    const res = await searchRawgGames(q);
    setRawgLoading(false);
    setRawgResults(res.results);
    if (res.error) {
      setRawgMessage(res.error);
    } else if (res.results.length === 0) {
      setRawgMessage('No matching titles found on RAWG. You can paste image URLs manually below.');
    }
  };

  const applyRawgResult = (item: RawgSearchResult) => {
    setValues((prev) => ({
      ...prev,
      title: prev.title.trim() ? prev.title : item.title,
      coverUrl: item.backgroundImage || prev.coverUrl,
      bannerUrl: item.backgroundImage || prev.bannerUrl,
      releaseYear: item.releaseYear || prev.releaseYear,
      genres:
        prev.genres.length === 0 && item.genres.length > 0
          ? item.genres.slice(0, BLUEPRINT_LIMITS.maxGenres)
          : prev.genres,
      screenshots:
        prev.screenshots.length === 0 && item.shortScreenshots.length > 0
          ? item.shortScreenshots.slice(0, BLUEPRINT_LIMITS.maxScreenshots)
          : prev.screenshots,
    }));
    setRawgResults([]);
    showToast(`Applied artwork & metadata from RAWG for "${item.title}".`, 'success');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validateGameForm(values);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      showToast('Please fix the highlighted fields before saving.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const saved = await saveGame(
        values,
        editorState.mode === 'edit' ? editorState.targetGame?.id : undefined
      );
      closeEditor();
      navigate(`/games/${saved.slug}`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to save game to Firestore.',
        'error'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const heading =
    editorState.mode === 'edit'
      ? `Edit "${editorState.targetGame?.title}"`
      : editorState.mode === 'duplicate'
        ? 'Duplicate Game Entry'
        : 'Add a Game to Your Log';

  return (
    <>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="game-editor-title"
        className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/80 p-3 sm:p-6 backdrop-blur-sm"
        onClick={attemptClose}
      >
        <div
          className="glass-panel-strong my-4 w-full max-w-5xl rounded-2xl overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Modal Header */}
          <div className="flex items-center justify-between gap-4 border-b border-white/[0.08] px-5 py-4 sm:px-7">
            <div>
              <h2 id="game-editor-title" className="font-display text-xl sm:text-2xl font-medium text-[#F2F0EB]">
                {heading}
              </h2>
              <p className="text-xs text-[#9BA3B0]">
                Optional fields are clearly labelled and hidden on the detail page when left blank.
              </p>
            </div>
            <button
              type="button"
              onClick={attemptClose}
              aria-label="Close editor"
              className="flex h-10 w-10 items-center justify-center rounded-lg text-[#9BA3B0] hover:bg-white/[0.06] hover:text-[#F2F0EB] cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-[1fr_270px]">
            {/* Left Scrollable 9-Section Form */}
            <div className="max-h-[75vh] overflow-y-auto px-5 py-6 sm:px-7 space-y-9">
              {/* SECTION 1: BASIC INFORMATION */}
              <fieldset className="space-y-4">
                <legend className="text-xs font-medium tracking-[0.16em] text-[#D4AF6A] uppercase">
                  1. Basic Information
                </legend>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
                  <div className="sm:col-span-8 space-y-1.5">
                    <label htmlFor="field-title" className="block text-xs font-medium text-[#E6E8EC]">
                      Game Title <span className="text-[#D4AF6A]">*</span>
                    </label>
                    <input
                      id="field-title"
                      type="text"
                      required
                      value={values.title}
                      onChange={(e) => setValues((p) => ({ ...p, title: e.target.value }))}
                      placeholder="e.g. Red Dead Redemption 2"
                      className="min-h-[42px] w-full rounded-lg border border-white/10 bg-[#0B0D12] px-3.5 text-sm text-[#F2F0EB] focus:border-[#D4AF6A] focus:outline-none"
                    />
                    {errors.title && <p className="text-xs text-rose-400">{errors.title}</p>}
                  </div>

                  <div className="sm:col-span-4 space-y-1.5">
                    <label htmlFor="field-year" className="block text-xs font-medium text-[#E6E8EC]">
                      Release Year <span className="text-[#D4AF6A]">*</span>
                    </label>
                    <input
                      id="field-year"
                      type="number"
                      min={BLUEPRINT_LIMITS.minYear}
                      max={BLUEPRINT_LIMITS.maxYear}
                      value={values.releaseYear}
                      onChange={(e) =>
                        setValues((p) => ({ ...p, releaseYear: Number(e.target.value) }))
                      }
                      className="min-h-[42px] w-full rounded-lg border border-white/10 bg-[#0B0D12] px-3.5 font-mono text-sm text-[#F2F0EB] focus:border-[#D4AF6A] focus:outline-none"
                    />
                    {errors.releaseYear && (
                      <p className="text-xs text-rose-400">{errors.releaseYear}</p>
                    )}
                  </div>
                </div>

                <label className="inline-flex items-center gap-2.5 text-sm text-[#E6E8EC] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={values.isFavorite}
                    onChange={(e) => setValues((p) => ({ ...p, isFavorite: e.target.checked }))}
                    className="h-4 w-4 accent-[#D4AF6A]"
                  />
                  <Star className="h-4 w-4 text-[#D4AF6A]" aria-hidden="true" />
                  <span>Mark as a personal favourite</span>
                </label>
              </fieldset>

              {/* SECTION 2: COVER & BANNER ARTWORK (Free RAWG Lookup + Manual URLs — Spark Plan Only) */}
              <fieldset className="space-y-4 border-t border-white/[0.07] pt-7">
                <legend className="text-xs font-medium tracking-[0.16em] text-[#D4AF6A] uppercase">
                  2. Cover &amp; Banner Artwork
                </legend>

                {/* Free Personal-Use RAWG Lookup Box */}
                <div className="rounded-xl border border-white/[0.08] bg-[#0D1017]/80 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#F2F0EB]">
                      <Sparkles className="h-3.5 w-3.5 text-[#D4AF6A]" aria-hidden="true" />
                      <span>Artwork Lookup (Free Personal-Use RAWG Tier)</span>
                    </span>
                    <a
                      href="https://rawg.io/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] text-[#9BA3B0] hover:text-[#D4AF6A]"
                    >
                      <span>Powered by RAWG</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={rawgQuery}
                      onChange={(e) => setRawgQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          void handleRawgSearch();
                        }
                      }}
                      placeholder="Search game title on RAWG..."
                      className="min-h-[40px] flex-1 rounded-lg border border-white/10 bg-[#0A0B0E] px-3 text-xs text-[#F2F0EB] focus:border-[#D4AF6A] focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={rawgLoading}
                      onClick={() => void handleRawgSearch()}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF6A]/45 bg-[#D4AF6A]/15 px-3.5 text-xs font-medium text-[#E4C88E] hover:bg-[#D4AF6A]/25 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <Search className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{rawgLoading ? 'Searching...' : 'Look Up'}</span>
                    </button>
                  </div>

                  {rawgMessage && (
                    <p className="text-xs text-[#9BA3B0] leading-relaxed">{rawgMessage}</p>
                  )}

                  {rawgResults.length > 0 && (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 max-h-56 overflow-y-auto pt-1">
                      {rawgResults.map((item) => (
                        <button
                          key={item.rawgId}
                          type="button"
                          onClick={() => applyRawgResult(item)}
                          className="flex items-center gap-3 rounded-lg border border-white/10 bg-[#121620] p-2 text-left hover:border-[#D4AF6A]/60 transition-colors cursor-pointer"
                        >
                          {item.backgroundImage ? (
                            <img
                              src={item.backgroundImage}
                              alt={item.title}
                              referrerPolicy="no-referrer"
                              className="h-12 w-16 shrink-0 rounded object-cover"
                            />
                          ) : (
                            <div className="h-12 w-16 shrink-0 rounded bg-[#1B202C]" />
                          )}
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-[#F2F0EB] truncate">
                              {item.title}
                            </p>
                            <p className="text-[11px] text-[#9BA3B0] truncate">
                              {item.releaseYear || 'Year N/A'}
                              {item.genres[0] ? ` · ${item.genres[0]}` : ''}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Manual URL Inputs (Always available & overrideable) */}
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <label htmlFor="field-cover" className="block text-xs font-medium text-[#E6E8EC]">
                      Portrait Cover Image URL <span className="text-[#9BA3B0] font-normal">(recommended 3:4 vertical artwork)</span>
                    </label>
                    <input
                      id="field-cover"
                      type="text"
                      value={values.coverUrl}
                      onChange={(e) => setValues((p) => ({ ...p, coverUrl: e.target.value }))}
                      placeholder="https://... (paste any direct portrait cover image URL)"
                      className="min-h-[42px] w-full rounded-lg border border-white/10 bg-[#0B0D12] px-3.5 text-sm text-[#F2F0EB] focus:border-[#D4AF6A] focus:outline-none"
                    />
                    {errors.coverUrl && <p className="text-xs text-rose-400">{errors.coverUrl}</p>}
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="field-banner" className="block text-xs font-medium text-[#E6E8EC]">
                      Wide Banner Image URL <span className="text-[#697282] font-normal">(Optional — 16:9 for hero &amp; detail page)</span>
                    </label>
                    <input
                      id="field-banner"
                      type="text"
                      value={values.bannerUrl}
                      onChange={(e) => setValues((p) => ({ ...p, bannerUrl: e.target.value }))}
                      placeholder="https://... (optional widescreen key art)"
                      className="min-h-[42px] w-full rounded-lg border border-white/10 bg-[#0B0D12] px-3.5 text-sm text-[#F2F0EB] focus:border-[#D4AF6A] focus:outline-none"
                    />
                    {errors.bannerUrl && <p className="text-xs text-rose-400">{errors.bannerUrl}</p>}
                  </div>
                </div>
              </fieldset>

              {/* SECTION 3: PLATFORM & GENRE */}
              <fieldset className="space-y-4 border-t border-white/[0.07] pt-7">
                <legend className="text-xs font-medium tracking-[0.16em] text-[#D4AF6A] uppercase">
                  3. Platform &amp; Genres
                </legend>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label htmlFor="field-platform" className="block text-xs font-medium text-[#E6E8EC]">
                      Platform <span className="text-[#D4AF6A]">*</span>
                    </label>
                    <select
                      id="field-platform"
                      value={values.platform}
                      onChange={(e) =>
                        setValues((p) => ({ ...p, platform: e.target.value as GamePlatform }))
                      }
                      className="min-h-[42px] w-full rounded-lg border border-white/10 bg-[#0B0D12] px-3 text-sm text-[#F2F0EB] focus:border-[#D4AF6A] focus:outline-none"
                    >
                      {GAME_PLATFORMS.map((plat) => (
                        <option key={plat} value={plat} className="bg-[#11131A]">
                          {plat}
                        </option>
                      ))}
                    </select>
                  </div>

                  {values.platform === 'Custom' && (
                    <div className="space-y-1.5">
                      <label htmlFor="field-custom-plat" className="block text-xs font-medium text-[#E6E8EC]">
                        Custom Platform Name <span className="text-[#D4AF6A]">*</span>
                      </label>
                      <input
                        id="field-custom-plat"
                        type="text"
                        value={values.customPlatform}
                        onChange={(e) =>
                          setValues((p) => ({ ...p, customPlatform: e.target.value }))
                        }
                        placeholder="e.g. Steam Deck, PS3, Game Boy"
                        className="min-h-[42px] w-full rounded-lg border border-white/10 bg-[#0B0D12] px-3.5 text-sm text-[#F2F0EB] focus:border-[#D4AF6A] focus:outline-none"
                      />
                      {errors.customPlatform && (
                        <p className="text-xs text-rose-400">{errors.customPlatform}</p>
                      )}
                    </div>
                  )}
                </div>

                {/* Multi-Genre Tag Editor */}
                <div className="space-y-2">
                  <label htmlFor="field-genre-input" className="block text-xs font-medium text-[#E6E8EC]">
                    Genres ({values.genres.length}/{BLUEPRINT_LIMITS.maxGenres})
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="field-genre-input"
                      type="text"
                      value={genreInput}
                      onChange={(e) => setGenreInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addGenre(genreInput);
                        }
                      }}
                      placeholder="Type a genre and press Enter..."
                      className="min-h-[40px] flex-1 rounded-lg border border-white/10 bg-[#0B0D12] px-3 text-sm text-[#F2F0EB] focus:border-[#D4AF6A] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => addGenre(genreInput)}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/12 px-3 text-xs font-medium text-[#F2F0EB] hover:border-[#D4AF6A]/50 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add</span>
                    </button>
                  </div>

                  {values.genres.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {values.genres.map((g) => (
                        <button
                          key={g}
                          type="button"
                          onClick={() =>
                            setValues((p) => ({
                              ...p,
                              genres: p.genres.filter((item) => item !== g),
                            }))
                          }
                          className="inline-flex items-center gap-1.5 rounded-md border border-[#D4AF6A]/40 bg-[#D4AF6A]/10 px-2.5 py-1 text-xs text-[#E4C88E] hover:bg-rose-950/50 hover:border-rose-400/50 hover:text-rose-200 cursor-pointer"
                        >
                          <span>{g}</span>
                          <X className="h-3 w-3" />
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {SUGGESTED_GENRES.filter((sg) => !values.genres.includes(sg))
                      .slice(0, 10)
                      .map((sg) => (
                        <button
                          key={sg}
                          type="button"
                          onClick={() => addGenre(sg)}
                          className="rounded-md border border-white/[0.08] px-2 py-1 text-[11px] text-[#9BA3B0] hover:border-white/25 hover:text-[#F2F0EB] cursor-pointer"
                        >
                          + {sg}
                        </button>
                      ))}
                  </div>
                </div>
              </fieldset>

              {/* SECTION 4: PLAYING INFORMATION */}
              <fieldset className="space-y-4 border-t border-white/[0.07] pt-7">
                <legend className="text-xs font-medium tracking-[0.16em] text-[#D4AF6A] uppercase">
                  4. Playing Information
                </legend>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <label htmlFor="field-status" className="block text-xs font-medium text-[#E6E8EC]">
                      Status <span className="text-[#D4AF6A]">*</span>
                    </label>
                    <select
                      id="field-status"
                      value={values.status}
                      onChange={(e) =>
                        setValues((p) => ({ ...p, status: e.target.value as GameStatus }))
                      }
                      className="min-h-[42px] w-full rounded-lg border border-white/10 bg-[#0B0D12] px-3 text-sm text-[#F2F0EB] focus:border-[#D4AF6A] focus:outline-none"
                    >
                      {GAME_STATUSES.map((s) => (
                        <option key={s} value={s} className="bg-[#11131A]">
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="field-hours" className="block text-xs font-medium text-[#E6E8EC]">
                      Hours Played <span className="text-[#697282] font-normal">(Optional)</span>
                    </label>
                    <input
                      id="field-hours"
                      type="number"
                      step="0.5"
                      min={0}
                      value={values.hoursPlayed ?? ''}
                      onChange={(e) =>
                        setValues((p) => ({
                          ...p,
                          hoursPlayed: e.target.value === '' ? null : Number(e.target.value),
                        }))
                      }
                      placeholder="e.g. 64"
                      className="min-h-[42px] w-full rounded-lg border border-white/10 bg-[#0B0D12] px-3.5 font-mono text-sm text-[#F2F0EB] focus:border-[#D4AF6A] focus:outline-none"
                    />
                    {errors.hoursPlayed && (
                      <p className="text-xs text-rose-400">{errors.hoursPlayed}</p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="field-playthroughs" className="block text-xs font-medium text-[#E6E8EC]">
                      Playthroughs <span className="text-[#697282] font-normal">(Optional)</span>
                    </label>
                    <input
                      id="field-playthroughs"
                      type="number"
                      min={0}
                      max={100}
                      value={values.playthroughs ?? ''}
                      onChange={(e) =>
                        setValues((p) => ({
                          ...p,
                          playthroughs: e.target.value === '' ? null : Number(e.target.value),
                        }))
                      }
                      placeholder="1"
                      className="min-h-[42px] w-full rounded-lg border border-white/10 bg-[#0B0D12] px-3.5 font-mono text-sm text-[#F2F0EB] focus:border-[#D4AF6A] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <label htmlFor="field-started" className="block text-xs font-medium text-[#E6E8EC]">
                      Date Started <span className="text-[#697282] font-normal">(Optional)</span>
                    </label>
                    <input
                      id="field-started"
                      type="date"
                      value={values.dateStarted}
                      onChange={(e) => setValues((p) => ({ ...p, dateStarted: e.target.value }))}
                      className="min-h-[42px] w-full rounded-lg border border-white/10 bg-[#0B0D12] px-3 text-sm text-[#F2F0EB] focus:border-[#D4AF6A] focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="field-finished" className="block text-xs font-medium text-[#E6E8EC]">
                      Date Finished <span className="text-[#697282] font-normal">(Optional)</span>
                    </label>
                    <input
                      id="field-finished"
                      type="date"
                      value={values.dateFinished}
                      onChange={(e) => setValues((p) => ({ ...p, dateFinished: e.target.value }))}
                      className="min-h-[42px] w-full rounded-lg border border-white/10 bg-[#0B0D12] px-3 text-sm text-[#F2F0EB] focus:border-[#D4AF6A] focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="field-replay" className="block text-xs font-medium text-[#E6E8EC]">
                      Replay Value <span className="text-[#697282] font-normal">(Optional)</span>
                    </label>
                    <select
                      id="field-replay"
                      value={values.replayValue}
                      onChange={(e) =>
                        setValues((p) => ({ ...p, replayValue: e.target.value as ReplayValue | '' }))
                      }
                      className="min-h-[42px] w-full rounded-lg border border-white/10 bg-[#0B0D12] px-3 text-sm text-[#F2F0EB] focus:border-[#D4AF6A] focus:outline-none"
                    >
                      <option value="">Not specified</option>
                      {REPLAY_VALUES.map((rv) => (
                        <option key={rv} value={rv} className="bg-[#11131A]">
                          {rv}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </fieldset>

              {/* SECTION 5: RATINGS */}
              <fieldset className="space-y-4 border-t border-white/[0.07] pt-7">
                <legend className="text-xs font-medium tracking-[0.16em] text-[#D4AF6A] uppercase">
                  5. Ratings
                </legend>
                <div className="space-y-1.5 max-w-xs">
                  <label htmlFor="field-rating" className="block text-xs font-medium text-[#E6E8EC]">
                    Overall Rating (0–10, 0.5 steps){' '}
                    <span className="text-[#697282] font-normal">(Leave empty if still playing)</span>
                  </label>
                  <select
                    id="field-rating"
                    value={values.rating === null ? '' : String(values.rating)}
                    onChange={(e) =>
                      setValues((p) => ({
                        ...p,
                        rating: e.target.value === '' ? null : Number(e.target.value),
                      }))
                    }
                    className="min-h-[42px] w-full rounded-lg border border-white/10 bg-[#0B0D12] px-3 font-mono text-sm text-[#F2F0EB] focus:border-[#D4AF6A] focus:outline-none"
                  >
                    <option value="">Unrated</option>
                    {HALF_STEP_OPTIONS.map((score) => (
                      <option key={score} value={score} className="bg-[#11131A]">
                        {score.toFixed(1)} / 10
                      </option>
                    ))}
                  </select>
                  {errors.rating && <p className="text-xs text-rose-400">{errors.rating}</p>}
                </div>

                {/* Optional Category Ratings */}
                <div className="space-y-3 rounded-xl border border-white/[0.07] bg-[#0D1017]/60 p-4">
                  <div>
                    <p className="text-xs font-medium text-[#E6E8EC]">
                      Optional Category Ratings
                    </p>
                    <p className="text-[11px] text-[#697282]">
                      These never overwrite or auto-calculate your manual overall score.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                    {(
                      [
                        ['story', 'Story'],
                        ['gameplay', 'Gameplay'],
                        ['graphics', 'Graphics'],
                        ['soundtrack', 'Soundtrack'],
                        ['worldBuilding', 'World'],
                      ] as const
                    ).map(([key, label]) => (
                      <div key={key} className="space-y-1">
                        <label
                          htmlFor={`cat-${key}`}
                          className="block text-[11px] text-[#9BA3B0]"
                        >
                          {label}
                        </label>
                        <select
                          id={`cat-${key}`}
                          value={
                            values.categoryRatings[key] === null
                              ? ''
                              : String(values.categoryRatings[key])
                          }
                          onChange={(e) =>
                            setValues((p) => ({
                              ...p,
                              categoryRatings: {
                                ...p.categoryRatings,
                                [key]: e.target.value === '' ? null : Number(e.target.value),
                              },
                            }))
                          }
                          className="min-h-[38px] w-full rounded-lg border border-white/10 bg-[#0A0B0E] px-2 font-mono text-xs text-[#F2F0EB] focus:border-[#D4AF6A] focus:outline-none"
                        >
                          <option value="">—</option>
                          {HALF_STEP_OPTIONS.map((score) => (
                            <option key={score} value={score} className="bg-[#11131A]">
                              {score.toFixed(1)}
                            </option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>
                </div>
              </fieldset>

              {/* SECTION 6: REVIEW & SPOILER PROTECTION */}
              <fieldset className="space-y-5 border-t border-white/[0.07] pt-7">
                <legend className="text-xs font-medium tracking-[0.16em] text-[#D4AF6A] uppercase">
                  6. Personal Review &amp; Spoiler Settings
                </legend>

                <div className="space-y-1.5">
                  <label htmlFor="field-thoughts" className="block text-xs font-medium text-[#E6E8EC]">
                    Overall Thoughts
                  </label>
                  <textarea
                    id="field-thoughts"
                    rows={4}
                    value={values.overallThoughts}
                    onChange={(e) =>
                      setValues((p) => ({ ...p, overallThoughts: e.target.value }))
                    }
                    placeholder="Write your honest personal takeaway..."
                    className="w-full rounded-lg border border-white/10 bg-[#0B0D12] p-3.5 text-sm text-[#F2F0EB] leading-relaxed focus:border-[#D4AF6A] focus:outline-none"
                  />
                  {errors.overallThoughts && (
                    <p className="text-xs text-rose-400">{errors.overallThoughts}</p>
                  )}
                </div>

                {/* Liked & Disliked Multi-Bullet Builders */}
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  {/* Liked */}
                  <div className="space-y-2">
                    <label htmlFor="field-liked" className="block text-xs font-medium text-[#D4AF6A]">
                      What I Liked ({values.liked.length}/{BLUEPRINT_LIMITS.maxLiked})
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="field-liked"
                        type="text"
                        value={likedInput}
                        onChange={(e) => setLikedInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addBullet('liked', likedInput);
                          }
                        }}
                        placeholder="Add a highlight..."
                        className="min-h-[38px] flex-1 rounded-lg border border-white/10 bg-[#0B0D12] px-3 text-xs text-[#F2F0EB] focus:border-[#D4AF6A] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => addBullet('liked', likedInput)}
                        className="rounded-lg border border-white/12 px-2.5 text-xs text-[#F2F0EB] hover:border-[#D4AF6A]/50 cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <ul className="space-y-1.5">
                      {values.liked.map((pt, idx) => (
                        <li
                          key={idx}
                          className="flex items-start justify-between gap-2 rounded-lg border border-white/[0.06] bg-[#0D1017] px-3 py-2 text-xs text-[#DDE2EA]"
                        >
                          <span>{pt}</span>
                          <button
                            type="button"
                            aria-label="Remove liked point"
                            onClick={() =>
                              setValues((p) => ({
                                ...p,
                                liked: p.liked.filter((_, i) => i !== idx),
                              }))
                            }
                            className="text-[#697282] hover:text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Disliked */}
                  <div className="space-y-2">
                    <label htmlFor="field-disliked" className="block text-xs font-medium text-[#9BA3B0]">
                      What I Didn&apos;t Like ({values.disliked.length}/{BLUEPRINT_LIMITS.maxDisliked})
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="field-disliked"
                        type="text"
                        value={dislikedInput}
                        onChange={(e) => setDislikedInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addBullet('disliked', dislikedInput);
                          }
                        }}
                        placeholder="Add a criticism..."
                        className="min-h-[38px] flex-1 rounded-lg border border-white/10 bg-[#0B0D12] px-3 text-xs text-[#F2F0EB] focus:border-[#D4AF6A] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => addBullet('disliked', dislikedInput)}
                        className="rounded-lg border border-white/12 px-2.5 text-xs text-[#F2F0EB] hover:border-[#D4AF6A]/50 cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <ul className="space-y-1.5">
                      {values.disliked.map((pt, idx) => (
                        <li
                          key={idx}
                          className="flex items-start justify-between gap-2 rounded-lg border border-white/[0.06] bg-[#0D1017] px-3 py-2 text-xs text-[#C7CDD6]"
                        >
                          <span>{pt}</span>
                          <button
                            type="button"
                            aria-label="Remove disliked point"
                            onClick={() =>
                              setValues((p) => ({
                                ...p,
                                disliked: p.disliked.filter((_, i) => i !== idx),
                              }))
                            }
                            className="text-[#697282] hover:text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Granular Spoiler Settings */}
                <div className="rounded-xl border border-white/[0.07] bg-[#0D1017]/60 p-4 space-y-2.5">
                  <p className="text-xs font-medium text-[#E6E8EC]">Spoiler Protection</p>
                  <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-[#9BA3B0]">
                    {(
                      [
                        ['wholeReview', 'Hide entire review'],
                        ['overallThoughts', 'Overall thoughts'],
                        ['liked', 'What I liked'],
                        ['disliked', "What I didn't like"],
                        ['favoriteMoment', 'Favourite moment'],
                      ] as const
                    ).map(([key, label]) => (
                      <label key={key} className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={values.spoilers[key]}
                          onChange={(e) =>
                            setValues((p) => ({
                              ...p,
                              spoilers: { ...p.spoilers, [key]: e.target.checked },
                            }))
                          }
                          className="h-3.5 w-3.5 accent-[#D4AF6A]"
                        />
                        <span>{label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </fieldset>

              {/* SECTION 7: FAVOURITE MOMENT */}
              <fieldset className="space-y-3 border-t border-white/[0.07] pt-7">
                <legend className="text-xs font-medium tracking-[0.16em] text-[#D4AF6A] uppercase">
                  7. Favourite Moment <span className="text-[#697282] normal-case">(Optional)</span>
                </legend>
                <textarea
                  rows={3}
                  value={values.favoriteMoment}
                  onChange={(e) => setValues((p) => ({ ...p, favoriteMoment: e.target.value }))}
                  placeholder="Preserve a memorable scene, mission, boss encounter, or quiet character moment..."
                  className="w-full rounded-lg border border-white/10 bg-[#0B0D12] p-3.5 text-sm text-[#F2F0EB] leading-relaxed focus:border-[#D4AF6A] focus:outline-none"
                />
                {errors.favoriteMoment && (
                  <p className="text-xs text-rose-400">{errors.favoriteMoment}</p>
                )}
              </fieldset>

              {/* SECTION 8: SCREENSHOTS */}
              <fieldset className="space-y-3 border-t border-white/[0.07] pt-7">
                <legend className="text-xs font-medium tracking-[0.16em] text-[#D4AF6A] uppercase">
                  8. Screenshots Gallery <span className="text-[#697282] normal-case">(Optional, up to {BLUEPRINT_LIMITS.maxScreenshots} image URLs)</span>
                </legend>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={screenshotInput}
                    onChange={(e) => setScreenshotInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addScreenshot(screenshotInput);
                      }
                    }}
                    placeholder="https://... paste screenshot image URL"
                    className="min-h-[40px] flex-1 rounded-lg border border-white/10 bg-[#0B0D12] px-3 text-xs text-[#F2F0EB] focus:border-[#D4AF6A] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => addScreenshot(screenshotInput)}
                    disabled={values.screenshots.length >= BLUEPRINT_LIMITS.maxScreenshots}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/12 px-3 text-xs text-[#F2F0EB] hover:border-[#D4AF6A]/50 cursor-pointer disabled:opacity-40"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add</span>
                  </button>
                </div>
                {errors.screenshots && <p className="text-xs text-rose-400">{errors.screenshots}</p>}
                {values.screenshots.length > 0 && (
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 pt-1">
                    {values.screenshots.map((url, idx) => (
                      <div
                        key={`${url}-${idx}`}
                        className="relative overflow-hidden rounded-lg border border-white/10 bg-[#0D1017]"
                      >
                        <img
                          src={url}
                          alt={`Screenshot ${idx + 1}`}
                          referrerPolicy="no-referrer"
                          className="aspect-[16/10] w-full object-cover"
                        />
                        <button
                          type="button"
                          aria-label={`Remove screenshot ${idx + 1}`}
                          onClick={() =>
                            setValues((p) => ({
                              ...p,
                              screenshots: p.screenshots.filter((_, i) => i !== idx),
                            }))
                          }
                          className="absolute top-1.5 right-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-black/75 text-white hover:bg-rose-600 cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </fieldset>

              {/* SECTION 9: ADDITIONAL DETAILS */}
              <fieldset className="space-y-4 border-t border-white/[0.07] pt-7">
                <legend className="text-xs font-medium tracking-[0.16em] text-[#D4AF6A] uppercase">
                  9. Additional Details <span className="text-[#697282] normal-case">(Optional)</span>
                </legend>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label htmlFor="field-dev" className="block text-xs font-medium text-[#E6E8EC]">
                      Developer / Studio
                    </label>
                    <input
                      id="field-dev"
                      type="text"
                      value={values.developer}
                      onChange={(e) => setValues((p) => ({ ...p, developer: e.target.value }))}
                      placeholder="e.g. FromSoftware"
                      className="min-h-[42px] w-full rounded-lg border border-white/10 bg-[#0B0D12] px-3.5 text-sm text-[#F2F0EB] focus:border-[#D4AF6A] focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="field-franchise" className="block text-xs font-medium text-[#E6E8EC]">
                      Franchise / Series
                    </label>
                    <input
                      id="field-franchise"
                      type="text"
                      value={values.franchise}
                      onChange={(e) => setValues((p) => ({ ...p, franchise: e.target.value }))}
                      placeholder="e.g. The Witcher"
                      className="min-h-[42px] w-full rounded-lg border border-white/10 bg-[#0B0D12] px-3.5 text-sm text-[#F2F0EB] focus:border-[#D4AF6A] focus:outline-none"
                    />
                  </div>
                </div>

                {/* Personal Tags */}
                <div className="space-y-2">
                  <label htmlFor="field-tag-input" className="block text-xs font-medium text-[#E6E8EC]">
                    Personal Tags ({values.personalTags.length}/{BLUEPRINT_LIMITS.maxPersonalTags})
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="field-tag-input"
                      type="text"
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addPersonalTag(tagInput);
                        }
                      }}
                      placeholder="e.g. Atmospheric, Slow Burn..."
                      className="min-h-[40px] flex-1 rounded-lg border border-white/10 bg-[#0B0D12] px-3 text-sm text-[#F2F0EB] focus:border-[#D4AF6A] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => addPersonalTag(tagInput)}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/12 px-3 text-xs text-[#F2F0EB] hover:border-[#D4AF6A]/50 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add</span>
                    </button>
                  </div>

                  {values.personalTags.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {values.personalTags.map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() =>
                            setValues((p) => ({
                              ...p,
                              personalTags: p.personalTags.filter((item) => item !== t),
                            }))
                          }
                          className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-white/[0.04] px-2.5 py-1 text-xs text-[#E6E8EC] hover:border-rose-400/50 hover:text-rose-200 cursor-pointer"
                        >
                          <span>{t}</span>
                          <X className="h-3 w-3" />
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {SUGGESTED_PERSONAL_TAGS.filter((st) => !values.personalTags.includes(st)).map(
                      (st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => addPersonalTag(st)}
                          className="rounded-md border border-white/[0.08] px-2 py-1 text-[11px] text-[#9BA3B0] hover:border-white/25 hover:text-[#F2F0EB] cursor-pointer"
                        >
                          + {st}
                        </button>
                      )
                    )}
                  </div>
                </div>
              </fieldset>
            </div>

            {/* Right Live Card Preview Column */}
            <aside className="hidden lg:flex flex-col justify-between border-l border-white/[0.08] bg-[#0B0D12]/80 p-6">
              <div className="space-y-4">
                <p className="font-mono text-[11px] tracking-[0.16em] text-[#9BA3B0] uppercase">
                  Live Card Preview
                </p>
                <div className="max-w-[210px] mx-auto">
                  <GameCard game={previewGame} previewOnly />
                </div>
                <p className="text-[11px] text-[#697282] leading-relaxed">
                  Cover art stays sharp without overlays. Ratings animate as you select a score.
                </p>
              </div>
            </aside>

            {/* Footer Action Bar */}
            <div className="lg:col-span-2 flex items-center justify-between gap-4 border-t border-white/[0.08] bg-[#0C0E14] px-5 py-4 sm:px-7">
              <span className="text-xs text-[#697282]">
                {isDirty ? 'Unsaved changes' : 'Ready'}
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={attemptClose}
                  disabled={submitting}
                  className="min-h-[42px] rounded-lg border border-white/12 px-4 py-2 text-xs font-medium text-[#F2F0EB] hover:bg-white/[0.05] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="min-h-[42px] rounded-lg bg-[#D4AF6A] px-5 py-2 text-xs font-semibold text-[#0A0B0E] hover:bg-[#E4C88E] transition-colors cursor-pointer disabled:opacity-50"
                >
                  {submitting
                    ? 'Saving to Firestore...'
                    : editorState.mode === 'edit'
                      ? 'Save Changes'
                      : 'Publish Entry'}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>

      {/* Unsaved Changes Confirmation */}
      <ConfirmDialog
        open={discardDialogOpen}
        title="Discard unsaved changes?"
        description="You have unsaved edits in this game form. Leaving now will lose your changes."
        confirmLabel="Discard Changes"
        cancelLabel="Keep Editing"
        destructive
        onConfirm={() => {
          setDiscardDialogOpen(false);
          closeEditor();
        }}
        onCancel={() => setDiscardDialogOpen(false)}
      />
    </>
  );
}
