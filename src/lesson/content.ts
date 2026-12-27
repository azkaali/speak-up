export type SoundId = 's' | 'a' | 't' | 'p' | 'i' | 'n' | 'm' | 'c';

/**
 * In teaching order. `placeholder` is what text-to-speech is asked to say until
 * a real recording exists (see src/audio/recordings.ts). It is only approximate.
 */
export const SOUNDS: readonly { id: SoundId; placeholder: string }[] = [
  { id: 's', placeholder: 'sss' },
  { id: 'a', placeholder: 'aah' },
  { id: 't', placeholder: 'tuh' },
  { id: 'p', placeholder: 'puh' },
  { id: 'i', placeholder: 'ih' },
  { id: 'n', placeholder: 'nnn' },
  { id: 'm', placeholder: 'mmm' },
  { id: 'c', placeholder: 'kuh' },
];

export type Word = { text: string; picture?: string };

/** Only words with an unambiguous picture have one; the rest are for building and saying. */
export const WORDS: readonly Word[] = [
  { text: 'at' },
  { text: 'sat' },
  { text: 'tap', picture: '🚰' },
  { text: 'pat' },
  { text: 'it' },
  { text: 'sit' },
  { text: 'sip', picture: '🥤' },
  { text: 'tip' },
  { text: 'pit' },
  { text: 'pin', picture: '📌' },
  { text: 'nap', picture: '😴' },
  { text: 'pan', picture: '🍳' },
  { text: 'tin' },
  { text: 'ant', picture: '🐜' },
  { text: 'map', picture: '🗺️' },
  { text: 'man', picture: '👨' },
  { text: 'mat' },
  { text: 'cat', picture: '🐱' },
  { text: 'can', picture: '🥫' },
  { text: 'cap', picture: '🧢' },
];

export function soundsIn(word: string): SoundId[] {
  return word.split('') as SoundId[];
}

/** Draft Urdu. Needs checking and recording by a fluent speaker before children use it. */
export const PROMPTS = {
  meet: 'یہ آواز سنو',
  tap: 'آواز سنو اور صحیح حرف دباؤ',
  build: 'لفظ سنو اور حروف جوڑو',
  read: 'لفظ پڑھو اور صحیح تصویر دباؤ',
  say: 'سنو، پھر مائیک دبا کر بولو',
  praise: 'شاباش!',
  done: 'شاباش! آج کا سبق مکمل ہو گیا',
} as const;

export type PromptId = keyof typeof PROMPTS;
