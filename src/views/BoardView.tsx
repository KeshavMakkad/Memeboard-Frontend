import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';
import * as api from '../api';
import { ApiError } from '../api';
import UploadModal from '../components/modals/UploadModal';
import SoundMenu from '../components/sound/SoundMenu';
import SoundPad from '../components/sound/SoundPad';
import { Button, Chip, EmptyState, Skeleton } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { usePlayer } from '../context/PlayerContext';
import { useSoundListSync } from '../context/SoundStoreContext';
import { useDebounced } from '../hooks/useDebounced';
import type { Sound, Tag } from '../types';

type UiSort = 'trending' | 'new' | 'goated' | 'beloved' | 'mine';

/** UI labels → what the server actually understands. */
const SORT_TO_API: Record<Exclude<UiSort, 'mine'>, api.SoundSort> = {
  trending: 'trending',
  new: 'new',
  goated: 'top',
  beloved: 'likes',
};

const SORTS: UiSort[] = ['trending', 'new', 'goated', 'beloved', 'mine'];
const PAGE = 30;

function matchesClientside(sound: Sound, q: string, tag: string | null): boolean {
  const needle = q.trim().toLowerCase();
  const qOk =
    !needle ||
    sound.name.toLowerCase().includes(needle) ||
    sound.tags.some((t) => t.includes(needle));
  const tagOk = !tag || sound.tags.includes(tag);
  return qOk && tagOk;
}

