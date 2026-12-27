import { useState } from 'react';
import { Text, View } from 'react-native';
import { play } from '../audio/audio.ts';
import type { SoundId } from '../lesson/content.ts';
import type { Exercise } from '../lesson/engine.ts';
import { Button, Listen, Stage } from '../ui.tsx';
import { shared, useExercise } from './shared.ts';
import type { ExerciseProps } from './shared.ts';

export function TapSound({ exercise, onDone }: ExerciseProps<Extract<Exercise, { kind: 'tap' }>>) {
  const sound = { sound: exercise.sound };
  const [wrong, setWrong] = useState<SoundId[]>([]);
  const [solved, setSolved] = useState(false);
  const { celebrate } = useExercise([{ prompt: 'tap' }, sound], onDone);

  function choose(choice: SoundId) {
    if (choice !== exercise.sound) {
      setWrong([...wrong, choice]);
      play(sound);
      return;
    }
    setSolved(true);
    celebrate([sound], { sounds: [{ sound: exercise.sound, right: wrong.length === 0 }] });
  }

  return (
    <Stage prompt="tap">
      <Listen onPress={() => !solved && play(sound)} />
      <View style={shared.row}>
        {exercise.choices.map((c) => (
          <Button
            key={c}
            label={c}
            tone={solved && c === exercise.sound ? 'right' : 'card'}
            disabled={solved || wrong.includes(c)}
            onPress={() => choose(c)}
            style={[shared.tile, wrong.includes(c) && shared.tried]}
          >
            <Text style={shared.letter}>{c}</Text>
          </Button>
        ))}
      </View>
    </Stage>
  );
}
