import { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { colors } from '@/src/theme';
import {
  Arrow,
  Check,
  Cross,
  Ground,
  Lbl,
  OUT,
  type P,
  Rope,
  ST,
  STEEL,
  Steps,
  type VP,
  WOOD,
  WOOD_DARK,
  clamp,
  ease,
  eseg,
  lerp,
  phaseOf,
  seg,
  slicePts,
  spline,
} from './kit';

/* ------------------------------------------------------------------ */
/* BOWLINE                                                              */
/* ------------------------------------------------------------------ */

// Waypoints from the standing end (top) to the tail, in knot space.
const BW: P[] = [
  [96, -16], [98, 30], [101, 50], [108, 64], [121, 76], [123, 94], [110, 106], [93, 103], [85, 88], // 0-8  standing + hole first half
  [91, 72], [106, 64], [121, 56], [137, 60], [147, 80], [148, 112], [138, 148], [116, 172], [90, 176], [64, 162], [54, 140], [64, 124], [84, 124], // 8-21 crossing + big loop
  [99, 116], [103, 104], [102, 92], // 21-24 up, under the hole's bottom edge
  [98, 76], [90, 60], [84, 46], // 24-27 up and out over the crossing
  [88, 32], [99, 24], [111, 29], [116, 40], // 27-31 around behind the tree
  [114, 54], [111, 68], [111, 82], [111, 94], // 31-35 down the hole
  [111, 108], [113, 124], // 35-37 under the bottom edge, tail
];
const BN = 6;
const BP = spline(BW, BN);
const S = (k: number) => k * BN;
type SegKey = 'H1' | 'H2' | 'U1' | 'U2' | 'B' | 'D1' | 'D2';
const BSEG: Record<SegKey, [number, number]> = { H1: [0, 8], H2: [8, 21], U1: [21, 24], U2: [24, 27], B: [27, 31], D1: [31, 35], D2: [35, 37] };
// Draw order = over/under. Behind-the-tree first, under-the-edge pieces next, then the hole, then the over pieces.
const BORDER: SegKey[] = ['B', 'U1', 'D2', 'H1', 'H2', 'U2', 'D1'];
const KC: P = [104, 72];

function tighten(pts: P[], k: number): P[] {
  if (k <= 0) return pts;
  return pts.map(([x, y]) => {
    const d = Math.hypot(x - KC[0], y - KC[1]);
    const w = clamp(1 - d / 58) * 0.14 * k;
    return [x + (KC[0] - x) * w, y + (KC[1] - y) * w];
  });
}

function BowlineRope({ upto, tight }: { upto: number; tight: number }) {
  const pts = tighten(BP, tight);
  return (
    <G>
      {BORDER.map((key) => {
        const [a, b] = BSEG[key];
        const part = slicePts(pts, S(a), S(b), upto);
        return <Rope key={key} pts={part} w={7} endCap={key === 'D2' && upto >= S(37)} />;
      })}
    </G>
  );
}

function tipOf(upto: number, tight: number): P {
  const pts = tighten(BP, tight);
  const i = Math.min(Math.floor(upto), pts.length - 1);
  return pts[i];
}

function Rabbit({ x, y }: { x: number; y: number }) {
  return (
    <G transform={`translate(${x} ${y})`}>
      <Ellipse cx={-3} cy={-11} rx={2} ry={5} fill="#FFFFFF" stroke={OUT} strokeWidth={1.4} transform="rotate(-12 -3 -11)" />
      <Ellipse cx={3} cy={-11} rx={2} ry={5} fill="#FFFFFF" stroke={OUT} strokeWidth={1.4} transform="rotate(12 3 -11)" />
      <Circle cx={0} cy={-3} r={5} fill="#FFFFFF" stroke={OUT} strokeWidth={1.4} />
      <Circle cx={-1.8} cy={-4} r={0.9} fill={OUT} />
      <Circle cx={1.8} cy={-4} r={0.9} fill={OUT} />
      <Circle cx={0} cy={-2} r={0.9} fill="#F48FB1" />
    </G>
  );
}

const KNOT_T = 'translate(-22 -8) scale(0.86)';

export function Bowline({ t }: VP) {
  const T = t % 10;
  const ends = [2.4, 3.8, 5.2, 6.6, 10];
  const step = phaseOf(T, ends);
  let upto: number;
  if (T < 2.4) upto = lerp(0, S(21), ease(seg(T, 0, 2.4)));
  else if (T < 3.8) upto = lerp(S(21), S(27), eseg(T, 2.4, 3.6));
  else if (T < 5.2) upto = lerp(S(27), S(31), eseg(T, 3.8, 5.0));
  else upto = lerp(S(31), S(37), eseg(T, 5.2, 6.4));
  const tight = eseg(T, 6.7, 7.8);
  const tip = tipOf(upto, tight);
  const showRabbit = T > 2.4 && T < 6.6;
  return (
    <G>
      <G transform={KNOT_T}>
        <BowlineRope upto={upto} tight={tight} />
        {showRabbit && <Rabbit x={tip[0]} y={tip[1]} />}
        {step === 0 && T > 1 && <Lbl x={140} y={84} text="hole" color={colors.gold} />}
        {step === 2 && <Lbl x={60} y={22} text="tree" color={colors.green} />}
      </G>
      {tight > 0.5 && <Arrow x1={74} y1={30} x2={74} y2={8} color={colors.green} />}
      {tight > 0.5 && <Lbl x={92} y={14} text="pull" color={colors.green} size={7} />}
      <Steps labels={['Hole', 'Up', 'Around', 'Down', 'Set']} active={step} x={134} y={26} vertical w={58} />
    </G>
  );
}

/** Finished bowline holding a post: tension pulses, loop size never changes. */
export function BowlineHold({ t }: VP) {
  const pull = 0.5 + 0.5 * Math.sin(t * 2.4);
  const dy = -pull * 3;
  return (
    <G>
      <G transform={`translate(0 ${dy})`}>
        <G transform={KNOT_T}>
          <BowlineRope upto={1e9} tight={1} />
        </G>
        <Arrow x1={74} y1={30} x2={74} y2={10 - pull * 4} color={colors.green} />
      </G>
      <Circle cx={64} cy={128 + dy} r={8} fill={WOOD} {...ST} />
      <Circle cx={64} cy={128 + dy} r={3.5} fill={WOOD_DARK} />
      <Lbl x={152} y={48} text="FIXED LOOP" color={colors.green} size={9} />
      <Lbl x={152} y={72} text="won't slip" />
      <Lbl x={152} y={92} text="unties easy" />
    </G>
  );
}

/** Finished bowline with the three inspection points highlighted in turn. */
export function BowlineCheck({ t }: VP) {
  const T = t % 6;
  const k = phaseOf(T, [2, 4, 6]);
  // in knot space
  const spots: { p: P; label: string }[] = [
    { p: [100, 150], label: 'Clean loop' },
    { p: [100, 40], label: 'Neat collar' },
    { p: [113, 120], label: 'Long tail' },
  ];
  return (
    <G>
      <G transform={KNOT_T}>
        <BowlineRope upto={1e9} tight={1} />
        {spots.map((s, i) =>
          i === k ? <Circle key={i} cx={s.p[0]} cy={s.p[1]} r={14 + Math.sin(t * 6) * 2} fill="none" stroke={colors.gold} strokeWidth={3} strokeDasharray="5 3" /> : null,
        )}
      </G>
      {spots.map((s, i) => (
        <G key={s.label}>
          <Rect x={128} y={34 + i * 26} width={66} height={20} rx={10} fill={i === k ? colors.gold : '#1B2229'} stroke={i <= k ? OUT : '#3C4A57'} strokeWidth={1.5} />
          <Check x={140} y={44 + i * 26} r={6} on={i <= k} />
          <Lbl x={170} y={44 + i * 26} text={s.label} bg="transparent" color={i === k ? OUT : colors.textDim} size={6.5} />
        </G>
      ))}
    </G>
  );
}

/* ------------------------------------------------------------------ */
/* CLOVE HITCH                                                          */
/* ------------------------------------------------------------------ */

const CW: P[] = [
  [2, 100], [50, 98], [86, 92], [100, 87], [114, 82], [121, 74], // 0-5 standing, across the front, round the right edge
  [100, 64], [80, 58], // 5-8 behind the post
  [86, 54], [100, 80], [114, 106], [121, 113], // 8-11 the rider, diagonally over
  [100, 114], [80, 110], // 11-14 behind again
  [86, 104], [100, 98], [114, 93], [150, 92], [196, 95], // 14-18 working end tucked under the rider
];
const CN = 7;
const CP = spline(CW, CN);
const CSEG: Record<'S' | 'B1' | 'R' | 'B2' | 'W', [number, number]> = { S: [0, 5], B1: [5, 8], R: [8, 11], B2: [11, 14], W: [14, 18] };

export function CloveHitch({ t }: VP) {
  const T = t % 8;
  const upto = lerp(0, CP.length - 1, ease(seg(T, 0.2, 5)));
  const cinch = eseg(T, 5.2, 6) * (1 - eseg(T, 7.4, 8));
  const wp = upto / CN;
  const step = wp < 8 ? 0 : wp < 11 ? 1 : wp < 14 ? 2 : 3;
  const part = (k: keyof typeof CSEG, endCap?: boolean) => <Rope pts={slicePts(CP, CSEG[k][0] * CN, CSEG[k][1] * CN, upto)} w={8} startCap={k === 'S'} endCap={endCap} />;
  return (
    <G>
      {part('B1')}
      {part('B2')}
      <Rect x={86} y={6} width={28} height={124} rx={4} fill={WOOD} {...ST} />
      <Path d="M94 14 v108 M106 20 v100" stroke={WOOD_DARK} strokeWidth={1.5} />
      {part('S')}
      {part('W', upto >= CP.length - 1)}
      {part('R')}
      {cinch > 0 && (
        <G>
          <Arrow x1={30} y1={112 - 0} x2={30 - 18 * cinch} y2={112} color={colors.green} />
          <Arrow x1={170} y1={108} x2={170 + 18 * cinch} y2={108} color={colors.green} />
        </G>
      )}
      {T > 5.2 && <Lbl x={100} y={40} text="X on front" color={colors.gold} />}
      <Steps labels={['Wrap', 'Cross', 'Wrap', 'Tuck']} active={T > 5.2 ? 4 : step} x={12} y={132} w={41} />
    </G>
  );
}

/* ------------------------------------------------------------------ */
/* TAUT-LINE HITCH                                                      */
/* ------------------------------------------------------------------ */

function quad(a: P, c: P, b: P, s: number): P {
  const u = 1 - s;
  return [u * u * a[0] + 2 * u * s * c[0] + s * s * b[0], u * u * a[1] + 2 * u * s * c[1] + s * s * b[1]];
}

export function TautLine({ t }: VP) {
  const T = t % 7;
  const slide = eseg(T, 1.2, 3.4) * (1 - eseg(T, 6.2, 7));
  const tension = slide;
  const A: P = [26, 40];
  const B: P = [172, 124];
  const sag = (1 - tension) * 26;
  const C: P = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2 + sag];
  const line = Array.from({ length: 41 }, (_, i) => quad(A, C, B, i / 40));
  const hs = lerp(0.74, 0.5, slide); // hitch position along the line (0 = tent, 1 = stake)
  const K = quad(A, C, B, hs);
  const K2 = quad(A, C, B, hs + 0.01);
  const ux = (K2[0] - K[0]) / Math.hypot(K2[0] - K[0], K2[1] - K[1]);
  const uy = (K2[1] - K[1]) / Math.hypot(K2[0] - K[0], K2[1] - K[1]);
  const nx = -uy;
  const ny = ux;
  // return strand from stake back up to the hitch, offset to one side
  const ret: P[] = Array.from({ length: 21 }, (_, i) => {
    const s = lerp(1, hs + 0.06, i / 20);
    const p = quad(A, C, B, s);
    return [p[0] + nx * 5, p[1] + ny * 5];
  });
  const coil = (d: number, front: boolean, key: string) => {
    const cx = K[0] + ux * d;
    const cy = K[1] + uy * d;
    const p1: P = [cx - nx * 8 - ux * 2, cy - ny * 8 - uy * 2];
    const p2: P = [cx + nx * 10 + ux * 2, cy + ny * 10 + uy * 2];
    return front ? (
      <Rope key={key} pts={[p1, [cx, cy], p2]} w={5} color={colors.gold} shade={colors.goldShadow} />
    ) : (
      <Rope key={key} pts={[[p1[0] + ux * 3, p1[1] + uy * 3], [p2[0] - ux * 1, p2[1] - uy * 1]]} w={5} color={colors.goldShadow} shade={colors.goldShadow} />
    );
  };
  const coils = [6, 12, -9];
  const tail: P[] = [
    [K[0] - ux * 9 + nx * 10, K[1] - uy * 9 + ny * 10],
    [K[0] - ux * 16 + nx * 16, K[1] - uy * 16 + ny * 18],
  ];
  return (
    <G>
      <Ground y={128} />
      {/* tent */}
      <Path d={`M0 128 Q${12 + tension * 6} ${90 - tension * 6} ${A[0]} ${A[1]} L${A[0]} 128 Z`} fill={colors.green} {...ST} />
      <Path d={`M${A[0]} ${A[1] - 4} V128`} stroke={OUT} strokeWidth={4} />
      <Rope pts={line} w={4} color={colors.gold} shade={colors.goldShadow} />
      {coils.map((d, i) => coil(d, false, `b${i}`))}
      <Rope pts={ret} w={4} color={colors.gold} shade={colors.goldShadow} />
      <Rope pts={line.slice(Math.floor(hs * 40) - 3, Math.floor(hs * 40) + 4)} w={4} color={colors.gold} shade={colors.goldShadow} />
      {coils.map((d, i) => coil(d, true, `f${i}`))}
      <Rope pts={tail} w={4} color={colors.gold} shade={colors.goldShadow} endCap />
      {/* stake */}
      <Path d={`M${B[0]} ${B[1] - 6} L${B[0] + 4} 140`} stroke={OUT} strokeWidth={7} strokeLinecap="round" />
      <Path d={`M${B[0]} ${B[1] - 6} L${B[0] + 4} 140`} stroke={STEEL} strokeWidth={3.5} strokeLinecap="round" />
      <Lbl x={K[0] + 30} y={K[1] + 2} text="2 in" color={colors.gold} size={7} />
      <Lbl x={K[0] - 30} y={K[1] - 16} text="1 out" color={colors.gold} size={7} />
      {T > 1.2 && T < 3.6 && <Arrow x1={K[0] - ux * 4 - nx * 16} y1={K[1] - uy * 4 - ny * 16} x2={K[0] - ux * 26 - nx * 16} y2={K[1] - uy * 26 - ny * 16} color={colors.green} />}
      <Lbl x={150} y={18} text={tension > 0.9 ? 'TAUT · HOLDS' : T > 1.2 ? 'SLIDE UP' : 'SAGGING'} color={tension > 0.9 ? colors.green : colors.text} size={9} />
    </G>
  );
}

