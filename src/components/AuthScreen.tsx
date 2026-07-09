import { useState, type FormEvent } from 'react';
import { ApiError } from '../api';
import { useAuth } from '../context/AuthContext';
import Logo from './Logo';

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
      setError('Please enter your email and password.');
      return;
    }
    if (isRegister && !displayName.trim()) {
      setError('Please choose a display name.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setBusy(true);
    try {
      if (isRegister) await register(email.trim(), displayName.trim(), password);
      else await login(email.trim(), password);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const input =
    'w-full px-3.5 py-2.5 rounded-xl bg-gag-fill border border-gag-border text-gag-text text-sm ' +
    'placeholder-gag-subtle focus:outline-none focus:border-gag-accent/70 focus:ring-2 focus:ring-gag-accent/20 transition';

  return (
    <div className="min-h-screen flex flex-col text-gag-text">
      <header className="px-6 py-5">
        <Logo />
      </header>

      <div className="flex-1 flex items-center justify-center px-4 pb-20">
        <div className="w-full max-w-[380px]">
          <div className="text-center mb-7">
            <h1 className="text-[26px] font-bold text-gag-text tracking-tight">
              {isRegister ? 'Create your account' : 'Welcome back'}
            </h1>
            <p className="text-gag-muted text-sm mt-2">
              {isRegister ? 'Every meme sound, one click away.' : 'Log in to your soundboard.'}
            </p>
          </div>

          <div className="relative">
            <div className="absolute -inset-px rounded-2xl bg-gradient-to-b from-gag-fillStrong to-transparent pointer-events-none" />
            <div className="relative rounded-2xl bg-gag-card backdrop-blur-xl border border-gag-border p-6 shadow-pop">
              {/* segmented toggle */}
              <div className="flex p-1 mb-5 rounded-xl bg-gag-fill border border-gag-border">
                {(['login', 'register'] as Mode[]).map((m) => (
                  <button
                    key={m}
                    onClick={() => switchMode(m)}
                    className={`flex-1 py-2 rounded-lg text-[13px] font-semibold transition
                      ${mode === m ? 'bg-gag-fillStrong text-gag-text shadow-card' : 'text-gag-muted hover:text-gag-text'}`}
                  >
                    {m === 'login' ? 'Log in' : 'Sign up'}
                  </button>
                ))}
              </div>

              <form onSubmit={handleSubmit} className="space-y-3.5">
                {isRegister && (
                  <div>
                    <label className="block text-xs font-medium text-gag-muted mb-1.5">Display name</label>
                    <input type="text" value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="Your name" className={input} />
                  </div>
                )}
                <div>
                  <label className="block text-xs font-medium text-gag-muted mb-1.5">Email</label>
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" className={input} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gag-muted mb-1.5">Password</label>
                  <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" autoComplete={isRegister ? 'new-password' : 'current-password'} className={input} />
                </div>

                {error && (
                  <div className="bg-gag-red/10 border border-gag-red/25 rounded-xl px-3.5 py-2.5">
                    <p className="text-gag-red text-[13px] font-medium">{error}</p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-2.5 rounded-xl font-semibold text-sm text-white bg-gag-accent shadow-card
                             hover:bg-gag-accentHover transition disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {busy ? 'Please wait…' : isRegister ? 'Create account' : 'Log in'}
                </button>
              </form>
            </div>
          </div>

          <p className="text-center text-gag-subtle text-xs mt-5">
            No spam, no ads — just sounds.
          </p>
        </div>
      </div>
    </div>
  );
};

export default AuthScreen;
