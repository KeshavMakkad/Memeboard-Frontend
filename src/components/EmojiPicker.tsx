const EMOJIS = [
  '💀', '🗿', '😂', '😭', '💅', '🔥', '✨', '🚨',
  '📢', '🎺', '🥁', '🎷', '🔔', '🐸', '🦆', '🐔',
  '🤡', '👺', '👻', '👽', '🤖', '🤠', '😤', '😱',
  '🫡', '🫠', '😏', '🥶', '🤯', '💨', '💥', '👀',
  '🧠', '🍑', '⚡', '❗', '🏆', '📉', '📈', '🎪',
];

interface EmojiPickerProps {
  value: string | undefined;
  onChange: (emoji: string | undefined) => void;
}

/** Pick the pad face. Emoji are first-class UI here. */
export default function EmojiPicker({ value, onChange }: EmojiPickerProps) {
  return (
    <div className="mb-4">
      <p className="sticker mb-1.5 text-muted">
        pad emoji{' '}
        <span className="normal-case text-faint">
          {value ? '' : '(skip it and the server picks one)'}
        </span>
      </p>
      <div role="group" aria-label="Pad emoji" className="grid grid-cols-8 gap-1">
        {EMOJIS.map((e) => (
          <button
            key={e}
            type="button"
            aria-label={`Emoji ${e}`}
            aria-pressed={value === e}
            onClick={() => onChange(value === e ? undefined : e)}
            className={`flex h-9 items-center justify-center rounded-lg text-xl transition-colors ${
              value === e
                ? 'border-2 border-edge bg-volt shadow-hard-sm'
                : 'border-2 border-transparent hover:bg-overlay'
            }`}
          >
            {e}
          </button>
        ))}
      </div>
    </div>
  );
}
