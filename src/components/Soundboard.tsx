import { useEffect, useState } from 'react';
import SoundRow from './SoundRow';
import UploadSound from './UploadSound';
import PlaylistView from './PlaylistView';
import * as api from '../api';
import { ApiError } from '../api';
import { useAuth } from '../context/AuthContext';
import type { Playlist, Sound } from '../types';

type View = 'sounds' | 'upload' | 'playlists';
type Toast = { message: string; kind: 'error' | 'success' };

const cardGradients = [
  'from-rose-600 to-orange-500',
  'from-violet-600 to-indigo-500',
  'from-emerald-600 to-teal-500',
  'from-amber-500 to-yellow-400',
  'from-cyan-500 to-blue-500',
  'from-pink-600 to-rose-500',
  'from-indigo-500 to-purple-600',
  'from-orange-500 to-red-500',
  'from-teal-500 to-green-500',
];

const Soundboard = () => {
  const { user, logout } = useAuth();

  const [sounds, setSounds] = useState<Sound[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [view, setView] = useState<View>('sounds');
  const [searchQuery, setSearchQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);

  const [currentSound, setCurrentSound] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioMap] = useState(() => new Map<number, HTMLAudioElement>());

  // Initial data load.
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [s, p] = await Promise.all([api.listSounds(), api.listPlaylists()]);
        if (active) {
          setSounds(s);
          setPlaylists(p);
        }
      } catch (err) {
        if (active) setLoadError(err instanceof ApiError ? err.message : 'Failed to load');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Auto-dismiss toasts.
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(id);
  }, [toast]);

  const showError = (err: unknown) =>
    setToast({ message: err instanceof ApiError ? err.message : 'Something broke 💀', kind: 'error' });

  const upsertSound = (updated: Sound) =>
    setSounds((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));

  const upsertPlaylist = (updated: Playlist) =>
    setPlaylists((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));

  const playSound = (sound: Sound) => {
    if (!sound.url) {
      setToast({ message: 'No audio available for this one 🤷', kind: 'error' });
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
      setToast({ message: 'Could not play that sound 😬', kind: 'error' });
    });
    audio.onended = () => setIsPlaying(false);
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
    setToast({ message: `"${newSound.name}" uploaded! LFG 🚀`, kind: 'success' });
  };

  const handleDeleteSound = async (id: number) => {
    try {
      await api.deleteSound(id);
      setSounds((prev) => prev.filter((s) => s.id !== id));
      setPlaylists((prev) =>
        prev.map((p) => ({ ...p, soundIds: p.soundIds.filter((sid) => sid !== id) })),
      );
      setToast({ message: 'Sound deleted 🗑️', kind: 'success' });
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

  const currentlyPlaying = sounds.find((s) => s.id === currentSound);
  const filteredSounds = sounds.filter((s) =>
    s.name.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const navItems: { key: View; emoji: string; label: string }[] = [
    { key: 'sounds', emoji: '🔊', label: 'Sounds' },
    { key: 'upload', emoji: '⬆️', label: 'Upload' },
    { key: 'playlists', emoji: '📋', label: 'Playlists' },
  ];

  return (
    <div className="min-h-screen bg-gag-bg text-gag-text font-body flex flex-col">
      {/* Top Navigation Bar */}
      <nav className="sticky top-0 z-50 bg-gag-nav border-b border-gag-border">
        <div className="max-w-6xl mx-auto px-4 flex items-center justify-between h-14 gap-2">
          <div className="flex items-center gap-1">
            {navItems.map((item) => (
              <button
                key={item.key}
                onClick={() => setView(item.key)}
                className={`flex items-center gap-2 px-4 py-1.5 rounded-full font-bold text-sm transition-all
                  ${view === item.key
                    ? 'bg-gag-accent text-white shadow-lg shadow-gag-accent/30'
                    : 'text-gag-muted hover:text-white hover:bg-gag-card'}`}
              >
                <span className="text-base">{item.emoji}</span>
                <span className="hidden sm:inline">{item.label}</span>
              </button>
            ))}
          </div>

          {view === 'sounds' && (
            <div className="flex-1 max-w-sm">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="🔍 Search sounds..."
                className="w-full px-4 py-2 rounded-full bg-gag-card border border-gag-border text-white text-sm
                           font-semibold placeholder-gag-muted/60 focus:outline-none focus:border-gag-accent transition-all"
              />
            </div>
          )}

          {/* User menu */}
          <div className="relative">
            <button
              onClick={() => setMenuOpen((o) => !o)}
              className="flex items-center gap-2 pl-1 pr-3 py-1 rounded-full bg-gag-card border border-gag-border
                         hover:border-gag-accent/50 transition-all"
            >
              <span className="w-7 h-7 rounded-full bg-gag-accent flex items-center justify-center text-sm font-extrabold text-white">
                {(user?.displayName?.[0] ?? '?').toUpperCase()}
              </span>
              <span className="hidden sm:inline text-xs font-bold text-white max-w-[90px] truncate">
                {user?.displayName}
              </span>
            </button>
            {menuOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
                <div className="absolute right-0 mt-2 w-52 bg-[#282828] border border-[#3e3e3e] rounded-xl shadow-2xl py-2 z-50 animate-fade-in">
                  <div className="px-4 py-2 border-b border-[#3e3e3e]">
                    <p className="text-xs text-gag-muted font-semibold">Signed in as</p>
                    <p className="text-sm text-white font-bold truncate">{user?.email}</p>
                  </div>
                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      logout();
                    }}
                    className="w-full text-left px-4 py-2 text-sm font-bold text-gag-red hover:bg-[#3e3e3e] transition-colors"
                  >
                    🚪 Log out
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 pb-24">
        <div className="max-w-6xl mx-auto px-4 py-6">
          {loading ? (
            <div className="text-center py-24">
              <div className="text-5xl mb-3 animate-pulse-soft">🎧</div>
              <p className="meme-caption text-xl text-white">Loading sounds...</p>
            </div>
          ) : loadError ? (
            <div className="text-center py-20 bg-gag-card rounded-2xl border border-gag-red/30">
              <div className="text-5xl mb-3">📡</div>
              <p className="text-xl font-extrabold font-display text-white mb-1">Couldn't reach the server</p>
              <p className="text-gag-muted text-sm font-semibold">{loadError}</p>
            </div>
          ) : (
            <>
              {view === 'sounds' &&
                (filteredSounds.length === 0 ? (
                  <div className="text-center py-16">
                    <div className="text-5xl mb-3">🔍</div>
                    <p className="meme-caption text-xl text-white">NO RESULTS</p>
                    <p className="text-gag-muted text-sm font-semibold mt-1">Try a different search term</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3">
                    {filteredSounds.map((sound, i) => (
                      <SoundRow
                        key={sound.id}
                        sound={sound}
                        isPlaying={currentSound === sound.id}
                        onPlay={() => playSound(sound)}
                        onLike={() => handleLike(sound)}
                        onDislike={() => handleDislike(sound)}
                        playlists={playlists}
                        onAddToPlaylist={handleAddToPlaylist}
                        canDelete={sound.ownerId != null && sound.ownerId === user?.id}
                        onDeleteSound={handleDeleteSound}
                        gradient={cardGradients[i % cardGradients.length]}
                      />
                    ))}
                  </div>
                ))}

              {view === 'upload' && <UploadSound onUpload={handleUpload} onError={showError} />}

              {view === 'playlists' && (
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
                />
              )}
            </>
          )}
        </div>
      </main>

      {/* Toast */}
      {toast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-[300] animate-bounce-in">
          <div
            className={`px-5 py-3 rounded-xl font-bold text-sm shadow-2xl border
              ${toast.kind === 'error'
                ? 'bg-gag-red/15 border-gag-red/40 text-gag-red'
                : 'bg-gag-green/15 border-gag-green/40 text-gag-green'}`}
          >
            {toast.message}
          </div>
        </div>
      )}

      {/* Now Playing Bar */}
      {currentlyPlaying && (
        <div className="fixed bottom-0 left-0 right-0 z-50 bg-gag-nav/95 backdrop-blur-xl border-t border-gag-border">
          <div className="max-w-6xl mx-auto px-4 py-2.5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-lg flex items-center justify-center text-xl transition-all duration-300
                  ${isPlaying ? 'bg-gag-accent animate-pulse shadow-lg shadow-gag-accent/40' : 'bg-gag-card border border-gag-border'}`}
              >
                {currentlyPlaying.emoji}
              </div>
              <div>
                <div className="font-extrabold text-white text-sm font-display">{currentlyPlaying.name}</div>
                <div className={`text-[10px] font-bold ${isPlaying ? 'text-gag-green' : 'text-gag-muted'}`}>
                  {isPlaying ? '🎶 NOW PLAYING' : '⏸️ Paused'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleReplay}
                className="w-9 h-9 rounded-full flex items-center justify-center text-gag-muted hover:text-white hover:bg-gag-card transition-all active:scale-90"
                title="Replay"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
              </button>
              <button
                onClick={() => (isPlaying ? null : handleReplay())}
                className={`w-10 h-10 rounded-full flex items-center justify-center transition-all
                  ${isPlaying ? 'bg-gag-accent text-white cursor-default shadow-lg shadow-gag-accent/40' : 'bg-white text-black hover:scale-110 active:scale-90'}`}
                disabled={isPlaying}
              >
                {isPlaying ? (
                  <div className="flex gap-1">
                    <div className="w-1 h-4 bg-white rounded-sm" />
                    <div className="w-1 h-4 bg-white rounded-sm" />
                  </div>
                ) : (
                  <svg className="w-4 h-4 ml-0.5" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M5 4a1 1 0 011.707-.707l8 8a1 1 0 010 1.414l-8 8A1 1 0 015 20V4z" />
                  </svg>
                )}
              </button>
              <button
                onClick={handlePlayNext}
                className="w-9 h-9 rounded-full flex items-center justify-center text-gag-muted hover:text-white hover:bg-gag-card transition-all active:scale-90"
                title="Play Next"
              >
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M4.555 5.168A1 1 0 003 6v8a1 1 0 001.555.832L10 11.202V14a1 1 0 001.555.832l6-4a1 1 0 000-1.664l-6-4A1 1 0 0010 6v2.798l-5.445-3.63z" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Soundboard;
