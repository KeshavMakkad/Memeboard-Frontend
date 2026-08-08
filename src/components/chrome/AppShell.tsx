import { NavLink, Outlet } from 'react-router-dom';
import { Activity, Home, LayoutGrid, Library, LogOut, Moon, Package, Sun } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import Logo from '../Logo';
import { IconButton } from '../ui';
import TransportBar from './TransportBar';

const NAV = [
  { to: '/', label: 'home', icon: Home, end: true },
  { to: '/board', label: 'the board', icon: LayoutGrid, end: false },
  { to: '/crates', label: 'crates', icon: Package, end: false },
  { to: '/library', label: 'library', icon: Library, end: false },
  { to: '/stats', label: 'receipts', icon: Activity, end: false },
];

function ThemeToggle() {
  const { theme, toggle } = useTheme();
  return (
    <IconButton
      label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
      data-testid="theme-toggle"
      onClick={toggle}
    >
      {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
    </IconButton>
  );
}

function UserBlock({ compact = false }: { compact?: boolean }) {
  const { user, logout } = useAuth();
  if (!user) return null;
  const initial = (user.displayName.trim()[0] ?? '?').toUpperCase();
  return (
    <div className="flex min-w-0 items-center gap-2">
      <NavLink
        to={`/u/${user.id}`}
        aria-label="Your profile"
        data-testid="own-profile-link"
        className="flex min-w-0 flex-1 items-center gap-2 rounded-lg p-0.5 transition-colors hover:bg-overlay"
      >
        <span
          aria-hidden
          className="chunk flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-cyan text-sm font-extrabold text-accent-ink shadow-hard-sm"
        >
          {initial}
        </span>
        {!compact && (
          <span className="min-w-0 flex-1 truncate text-sm font-bold">{user.displayName}</span>
        )}
      </NavLink>
      <IconButton label="Log out" data-testid="logout" onClick={logout}>
        <LogOut size={18} />
      </IconButton>
    </div>
  );
}

/** Chassis: fixed sidebar on desktop, top bar + bottom tabs on mobile.
 *  The transport bar docks along the bottom and never moves. */
export default function AppShell() {
  return (
    <div className="min-h-dvh">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-60 flex-col gap-6 border-r-2 border-line bg-surface p-4 pb-24 md:flex">
        <NavLink to="/" aria-label="MemeBoard home" className="mt-1 ml-1 inline-flex w-fit">
          <Logo />
        </NavLink>
        <nav aria-label="Main" className="flex flex-col gap-1">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-bold transition-colors ${
                  isActive ? 'bg-overlay text-ink' : 'text-muted hover:bg-overlay hover:text-ink'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon size={18} className={isActive ? 'text-volt' : undefined} />
                  {label}
                </>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto flex flex-col gap-3">
          <div className="flex justify-start">
            <ThemeToggle />
          </div>
          <UserBlock />
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b-2 border-line bg-surface px-4 md:hidden">
        <NavLink to="/" aria-label="MemeBoard home">
          <Logo />
        </NavLink>
        <div className="flex items-center gap-1">
          <ThemeToggle />
          <UserBlock compact />
        </div>
      </header>

      <main className="pb-32 md:pb-28 md:pl-60">
        <div className="mx-auto max-w-6xl px-3 py-4 sm:px-4 sm:py-6 md:px-8">
          <Outlet />
        </div>
      </main>

      <TransportBar />

      {/* Mobile bottom tabs */}
      <nav
        aria-label="Main"
        style={{ gridTemplateColumns: `repeat(${NAV.length}, minmax(0, 1fr))` }}
        className="fixed inset-x-0 bottom-0 z-30 grid h-14 border-t-2 border-line bg-surface md:hidden"
      >
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 ${
                isActive ? 'text-ink' : 'text-faint'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon size={20} className={isActive ? 'text-volt' : undefined} />
                <span className="sticker">{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
