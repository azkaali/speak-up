import { requestRecordingPermissionsAsync } from 'expo-audio';
import { useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { SOUNDS } from '../lesson/content.ts';
import { newProgress, status } from '../lesson/engine.ts';
import type { Progress, Status } from '../lesson/engine.ts';
import { Button, color, font } from '../ui.tsx';

type Props = {
  progress: Progress;
  onChange: (p: Progress) => void;
  onExit: () => void;
  onLetters: () => void;
};

/** Returns whether the microphone is now on. */
async function setMic(on: boolean, { progress, onChange }: Pick<Props, 'progress' | 'onChange'>) {
  const granted =
    on && (await requestRecordingPermissionsAsync().catch(() => ({ granted: false }))).granted;
  onChange({ ...progress, micEnabled: granted, micAsked: progress.micAsked || granted || !on });
  return granted;
}

/** Shown before the first story, so the microphone isn't hidden in settings. */
export function MicSetup(props: Pick<Props, 'progress' | 'onChange' | 'onExit'> & { onReady: () => void }) {
  const [open, setOpen] = useState(false);
  const [denied, setDenied] = useState(false);
  if (!open) return <Gate onPass={() => setOpen(true)} onExit={props.onExit} />;

  async function choose(on: boolean) {
    const granted = await setMic(on, props);
    if (on && !granted) setDenied(true);
    else props.onReady();
  }
  return (
    <View style={styles.gate}>
      <Text style={styles.heading}>Can Mano listen?</Text>
      <Text style={styles.body}>
        Your child speaks, and Mano the cat copies them in a funny voice. Each recording stays on this
        device and is deleted straight after.
      </Text>
      {denied && (
        <Text style={styles.body}>Microphone access is blocked. Allow it in your device settings, then try again.</Text>
      )}
      <Button label="Turn on microphone" onPress={() => choose(true)} />
      <Button label="Play without it" tone="card" onPress={() => choose(false)} />
    </View>
  );
}

export function Parent(props: Props) {
  const [open, setOpen] = useState(false);
  return open ? <Report {...props} /> : <Gate onPass={() => setOpen(true)} onExit={props.onExit} />;
}

const digit = () => 3 + Math.floor(Math.random() * 7);

function Gate({ onPass, onExit }: { onPass: () => void; onExit: () => void }) {
  const [[a, b], setSum] = useState(() => [digit(), digit()]);
  const [value, setValue] = useState('');
  const [failed, setFailed] = useState(false);

  function check() {
    if (Number(value) === a * b) return onPass();
    setFailed(true);
    setValue('');
    setSum([digit(), digit()]);
  }

  return (
    <View style={styles.gate}>
      <Text style={styles.heading}>Grown-ups only</Text>
      <Text style={styles.sum}>{a} × {b} = ?</Text>
      <TextInput
        accessibilityLabel={`${a} times ${b}`}
        style={styles.input}
        keyboardType="number-pad"
        maxLength={3}
        value={value}
        onChangeText={setValue}
        onSubmitEditing={check}
        autoFocus
      />
      {failed && <Text style={styles.body}>Not quite. Here’s a new one.</Text>}
      <Button label="Continue" onPress={check} disabled={!value} style={!value && styles.dim} />
      <Button label="Back" tone="card" onPress={onExit} />
    </View>
  );
}

const STATUS_TEXT: Record<Status, string> = {
  solid: 'Going well',
  learning: 'Still practising',
  'not-started': 'Not started',
};

function Report({ progress, onChange, onExit, onLetters }: Props) {
  const [denied, setDenied] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const { sessions, reading, timesSpoken, phrases } = progress;
  const week = sessions.filter((s) => s.startedAt > Date.now() - 7 * 24 * 60 * 60 * 1000);
  const minutes = Math.round(week.reduce((sum, s) => sum + s.seconds, 0) / 60);

  async function toggleMic(on: boolean) {
    const granted = await setMic(on, { progress, onChange });
    setDenied(on && !granted);
  }

  return (
    <ScrollView contentContainerStyle={styles.report}>
      <Text style={styles.heading}>Your child’s practice</Text>
      <Text style={styles.body}>
        {week.length === 0
          ? 'No lessons in the last 7 days.'
          : `Last 7 days: ${week.length} ${week.length === 1 ? 'lesson' : 'lessons'}, ${
              minutes < 1 ? 'under a minute' : `${minutes} min`
            } in total.`}
      </Text>

      <Text style={styles.subheading}>Said out loud with Mano</Text>
      <Text style={styles.body}>
        {Object.keys(phrases).length === 0
          ? 'Nothing yet. Phrases appear here after a story.'
          : Object.entries(phrases).map(([text, n]) => `${text} (${n})`).join('   ')}
      </Text>

      <Text style={styles.subheading}>Letter sounds</Text>
      <View style={styles.card}>
        {SOUNDS.map(({ id }) => {
          const s = status(progress, id);
          return (
            <View key={id} style={styles.line}>
              <Text style={styles.letter}>{id}</Text>
              <Text style={[styles.body, s === 'solid' && styles.good, s === 'not-started' && styles.quiet]}>
                {STATUS_TEXT[s]}
              </Text>
            </View>
          );
        })}
      </View>

      <Button label="Practise letters" tone="card" onPress={onLetters} />

      <Text style={styles.subheading}>Reading and speaking</Text>
      <Text style={styles.body}>
        {reading.total === 0
          ? 'Reading words with pictures starts after a few more sounds.'
          : `Matched ${reading.right} of ${reading.total} words to the right picture first time.`}
      </Text>
      {timesSpoken > 0 && (
        <Text style={styles.body}>
          Practised speaking {timesSpoken} {timesSpoken === 1 ? 'time' : 'times'}.
        </Text>
      )}

      <View style={[styles.card, styles.mic]}>
        <View style={styles.micText}>
          <Text style={styles.cardTitle}>Microphone</Text>
          <Text style={styles.body}>
            Lets your child record a word and hear it back. Recordings stay on this device, are deleted
            after playback and are not scored.
          </Text>
          {denied && (
            <Text style={styles.body}>Microphone access is blocked. Allow it in your device settings.</Text>
          )}
        </View>
        <Switch
          accessibilityLabel="Microphone"
          value={progress.micEnabled}
          onValueChange={toggleMic}
          trackColor={{ true: color.right, false: color.line }}
        />
      </View>

      <Button label="Done" onPress={onExit} />
      {confirming ? (
        <View style={styles.confirm}>
          <Text style={styles.body}>Delete all progress on this device? This can’t be undone.</Text>
          <Button
            label="Delete progress"
            tone="record"
            onPress={() => {
              onChange(newProgress());
              setConfirming(false);
            }}
          />
          <Button label="Keep it" tone="card" onPress={() => setConfirming(false)} />
        </View>
      ) : (
        <Button label="Delete progress…" tone="card" onPress={() => setConfirming(true)} />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  gate: { flex: 1, justifyContent: 'center', gap: 18 },
  report: { gap: 14, paddingBottom: 24 },
  heading: { fontFamily: font.bold, fontSize: 28, lineHeight: 44, color: color.ink },
  subheading: { fontFamily: font.bold, fontSize: 20, lineHeight: 32, color: color.ink, marginTop: 10 },
  body: { fontFamily: font.regular, fontSize: 17, lineHeight: 27, color: color.ink },
  good: { color: color.right, fontFamily: font.bold },
  quiet: { color: color.muted },
  sum: { fontFamily: font.bold, fontSize: 40, lineHeight: 60, color: color.ink },
  input: {
    height: 64, borderRadius: 16, borderWidth: 2, borderColor: color.line, backgroundColor: color.card,
    paddingHorizontal: 20, fontSize: 28, color: color.ink,
  },
  dim: { opacity: 0.5 },
  card: { backgroundColor: color.card, borderRadius: 20, paddingHorizontal: 20, paddingVertical: 8 },
  line: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  letter: { fontFamily: font.bold, fontSize: 28, lineHeight: 46, color: color.ink },
  mic: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 16, marginVertical: 10 },
  micText: { flex: 1 },
  cardTitle: { fontFamily: font.bold, fontSize: 18, lineHeight: 28, color: color.ink },
  confirm: { gap: 12 },
});
