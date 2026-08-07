import { useEffect, useState, type FormEvent } from 'react';
import * as api from '../api';
import type { Sound } from '../types';
import EmojiPicker from './EmojiPicker';
import { parseTags } from '../utils/tags';
import TagsInput from './TagsInput';
import { Modal, Switch } from './ui';

/** Owner-only editor for a sound: rename, re-emoji, re-tag, flip visibility. */
export default function EditSoundModal({
  sound,
  onClose,
  onSaved,
  onError,
}: {
  sound: Sound | null;
  onClose: () => void;
  onSaved: (sound: Sound) => void;
  onError: (err: unknown) => void;
}) {
  const [title, setTitle] = useState('');
  const [emoji, setEmoji] = useState<string | null>(null);
  const [tagsRaw, setTagsRaw] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [busy, setBusy] = useState(false);

  // Re-seed the form each time a different sound is opened.
  useEffect(() => {
    if (sound) {
      setTitle(sound.name);
      setEmoji(sound.emoji);
      setTagsRaw(sound.tags.join(', '));
      setIsPublic(sound.isPublic);
    }
  }, [sound]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!sound || !title.trim() || busy) return;
    setBusy(true);
    try {
      const updated = await api.updateSound(sound.id, {
        title: title.trim(),
        emoji: emoji ?? undefined,
        isPublic,
        tags: parseTags(tagsRaw),
      });
      onSaved(updated);
      onClose();
    } catch (err) {
      onError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={sound !== null} onClose={busy ? () => {} : onClose} kicker="pad config" title="Edit sound">
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label htmlFor="edit-title" className="silkscreen text-faint block mb-1.5">
            title
          </label>
          <input
            id="edit-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={120}
            required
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
          <div className="silkscreen text-faint mb-1.5">pad emoji</div>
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
          disabled={!title.trim() || busy}
          className="w-full py-2.5 rounded-xl grad-accent font-bold text-sm
                     hover:brightness-110 active:scale-[0.99] transition disabled:opacity-50"
        >
          {busy ? 'saving…' : 'Save changes'}
        </button>
      </form>
    </Modal>
  );
}
