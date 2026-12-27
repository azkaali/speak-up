import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LINES, STORY } from './script.ts';
import { createListener } from './voice.ts';

/** Plays [level, duration] stretches and returns when and how listening ended. */
function hear(stretches: [number, number][]) {
  const l = createListener();
  let ms = 0;
  for (const [db, length] of stretches) {
    for (const end = ms + length; ms < end; ms += 80) {
      const heard = l.feed(db, ms);
      if (heard === 'done' || heard === 'silent') return { heard, ms, loudness: l.loudness() };
    }
  }
  return { heard: 'unfinished', ms, loudness: l.loudness() };
}

test('hears a word and stops soon after it ends', () => {
  const r = hear([[-50, 1000], [-18, 500], [-50, 3000]]);
  assert.equal(r.heard, 'done');
  assert.ok(r.ms < 2400, String(r.ms));
});

test('hears a child who answers straight away', () => {
  assert.equal(hear([[-15, 500], [-50, 3000]]).heard, 'done');
});

test('hears a child over a noisy fan, and does not mistake the fan for one', () => {
  assert.equal(hear([[-35, 1000], [-14, 500], [-35, 3000]]).heard, 'done');
  assert.equal(hear([[-35, 9000]]).heard, 'silent');
});

test('gives up on silence, and ignores a single tap', () => {
  assert.equal(hear([[-160, 9000]]).heard, 'silent');
  assert.equal(hear([[-50, 800], [-5, 80], [-50, 9000]]).heard, 'silent');
});

test('constant noise cannot trap the child', () => {
  const r = hear([[-50, 400], [-10, 60000]]);
  assert.equal(r.heard, 'done');
  assert.ok(r.ms < 6000);
});

test('a shout counts as louder than a quiet word', () => {
  const quiet = hear([[-50, 800], [-30, 400], [-50, 2000]]).loudness;
  const shout = hear([[-50, 800], [-6, 400], [-50, 2000]]).loudness;
  assert.ok(shout > quiet + 0.3, `${quiet} ${shout}`);
});

test('every line has both scripts and the story ends with sleep', () => {
  for (const [id, l] of Object.entries(LINES)) {
    assert.match(l.ur, /[\u0600-\u06FF]/, id);
    assert.match(l.hi, /[\u0900-\u097F]/, id);
  }
  assert.equal(STORY[STORY.length - 1].reaction, 'sleep');
});
