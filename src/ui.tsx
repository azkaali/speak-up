import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { PROMPTS } from './lesson/content.ts';
import type { PromptId } from './lesson/content.ts';

export const color = {
  page: '#E9F3F1',
  card: '#FFFFFF',
  ink: '#12343B',
  muted: '#51696E',
  line: '#C5D9D6',
  mango: '#FFB627',
  mangoEdge: '#D98E04',
  right: '#2E8B57',
  rightSoft: '#D5EFDF',
  record: '#C8372D',
};

export const font = { regular: 'Andika_400Regular', bold: 'Andika_700Bold' };

export function Prompt({ id }: { id: PromptId }) {
  return <Text style={styles.prompt}>{PROMPTS[id]}</Text>;
}

type ButtonProps = {
  label: string;
  onPress: () => void;
  children?: ReactNode;
  disabled?: boolean;
  tone?: 'main' | 'card' | 'right' | 'record';
  style?: StyleProp<ViewStyle>;
};

/** `label` is what screen readers announce, and the visible text if there are no children. */
export function Button({ label, onPress, children, disabled, tone = 'main', style }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, styles[tone], pressed && styles.pressed, style]}
    >
      {children ?? <Text style={styles.buttonText}>{label}</Text>}
    </Pressable>
  );
}

export function Listen({ onPress }: { onPress: () => void }) {
  return (
    <Button label="Listen again" onPress={onPress} style={styles.listen}>
      <Text style={styles.listenIcon}>🔊</Text>
    </Button>
  );
}

export function Stage({ prompt, children }: { prompt: PromptId; children: ReactNode }) {
  return (
    <View style={styles.stage}>
      <Prompt id={prompt} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  prompt: {
    fontSize: 26, lineHeight: 50, color: color.ink, textAlign: 'center', writingDirection: 'rtl',
  },
  button: {
    minHeight: 56, minWidth: 56, paddingHorizontal: 24, borderRadius: 20, borderWidth: 2,
    borderBottomWidth: 6, alignItems: 'center', justifyContent: 'center',
  },
  pressed: { transform: [{ translateY: 3 }] },
  main: { backgroundColor: color.mango, borderColor: color.mangoEdge },
  card: { backgroundColor: color.card, borderColor: color.line },
  right: { backgroundColor: color.rightSoft, borderColor: color.right },
  record: { backgroundColor: '#FBE3E0', borderColor: color.record },
  buttonText: { fontFamily: font.bold, fontSize: 20, color: color.ink },
  listen: { width: 104, height: 104, borderRadius: 52 },
  listenIcon: { fontSize: 44 },
  stage: { flex: 1, alignItems: 'center', justifyContent: 'space-evenly', gap: 20 },
});
