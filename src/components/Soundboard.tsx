import { useEffect, useState } from 'react';
import SoundRow from './SoundRow';
import UploadSound from './UploadSound';
import PlaylistView from './PlaylistView';
import Logo from './Logo';
import * as api from '../api';
import { ApiError } from '../api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import type { Playlist, Sound, UserStats } from '../types';
import { formatCount, pluralPlays } from '../utils/format';
import {
  SoundsIcon,
  UploadIcon,
  PlaylistIcon,
  SearchIcon,
  PlayIcon,
  PauseIcon,
  NextIcon,
  ReplayIcon,
  LogOutIcon,
  SunIcon,
  MoonIcon,
  SparkleIcon,
} from './icons';

type View = 'sounds' | 'upload' | 'playlists';
type Toast = { message: string; kind: 'error' | 'success' };

const navItems: { key: View; label: string; Icon: typeof SoundsIcon }[] = [
  { key: 'sounds', label: 'Sounds', Icon: SoundsIcon },
  { key: 'upload', label: 'Upload', Icon: UploadIcon },
  { key: 'playlists', label: 'Playlists', Icon: PlaylistIcon },
];

const Soundboard = () => {
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();

  const [sounds, setSounds] = useState<Sound[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [recommended, setRecommended] = useState<Sound[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [view, setView] = useState<View>('sounds');
  const [searchQuery, setSearchQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [stats, setStats] = useState<UserStats | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);

  const [currentSound, setCurrentSound] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioMap] = useState(() => new Map<number, HTMLAudioElement>());

  const refreshRecommendations = () => {
    api
      .listRecommendations(6)
      .then(setRecommended)
      .catch(() => setRecommended([]));
  };

  // Load listening stats lazily, the moment the account menu is opened.
  const toggleAccountMenu = () => {
    setMenuOpen((open) => {
      const next = !open;
      if (next) api.fetchStats().then(setStats).catch(() => setStats(null));
      return next;
    });
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [s, p, r] = await Promise.all([
          api.listSounds(),
          api.listPlaylists(),
          api.listRecommendations(6).catch(() => [] as Sound[]),
        ]);
        if (active) {
          setSounds(s);
          setPlaylists(p);
          setRecommended(r);
        }
      } catch (err) {
        if (active) setLoadError(err instanceof ApiError ? err.message : 'Failed to load data');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(id);
  }, [toast]);

  const showError = (err: unknown) =>
    setToast({
      message: err instanceof ApiError ? err.message : 'Something went wrong.',
      kind: 'error',
    });

  const upsertSound = (updated: Sound) =>
    setSounds((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));

  // Reflect a recorded play immediately in both lists that can show the sound.
  const bumpPlayCount = (id: number) => {
    const inc = (s: Sound) => (s.id === id ? { ...s, playCount: s.playCount + 1 } : s);
    setSounds((prev) => prev.map(inc));
    setRecommended((prev) => prev.map(inc));
  };

  const upsertPlaylist = (updated: Playlist) =>
    setPlaylists((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));

  const playSound = (sound: Sound) => {
    if (!sound.url) {
      setToast({ message: 'No audio available for this sound.', kind: 'error' });
      return;
    }
    if (currentSound !== null) {
      const current = audioMap.get(currentSound);
      if (current) {
        current.pause();
        current.currentTime = 0;
      }
    }

    let audio = audioMap.get(sound.id);
    if (!audio) {
      audio = new Audio(sound.url);
      audioMap.set(sound.id, audio);
    }

    audio.currentTime = 0;
    setCurrentSound(sound.id);
    setIsPlaying(true);
    audio.play().catch(() => {
      setCurrentSound(null);
      setIsPlaying(false);
      setToast({ message: 'Could not play this sound.', kind: 'error' });
    });
    audio.onended = () => setIsPlaying(false);

    // Log the play (feeds recommendations + play counts); best-effort.
    api
      .recordPlay(sound.id)
      .then(() => {
        bumpPlayCount(sound.id);
        refreshRecommendations();
      })
      .catch(() => {});
  };

  const handleDownload = async (sound: Sound) => {
    try {
      await api.downloadSound(sound);
    } catch (err) {
      showError(err);
    }
  };

  const handleReplay = () => {
    if (currentSound !== null) {
      const sound = sounds.find((s) => s.id === currentSound);
      if (sound) playSound(sound);
    }
  };

  const handlePlayNext = () => {
    if (currentSound !== null && sounds.length > 0) {
      const idx = sounds.findIndex((s) => s.id === currentSound);
      playSound(sounds[(idx + 1) % sounds.length]);
    }
  };

  const handleLike = async (sound: Sound) => {
    try {
      upsertSound(sound.userLiked ? await api.clearReaction(sound.id) : await api.likeSound(sound.id));
    } catch (err) {
      showError(err);
    }
  };

  const handleDislike = async (sound: Sound) => {
    try {
      upsertSound(
        sound.userDisliked ? await api.clearReaction(sound.id) : await api.dislikeSound(sound.id),
      );
    } catch (err) {
      showError(err);
    }
  };

  const handleUpload = (newSound: Sound) => {
    setSounds((prev) => [...prev, newSound]);
    setView('sounds');
    setToast({ message: `"${newSound.name}" uploaded.`, kind: 'success' });
  };

  const handleDeleteSound = async (id: number) => {
    try {
      await api.deleteSound(id);
      setSounds((prev) => prev.filter((s) => s.id !== id));
      setPlaylists((prev) =>
        prev.map((p) => ({ ...p, soundIds: p.soundIds.filter((sid) => sid !== id) })),
      );
      setToast({ message: 'Sound deleted.', kind: 'success' });
    } catch (err) {
      showError(err);
    }
  };

  const handleCreatePlaylist = async (name: string, isPrivate: boolean) => {
    try {
      const created = await api.createPlaylist(name, isPrivate);
      setPlaylists((prev) => [...prev, created]);
    } catch (err) {
      showError(err);
    }
  };

  const handleDeletePlaylist = async (id: number) => {
    try {
      await api.deletePlaylist(id);
      setPlaylists((prev) => prev.filter((p) => p.id !== id));
    } catch (err) {
      showError(err);
    }
  };

  const handleAddToPlaylist = async (playlistId: number, soundId: number) => {
    try {
      upsertPlaylist(await api.addSoundToPlaylist(playlistId, soundId));
    } catch (err) {
      showError(err);
    }
  };

  const handleRemoveFromPlaylist = async (playlistId: number, soundId: number) => {
    try {
      upsertPlaylist(await api.removeSoundFromPlaylist(playlistId, soundId));
    } catch (err) {
      showError(err);
    }
  };

  const renderSoundRow = (sound: Sound) => (
    <SoundRow
      key={sound.id}
      sound={sound}
      isPlaying={currentSound === sound.id}
      onPlay={() => playSound(sound)}
      onLike={() => handleLike(sound)}
      onDislike={() => handleDislike(sound)}
      playlists={playlists}
      onAddToPlaylist={handleAddToPlaylist}
      onDownload={handleDownload}
      canDelete={sound.ownerId != null && sound.ownerId === user?.id}
      onDeleteSound={handleDeleteSound}
    />
  );

  const currentlyPlaying = sounds.find((s) => s.id === currentSound);
  const filteredSounds = sounds.filter((s) =>
    s.name.toLowerCase().includes(searchQuery.toLowerCase()),
  );
  const pageTitle = view === 'sounds' ? 'Sounds' : view === 'upload' ? 'Upload' : 'Playlists';

  const renderContent = () => {
    if (loading) {
      return (
        <div className="flex flex-col items-center justify-center py-32 text-gag-muted">
          <div className="w-8 h-8 border-2 border-gag-border border-t-gag-accent rounded-full animate-spin" />
          <p className="mt-4 text-sm font-medium">Loading your library…</p>
        </div>
      );
    }
    if (loadError) {
      return (
        <div className="max-w-md mx-auto text-center py-24">
          <h2 className="text-lg font-semibold text-gag-text">Couldn't reach the server</h2>
          <p className="text-gag-muted text-sm mt-2">{loadError}</p>
        </div>
      );
    }
    if (view === 'sounds') {
      return filteredSounds.length === 0 ? (
        <div className="text-center py-28">
          <h2 className="text-lg font-semibold text-gag-text">No sounds found</h2>
          <p className="text-gag-muted text-sm mt-2">
            {searchQuery ? `Nothing matches "${searchQuery}".` : 'Upload one to get started.'}
          </p>
        </div>
      ) : (
        <div className="max-w-4xl space-y-7">
          {!searchQuery && recommended.length > 0 && (
            <section>
              <div className="flex items-center gap-2 px-2 mb-2">
                <SparkleIcon size={15} className="text-gag-accent" />
                <h2 className="text-sm font-semibold text-gag-text">Recommended for you</h2>
                <span className="text-xs text-gag-subtle">· from what you play</span>
              </div>
              <div className="space-y-0.5">{recommended.map(renderSoundRow)}</div>
            </section>
          )}
          <section>
            <div className="flex items-baseline justify-between px-2 mb-2">
              <h2 className="text-sm font-semibold text-gag-text">All sounds</h2>
              <span className="text-xs text-gag-subtle tnum">{filteredSounds.length} total</span>
            </div>
            <div className="space-y-0.5">{filteredSounds.map(renderSoundRow)}</div>
          </section>
        </div>
      );
    }
    if (view === 'upload') {
      return <UploadSound onUpload={handleUpload} onError={showError} />;
    }
    return (
      <PlaylistView
        sounds={sounds}
        playlists={playlists}
        currentSoundId={currentSound}
        currentUserId={user?.id ?? null}
        onPlaySound={playSound}
        onLike={handleLike}
        onDislike={handleDislike}
        onAddToPlaylist={handleAddToPlaylist}
        onRemoveFromPlaylist={handleRemoveFromPlaylist}
        onCreatePlaylist={handleCreatePlaylist}
        onDeletePlaylist={handleDeletePlaylist}
        onDeleteSound={handleDeleteSound}
        onDownload={handleDownload}
      />
    );
  };

  return (
    <div className="h-screen flex overflow-hidden text-gag-text">
      {/* Sidebar (desktop) */}
      <aside className="hidden lg:flex flex-col w-60 shrink-0 bg-gag-card/70 backdrop-blur-xl border-r border-gag-border">
        <div className="px-5 py-5">
          <Logo />
        </div>
        <nav className="px-3 space-y-1">
          {navItems.map(({ key, label, Icon }) => (
            <button
              key={key}
              onClick={() => setView(key)}
              className={`relative w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold transition
                ${view === key ? 'bg-gag-fillStrong text-gag-text' : 'text-gag-muted hover:text-gag-text hover:bg-gag-fill'}`}
            >
              {view === key && (
                <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-1 rounded-r-full bg-gag-accent" />
              )}
              <Icon size={20} className={view === key ? 'text-gag-accent' : ''} />
              {label}
            </button>
          ))}
        </nav>
        <div className="mt-auto px-5 py-4 text-xs text-gag-subtle">
          {sounds.length} sounds · {playlists.length} playlists
        </div>
      </aside>

      {/* Main column */}
      <div className="flex-1 flex flex-col min-w-0 h-screen">
        {/* Header */}
        <header className="relative z-30 shrink-0 bg-gag-card/60 backdrop-blur-xl border-b border-gag-border">
          <div className="flex items-center gap-3 h-16 px-4 sm:px-6">
            <div className="lg:hidden">
              <Logo className="text-base" />
            </div>

            {view === 'sounds' ? (
              <div className="relative flex-1 max-w-md">
                <SearchIcon
                  size={18}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gag-subtle pointer-events-none"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search sounds"
                  className="w-full pl-10 pr-4 py-2.5 rounded-full bg-gag-card border border-gag-border text-gag-text text-sm
                             placeholder-gag-subtle focus:outline-none focus:border-gag-accent transition"
                />
              </div>
            ) : (
              <h1 className="text-lg font-bold text-gag-text">{pageTitle}</h1>
            )}

            <div className="ml-auto flex items-center gap-2">
              {/* Theme toggle */}
              <button
                onClick={toggle}
                title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
                aria-label="Toggle theme"
                className="w-9 h-9 rounded-full flex items-center justify-center text-gag-muted hover:text-gag-text hover:bg-gag-fill border border-gag-border transition"
              >
                {theme === 'dark' ? <SunIcon size={17} /> : <MoonIcon size={17} />}
              </button>

              {/* Account menu */}
              <div className="relative">
              <button
                onClick={toggleAccountMenu}
                className="flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-full bg-gag-card border border-gag-border hover:border-gag-subtle transition"
              >
                <span className="w-7 h-7 rounded-full bg-gag-accent flex items-center justify-center text-sm font-bold text-white">
                  {(user?.displayName?.[0] ?? '?').toUpperCase()}
                </span>
                <span className="hidden sm:inline text-sm font-semibold text-gag-text max-w-[120px] truncate">
                  {user?.displayName}
                </span>
              </button>
              {menuOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
                  <div className="absolute right-0 mt-2 w-56 bg-gag-card border border-gag-border rounded-xl shadow-pop py-1.5 z-50 animate-scale-in origin-top-right">
                    <div className="px-4 py-2.5 border-b border-gag-border">
                      <p className="text-xs text-gag-muted">Signed in as</p>
                      <p className="text-sm text-gag-text font-semibold truncate">{user?.email}</p>
                    </div>

                    {/* Listening activity */}
                    <div className="px-4 py-3 border-b border-gag-border">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-gag-subtle mb-2">
                        Your activity
                      </p>
                      {stats ? (
                        <>
                          <div className="grid grid-cols-3 gap-2 text-center">
                            {[
                              { label: 'Plays', value: stats.totalPlays },
                              { label: 'Sounds', value: stats.uniqueSounds },
                              { label: 'Likes', value: stats.likesGiven },
                            ].map((stat) => (
                              <div key={stat.label} className="rounded-lg bg-gag-fill py-2">
                                <div className="tnum text-base font-bold text-gag-text leading-none">
                                  {formatCount(stat.value)}
                                </div>
                                <div className="text-[10px] text-gag-subtle mt-1">{stat.label}</div>
                              </div>
                            ))}
                          </div>
                          {stats.topSounds[0] && (
                            <div className="mt-2.5 flex items-center gap-2">
                              <span className="text-base leading-none">
                                {stats.topSounds[0].sound.emoji}
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="text-xs font-medium text-gag-text truncate">
                                  {stats.topSounds[0].sound.name}
                                </div>
                                <div className="text-[10px] text-gag-subtle tnum">
                                  Your #1 · {pluralPlays(stats.topSounds[0].plays)}
                                </div>
                              </div>
                            </div>
                          )}
                        </>
                      ) : (
                        <p className="text-xs text-gag-subtle">No plays yet — hit play on a sound.</p>
                      )}
                    </div>

                    <button
                      onClick={() => {
                        setMenuOpen(false);
                        logout();
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-gag-muted hover:text-gag-text hover:bg-gag-cardHover transition"
                    >
                      <LogOutIcon size={17} />
                      Log out
                    </button>
                  </div>
                </>
              )}
              </div>
            </div>
          </div>
        </header>

        {/* Scrollable content */}
        <main className="flex-1 overflow-y-auto px-4 sm:px-6 py-6">
          <div className="max-w-6xl mx-auto">{renderContent()}</div>
        </main>

        {/* Now playing bar */}
        {currentlyPlaying && (
          <div className="shrink-0 bg-gag-card/70 backdrop-blur-xl border-t border-gag-border animate-slide-up">
            <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`relative w-11 h-11 rounded-xl flex items-center justify-center text-xl shrink-0 overflow-hidden border
                    ${isPlaying ? 'border-gag-accent/40 bg-gag-accent/10' : 'border-gag-border bg-gag-fill'}`}
                >
                  {currentlyPlaying.emoji}
                </div>
                <div className="min-w-0">
                  <div className="font-semibold text-gag-text text-sm truncate">
                    {currentlyPlaying.name}
                  </div>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    {isPlaying && (
                      <span className="flex items-end gap-[2px] h-3">
                        {[0, 0.15, 0.3].map((d) => (
                          <span
                            key={d}
                            className="w-[3px] bg-gag-accent rounded-full animate-wave"
                            style={{ animationDelay: `${d}s` }}
                          />
                        ))}
                      </span>
                    )}
                    <span className="text-xs text-gag-muted tnum">
                      {isPlaying ? 'Now playing' : 'Paused'}
                      {currentlyPlaying.playCount > 0 &&
                        ` · ${pluralPlays(currentlyPlaying.playCount)}`}
                      {currentlyPlaying.listenerCount > 0 &&
                        ` · ${formatCount(currentlyPlaying.listenerCount)} ${
                          currentlyPlaying.listenerCount === 1 ? 'listener' : 'listeners'
                        }`}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={handleReplay}
                  className="w-9 h-9 rounded-full flex items-center justify-center text-gag-muted hover:text-gag-text hover:bg-gag-cardHover transition"
                  title="Replay"
                >
                  <ReplayIcon size={18} />
                </button>
                <button
                  onClick={() => (isPlaying ? null : handleReplay())}
                  className="w-10 h-10 rounded-full flex items-center justify-center bg-gag-accent text-white hover:bg-gag-accentHover active:scale-95 transition"
                  disabled={isPlaying}
                  title={isPlaying ? 'Playing' : 'Play'}
                >
                  {isPlaying ? <PauseIcon size={18} /> : <PlayIcon size={18} />}
                </button>
                <button
                  onClick={handlePlayNext}
                  className="w-9 h-9 rounded-full flex items-center justify-center text-gag-muted hover:text-gag-text hover:bg-gag-cardHover transition"
                  title="Next"
                >
                  <NextIcon size={18} />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Mobile bottom navigation */}
        <nav className="lg:hidden shrink-0 bg-gag-card/70 backdrop-blur-xl border-t border-gag-border flex">
          {navItems.map(({ key, label, Icon }) => (
            <button
              key={key}
              onClick={() => setView(key)}
              className={`flex-1 flex flex-col items-center gap-1 py-2.5 text-[11px] font-semibold transition
                ${view === key ? 'text-gag-accent' : 'text-gag-muted'}`}
            >
              <Icon size={21} />
              {label}
            </button>
          ))}
        </nav>
      </div>

      {/* Toast */}
      {toast && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-[300] animate-slide-up">
          <div
            className={`px-4 py-2.5 rounded-lg font-medium text-sm shadow-pop border
              ${toast.kind === 'error'
                ? 'bg-gag-card border-gag-red/40 text-gag-red'
                : 'bg-gag-card border-gag-accent/40 text-gag-accent'}`}
          >
            {toast.message}
          </div>
        </div>
      )}
    </div>
  );
};

export default Soundboard;
