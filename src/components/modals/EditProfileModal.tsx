import { useState, type FormEvent } from 'react';
import * as api from '../../api';
import { ApiError } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Button, Field, Modal, inputClass } from '../ui';

const BIO_MAX = 280;

interface EditProfileModalProps {
  onClose: () => void;
  /** Fired with the fresh user so the page can update its header too. */
  onSaved?: () => void;
}

export default function EditProfileModal({ onClose, onSaved }: EditProfileModalProps) {
  const { user, applyUser } = useAuth();
  const { toast } = useToast();

  const [name, setName] = useState(user?.displayName ?? '');
  const [bio, setBio] = useState(user?.bio ?? '');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('You need a name. Any name.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const fresh = await api.updateMe({ displayName: name.trim(), bio: bio.trim() });
      applyUser(fresh);
      toast('rebrand complete 💅');
      onSaved?.();
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Save failed.');
      setBusy(false);
    }
  };

  return (
    <Modal title="edit profile" onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <Field label="display name" htmlFor="profile-name">
          <input
            id="profile-name"
            type="text"
            required
            maxLength={80}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={inputClass}
          />
        </Field>
        <Field
          label="bio"
          htmlFor="profile-bio"
          hint={`${BIO_MAX - bio.length} characters of lore left`}
        >
          <textarea
            id="profile-bio"
            rows={3}
            maxLength={BIO_MAX}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className={`${inputClass} resize-none`}
            placeholder="tell the people who you are (loudly)"
          />
        </Field>
        {error && (
          <p role="alert" className="mb-4 text-sm font-semibold text-coral">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-3">
          <Button variant="card" onClick={onClose}>
            never mind
          </Button>
          <Button type="submit" variant="volt" disabled={busy}>
            {busy ? 'saving…' : 'save'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
