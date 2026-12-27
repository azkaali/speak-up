import { useEffect, useRef } from 'react';
import { StyleSheet } from 'react-native';
import { play } from '../audio/audio.ts';
import type { Clip } from '../audio/audio.ts';
import type { Result } from '../lesson/engine.ts';
import { color, font } from '../ui.tsx';

export type ExerciseProps<E> = { exercise: E; onDone: (result: Result) => void };

/** Plays the opening clips once, and gives a `celebrate` that praises and then moves on. */
export function useExercise(opening: Clip[], onDone: (result: Result) => void) {
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    play(...opening);
    return () => {
      alive.current = false;
    };
    // Exercises are remounted for each question, so the opening never changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function celebrate(clips: Clip[], result: Result) {
    await Promise.all([
      play(...clips, { prompt: 'praise' }),
      new Promise((r) => setTimeout(r, 1000)),
    ]);
    if (alive.current) onDone(result);
  }
  return { alive, celebrate };
}

export const shared = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'center', gap: 14, flexWrap: 'wrap' },
  tile: { width: 96, height: 112, paddingHorizontal: 0 },
  letter: { fontFamily: font.bold, fontSize: 56, lineHeight: 84, color: color.ink },
  giant: { fontFamily: font.bold, fontSize: 120, lineHeight: 180, color: color.ink },
  picture: { fontSize: 52, lineHeight: 68 },
  tried: { opacity: 0.3 },
});
