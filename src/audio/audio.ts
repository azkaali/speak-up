import { createAudioPlayer } from 'expo-audio';
import type { AudioSource } from 'expo-audio';
import * as Speech from 'expo-speech';
import { PROMPTS, SOUNDS } from '../lesson/content.ts';
import type { PromptId, SoundId } from '../lesson/content.ts';
import { LINES } from '../story/script.ts';
import type { LineId } from '../story/script.ts';
import {
  englishRecordings, lineRecordings, promptRecordings, soundRecordings, wordRecordings,
} from './recordings.ts';

export type Clip =
  | { sound: SoundId }
  | { word: string }
  | { prompt: PromptId }
  | { line: LineId }
  | { english: string }
  | { uri: string; rate?: number };

/** Moves on if a device never reports that playback finished. */
const TIMEOUT_MS = 8000;

let current = 0;
let stopCurrent: (() => void) | null = null;
/** Languages this device can speak, as two-letter codes. */
let languages: string[] = [];

async function canSpeak(code: 'ur' | 'hi'): Promise<boolean> {
  // Some devices report no voices at first, so an empty answer is asked again.
  if (!languages.length) {
    const voices = await Speech.getAvailableVoicesAsync().catch(() => []);
    languages = voices.map((v) => v.language.slice(0, 2).toLowerCase());
  }
  return languages.includes(code);
}

function playFile(source: AudioSource, rate = 1): Promise<void> {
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
    if (rate !== 1) {
      player.shouldCorrectPitch = false;
      player.setPlaybackRate(rate);
    }
    player.play();
  });
}

function speak(text: string, language: string, pitch = 1, rate = 0.8): Promise<void> {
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
    Speech.speak(text, { language, pitch, rate, onDone: finish, onStopped: finish, onError: finish });
  });
}

async function playLine(id: LineId): Promise<void> {
  const file = lineRecordings[id];
  if (file) return playFile(file);
  const mine = current;
  const urdu = await canSpeak('ur');
  const hindi = !urdu && (await canSpeak('hi'));
  if (mine !== current) return;
  if (urdu) return speak(LINES[id].ur, 'ur-PK', 1.3, 0.95);
  if (hindi) return speak(LINES[id].hi, 'hi-IN', 1.3, 0.95);
  // No suitable voice: leave the words on screen long enough for a grown-up to read.
  await new Promise((r) => setTimeout(r, 2500));
}

async function playClip(clip: Clip): Promise<void> {
  if ('uri' in clip) return playFile({ uri: clip.uri }, clip.rate);
  if ('line' in clip) return playLine(clip.line);
  if ('english' in clip) {
    const file = englishRecordings[clip.english];
    return file ? playFile(file) : speak(clip.english, 'en-US', 1.3);
  }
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
  if (await canSpeak('ur')) return speak(PROMPTS[clip.prompt], 'ur-PK');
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
