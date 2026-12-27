/**
 * Works out from loudness alone when a child starts and stops talking. It knows
 * that they spoke, not what they said.
 */
const QUIETEST = -60;
/** The room is assumed no louder than this, so a child who answers instantly is still heard. */
const FLOOR_START = -35;
const ABOVE_ROOM = 12;
const NEVER_BELOW = -42;
const PAUSE_MS = 700;
const GIVE_UP_MS = 6000;
const LONGEST_MS = 5000;

export type Heard = 'waiting' | 'speaking' | 'done' | 'silent';

export function createListener() {
  let floor = FLOOR_START;
  let loudInARow = 0;
  let startedAt: number | null = null;
  let lastLoudAt = 0;
  let peak = QUIETEST;

  const threshold = () => Math.max(floor + ABOVE_ROOM, NEVER_BELOW);

  return {
    /** Feed one loudness reading (dBFS), with the time since listening began. */
    feed(db: number, ms: number): Heard {
      const level = Math.max(QUIETEST, Math.min(0, Number.isFinite(db) ? db : QUIETEST));
      floor = Math.min(floor, level);
      if (level > threshold()) {
        loudInARow++;
        lastLoudAt = ms;
        peak = Math.max(peak, level);
        // Two readings in a row, so a single click or tap doesn't count.
        if (loudInARow >= 2) startedAt ??= ms;
      } else {
        loudInARow = 0;
      }
      if (startedAt === null) return ms >= GIVE_UP_MS ? 'silent' : 'waiting';
      return ms - lastLoudAt >= PAUSE_MS || ms - startedAt >= LONGEST_MS ? 'done' : 'speaking';
    },
    /** 0 to 1: how far above the room's noise the loudest moment was. */
    loudness: () => Math.max(0, Math.min(1, (peak - threshold()) / 22)),
  };
}
