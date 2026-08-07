const MEME_EMOJIS = [
  '😂', '💀', '🔥', '🗿', '😎', '🤡', '👽', '🐸',
  '🦆', '🐐', '💅', '🚨', '📢', '💣', '🎺', '🥁',
  '🎸', '🎤', '🔊', '🤯', '😱', '🥶', '👀', '✨',
];

/** Curated meme-emoji grid; null = "surprise me" (server picks one). */
export default function EmojiPicker({
  value,
  onChange,
}: {
  value: string | null;
  onChange: (emoji: string | null) => void;
}) {
  return (
    <div className="grid grid-cols-8 gap-1.5">
      {MEME_EMOJIS.map((e) => {
        const selected = value === e;
        return (
          <button
            type="button"
            key={e}
            onClick={() => onChange(selected ? null : e)}
            aria-pressed={selected}
            className={`h-9 rounded-lg text-lg flex items-center justify-center border transition
              ${selected
                ? 'border-led bg-led/15'
                : 'border-transparent bg-fill hover:bg-fill2'}`}
          >
            {e}
          </button>
        );
      })}
    </div>
  );
}
