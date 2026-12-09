import { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { colors } from '@/src/theme';
import { Flame, Lbl, OUT, type P, ST, Steps, Thermo, type VP, WOOD, WOOD_DARK, clamp, eseg, lerp, lerpColor, phaseOf } from './kit';

/* FIRE TRIANGLE: each side lights up; removing one kills the flame. */
export function FireTriangle({ t }: VP) {
  const T = t % 9;
  // which side is removed: 0 heat, 1 fuel, 2 oxygen, -1 none
  const windows: [number, number, number][] = [
    [1.5, 3.2, 0],
    [4, 5.7, 1],
    [6.5, 8.2, 2],
  ];
  const away = [0, 0, 0];
  for (const [a, b, i] of windows) away[i] = eseg(T, a, a + 0.4) * (1 - eseg(T, b - 0.4, b));
  const alive = 1 - Math.max(...away);
  const top: P = [100, 12];
  const L: P = [34, 122];
  const R: P = [166, 122];
  const sides: { a: P; b: P; label: string; color: string; n: P }[] = [
    { a: L, b: top, label: 'HEAT', color: colors.red, n: [-0.86, -0.5] },
    { a: L, b: R, label: 'FUEL', color: WOOD, n: [0, 1] },
    { a: top, b: R, label: 'OXYGEN', color: colors.blue, n: [0.86, -0.5] },
  ];
  const removed = away.findIndex((v) => v > 0.5);
  return (
    <G>
      {sides.map((s, i) => {
        const off = away[i] * 16;
        const dx = s.n[0] * off;
        const dy = s.n[1] * off;
        const col = lerpColor(s.color, '#3C4A57', away[i]);
        const mx = (s.a[0] + s.b[0]) / 2 + dx + s.n[0] * 14;
        const my = (s.a[1] + s.b[1]) / 2 + dy + s.n[1] * 14;
        return (
          <G key={s.label}>
            <Path d={`M${s.a[0] + dx} ${s.a[1] + dy} L${s.b[0] + dx} ${s.b[1] + dy}`} stroke={OUT} strokeWidth={13} strokeLinecap="round" />
            <Path d={`M${s.a[0] + dx} ${s.a[1] + dy} L${s.b[0] + dx} ${s.b[1] + dy}`} stroke={col} strokeWidth={8} strokeLinecap="round" />
            <Lbl x={mx} y={my} text={s.label} color={away[i] > 0.5 ? colors.textMute : s.color === WOOD ? colors.gold : s.color} size={8} />
          </G>
        );
      })}
      <Ellipse cx={100} cy={104} rx={22} ry={5} fill={WOOD_DARK} stroke={OUT} strokeWidth={2} />
      <Flame x={100} y={102} s={1.5 * alive} t={t} />
      {alive < 0.4 && <Path d={`M100 ${92 - (1 - alive) * 10} q-6 -8 0 -16 q6 -8 0 -16`} stroke="rgba(180,190,200,0.6)" strokeWidth={4} fill="none" strokeLinecap="round" />}
      {removed >= 0 && <Lbl x={100} y={140} text="ONE GONE = FIRE OUT" color={colors.red} size={8} />}
      {removed < 0 && <Lbl x={100} y={140} text="ALL THREE = FIRE" color={colors.green} size={8} />}
    </G>
  );
}

function Stick({ x1, y1, x2, y2, k = 1, w = 6 }: { x1: number; y1: number; x2: number; y2: number; k?: number; w?: number }) {
  if (k <= 0) return null;
  const xe = lerp(x1, x2, k);
  const ye = lerp(y1, y2, k);
  return (
    <G>
      <Path d={`M${x1} ${y1} L${xe} ${ye}`} stroke={OUT} strokeWidth={w + 3} strokeLinecap="round" />
      <Path d={`M${x1} ${y1} L${xe} ${ye}`} stroke={WOOD} strokeWidth={w} strokeLinecap="round" />
    </G>
  );
}

/* LAY STYLES: teepee vs log cabin assembling, then burning. */
export function FireLays({ t }: VP) {
  const T = t % 8;
  const burn = eseg(T, 4, 4.8) * (1 - eseg(T, 7.5, 8));
  const tee = [0, 1, 2, 3, 4].map((i) => eseg(T, 0.3 + i * 0.45, 0.7 + i * 0.45));
  const cab = [0, 1, 2, 3].map((i) => eseg(T, 0.4 + i * 0.7, 0.9 + i * 0.7));
  const gx = 50;
  const cx = 150;
  const base = 118;
  const teeFeet = [-22, -12, 0, 12, 22];
  return (
    <G>
      <Rect x={0} y={base} width={200} height={32} fill="#2E3944" />
      {/* tinder beds */}
      <Ellipse cx={gx} cy={base - 2} rx={12} ry={4} fill={colors.gold} stroke={OUT} strokeWidth={1.5} />
      <Ellipse cx={cx} cy={base - 2} rx={12} ry={4} fill={colors.gold} stroke={OUT} strokeWidth={1.5} />
      {/* teepee */}
      {teeFeet.map((f, i) => (
        <Stick key={i} x1={gx + f} y1={base} x2={gx - f * 0.15} y2={base - 56} k={tee[i]} w={4.5} />
      ))}
      <Flame x={gx} y={base - 4} s={burn * 2.1} t={t} />
      {/* log cabin: alternating layers */}
      {cab.map((k, i) => {
        const y = base - 6 - i * 10;
        const off = (1 - k) * -30;
        return i % 2 === 0 ? (
          <G key={i} opacity={k > 0 ? 1 : 0}>
            <Stick x1={cx - 24} y1={y + off} x2={cx + 24} y2={y + off} w={7} />
          </G>
        ) : (
          <G key={i} opacity={k > 0 ? 1 : 0}>
            <Circle cx={cx - 18} cy={y + off} r={5} fill={WOOD} {...ST} strokeWidth={2} />
            <Circle cx={cx + 18} cy={y + off} r={5} fill={WOOD} {...ST} strokeWidth={2} />
          </G>
        );
      })}
      <Flame x={cx} y={base - 6} s={burn * 1.1} t={t} phase={2} />
      {burn > 0.3 && [0, 1, 2].map((i) => <Circle key={i} cx={cx - 10 + i * 10} cy={base - 3} r={3.5} fill={lerpColor('#5A2A1A', '#FF7A1A', 0.6 + 0.4 * Math.sin(t * 4 + i))} />)}
      <Lbl x={gx} y={14} text="TEEPEE" color={colors.orange} size={9} />
      <Lbl x={gx} y={30} text="fast flame" size={7} />
      <Lbl x={cx} y={14} text="LOG CABIN" color={colors.orange} size={9} />
      <Lbl x={cx} y={30} text="long burn" size={7} />
      <Lbl x={100} y={138} text="gaps = air" color={colors.blue} size={7} />
    </G>
  );
}

/* PUT IT OUT: drown, stir, drown; temperature falls to cold. */
export function FireOut({ t }: VP) {
  const T = t % 10;
  const ends = [2.2, 4.4, 6.6, 10];
  const step = phaseOf(T, ends);
  const heat = 1 - eseg(T, 0.8, 2.2) * 0.45 - eseg(T, 2.6, 4.4) * 0.2 - eseg(T, 4.8, 6.6) * 0.35;
  const pouring = (T > 0.3 && T < 2.2) || (T > 4.6 && T < 6.6);
  const stirring = T > 2.4 && T < 4.4;
  const cold = T > 6.8;
  return (
    <G>
      <Rect x={0} y={120} width={200} height={30} fill="#2E3944" />
      {/* fire ring */}
      {[-36, -24, -12, 0, 12, 24, 36].map((dx) => (
        <Ellipse key={dx} cx={84 + dx} cy={122} rx={7} ry={5} fill="#6B7885" stroke={OUT} strokeWidth={1.5} />
      ))}
      {[-22, -10, 2, 14, 24].map((dx, i) => (
        <Circle key={i} cx={82 + dx} cy={116 - (i % 2) * 3} r={6} fill={lerpColor('#3A3F45', '#FF7A1A', clamp(heat * (0.7 + 0.3 * Math.sin(t * 4 + i))))} stroke={OUT} strokeWidth={1.5} />
      ))}
      <Flame x={84} y={112} s={clamp((heat - 0.55) * 2.6)} t={t} />
      {heat < 0.7 && !cold && [0, 1].map((i) => {
        const k = (t * 0.6 + i * 0.5) % 1;
        return <Path key={i} d={`M${76 + i * 16} ${108 - k * 30} q-5 -5 0 -10 q5 -5 0 -10`} stroke={`rgba(200,210,220,${(1 - k) * 0.6})`} strokeWidth={3} fill="none" />;
      })}
      {/* bucket + water */}
      {pouring && (
        <G>
          <G transform="rotate(-35 60 40)">
            <Path d="M44 30 L76 30 L72 56 L48 56 Z" fill={colors.steel} {...ST} />
            <Path d="M44 30 Q60 18 76 30" stroke={OUT} strokeWidth={2} fill="none" />
          </G>
          {[0, 1, 2, 3, 4].map((i) => {
            const k = (t * 2.2 + i / 5) % 1;
            return <Circle key={i} cx={78 + Math.sin(i * 2) * 4} cy={52 + k * 58} r={3} fill={colors.blue} stroke={OUT} strokeWidth={1} />;
          })}
        </G>
      )}
      {stirring && (
        <G transform={`rotate(${Math.sin(t * 6) * 22} 84 116)`}>
          <Path d="M84 116 L110 48" stroke={OUT} strokeWidth={7} strokeLinecap="round" />
          <Path d="M84 116 L110 48" stroke={WOOD} strokeWidth={4} strokeLinecap="round" />
        </G>
      )}
      {cold && (
        <G transform={`translate(0 ${-Math.abs(Math.sin(t * 3)) * 4})`}>
          <Path d="M70 98 q-4 -16 6 -18 h18 q8 0 6 8 l-4 10 Z" fill="#F2C9A0" {...ST} strokeWidth={2} />
          <Lbl x={86} y={72} text="cold to touch" color={colors.green} size={8} />
        </G>
      )}
      <Thermo x={172} y={44} h={62} v={heat} color={lerpColor('#3A9EE8', '#F0524F', heat)} />
      <Lbl x={172} y={34} text={cold ? 'COLD' : 'HOT'} color={cold ? colors.blue : colors.red} size={7} />
      <Steps labels={['Drown', 'Stir', 'Drown', 'Feel']} active={step} x={8} y={6} w={44} color={colors.blue} />
    </G>
  );
}

export const campVisuals = { fireTriangle: FireTriangle, fireLays: FireLays, fireOut: FireOut };
