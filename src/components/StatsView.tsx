import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import * as api from '../api';
import { ApiError } from '../api';
import type { Sound, UserStats } from '../types';
import { formatCount, pluralPlays } from '../utils/format';
import { EmptyState, LedDot } from './ui';

function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-panel border border-line rounded-2xl p-4">
      <div className="silkscreen text-faint">{label}</div>
      <div className="mt-2 text-3xl font-mono font-bold tnum text-ink leading-none">{value}</div>
    </div>
  );
}

/** Last-30-days activity: one thin bar per day, single hue, direct labels. */
function ActivityChart({ data }: { data: { day: string; plays: number }[] }) {
  // Fill the full 30-day window so quiet days still show as gaps.
  const byDay = new Map(data.map((d) => [d.day, d.plays]));
  const days: { day: string; plays: number }[] = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    days.push({ day: key, plays: byDay.get(key) ?? 0 });
  }
  const max = Math.max(1, ...days.map((d) => d.plays));
  const fmt = (iso: string) =>
    new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

  return (
    <div className="bg-panel border border-line rounded-2xl p-4">
      <div className="flex items-end gap-[3px] h-24" role="img" aria-label="Plays per day, last 30 days">
        {days.map((d) => (
          <div
            key={d.day}
            title={`${fmt(d.day)}: ${pluralPlays(d.plays)}`}
            className="flex-1 flex items-end h-full"
          >
            <motion.div
              initial={{ height: 0 }}
              animate={{ height: `${(d.plays / max) * 100}%` }}
              transition={{ type: 'spring', duration: 0.6, bounce: 0 }}
              className={`w-full rounded-t-[2px] ${d.plays > 0 ? 'bg-led' : 'bg-fill2'}`}
              style={d.plays === 0 ? { height: 2 } : undefined}
            />
          </div>
        ))}
      </div>
      <div className="flex justify-between mt-2 silkscreen text-faint tnum">
        <span>{fmt(days[0].day)}</span>
        <span>peak {max}</span>
        <span>{fmt(days[days.length - 1].day)}</span>
      </div>
    </div>
  );
}

/** The signed-in user's listening activity. */
export default function StatsView({ onPlay }: { onPlay: (sound: Sound) => void }) {
  const [stats, setStats] = useState<UserStats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    api
      .fetchStats()
      .then((s) => active && setStats(s))
      .catch((err) => {
        if (active) setError(err instanceof ApiError ? err.message : 'Could not load stats.');
      });
    return () => {
      active = false;
    };
  }, []);

  if (error) {
    return <EmptyState emoji="📉" title="Stats unavailable" hint={error} />;
  }
  if (!stats) {
    return (
      <div className="flex justify-center py-32">
        <div className="w-8 h-8 border-2 border-line border-t-led rounded-full animate-spin" />
      </div>
    );
  }
  if (stats.totalPlays === 0 && stats.soundsUploaded === 0) {
    return (
      <EmptyState
        emoji="🦗"
        title="nothing on the meters yet"
        hint="go smash some pads — every play ends up here as evidence."
      />
    );
  }

  const maxSoundPlays = Math.max(1, ...stats.topSounds.map((t) => t.plays));
  const maxTagPlays = Math.max(1, ...stats.topTags.map((t) => t.plays));
  const minutes =
    stats.minutesListened < 10 ? stats.minutesListened.toFixed(1) : formatCount(Math.round(stats.minutesListened));

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 space-y-8">
      <section aria-label="Totals">
        <div className="flex items-center gap-2 mb-3">
          <LedDot />
          <h2 className="silkscreen text-muted">the receipts</h2>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <StatTile label="total plays" value={formatCount(stats.totalPlays)} />
          <StatTile label="minutes listened" value={minutes} />
          <StatTile label="likes given" value={formatCount(stats.likesGiven)} />
          <StatTile label="likes received" value={formatCount(stats.likesReceived)} />
          <StatTile label="unique sounds" value={formatCount(stats.uniqueSounds)} />
          <StatTile label="uploaded" value={formatCount(stats.soundsUploaded)} />
          <StatTile label="followers" value={formatCount(stats.followerCount)} />
          <StatTile label="following" value={formatCount(stats.followingCount)} />
        </div>
      </section>

      <section aria-label="Plays per day">
        <div className="flex items-center gap-2 mb-3">
          <LedDot tone="go" />
          <h2 className="silkscreen text-muted">last 30 days</h2>
        </div>
        <ActivityChart data={stats.playsByDay} />
      </section>

      {stats.topSounds.length > 0 && (
        <section aria-label="Your most played sounds">
          <div className="flex items-center gap-2 mb-3">
            <LedDot tone="go" />
            <h2 className="silkscreen text-muted">heavy rotation</h2>
            <span className="text-[11px] text-faint">your most-played pads</span>
          </div>

          <div className="bg-panel border border-line rounded-2xl p-2">
            {stats.topSounds.map((t, i) => (
              <button
                key={t.sound.id}
                onClick={() => onPlay(t.sound)}
                aria-label={`Play ${t.sound.name}`}
                className="w-full flex items-center gap-3 px-2.5 py-2.5 rounded-xl text-left hover:bg-fill transition"
              >
                <span className="font-mono text-xs text-faint tnum w-5 shrink-0">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span
                  className="w-9 h-9 rounded-lg pad-surface border border-line flex items-center
                             justify-center text-base shrink-0"
                  aria-hidden
                >
                  {t.sound.emoji}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2 min-w-0">
                    <span className="text-sm font-semibold text-ink truncate">{t.sound.name}</span>
                    {i === 0 && (
                      <span className="silkscreen grad-accent rounded px-1.5 py-0.5 shrink-0">
                        certified banger
                      </span>
                    )}
                  </span>
                  <span className="mt-1.5 flex items-center gap-2.5">
                    <span className="flex-1 h-1.5 rounded-full bg-fill overflow-hidden">
                      <motion.span
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.max(4, (t.plays / maxSoundPlays) * 100)}%` }}
                        transition={{ type: 'spring', duration: 0.7, bounce: 0 }}
                        className="block h-full rounded-full bg-led"
                      />
                    </span>
                    <span className="silkscreen text-muted tnum shrink-0">
                      {pluralPlays(t.plays)}
                    </span>
                  </span>
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {stats.topTags.length > 0 && (
        <section aria-label="Your top tags">
          <div className="flex items-center gap-2 mb-3">
            <LedDot />
            <h2 className="silkscreen text-muted">your whole personality</h2>
            <span className="text-[11px] text-faint">what you actually listen to</span>
          </div>
          <div className="bg-panel border border-line rounded-2xl p-4 space-y-2.5">
            {stats.topTags.map((t) => (
              <div key={t.tag} className="flex items-center gap-3">
                <span className="silkscreen text-led w-24 truncate shrink-0">#{t.tag}</span>
                <span className="flex-1 h-1.5 rounded-full bg-fill overflow-hidden">
                  <motion.span
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.max(3, (t.plays / maxTagPlays) * 100)}%` }}
                    transition={{ type: 'spring', duration: 0.7, bounce: 0 }}
                    className="block h-full rounded-full bg-led"
                  />
                </span>
                <span className="silkscreen text-muted tnum shrink-0">{pluralPlays(t.plays)}</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
