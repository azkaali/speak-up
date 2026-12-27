import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { play, stopAudio } from '../audio/audio.ts';
import { BuildWord } from '../exercises/BuildWord.tsx';
import { Meet } from '../exercises/Meet.tsx';
import { ReadMatch } from '../exercises/ReadMatch.tsx';
import { SayIt } from '../exercises/SayIt.tsx';
import { TapSound } from '../exercises/TapSound.tsx';
import { SESSION_MS, addSession, applyResult, nextExercise } from '../lesson/engine.ts';
import type { Exercise, Progress, Result } from '../lesson/engine.ts';
import { Button, Prompt, color } from '../ui.tsx';

type Props = { progress: Progress; onChange: (p: Progress) => void; onExit: () => void };

export function Session({ progress, onChange, onExit }: Props) {
  const startedAt = useRef(Date.now());
  const [step, setStep] = useState(0);
  const [exercise, setExercise] = useState<Exercise>(() => nextExercise(progress, 0, null));
  const [finished, setFinished] = useState(false);
  const elapsed = Date.now() - startedAt.current;

  useEffect(() => stopAudio, []);

  function record(p: Progress, exercises: number) {
    const seconds = Math.round((Date.now() - startedAt.current) / 1000);
    onChange(addSession(p, { startedAt: startedAt.current, seconds, exercises }));
  }

  function done(result: Result) {
    const updated = applyResult(progress, exercise, result);
    const count = step + 1;
    setStep(count);
    if (Date.now() - startedAt.current >= SESSION_MS) {
      record(updated, count);
      setFinished(true);
      play({ prompt: 'done' });
      return;
    }
    onChange(updated);
    setExercise(nextExercise(updated, count, exercise));
  }

  if (finished) {
    return (
      <View style={styles.finished}>
        <Text style={styles.star}>🌟</Text>
        <Prompt id="done" />
        <Button label="Home" onPress={onExit}>
          <Text style={styles.icon}>🏠</Text>
        </Button>
      </View>
    );
  }

  return (
    <View style={styles.fill}>
      <View style={styles.top}>
        <Button
          label="Stop lesson"
          tone="card"
          style={styles.close}
          onPress={() => {
            record(progress, step);
            onExit();
          }}
        >
          <Text style={styles.closeText}>✕</Text>
        </Button>
        <View style={styles.track}>
          <View style={[styles.bar, { width: `${Math.min(100, (elapsed / SESSION_MS) * 100)}%` }]} />
        </View>
      </View>
      <CurrentExercise key={step} exercise={exercise} onDone={done} />
    </View>
  );
}

function CurrentExercise({ exercise, onDone }: { exercise: Exercise; onDone: (r: Result) => void }) {
  switch (exercise.kind) {
    case 'meet':
      return <Meet exercise={exercise} onDone={onDone} />;
    case 'tap':
      return <TapSound exercise={exercise} onDone={onDone} />;
    case 'build':
      return <BuildWord exercise={exercise} onDone={onDone} />;
    case 'read':
      return <ReadMatch exercise={exercise} onDone={onDone} />;
    case 'say':
      return <SayIt exercise={exercise} onDone={onDone} />;
  }
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  finished: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 28 },
  star: { fontSize: 110 },
  icon: { fontSize: 40 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  close: { paddingHorizontal: 0, width: 56 },
  closeText: { fontSize: 22, color: color.muted },
  track: { flex: 1, height: 14, borderRadius: 7, backgroundColor: color.line, overflow: 'hidden' },
  bar: { height: 14, borderRadius: 7, backgroundColor: color.right },
});
