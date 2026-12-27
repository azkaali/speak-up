import { useState } from 'react';
import { Text, View } from 'react-native';
import { play } from '../audio/audio.ts';
import { soundsIn } from '../lesson/content.ts';
import type { Exercise } from '../lesson/engine.ts';
import { Button, Stage } from '../ui.tsx';
import { shared, useExercise } from './shared.ts';
import type { ExerciseProps } from './shared.ts';

export function ReadMatch({ exercise, onDone }: ExerciseProps<Extract<Exercise, { kind: 'read' }>>) {
  const [wrong, setWrong] = useState<string[]>([]);
  const [solved, setSolved] = useState(false);
  // The word itself is not spoken up front: that would give the answer away.
  const { celebrate } = useExercise([{ prompt: 'read' }], onDone);

  function choose(text: string) {
    if (text !== exercise.word) {
      setWrong([...wrong, text]);
      play(...soundsIn(exercise.word).map((sound) => ({ sound })));
      return;
    }
    setSolved(true);
    celebrate([{ word: exercise.word }], { read: wrong.length === 0 });
  }

  return (
    <Stage prompt="read">
      <Text style={shared.giant}>{exercise.word}</Text>
      <View style={shared.row}>
        {exercise.choices.map((c, i) => (
          <Button
            key={c.text}
            // Numbered, so a screen reader doesn't read out the answer.
            label={`Picture ${i + 1}`}
            tone={solved && c.text === exercise.word ? 'right' : 'card'}
            disabled={solved || wrong.includes(c.text)}
            onPress={() => choose(c.text)}
            style={[shared.tile, wrong.includes(c.text) && shared.tried]}
          >
            <Text style={shared.picture}>{c.picture}</Text>
          </Button>
        ))}
      </View>
    </Stage>
  );
}
