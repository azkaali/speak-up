import { File, Paths } from 'expo-file-system';

/** One fixed name, so a new recording replaces the last and leftovers are easy to find. */
export const VOICE_FILE = 'child-voice';

export function deleteVoice(uri: string) {
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {
    // Retried by deleteLeftoverVoice at next launch.
  }
}

/** Removes a recording left behind if the app was closed mid-exercise. */
export function deleteLeftoverVoice() {
  // expo-audio records into cache/Audio on Android and cache/ExpoAudio on iOS.
  for (const file of [
    new File(Paths.cache, 'Audio', `${VOICE_FILE}.m4a`),
    new File(Paths.cache, 'ExpoAudio', `${VOICE_FILE}.m4a`),
  ]) {
    deleteVoice(file.uri);
  }
}
