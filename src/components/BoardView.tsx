import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Search, Upload } from 'lucide-react';
import type { SoundSort } from '../api';
import type { HomeSection, Playlist, Recommendation, Sound, Tag } from '../types';
import { formatCount } from '../utils/format';
import type { BoardQuery } from './AppShell';
import type { SoundActions } from './soundActions';
import SoundPad from './SoundPad';
import { EmptyState, LedDot, VuBars } from './ui';

const SORTS: { key: SoundSort; label: string }[] = [
  { key: 'trending', label: 'trending' },
  { key: 'new', label: 'new' },
  { key: 'top', label: 'goated' },
  { key: 'likes', label: 'beloved' },
];

function Chip({
  active,
  label,
  onClick,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={`px-2.5 py-1.5 rounded-lg silkscreen transition whitespace-nowrap
        ${active ? 'grad-accent' : 'text-muted hover:text-ink bg-fill hover:bg-fill2'}`}
    >
      {label}
    </button>
  );
}

/** Mini pad for horizontal shelves; optionally captioned with a rec reason. */
function MiniPad({
  sound,
  reason,
  isPlaying,
  onPlay,
}: {
  sound: Sound;
  reason?: string;
  isPlaying: boolean;
  onPlay: () => void;
}) {
  return (
    <motion.button
      whileTap={{ scale: 0.95 }}
      onClick={onPlay}
      aria-label={`Play ${sound.name}`}
      className={`pad-surface shrink-0 w-40 rounded-xl border p-3 text-left transition
        ${isPlaying ? 'border-led/70 shadow-led' : 'border-line hover:border-faint/60'}`}
    >
      <div className="flex items-center justify-between">
        <span className="text-xl leading-none" aria-hidden>
          {sound.emoji}
        </span>
        {isPlaying && <VuBars />}
      </div>
      <div className="mt-2 text-xs font-bold text-ink truncate">{sound.name}</div>
      <div className="silkscreen text-faint mt-1 tnum truncate">
        {reason ?? `▶ ${formatCount(sound.playCount)}`}
      </div>
    </motion.button>
  );
}

interface Shelf {
  key: string;
  title: string;
  entries: { sound: Sound; reason?: string }[];
}

