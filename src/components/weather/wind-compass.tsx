import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Text as SvgText } from 'react-native-svg';

type Props = {
  size: number;
  fromDegrees: number; // where the wind comes FROM: 0 = north, 90 = east
  speed: number; // km/h, shown in the middle
};

const RING = 'rgba(255, 255, 255, 0.55)'; // a light band, like frosted glass
const LABEL_DARK = '#14213D'; // letters printed on the band
const NORTH = '#E5484D';

const DIRECTIONS = [
  { label: 'N', deg: 0, main: true },
  { label: 'NE', deg: 45, main: false },
  { label: 'E', deg: 90, main: true },
  { label: 'SE', deg: 135, main: false },
  { label: 'S', deg: 180, main: true },
  { label: 'SW', deg: 225, main: false },
  { label: 'W', deg: 270, main: true },
  { label: 'NW', deg: 315, main: false },
];

// A compass dial: a thick light ring with the 8 directions written along it (N in red),
// a white arrowhead just inside the ring pointing where the wind blows TO, and the speed in the middle.
export function WindCompass({ size, fromDegrees, speed }: Props) {
  const c = size / 2;
  const band = size * 0.11; // thickness of the ring
  const r = size / 2 - band / 2 - 1; // middle of the band
  const toDegrees = fromDegrees + 180;

  // Point at a given angle (0 = up, clockwise) and distance from the center.
  const point = (degrees: number, distance: number) => {
    const rad = (degrees * Math.PI) / 180;
    return { x: c + distance * Math.sin(rad), y: c - distance * Math.cos(rad) };
  };

  // Arrowhead just inside the band, its tip touching the band's inner edge.
  const inner = r - band / 2;
  const tip = point(toDegrees, inner - 1);
  const back = inner - size * 0.13;
  const left = point(toDegrees - 9, back);
  const right = point(toDegrees + 9, back);
  const notch = point(toDegrees, back + size * 0.035); // a small notch makes it read as an arrow

  return (
    <View
      style={{ width: size, height: size }}
      accessible
      accessibilityLabel={`Wind ${Math.round(speed)} kilometres per hour, from ${Math.round(fromDegrees)} degrees`}>
      <Svg width={size} height={size}>
        <Circle cx={c} cy={c} r={r} stroke={RING} strokeWidth={band} fill="none" />

        {/* Each label sits on the band, turned to follow the circle (like letters on a dial). */}
        {DIRECTIONS.map(({ label, deg, main }) => {
          const p = point(deg, r);
          const fontSize = band * (main ? 0.78 : 0.6);
          return (
            <SvgText
              key={label}
              x={p.x}
              y={p.y + fontSize * 0.36}
              fill={label === 'N' ? NORTH : LABEL_DARK}
              fontSize={fontSize}
              fontWeight={main ? '800' : '600'}
              textAnchor="middle"
              transform={`rotate(${deg} ${p.x} ${p.y})`}>
              {label}
            </SvgText>
          );
        })}

        <Path
          d={`M ${tip.x} ${tip.y} L ${left.x} ${left.y} L ${notch.x} ${notch.y} L ${right.x} ${right.y} Z`}
          fill="#FFFFFF"
        />
      </Svg>

      {/* Speed in the middle, as regular text so it uses the app's font. */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <View style={styles.center}>
          <Text style={[styles.speed, { fontSize: size * 0.17, lineHeight: size * 0.2 }]}>{Math.round(speed)}</Text>
          <Text style={[styles.unit, { fontSize: size * 0.14, lineHeight: size * 0.17 }]}>km/h</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  speed: {
    color: '#FFFFFF',
    fontWeight: 600,
  },
  unit: {
    color: '#FFFFFF',
    fontWeight: 500,
  },
});
