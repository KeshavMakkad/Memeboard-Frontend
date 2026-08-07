import { useState, type FormEvent } from 'react';
import * as api from '../../api';
import { ApiError } from '../../api';
import { useSoundStore } from '../../context/SoundStoreContext';
import { useToast } from '../../context/ToastContext';
import type { Sound } from '../../types';
import { parseTags } from '../../utils/tags';
import EmojiPicker from '../EmojiPicker';
import TagsInput from '../TagsInput';
import { Button, Field, Modal, inputClass } from '../ui';

interface EditSoundModalProps {
  sound: Sound;
  onClose: () => void;
}

/** Rename, re-emoji, re-tag, or flip visibility on one of your sounds. */
export default function EditSoundModal({ sound, onClose }: EditSoundModalProps) {
  const { patchSound } = useSoundStore();
  const { toast } = useToast();

  const [title, setTitle] = useState(sound.name);
  const [tagsRaw, setTagsRaw] = useState(sound.tags.join(', '));
  const [emoji, setEmoji] = useState<string | undefined>(sound.emoji || undefined);
  const [isPublic, setIsPublic] = useState(sound.isPublic);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('It needs a name.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const fresh = await api.updateSound(sound.id, {
        title: title.trim(),
        emoji,
        isPublic,
        tags: parseTags(tagsRaw),
      });
      patchSound(sound.id, fresh);
      toast('glow-up complete ✨');
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Save failed. The audacity.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={`edit “${sound.name}”`} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <Field label="title" htmlFor="edit-title">
          <input
            id="edit-title"
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className={inputClass}
          />
        </Field>

        <TagsInput id="edit-tags" value={tagsRaw} onChange={setTagsRaw} />
        <EmojiPicker value={emoji} onChange={setEmoji} />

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

        <div className="flex justify-end gap-3">
          <Button variant="card" onClick={onClose}>
            never mind
          </Button>
          <Button type="submit" variant="volt" disabled={busy}>
            {busy ? 'saving…' : 'save changes'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
