import { parseTags } from '../utils/tags';
import { Field, inputClass } from './ui';

interface TagsInputProps {
  id: string;
  value: string;
  onChange: (raw: string) => void;
}

/** Comma-separated tags with a live preview of what will actually be sent
 *  (lowercased, deduped, max 5 — the server is picky and case-sensitive). */
export default function TagsInput({ id, value, onChange }: TagsInputProps) {
  const tags = parseTags(value);
  return (
    <Field label="tags" htmlFor={id} hint="up to 5, comma-separated. lowercase — the archive is case-sensitive.">
      <input
        id={id}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={inputClass}
        placeholder="brainrot, sfx, vine"
      />
      {tags.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1" aria-label="Tags to be saved">
          {tags.map((t) => (
            <span key={t} className="sticker rounded-full border border-line px-2 py-0.5 text-muted">
              #{t}
            </span>
          ))}
        </div>
      )}
    </Field>
  );
}
