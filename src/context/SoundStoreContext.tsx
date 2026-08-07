import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from 'react';
import type { Sound } from '../types';

/**
 * Cross-surface sound sync. Views own their lists (board page, shelves,
 * library, …) but a like/edit/delete must show up everywhere at once, so
 * every mutation is broadcast here and each list applies it locally.
 */

export type SoundEvent =
  | { type: 'patch'; id: number; patch: Partial<Sound> }
  | { type: 'remove'; id: number };

type Listener = (event: SoundEvent) => void;

interface SoundStoreValue {
  /** Broadcast updated fields of a sound to every mounted list. */
  patchSound: (id: number, patch: Partial<Sound>) => void;
  /** Broadcast that a sound no longer exists. */
  removeSound: (id: number) => void;
  subscribe: (fn: Listener) => () => void;
}

const SoundStoreContext = createContext<SoundStoreValue | undefined>(undefined);

export function SoundStoreProvider({ children }: { children: ReactNode }) {
  const listeners = useRef(new Set<Listener>());

  const value = useMemo<SoundStoreValue>(() => {
    const emit = (event: SoundEvent) => listeners.current.forEach((fn) => fn(event));
    return {
      patchSound: (id, patch) => emit({ type: 'patch', id, patch }),
      removeSound: (id) => emit({ type: 'remove', id }),
      subscribe: (fn) => {
        listeners.current.add(fn);
        return () => listeners.current.delete(fn);
      },
    };
  }, []);

  return <SoundStoreContext.Provider value={value}>{children}</SoundStoreContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSoundStore(): SoundStoreValue {
  const ctx = useContext(SoundStoreContext);
  if (!ctx) throw new Error('useSoundStore must be used within a SoundStoreProvider');
  return ctx;
}

/** Apply one store event to a list of sounds (helper for odd-shaped lists). */
// eslint-disable-next-line react-refresh/only-export-components
export function applySoundEvent(sounds: Sound[], event: SoundEvent): Sound[] {
  if (event.type === 'remove') return sounds.filter((s) => s.id !== event.id);
  return sounds.map((s) => (s.id === event.id ? { ...s, ...event.patch } : s));
}

/**
 * Keep a `Sound[]` state slice in sync with the store: edits merge in,
 * deletions drop out. Pass your `setState` once and forget about it.
 */
// eslint-disable-next-line react-refresh/only-export-components
export function useSoundListSync(setList: Dispatch<SetStateAction<Sound[]>>): void {
  const { subscribe } = useSoundStore();
  useEffect(
    () => subscribe((event) => setList((sounds) => applySoundEvent(sounds, event))),
    [subscribe, setList],
  );
}

/** Same, for a single nullable sound (e.g. the one loaded in the transport). */
// eslint-disable-next-line react-refresh/only-export-components
export function useSoundSync(setSound: Dispatch<SetStateAction<Sound | null>>): void {
  const { subscribe } = useSoundStore();
  useEffect(
    () =>
      subscribe((event) =>
        setSound((sound) => {
          if (!sound || sound.id !== event.id) return sound;
          return event.type === 'remove' ? null : { ...sound, ...event.patch };
        }),
      ),
    [subscribe, setSound],
  );
}

