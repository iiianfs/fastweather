import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Text as SvgText } from 'react-native-svg';

type Props = {
  size: number;
  fromDegrees: number; // where the wind comes FROM: 0 = north, 90 = east
  speed: number; // km/h, shown in the middle
};

const LINE = 'rgba(255, 255, 255, 0.28)'; // same soft white as the cards' borders and tracks

// A minimal compass in the app's style: a thin ring, a small N, the speed in the middle,
// and just the tip of an arrow sitting on the ring, pointing where the wind blows TO.
export function WindCompass({ size, fromDegrees, speed }: Props) {
  const c = size / 2;
  const tipSize = Math.max(7, size * 0.09); // how long the tip is
  const r = size / 2 - tipSize - 1; // leave room outside the ring for the tip
  const toDegrees = fromDegrees + 180;

  // Point at a given angle (0 = up, clockwise) and distance from the center.
  const point = (degrees: number, distance: number) => {
    const rad = (degrees * Math.PI) / 180;
    return { x: c + distance * Math.sin(rad), y: c - distance * Math.cos(rad) };
  };

  // A small solid triangle straddling the ring, pointing outward.
  const tip = point(toDegrees, r + tipSize);
  const baseLeft = point(toDegrees - 9, r - tipSize * 0.35);
  const baseRight = point(toDegrees + 9, r - tipSize * 0.35);
  const north = point(0, r - 9);

  return (
    <View
      style={{ width: size, height: size }}
      accessible
      accessibilityLabel={`Wind ${Math.round(speed)} kilometres per hour, from ${Math.round(fromDegrees)} degrees`}>
      <Svg width={size} height={size}>
        <Circle cx={c} cy={c} r={r} stroke={LINE} strokeWidth={1} fill="none" />
        <SvgText x={north.x} y={north.y + 3.5} fill="rgba(255, 255, 255, 0.6)" fontSize={10} fontWeight="600" textAnchor="middle">
          N
        </SvgText>
        <Path
          d={`M ${tip.x} ${tip.y} L ${baseLeft.x} ${baseLeft.y} L ${baseRight.x} ${baseRight.y} Z`}
          fill="#FFFFFF"
          stroke="#FFFFFF"
          strokeWidth={1}
          strokeLinejoin="round"
        />
      </Svg>

      {/* Speed in the middle, as regular text so it uses the app's font. */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <View style={styles.center}>
          <Text style={styles.speed}>{Math.round(speed)}</Text>
          <Text style={styles.unit}>km/h</Text>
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
    fontSize: 20,
    lineHeight: 22,
    fontWeight: 500,
  },
  unit: {
    color: 'rgba(255, 255, 255, 0.72)',
    fontSize: 10,
    lineHeight: 12,
    fontWeight: 500,
  },
});
