import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { play } from '../audio/audio.ts';
import { soundsIn } from '../lesson/content.ts';
import type { Exercise } from '../lesson/engine.ts';
import { Button, Listen, Stage, color } from '../ui.tsx';
import { shared, useExercise } from './shared.ts';
import type { ExerciseProps } from './shared.ts';

export function BuildWord({ exercise, onDone }: ExerciseProps<Extract<Exercise, { kind: 'build' }>>) {
  const letters = soundsIn(exercise.word);
  const word = { word: exercise.word };
  /** Tile positions used so far, in order. */
  const [placed, setPlaced] = useState<number[]>([]);
  const [missed, setMissed] = useState<number | null>(null);
  const slips = useRef(new Set<number>());
  const { celebrate } = useExercise([{ prompt: 'build' }, word], onDone);
  const solved = placed.length === letters.length;

  function choose(tile: number) {
    const slot = placed.length;
    const wanted = letters[slot];
    if (exercise.tiles[tile] !== wanted) {
      slips.current.add(slot);
      setMissed(tile);
      play({ sound: wanted });
      return;
    }
    setMissed(null);
    setPlaced([...placed, tile]);
    if (slot + 1 < letters.length) {
      play({ sound: wanted });
      return;
    }
    // Finish by blending: each sound, then the whole word.
    celebrate([...letters.map((sound) => ({ sound })), word], {
      sounds: letters.map((sound, i) => ({ sound, right: !slips.current.has(i) })),
    });
  }

  return (
    <Stage prompt="build">
      <Listen onPress={() => !solved && play(word)} />
      <View style={shared.row}>
        {letters.map((l, i) => (
          <View key={i} style={[styles.slot, i < placed.length && styles.filled]}>
            <Text style={shared.letter}>{i < placed.length ? l : ' '}</Text>
          </View>
        ))}
      </View>
      <View style={shared.row}>
        {exercise.tiles.map((l, i) => (
          <Button
            key={i}
            label={l}
            tone="card"
            disabled={solved || placed.includes(i)}
            onPress={() => choose(i)}
            style={[shared.tile, (placed.includes(i) || missed === i) && shared.tried]}
          >
            <Text style={shared.letter}>{l}</Text>
          </Button>
        ))}
      </View>
    </Stage>
  );
}

const styles = StyleSheet.create({
  slot: {
    width: 84, height: 100, borderRadius: 16, borderWidth: 3, borderStyle: 'dashed',
    borderColor: color.line, alignItems: 'center', justifyContent: 'center',
  },
  filled: { borderStyle: 'solid', borderColor: color.right, backgroundColor: color.rightSoft },
});
