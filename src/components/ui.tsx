import { useEffect, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';

/** Animated VU-meter bars — the "this pad is live" indicator. */
export function VuBars({ className = '' }: { className?: string }) {
  return (
    <span className={`flex items-end gap-[2px] h-3 ${className}`} aria-hidden>
      {[0, 0.18, 0.36].map((d) => (
        <span
          key={d}
          className="w-[3px] rounded-full bg-go animate-vu"
          style={{ animationDelay: `${d}s` }}
        />
      ))}
    </span>
  );
}

/** A tiny status LED, like the ones silkscreened next to hardware labels. */
export function LedDot({
  tone = 'led',
  blink = false,
  className = '',
}: {
  tone?: 'led' | 'go' | 'stop';
  blink?: boolean;
  className?: string;
}) {
  const bg = tone === 'go' ? 'bg-go' : tone === 'stop' ? 'bg-stop' : 'bg-led';
  return (
    <span
      className={`inline-block w-1.5 h-1.5 rounded-full shrink-0 ${bg} ${blink ? 'animate-blink' : ''} ${className}`}
      aria-hidden
    />
  );
}

/** Labeled toggle switch (public/private and friends). */
export function Switch({
  checked,
  onChange,
  label,
  hint,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  hint?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex items-center gap-3 text-left group"
    >
      <span
        className={`relative w-9 h-5 rounded-full transition-colors shrink-0
          ${checked ? 'bg-led' : 'bg-fill2'}`}
      >
        <span
          className={`absolute top-0.5 w-4 h-4 rounded-full bg-panel shadow-card transition-transform
            ${checked ? 'translate-x-[18px]' : 'translate-x-0.5'}`}
        />
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-ink">{label}</span>
        {hint && <span className="block text-xs text-muted mt-0.5">{hint}</span>}
      </span>
    </button>
  );
}

/** Empty screens keep the meme energy. */
export function EmptyState({
  emoji,
  title,
  hint,
  action,
}: {
  emoji: string;
  title: string;
  hint?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-24 px-6">
      <div className="w-16 h-16 rounded-2xl pad-surface border border-line flex items-center justify-center text-3xl shadow-card">
        {emoji}
      </div>
      <h2 className="mt-4 text-base font-bold text-ink">{title}</h2>
      {hint && <p className="mt-1.5 text-sm text-muted max-w-xs">{hint}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/** Spring modal; slides up as a sheet on mobile, centers on desktop. */
export function Modal({
  open,
  onClose,
  kicker,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  kicker?: string;
  title: string;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, y: 28, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 28, scale: 0.98 }}
            transition={{ type: 'spring', duration: 0.38, bounce: 0.18 }}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className="relative w-full sm:max-w-md max-h-[90vh] overflow-y-auto bg-panel border border-line
                       rounded-t-2xl sm:rounded-2xl shadow-pop"
          >
            <div className="flex items-start justify-between gap-4 px-5 pt-5">
              <div className="min-w-0">
                {kicker && <div className="silkscreen text-faint mb-1.5">{kicker}</div>}
                <h2 className="text-base font-bold">{title}</h2>
              </div>
              <button
                onClick={onClose}
                aria-label="Close"
                className="w-8 h-8 -mr-1.5 -mt-1 rounded-lg flex items-center justify-center text-muted
                           hover:text-ink hover:bg-fill transition shrink-0"
              >
                <X size={16} />
              </button>
            </div>
            <div className="px-5 pb-5 pt-4">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
