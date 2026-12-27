import { SOUNDS, WORDS, soundsIn } from './content.ts';
import type { SoundId, Word } from './content.ts';

const RECENT = 6;
const MIN_ATTEMPTS = 4;
const SOLID = 0.75;
const CHOICES = 3;
export const SESSION_MS = 10 * 60 * 1000;

export type SessionRecord = { startedAt: number; seconds: number; exercises: number };

export type Progress = {
  version: 1;
  /** Sounds the child has been introduced to, in teaching order. */
  met: SoundId[];
  /** Most recent first-try results per sound, oldest first. */
  recent: Partial<Record<SoundId, boolean[]>>;
  /** First-try results for reading a word and finding its picture. */
  reading: { right: number; total: number };
  timesSpoken: number;
  sessions: SessionRecord[];
  /** How many times each English phrase was spoken in a story. */
  phrases: Record<string, number>;
  /** Off until a parent turns it on. */
  micEnabled: boolean;
  /** A parent has already chosen whether to allow the microphone. */
  micAsked: boolean;
};

export type Exercise =
  | { kind: 'meet'; sound: SoundId }
  | { kind: 'tap'; sound: SoundId; choices: SoundId[] }
  | { kind: 'build'; word: string; tiles: SoundId[] }
  | { kind: 'read'; word: string; choices: Word[] }
  | { kind: 'say'; target: { sound: SoundId } | { word: string } };

export type Rng = () => number;

export function newProgress(): Progress {
  return {
    version: 1,
    met: [],
    recent: {},
    reading: { right: 0, total: 0 },
    timesSpoken: 0,
    sessions: [],
    phrases: {},
    micEnabled: false,
    micAsked: false,
  };
}

export function accuracy(p: Progress, sound: SoundId): number | null {
  const results = p.recent[sound] ?? [];
  return results.length ? results.filter(Boolean).length / results.length : null;
}

export type Status = 'not-started' | 'learning' | 'solid';

export function status(p: Progress, sound: SoundId): Status {
  if (!p.met.includes(sound)) return 'not-started';
  const enough = (p.recent[sound]?.length ?? 0) >= MIN_ATTEMPTS;
  return enough && accuracy(p, sound)! >= SOLID ? 'solid' : 'learning';
}

/** The sound to introduce now, or null if the child isn't ready for a new one. */
export function soundToMeet(p: Progress): SoundId | null {
  const next = SOUNDS.find((s) => !p.met.includes(s.id));
  if (!next) return null;
  const ready = p.met.length < CHOICES || p.met.every((s) => status(p, s) === 'solid');
  return ready ? next.id : null;
}

export function availableWords(p: Progress): Word[] {
  return WORDS.filter((w) => soundsIn(w.text).every((s) => p.met.includes(s)));
}

/** Weak sounds weigh most; solid ones keep a small weight so they come back for review. */
export function weight(p: Progress, sound: SoundId): number {
  if (status(p, sound) === 'solid') return 1;
  return 2 + 4 * (1 - (accuracy(p, sound) ?? 0));
}

function pickWeighted<T>(items: readonly T[], weightOf: (item: T) => number, rng: Rng): T {
  let r = rng() * items.reduce((sum, item) => sum + weightOf(item), 0);
  for (const item of items) {
    r -= weightOf(item);
    if (r < 0) return item;
  }
  return items[items.length - 1];
}

function shuffle<T>(items: readonly T[], rng: Rng): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** What the exercise is about, used to avoid asking the same thing twice running. */
export function subject(e: Exercise): string {
  switch (e.kind) {
    case 'meet':
    case 'tap':
      return e.sound;
    case 'build':
    case 'read':
      return e.word;
    case 'say':
      return 'sound' in e.target ? e.target.sound : e.target.word;
  }
}

const PATTERN = ['tap', 'tap', 'say', 'build', 'tap', 'read', 'build', 'say'] as const;

export function nextExercise(
  p: Progress,
  step: number,
  previous: Exercise | null,
  rng: Rng = Math.random,
): Exercise {
  const toMeet = soundToMeet(p);
  if (toMeet) return { kind: 'meet', sound: toMeet };

  const last = previous ? subject(previous) : null;
  const pickSound = () =>
    pickWeighted(p.met.filter((s) => s !== last), (s) => weight(p, s), rng);
  const pickWord = (words: Word[]) => {
    const fresh = words.filter((w) => w.text !== last);
    return pickWeighted(
      fresh.length ? fresh : words,
      (w) => Math.max(...soundsIn(w.text).map((s) => weight(p, s))),
      rng,
    );
  };

  const words = availableWords(p);
  const pictured = words.filter((w) => w.picture);
  let kind: 'tap' | 'say' | 'build' | 'read' = PATTERN[step % PATTERN.length];
  if (kind === 'say' && !p.micEnabled) kind = 'tap';
  if (kind === 'read' && pictured.length < CHOICES) kind = 'build';

  if (kind === 'tap') {
    const sound = pickSound();
    const others = shuffle(p.met.filter((s) => s !== sound), rng).slice(0, CHOICES - 1);
    return { kind, sound, choices: shuffle([sound, ...others], rng) };
  }
  if (kind === 'build') {
    const word = pickWord(words).text;
    const letters = soundsIn(word);
    let tiles = shuffle(letters, rng);
    // Never lay the answer out ready-made.
    if (tiles.join('') === word) tiles = [...letters.slice(1), letters[0]];
    return { kind, word, tiles };
  }
  if (kind === 'read') {
    const word = pickWord(pictured);
    const others = shuffle(pictured.filter((w) => w !== word), rng).slice(0, CHOICES - 1);
    return { kind, word: word.text, choices: shuffle([word, ...others], rng) };
  }
  return rng() < 0.5
    ? { kind: 'say', target: { sound: pickSound() } }
    : { kind: 'say', target: { word: pickWord(words).text } };
}

export type Result = {
  /** First-try result for each sound the exercise tested. */
  sounds?: { sound: SoundId; right: boolean }[];
  read?: boolean;
  /** The child recorded themselves. Practice only: it is counted, never judged. */
  spoken?: boolean;
};

export function applyResult(p: Progress, exercise: Exercise, result: Result): Progress {
  const next: Progress = { ...p, recent: { ...p.recent } };
  if (exercise.kind === 'meet' && !p.met.includes(exercise.sound)) {
    next.met = [...p.met, exercise.sound];
  }
  if (result.spoken) next.timesSpoken = p.timesSpoken + 1;
  for (const { sound, right } of result.sounds ?? []) {
    next.recent[sound] = [...(next.recent[sound] ?? []), right].slice(-RECENT);
  }
  if (result.read !== undefined) {
    next.reading = {
      right: p.reading.right + (result.read ? 1 : 0),
      total: p.reading.total + 1,
    };
  }
  return next;
}

export function addSession(p: Progress, session: SessionRecord): Progress {
  return session.exercises ? { ...p, sessions: [...p.sessions, session].slice(-60) } : p;
}
