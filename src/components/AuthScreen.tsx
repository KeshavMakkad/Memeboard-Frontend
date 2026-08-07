import { useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { ApiError } from '../api';
import { useAuth } from '../context/AuthContext';
import Logo from './Logo';
import { LedDot } from './ui';

type Mode = 'login' | 'signup';

// The decorative pad wall on the marketing half; a few pads are "lit".
const WALL_PADS = ['💀', '🔥', '😂', '🎺', '🗿', '🐸', '📢', '🥁', '😎', '🤯', '🦆', '✨'];
const LIT = new Set([1, 6, 9]);

const inputCls =
  'w-full px-3.5 py-2.5 rounded-xl bg-fill border border-line text-sm text-ink ' +
  'focus:outline-none focus:border-led transition';

export default function AuthScreen() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const switchMode = (m: Mode) => {
    setMode(m);
    setError(null);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (mode === 'login') await login(email, password);
      else await register(email, displayName, password);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Marketing half: pad wall + tagline (desktop only) */}
      <div className="hidden lg:flex flex-col justify-between w-[44%] p-10 border-r border-line bg-panel/40">
        <Logo />

        <div>
          <div className="grid grid-cols-4 gap-3 max-w-xs mb-10" aria-hidden>
            {WALL_PADS.map((emoji, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 * i, type: 'spring', bounce: 0.3 }}
                className={`aspect-square rounded-2xl pad-surface border flex items-center justify-center text-2xl
                  ${LIT.has(i) ? 'border-led/70 shadow-led' : 'border-line'}`}
              >
                {emoji}
              </motion.div>
            ))}
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight leading-tight">
            The internet is loud.
            <br />
            <span className="grad-text">Be louder.</span>
          </h1>
          <p className="mt-3 text-muted text-sm max-w-sm leading-relaxed">
            Upload cursed audio, slap it on a pad, absolutely send it. Playlists,
            likes, followers, stats — the whole clout pipeline. Air horn sold
            separately.
          </p>
        </div>

        <div className="silkscreen text-faint flex items-center gap-2">
          <LedDot tone="go" blink />
          the board is hot
        </div>
      </div>

      {/* Form half */}
      <div className="flex-1 flex items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', duration: 0.5, bounce: 0.2 }}
          className="w-full max-w-sm"
        >
          <div className="lg:hidden mb-8 flex justify-center">
            <Logo />
          </div>

          <div className="bg-panel border border-line rounded-2xl shadow-lift p-6">
            {/* Mode tabs */}
            <div className="flex gap-1 p-1 rounded-xl bg-fill mb-6" role="tablist">
              {(['login', 'signup'] as const).map((m) => (
                <button
                  key={m}
                  role="tab"
                  aria-selected={mode === m}
                  onClick={() => switchMode(m)}
                  className={`flex-1 py-2 rounded-lg silkscreen transition
                    ${mode === m ? 'bg-panel text-ink shadow-card' : 'text-muted hover:text-ink'}`}
                >
                  {m === 'login' ? 'log in' : 'sign up'}
                </button>
              ))}
            </div>

            <form onSubmit={submit} className="space-y-4">
              <div>
                <label htmlFor="email" className="silkscreen text-faint block mb-1.5">
                  email
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={inputCls}
                />
              </div>

              {mode === 'signup' && (
                <div>
                  <label htmlFor="displayName" className="silkscreen text-faint block mb-1.5">
                    display name
                  </label>
                  <input
                    id="displayName"
                    required
                    maxLength={80}
                    autoComplete="nickname"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="DJ Bruh"
                    className={inputCls}
                  />
                </div>
              )}

              <div>
                <label htmlFor="password" className="silkscreen text-faint block mb-1.5">
                  password
                </label>
                <input
                  id="password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'signup' ? 'At least 6 characters' : '••••••••'}
                  className={inputCls}
                />
              </div>

              {error && (
                <p className="flex items-center gap-2 text-sm text-stop" role="alert">
                  <LedDot tone="stop" blink />
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 rounded-xl grad-accent font-bold text-sm
                           hover:brightness-110 active:scale-[0.99] transition disabled:opacity-60"
              >
                {busy ? 'one sec…' : mode === 'login' ? 'Log in' : 'Create account'}
              </button>
            </form>
          </div>

          <p className="mt-4 text-center text-xs text-faint">
            {mode === 'login' ? (
              <>
                New here?{' '}
                <button onClick={() => switchMode('signup')} className="text-led hover:underline font-semibold">
                  Make an account
                </button>{' '}
                — it takes 20 seconds.
              </>
            ) : (
              <>
                Already have pads?{' '}
                <button onClick={() => switchMode('login')} className="text-led hover:underline font-semibold">
                  Log in
                </button>
              </>
            )}
          </p>
        </motion.div>
      </div>
    </div>
  );
}
