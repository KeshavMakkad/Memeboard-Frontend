import { useRef, useState, type DragEvent, type FormEvent } from 'react';
import { FileAudio, UploadCloud } from 'lucide-react';
import * as api from '../../api';
import { ApiError } from '../../api';
import { useToast } from '../../context/ToastContext';
import type { Sound } from '../../types';
import { formatTime } from '../../utils/format';
import { parseTags } from '../../utils/tags';
import EmojiPicker from '../EmojiPicker';
import TagsInput from '../TagsInput';
import { Button, Field, Modal, inputClass } from '../ui';

const MAX_BYTES = 10 * 1024 * 1024;
const ACCEPT = '.mp3,.wav,.ogg,.m4a,audio/mpeg,audio/wav,audio/x-wav,audio/ogg,audio/mp4,audio/x-m4a';
const EXT_OK = /\.(mp3|wav|ogg|m4a)$/i;

/** Ask the browser how long the clip is; the server wants duration_ms. */
function probeDurationMs(file: File): Promise<number | undefined> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const el = new Audio();
    el.preload = 'metadata';
    const settle = (v: number | undefined) => {
      URL.revokeObjectURL(url);
      resolve(v);
    };
    el.onloadedmetadata = () =>
      settle(Number.isFinite(el.duration) ? el.duration * 1000 : undefined);
    el.onerror = () => settle(undefined);
    el.src = url;
  });
}

interface UploadModalProps {
  onClose: () => void;
  onUploaded: (sound: Sound) => void;
}

export default function UploadModal({ onClose, onUploaded }: UploadModalProps) {
  const { toast } = useToast();
  const fileInput = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [durationMs, setDurationMs] = useState<number | undefined>(undefined);
  const [title, setTitle] = useState('');
  const [tagsRaw, setTagsRaw] = useState('');
  const [emoji, setEmoji] = useState<string | undefined>(undefined);
  const [isPublic, setIsPublic] = useState(true);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const takeFile = async (f: File) => {
    setError(null);
    if (!EXT_OK.test(f.name)) {
      setError('That is not a sound. mp3, wav, ogg, or m4a only.');
      return;
    }
    if (f.size > MAX_BYTES) {
      setError("That's over 10 MB. Trim the meme.");
      return;
    }
    setFile(f);
    if (!title.trim()) setTitle(f.name.replace(/\.[^.]+$/, ''));
    setDurationMs(await probeDurationMs(f));
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files?.[0];
    if (f) void takeFile(f);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError('Pick a sound first.');
      return;
    }
    if (!title.trim()) {
      setError('It needs a name.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const sound = await api.uploadSound(
        title.trim(),
        file,
        isPublic,
        emoji,
        parseTags(tagsRaw),
        durationMs,
      );
      toast(`“${sound.name}” yeeted into the archive 🚀`);
      onUploaded(sound);
      onClose();
    } catch (err) {
      // 415 / 413 / 503 all come back with real messages — show them.
      setError(err instanceof ApiError ? err.message : 'Upload died on the way. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title="drop a sound" onClose={onClose}>
      <form onSubmit={submit} noValidate>
        {/* Dropzone */}
        <button
          type="button"
          aria-label={file ? `Change file (currently ${file.name})` : 'Choose an audio file'}
          onClick={() => fileInput.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={`mb-4 flex w-full flex-col items-center gap-2 rounded-[10px] border-2 border-dashed px-4 py-8 text-center transition-colors ${
            dragging
              ? 'border-volt bg-volt/10'
              : file
                ? 'border-edge bg-card'
                : 'border-line bg-card hover:border-edge'
          }`}
        >
          {file ? (
            <>
              <FileAudio aria-hidden className="text-volt" size={28} />
              <span className="break-all text-sm font-bold">{file.name}</span>
              <span className="sticker text-muted">
                {durationMs != null ? `${formatTime(durationMs / 1000)} · ` : ''}
                {(file.size / 1024).toFixed(0)} KB · click to swap
              </span>
            </>
          ) : (
            <>
              <UploadCloud aria-hidden className="text-muted" size={28} />
              <span className="text-sm font-bold">drag the noise here, or click to browse</span>
              <span className="sticker text-faint">mp3 · wav · ogg · m4a · 10 MB max</span>
            </>
          )}
        </button>
        <input
          ref={fileInput}
          type="file"
          accept={ACCEPT}
          className="sr-only"
          aria-hidden
          tabIndex={-1}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void takeFile(f);
            e.target.value = '';
          }}
        />

        <Field label="title" htmlFor="upload-title">
          <input
            id="upload-title"
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className={inputClass}
            placeholder="vine boom but louder"
          />
        </Field>

        <TagsInput id="upload-tags" value={tagsRaw} onChange={setTagsRaw} />
        <EmojiPicker value={emoji} onChange={setEmoji} />

        {/* Visibility */}
        <div className="mb-5">
          <p className="sticker mb-1.5 text-muted">who hears it</p>
          <div role="group" aria-label="Visibility" className="grid grid-cols-2 gap-2">
            <button
              type="button"
              aria-pressed={isPublic}
              onClick={() => setIsPublic(true)}
              className={`rounded-lg px-3 py-2 text-sm font-bold transition-colors ${
                isPublic
                  ? 'border-2 border-edge bg-cyan text-accent-ink shadow-hard-sm'
                  : 'border-2 border-line text-muted hover:text-ink'
              }`}
            >
              🌍 everyone
            </button>
            <button
              type="button"
              aria-pressed={!isPublic}
              onClick={() => setIsPublic(false)}
              className={`rounded-lg px-3 py-2 text-sm font-bold transition-colors ${
                !isPublic
                  ? 'border-2 border-edge bg-cyan text-accent-ink shadow-hard-sm'
                  : 'border-2 border-line text-muted hover:text-ink'
              }`}
            >
              🔒 just me
            </button>
          </div>
        </div>

        {error && (
          <p
            role="alert"
            className="mb-4 rounded-lg border-2 border-coral bg-coral/10 px-3 py-2 text-sm font-semibold text-coral"
          >
            {error}
          </p>
        )}

        <Button type="submit" variant="volt" disabled={busy} className="w-full">
          {busy ? 'uploading…' : 'send it 🚀'}
        </Button>
      </form>
    </Modal>
  );
}
