import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { AuthProvider } from './context/AuthContext';
import { GamesProvider, useGames } from './context/GamesContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AmbientBackdrop } from './components/AmbientBackdrop';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { ToastContainer } from './components/ToastContainer';
import { GameEditorModal } from './components/GameEditorModal';
import { ImportExportModal } from './components/ImportExportModal';
import { HomePage } from './pages/HomePage';
import { JournalPage } from './pages/JournalPage';
import { RankingsPage } from './pages/RankingsPage';
import { StatsPage } from './pages/StatsPage';
import { GameDetailPage } from './pages/GameDetailPage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}

function AppShell() {
  const { games, featuredGame } = useGames();
  const location = useLocation();

  // Pick ambient artwork tones from the currently viewed game detail page, or the featured favourite game
  let ambientSource = featuredGame?.coverUrl || featuredGame?.bannerUrl;
  if (location.pathname.startsWith('/games/')) {
    const slug = location.pathname.replace('/games/', '').split('/')[0];
    const current = games.find((g) => g.slug === slug || g.id === slug);
    if (current) {
      ambientSource = current.coverUrl || current.bannerUrl;
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col">
      <ScrollToTop />
      <AmbientBackdrop sourceImageUrl={ambientSource} />
      <Navbar />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/journal" element={<JournalPage />} />
          <Route path="/rankings" element={<RankingsPage />} />
          <Route path="/stats" element={<StatsPage />} />
          <Route path="/games/:slug" element={<GameDetailPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />
      <GameEditorModal />
      <ImportExportModal />
      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <BrowserRouter>
          <AuthProvider>
            <GamesProvider>
              <AppShell />
            </GamesProvider>
          </AuthProvider>
        </BrowserRouter>
      </MotionConfig>
    </ErrorBoundary>
  );
}
