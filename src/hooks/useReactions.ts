import { useCallback } from 'react';
import * as api from '../api';
import { ApiError } from '../api';
import { useSoundStore } from '../context/SoundStoreContext';
import { useToast } from '../context/ToastContext';
import type { Sound } from '../types';

/**
 * Optimistic like/dislike toggles. Counts move instantly, the server's
 * answer reconciles afterwards, and a failure rolls the whole thing back.
 */
export function useReactions() {
  const { patchSound } = useSoundStore();
  const { toast } = useToast();

  const run = useCallback(
    async (
      sound: Sound,
      optimistic: Partial<Sound>,
      call: (id: number) => Promise<Sound>,
    ) => {
      const revert: Partial<Sound> = {
        likes: sound.likes,
        dislikes: sound.dislikes,
        userLiked: sound.userLiked,
        userDisliked: sound.userDisliked,
      };
      patchSound(sound.id, optimistic);
      try {
        const fresh = await call(sound.id);
        patchSound(sound.id, fresh);
      } catch (err) {
        patchSound(sound.id, revert);
        toast(err instanceof ApiError ? err.message : 'Reaction failed. Rude.', 'error');
      }
    },
    [patchSound, toast],
  );

  const toggleLike = useCallback(
    (sound: Sound) => {
      if (sound.userLiked) {
        return run(
          sound,
          { likes: sound.likes - 1, userLiked: false },
          api.clearReaction,
        );
      }
      return run(
        sound,
        {
          likes: sound.likes + 1,
          userLiked: true,
          dislikes: sound.userDisliked ? sound.dislikes - 1 : sound.dislikes,
          userDisliked: false,
        },
        api.likeSound,
      );
    },
    [run],
  );

  const toggleDislike = useCallback(
    (sound: Sound) => {
      if (sound.userDisliked) {
        return run(
          sound,
          { dislikes: sound.dislikes - 1, userDisliked: false },
          api.clearReaction,
        );
      }
      return run(
        sound,
        {
          dislikes: sound.dislikes + 1,
          userDisliked: true,
          likes: sound.userLiked ? sound.likes - 1 : sound.likes,
          userLiked: false,
        },
        api.dislikeSound,
      );
    },
    [run],
  );

  return { toggleLike, toggleDislike };
}
