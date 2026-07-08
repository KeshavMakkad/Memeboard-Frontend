import Soundboard from './components/Soundboard';
import AuthScreen from './components/AuthScreen';
import { AuthProvider, useAuth } from './context/AuthContext';

function Gate() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-gag-bg flex flex-col items-center justify-center gap-4">
        <div className="text-6xl animate-pulse-soft">🔊</div>
        <p className="meme-caption text-2xl text-white">Loading the memes...</p>
      </div>
    );
  }

  return user ? <Soundboard /> : <AuthScreen />;
}

function App() {
  return (
    <AuthProvider>
      <Gate />
    </AuthProvider>
  );
}

export default App;
