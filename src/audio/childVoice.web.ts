export const VOICE_FILE = 'child-voice';

export function deleteVoice(uri: string) {
  URL.revokeObjectURL(uri);
}

/** Browser recordings live in memory and disappear with the page. */
export function deleteLeftoverVoice() {}
