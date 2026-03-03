import { useState, type FormEvent } from 'react';
import { addSound } from '../services/mockBackend';
import type { Sound } from '../types';

interface UploadSoundProps {
  onUpload: (sound: Sound) => void;
}

const UploadSound = ({ onUpload }: UploadSoundProps) => {
  const [title, setTitle] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!title.trim()) {
      setError('Bruh... enter a sound title first 🤦');
      return;
    }
    if (!file) {
      setError('You forgot the file, fam 📂');
      return;
    }

    const newSound = addSound(title.trim(), file);
    setSuccess(`"${newSound.name}" uploaded! LFG 🚀`);
    setTitle('');
    setFile(null);

    const fileInput = document.getElementById('audio-file-input') as HTMLInputElement;
    if (fileInput) fileInput.value = '';

    onUpload(newSound);
  };

  return (
    <div className="max-w-lg mx-auto">
      <h2 className="text-2xl font-extrabold font-display text-white mb-6">⬆️ Upload a Sound</h2>

      <div className="rounded-2xl bg-gag-card border border-gag-border p-8">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Sound title */}
          <div>
            <label htmlFor="sound-title" className="block text-xs font-extrabold text-gag-muted mb-2 uppercase tracking-widest">
              Sound Title
            </label>
            <input
              id="sound-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Air Horn 📯"
              className="w-full px-4 py-3.5 rounded-xl bg-gag-bg border border-gag-border
                         text-white placeholder-gag-muted/40 font-bold
                         focus:outline-none focus:border-gag-accent focus:shadow-[0_0_12px_rgba(0,152,248,0.15)]
                         transition-all"
            />
          </div>

          {/* Audio file */}
          <div>
            <label htmlFor="audio-file-input" className="block text-xs font-extrabold text-gag-muted mb-2 uppercase tracking-widest">
              Audio File (MP3)
            </label>
            <input
              id="audio-file-input"
              type="file"
              accept=".mp3,audio/mpeg"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="w-full text-sm text-gag-muted font-semibold
                         file:mr-4 file:py-3 file:px-5
                         file:rounded-xl file:border file:border-gag-accent/40
                         file:text-sm file:font-bold
                         file:bg-gag-accent/10 file:text-gag-accent
                         hover:file:bg-gag-accent/20
                         file:cursor-pointer file:transition-all"
            />
          </div>

          {/* Messages */}
          {error && (
            <div className="bg-gag-red/10 border border-gag-red/30 rounded-xl px-4 py-3">
              <p className="text-gag-red text-sm font-bold">{error}</p>
            </div>
          )}
          {success && (
            <div className="bg-gag-green/10 border border-gag-green/30 rounded-xl px-4 py-3">
              <p className="text-gag-green text-sm font-bold">{success}</p>
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            className="w-full py-4 rounded-xl font-extrabold text-lg tracking-wide
                       bg-gag-accent text-white border-2 border-gag-accent
                       shadow-lg shadow-gag-accent/25
                       hover:bg-gag-accent/80 hover:shadow-xl hover:shadow-gag-accent/40
                       hover:scale-[1.02] active:scale-[0.97] transition-all
                       cursor-pointer"
          >
            🚀 Upload Sound
          </button>
        </form>
      </div>
    </div>
  );
};

export default UploadSound;
