import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import * as api from '../api';
import { ApiError } from '../api';
import SoundMenu from '../components/sound/SoundMenu';
import SoundRow from '../components/sound/SoundRow';
import { EmptyState, Skeleton } from '../components/ui';
import { usePlayer } from '../context/PlayerContext';
import type { UserStats } from '../types';
import { formatCount } from '../utils/format';

const DAYS = 30;

function Tile({ label, value, testId }: { label: string; value: number; testId: string }) {
  return (
    <div className="chunk bg-card p-3 sm:p-4">
      <p className="tnum font-display text-xl font-extrabold sm:text-2xl" data-testid={testId}>
        {formatCount(value)}
      </p>
      <p className="sticker mt-1 text-muted">{label}</p>
    </div>
  );
}

/** 30 days of plays as a blocky bar strip. Single series — the title names it. */
function ActivityChart({ byDay }: { byDay: { day: string; plays: number }[] }) {
  const series = useMemo(() => {
    const map = new Map(byDay.map((d) => [d.day.slice(0, 10), d.plays]));
    const out: { day: string; label: string; plays: number }[] = [];
    for (let i = DAYS - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      out.push({
        day: iso,
        label: d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        plays: map.get(iso) ?? 0,
      });
    }
    return out;
  }, [byDay]);

  const max = Math.max(1, ...series.map((s) => s.plays));

  return (
    <div className="chunk bg-card p-4">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="font-display text-lg font-bold">last 30 days of damage</h2>
        <span className="sticker tnum text-faint">peak {max}</span>
      </div>
      <div className="flex h-28 items-end gap-[2px]" role="img" aria-label="Plays per day, last 30 days">
        {series.map((s) => (
          <div key={s.day} className="group relative flex h-full flex-1 items-end">
            <div
              aria-label={`${s.label}: ${s.plays} plays`}
              role="img"
              className="w-full rounded-t-[3px] bg-chart transition-opacity group-hover:opacity-80"
              style={{ height: s.plays > 0 ? `${Math.max(6, (s.plays / max) * 100)}%` : '2px' }}
            />
            <span className="sticker pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded-md border-2 border-edge bg-surface px-2 py-1 text-ink group-hover:block">
              {s.label} · {s.plays}
            </span>
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between border-t border-line pt-1.5">
        <span className="sticker text-faint">{series[0].label}</span>
        <span className="sticker text-faint">today</span>
      </div>
    </div>
  );
}

/** The receipts: your listening, itemized. */
export default function StatsView() {
  const player = usePlayer();
  const [stats, setStats] = useState<UserStats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    api
      .fetchStats()
      .then((s) => {
        if (live) setStats(s);
      })
      .catch((err) => {
        if (live) setError(err instanceof ApiError ? err.message : 'The receipts got lost.');
      });
    return () => {
      live = false;
    };
  }, []);

  if (error) {
    return (
      <EmptyState emoji="🧾" title="the receipts got lost">
        {error}
      </EmptyState>
    );
  }

  return (
    <section aria-label="Stats" data-testid="stats">
      <div className="mb-5">
        <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">receipts</h1>
        <p className="sticker mt-1 text-faint">your listening, itemized</p>
      </div>

      {stats === null ? (
        <>
          <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-24" />
            ))}
          </div>
          <Skeleton className="mb-6 h-48" />
          <Skeleton className="h-40" />
        </>
      ) : (
        <>
          <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Tile label="plays fired" value={stats.totalPlays} testId="stat-total-plays" />
            <Tile label="distinct sounds" value={stats.uniqueSounds} testId="stat-unique" />
            <Tile label="uploads" value={stats.soundsUploaded} testId="stat-uploads" />
            <Tile label="minutes of noise" value={stats.minutesListened} testId="stat-minutes" />
            <Tile label="Ws given" value={stats.likesGiven} testId="stat-likes-given" />
            <Tile label="Ws received" value={stats.likesReceived} testId="stat-likes-received" />
            <Tile label="followers" value={stats.followerCount} testId="stat-followers" />
            <Tile label="following" value={stats.followingCount} testId="stat-following" />
          </div>

          <div className="mb-6">
            <ActivityChart byDay={stats.playsByDay} />
          </div>

          <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
            <div>
              <h2 className="mb-3 font-display text-lg font-bold">heavy rotation</h2>
              {stats.topSounds.length === 0 ? (
                <p className="text-sm text-muted">
                  nothing on repeat yet. your future obsession is out there.
                </p>
              ) : (
                <div className="space-y-1">
                  {stats.topSounds.map(({ sound, plays }) => (
                    <SoundRow
                      key={sound.id}
                      sound={sound}
                      playing={player.current?.id === sound.id && player.isPlaying}
                      onFire={() =>
                        void player.fire(sound, {
                          context: 'stats',
                          queue: stats.topSounds.map((t) => t.sound),
                        })
                      }
                      subtitle={`${plays} plays by you`}
                      menu={<SoundMenu sound={sound} />}
                    />
                  ))}
                </div>
              )}
            </div>
            <div>
              <h2 className="mb-3 font-display text-lg font-bold">your whole personality</h2>
              {stats.topTags.length === 0 ? (
                <p className="text-sm text-muted">no tag data yet. play tagged sounds.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {stats.topTags.map((t) => (
                    <Link
                      key={t.tag}
                      to={`/board?tag=${encodeURIComponent(t.tag)}`}
                      className="inline-flex items-center gap-1 rounded-full border-2 border-line bg-card px-3 py-1 text-xs font-bold text-muted transition-colors hover:border-edge hover:text-ink"
                    >
                      #{t.tag}
                      <span className="tnum opacity-60">{t.plays}</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </section>
  );
}
