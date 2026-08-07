import { useCallback, useEffect, useRef, useState, type ComponentType } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BarChart3,
  LayoutGrid,
  LibraryBig,
  ListMusic,
  LogOut,
  Moon,
  Plus,
  Sun,
  Upload,
} from 'lucide-react';
import * as api from '../api';
import { ApiError, type PlayContext, type SoundSort } from '../api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { usePlayer } from '../hooks/usePlayer';
import type { HomeSection, Playlist, Recommendation, Sound, Tag } from '../types';
import BoardView from './BoardView';
import EditSoundModal from './EditSoundModal';
import LibraryView from './LibraryView';
import Logo from './Logo';
import PlaylistsView from './PlaylistsView';
import type { SoundActions } from './soundActions';
import StatsView from './StatsView';
import TransportBar from './TransportBar';
import { EmptyState, LedDot } from './ui';
import UploadModal from './UploadModal';

type View = 'board' | 'library' | 'playlists' | 'stats';
type Toast = { message: string; kind: 'error' | 'success' };

export interface BoardQuery {
  q: string;
  tag: string | null;
  sort: SoundSort;
}

const BOARD_PAGE = 60;

const NAV: { key: View; label: string; icon: ComponentType<{ size?: number | string; className?: string }> }[] = [
  { key: 'board', label: 'Board', icon: LayoutGrid },
  { key: 'library', label: 'Library', icon: LibraryBig },
  { key: 'playlists', label: 'Playlists', icon: ListMusic },
  { key: 'stats', label: 'Stats', icon: BarChart3 },
];

