import { useState, type FormEvent } from 'react';
import * as api from '../api';
import type { Sound } from '../types';
import { GlobeIcon, LockIcon, UploadIcon } from './icons';

interface UploadSoundProps {
  onUpload: (sound: Sound) => void;
  onError: (err: unknown) => void;
}

const UploadSound = ({ onUpload, onError }: UploadSoundProps) => {
  const [title, setTitle] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [isPublic, setIsPublic] = useState(true);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!title.trim()) return setError('Please enter a title for your sound.');
    if (!file) return setError('Please choose an audio file.');

    setBusy(true);
    try {
      const sound = await api.uploadSound(title.trim(), file, isPublic);
      setTitle('');
      setFile(null);
      onUpload(sound);
    } catch (err) {
      onError(err);
    } finally {
      setBusy(false);
    }
  };

  const visOption = (active: boolean) =>
    `flex items-start gap-3 px-3.5 py-3 rounded-xl border text-left transition ${
      active ? 'border-gag-accent/70 bg-gag-accent/10' : 'border-white/[0.08] hover:border-white/[0.16] bg-white/[0.02]'
    }`;

  return (
    <div className="max-w-xl mx-auto">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-white tracking-tight">Upload a sound</h1>
        <p className="text-gag-muted text-sm mt-1.5">
          Drop an audio clip into your library. MP3, WAV, OGG or M4A, up to 10&nbsp;MB.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="rounded-2xl bg-gag-card backdrop-blur-xl border border-gag-border p-6 shadow-pop space-y-5">
        <div>
          <label htmlFor="sound-title" className="block text-xs font-medium text-gag-muted mb-1.5">Title</label>
          <input
            id="sound-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Air horn"
            className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.03] border border-white/[0.08] text-white text-sm
                       placeholder-gag-subtle focus:outline-none focus:border-gag-accent/70 focus:ring-2 focus:ring-gag-accent/20 transition"
          />
        </div>

        <div>
          <label htmlFor="audio-file-input" className="block text-xs font-medium text-gag-muted mb-1.5">Audio file</label>
          <label
            htmlFor="audio-file-input"
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              const f = e.dataTransfer.files?.[0];
              if (f) setFile(f);
            }}
            className={`flex flex-col items-center justify-center gap-2 px-4 py-8 rounded-xl border border-dashed cursor-pointer transition
              ${dragOver ? 'border-gag-accent bg-gag-accent/10' : 'border-white/[0.12] hover:border-gag-accent/50 bg-white/[0.02]'}`}
          >
            <span className={`w-10 h-10 rounded-full flex items-center justify-center ${file ? 'bg-gag-accent/15 text-gag-accent' : 'bg-white/[0.05] text-gag-muted'}`}>
              <UploadIcon size={18} />
            </span>
            {file ? (
              <span className="text-sm text-white font-medium">{file.name}</span>
            ) : (
              <span className="text-sm text-gag-muted">
                <span className="text-white font-medium">Click to upload</span> or drag & drop
              </span>
            )}
          </label>
          <input
            id="audio-file-input"
            type="file"
            accept="audio/*,.mp3,.wav,.ogg,.m4a"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="hidden"
          />
        </div>

        <div>
          <span className="block text-xs font-medium text-gag-muted mb-2">Visibility</span>
          <div className="grid grid-cols-2 gap-2.5">
            <button type="button" onClick={() => setIsPublic(true)} className={visOption(isPublic)}>
              <GlobeIcon size={18} className={`mt-0.5 ${isPublic ? 'text-gag-accent' : 'text-gag-muted'}`} />
              <span>
                <span className={`block text-sm font-semibold ${isPublic ? 'text-white' : 'text-gag-muted'}`}>Public</span>
                <span className="block text-[11px] text-gag-subtle mt-0.5">Anyone can play it</span>
              </span>
            </button>
            <button type="button" onClick={() => setIsPublic(false)} className={visOption(!isPublic)}>
              <LockIcon size={18} className={`mt-0.5 ${!isPublic ? 'text-gag-accent' : 'text-gag-muted'}`} />
              <span>
                <span className={`block text-sm font-semibold ${!isPublic ? 'text-white' : 'text-gag-muted'}`}>Private</span>
                <span className="block text-[11px] text-gag-subtle mt-0.5">Only you can see it</span>
              </span>
            </button>
          </div>
        </div>

        {error && (
          <div className="bg-gag-red/10 border border-gag-red/25 rounded-xl px-3.5 py-2.5">
            <p className="text-gag-red text-[13px] font-medium">{error}</p>
          </div>
        )}

        <button
          type="submit"
          disabled={busy}
          className="w-full py-2.5 rounded-xl font-semibold text-sm text-white bg-gag-accent shadow-glow
                     hover:bg-gag-accentHover transition disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {busy ? 'Uploading…' : 'Upload sound'}
        </button>
      </form>
    </div>
  );
};

export default UploadSound;
