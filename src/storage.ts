import AsyncStorage from '@react-native-async-storage/async-storage';
import { newProgress } from './lesson/engine.ts';
import type { Progress } from './lesson/engine.ts';

const KEY = 'speak-up/progress';

export async function loadProgress(): Promise<Progress> {
  try {
    const saved = await AsyncStorage.getItem(KEY);
    if (saved) return { ...newProgress(), ...JSON.parse(saved) };
  } catch (e) {
    console.warn('Could not read saved progress', e);
  }
  return newProgress();
}

export async function saveProgress(p: Progress): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(p));
  } catch (e) {
    console.warn('Could not save progress', e);
  }
}
