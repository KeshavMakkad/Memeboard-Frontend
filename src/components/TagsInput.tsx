import { parseTags } from '../utils/tags';

/** Comma-separated tag entry with live chip preview (max 5, lowercased). */
export default function TagsInput({
  value,
  onChange,
}: {
  value: string;
  onChange: (raw: string) => void;
}) {
  const tags = parseTags(value);
  return (
    <div>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="dank, animals, brainrot"
        aria-label="Tags, comma separated, max 5"
        className="w-full px-3.5 py-2.5 rounded-xl bg-fill border border-line text-sm text-ink
                   focus:outline-none focus:border-led transition"
      />
      {tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-2">
          {tags.map((t) => (
            <span key={t} className="silkscreen px-2 py-1 rounded-lg bg-led/15 text-led">
              #{t}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
