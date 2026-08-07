import { useEffect, useState } from 'react';
import * as api from '../api';
import type { Sound } from '../types';

const PAGE = 100;
const MAX_PAGES = 10;

/**
 * Playlists only carry sound ids; there is no bulk-fetch endpoint. Resolve
 * them by walking the catalogue (which includes the caller's private
 * sounds) until every id is found or we run out of pages. Ids that never
 * resolve are deleted or someone else's private sounds — callers should
 * show them as ghosts rather than pretend they don't exist.
 */
export async function resolveSounds(ids: number[]): Promise<Map<number, Sound>> {
  const wanted = new Set(ids);
  const found = new Map<number, Sound>();
  for (let page = 0; page < MAX_PAGES && wanted.size > 0; page++) {
    const { items, total } = await api.listSounds({
      sort: 'new',
      limit: PAGE,
      offset: page * PAGE,
    });
    for (const sound of items) {
      if (wanted.delete(sound.id)) found.set(sound.id, sound);
    }
    if ((page + 1) * PAGE >= total) break;
  }
  return found;
}

interface Resolved {
  sounds: Map<number, Sound> | null; // null = loading
  error: string | null;
}

export function useResolveSounds(ids: number[]): Resolved {
  // Results are tagged with the id-set they answer; a stale tag = loading.
  const [state, setState] = useState<Resolved & { key: string }>({
    key: '',
    sounds: null,
    error: null,
  });
  const key = ids.join(',');

  useEffect(() => {
    let live = true;
    const wanted = key ? key.split(',').map(Number) : [];
    resolveSounds(wanted)
      .then((sounds) => {
        if (live) setState({ key, sounds, error: null });
      })
      .catch((err) => {
        if (live)
          setState({
            key,
            sounds: null,
            error: err instanceof api.ApiError ? err.message : 'Could not load sounds.',
          });
      });
    return () => {
      live = false;
    };
  }, [key]);

  // Stale-while-revalidate: keep showing the last answer during a re-resolve
  // (e.g. a row was just removed) instead of flashing skeletons.
  if (state.key !== key) return { sounds: state.sounds, error: null };
  return { sounds: state.sounds, error: state.error };
}
