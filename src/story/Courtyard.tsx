import { Animated, StyleSheet } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

const STARS = [[40, 70], [96, 120], [150, 50], [206, 104], [60, 190], [130, 210], [318, 190], [330, 40], [230, 220]];

function Scene({ night }: { night: boolean }) {
  const c = night
    ? { sky: '#16224A', wall: '#5B4A6B', cap: '#46395A', ground: '#3A3350', tree: '#1F3B3C', trunk: '#35283A', wood: '#5A3E3A', rope: '#A89A9A' }
    : { sky: '#9FDCEB', wall: '#F3C79A', cap: '#DE9F66', ground: '#E3AE77', tree: '#4E9A4B', trunk: '#8A5A37', wood: '#9A5B2E', rope: '#FFF3DC' };
  return (
    <Svg width="100%" height="100%" viewBox="0 0 360 640" preserveAspectRatio="xMidYMax slice">
      <Rect x={-400} y={-600} width={1160} height={1240} fill={c.sky} />
      {night ? (
        <G>
          <Circle cx={280} cy={110} r={34} fill="#FFF3C4" />
          <Circle cx={266} cy={102} r={30} fill={c.sky} />
          {STARS.map(([x, y]) => <Circle key={x} cx={x} cy={y} r={2.4} fill="#FFF3C4" />)}
        </G>
      ) : (
        <G>
          <Circle cx={306} cy={258} r={36} fill="#FFD23F" />
          <G fill="#FFF">
            <Ellipse cx={70} cy={215} rx={34} ry={14} />
            <Ellipse cx={92} cy={206} rx={24} ry={16} />
          </G>
        </G>
      )}
      <Rect x={26} y={290} width={20} height={190} fill={c.trunk} />
      <G fill={c.tree}>
        <Circle cx={0} cy={292} r={54} />
        <Circle cx={56} cy={270} r={50} />
        <Circle cx={30} cy={320} r={46} />
      </G>
      <Rect x={-400} y={384} width={1160} height={120} fill={c.wall} />
      <Rect x={-400} y={376} width={1160} height={14} fill={c.cap} />
      <Rect x={-400} y={496} width={1160} height={160} fill={c.ground} />
      {/* Door with a pointed arch */}
      <Path d="M276 496 L276 430 Q276 408 304 396 Q332 408 332 430 L332 496 Z" fill={night ? '#2C4A57' : '#2F8F83'} />
      {/* Charpai */}
      <G>
        <Rect x={64} y={508} width={12} height={58} rx={4} fill={c.wood} />
        <Rect x={284} y={508} width={12} height={58} rx={4} fill={c.wood} />
        <Rect x={58} y={516} width={244} height={22} rx={8} fill={c.rope} />
        <Rect x={58} y={530} width={244} height={10} rx={5} fill={c.wood} />
      </G>
    </Svg>
  );
}

/** `night` runs from 0 (day) to 1. */
export function Courtyard({ night }: { night: Animated.Value }) {
  return (
    <>
      <Animated.View style={StyleSheet.absoluteFill}><Scene night={false} /></Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: night }]}><Scene night /></Animated.View>
    </>
  );
}
