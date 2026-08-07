import { useRef, useState, type DragEvent, type FormEvent } from 'react';
import { FileAudio, UploadCloud, X } from 'lucide-react';
import * as api from '../api';
import type { Sound } from '../types';
import EmojiPicker from './EmojiPicker';
import { parseTags } from '../utils/tags';
import TagsInput from './TagsInput';
import { Modal, Switch } from './ui';

const ACCEPT = 'audio/*,.mp3,.wav,.ogg,.m4a,.webm';

function prettySize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Decode the file's real duration client-side; the backend wants it
 *  (feeds the recommendations UI + minutes-listened stats). */
function probeDurationMs(file: File): Promise<number | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const el = new Audio();
    el.preload = 'metadata';
    el.onloadedmetadata = () => {
      URL.revokeObjectURL(url);
      resolve(Number.isFinite(el.duration) ? Math.round(el.duration * 1000) : null);
    };
    el.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    el.src = url;
  });
}

export default function UploadModal({
  open,
  onClose,
  onUploaded,
  onError,
}: {
  open: boolean;
  onClose: () => void;
  onUploaded: (sound: Sound) => void;
  onError: (err: unknown) => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [durationMs, setDurationMs] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [emoji, setEmoji] = useState<string | null>(null);
  const [tagsRaw, setTagsRaw] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [busy, setBusy] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const reset = () => {
    setFile(null);
    setDurationMs(null);
    setTitle('');
    setEmoji(null);
    setTagsRaw('');
    setIsPublic(true);
    setDragOver(false);
  };

  const close = () => {
    if (busy) return;
    reset();
    onClose();
  };

  const pick = (f: File | undefined | null) => {
    if (!f) return;
    setFile(f);
    probeDurationMs(f).then(setDurationMs);
    // Prefill the title from the filename: "air-horn_v2.mp3" -> "air horn v2".
    if (!title.trim()) {
      setTitle(
        f.name
          .replace(/\.[^.]+$/, '')
          .replace(/[-_]+/g, ' ')
          .trim()
          .slice(0, 120),
      );
    }
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    pick(e.dataTransfer.files?.[0]);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!file || !title.trim() || busy) return;
    setBusy(true);
    try {
      const sound = await api.uploadSound(
        title.trim(),
        file,
        isPublic,
        emoji ?? undefined,
        parseTags(tagsRaw),
        durationMs ?? undefined,
      );
      reset();
      onUploaded(sound);
    } catch (err) {
      onError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={close} kicker="new drop" title="Drop a sound">
      <form onSubmit={submit} className="space-y-4">
        {/* Dropzone */}
        {file ? (
          <div className="flex items-center gap-3 px-3.5 py-3 rounded-xl bg-fill border border-line">
            <FileAudio size={18} className="text-led shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-ink truncate">{file.name}</div>
              <div className="silkscreen text-faint mt-0.5">
                {prettySize(file.size)}
                {durationMs != null && ` · ${(durationMs / 1000).toFixed(1)}s of noise`}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setFile(null);
                setDurationMs(null);
              }}
              aria-label="Remove file"
              className="w-7 h-7 rounded-lg flex items-center justify-center text-muted
                         hover:text-ink hover:bg-fill2 transition shrink-0"
            >
              <X size={14} />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={onDrop}
            className={`w-full flex flex-col items-center gap-2 px-4 py-8 rounded-xl border-2 border-dashed transition
              ${dragOver
                ? 'border-led bg-led/10'
                : 'border-line bg-fill hover:border-faint hover:bg-fill2'}`}
          >
            <UploadCloud size={22} className={dragOver ? 'text-led' : 'text-muted'} />
            <span className="text-sm font-semibold text-ink">
              drag your noise here <span aria-hidden>🎺</span>
            </span>
            <span className="text-xs text-faint">mp3, wav, ogg, m4a · or click. we don't judge.</span>
          </button>
        )}
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT}
          className="hidden"
          onChange={(e) => {
            pick(e.target.files?.[0]);
            e.target.value = '';
          }}
        />

        <div>
          <label htmlFor="upload-title" className="silkscreen text-faint block mb-1.5">
            title
          </label>
          <input
            id="upload-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={120}
            required
            placeholder="Bruh (Extended Mix)"
            className="w-full px-3.5 py-2.5 rounded-xl bg-fill border border-line text-sm text-ink
                       focus:outline-none focus:border-led transition"
          />
        </div>

        <div>
          <div className="silkscreen text-faint mb-1.5">
            tags <span className="normal-case tracking-normal">· comma separated, max 5</span>
          </div>
          <TagsInput value={tagsRaw} onChange={setTagsRaw} />
        </div>

        <div>
          <div className="silkscreen text-faint mb-1.5">
            pad emoji <span className="normal-case tracking-normal">· optional, we'll pick one</span>
          </div>
          <EmojiPicker value={emoji} onChange={setEmoji} />
        </div>

        <Switch
          checked={isPublic}
          onChange={setIsPublic}
          label="Public"
          hint={isPublic ? 'Everyone can play and like it' : 'Only you will ever hear this'}
        />

        <button
          type="submit"
          disabled={!file || !title.trim() || busy}
          className="w-full py-2.5 rounded-xl grad-accent font-bold text-sm
                     hover:brightness-110 active:scale-[0.99] transition disabled:opacity-50"
        >
          {busy ? 'sending…' : 'Send it 🚀'}
        </button>
      </form>
    </Modal>
  );
}
