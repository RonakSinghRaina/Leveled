import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  Database,
  Download,
  LogIn,
  LogOut,
  Menu,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useGames } from '../context/GamesContext';

const NAV_ITEMS = [
  { to: '/', label: 'Home', end: true },
  { to: '/journal', label: 'Journal', end: false },
  { to: '/rankings', label: 'Rankings', end: false },
  { to: '/stats', label: 'Stats', end: false },
];

export function Navbar() {
  const { user, isOwner, signingIn, signInWithGoogle, signOutUser, authError, authNotice, clearAuthMessages } =
    useAuth();
  const {
    openAddGame,
    setImportExportOpen,
    hasSampleEntries,
    isUsingPreviewSamples,
    firestoreGames,
    seedSamplesToDb,
    removeAllSamples,
  } = useGames();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [confirmClearSamples, setConfirmClearSamples] = useState(false);
  const [busyAction, setBusyAction] = useState(false);

  const handleSeedSamples = async () => {
    setBusyAction(true);
    try {
      await seedSamplesToDb();
    } finally {
      setBusyAction(false);
    }
  };

  const handleClearSamples = async () => {
    setBusyAction(true);
    try {
      await removeAllSamples();
      setConfirmClearSamples(false);
    } finally {
      setBusyAction(false);
    }
  };

  return (
    <>
      <header className="glass-nav sticky top-0 z-40">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Single-line Editorial Wordmark */}
          <Link
            to="/"
            className="font-display text-lg sm:text-xl font-medium tracking-tight text-[#F2F0EB] hover:text-[#E4C88E] transition-colors whitespace-nowrap shrink-0"
          >
            Leveled
          </Link>

          {/* Zone 2: Primary 4-Section Navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `relative py-1 whitespace-nowrap shrink-0 transition-colors ${
                    isActive
                      ? 'text-[#D4AF6A]'
                      : 'text-[#9BA3B0] hover:text-[#F2F0EB]'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span>{item.label}</span>
                    {isActive && (
                      <span className="absolute right-0 bottom-0 left-0 h-[1.5px] bg-[#D4AF6A]" />
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="hidden md:flex items-center shrink-0">
            {isOwner ? (
              <button
                type="button"
                onClick={openAddGame}
                className="inline-flex items-center gap-2 rounded-lg bg-[#D4AF6A] px-4 py-2 text-xs font-semibold text-[#0A0B0E] hover:bg-[#E4C88E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add Game</span>
              </button>
            ) : user ? (
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3.5 py-2 text-xs font-medium text-[#9BA3B0] hover:border-white/25 hover:text-[#F2F0EB] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                disabled={signingIn}
                className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3.5 py-2 text-xs font-medium text-[#9BA3B0] hover:border-[#D4AF6A]/45 hover:text-[#F2F0EB] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{signingIn ? 'Signing in...' : 'Owner Sign In'}</span>
              </button>
            )}
          </div>

          {/* Mobile Hamburger Trigger (>=44px touch target) */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="flex md:hidden h-11 w-11 items-center justify-center rounded-lg text-[#F2F0EB] hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-white/[0.07] bg-[#0D0F14]/95 px-4 py-4 space-y-2">
            <nav aria-label="Mobile navigation" className="flex flex-col space-y-1">
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[#D4AF6A]/12 text-[#D4AF6A]'
                        : 'text-[#9BA3B0] hover:bg-white/[0.04] hover:text-[#F2F0EB]'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>

            <div className="border-t border-white/[0.07] pt-3 flex flex-col gap-2">
              {isOwner ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      openAddGame();
                    }}
                    className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#D4AF6A] px-4 text-sm font-semibold text-[#0A0B0E]"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Add Game</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setImportExportOpen(true);
                    }}
                    className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-white/10 px-4 text-sm font-medium text-[#F2F0EB]"
                  >
                    <Download className="h-4 w-4" />
                    <span>Import / Export JSON</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      void signOutUser();
                    }}
                    className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg text-sm text-[#9BA3B0]"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Sign Out</span>
                  </button>
                </>
              ) : user ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    void signOutUser();
                  }}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-white/10 text-sm text-[#9BA3B0]"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Sign Out</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    void signInWithGoogle();
                  }}
                  disabled={signingIn}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-white/10 text-sm font-medium text-[#F2F0EB]"
                >
                  <LogIn className="h-4 w-4" />
                  <span>{signingIn ? 'Signing in...' : 'Owner Sign In'}</span>
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Separate Owner Workspace Strip (Rendered strictly when verified owner is signed in) */}
      {isOwner && (
        <div className="border-b border-white/[0.06] bg-[#11141B]/80">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-end gap-3 px-4 py-2.5 text-xs sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-center gap-3">
              {isUsingPreviewSamples && firestoreGames.length === 0 && (
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={() => void handleSeedSamples()}
                  className="inline-flex items-center gap-1.5 text-[#D4AF6A] hover:text-[#E4C88E] transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Database className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Save 3 Sample Games to Firestore</span>
                </button>
              )}

              {hasSampleEntries && !confirmClearSamples && (
                <button
                  type="button"
                  onClick={() => setConfirmClearSamples(true)}
                  className="inline-flex items-center gap-1.5 text-[#9BA3B0] hover:text-rose-300 transition-colors cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Remove Sample Entries</span>
                </button>
              )}

              {confirmClearSamples && (
                <div className="inline-flex items-center gap-2 rounded-md border border-rose-500/30 bg-rose-950/40 px-2.5 py-1">
                  <span className="text-rose-200">Delete all sample entries?</span>
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={() => void handleClearSamples()}
                    className="font-semibold text-rose-300 hover:text-rose-100 cursor-pointer"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearSamples(false)}
                    className="text-[#9BA3B0] hover:text-[#F2F0EB] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => setImportExportOpen(true)}
                className="inline-flex items-center gap-1.5 text-[#9BA3B0] hover:text-[#F2F0EB] transition-colors cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Import / Export</span>
              </button>

              <button
                type="button"
                onClick={() => void signOutUser()}
                className="inline-flex items-center gap-1.5 text-[#9BA3B0] hover:text-[#F2F0EB] transition-colors cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Auth Feedback Strip (only when there is an active error or read-only visitor notice) */}
      {(authError || authNotice) && (
        <div
          role="alert"
          className={`border-b px-4 py-2.5 text-xs ${
            authError
              ? 'border-rose-500/30 bg-rose-950/40 text-rose-200'
              : 'border-[#D4AF6A]/25 bg-[#171922] text-[#E4C88E]'
          }`}
        >
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 sm:px-2 lg:px-4">
            <span>{authError || authNotice}</span>
            <button
              type="button"
              onClick={clearAuthMessages}
              aria-label="Dismiss notice"
              className="text-current opacity-70 hover:opacity-100 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