export default function AppShell() {
  const { user, logout } = useAuth();
  const { theme, toggle: toggleTheme } = useTheme();

  // Catalogue = the newest sounds, used to resolve playlist tracks and keep
  // the transport's counts fresh. The board list is queried separately.
  const [catalogue, setCatalogue] = useState<Sound[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [home, setHome] = useState<HomeSection[]>([]);
  const [recs, setRecs] = useState<Recommendation[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [boardQuery, setBoardQuery] = useState<BoardQuery>({ q: '', tag: null, sort: 'trending' });
  const [board, setBoard] = useState<{ items: Sound[]; total: number; loading: boolean }>({
    items: [],
    total: 0,
    loading: true,
  });

  const [view, setView] = useState<View>('board');
  const [toast, setToast] = useState<Toast | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [editing, setEditing] = useState<Sound | null>(null);

  // Private sounds stream through authorized blob URLs; cache per sound.
  const blobCache = useRef(new Map<number, string>());

  const showError = useCallback(
    (err: unknown) =>
      setToast({
        message: err instanceof ApiError ? err.message : 'Something went wrong.',
        kind: 'error',
      }),
    [],
  );

  const refreshFeeds = useCallback(() => {
    api.fetchHome().then(setHome).catch(() => {});
    api.listRecommendations(8).then(setRecs).catch(() => {});
    api.listTags().then(setTags).catch(() => {});
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [cat, pls] = await Promise.all([
        api.listSounds({ sort: 'new', limit: 100 }),
        api.listPlaylists(),
      ]);
      setCatalogue(cat.items);
      setPlaylists(pls);
      refreshFeeds();
    } catch (err) {
      setLoadError(err instanceof ApiError ? err.message : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  }, [refreshFeeds]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // The board follows its query server-side (search, tag, sort).
  useEffect(() => {
    let active = true;
    setBoard((b) => ({ ...b, loading: true }));
    api
      .listSounds({
        q: boardQuery.q || undefined,
        tag: boardQuery.tag ?? undefined,
        sort: boardQuery.sort,
        limit: BOARD_PAGE,
      })
      .then((page) => {
        if (active) setBoard({ items: page.items, total: page.total, loading: false });
      })
      .catch((err) => {
        if (active) {
          setBoard((b) => ({ ...b, loading: false }));
          showError(err);
        }
      });
    return () => {
      active = false;
    };
  }, [boardQuery, showError]);

  const loadMoreBoard = async () => {
    try {
      const page = await api.listSounds({
        q: boardQuery.q || undefined,
        tag: boardQuery.tag ?? undefined,
        sort: boardQuery.sort,
        limit: BOARD_PAGE,
        offset: board.items.length,
      });
      setBoard((b) => ({
        items: [...b.items, ...page.items.filter((s) => !b.items.some((x) => x.id === s.id))],
        total: page.total,
        loading: false,
      }));
    } catch (err) {
      showError(err);
    }
  };

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(id);
  }, [toast]);

  /** Reflect an updated sound in every list that can show it. */
  const applySoundUpdate = useCallback((fn: (s: Sound) => Sound) => {
    setCatalogue((prev) => prev.map(fn));
    setBoard((prev) => ({ ...prev, items: prev.items.map(fn) }));
    setHome((prev) => prev.map((sec) => ({ ...sec, sounds: sec.sounds.map(fn) })));
    setRecs((prev) => prev.map((r) => ({ ...r, sound: fn(r.sound) })));
  }, []);

  const upsertSound = useCallback(
    (updated: Sound) => applySoundUpdate((s) => (s.id === updated.id ? updated : s)),
    [applySoundUpdate],
  );

  const bumpPlayCount = useCallback(
    (id: number) =>
      applySoundUpdate((s) => (s.id === id ? { ...s, playCount: s.playCount + 1 } : s)),
    [applySoundUpdate],
  );

  // A finished (or interrupted) listen -> report engagement to the backend.
  const player = usePlayer((sound, info) => {
    api
      .recordPlay(sound.id, {
        durationMs: info.listenedMs,
        completed: info.completed,
        context: info.context,
      })
      .then(() => {
        bumpPlayCount(sound.id);
        refreshFeeds();
      })
      .catch(() => {});
  });

  const playSound = useCallback(
    async (sound: Sound, context: PlayContext = 'board') => {
      if (!sound.url) {
        setToast({ message: 'No audio on this one. Tragic.', kind: 'error' });
        return;
      }
      let src: string | undefined;
      if (!sound.isPublic) {
        try {
          src = blobCache.current.get(sound.id);
          if (!src) {
            src = await api.fetchAudioObjectUrl(sound.url);
            blobCache.current.set(sound.id, src);
          }
        } catch (err) {
          showError(err);
          return;
        }
      }
      const ok = await player.play(sound, { src, context });
      if (!ok) setToast({ message: 'Could not play this sound.', kind: 'error' });
    },
    [player, showError],
  );

  // The transport shows live counts, so resolve the freshest copy by id.
  const loaded = player.current;
  const activeSound = loaded
    ? (catalogue.find((s) => s.id === loaded.id) ??
       board.items.find((s) => s.id === loaded.id) ??
       loaded)
    : null;

  const handleNext = () => {
    const pool = board.items.length > 0 ? board.items : catalogue;
    if (!activeSound || pool.length === 0) return;
    const idx = pool.findIndex((s) => s.id === activeSound.id);
    playSound(pool[(idx + 1) % pool.length], 'board');
  };

  const actions: SoundActions = {
    play: playSound,
    like: async (sound) => {
      try {
        upsertSound(sound.userLiked ? await api.clearReaction(sound.id) : await api.likeSound(sound.id));
      } catch (err) {
        showError(err);
      }
    },
    dislike: async (sound) => {
      try {
        upsertSound(
          sound.userDisliked ? await api.clearReaction(sound.id) : await api.dislikeSound(sound.id),
        );
      } catch (err) {
        showError(err);
      }
    },
    download: async (sound) => {
      try {
        await api.downloadSound(sound);
      } catch (err) {
        showError(err);
      }
    },
    edit: (sound) => setEditing(sound),
    remove: async (sound) => {
      try {
        await api.deleteSound(sound.id);
        const drop = (list: Sound[]) => list.filter((s) => s.id !== sound.id);
        setCatalogue(drop);
        setBoard((prev) => ({ ...prev, items: drop(prev.items), total: Math.max(0, prev.total - 1) }));
        setHome((prev) => prev.map((sec) => ({ ...sec, sounds: drop(sec.sounds) })));
        setRecs((prev) => prev.filter((r) => r.sound.id !== sound.id));
        setPlaylists((prev) =>
          prev.map((p) => ({ ...p, soundIds: p.soundIds.filter((sid) => sid !== sound.id) })),
        );
        const blob = blobCache.current.get(sound.id);
        if (blob) {
          URL.revokeObjectURL(blob);
          blobCache.current.delete(sound.id);
        }
        if (player.current?.id === sound.id) player.stop();
        setToast({ message: `"${sound.name}" deleted. gone. reduced to atoms.`, kind: 'success' });
      } catch (err) {
        showError(err);
      }
    },
    addToPlaylist: async (playlistId, soundId) => {
      try {
        const updated = await api.addSoundToPlaylist(playlistId, soundId);
        setPlaylists((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
        setToast({ message: `yeeted into "${updated.name}".`, kind: 'success' });
      } catch (err) {
        showError(err);
      }
    },
  };

  const handleUploaded = (sound: Sound) => {
    setCatalogue((prev) => [sound, ...prev]);
    setBoard((prev) => ({ ...prev, items: [sound, ...prev.items], total: prev.total + 1 }));
    setUploadOpen(false);
    setView('board');
    setToast({ message: `"${sound.name}" is live. go crazy.`, kind: 'success' });
    refreshFeeds();
  };

  const handleEditSaved = (sound: Sound) => {
    upsertSound(sound);
    // Visibility may have changed; drop any stale blob so auth is re-checked.
    const blob = blobCache.current.get(sound.id);
    if (blob) {
      URL.revokeObjectURL(blob);
      blobCache.current.delete(sound.id);
    }
    setToast({ message: 'Saved.', kind: 'success' });
    api.listTags().then(setTags).catch(() => {});
  };

  const handleCreatePlaylist = async (name: string, isPrivate: boolean) => {
    try {
      const created = await api.createPlaylist(name, isPrivate);
      setPlaylists((prev) => [...prev, created]);
    } catch (err) {
      showError(err);
      throw err;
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

  const handleRemoveFromPlaylist = async (playlistId: number, soundId: number) => {
    try {
      const updated = await api.removeSoundFromPlaylist(playlistId, soundId);
      setPlaylists((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    } catch (err) {
      showError(err);
    }
  };

  /** Latest known copy of a sound (fresh reaction counts) for detached lists. */
  const resolveSound = useCallback(
    (s: Sound) =>
      catalogue.find((c) => c.id === s.id) ?? board.items.find((c) => c.id === s.id) ?? s,
    [catalogue, board.items],
  );

  const renderView = () => {
    if (loading) {
      return (
        <div className="flex flex-col items-center justify-center py-32 gap-4">
          <div className="w-8 h-8 border-2 border-line border-t-led rounded-full animate-spin" />
          <p className="silkscreen text-faint">cooking…</p>
        </div>
      );
    }
    if (loadError) {
      return (
        <EmptyState
          emoji="🔌"
          title="The server ghosted us"
          hint={loadError}
          action={
            <button
              onClick={loadAll}
              className="px-4 py-2 rounded-xl grad-accent text-sm font-bold hover:brightness-110 transition"
            >
              Try again
            </button>
          }
        />
      );
    }
    if (view === 'board') {
      return (
        <BoardView
          items={board.items}
          total={board.total}
          boardLoading={board.loading}
          query={boardQuery}
          onQueryChange={setBoardQuery}
          onLoadMore={loadMoreBoard}
          home={home}
          recs={recs}
          tags={tags}
          playlists={playlists}
          currentUserId={user?.id ?? null}
          activeId={activeSound?.id ?? null}
          isPlaying={player.isPlaying}
          actions={actions}
          onUploadClick={() => setUploadOpen(true)}
        />
      );
    }
    if (view === 'library') {
      return (
        <LibraryView
          playlists={playlists}
          currentUserId={user?.id ?? null}
          activeId={activeSound?.id ?? null}
          isPlaying={player.isPlaying}
          actions={actions}
          resolveSound={resolveSound}
        />
      );
    }
    if (view === 'playlists') {
      return (
        <PlaylistsView
          playlists={playlists}
          sounds={catalogue}
          currentUserId={user?.id ?? null}
          activeId={activeSound?.id ?? null}
          isPlaying={player.isPlaying}
          actions={actions}
          onCreate={handleCreatePlaylist}
          onDelete={handleDeletePlaylist}
          onRemoveSound={handleRemoveFromPlaylist}
        />
      );
    }
    return <StatsView onPlay={(s) => playSound(s, 'stats')} />;
  };

  return (
    <div className="h-screen flex overflow-hidden">
      {/* Desktop rail */}
      <aside className="hidden lg:flex flex-col w-60 shrink-0 bg-panel/50 border-r border-line">
        <div className="px-5 pt-5 pb-4">
          <Logo />
        </div>

        <div className="px-3 pb-4">
          <button
            onClick={() => setUploadOpen(true)}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl grad-accent
                       text-sm font-bold hover:brightness-110 active:scale-[0.99] transition shadow-led"
          >
            <Plus size={16} />
            Drop a sound
          </button>
        </div>

        <nav className="px-3 space-y-1" aria-label="Main">
          {NAV.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setView(key)}
              aria-current={view === key ? 'page' : undefined}
              className={`relative w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition
                ${view === key ? 'bg-fill2 text-ink' : 'text-muted hover:text-ink hover:bg-fill'}`}
            >
              {view === key && (
                <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-1 rounded-r-full bg-led" />
              )}
              <Icon size={18} className={view === key ? 'text-led' : ''} />
              {label}
            </button>
          ))}
        </nav>

        <div className="mt-auto border-t border-line px-3 py-4 space-y-3">
          <div className="px-2 silkscreen text-faint flex items-center gap-2">
            <LedDot tone="go" />
            {catalogue.length} sounds · {playlists.length} crates
          </div>
          <div className="flex items-center gap-2 px-1">
            <span
              className="w-8 h-8 rounded-full grad-accent flex items-center justify-center
                         text-sm font-extrabold shrink-0"
              aria-hidden
            >
              {(user?.displayName?.[0] ?? '?').toUpperCase()}
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-ink truncate">{user?.displayName}</div>
              <div className="text-[11px] text-faint truncate">{user?.email}</div>
            </div>
            <button
              onClick={toggleTheme}
              title={theme === 'dark' ? 'Lights on' : 'Lights off'}
              aria-label="Toggle theme"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-muted
                         hover:text-ink hover:bg-fill transition shrink-0"
            >
              {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
            </button>
            <button
              onClick={logout}
              title="Log out"
              aria-label="Log out"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-muted
                         hover:text-stop hover:bg-stop/10 transition shrink-0"
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main column */}
      <div className="flex-1 flex flex-col min-w-0 h-screen">
        {/* Mobile top bar */}
        <header className="lg:hidden shrink-0 flex items-center gap-2 px-4 h-14 bg-panel/60 backdrop-blur-xl border-b border-line">
          <Logo />
          <div className="ml-auto flex items-center gap-1">
            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="w-9 h-9 rounded-lg flex items-center justify-center text-muted hover:text-ink hover:bg-fill transition"
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <button
              onClick={logout}
              aria-label="Log out"
              className="w-9 h-9 rounded-lg flex items-center justify-center text-muted hover:text-stop hover:bg-stop/10 transition"
            >
              <LogOut size={16} />
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto">{renderView()}</main>

        {activeSound && (
          <TransportBar
            sound={activeSound}
            player={player}
            onReplay={() => playSound(activeSound)}
            onNext={handleNext}
          />
        )}

        {/* Mobile bottom tabs */}
        <nav className="lg:hidden shrink-0 bg-panel/85 backdrop-blur-xl border-t border-line flex" aria-label="Main">
          {NAV.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setView(key)}
              aria-current={view === key ? 'page' : undefined}
              className={`flex-1 flex flex-col items-center gap-1 py-2.5 text-[10px] font-mono uppercase tracking-wider transition
                ${view === key ? 'text-led' : 'text-muted'}`}
            >
              <Icon size={19} />
              {label}
            </button>
          ))}
          <button
            onClick={() => setUploadOpen(true)}
            className="flex-1 flex flex-col items-center gap-1 py-2.5 text-[10px] font-mono uppercase tracking-wider text-muted"
          >
            <Upload size={19} />
            Drop
          </button>
        </nav>
      </div>

      {/* Modals */}
      <UploadModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onUploaded={handleUploaded}
        onError={showError}
      />
      <EditSoundModal
        sound={editing}
        onClose={() => setEditing(null)}
        onSaved={handleEditSaved}
        onError={showError}
      />

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="fixed top-5 left-1/2 -translate-x-1/2 z-[300]"
          >
            <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-panel border border-line shadow-pop text-sm font-medium text-ink">
              <LedDot tone={toast.kind === 'error' ? 'stop' : 'go'} blink />
              {toast.message}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