export default function BoardView({
  items,
  total,
  boardLoading,
  query,
  onQueryChange,
  onLoadMore,
  home,
  recs,
  tags,
  playlists,
  currentUserId,
  activeId,
  isPlaying,
  actions,
  onUploadClick,
}: {
  items: Sound[];
  total: number;
  boardLoading: boolean;
  query: BoardQuery;
  onQueryChange: (q: BoardQuery) => void;
  onLoadMore: () => void;
  home: HomeSection[];
  recs: Recommendation[];
  tags: Tag[];
  playlists: Playlist[];
  currentUserId: number | null;
  activeId: number | null;
  isPlaying: boolean;
  actions: SoundActions;
  onUploadClick: () => void;
}) {
  const [search, setSearch] = useState(query.q);
  const [mineOnly, setMineOnly] = useState(false);

  // Debounce typing into a server query.
  useEffect(() => {
    const id = setTimeout(() => {
      if (search !== query.q) onQueryChange({ ...query, q: search });
    }, 300);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const searching = query.q.trim().length > 0;
  const filtered = query.tag !== null || searching;
  const playContext = searching ? 'search' : 'board';

  const visible = useMemo(
    () => (mineOnly ? items.filter((s) => s.ownerId === currentUserId) : items),
    [items, mineOnly, currentUserId],
  );

  // Server-composed shelves; "made for you" is upgraded with rec reasons.
  const shelves = useMemo<Shelf[]>(() => {
    const fromHome: Shelf[] = home.map((sec: HomeSection) =>
      sec.key === 'made_for_you' && recs.length > 0
        ? {
            key: sec.key,
            title: sec.title,
            entries: recs.map((r: Recommendation) => ({ sound: r.sound, reason: r.reason })),
          }
        : { key: sec.key, title: sec.title, entries: sec.sounds.map((s) => ({ sound: s })) },
    );
    if (fromHome.length === 0 && recs.length > 0) {
      return [
        {
          key: 'made_for_you',
          title: 'Made for you',
          entries: recs.map((r) => ({ sound: r.sound, reason: r.reason })),
        },
      ];
    }
    return fromHome;
  }, [home, recs]);

  const gridTitle = mineOnly
    ? 'your uploads'
    : query.tag
      ? `#${query.tag}`
      : searching
        ? `results for "${query.q.trim()}"`
        : 'the whole board';

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-8">
      {/* Search + sort + filter */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px] max-w-md">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-faint pointer-events-none"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="search sounds, tags, vibes…"
            aria-label="Search sounds"
            className="w-full pl-9 pr-3.5 py-2 rounded-xl bg-panel border border-line text-sm text-ink
                       focus:outline-none focus:border-led transition"
          />
        </div>
        <div className="flex items-center gap-1" role="group" aria-label="Sort">
          {SORTS.map((s) => (
            <Chip
              key={s.key}
              active={query.sort === s.key}
              label={s.label}
              onClick={() => onQueryChange({ ...query, sort: s.key })}
            />
          ))}
        </div>
        <div className="w-px h-5 bg-line hidden sm:block" />
        <Chip active={mineOnly} label="mine" onClick={() => setMineOnly((m) => !m)} />
      </div>

      {/* Tag chips */}
      {tags.length > 0 && (
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar -mx-1 px-1" role="group" aria-label="Tags">
          {tags.map((t) => (
            <Chip
              key={t.name}
              active={query.tag === t.name}
              label={`#${t.name} · ${t.soundCount}`}
              onClick={() =>
                onQueryChange({ ...query, tag: query.tag === t.name ? null : t.name })
              }
            />
          ))}
        </div>
      )}

      {/* Home shelves (hidden while filtering — you asked for something specific) */}
      {!filtered &&
        !mineOnly &&
        shelves.map((shelf) => (
          <section key={shelf.key} aria-label={shelf.title}>
            <div className="flex items-center gap-2 mb-3">
              <LedDot tone="go" />
              <h2 className="silkscreen text-muted">{shelf.title}</h2>
            </div>
            <div className="flex gap-2.5 overflow-x-auto no-scrollbar -mx-1 px-1 pb-1">
              {shelf.entries.map(({ sound, reason }) => (
                <MiniPad
                  key={`${shelf.key}-${sound.id}`}
                  sound={sound}
                  reason={reason}
                  isPlaying={isPlaying && activeId === sound.id}
                  onPlay={() =>
                    actions.play(sound, shelf.key === 'made_for_you' ? 'recommendation' : 'home')
                  }
                />
              ))}
            </div>
          </section>
        ))}

      {/* The grid */}
      <section aria-label="All sounds">
        <div className="flex items-center gap-2 mb-3">
          <LedDot />
          <h2 className="silkscreen text-muted">{gridTitle}</h2>
          <span className="text-[11px] text-faint tnum ml-auto">
            {visible.length}
            {!mineOnly && total > items.length ? ` of ${total}` : ''} sound
            {visible.length === 1 ? '' : 's'}
          </span>
        </div>

        {boardLoading && items.length === 0 ? (
          <div className="flex justify-center py-20">
            <div className="w-7 h-7 border-2 border-line border-t-led rounded-full animate-spin" />
          </div>
        ) : visible.length === 0 ? (
          filtered || mineOnly ? (
            <EmptyState
              emoji="🕳️"
              title="nothing. absolutely nothing."
              hint={
                mineOnly
                  ? 'you haven\'t uploaded anything yet. the "drop a sound" button is right there.'
                  : 'the sound the world needs does not exist yet. drop it.'
              }
              action={
                <button
                  onClick={onUploadClick}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl grad-accent
                             text-sm font-bold hover:brightness-110 transition"
                >
                  <Upload size={15} />
                  Drop a sound
                </button>
              }
            />
          ) : (
            <EmptyState
              emoji="🦗"
              title="no sounds. just crickets."
              hint="be the change. drop the first sound."
              action={
                <button
                  onClick={onUploadClick}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl grad-accent
                             text-sm font-bold hover:brightness-110 transition"
                >
                  <Upload size={15} />
                  Drop a sound
                </button>
              }
            />
          )
        ) : (
          <>
            <motion.div
              layout
              className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3"
            >
              <AnimatePresence initial={false}>
                {visible.map((s) => (
                  <motion.div
                    key={s.id}
                    layout
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.16 }}
                  >
                    <SoundPad
                      sound={s}
                      playlists={playlists}
                      isActive={activeId === s.id}
                      isPlaying={isPlaying && activeId === s.id}
                      isOwner={s.ownerId != null && s.ownerId === currentUserId}
                      actions={actions}
                      playContext={playContext}
                    />
                  </motion.div>
                ))}
              </AnimatePresence>
            </motion.div>

            {!mineOnly && items.length < total && (
              <div className="flex justify-center mt-6">
                <button
                  onClick={onLoadMore}
                  className="px-4 py-2 rounded-xl bg-fill hover:bg-fill2 text-sm font-semibold
                             text-muted hover:text-ink transition"
                >
                  more sounds ({total - items.length} left)
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
