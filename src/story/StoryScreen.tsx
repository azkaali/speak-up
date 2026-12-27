import { RecordingPresets, setAudioModeAsync, useAudioRecorder } from 'expo-audio';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { play, stopAudio } from '../audio/audio.ts';
import type { Clip } from '../audio/audio.ts';
import { VOICE_FILE, deleteVoice } from '../audio/childVoice';
import { addSession } from '../lesson/engine.ts';
import type { Progress } from '../lesson/engine.ts';
import { Button, color, font } from '../ui.tsx';
import { Courtyard } from './Courtyard.tsx';
import { Mano } from './Mano.tsx';
import type { Mood } from './Mano.tsx';
import { LINES, STORY } from './script.ts';
import type { Food, LineId, Reaction } from './script.ts';
import { createListener } from './voice.ts';

const native = Platform.OS !== 'web';
const POLL_MS = 80;
const TRIES = 2;
/** Fast playback without pitch correction: the child's words in a small cat's voice. */
const CAT_RATE = 1.45;
const FOOD: Record<Food, string> = { milk: '🥛', fish: '🐟' };

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

type Turn = 'mano' | 'listen' | 'tap' | 'choose' | 'end';
type Props = { progress: Progress; onChange: (p: Progress) => void; onExit: () => void };

export function StoryScreen({ progress, onChange, onExit }: Props) {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const recorder = useAudioRecorder({
    ...RecordingPresets.HIGH_QUALITY, isMeteringEnabled: true, fileName: VOICE_FILE,
  });

  const [run, setRun] = useState(0);
  const [line, setLine] = useState<LineId>('intro');
  const [phrase, setPhrase] = useState<string | null>(null);
  const [turn, setTurn] = useState<Turn>('mano');
  const [talking, setTalking] = useState(false);
  const [mood, setMood] = useState<Mood>('happy');
  const [food, setFood] = useState<Food | null>(null);
  const [said, setSaid] = useState<string[]>([]);

  const y = useRef(new Animated.Value(0)).current;
  const spin = useRef(new Animated.Value(0)).current;
  const night = useRef(new Animated.Value(0)).current;
  const level = useRef(new Animated.Value(0)).current;
  /** Resolves whatever the story is waiting for the child to do. */
  const answer = useRef<((value?: Food) => void) | null>(null);
  const latest = useRef(progress);
  latest.current = progress;

  useEffect(() => {
    let alive = true;
    let useMic = latest.current.micEnabled;
    const startedAt = Date.now();
    const spoken: string[] = [];
    let beats = 0;

    /** Throws once the screen has closed, which ends the story wherever it is. */
    const check = () => {
      if (!alive) throw new Error('left');
    };

    async function speak(...clips: Clip[]) {
      setTalking(true);
      await play(...clips);
      check();
      setTalking(false);
    }
    async function sayLine(id: LineId, ...more: Clip[]) {
      setLine(id);
      await speak({ line: id }, ...more);
    }
    function childTaps(next: Turn): Promise<Food | undefined> {
      setTurn(next);
      return new Promise((resolve) => {
        answer.current = resolve;
      });
    }
    const move = (v: Animated.Value, toValue: number, duration: number, easing = Easing.inOut(Easing.quad)) =>
      new Promise<void>((r) =>
        Animated.timing(v, { toValue, duration, easing, useNativeDriver: native }).start(() => r()),
      );

    /** Records until the child stops talking. Null if they said nothing. */
    async function listen(): Promise<{ uri: string | null; loudness: number } | null> {
      let ended = false;
      let recording = false;
      try {
        await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
        await recorder.prepareToRecordAsync();
        check();
        recorder.record();
        recording = true;
        setMood('listening');
        setTurn('listen');
        // The big button also ends a turn, in case a noisy room confuses the listener.
        answer.current = () => {
          ended = true;
        };
        const ear = createListener();
        const from = Date.now();
        let heard: ReturnType<typeof ear.feed> = 'waiting';
        while (alive && !ended && heard !== 'done' && heard !== 'silent') {
          await wait(POLL_MS);
          const db = recorder.getStatus().metering ?? -160;
          heard = ear.feed(db, Date.now() - from);
          level.setValue(Math.max(0, Math.min(1, (db + 50) / 45)));
        }
        await recorder.stop();
        recording = false;
        const uri = recorder.uri;
        if (!alive || (heard === 'silent' && !ended)) {
          if (uri) deleteVoice(uri);
          check();
          return null;
        }
        return { uri, loudness: ear.loudness() };
      } finally {
        if (recording) await recorder.stop().catch(() => {});
        level.setValue(0);
        answer.current = null;
        await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(() => {});
        if (alive) {
          setMood('happy');
          setTurn('mano');
        }
      }
    }

    /** One line for the child: ask, listen, and copy them. Returns how loud they were. */
    async function childSays(words: string, ask: LineId): Promise<number> {
      setPhrase(words);
      await sayLine(ask, { english: words });
      for (let attempt = 1; useMic; attempt++) {
        let heard;
        try {
          heard = await listen();
        } catch (e) {
          check();
          console.warn('Microphone unavailable, using taps instead', e);
          useMic = false;
          break;
        }
        if (heard) {
          try {
            if (heard.uri) await speak({ uri: heard.uri, rate: CAT_RATE });
          } finally {
            if (heard.uri) deleteVoice(heard.uri);
          }
          spoken.push(words);
          setSaid([...spoken]);
          const p = latest.current;
          onChange({ ...p, phrases: { ...p.phrases, [words]: (p.phrases[words] ?? 0) + 1 } });
          return heard.loudness;
        }
        if (attempt === TRIES) {
          await sayLine('skip');
          return 0.3;
        }
        await sayLine('again', { english: words });
      }
      await childTaps('tap');
      check();
      setTurn('mano');
      return 0.6;
    }

    async function react(reaction: Reaction, loudness: number) {
      setPhrase(null);
      if (reaction === 'sleep') {
        setMood('asleep');
        await move(night, 1, 1800);
        return;
      }
      const top = -(reaction === 'jump' ? 40 + loudness * height * 0.3 : 30);
      const ms = reaction === 'jump' ? 260 + loudness * 260 : 180;
      const hop = async () => {
        await move(y, top, ms, Easing.out(Easing.quad));
        await move(y, 0, ms, Easing.in(Easing.quad));
      };
      const moves = [hop().then(hop)];
      if (reaction === 'spin') moves.push(move(spin, 1, 720).then(() => spin.setValue(0)));
      await Promise.all([...moves, sayLine(reaction === 'eat' ? 'yum' : 'wow')]);
      check();
      if (reaction === 'eat') setFood(null);
    }

    async function tell() {
      await sayLine('intro');
      let picked: Food = 'milk';
      for (const beat of STORY) {
        if (beat.choose) {
          await sayLine('choose');
          picked = (await childTaps('choose')) ?? 'milk';
          check();
          setFood(picked);
          setTurn('mano');
        }
        const loudness = await childSays(beat.phrase(picked), beat.ask);
        await react(beat.reaction, loudness);
        check();
        beats++;
      }
      await sayLine('end');
      setTurn('end');
    }

    y.setValue(0);
    spin.setValue(0);
    night.setValue(0);
    tell().catch((e) => {
      if (alive) console.warn('Story stopped', e);
    });
    return () => {
      alive = false;
      answer.current?.();
      stopAudio();
      const seconds = Math.round((Date.now() - startedAt) / 1000);
      onChange(addSession(latest.current, { startedAt, seconds, exercises: beats }));
    };
    // One telling per run; progress is read through `latest`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run]);

  function again() {
    setMood('happy');
    setFood(null);
    setPhrase(null);
    setSaid([]);
    setTurn('mano');
    setRun(run + 1);
  }

  const scale = Math.min(1.15, height / 640);
  return (
    <View style={styles.fill}>
      <Courtyard night={night} />
      <Animated.View
        style={[styles.mano, {
          // Sits on the charpai, whose top is 124 units up in the 640-unit scene.
          bottom: (height * 118) / 640,
          transform: [
            { translateY: y },
            { rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) },
            { scale: scale * 0.92 },
          ],
        }]}
      >
        <Mano mood={mood} talking={talking} />
        {food && <Text style={styles.food}>{FOOD[food]}</Text>}
      </Animated.View>

      <View style={[styles.top, { paddingTop: insets.top + 14 }]}>
        <Button label="Stop story" tone="card" style={styles.close} onPress={onExit}>
          <Text style={styles.closeText}>✕</Text>
        </Button>
        <View style={styles.bubble}>
          <Text style={styles.urdu}>{LINES[line].ur}</Text>
          {phrase && <Text style={styles.phrase}>{phrase}</Text>}
          {turn === 'end' && said.length > 0 && <Text style={styles.said}>{said.join('  ')}</Text>}
        </View>
      </View>

      <View style={[styles.controls, { paddingBottom: insets.bottom + 14 }]}>
        {turn === 'listen' && (
          <View>
            <Animated.View
              style={[styles.ring, {
                transform: [{ scale: level.interpolate({ inputRange: [0, 1], outputRange: [1, 1.9] }) }],
              }]}
            />
            <Button label="I have finished speaking" tone="record" style={styles.mic} onPress={() => answer.current?.()}>
              <Text style={styles.icon}>🎤</Text>
            </Button>
          </View>
        )}
        {turn === 'tap' && (
          <Button label="Next" style={styles.mic} onPress={() => answer.current?.()}>
            <Text style={styles.icon}>👆</Text>
          </Button>
        )}
        {turn === 'choose' &&
          (['milk', 'fish'] as const).map((f) => (
            <Button key={f} label={f} tone="card" style={styles.choice} onPress={() => answer.current?.(f)}>
              <Text style={styles.icon}>{FOOD[f]}</Text>
            </Button>
          ))}
        {turn === 'end' && (
          <>
            <Button label="Again" style={styles.mic} onPress={again}>
              <Text style={styles.icon}>🔁</Text>
            </Button>
            <Button label="Home" tone="card" style={styles.mic} onPress={onExit}>
              <Text style={styles.icon}>🏠</Text>
            </Button>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, overflow: 'hidden' },
  mano: { position: 'absolute', alignSelf: 'center', transformOrigin: 'bottom' },
  food: { position: 'absolute', bottom: -4, right: -34, fontSize: 60, lineHeight: 74 },
  top: { paddingHorizontal: 16, gap: 10 },
  close: { width: 56, paddingHorizontal: 0 },
  closeText: { fontSize: 22, color: color.muted },
  bubble: {
    backgroundColor: '#FFF', borderRadius: 26, paddingHorizontal: 18, paddingVertical: 8,
    alignSelf: 'center', maxWidth: 440, alignItems: 'center',
  },
  urdu: { fontSize: 20, lineHeight: 38, color: color.ink, textAlign: 'center', writingDirection: 'rtl' },
  phrase: { fontFamily: font.bold, fontSize: 38, lineHeight: 56, color: color.ink, textAlign: 'center' },
  said: { fontFamily: font.bold, fontSize: 18, lineHeight: 28, color: color.right, textAlign: 'center' },
  controls: {
    position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row',
    justifyContent: 'center', gap: 20,
  },
  mic: { width: 92, height: 92, borderRadius: 46, paddingHorizontal: 0 },
  choice: { width: 120, height: 92, paddingHorizontal: 0 },
  icon: { fontSize: 42, lineHeight: 54 },
  ring: {
    position: 'absolute', width: 92, height: 92, borderRadius: 46, backgroundColor: color.record, opacity: 0.3,
  },
});