/* ------------------------------------------------------------------ */
/* WHEN NOT TO                                                          */
/* ------------------------------------------------------------------ */

export function RatedGear({ t }: VP) {
  const T = t % 6;
  const rated = T > 3;
  const swing = Math.sin(t * 2) * 3;
  return (
    <G>
      {/* camp side */}
      <Rect x={6} y={10} width={88} height={130} rx={10} fill="#1B2229" stroke="#2E3944" strokeWidth={2} />
      <Path d="M18 118 L44 64 L70 118 Z" fill={colors.green} {...ST} />
      <Path d="M44 64 L44 118" stroke={OUT} strokeWidth={2} />
      <Path d="M44 64 Q64 82 84 116" stroke={colors.gold} strokeWidth={2.5} fill="none" />
      <Path d="M84 110 l2 12" stroke={STEEL} strokeWidth={3} strokeLinecap="round" />
      <Check x={50} y={34} r={10} />
      <Lbl x={50} y={130} text="CAMP JOB" color={colors.green} size={7} />
      {/* life-safety side */}
      <Rect x={106} y={10} width={88} height={130} rx={10} fill="#1B2229" stroke="#2E3944" strokeWidth={2} />
      <Path d="M114 22 h72" stroke={STEEL} strokeWidth={5} strokeLinecap="round" />
      <G transform={`rotate(${swing} 150 22)`}>
        {rated ? (
          <G>
            <Path d="M150 22 v16" stroke={colors.blue} strokeWidth={4} />
            <Rect x={143} y={36} width={14} height={20} rx={7} fill="none" stroke={OUT} strokeWidth={6} />
            <Rect x={143} y={36} width={14} height={20} rx={7} fill="none" stroke={colors.gold} strokeWidth={3} />
            <Path d="M150 56 v18" stroke={colors.blue} strokeWidth={4} />
          </G>
        ) : (
          <Path d="M150 22 v52" stroke={colors.gold} strokeWidth={3} />
        )}
        <Circle cx={150} cy={82} r={7} fill="#F2C9A0" {...ST} strokeWidth={2} />
        <Path d="M150 89 v20 M150 96 l-9 6 M150 96 l9 6 M150 109 l-7 12 M150 109 l7 12" stroke={OUT} strokeWidth={3.5} strokeLinecap="round" />
      </G>
      {rated ? <Check x={180} y={60} r={10} /> : <Cross x={180} y={60} r={10} />}
      <Lbl x={150} y={130} text={rated ? 'RATED GEAR' : 'CAMP KNOT'} color={rated ? colors.green : colors.red} size={7} />
    </G>
  );
}

export const knotVisuals = { bowline: Bowline, bowlineHold: BowlineHold, bowlineCheck: BowlineCheck, cloveHitch: CloveHitch, tautLine: TautLine, ratedGear: RatedGear };
