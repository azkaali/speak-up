import { StyleSheet, Text, View } from 'react-native';
import { Button, color, font } from '../ui.tsx';

export function Home({ onStart, onParent }: { onStart: () => void; onParent: () => void }) {
  return (
    <View style={styles.fill}>
      <View style={styles.middle}>
        <Text style={styles.title}>Speak Up</Text>
        <Button label="Start lesson" onPress={onStart} style={styles.start}>
          <Text style={styles.icon}>▶</Text>
        </Button>
        <Text style={styles.urdu}>شروع کرو</Text>
      </View>
      <Button label="For parents · والدین کے لیے" tone="card" onPress={onParent} />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  middle: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 28 },
  title: { fontFamily: font.bold, fontSize: 48, lineHeight: 72, color: color.ink },
  start: { width: 180, height: 180, borderRadius: 90 },
  icon: { fontSize: 72, color: color.ink, marginLeft: 12 },
  urdu: { fontSize: 32, lineHeight: 60, color: color.ink },
});
