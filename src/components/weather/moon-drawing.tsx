import Svg, { Circle, Defs, Ellipse, G, Path, RadialGradient, Stop } from 'react-native-svg';

// A moon drawn with SVG: a gray disc with soft "seas" and craters, and the part the sun
// doesn't light covered by a dark shadow.
// cycle: 0 = new, 0.25 = first quarter, 0.5 = full, 0.75 = last quarter.
// Seen from the northern hemisphere: lit on the right while waxing.

// Dark "seas" (maria) and craters, as fractions of the radius from the center.
// Loosely placed like the near side of the moon; not a map.
// Several overlapping, faint ellipses per sea, so they read as soft patches instead of shapes.
const MARIA = [
  { x: -0.3, y: -0.32, rx: 0.26, ry: 0.2, o: 0.1 },
  { x: -0.22, y: -0.26, rx: 0.18, ry: 0.14, o: 0.08 },
  { x: 0.1, y: -0.36, rx: 0.2, ry: 0.15, o: 0.09 },
  { x: 0.3, y: -0.08, rx: 0.17, ry: 0.22, o: 0.09 },
  { x: 0.24, y: 0.02, rx: 0.1, ry: 0.12, o: 0.06 },
  { x: -0.44, y: 0.1, rx: 0.2, ry: 0.28, o: 0.08 },
  { x: -0.38, y: 0.2, rx: 0.12, ry: 0.16, o: 0.06 },
  { x: 0.02, y: 0.1, rx: 0.16, ry: 0.12, o: 0.07 },
  { x: -0.12, y: 0.42, rx: 0.14, ry: 0.09, o: 0.06 },
];
const CRATERS = [
  { x: -0.05, y: 0.64, r: 0.06 },
  { x: 0.46, y: 0.4, r: 0.04 },
  { x: -0.56, y: -0.5, r: 0.035 },
  { x: 0.58, y: -0.44, r: 0.035 },
  { x: 0.26, y: 0.62, r: 0.03 },
  { x: -0.62, y: 0.46, r: 0.03 },
  { x: 0.72, y: 0.06, r: 0.025 },
];

// The dark part as a path: half the outline plus the terminator (the day/night line),
// which is half an ellipse of width r·|cos(2π·cycle)|.
function shadowPath(cx: number, cy: number, r: number, cycle: number): string {
  // The shadow of phase c has the same shape as the lit part of phase c + 0.5.
  const c = (cycle + 0.5) % 1;
  const top = `${cx} ${cy - r}`;
  const bottom = `${cx} ${cy + r}`;
  const rx = r * Math.abs(Math.cos(2 * Math.PI * c));
  const right = c < 0.5; // which half of the outline is covered
  const crescent = c < 0.25 || c > 0.75;
  const sweep = right ? (crescent ? 0 : 1) : crescent ? 1 : 0;
  return `M ${top} A ${r} ${r} 0 0 ${right ? 1 : 0} ${bottom} A ${rx} ${r} 0 0 ${sweep} ${top} Z`;
}

type MoonDrawingProps = {
  cycle: number;
  size: number;
  // South of the equator people face north to see the moon, so it appears turned upside
  // down: the lit side is on the left while waxing, and the seas are flipped too.
  southern?: boolean;
};

export function MoonDrawing({ cycle, size, southern = false }: MoonDrawingProps) {
  const r = size / 2 - 1;
  const c = size / 2;
  const nearlyFull = Math.abs(cycle - 0.5) < 0.02;
  const nearlyNew = cycle < 0.02 || cycle > 0.98;
  // A phase a little further from full has a slightly bigger shadow: used as a soft edge.
  const softCycle = cycle < 0.5 ? cycle - 0.015 : cycle + 0.015;

  return (
    // Turning the whole drawing 180° is exactly how the same moon looks from the other hemisphere.
    <Svg width={size} height={size} style={southern ? { transform: [{ rotate: '180deg' }] } : undefined}>
      <Defs>
        {/* Brighter in the middle, darker at the rim: makes the disc look round. */}
        <RadialGradient id="moonSurface" cx="45%" cy="40%" r="60%">
          <Stop offset="0" stopColor="#F2F1EC" />
          <Stop offset="0.7" stopColor="#CFCEC8" />
          <Stop offset="1" stopColor="#A9A8A3" />
        </RadialGradient>
      </Defs>

      <Circle cx={c} cy={c} r={r} fill="url(#moonSurface)" />
      <G>
        {MARIA.map((m, i) => (
          <Ellipse key={`m${i}`} cx={c + m.x * r} cy={c + m.y * r} rx={m.rx * r} ry={m.ry * r} fill="#55544F" opacity={m.o} />
        ))}
        {CRATERS.map((k, i) => (
          <Circle key={`k${i}`} cx={c + k.x * r} cy={c + k.y * r} r={k.r * r} fill="#7D7C77" opacity={0.25} />
        ))}
      </G>

      {/* The unlit part. Two layers: a slightly bigger, lighter one softens the terminator. */}
      {nearlyNew ? (
        <Circle cx={c} cy={c} r={r} fill="#0E1726" opacity={0.88} />
      ) : (
        !nearlyFull && (
          <>
            <Path d={shadowPath(c, c, r, (softCycle + 1) % 1)} fill="#0E1726" opacity={0.35} />
            <Path d={shadowPath(c, c, r, cycle)} fill="#0E1726" opacity={0.82} />
          </>
        )
      )}
    </Svg>
  );
}
