import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function Footer() {
  const { user, isOwner, signInWithGoogle, signOutUser } = useAuth();

  return (
    <footer className="mt-24 border-t border-white/[0.07] bg-[#0A0B0E]/80">
      <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4 py-10 text-xs text-[#697282] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div className="space-y-1">
          <p className="font-display text-sm text-[#F2F0EB]">Leveled</p>
          <p>
            A personal gaming collection &amp; review archive. Artwork search powered by{' '}
            <a
              href="https://rawg.io/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#9BA3B0] underline decoration-white/20 underline-offset-4 hover:text-[#D4AF6A] transition-colors"
            >
              RAWG
            </a>
            .
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-5">
          <Link to="/" className="hover:text-[#F2F0EB] transition-colors">
            Home
          </Link>
          <Link to="/journal" className="hover:text-[#F2F0EB] transition-colors">
            Journal
          </Link>
          <Link to="/rankings" className="hover:text-[#F2F0EB] transition-colors">
            Rankings
          </Link>
          <Link to="/stats" className="hover:text-[#F2F0EB] transition-colors">
            Stats
          </Link>
          <span aria-hidden="true" className="text-white/15">
            ·
          </span>
          {user ? (
            <button
              type="button"
              onClick={() => void signOutUser()}
              className="hover:text-[#F2F0EB] transition-colors cursor-pointer"
            >
              {isOwner ? 'Sign Out (Owner)' : 'Sign Out'}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="hover:text-[#D4AF6A] transition-colors cursor-pointer"
            >
              Owner Access
            </button>
          )}
        </div>
      </div>
    </footer>
  );
}
