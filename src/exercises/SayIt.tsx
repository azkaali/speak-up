import { RecordingPresets, setAudioModeAsync, useAudioRecorder } from 'expo-audio';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { play, stopAudio } from '../audio/audio.ts';
import { VOICE_FILE, deleteVoice } from '../audio/childVoice';
import type { Exercise } from '../lesson/engine.ts';
import { Button, Listen, Stage } from '../ui.tsx';
import { shared, useExercise } from './shared.ts';
import type { ExerciseProps } from './shared.ts';

const MAX_MS = 4000;

/** Hear it, say it, hear both. Nothing here scores the child. */
export function SayIt({ exercise, onDone }: ExerciseProps<Extract<Exercise, { kind: 'say' }>>) {
  const { target } = exercise;
  const [phase, setPhase] = useState<'ready' | 'recording' | 'playing' | 'broken'>('ready');
  const recorder = useAudioRecorder({ ...RecordingPresets.HIGH_QUALITY, fileName: VOICE_FILE });
  const { alive, celebrate } = useExercise([{ prompt: 'say' }, target], onDone);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const busy = useRef(false);

  useEffect(
    () => () => {
      clearTimeout(timer.current);
      setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(() => {});
    },
    [],
  );

  async function start() {
    if (busy.current) return;
    busy.current = true;
    stopAudio();
    try {
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      if (!alive.current) return;
      recorder.record();
      setPhase('recording');
      timer.current = setTimeout(finish, MAX_MS);
    } catch {
      if (alive.current) setPhase('broken');
    } finally {
      busy.current = false;
    }
  }

  async function finish() {
    if (busy.current) return;
    busy.current = true;
    clearTimeout(timer.current);
    setPhase('playing');
    let uri: string | null = null;
    try {
      await recorder.stop();
      uri = recorder.uri;
      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
      if (uri && alive.current) await play(target, { uri });
    } catch {
      uri = uri ?? null;
    } finally {
      if (uri) deleteVoice(uri);
    }
    if (!alive.current) return;
    if (uri) celebrate([], { spoken: true });
    else setPhase('broken');
  }

  const recording = phase === 'recording';
  return (
    <Stage prompt="say">
      <Text style={shared.giant}>{'sound' in target ? target.sound : target.word}</Text>
      <Listen onPress={() => phase === 'ready' && play(target)} />
      {phase === 'broken' ? (
        <Button label="Next" onPress={() => onDone({})}>
          <Text style={shared.picture}>➡️</Text>
        </Button>
      ) : (
        <Button
          label={recording ? 'Stop recording' : 'Record your voice'}
          tone={recording ? 'record' : 'card'}
          disabled={phase === 'playing'}
          onPress={recording ? finish : start}
          style={[styles.mic, phase === 'playing' && shared.tried]}
        >
          <Text style={styles.icon}>{recording ? '⏹️' : '🎤'}</Text>
        </Button>
      )}
    </Stage>
  );
}

const styles = StyleSheet.create({
  mic: { width: 132, height: 132, borderRadius: 66 },
  icon: { fontSize: 60 },
});
