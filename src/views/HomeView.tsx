import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import * as api from '../api';
import { ApiError } from '../api';
import ShelfCard from '../components/sound/ShelfCard';
import { Button, EmptyState, Skeleton } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { usePlayer } from '../context/PlayerContext';
import { useSoundStore, applySoundEvent } from '../context/SoundStoreContext';
import type { HomeSection, Sound } from '../types';

/** Server-composed shelves + the recommender's reasons stitched on top. */
export default function HomeView() {
  const { user } = useAuth();
  const player = usePlayer();
  const { subscribe } = useSoundStore();

  const [sections, setSections] = useState<HomeSection[] | null>(null);
  const [reasons, setReasons] = useState<Map<number, string>>(new Map());
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    Promise.all([
      api.fetchHome(),
      // Reasons ride along from the recommender; home itself doesn't carry them.
      api.listRecommendations(24).catch(() => []),
    ])
      .then(([home, recs]) => {
        if (!live) return;
        setSections(home);
        setReasons(new Map(recs.map((r) => [r.sound.id, r.reason])));
      })
      .catch((err) => {
        if (live) setError(err instanceof ApiError ? err.message : 'Home fell over.');
      });
    return () => {
      live = false;
    };
  }, []);

  // Keep shelf sounds in sync with likes/edits/deletes made elsewhere.
  useEffect(
    () =>
      subscribe((event) => {
        setSections(
          (secs) =>
            secs &&
            secs.map((sec) => ({ ...sec, sounds: applySoundEvent(sec.sounds, event) })),
        );
      }),
    [subscribe],
  );

  const firstName = useMemo(
    () => (user?.displayName ?? 'you').trim().split(/\s+/)[0],
    [user],
  );

  const fireFrom = (section: HomeSection, sound: Sound) => {
    void player.fire(sound, {
      context: reasons.has(sound.id) ? 'recommendation' : 'home',
      queue: section.sounds,
    });
  };

  if (error) {
    return (
      <EmptyState
        emoji="🛠️"
        title="home fell over"
        action={
          <Button variant="volt" onClick={() => window.location.reload()}>
            try again
          </Button>
        }
      >
        {error}
      </EmptyState>
    );
  }

  return (
    <section aria-label="Home" data-testid="home">
      <header className="mb-6">
        <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
          yo, {firstName} <span aria-hidden>👋</span>
        </h1>
        <p className="sticker mt-1 text-faint">what are we blasting today?</p>
      </header>

      {sections === null ? (
        <div className="space-y-8">
          {[0, 1, 2].map((row) => (
            <div key={row}>
              <Skeleton className="mb-3 h-6 w-44" />
              <div className="flex gap-4 overflow-hidden">
                {Array.from({ length: 6 }).map((_, i) => (
                  <Skeleton key={i} className="aspect-square w-36 shrink-0" />
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : sections.length === 0 ? (
        <EmptyState
          emoji="🌱"
          title="it's quiet in here"
          action={
            <Link
              to="/board"
              className="chunk chunk-press inline-flex items-center bg-volt px-4 py-2 text-sm font-bold text-accent-ink"
            >
              hit the board
            </Link>
          }
        >
          play literally anything and the shelves will start growing around you.
        </EmptyState>
      ) : (
        <div className="space-y-8">
          {sections.map((section) => (
            <div key={section.key} data-testid={`shelf-${section.key}`}>
              <h2 className="mb-3 font-display text-lg font-bold">{section.title}</h2>
              <div className="scrollbar-none -mx-3 flex snap-x gap-3 overflow-x-auto px-3 pb-1 sm:-mx-4 sm:gap-4 sm:px-4">
                {section.sounds.map((sound) => (
                  <ShelfCard
                    key={`${section.key}-${sound.id}`}
                    sound={sound}
                    reason={reasons.get(sound.id)}
                    playing={player.current?.id === sound.id && player.isPlaying}
                    onFire={() => fireFrom(section, sound)}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
