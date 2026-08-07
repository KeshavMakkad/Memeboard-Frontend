import { useEffect, useState } from 'react';
import * as api from '../api';
import { ApiError } from '../api';
import type { HistoryEntry, Playlist, Sound } from '../types';
import type { SoundActions } from './soundActions';
import SoundListRow from './SoundListRow';
import { EmptyState, LedDot } from './ui';

type Tab = 'history' | 'liked';

function timeAgo(iso: string): string {
  const ms = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(ms / 60_000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'yesterday';
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

/** Your library: recently played + everything you've liked. */
export default function LibraryView({
  playlists,
  currentUserId,
  activeId,
  isPlaying,
  actions,
  resolveSound,
}: {
  playlists: Playlist[];
  currentUserId: number | null;
  activeId: number | null;
  isPlaying: boolean;
  actions: SoundActions;
  /** Swap in the freshest copy of a sound (live reaction counts). */
  resolveSound: (s: Sound) => Sound;
}) {
  const [tab, setTab] = useState<Tab>('history');
  const [history, setHistory] = useState<HistoryEntry[] | null>(null);
  const [liked, setLiked] = useState<Sound[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (tab === 'history') {
      api
        .fetchHistory(50)
        .then((page) => {
          if (active) {
            setHistory(page.items);
            setError(null);
          }
        })
        .catch((err) => active && setError(err instanceof ApiError ? err.message : 'Could not load.'));
    } else {
      api
        .fetchLiked(100)
        .then((page) => {
          if (active) {
            setLiked(page.items);
            setError(null);
          }
        })
        .catch((err) => active && setError(err instanceof ApiError ? err.message : 'Could not load.'));
    }
    return () => {
      active = false;
    };
  }, [tab]);

  const row = (sound: Sound, subtitle?: string, key?: string) => {
    const fresh = resolveSound(sound);
    return (
      <SoundListRow
        key={key ?? fresh.id}
        sound={fresh}
        playlists={playlists}
        isActive={activeId === fresh.id}
        isPlaying={isPlaying && activeId === fresh.id}
        isOwner={fresh.ownerId != null && fresh.ownerId === currentUserId}
        actions={actions}
        playContext={tab}
        subtitle={subtitle}
      />
    );
  };

  const loading = tab === 'history' ? history === null : liked === null;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6">
      <div className="flex items-center gap-2 mb-4">
        <LedDot />
        <h1 className="silkscreen text-muted">your library</h1>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 rounded-xl bg-fill mb-5 max-w-xs" role="tablist">
        {(['history', 'liked'] as const).map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            onClick={() => {
              setTab(t);
              setError(null);
            }}
            className={`flex-1 py-2 rounded-lg silkscreen transition
              ${tab === t ? 'grad-accent' : 'text-muted hover:text-ink'}`}
          >
            {t}
          </button>
        ))}
      </div>

      {error ? (
        <EmptyState emoji="📼" title="Library unavailable" hint={error} />
      ) : loading ? (
        <div className="flex justify-center py-20">
          <div className="w-7 h-7 border-2 border-line border-t-led rounded-full animate-spin" />
        </div>
      ) : tab === 'history' ? (
        history!.length === 0 ? (
          <EmptyState
            emoji="👻"
            title="you haven't played anything"
            hint="the pads are right there. go press one."
          />
        ) : (
          <div className="space-y-0.5">
            {history!.map((e) =>
              row(
                e.sound,
                `played ${e.playCount}× · last ${timeAgo(e.lastPlayedAt)}`,
                `h-${e.sound.id}`,
              ),
            )}
          </div>
        )
      ) : liked!.length === 0 ? (
        <EmptyState
          emoji="🧊"
          title="no likes given"
          hint="cold. heartless, even. smash a heart on something."
        />
      ) : (
        <div className="space-y-0.5">{liked!.map((s) => row(s))}</div>
      )}
    </div>
  );
}
