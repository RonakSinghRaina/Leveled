import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { GameEntry, GameFormValues } from '../types/game';
import {
  batchImportGames,
  createGameDoc,
  deleteAllSampleGameDocs,
  deleteGameDoc,
  saveFeaturedGameId,
  seedSampleGamesToFirestore,
  subscribeFeaturedSetting,
  subscribeGames,
  updateGameDoc,
} from '../lib/gamesService';
import { SAMPLE_GAMES } from '../lib/sampleGames';
import { generateGameId, slugifyTitle } from '../utils/gameCalculations';
import { useAuth } from './AuthContext';

export interface ToastMessage {
  id: string;
  message: string;
  tone: 'neutral' | 'success' | 'error';
}

interface EditorModalState {
  open: boolean;
  mode: 'create' | 'edit' | 'duplicate';
  targetGame: GameEntry | null;
}

interface GamesContextValue {
  /** Active games displayed across the site (live Firestore docs, or clearly marked preview samples if DB is brand new) */
  games: GameEntry[];
  /** Raw documents currently stored in Firestore */
  firestoreGames: GameEntry[];
  /** True when Firestore has 0 documents and the site is showing removable preview sample entries */
  isUsingPreviewSamples: boolean;
  loading: boolean;
  dbError: string | null;
  featuredGame: GameEntry | null;
  featuredGameId: string;
  hasSampleEntries: boolean;
  toasts: ToastMessage[];
  showToast: (message: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;

  // Owner modal state & controls
  editorState: EditorModalState;
  openAddGame: () => void;
  openEditGame: (game: GameEntry) => void;
  openDuplicateGame: (game: GameEntry) => void;
  closeEditor: () => void;
  importExportOpen: boolean;
  setImportExportOpen: (open: boolean) => void;

  // Owner CRUD operations (Firestore-backed, guarded by rules + owner check)
  saveGame: (values: GameFormValues, existingId?: string) => Promise<GameEntry>;
  removeGame: (game: GameEntry) => Promise<void>;
  removeAllSamples: () => Promise<void>;
  seedSamplesToDb: () => Promise<void>;
  chooseFeaturedGame: (gameId: string) => Promise<void>;
  importGamesBatch: (
    items: { id: string; slug: string; values: GameFormValues; mode: 'create' | 'update' }[]
  ) => Promise<void>;
}

const PREVIEW_DISMISSED_KEY = 'leveled_samples_cleared';

const GamesContext = createContext<GamesContextValue | null>(null);

export function GamesProvider({ children }: { children: React.ReactNode }) {
  const { user, isOwner } = useAuth();
  const [firestoreGames, setFirestoreGames] = useState<GameEntry[]>([]);
  const [featuredGameId, setFeaturedGameId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [dbError, setDbError] = useState<string | null>(null);
  const [previewDismissed, setPreviewDismissed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(PREVIEW_DISMISSED_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [editorState, setEditorState] = useState<EditorModalState>({
    open: false,
    mode: 'create',
    targetGame: null,
  });
  const [importExportOpen, setImportExportOpen] = useState(false);

  const showToast = useCallback((message: string, tone: ToastMessage['tone'] = 'neutral') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    setLoading(true);
    const unsubGames = subscribeGames(
      (items) => {
        setFirestoreGames(items);
        setLoading(false);
        setDbError(null);
      },
      (err) => {
        setLoading(false);
        setDbError(
          err.message.includes('offline')
            ? 'Unable to reach Cloud Firestore right now. Check your internet connection or Firebase configuration.'
            : 'Could not load the game collection from Firestore. Please refresh or check Firestore rules.'
        );
      }
    );

    const unsubFeatured = subscribeFeaturedSetting((id) => {
      setFeaturedGameId(id);
    });

    return () => {
      unsubGames();
      unsubFeatured();
    };
  }, []);

  const isUsingPreviewSamples = !loading && !dbError && firestoreGames.length === 0 && !previewDismissed;

  const games = useMemo(() => {
    return isUsingPreviewSamples ? SAMPLE_GAMES : firestoreGames;
  }, [isUsingPreviewSamples, firestoreGames]);

  const hasSampleEntries = useMemo(() => {
    return games.some((g) => g.isSample);
  }, [games]);

  const featuredGame = useMemo(() => {
    if (games.length === 0) return null;
    if (featuredGameId) {
      const explicit = games.find((g) => g.id === featuredGameId);
      if (explicit) return explicit;
    }
    const favourites = games
      .filter((g) => g.isFavorite)
      .sort((a, b) => (b.rating ?? -1) - (a.rating ?? -1) || a.title.localeCompare(b.title));
    if (favourites.length > 0) return favourites[0];

    const rated = [...games].sort(
      (a, b) => (b.rating ?? -1) - (a.rating ?? -1) || b.createdAt.localeCompare(a.createdAt)
    );
    return rated[0] || null;
  }, [games, featuredGameId]);

  const openAddGame = useCallback(() => {
    if (!isOwner) return;
    setEditorState({ open: true, mode: 'create', targetGame: null });
  }, [isOwner]);

  const openEditGame = useCallback(
    (game: GameEntry) => {
      if (!isOwner) return;
      setEditorState({ open: true, mode: 'edit', targetGame: game });
    },
    [isOwner]
  );

  const openDuplicateGame = useCallback(
    (game: GameEntry) => {
      if (!isOwner) return;
      setEditorState({ open: true, mode: 'duplicate', targetGame: game });
    },
    [isOwner]
  );

  const closeEditor = useCallback(() => {
    setEditorState((prev) => ({ ...prev, open: false }));
  }, []);

  const saveGame = useCallback(
    async (values: GameFormValues, existingId?: string): Promise<GameEntry> => {
      if (!isOwner) {
        throw new Error('Please sign in with a verified account to save games.');
      }

      const existingInDb = existingId ? firestoreGames.find((g) => g.id === existingId) : undefined;
      const otherSlugs = firestoreGames
        .filter((g) => g.id !== existingId)
        .map((g) => g.slug);

      if (existingInDb) {
        const nextSlug =
          values.slug && values.slug === existingInDb.slug
            ? existingInDb.slug
            : slugifyTitle(values.title, otherSlugs);
        await updateGameDoc(existingInDb.id, nextSlug, values);
        showToast(`Updated "${values.title}"`, 'success');
        return {
          ...existingInDb,
          ...values,
          slug: nextSlug,
          updatedAt: new Date().toISOString(),
        };
      }

      const slug = slugifyTitle(values.title, otherSlugs);
      const id = generateGameId(slug);
      await createGameDoc(id, slug, { ...values, isSample: false });
      try {
        localStorage.setItem(PREVIEW_DISMISSED_KEY, 'true');
      } catch {
        // ignore storage restrictions
      }
      setPreviewDismissed(true);
      showToast(`Added "${values.title}" to your log`, 'success');
      return {
        ...values,
        id,
        ownerId: user?.uid,
        slug,
        isSample: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    },
    [isOwner, user?.uid, firestoreGames, showToast]
  );

  const removeGame = useCallback(
    async (game: GameEntry) => {
      if (!isOwner) {
        throw new Error('Only the verified owner can delete games.');
      }
      const inDb = firestoreGames.some((g) => g.id === game.id);
      if (inDb) {
        await deleteGameDoc(game.id);
        if (featuredGameId === game.id) {
          await saveFeaturedGameId('');
        }
        showToast(`Deleted "${game.title}"`, 'success');
      } else {
        // Removing a preview sample dismisses preview mode cleanly
        try {
          localStorage.setItem(PREVIEW_DISMISSED_KEY, 'true');
        } catch {
          // ignore
        }
        setPreviewDismissed(true);
        showToast('Removed sample preview entries.', 'neutral');
      }
    },
    [isOwner, firestoreGames, featuredGameId, showToast]
  );

  const removeAllSamples = useCallback(async () => {
    if (!isOwner) return;
    const sampleIds = firestoreGames
      .filter((g) => g.isSample && (!g.ownerId || g.ownerId === user?.uid))
      .map((g) => g.id);
    if (sampleIds.length > 0) {
      await deleteAllSampleGameDocs(sampleIds);
      if (sampleIds.includes(featuredGameId)) {
        await saveFeaturedGameId('');
      }
    }
    try {
      localStorage.setItem(PREVIEW_DISMISSED_KEY, 'true');
    } catch {
      // ignore
    }
    setPreviewDismissed(true);
    showToast('All sample entries removed.', 'success');
  }, [isOwner, user?.uid, firestoreGames, featuredGameId, showToast]);

  const seedSamplesToDb = useCallback(async () => {
    if (!isOwner) return;
    await seedSampleGamesToFirestore();
    try {
      localStorage.removeItem(PREVIEW_DISMISSED_KEY);
    } catch {
      // ignore
    }
    setPreviewDismissed(false);
    showToast('Saved 3 clearly marked sample games to Firestore.', 'success');
  }, [isOwner, showToast]);

  const chooseFeaturedGame = useCallback(
    async (gameId: string) => {
      if (!isOwner) return;
      await saveFeaturedGameId(gameId);
      showToast('Updated featured favourite game.', 'success');
    },
    [isOwner, showToast]
  );

  const importGamesBatch = useCallback(
    async (
      items: { id: string; slug: string; values: GameFormValues; mode: 'create' | 'update' }[]
    ) => {
      if (!isOwner) return;
      await batchImportGames(items);
      try {
        localStorage.setItem(PREVIEW_DISMISSED_KEY, 'true');
      } catch {
        // ignore
      }
      setPreviewDismissed(true);
      showToast(`Imported ${items.length} ${items.length === 1 ? 'game' : 'games'} successfully.`, 'success');
    },
    [isOwner, showToast]
  );

  return (
    <GamesContext.Provider
      value={{
        games,
        firestoreGames,
        isUsingPreviewSamples,
        loading,
        dbError,
        featuredGame,
        featuredGameId,
        hasSampleEntries,
        toasts,
        showToast,
        dismissToast,
        editorState,
        openAddGame,
        openEditGame,
        openDuplicateGame,
        closeEditor,
        importExportOpen,
        setImportExportOpen,
        saveGame,
        removeGame,
        removeAllSamples,
        seedSamplesToDb,
        chooseFeaturedGame,
        importGamesBatch,
      }}
    >
      {children}
    </GamesContext.Provider>
  );
}

export function useGames(): GamesContextValue {
  const ctx = useContext(GamesContext);
  if (!ctx) {
    throw new Error('useGames must be used inside GamesProvider');
  }
  return ctx;
}
