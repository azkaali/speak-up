import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';

const native = Platform.OS !== 'web';
const FUR = '#F28C38';
const STRIPE = '#C9611A';
const CREAM = '#FFE9CF';
const DARK = '#2B1B12';

export type Mood = 'happy' | 'listening' | 'asleep';

/** Mano, drawn in a 240 × 260 box. The parent moves the whole cat; this animates the parts. */
export function Mano({ mood, talking }: { mood: Mood; talking: boolean }) {
  const tail = useRef(new Animated.Value(0)).current;
  const breath = useRef(new Animated.Value(0)).current;
  const [blink, setBlink] = useState(false);
  const [mouthOpen, setMouthOpen] = useState(false);

  useEffect(() => {
    const sway = (v: Animated.Value, ms: number) =>
      Animated.loop(
        Animated.sequence([1, 0].map((toValue) =>
          Animated.timing(v, { toValue, duration: ms, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
        )),
      );
    const loops = [sway(tail, 700), sway(breath, 1300)];
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [tail, breath]);

  useEffect(() => {
    let open: ReturnType<typeof setTimeout>;
    const timer = setInterval(() => {
      setBlink(true);
      open = setTimeout(() => setBlink(false), 140);
    }, 3100);
    return () => {
      clearInterval(timer);
      clearTimeout(open);
    };
  }, []);

  useEffect(() => {
    if (!talking) return setMouthOpen(false);
    const timer = setInterval(() => setMouthOpen((o) => !o), 130);
    return () => clearInterval(timer);
  }, [talking]);

  const closed = blink || mood === 'asleep';
  const pupil = mood === 'listening' ? 12 : 9;
  return (
    <View style={styles.box}>
      <Animated.View
        style={[styles.layer, {
          transformOrigin: '166px 226px',
          transform: [{ rotate: tail.interpolate({ inputRange: [0, 1], outputRange: ['-8deg', '14deg'] }) }],
        }]}
      >
        <Svg width={240} height={260}>
          <Path d="M164 228 C220 232 226 184 206 160" stroke={FUR} strokeWidth={20} strokeLinecap="round" fill="none" />
          <Path d="M209 166 L206 160" stroke={CREAM} strokeWidth={20} strokeLinecap="round" />
        </Svg>
      </Animated.View>
      <Animated.View
        style={[styles.layer, {
          transformOrigin: '120px 250px',
          transform: [{ scaleY: breath.interpolate({ inputRange: [0, 1], outputRange: [1, 1.025] }) }],
        }]}
      >
        <Svg width={240} height={260}>
          <Ellipse cx={120} cy={202} rx={56} ry={50} fill={FUR} />
          <Ellipse cx={120} cy={212} rx={34} ry={36} fill={CREAM} />
          <Ellipse cx={92} cy={246} rx={22} ry={12} fill={CREAM} />
          <Ellipse cx={148} cy={246} rx={22} ry={12} fill={CREAM} />
          {/* Ears */}
          <Path d="M46 76 L50 14 L102 42 Z" fill={FUR} stroke={FUR} strokeWidth={8} strokeLinejoin="round" />
          <Path d="M194 76 L190 14 L138 42 Z" fill={FUR} stroke={FUR} strokeWidth={8} strokeLinejoin="round" />
          <Path d="M58 58 L60 30 L84 44 Z" fill="#F7B7A3" />
          <Path d="M182 58 L180 30 L156 44 Z" fill="#F7B7A3" />
          {/* Head */}
          <Ellipse cx={120} cy={98} rx={86} ry={70} fill={FUR} />
          <G stroke={STRIPE} strokeWidth={8} strokeLinecap="round">
            <Path d="M120 34 L120 54" />
            <Path d="M100 38 L103 53" />
            <Path d="M140 38 L137 53" />
            <Path d="M40 92 L56 95" />
            <Path d="M200 92 L184 95" />
          </G>
          <Ellipse cx={120} cy={126} rx={44} ry={32} fill={CREAM} />
          {/* Red scarf */}
          <Path d="M72 158 Q120 188 168 158 L164 174 Q120 202 76 174 Z" fill="#B3262E" />
          <Path d="M142 176 L166 214 L146 210 L132 182 Z" fill="#8E1B26" />
          {[88, 104, 120, 136, 152].map((x) => (
            <Circle key={x} cx={x} cy={183 - Math.abs(x - 120) * 0.25} r={2.6} fill="#FFF" />
          ))}
          {/* Eyes */}
          {[84, 156].map((x) =>
            closed ? (
              <Path key={x} d={`M${x - 14} 94 Q${x} 106 ${x + 14} 94`} stroke={DARK} strokeWidth={5} strokeLinecap="round" fill="none" />
            ) : (
              <G key={x}>
                <Ellipse cx={x} cy={92} rx={17} ry={20} fill="#FFF" />
                <Circle cx={x} cy={93} r={pupil} fill={DARK} />
                <Circle cx={x + 4} cy={88} r={3.5} fill="#FFF" />
              </G>
            ),
          )}
          <Ellipse cx={62} cy={120} rx={11} ry={7} fill="#F2735B" opacity={0.5} />
          <Ellipse cx={178} cy={120} rx={11} ry={7} fill="#F2735B" opacity={0.5} />
          {/* Nose, mouth, whiskers */}
          <Path d="M112 112 L128 112 L120 121 Z" fill="#D9534F" stroke="#D9534F" strokeWidth={3} strokeLinejoin="round" />
          {mouthOpen ? (
            <G>
              <Ellipse cx={120} cy={137} rx={13} ry={12} fill={DARK} />
              <Ellipse cx={120} cy={143} rx={8} ry={5} fill="#F2735B" />
            </G>
          ) : (
            <Path d="M102 127 Q111 138 120 127 Q129 138 138 127" stroke={DARK} strokeWidth={4} strokeLinecap="round" fill="none" />
          )}
          <G stroke={DARK} strokeWidth={2} strokeLinecap="round" opacity={0.55}>
            <Path d="M70 126 L34 120" />
            <Path d="M70 134 L36 138" />
            <Path d="M170 126 L206 120" />
            <Path d="M170 134 L204 138" />
          </G>
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { width: 240, height: 260 },
  layer: { position: 'absolute', left: 0, top: 0, width: 240, height: 260 },
});
