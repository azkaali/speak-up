import { useState } from 'react';
import { Text } from 'react-native';
import { play } from '../audio/audio.ts';
import type { Exercise } from '../lesson/engine.ts';
import { Button, Listen, Stage } from '../ui.tsx';
import { shared, useExercise } from './shared.ts';
import type { ExerciseProps } from './shared.ts';

export function Meet({ exercise, onDone }: ExerciseProps<Extract<Exercise, { kind: 'meet' }>>) {
  const sound = { sound: exercise.sound };
  const [heard, setHeard] = useState(false);
  useExercise([{ prompt: 'meet' }, sound], onDone);

  return (
    <Stage prompt="meet">
      <Text style={shared.giant}>{exercise.sound}</Text>
      <Listen
        onPress={() => {
          setHeard(true);
          play(sound);
        }}
      />
      {/* The child taps to hear the sound at least once before moving on. */}
      <Button label="Next" disabled={!heard} onPress={() => onDone({})} style={!heard && shared.tried}>
        <Text style={shared.picture}>➡️</Text>
      </Button>
    </Stage>
  );
}
