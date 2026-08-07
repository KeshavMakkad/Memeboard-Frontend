/** Wordmark: gradient pad-grid tile + name + mono subtitle. */
export default function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="w-8 h-8 rounded-lg grad-accent flex items-center justify-center shrink-0 shadow-led">
        <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden>
          <rect x="0" y="0" width="6" height="6" rx="1.5" />
          <rect x="8" y="0" width="6" height="6" rx="1.5" opacity="0.5" />
          <rect x="0" y="8" width="6" height="6" rx="1.5" opacity="0.5" />
          <rect x="8" y="8" width="6" height="6" rx="1.5" />
        </svg>
      </div>
      {!compact && (
        <div className="leading-none">
          <div className="text-[15px] font-extrabold tracking-tight text-ink">MemeBoard</div>
          <div className="silkscreen text-faint mt-1">certified bangers</div>
        </div>
      )}
    </div>
  );
}
