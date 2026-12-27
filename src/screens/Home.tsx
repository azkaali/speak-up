import { useRef } from 'react';
import { Animated, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Courtyard } from '../story/Courtyard.tsx';
import { Mano } from '../story/Mano.tsx';
import { Button, color, font } from '../ui.tsx';

export function Home({ onStart, onParent }: { onStart: () => void; onParent: () => void }) {
  const day = useRef(new Animated.Value(0)).current;
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.fill}>
      <Courtyard night={day} />
      <View style={[styles.mano, { bottom: (height * 118) / 640, transform: [{ scale: Math.min(1.15, height / 640) * 0.92 }] }]}>
        <Mano mood="happy" talking={false} />
      </View>
      <View style={[styles.top, { paddingTop: insets.top + 16 }]}>
        <Button label="Parents · والدین" tone="card" onPress={onParent} style={styles.parents} />
        <Text style={styles.title}>Speak Up</Text>
      </View>
      <View style={[styles.bottom, { paddingBottom: insets.bottom + 14 }]}>
        <Button label="Play" onPress={onStart} style={styles.start}>
          <Text style={styles.icon}>▶</Text>
        </Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, overflow: 'hidden' },
  top: { paddingHorizontal: 16, gap: 20 },
  parents: { alignSelf: 'flex-end' },
  title: { fontFamily: font.bold, fontSize: 54, lineHeight: 80, color: color.ink, textAlign: 'center' },
  mano: { position: 'absolute', alignSelf: 'center', transformOrigin: 'bottom' },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center' },
  start: { width: 104, height: 104, borderRadius: 52, paddingHorizontal: 0 },
  icon: { fontSize: 44, lineHeight: 56, color: color.ink, marginLeft: 8 },
});
