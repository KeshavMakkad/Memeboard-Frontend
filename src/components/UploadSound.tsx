import { useState, type FormEvent } from 'react';
import * as api from '../api';
import type { Sound } from '../types';

interface UploadSoundProps {
  onUpload: (sound: Sound) => void;
  onError: (err: unknown) => void;
}

const UploadSound = ({ onUpload, onError }: UploadSoundProps) => {
  const [title, setTitle] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [isPublic, setIsPublic] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!title.trim()) {
      setError('Bruh... enter a sound title first 🤦');
      return;
    }
    if (!file) {
      setError('You forgot the file, fam 📂');
      return;
    }

    setBusy(true);
    try {
      const sound = await api.uploadSound(title.trim(), file, isPublic);
      setTitle('');
      setFile(null);
      const fileInput = document.getElementById('audio-file-input') as HTMLInputElement | null;
      if (fileInput) fileInput.value = '';
      onUpload(sound);
    } catch (err) {
      onError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto">
      <h2 className="text-2xl font-extrabold font-display text-white mb-6">⬆️ Upload a Sound</h2>

      <div className="rounded-2xl bg-gag-card border border-gag-border p-8">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Sound title */}
          <div>
            <label
              htmlFor="sound-title"
              className="block text-xs font-extrabold text-gag-muted mb-2 uppercase tracking-widest"
            >
              Sound Title
            </label>
            <input
              id="sound-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Air Horn 📯"
              className="w-full px-4 py-3.5 rounded-xl bg-gag-bg border border-gag-border text-white
                         placeholder-gag-muted/40 font-bold focus:outline-none focus:border-gag-accent transition-all"
            />
          </div>

          {/* Audio file */}
          <div>
            <label
              htmlFor="audio-file-input"
              className="block text-xs font-extrabold text-gag-muted mb-2 uppercase tracking-widest"
            >
              Audio File
            </label>
            <input
              id="audio-file-input"
              type="file"
              accept="audio/*,.mp3,.wav,.ogg,.m4a"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="w-full text-sm text-gag-muted font-semibold
                         file:mr-4 file:py-3 file:px-5 file:rounded-xl file:border file:border-gag-accent/40
                         file:text-sm file:font-bold file:bg-gag-accent/10 file:text-gag-accent
                         hover:file:bg-gag-accent/20 file:cursor-pointer file:transition-all"
            />
          </div>

          {/* Visibility toggle */}
          <div>
            <span className="block text-xs font-extrabold text-gag-muted mb-2 uppercase tracking-widest">
              Visibility
            </span>
            <div className="flex bg-gag-bg rounded-xl p-1 border border-gag-border">
              <button
                type="button"
                onClick={() => setIsPublic(true)}
                className={`flex-1 py-2.5 rounded-lg text-sm font-extrabold transition-all
                  ${isPublic ? 'bg-gag-accent text-white shadow-lg shadow-gag-accent/25' : 'text-gag-muted hover:text-white'}`}
              >
                🌍 Public
              </button>
              <button
                type="button"
                onClick={() => setIsPublic(false)}
                className={`flex-1 py-2.5 rounded-lg text-sm font-extrabold transition-all
                  ${!isPublic ? 'bg-gag-orange text-white shadow-lg shadow-gag-orange/25' : 'text-gag-muted hover:text-white'}`}
              >
                🔒 Private
              </button>
            </div>
            <p className="text-[11px] text-gag-muted/70 font-semibold mt-2">
              {isPublic ? 'Everyone can see and play this sound.' : 'Only you can see this sound.'}
            </p>
          </div>

          {error && (
            <div className="bg-gag-red/10 border border-gag-red/30 rounded-xl px-4 py-3">
              <p className="text-gag-red text-sm font-bold">{error}</p>
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full py-4 rounded-xl font-extrabold text-lg tracking-wide bg-gag-accent text-white
                       border-2 border-gag-accent shadow-lg shadow-gag-accent/25 hover:bg-gag-accent/80
                       hover:scale-[1.02] active:scale-[0.97] transition-all cursor-pointer
                       disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
          >
            {busy ? '⏳ Uploading...' : '🚀 Upload Sound'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default UploadSound;
