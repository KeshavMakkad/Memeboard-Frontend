import { useEffect, useState } from 'react';
import * as api from '../api';
import { ApiError } from '../api';
import SoundMenu from '../components/sound/SoundMenu';
import SoundRow from '../components/sound/SoundRow';
import { EmptyState, Skeleton } from '../components/ui';
import { usePlayer } from '../context/PlayerContext';
import { useSoundStore, applySoundEvent } from '../context/SoundStoreContext';
import type { HistoryEntry, Sound } from '../types';
import { timeAgo } from '../utils/format';

type Tab = 'history' | 'liked';

/** Your library: what you've blasted, and what earned a W. */
export default function LibraryView() {
  const player = usePlayer();
  const { subscribe } = useSoundStore();

  const [tab, setTab] = useState<Tab>('history');
  const [history, setHistory] = useState<HistoryEntry[] | null>(null);
  const [liked, setLiked] = useState<Sound[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    Promise.all([api.fetchHistory(50), api.fetchLiked(100)])
      .then(([h, l]) => {
        if (!live) return;
        setHistory(h.items);
        setLiked(l.items);
      })
      .catch((err) => {
        if (live) setError(err instanceof ApiError ? err.message : 'Library refused to open.');
      });
    return () => {
      live = false;
    };
  }, []);

  // Sync with edits/likes/deletes made anywhere in the app.
  useEffect(
    () =>
      subscribe((event) => {
        setHistory(
          (h) =>
            h &&
            h
              .filter((e) => !(event.type === 'remove' && e.sound.id === event.id))
              .map((e) =>
                event.type === 'patch' && e.sound.id === event.id
                  ? { ...e, sound: { ...e.sound, ...event.patch } }
                  : e,
              ),
        );
        setLiked((l) => {
          if (!l) return l;
          const next = applySoundEvent(l, event);
          // Un-liking a sound walks it out of this list.
          if (event.type === 'patch' && event.patch.userLiked === false)
            return next.filter((s) => s.id !== event.id);
          return next;
        });
      }),
    [subscribe],
  );

  const tabs: { key: Tab; label: string }[] = [
    { key: 'history', label: 'recently blasted' },
    { key: 'liked', label: 'certified Ws' },
  ];

  return (
    <section aria-label="Library" data-testid="library">
      <div className="mb-5">
        <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">library</h1>
        <p className="sticker mt-1 text-faint">your noise, catalogued</p>
      </div>

      <div role="tablist" aria-label="Library sections" className="mb-5 flex gap-2">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-lg px-3 py-2 text-sm font-bold transition-colors ${
              tab === t.key
                ? 'border-2 border-edge bg-volt text-accent-ink shadow-hard-sm'
                : 'border-2 border-line text-muted hover:text-ink'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error ? (
        <EmptyState emoji="💀" title="library broke">
          {error}
        </EmptyState>
      ) : tab === 'history' ? (
        history === null ? (
          <RowSkeletons />
        ) : history.length === 0 ? (
          <EmptyState emoji="🪦" title="no listens yet">
            your history is a blank slate. tragic. go make some noise.
          </EmptyState>
        ) : (
          <div className="space-y-1" data-testid="history-list">
            {history.map((entry) => (
              <SoundRow
                key={entry.sound.id}
                sound={entry.sound}
                playing={player.current?.id === entry.sound.id && player.isPlaying}
                onFire={() =>
                  void player.fire(entry.sound, {
                    context: 'history',
                    queue: history.map((e) => e.sound),
                  })
                }
                subtitle={`you ran this ${entry.playCount}× · ${timeAgo(entry.lastPlayedAt)}`}
                menu={<SoundMenu sound={entry.sound} />}
              />
            ))}
          </div>
        )
      ) : liked === null ? (
        <RowSkeletons />
      ) : liked.length === 0 ? (
        <EmptyState emoji="🧊" title="no likes given. cold.">
          when a sound earns the W, tap it. the archive keeps score.
        </EmptyState>
      ) : (
        <div className="space-y-1" data-testid="liked-list">
          {liked.map((sound) => (
            <SoundRow
              key={sound.id}
              sound={sound}
              playing={player.current?.id === sound.id && player.isPlaying}
              onFire={() => void player.fire(sound, { context: 'liked', queue: liked })}
              menu={<SoundMenu sound={sound} />}
            />
          ))}
        </div>
      )}
    </section>
  );
}

function RowSkeletons() {
  return (
    <div className="space-y-2">
      {Array.from({ length: 6 }).map((_, i) => (
        <Skeleton key={i} className="h-14" />
      ))}
    </div>
  );
}
