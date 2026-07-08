import { useState, type FormEvent } from 'react';
import { ApiError } from '../api';
import { useAuth } from '../context/AuthContext';

type Mode = 'login' | 'register';

const AuthScreen = () => {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const isRegister = mode === 'register';

  const switchMode = (next: Mode) => {
    setMode(next);
    setError('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Fill in your email and password, fam 📝');
      return;
    }
    if (isRegister && !displayName.trim()) {
      setError('Pick a display name 😎');
      return;
    }
    if (password.length < 6) {
      setError('Password needs at least 6 characters 🔒');
      return;
    }

    setBusy(true);
    try {
      if (isRegister) await register(email.trim(), displayName.trim(), password);
      else await login(email.trim(), password);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something broke 💀');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-gag-bg text-gag-text font-body flex flex-col items-center justify-center px-4">
      <div className="text-center mb-8">
        <div className="text-6xl mb-3 animate-bounce-in">🔊</div>
        <h1 className="meme-caption text-4xl sm:text-5xl text-white">MemeBoard</h1>
        <p className="text-gag-muted font-bold mt-2">The Spotify of meme sounds 🎧</p>
      </div>

      <div className="w-full max-w-sm rounded-2xl bg-gag-card border border-gag-border p-7 shadow-2xl animate-fade-in">
        {/* Mode toggle */}
        <div className="flex bg-gag-bg rounded-full p-1 mb-6 border border-gag-border">
          {(['login', 'register'] as Mode[]).map((m) => (
            <button
              key={m}
              onClick={() => switchMode(m)}
              className={`flex-1 py-2 rounded-full text-sm font-extrabold transition-all
                ${mode === m ? 'bg-gag-accent text-white shadow-lg shadow-gag-accent/30' : 'text-gag-muted hover:text-white'}`}
            >
              {m === 'login' ? 'Log In' : 'Sign Up'}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegister && (
            <div>
              <label className="block text-xs font-extrabold text-gag-muted mb-1.5 uppercase tracking-widest">
                Display Name
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="MemeLord42"
                className="w-full px-4 py-3 rounded-xl bg-gag-bg border border-gag-border text-white
                           font-bold placeholder-gag-muted/40 focus:outline-none focus:border-gag-accent transition-all"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-extrabold text-gag-muted mb-1.5 uppercase tracking-widest">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              className="w-full px-4 py-3 rounded-xl bg-gag-bg border border-gag-border text-white
                         font-bold placeholder-gag-muted/40 focus:outline-none focus:border-gag-accent transition-all"
            />
          </div>

          <div>
            <label className="block text-xs font-extrabold text-gag-muted mb-1.5 uppercase tracking-widest">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              className="w-full px-4 py-3 rounded-xl bg-gag-bg border border-gag-border text-white
                         font-bold placeholder-gag-muted/40 focus:outline-none focus:border-gag-accent transition-all"
            />
          </div>

          {error && (
            <div className="bg-gag-red/10 border border-gag-red/30 rounded-xl px-4 py-3">
              <p className="text-gag-red text-sm font-bold">{error}</p>
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full py-3.5 rounded-xl font-extrabold text-lg tracking-wide bg-gag-accent text-white
                       shadow-lg shadow-gag-accent/25 hover:bg-gag-accent/80 hover:scale-[1.02]
                       active:scale-[0.97] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {busy ? '⏳ Hold up...' : isRegister ? '🚀 Create Account' : '🔥 Log In'}
          </button>
        </form>
      </div>

      <p className="text-gag-muted/60 text-xs font-semibold mt-6">
        {isRegister ? 'Already got an account?' : 'New here?'}{' '}
        <button
          onClick={() => switchMode(isRegister ? 'login' : 'register')}
          className="text-gag-accent font-bold hover:underline"
        >
          {isRegister ? 'Log in' : 'Sign up'}
        </button>
      </p>
    </div>
  );
};

export default AuthScreen;
