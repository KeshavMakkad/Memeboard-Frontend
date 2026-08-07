/** Compact play/listener counts: 1200 -> "1.2K", 3_400_000 -> "3.4M". */
export function formatCount(n: number): string {
  if (n < 1000) return String(n);
  if (n < 1_000_000) return trim(n / 1000) + 'K';
  return trim(n / 1_000_000) + 'M';
}

/** Round to one decimal and drop a trailing ".0". */
function trim(value: number): string {
  return value.toFixed(1).replace(/\.0$/, '');
}

/** "1 play" / "2 plays" with a compact count. */
export function pluralPlays(n: number): string {
  return `${formatCount(n)} ${n === 1 ? 'play' : 'plays'}`;
}

/** Playback clock: 62.4 -> "1:02". */
export function formatTime(seconds: number): string {
  const total = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

/** "just now" / "5m ago" / "3h ago" / "2d ago" / "Jun 4". */
export function timeAgo(iso: string): string {
  const then = new Date(iso).getTime();
  if (!Number.isFinite(then)) return '';
  const mins = Math.floor((Date.now() - then) / 60_000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
