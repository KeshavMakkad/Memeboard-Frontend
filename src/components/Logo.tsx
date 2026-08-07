export default function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex select-none items-center gap-2.5">
      <span
        aria-hidden
        className="chunk flex h-9 w-9 items-center justify-center rounded-lg bg-volt text-lg shadow-hard-sm"
      >
        🔊
      </span>
      {!compact && (
        <span className="font-display text-xl font-extrabold tracking-tight">
          Meme<span className="text-coral">Board</span>
        </span>
      )}
    </span>
  );
}
