import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import AppShell from './components/chrome/AppShell';
import Logo from './components/Logo';
import { AuthProvider, useAuth } from './context/AuthContext';
import { PlayerProvider } from './context/PlayerContext';
import { SoundStoreProvider } from './context/SoundStoreContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import AuthView from './views/AuthView';
import BoardView from './views/BoardView';
import CrateDetailView from './views/CrateDetailView';
import CratesView from './views/CratesView';
import HomeView from './views/HomeView';
import LibraryView from './views/LibraryView';
import ProfileView from './views/ProfileView';
import StatsView from './views/StatsView';

function Splash() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4">
      <Logo />
      <p className="sticker text-faint">warming up the amps…</p>
    </div>
  );
}

function Gate() {
  const { user, loading } = useAuth();
  if (loading) return <Splash />;
  if (!user) return <AuthView />;
  return (
    <SoundStoreProvider>
      <PlayerProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<AppShell />}>
              <Route index element={<HomeView />} />
              <Route path="/board" element={<BoardView />} />
              <Route path="/crates" element={<CratesView />} />
              <Route path="/crates/:id" element={<CrateDetailView />} />
              <Route path="/library" element={<LibraryView />} />
              <Route path="/stats" element={<StatsView />} />
              <Route path="/u/:id" element={<ProfileView />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </PlayerProvider>
    </SoundStoreProvider>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <Gate />
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
