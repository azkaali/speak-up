import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SOUNDS, WORDS, soundsIn } from './content.ts';
import type { SoundId } from './content.ts';
import {
  addSession, applyResult, newProgress, nextExercise, soundToMeet, status, subject, weight,
} from './engine.ts';
import type { Exercise, Progress, Result, Rng } from './engine.ts';

function seeded(seed: number): Rng {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

function answer(e: Exercise, right: (s: SoundId) => boolean): Result {
  if (e.kind === 'tap') return { sounds: [{ sound: e.sound, right: right(e.sound) }] };
  if (e.kind === 'build') return { sounds: soundsIn(e.word).map((sound) => ({ sound, right: right(sound) })) };
  if (e.kind === 'read') return { read: true };
  return {};
}

function play(steps: number, right: (s: SoundId, rng: Rng) => boolean, start: Progress, seed = 1) {
  const rng = seeded(seed);
  let p = start;
  let prev: Exercise | null = null;
  const log: { e: Exercise; before: Progress }[] = [];
  for (let i = 0; i < steps; i++) {
    const e: Exercise = nextExercise(p, i, prev, rng);
    log.push({ e, before: p });
    p = applyResult(p, e, answer(e, (s) => right(s, rng)));
    prev = e;
  }
  return { p, log };
}

const withResults = (met: SoundId[], recent: Progress['recent']): Progress =>
  ({ ...newProgress(), met, recent });
const good = [true, true, true, true];

test('20 distinct words, all made from the 8 taught sounds', () => {
  assert.equal(new Set(WORDS.map((w) => w.text)).size, 20);
  const ids = SOUNDS.map((s) => s.id);
  for (const w of WORDS) for (const s of soundsIn(w.text)) assert.ok(ids.includes(s), w.text);
});

test('a new child meets the first three sounds, then practises', () => {
  const { log } = play(4, () => true, newProgress());
  assert.deepEqual(log.slice(0, 3).map((l) => l.e), [
    { kind: 'meet', sound: 's' }, { kind: 'meet', sound: 'a' }, { kind: 'meet', sound: 't' },
  ]);
  assert.notEqual(log[3].e.kind, 'meet');
});

test('a new sound waits until every current sound is solid', () => {
  assert.equal(soundToMeet(withResults(['s', 'a', 't'], { s: good, a: good, t: [true, true, true] })), null);
  assert.equal(soundToMeet(withResults(['s', 'a', 't'], { s: good, a: good, t: [true, false, false, true] })), null);
  assert.equal(soundToMeet(withResults(['s', 'a', 't'], { s: good, a: good, t: good })), 'p');
});

test('old mistakes are forgotten once recent answers are right', () => {
  let p = withResults(['s', 'a', 't'], { s: [false, false, false, false] });
  const e: Exercise = { kind: 'tap', sound: 's', choices: ['s', 'a', 't'] };
  for (let i = 0; i < 6; i++) p = applyResult(p, e, { sounds: [{ sound: 's', right: true }] });
  assert.equal(status(p, 's'), 'solid');
});

test('weak sounds come up more, but solid ones still return', () => {
  const p = withResults(['s', 'a', 't'], { s: good, a: good, t: [false, false, false, false] });
  assert.ok(weight(p, 't') > weight(p, 's'));
  const rng = seeded(3);
  const count = { s: 0, a: 0, t: 0 } as Record<string, number>;
  for (let i = 0; i < 600; i++) {
    const e = nextExercise(p, 0, null, rng);
    assert.equal(e.kind, 'tap');
    count[subject(e)]++;
  }
  assert.ok(count.t > 3 * count.s && count.t > 3 * count.a, JSON.stringify(count));
  assert.ok(count.s > 0 && count.a > 0);
});

test('exercises are always valid for what the child has met', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const { log } = play(200, (_, rng) => rng() < 0.8, { ...newProgress(), micEnabled: seed % 2 === 0 }, seed);
    log.forEach(({ e, before }, i) => {
      if (e.kind === 'meet') return;
      const word = 'word' in e ? e.word : e.kind === 'say' && 'word' in e.target ? e.target.word : null;
      if (word) for (const s of soundsIn(word)) assert.ok(before.met.includes(s), `${word} too early`);
      if (e.kind === 'tap') {
        assert.equal(new Set(e.choices).size, 3);
        assert.ok(e.choices.includes(e.sound));
        assert.ok(e.choices.every((s) => before.met.includes(s)));
      }
      if (e.kind === 'build') {
        assert.notEqual(e.tiles.join(''), e.word);
        assert.deepEqual([...e.tiles].sort(), soundsIn(e.word).sort());
      }
      if (e.kind === 'read') {
        assert.equal(new Set(e.choices.map((c) => c.picture)).size, 3);
        assert.ok(e.choices.some((c) => c.text === e.word));
      }
      if (i > 0) assert.notEqual(subject(e), subject(log[i - 1].e));
    });
  }
});

test('a child who answers well reaches every sound; one who struggles is held back', () => {
  assert.equal(play(200, () => true, newProgress()).p.met.length, 8);
  assert.equal(play(200, () => false, newProgress()).p.met.length, 3);
});

test('speaking needs the parent switch and never affects scores', () => {
  assert.ok(play(100, () => true, newProgress()).log.every((l) => l.e.kind !== 'say'));
  const on = play(100, () => true, { ...newProgress(), micEnabled: true });
  assert.ok(on.log.some((l) => l.e.kind === 'say'));
  const after = applyResult(on.p, { kind: 'say', target: { sound: 's' } }, { spoken: true });
  assert.deepEqual(after.recent, on.p.recent);
  assert.equal(after.timesSpoken, on.p.timesSpoken + 1);
});

test('sessions with nothing done are not recorded', () => {
  assert.equal(addSession(newProgress(), { startedAt: 0, seconds: 3, exercises: 0 }).sessions.length, 0);
  assert.equal(addSession(newProgress(), { startedAt: 0, seconds: 3, exercises: 1 }).sessions.length, 1);
});
