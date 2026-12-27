import { createAudioPlayer } from 'expo-audio';
import type { AudioSource } from 'expo-audio';
import * as Speech from 'expo-speech';
import { PROMPTS, SOUNDS } from '../lesson/content.ts';
import type { PromptId, SoundId } from '../lesson/content.ts';
import { promptRecordings, soundRecordings, wordRecordings } from './recordings.ts';

export type Clip = { sound: SoundId } | { word: string } | { prompt: PromptId } | { uri: string };

/** Moves on if a device never reports that playback finished. */
const TIMEOUT_MS = 8000;

let current = 0;
let stopCurrent: (() => void) | null = null;
let urduVoice: Promise<boolean> | null = null;

function hasUrduVoice(): Promise<boolean> {
  urduVoice ??= Speech.getAvailableVoicesAsync()
    .then((voices) => voices.some((v) => v.language.toLowerCase().startsWith('ur')))
    .catch(() => false);
  return urduVoice;
}

function playFile(source: AudioSource): Promise<void> {
  return new Promise((resolve) => {
    const player = createAudioPlayer(source);
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      subscription.remove();
      player.pause();
      player.remove();
      resolve();
    };
    const timer = setTimeout(finish, TIMEOUT_MS);
    const subscription = player.addListener('playbackStatusUpdate', (s) => {
      if (s.didJustFinish) finish();
    });
    stopCurrent = finish;
    player.play();
  });
}

function speak(text: string, language: string): Promise<void> {
  return new Promise((resolve) => {
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      resolve();
    };
    const timer = setTimeout(finish, TIMEOUT_MS);
    stopCurrent = () => {
      finish();
      Speech.stop();
    };
    Speech.speak(text, { language, rate: 0.8, onDone: finish, onStopped: finish, onError: finish });
  });
}

async function playClip(clip: Clip): Promise<void> {
  if ('uri' in clip) return playFile({ uri: clip.uri });
  if ('sound' in clip) {
    const file = soundRecordings[clip.sound];
    return file
      ? playFile(file)
      : speak(SOUNDS.find((s) => s.id === clip.sound)!.placeholder, 'en-US');
  }
  if ('word' in clip) {
    const file = wordRecordings[clip.word];
    return file ? playFile(file) : speak(clip.word, 'en-US');
  }
  const file = promptRecordings[clip.prompt];
  if (file) return playFile(file);
  // Without an Urdu voice, stay silent: the prompt is still shown on screen.
  if (await hasUrduVoice()) return speak(PROMPTS[clip.prompt], 'ur-PK');
}

export function stopAudio() {
  current++;
  stopCurrent?.();
  stopCurrent = null;
}

/** Plays clips in order, replacing whatever was playing. Resolves false if interrupted. */
export async function play(...clips: Clip[]): Promise<boolean> {
  stopAudio();
  const mine = current;
  for (const clip of clips) {
    if (mine !== current) return false;
    try {
      await playClip(clip);
    } catch {
      // A failed clip must not strand the child mid-lesson.
    }
  }
  return mine === current;
}