/** The main browse surface: a wall of pads with search, tags, and sorts. */
export default function BoardView() {
  const { user } = useAuth();
  const player = usePlayer();

  // Deep-linkable: /board?tag=sfx&q=bruh (e.g. from the stats page).
  const [params] = useSearchParams();
  const [sort, setSort] = useState<UiSort>('trending');
  const [q, setQ] = useState(() => params.get('q') ?? '');
  const dq = useDebounced(q, 300);
  const [tag, setTag] = useState<string | null>(() => params.get('tag'));

  const [tags, setTags] = useState<Tag[] | null>(null);
  const [items, setItems] = useState<Sound[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  useSoundListSync(setItems);

  const refreshTags = useCallback(() => {
    api
      .listTags()
      .then(setTags)
      .catch(() => setTags([]));
  }, []);

  useEffect(refreshTags, [refreshTags]);

  const fetchPage = useCallback(
    async (offset: number) => {
      if (sort === 'mine') {
        if (!user) return { items: [], total: 0 };
        // Your own catalogue (includes private); search/tag narrow it locally.
        const page = await api.listUserSounds(user.id, { limit: 100, offset });
        return { items: page.items, total: page.total };
      }
      const page = await api.listSounds({
        q: dq.trim() || undefined,
        tag: tag ?? undefined,
        sort: SORT_TO_API[sort],
        limit: PAGE,
        offset,
      });
      return { items: page.items, total: page.total };
    },
    [sort, dq, tag, user],
  );

  useEffect(() => {
    let live = true;
    setLoading(true);
    setError(null);
    fetchPage(0)
      .then((page) => {
        if (!live) return;
        setItems(page.items);
        setTotal(page.total);
      })
      .catch((err) => {
        if (live) setError(err instanceof ApiError ? err.message : 'Could not load the board.');
      })
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => {
      live = false;
    };
  }, [fetchPage]);

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const page = await fetchPage(items.length);
      setItems((prev) => [...prev, ...page.items]);
      setTotal(page.total);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load more.');
    } finally {
      setLoadingMore(false);
    }
  };

  const visible = useMemo(
    () => (sort === 'mine' ? items.filter((s) => matchesClientside(s, dq, tag)) : items),
    [sort, items, dq, tag],
  );

  const fire = (sound: Sound) => {
    void player.fire(sound, {
      context: dq.trim() ? 'search' : 'board',
      queue: visible,
    });
  };

  const searching = Boolean(dq.trim()) || tag !== null;
  const hasMore = sort !== 'mine' && items.length < total;

  const onUploaded = (sound: Sound) => {
    // Fresh uploads jump the queue; tag counts just changed too.
    setItems((prev) => [sound, ...prev.filter((s) => s.id !== sound.id)]);
    setTotal((t) => t + 1);
    refreshTags();
  };

  return (
    <section aria-label="Sound board" data-testid="board">
      {/* Header */}
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">the board</h1>
          <p className="sticker mt-1 text-faint">
            {loading ? 'counting…' : `${sort === 'mine' ? visible.length : total} certified bangers`}
          </p>
        </div>
        <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto">
          <div className="relative min-w-0 flex-1 sm:w-64 sm:flex-none">
            <Search
              size={16}
              aria-hidden
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint"
            />
            <input
              type="search"
              role="searchbox"
              aria-label="Search sounds"
              placeholder="search the archive…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="w-full rounded-lg border-2 border-line bg-card py-2 pl-9 pr-3 text-sm placeholder:text-faint focus:border-edge focus:outline-none"
            />
          </div>
          <Button variant="volt" onClick={() => setUploading(true)} data-testid="upload-open">
            <Plus size={16} /> drop a sound
          </Button>
        </div>
      </div>

      {/* Sorts */}
      <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Sort order">
        {SORTS.map((s) => (
          <Chip key={s} active={sort === s} onClick={() => setSort(s)}>
            {s}
          </Chip>
        ))}
      </div>

      {/* Tag chips */}
      {tags === null ? (
        <div className="mb-5 flex gap-2">
          {['w-16', 'w-20', 'w-14', 'w-24'].map((w) => (
            <Skeleton key={w} className={`h-7 rounded-full ${w}`} />
          ))}
        </div>
      ) : tags.length > 0 ? (
        <div
          className="scrollbar-none -mx-3 mb-5 flex gap-2 overflow-x-auto px-3 sm:-mx-4 sm:px-4"
          role="group"
          aria-label="Filter by tag"
        >
          {tag && (
            <Chip active onClick={() => setTag(null)} aria-label={`Clear tag filter ${tag}`}>
              ✕ #{tag}
            </Chip>
          )}
          {tags
            .filter((t) => t.name !== tag)
            .map((t) => (
              <Chip key={t.name} onClick={() => setTag(t.name)}>
                #{t.name}
                <span className="tnum opacity-60">{t.soundCount}</span>
              </Chip>
            ))}
        </div>
      ) : null}

      {/* The wall */}
      {error ? (
        <EmptyState
          emoji="💀"
          title="the board broke"
          action={
            <Button variant="volt" onClick={() => window.location.reload()}>
              try again
            </Button>
          }
        >
          {error}
        </EmptyState>
      ) : loading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {Array.from({ length: 10 }).map((_, i) => (
            <Skeleton key={i} className="h-44" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        sort === 'mine' && !searching ? (
          <EmptyState emoji="📦" title="you own nothing">
            the board remembers those who post. drop your first sound and claim your seat.
          </EmptyState>
        ) : searching ? (
          <EmptyState emoji="🕳️" title={`nothing goes “${dq.trim() || `#${tag}`}”`}>
            the meme you seek does not exist (yet). upload it and become the main character.
          </EmptyState>
        ) : (
          <EmptyState emoji="🦗" title="crickets">
            no sounds yet. someone has to go first, and it might as well be you.
          </EmptyState>
        )
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {visible.map((sound) => (
              <SoundPad
                key={sound.id}
                sound={sound}
                playing={player.current?.id === sound.id && player.isPlaying}
                onFire={() => fire(sound)}
                onTag={(t) => {
                  setTag(t);
                  setQ('');
                }}
                menu={<SoundMenu sound={sound} up />}
              />
            ))}
          </div>
          {hasMore && (
            <div className="mt-6 flex justify-center">
              <Button variant="card" onClick={loadMore} disabled={loadingMore}>
                {loadingMore ? 'digging…' : `more (${total - items.length} left)`}
              </Button>
            </div>
          )}
        </>
      )}

      {uploading && <UploadModal onClose={() => setUploading(false)} onUploaded={onUploaded} />}
    </section>
  );
}
