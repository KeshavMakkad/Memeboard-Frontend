import { useState, type FormEvent } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ApiError } from '../api';
import Logo from '../components/Logo';
import { Button, Field, inputClass } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { IconButton } from '../components/ui';
import { Moon, Sun } from 'lucide-react';

type Mode = 'login' | 'register';

/** Decorative pads floating behind the hero. Pure vibes. */
const FLOATERS = [
  { emoji: '💀', x: '8%', y: '14%', r: -8 },
  { emoji: '🗿', x: '70%', y: '8%', r: 6 },
  { emoji: '🐸', x: '22%', y: '68%', r: 10 },
  { emoji: '📢', x: '78%', y: '58%', r: -6 },
  { emoji: '🤡', x: '48%', y: '34%', r: 4 },
  { emoji: '🚨', x: '10%', y: '42%', r: 7 },
];

export default function AuthView() {
  const { login, register } = useAuth();
  const { theme, toggle } = useTheme();
  const reducedMotion = useReducedMotion();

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
    setBusy(true);
    setError(null);
    try {
      if (mode === 'login') await login(email, password);
      else await register(email, displayName, password);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went sideways. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-dvh">
      {/* Hero — desktop only */}
      <div className="relative hidden flex-1 items-center justify-center overflow-hidden border-r-2 border-line bg-surface lg:flex">
        {FLOATERS.map((f) => (
          <motion.span
            key={f.emoji}
            aria-hidden
            initial={{ rotate: f.r }}
            animate={reducedMotion ? undefined : { y: [0, -10, 0], rotate: [f.r, f.r + 3, f.r] }}
            transition={{ repeat: Infinity, duration: 5 + f.r * 0.1, ease: 'easeInOut' }}
            className="chunk absolute flex h-16 w-16 items-center justify-center bg-card text-3xl"
            style={{ left: f.x, top: f.y }}
          >
            {f.emoji}
          </motion.span>
        ))}
        <div className="relative z-10 max-w-md px-10 text-center">
          <h1 className="font-display text-5xl font-extrabold leading-tight tracking-tight">
            the internet's <span className="bg-volt px-2 text-accent-ink">loudest</span> buttons
          </h1>
          <p className="mt-4 text-muted">
            Upload cursed audio. Fire it like a drum machine. Build crates, farm Ws, follow
            the people who make the good noises.
          </p>
        </div>
      </div>

      {/* Form */}
      <div className="relative flex w-full flex-col items-center justify-center px-4 py-10 lg:max-w-xl">
        <div className="absolute right-4 top-4">
          <IconButton
            label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            onClick={toggle}
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </IconButton>
        </div>

        <div className="mb-8">
          <Logo />
        </div>

        <div className="chunk w-full max-w-sm bg-surface p-6">
          <div className="mb-5 grid grid-cols-2 gap-2" role="tablist" aria-label="Sign in or sign up">
            {(['login', 'register'] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={mode === m}
                onClick={() => switchMode(m)}
                className={`rounded-lg px-3 py-2 text-sm font-bold transition-colors ${
                  mode === m
                    ? 'border-2 border-edge bg-volt text-accent-ink shadow-hard-sm'
                    : 'border-2 border-line text-muted hover:text-ink'
                }`}
              >
                {m === 'login' ? 'sign in' : 'new here'}
              </button>
            ))}
          </div>

          <form onSubmit={submit} noValidate>
            <Field label="email" htmlFor="auth-email">
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClass}
                placeholder="you@example.com"
              />
            </Field>
            {mode === 'register' && (
              <Field label="display name" htmlFor="auth-name" hint="what the leaderboard will call you">
                <input
                  id="auth-name"
                  type="text"
                  autoComplete="nickname"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className={inputClass}
                  placeholder="Chief Meme Officer"
                />
              </Field>
            )}
            <Field label="password" htmlFor="auth-password">
              <input
                id="auth-password"
                type="password"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={inputClass}
                placeholder="••••••••"
              />
            </Field>

            {error && (
              <p
                role="alert"
                className="mb-4 rounded-lg border-2 border-coral bg-coral/10 px-3 py-2 text-sm font-semibold text-coral"
              >
                {error}
              </p>
            )}

            <Button type="submit" variant="volt" disabled={busy} className="w-full">
              {busy ? 'hold on…' : mode === 'login' ? 'let me in' : 'sign me up'}
            </Button>
          </form>
        </div>

        <p className="sticker mt-6 text-faint">
          demo account · demo@memeboard.app · memeboard123
        </p>
      </div>
    </div>
  );
}
