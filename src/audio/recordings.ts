import type { PromptId, SoundId } from '../lesson/content.ts';
import type { LineId } from '../story/script.ts';

/**
 * Human recordings. Put the files in assets/audio and list them here, e.g.
 *   s: require('../../assets/audio/sound-s.m4a'),
 * Anything missing falls back to text-to-speech, which is NOT accurate enough
 * for single sounds. Record all 8 sounds before children use the app.
 */
export const soundRecordings: Partial<Record<SoundId, number>> = {};
export const wordRecordings: Record<string, number | undefined> = {};
export const promptRecordings: Partial<Record<PromptId, number>> = {};

/** Mano's lines, and the English phrases exactly as written in src/story/script.ts. */
export const lineRecordings: Partial<Record<LineId, number>> = {};
export const englishRecordings: Record<string, number | undefined> = {};
