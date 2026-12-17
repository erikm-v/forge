import type { ComponentType } from 'react';
import { Circle, Ellipse, G, Line, Path, Rect } from 'react-native-svg';
import { colors } from '@/src/theme';
import { Arrow, Check, Cross, Lbl, OUT, STEEL, SpinArrow, Steps, Txt, type VP, clamp, eseg, lerp, phaseOf, seg } from './kit';

/* Home Fixes, units hf-1 (shutoffs), hf-2 (breakers), hf-3 (clogs). 200 x 150 viewBox, driven by t. */

const WATER = '#3A9EE8';
const PIPE = '#B87333';
const BRASS = '#C9A24A';
const PORC = '#E9EEF2';
const RUBBER = '#C8312E';
const GUNK = '#6A4A2A';

function PipeL({ d, w = 5, color = PIPE }: { d: string; w?: number; color?: string }) {
  return (
    <G>
      <Path d={d} stroke={OUT} strokeWidth={w + 2.5} fill="none" strokeLinejoin="round" strokeLinecap="round" />
      <Path d={d} stroke={color} strokeWidth={w} fill="none" strokeLinejoin="round" strokeLinecap="round" />
    </G>
  );
}
function Flow({ d, t, on }: { d: string; t: number; on: boolean }) {
  if (!on) return null;
  return <Path d={d} stroke="#CDEBFF" strokeWidth={1.4} strokeDasharray="3 5" strokeDashoffset={-t * 22} fill="none" />;
}
function Wheel({ x, y, r, rot, color = colors.red }: { x: number; y: number; r: number; rot: number; color?: string }) {
  return (
    <G>
      <Circle cx={x} cy={y} r={r} fill="none" stroke={OUT} strokeWidth={r * 0.32 + 2} />
      <Circle cx={x} cy={y} r={r} fill="none" stroke={color} strokeWidth={r * 0.32} />
      {[0, 1, 2, 3, 4].map((k) => {
        const a = rot + (k * Math.PI * 2) / 5;
        return <Line key={k} x1={x} y1={y} x2={x + Math.cos(a) * r} y2={y + Math.sin(a) * r} stroke={color} strokeWidth={r * 0.18} strokeLinecap="round" />;
      })}
      <Circle cx={x} cy={y} r={r * 0.25} fill={BRASS} stroke={OUT} strokeWidth={1.5} />
    </G>
  );
}
function Lever({ x, y, len, a, color = colors.red }: { x: number; y: number; len: number; a: number; color?: string }) {
  const tx = x + Math.cos(a) * len;
  const ty = y + Math.sin(a) * len;
  return (
    <G>
      <Line x1={x} y1={y} x2={tx} y2={ty} stroke={OUT} strokeWidth={8} strokeLinecap="round" />
      <Line x1={x} y1={y} x2={tx} y2={ty} stroke={color} strokeWidth={5} strokeLinecap="round" />
      <Circle cx={x} cy={y} r={4} fill={BRASS} stroke={OUT} strokeWidth={1.5} />
    </G>
  );
}
function Drops({ x, y, t, k = 1, n = 6, spread = 1 }: { x: number; y: number; t: number; k?: number; n?: number; spread?: number }) {
  if (k <= 0.02) return null;
  return (
    <G>
      {Array.from({ length: n }, (_, i) => {
        const ph = (t * 2 + i / n) % 1;
        const a = -2.6 + (i / n) * 2.2 * spread;
        return <Circle key={i} cx={x + Math.cos(a) * ph * 26 * k} cy={y + Math.sin(a) * ph * 14 + ph * ph * 30 * k} r={1.6} fill={WATER} opacity={(1 - ph) * k} />;
      })}
    </G>
  );
}
function Person({ x, y, s = 1, color = colors.blue }: { x: number; y: number; s?: number; color?: string }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${s})`}>
      <Rect x={-4} y={-12} width={8} height={12} rx={3} fill={color} stroke={OUT} strokeWidth={1.5} />
      <Circle cx={0} cy={-16} r={4} fill="#F2D2B0" stroke={OUT} strokeWidth={1.5} />
    </G>
  );
}
function OvalStop({ x, y, rot, color = STEEL }: { x: number; y: number; rot: number; color?: string }) {
  return (
    <G transform={`rotate(${(rot * 180) / Math.PI} ${x} ${y})`}>
      <Ellipse cx={x} cy={y} rx={8} ry={4} fill={color} stroke={OUT} strokeWidth={1.5} />
    </G>
  );
}
function Breaker({ x, y, pos, w = 34, label }: { x: number; y: number; pos: number; w?: number; label?: string }) {
  // pos 0 OFF (left) .. 0.5 tripped .. 1 ON (right)
  const hx = x - w / 2 + 7 + pos * (w - 14);
  return (
    <G>
      <Rect x={x - w / 2} y={y - 6} width={w} height={12} rx={2} fill="#14181C" stroke={OUT} strokeWidth={1.2} />
      <Rect x={hx - 6} y={y - 5} width={12} height={10} rx={2} fill={pos > 0.9 ? PORC : pos < 0.1 ? '#5D6B78' : '#B8C2CC'} stroke={OUT} strokeWidth={1.2} />
      {label ? <Txt x={x - w / 2 - 3} y={y + 2.5} text={label} size={6.5} anchor="end" color={colors.textDim} /> : null}
    </G>
  );
}
function Outlet({ x, y, gfci, tripped, scorch }: { x: number; y: number; gfci?: boolean; tripped?: boolean; scorch?: boolean }) {
  return (
    <G>
      <Rect x={x - 9} y={y - 13} width={18} height={26} rx={3} fill={scorch ? '#9A7A5A' : PORC} stroke={OUT} strokeWidth={1.5} />
      <Path d={`M${x - 3},${y - 9} v4 M${x + 3},${y - 9} v4 M${x - 3},${y + 5} v4 M${x + 3},${y + 5} v4`} stroke={OUT} strokeWidth={1.4} />
      {gfci && (
        <G>
          <Rect x={x - 6} y={y - 2.5} width={5} height={5} rx={1} fill="#2A2F35" />
          <Rect x={x + 1} y={y - 2.5 - (tripped ? 1 : 0)} width={5} height={5} rx={1} fill={tripped ? '#FFFFFF' : '#D9DEE3'} stroke={OUT} strokeWidth={0.6} />
        </G>
      )}
      {scorch && <Ellipse cx={x + 2} cy={y - 10} rx={7} ry={4} fill="#2A1A10" opacity={0.75} />}
    </G>
  );
}
function Bulb({ x, y, on }: { x: number; y: number; on: boolean }) {
  return (
    <G>
      {on && <Circle cx={x} cy={y} r={12} fill={colors.gold} opacity={0.25} />}
      <Circle cx={x} cy={y} r={5} fill={on ? colors.gold : '#3A3A3A'} stroke={OUT} strokeWidth={1.3} />
    </G>
  );
}
function Phone({ x, y, ok }: { x: number; y: number; ok?: boolean }) {
  return (
    <G>
      <Rect x={x - 5} y={y - 8} width={10} height={16} rx={2} fill="#2A2F35" stroke={OUT} strokeWidth={1.3} />
      <Rect x={x - 3.5} y={y - 6} width={7} height={10} fill={ok ? colors.green : '#5FB0F0'} />
    </G>
  );
}
function Plunger({ x, y, sq = 0, flange }: { x: number; y: number; sq?: number; flange?: boolean }) {
  const h = 12 * (1 - 0.45 * sq);
  return (
    <G>
      {flange && <Rect x={x - 5} y={y - 1} width={10} height={7} rx={3} fill="#A8231F" stroke={OUT} strokeWidth={1.2} />}
      <Path d={`M${x - 14},${y} Q${x - 14},${y - h} ${x},${y - h - 2} Q${x + 14},${y - h} ${x + 14},${y} Z`} fill={RUBBER} stroke={OUT} strokeWidth={1.6} />
      <Rect x={x - 2.5} y={y - h - 44 + sq * 8} width={5} height={44 - sq * 8} rx={2} fill="#B9783E" stroke={OUT} strokeWidth={1.3} />
    </G>
  );
}

// ================================================================== hf-1 shutoffs

/* The supply line comes in from the street, through the meter, to the main valve. */
function HfShutMain({ t }: VP) {
  const T = t % 6;
  const trace = eseg(T, 0.3, 3);
  const closed = eseg(T, 3.6, 4.4);
  const path = 'M0 128 L40 128 L40 104 L70 104 L120 104 L120 70 L190 70';
  return (
    <G>
      <Rect x={0} y={0} width={200} height={90} fill="#1C2836" />
      <Rect x={0} y={90} width={200} height={60} fill="#3A2E24" />
      <Rect x={0} y={86} width={52} height={5} fill="#4E7A2E" />
      <Rect x={52} y={20} width={146} height={100} fill="#2F3740" stroke={OUT} strokeWidth={2} />
      <Txt x={125} y={34} text="BASEMENT" size={7} color={colors.textDim} />
      <PipeL d={path} />
      <Flow d={path} t={t} on={closed < 0.5} />
      <Path d={path} stroke={colors.gold} strokeWidth={2.2} fill="none" strokeDasharray={`${trace * 300} 400`} opacity={trace < 1 ? 0.9 : 0} />
      <Circle cx={80} cy={104} r={6} fill="#3A4552" stroke={OUT} strokeWidth={1.5} />
      <Circle cx={80} cy={104} r={3} fill={PORC} />
      <Rect x={94} y={99} width={10} height={10} rx={2} fill={BRASS} stroke={OUT} strokeWidth={1.2} />
      <Wheel x={99} y={93} r={6} rot={closed * 9} />
      <Lbl x={30} y={142} text="FROM STREET" size={6.5} />
      <Lbl x={80} y={120} text="METER" size={6.5} />
      <Lbl x={110} y={80} text="MAIN" size={7} color={colors.gold} />
      <Circle cx={99} cy={95} r={10 + Math.sin(t * 5) * 2} fill="none" stroke="#FFFFFF" strokeWidth={1.5} opacity={T > 3 ? 0.8 : 0} />
      {closed > 0.5 && <Check x={180} y={50} r={8} />}
      <Lbl x={150} y={140} text={closed > 0.5 ? 'WHOLE HOUSE OFF' : 'FOLLOW THE LINE IN'} size={7} color={closed > 0.5 ? colors.green : colors.text} />
    </G>
  );
}

/* Wheel (gate) valve: clockwise, many turns. Lever (ball) valve: quarter turn, across = off. */
function HfShutValves({ t }: VP) {
  const T = t % 7;
  const turns = eseg(T, 0.5, 3.5) * 5;
  const lever = eseg(T, 4, 4.8);
  return (
    <G>
      <Rect x={0} y={84} width={200} height={14} fill={PIPE} stroke={OUT} strokeWidth={2} />
      {/* gate */}
      <Rect x={36} y={78} width={24} height={26} rx={4} fill={BRASS} stroke={OUT} strokeWidth={1.5} />
      <Line x1={48} y1={78} x2={48} y2={56} stroke={OUT} strokeWidth={3} />
      <Wheel x={48} y={46} r={16} rot={turns * Math.PI * 2} />
      <SpinArrow cx={48} cy={46} r={24} from={-120} sweep={110} />
      <Lbl x={48} y={14} text="WHEEL" size={7.5} color={colors.gold} />
      <Txt x={48} y={122} text={`${turns.toFixed(1)} turns`} size={8} />
      <Txt x={48} y={134} text="CLOCKWISE" size={7} color={colors.textDim} />
      {/* ball */}
      <Rect x={134} y={80} width={22} height={22} rx={4} fill={BRASS} stroke={OUT} strokeWidth={1.5} />
      <Lever x={145} y={80} len={30} a={-lever * (Math.PI / 2)} />
      <Lbl x={150} y={14} text="LEVER" size={7.5} color={colors.gold} />
      <Txt x={150} y={122} text={lever > 0.5 ? 'ACROSS = OFF' : 'ALONG = ON'} size={8} color={lever > 0.5 ? colors.red : colors.green} />
      <Txt x={150} y={134} text="QUARTER TURN" size={7} color={colors.textDim} />
      <Flow d="M0 91 L200 91" t={t} on={turns < 4.9 || lever < 0.9} />
    </G>
  );
}

/* Burst pipe: main off, spray dribbles on; open the lowest tap and the lines drain. */
function HfShutDrain({ t }: VP) {
  const T = t % 7;
  const main = eseg(T, 0.8, 1.6);
  const tap = eseg(T, 3.4, 4);
  const spray = main < 1 ? 1 : tap < 1 ? 0.35 : Math.max(0, 0.35 - (T - 4) * 0.25);
  const ph = phaseOf(T, [0.8, 3.4, 7]);
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill="#2F3740" />
      <PipeL d="M0 110 L50 110 L50 30 L190 30" />
      <Rect x={20} y={104} width={12} height={12} rx={2} fill={BRASS} stroke={OUT} strokeWidth={1.2} />
      <Wheel x={26} y={98} r={6} rot={main * 8} />
      <Drops x={110} y={30} t={t} k={spray} n={8} />
      <Circle cx={110} cy={30} r={2.5} fill="#9ED4F5" stroke={OUT} strokeWidth={1} />
      <PipeL d="M160 30 L160 92" w={4} />
      <Rect x={152} y={90} width={16} height={6} rx={2} fill={STEEL} stroke={OUT} strokeWidth={1.2} transform={`rotate(${-tap * 90} 160 93)`} />
      {tap > 0.3 && <Rect x={158} y={98} width={4} height={30 * (spray > 0.05 ? 1 : 0.4)} fill={WATER} opacity={0.8} />}
      <Path d="M140 104 L180 104 L176 128 L144 128 Z" fill={PORC} stroke={OUT} strokeWidth={1.5} />
      <Rect x={4} y={136 - main * 0} width={192} height={10} fill={WATER} opacity={0.35} />
      <Steps labels={['MAIN', 'LOW TAP']} active={ph === 0 ? 0 : ph === 1 ? 0 : 1} x={50} y={4} w={48} />
      <Lbl x={160} y={74} text="LOWEST TAP" size={6.5} />
      <Lbl x={26} y={78} text="MAIN" size={6.5} color={colors.gold} />
      {spray < 0.05 && <Check x={110} y={60} r={8} />}
    </G>
  );
}

/* Seized main: forcing it snaps it. Curb stop in the meter box: lid off, curb key quarter turn. */
function HfShutCurb({ t }: VP) {
  const T = t % 7;
  const strain = T < 2.2 ? Math.sin(T * 14) * 0.08 : 0;
  const lid = eseg(T, 2.6, 3.4);
  const key = eseg(T, 4, 4.8);
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill="#1C2836" />
      {/* the stuck valve */}
      <Rect x={6} y={60} width={70} height={10} fill={PIPE} stroke={OUT} strokeWidth={1.5} />
      <Rect x={30} y={56} width={16} height={18} rx={3} fill={BRASS} stroke={OUT} strokeWidth={1.2} />
      <Wheel x={38} y={44} r={11} rot={strain} color="#8A4A2A" />
      {[0.4, 2, 3.8].map((a, i) => (
        <Circle key={i} cx={38 + Math.cos(a) * 11} cy={44 + Math.sin(a) * 11} r={2} fill="#6A3A1A" />
      ))}
      <Cross x={62} y={30} r={7} on={T < 2.4} />
      <Txt x={40} y={92} text="SEIZED:" size={7.5} color={colors.red} />
      <Txt x={40} y={102} text="DON'T FORCE IT" size={7} color={colors.textDim} />
      {/* meter box */}
      <Rect x={96} y={96} width={104} height={54} fill="#3A2E24" />
      <Rect x={96} y={92} width={104} height={5} fill="#4E7A2E" />
      <Rect x={112} y={54} width={74} height={60} rx={4} fill="#1A1E22" stroke={STEEL} strokeWidth={3} />
      <Rect x={114} y={96} width={70} height={8} fill={PIPE} stroke={OUT} strokeWidth={1.2} />
      <Lever x={149} y={86} len={24} a={-key * (Math.PI / 2)} color={STEEL} />
      <Rect x={112 + lid * 60} y={54 - lid * 30} width={74} height={60} rx={4} fill="#8A949E" stroke={OUT} strokeWidth={1.5} opacity={1 - lid * 0.6} />
      {lid < 0.5 && <Txt x={149} y={88} text="WATER" size={8} color="#3A4552" />}
      <Lbl x={149} y={20} text="CURB STOP" size={7.5} color={colors.gold} />
      <Txt x={149} y={136} text={key > 0.5 ? 'ACROSS = OFF' : 'CURB KEY: 1/4 TURN'} size={7} color={key > 0.5 ? colors.green : colors.text} />
    </G>
  );
}

/* Toilet overflowing: stop valve behind it, clockwise. Under a sink: hot left, cold right. */
function HfShutFixture({ t }: VP) {
  const T = t % 7;
  const close = eseg(T, 1.5, 3);
  const bowl = clamp(0.45 + (T < 1.5 ? T * 0.2 : 0.3) - (T > 3 ? (T - 3) * 0.05 : 0), 0.4, 0.75);
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill="#3C4754" />
      <Rect x={0} y={128} width={200} height={22} fill="#5A646E" />
      {/* toilet */}
      <Rect x={16} y={40} width={30} height={34} rx={3} fill={PORC} stroke={OUT} strokeWidth={1.5} />
      <Path d="M46 78 L104 78 Q106 100 86 112 L66 114 Q48 108 46 78 Z" fill={PORC} stroke={OUT} strokeWidth={1.5} />
      <Path d="M66 114 L62 128 L90 128 L86 112 Z" fill="#D6DCE2" stroke={OUT} strokeWidth={1.5} />
      <Path d={`M50 ${112 - bowl * 34} L100 ${112 - bowl * 34}`} stroke={WATER} strokeWidth={3} />
      <PipeL d="M0 112 L28 112" w={3} />
      <Path d="M28 112 L32 112 L32 74" stroke={STEEL} strokeWidth={2} strokeDasharray="2 1.5" fill="none" />
      <OvalStop x={28} y={112} rot={close * Math.PI * 4} />
      <SpinArrow cx={28} cy={112} r={13} from={-160} sweep={120} />
      <Lbl x={30} y={140} text="STOP: CLOCKWISE" size={6.5} />
      {close > 0.95 && <Check x={92} y={58} r={7} />}
      {/* sink stops */}
      <Rect x={122} y={36} width={70} height={92} rx={3} fill="#4A3624" stroke={OUT} strokeWidth={1.5} />
      <Rect x={122} y={36} width={70} height={14} fill="#9AA3AC" stroke={OUT} strokeWidth={1.5} />
      <Path d="M142 50 L142 96 M172 50 L172 96" stroke={STEEL} strokeWidth={2} strokeDasharray="2 1.5" />
      <OvalStop x={142} y={98} rot={0} color="#D9776F" />
      <OvalStop x={172} y={98} rot={0} color="#7FB6DA" />
      <Txt x={142} y={116} text="HOT" size={7} color={colors.red} />
      <Txt x={172} y={116} text="COLD" size={7} color={colors.blue} />
      <Lbl x={157} y={20} text="UNDER THE SINK" size={7} />
    </G>
  );
}

/* Water heater leak: close the cold inlet on top, turn the gas control to OFF. */
function HfShutHeater({ t }: VP) {
  const T = t % 7;
  const inlet = eseg(T, 1, 2.6);
  const knob = eseg(T, 3.4, 4.2);
  const drip = 1 - inlet;
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill="#2F3740" />
      <Rect x={0} y={136} width={200} height={14} fill="#55606B" />
      <Rect x={60} y={34} width={56} height={102} rx={12} fill="#D9DEE3" stroke={OUT} strokeWidth={2} />
      <PipeL d="M20 22 L72 22 L72 36" w={4} />
      <Rect x={2} y={16} width={24} height={10} rx={2} fill={colors.blue} stroke={OUT} strokeWidth={1} />
      <Txt x={14} y={24} text="COLD" size={6} color={OUT} />
      <Wheel x={52} y={14} r={7} rot={inlet * 15} />
      <Flow d="M20 22 L72 22 L72 36" t={t} on={inlet < 0.95} />
      <Lbl x={28} y={42} text="COLD INLET" size={6.5} color={colors.gold} />
      {/* gas control */}
      <Rect x={98} y={104} width={30} height={20} rx={3} fill="#2A2F35" stroke={OUT} strokeWidth={1.2} />
      <Circle cx={113} cy={114} r={7} fill={RUBBER} stroke={OUT} strokeWidth={1.2} />
      <Line x1={113} y1={114} x2={113 + Math.cos(knob * (Math.PI / 2)) * 7} y2={114 + Math.sin(knob * (Math.PI / 2)) * 7} stroke="#FFFFFF" strokeWidth={2} />
      <Txt x={160} y={108} text={knob > 0.5 ? 'GAS: OFF' : 'GAS: ON'} size={8} color={knob > 0.5 ? colors.green : colors.orange} />
      <Txt x={160} y={120} text="(electric: breaker)" size={6.5} color={colors.textDim} />
      {knob < 0.5 && <Path d="M80 134 q2 -5 4 0 q2 -5 4 0 q2 -5 4 0" stroke={colors.orange} strokeWidth={1.6} fill="none" opacity={0.6 + 0.4 * Math.sin(t * 9)} />}
      <Ellipse cx={88} cy={138} rx={22 + drip * 10} ry={3} fill={WATER} opacity={0.6} />
      {drip > 0.1 && <Drops x={70} y={130} t={t} k={drip} n={4} spread={0.4} />}
      <Steps labels={['INLET', 'GAS OFF']} active={inlet < 1 ? 0 : 1} x={124} y={30} vertical w={56} />
    </G>
  );
}

/* Smell gas: no switches, flames or phones inside; everyone out; call from outside. */
function HfShutGas({ t }: VP) {
  const T = t % 7;
  const walk = eseg(T, 1.5, 4);
  const call = T > 4.6;
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill="#1C2836" />
      <Rect x={0} y={122} width={200} height={28} fill="#4E7A2E" />
      <Rect x={70} y={40} width={124} height={82} fill="#3C4754" stroke={OUT} strokeWidth={2} />
      <Path d="M62 42 L132 8 L202 42 Z" fill="#6A3E2E" stroke={OUT} strokeWidth={2} />
      {[0, 1, 2, 3].map((k) => {
        const ph = (t * 0.3 + k / 4) % 1;
        return <Path key={k} d={`M${150 + Math.cos(k * 2) * 20 - 6},${100 - ph * 40} q3,-3 6,0 t6,0`} stroke="#9BD35A" strokeWidth={1.8} fill="none" opacity={1 - ph} />;
      })}
      <Rect x={166} y={96} width={22} height={26} fill="#D9DEE3" stroke={OUT} strokeWidth={1.2} />
      <Rect x={70} y={92} width={6} height={30} fill="#8A5A32" stroke={OUT} strokeWidth={1} />
      <Person x={lerp(140, 24, walk)} y={121} />
      <Person x={lerp(118, 40, walk)} y={121} s={0.8} color={colors.gold} />
      {/* crossed-out spark sources */}
      <G>
        <Rect x={92} y={56} width={8} height={12} rx={1.5} fill={PORC} stroke={OUT} strokeWidth={1} />
        <Cross x={104} y={54} r={5} />
        <Phone x={128} y={62} />
        <Cross x={136} y={54} r={5} />
        <Path d="M158 66 q3 -8 6 0 q-3 4 -6 0" fill={colors.orange} stroke={OUT} strokeWidth={1} />
        <Cross x={168} y={54} r={5} />
      </G>
      {call && (
        <G>
          <Phone x={14} y={100} ok />
          <Lbl x={36} y={84} text="911 / GAS CO." size={6.5} color={colors.green} />
        </G>
      )}
      <Lbl x={100} y={140} text={call ? 'CALL FROM OUTSIDE' : 'GET EVERYONE OUT'} size={7.5} color={call ? colors.green : colors.text} />
    </G>
  );
}

/* Water near electrics: stay out of it, call the power company. Electrical smoke: breaker off, never water. */
function HfShutWaterPower({ t }: VP) {
  const T = t % 8;
  const second = T > 4;
  const spark = Math.sin(t * 17) > 0.5;
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill="#2F3740" />
      {!second ? (
        <G>
          <Rect x={0} y={96} width={200} height={54} fill={WATER} opacity={0.45} />
          <Outlet x={120} y={92} />
          {spark && <Path d="M120 82 l-5 -6 l4 0 l-3 -7" stroke={colors.gold} strokeWidth={2} fill="none" />}
          <Path d="M10 40 L40 40 L40 60 L60 60 L60 80" stroke="#8A949E" strokeWidth={4} fill="none" />
          <Person x={30} y={40} />
          <Cross x={74} y={70} r={8} />
          <Phone x={170} y={40} ok />
          <Lbl x={100} y={16} text="WATER + POWER: STAY OUT" size={7.5} color={colors.red} />
          <Lbl x={150} y={60} text="CALL POWER CO." size={6.5} color={colors.green} />
        </G>
      ) : (
        <G>
          <Outlet x={60} y={70} scorch />
          {[0, 1, 2].map((k) => {
            const ph = (t * 0.6 + k / 3) % 1;
            return <Circle key={k} cx={60 - ph * 10} cy={56 - ph * 34} r={3 + ph * 7} fill="#9AA3AC" opacity={(1 - ph) * 0.6} />;
          })}
          <Rect x={4} y={100} width={22} height={28} rx={3} fill="#8A949E" stroke={OUT} strokeWidth={1.2} />
          <Path d="M10 92 q8 -10 16 0" stroke={WATER} strokeWidth={3} fill="none" />
          <Cross x={26} y={96} r={7} />
          <Rect x={120} y={46} width={58} height={70} rx={4} fill="#8A949E" stroke={OUT} strokeWidth={1.5} />
          <Breaker x={149} y={66} pos={T > 5.5 ? 0 : 1} w={40} />
          <Breaker x={149} y={84} pos={1} w={40} />
          <Breaker x={149} y={102} pos={1} w={40} />
          {T > 5.5 && <Check x={180} y={40} r={7} />}
          <Lbl x={100} y={16} text="SMOKE: BREAKER OFF" size={7.5} color={colors.gold} />
          <Lbl x={100} y={140} text="NEVER WATER ON ELECTRICS" size={7} color={colors.red} />
        </G>
      )}
    </G>
  );
}

// ================================================================== hf-2 breakers

/* Watts add up on one circuit: 15 A x 120 V = 1800 W. */
function HfBrkWatts({ t }: VP) {
  const T = t % 7;
  const items = [
    { name: 'TV', w: 150, at: 0.6 },
    { name: 'Lamp', w: 60, at: 1.4 },
    { name: 'Console', w: 200, at: 2.2 },
    { name: 'Heater', w: 1500, at: 3.2 },
  ];
  const sum = items.reduce((a, it) => a + it.w * eseg(T, it.at, it.at + 0.5), 0);
  const bar = sum / 1800;
  const over = sum > 1800;
  return (
    <G>
      <Txt x={100} y={14} text="15 A × 120 V = 1800 W" size={9} color={colors.gold} />
      {items.map((it, i) => {
        const k = eseg(T, it.at, it.at + 0.5);
        return (
          <G key={it.name} opacity={0.3 + k * 0.7}>
            <Rect x={8 + i * 48} y={26} width={42} height={30} rx={5} fill="#232C35" stroke={OUT} strokeWidth={1.2} />
            <Txt x={29 + i * 48} y={38} text={it.name} size={7} />
            <Txt x={29 + i * 48} y={50} text={`${it.w} W`} size={7.5} color={colors.gold} />
          </G>
        );
      })}
      <Rect x={14} y={72} width={172} height={20} rx={5} fill="#14181C" stroke={OUT} strokeWidth={1.5} />
      <Rect x={16} y={74} width={168 * Math.min(1.1, bar) / 1.1} height={16} rx={4} fill={over ? colors.red : bar > 0.8 ? colors.gold : colors.green} />
      <Line x1={16 + (168 * 0.8) / 1.1} y1={70} x2={16 + (168 * 0.8) / 1.1} y2={94} stroke="#FFFFFF" strokeWidth={1} strokeDasharray="2 2" />
      <Line x1={16 + 168 / 1.1} y1={68} x2={16 + 168 / 1.1} y2={96} stroke={colors.red} strokeWidth={1.5} />
      <Txt x={16 + (168 * 0.8) / 1.1} y={104} text="80%" size={6.5} color={colors.textDim} />
      <Txt x={16 + 168 / 1.1} y={104} text="1800" size={6.5} color={colors.red} />
      <Txt x={100} y={124} text={`${Math.round(sum)} W`} size={11} color={over ? colors.red : colors.text} />
      <Lbl x={100} y={140} text={over ? 'OVER: THE BREAKER TRIPS' : 'STEADY LOADS: UNDER 1440 W'} size={7} color={over ? colors.red : colors.text} />
    </G>
  );
}

/* A tripped breaker sits in the middle. Push fully OFF, then ON. */
function HfBrkReset({ t }: VP) {
  const T = t % 6;
  const pos = T < 1.4 ? 0.5 : T < 2.2 ? lerp(0.5, 0, seg(T, 1.4, 2.2)) : T < 2.8 ? 0 : T < 3.4 ? seg(T, 2.8, 3.4) : 1;
  const lit = pos >= 1;
  return (
    <G>
      <Rect x={26} y={14} width={92} height={124} rx={6} fill="#8A949E" stroke={OUT} strokeWidth={2} />
      <Rect x={32} y={20} width={80} height={112} rx={4} fill="#2A2F35" />
      {[36, 56, 76, 96, 116].map((y, i) => (
        <Breaker key={y} x={84} y={y} pos={i === 2 ? pos : 1} w={42} label={['KIT', 'BED', 'LIV', 'BATH', 'GAR'][i]} />
      ))}
      <Txt x={70} y={10} text="OFF" size={6.5} color={colors.textDim} />
      <Txt x={98} y={10} text="ON" size={6.5} color={colors.textDim} />
      <Circle cx={84} cy={76} r={14} fill="none" stroke="#FFFFFF" strokeWidth={1.4} opacity={T < 1.4 ? 0.5 + 0.5 * Math.sin(t * 6) : 0} />
      <Rect x={134} y={40} width={58} height={50} rx={4} fill={lit ? '#56503F' : '#1F252B'} stroke={OUT} strokeWidth={2} />
      <Bulb x={163} y={60} on={lit} />
      <Txt x={163} y={84} text="LIVING" size={7} color={lit ? '#E9E1CF' : colors.textMute} />
      <Lbl x={163} y={112} text={T < 1.4 ? 'TRIPPED: MIDDLE' : T < 2.8 ? 'FULLY OFF' : 'THEN ON'} size={7} color={colors.gold} />
    </G>
  );
}

/* Trips again after a bit: overload. Move the heater to another circuit. */
function HfBrkOverload({ t }: VP) {
  const T = t % 8;
  const move = eseg(T, 3.4, 4.6);
  const tripped = T > 1.6 && T < 4.6;
  const aSum = 150 + 200 + 60 + (1 - move) * 1500;
  const bSum = 60 + move * 1500;
  return (
    <G>
      {[
        { x: 6, name: 'LIVING 15 A', sum: aSum, on: !tripped },
        { x: 104, name: 'BEDROOM 15 A', sum: bSum, on: true },
      ].map((c) => (
        <G key={c.name}>
          <Rect x={c.x} y={22} width={90} height={74} rx={5} fill={c.on ? '#3A3A30' : '#1F252B'} stroke={OUT} strokeWidth={1.5} />
          <Txt x={c.x + 45} y={16} text={c.name} size={7} color={colors.textDim} />
          <Txt x={c.x + 45} y={112} text={`${Math.round(c.sum)} W`} size={10} color={c.sum > 1800 ? colors.red : colors.green} />
          <Txt x={c.x + 45} y={124} text="of 1800" size={6.5} color={colors.textDim} />
        </G>
      ))}
      <Rect x={14} y={60} width={22} height={14} rx={2} fill="#1B2229" stroke={OUT} strokeWidth={1} />
      <Rect x={42} y={64} width={18} height={8} rx={2} fill="#2A2F35" stroke={OUT} strokeWidth={1} />
      <Txt x={25} y={84} text="TV+PS" size={6} color={colors.textDim} />
      <G transform={`translate(${lerp(70, 150, move)} ${lerp(56, 56, move)})`}>
        <Rect x={-10} y={-10} width={20} height={22} rx={3} fill="#D9DEE3" stroke={OUT} strokeWidth={1.2} />
        {[-5, 0, 5].map((dx) => (
          <Rect key={dx} x={dx - 1.2} y={-7} width={2.4} height={14} fill={tripped ? '#5D6B78' : colors.orange} />
        ))}
        <Txt x={0} y={22} text="1500 W" size={6.5} color={colors.gold} />
      </G>
      {tripped && <Lbl x={50} y={44} text="TRIPPED" size={7} color={colors.red} />}
      <Lbl x={100} y={142} text={move > 0.5 ? 'HEATER MOVED: BOTH HOLD' : 'ADD IT UP: 1910 W > 1800'} size={7} color={move > 0.5 ? colors.green : colors.text} />
    </G>
  );
}

/* Instant trip = short. Unplug all, try once. Still trips: wiring, call a pro. Holds: a device is bad. */
function HfBrkShort({ t }: VP) {
  const T = t % 9;
  const ph = phaseOf(T, [2, 4.5, 9]);
  const snap = (T > 1 && T < 1.4) || (T > 6 && T < 6.4);
  return (
    <G>
      <Rect x={10} y={20} width={70} height={60} rx={5} fill="#8A949E" stroke={OUT} strokeWidth={1.5} />
      <Breaker x={52} y={50} pos={snap || T > 1.2 ? 0.5 : 1} w={44} label="GAR" />
      {snap && [0, 1, 2, 3, 4].map((k) => {
        const a = k * 1.25;
        return <Line key={k} x1={52 + Math.cos(a) * 6} y1={50 + Math.sin(a) * 6} x2={52 + Math.cos(a) * 14} y2={50 + Math.sin(a) * 14} stroke={colors.gold} strokeWidth={2} />;
      })}
      <Outlet x={120} y={50} />
      <G opacity={ph === 0 ? 1 : 0.25}>
        <Path d="M128 54 Q140 70 160 62" stroke={OUT} strokeWidth={2.5} fill="none" />
        <Rect x={158} y={50} width={20} height={22} rx={5} fill="#D9A92E" stroke={OUT} strokeWidth={1.2} />
      </G>
      {ph >= 1 && <Txt x={168} y={86} text="UNPLUGGED" size={6.5} color={colors.textDim} />}
      <Steps labels={['SNAP', 'UNPLUG', 'TRY ONCE']} active={ph} x={10} y={96} w={58} />
      <Lbl x={100} y={128} text={ph < 2 ? 'INSTANT TRIP = SHORT' : 'STILL SNAPS? WIRING: CALL A PRO'} size={7} color={ph < 2 ? colors.gold : colors.red} />
      {ph === 2 && <Phone x={186} y={30} ok />}
      <Txt x={100} y={144} text="Holds once unplugged? A device is bad." size={6.5} color={colors.textDim} />
    </G>
  );
}

/* GFCI: tripped one kills outlets downstream. RESET restores. TEST monthly. */
function HfBrkGfci({ t }: VP) {
  const T = t % 8;
  const tripped = T < 2.5 || (T > 5 && T < 6.4);
  const press = T > 2.2 && T < 2.6 ? 'RESET' : T > 4.7 && T < 5.1 ? 'TEST' : T > 6.1 && T < 6.5 ? 'RESET' : '';
  return (
    <G>
      <Path d="M30 70 L100 70 L100 40 L170 40 M100 70 L100 110 L170 110" stroke="#5D6B78" strokeWidth={2} fill="none" />
      <G transform="translate(30 70) scale(1.6)">
        <Outlet x={0} y={0} gfci tripped={tripped} />
      </G>
      <Txt x={30} y={104} text="GFCI" size={8} color={colors.gold} />
      <Lbl x={30} y={20} text={press || (tripped ? 'TRIPPED' : 'OK')} size={7} color={press ? colors.gold : tripped ? colors.red : colors.green} />
      {[40, 110].map((y, i) => (
        <G key={y}>
          <Outlet x={170} y={y} />
          <Txt x={150} y={y + 22} text={i === 0 ? 'BATH' : 'PATIO'} size={6.5} color={colors.textDim} anchor="middle" />
          <Bulb x={186} y={y - 14} on={!tripped} />
        </G>
      ))}
      <Txt x={120} y={78} text="downstream" size={6.5} color={colors.textDim} />
      <Lbl x={100} y={140} text={T > 4.5 ? 'TEST MONTHLY: IT SHOULD CLICK OFF' : 'DEAD OUTLET? PRESS RESET'} size={7} />
    </G>
  );
}

/* Strip into strip: no. Heater straight into the wall. Scorched outlet: breaker off, call. */
function HfBrkStrip({ t }: VP) {
  const T = t % 9;
  const ph = phaseOf(T, [3, 6, 9]);
  return (
    <G>
      {ph === 0 && (
        <G>
          <Outlet x={20} y={60} />
          <Rect x={40} y={74} width={46} height={12} rx={3} fill={PORC} stroke={OUT} strokeWidth={1.3} />
          <Path d="M26 64 Q30 82 40 80" stroke={OUT} strokeWidth={2} fill="none" />
          <Rect x={104} y={96} width={46} height={12} rx={3} fill={PORC} stroke={OUT} strokeWidth={1.3} />
          <Path d="M80 80 Q90 100 104 102" stroke={OUT} strokeWidth={2} fill="none" />
          <Cross x={96} y={70} r={9} />
          <Lbl x={100} y={20} text="NEVER CHAIN STRIPS" size={8} color={colors.red} />
          <Txt x={100} y={134} text="A strip adds sockets, not capacity" size={7} color={colors.textDim} />
        </G>
      )}
      {ph === 1 && (
        <G>
          <Outlet x={60} y={70} />
          <Path d="M66 74 Q90 96 112 86" stroke={OUT} strokeWidth={2.5} fill="none" />
          <Rect x={112} y={64} width={30} height={34} rx={4} fill="#D9DEE3" stroke={OUT} strokeWidth={1.3} />
          {[120, 127, 134].map((x) => (
            <Rect key={x} x={x - 1.5} y={68} width={3} height={26} fill={colors.orange} />
          ))}
          <Check x={160} y={60} r={8} />
          <Lbl x={100} y={20} text="HEATERS: STRAIGHT TO THE WALL" size={7.5} color={colors.green} />
        </G>
      )}
      {ph === 2 && (
        <G>
          <Outlet x={50} y={70} scorch />
          {[0, 1, 2].map((k) => {
            const p2 = (t * 0.6 + k / 3) % 1;
            return <Circle key={k} cx={50 - p2 * 10} cy={56 - p2 * 30} r={3 + p2 * 6} fill="#9AA3AC" opacity={(1 - p2) * 0.6} />;
          })}
          <Rect x={104} y={44} width={46} height={58} rx={4} fill="#8A949E" stroke={OUT} strokeWidth={1.5} />
          <Breaker x={127} y={64} pos={T > 7 ? 0 : 1} w={34} />
          <Breaker x={127} y={84} pos={1} w={34} />
          <Phone x={176} y={70} ok={T > 7.8} />
          <Lbl x={100} y={20} text="BURNING SMELL / SCORCH" size={7.5} color={colors.gold} />
          <Lbl x={100} y={130} text="BREAKER OFF, CALL AN ELECTRICIAN" size={7} color={colors.red} />
        </G>
      )}
    </G>
  );
}

// ================================================================== hf-3 clogs

/* Cup plunger seals a flat drain. Flange plunger seals the toilet's curved outlet. */
function HfClogPlungers({ t }: VP) {
  const T = t % 6;
  const sq = Math.max(0, Math.sin(T * 3)) * 0.6;
  return (
    <G>
      {/* sink */}
      <Path d="M8 60 L20 110 L84 110 L96 60 Z" fill={PORC} stroke={OUT} strokeWidth={1.8} />
      <Rect x={14} y={86} width={76} height={24} fill={WATER} opacity={0.55} />
      <Plunger x={52} y={110} sq={sq} />
      <Lbl x={52} y={130} text="CUP: SINKS, TUBS" size={7} color={colors.green} />
      {/* toilet */}
      <Path d="M108 60 L192 60 Q194 96 166 110 L146 114 Q112 104 108 60 Z" fill={PORC} stroke={OUT} strokeWidth={1.8} />
      <Path d="M146 114 L146 128 L162 128 L164 112 Z" fill="#D6DCE2" stroke={OUT} strokeWidth={1.5} />
      <Rect x={110} y={84} width={80} height={30} fill={WATER} opacity={0.5} />
      <Plunger x={154} y={110} sq={sq} flange />
      <Lbl x={152} y={140} text="FLANGE: TOILETS" size={7} color={colors.green} />
      <Lbl x={100} y={14} text="THE RIGHT CUP SEALS" size={8} />
    </G>
  );
}

/* Pressure escapes up the overflow (or the other drain) unless you plug it. */
function HfClogSeal({ t }: VP) {
  const T = t % 8;
  const plugged = T > 4;
  const sq = Math.max(0, Math.sin(T * 4));
  return (
    <G>
      <Path d="M20 40 L36 104 L164 104 L180 40 Z" fill={PORC} stroke={OUT} strokeWidth={2} />
      <Rect x={28} y={74} width={144} height={30} fill={WATER} opacity={0.55} />
      <Ellipse cx={40} cy={56} rx={6} ry={4} fill="#2A2F35" />
      <Path d="M40 60 L38 112 Q40 122 96 122" stroke="#9AA3AC" strokeWidth={3} strokeDasharray="3 3" fill="none" />
      <PipeL d="M100 104 L100 130" w={8} color="#D9DEE3" />
      <Plunger x={100} y={104} sq={sq * 0.6} />
      {!plugged && sq > 0.6 && <Drops x={40} y={56} t={t} k={1} n={6} spread={0.6} />}
      {!plugged && <Arrow x1={70} y1={120} x2={44} y2={70} color={colors.red} w={2} />}
      {plugged && <Path d="M32 52 q6 -8 14 -2 q8 -2 8 6 q-4 8 -14 6 Z" fill="#5FA8D8" stroke={OUT} strokeWidth={1.2} />}
      {plugged && <Arrow x1={116} y1={108} x2={116} y2={132} color={colors.green} w={2.5} />}
      <Lbl x={100} y={16} text={plugged ? 'WET RAG IN THE OVERFLOW' : 'PRESSURE ESCAPES HERE'} size={7.5} color={plugged ? colors.green : colors.red} />
      <Txt x={100} y={145} text="Double sink? Plug the other drain too" size={6.5} color={colors.textDim} />
    </G>
  );
}

/* Gentle first push (air out), then firm push-pull; the clog shifts. */
function HfClogStroke({ t }: VP) {
  const T = t % 8;
  const slow = T < 2 ? Math.sin((T / 2) * Math.PI) * 0.7 : 0;
  const fast = T >= 2 && T < 6 ? Math.abs(Math.sin((T - 2) * Math.PI * 2)) : 0;
  const sq = Math.max(slow, fast);
  const clog = T < 2 ? 0 : clamp((T - 2) / 4);
  return (
    <G>
      <Path d="M20 40 L36 100 L164 100 L180 40 Z" fill={PORC} stroke={OUT} strokeWidth={2} />
      <Rect x={28} y={66} width={144} height={34} fill={WATER} opacity={0.55 * (T > 6 ? Math.max(0, 1 - (T - 6)) : 1)} />
      <PipeL d="M100 100 L100 124 Q100 140 116 140 L190 140" w={9} color="#D9DEE3" />
      {clog < 1 && <Ellipse cx={130 + clog * 40} cy={140} rx={8} ry={5} fill={GUNK} stroke={OUT} strokeWidth={1.2} />}
      <Plunger x={100} y={100} sq={sq} />
      {T < 2 && [0, 1, 2].map((k) => {
        const ph = (t * 1.6 + k / 3) % 1;
        return <Circle key={k} cx={86 + k * 12} cy={96 - ph * 26} r={2.5} fill="none" stroke="#FFFFFF" strokeWidth={1} opacity={1 - ph} />;
      })}
      <Steps labels={['GENTLE', 'FIRM x15-20']} active={T < 2 ? 0 : 1} x={30} y={8} w={66} />
      <Lbl x={100} y={118} text={T > 6 ? 'GLUG: CLEAR' : 'COVER THE CUP WITH WATER'} size={7} color={T > 6 ? colors.green : colors.text} />
    </G>
  );
}

/* Auger cranked clockwise feeds a cable in and breaks the clog. Zip tool pulls hair. */
function HfClogAuger({ t }: VP) {
  const T = t % 8;
  const feed = clamp(T / 3.5);
  const bore = T > 3.5 && T < 5.5;
  const crank = T * 4;
  return (
    <G>
      <Path d="M10 30 L22 76 L110 76 L122 30 Z" fill={PORC} stroke={OUT} strokeWidth={1.8} />
      <PipeL d="M66 76 L66 110 Q66 128 86 128 L150 128" w={9} color="#D9DEE3" />
      {T < 5.5 && <Ellipse cx={130} cy={128} rx={8} ry={5} fill={GUNK} stroke={OUT} strokeWidth={1.2} />}
      <Path d={`M66 50 L66 ${50 + feed * 60} ${feed > 0.6 ? `Q66 128 ${86 + (feed - 0.6) * 100} 128` : ''}`} stroke="#C9CFD6" strokeWidth={2} strokeDasharray="2 1.5" fill="none" />
      <Circle cx={66} cy={40} r={12} fill="#D9A92E" stroke={OUT} strokeWidth={1.5} />
      <Line x1={66} y1={40} x2={66 + Math.cos(crank) * 14} y2={40 + Math.sin(crank) * 14} stroke={OUT} strokeWidth={3} strokeLinecap="round" />
      <SpinArrow cx={66} cy={40} r={20} from={-140} sweep={110} />
      {bore && <Path d="M122 120 l-4 -4 M138 120 l4 -4" stroke={colors.gold} strokeWidth={2} />}
      <Lbl x={66} y={10} text="HAND AUGER: CRANK CW" size={7} color={colors.gold} />
      {/* zip tool */}
      <Rect x={160} y={24} width={5} height={70 - Math.max(0, Math.sin(T * 1.5)) * 30} fill="#2A2F35" />
      <Rect x={156} y={18} width={13} height={8} rx={3} fill={colors.orange} stroke={OUT} strokeWidth={1} />
      <Path d="M152 96 q4 -6 8 0 t8 0" stroke={GUNK} strokeWidth={2.5} fill="none" />
      <Lbl x={162} y={108} text="ZIP TOOL: HAIR" size={6.5} />
      <Txt x={100} y={146} text="Toilets: use a closet (toilet) auger" size={6.5} color={colors.textDim} />
    </G>
  );
}

/* Bowl rising: lid off, push the flapper down, close the stop valve. Never flush again. */
function HfClogOverflow({ t }: VP) {
  const T = t % 8;
  const lid = eseg(T, 0.8, 1.6);
  const flap = T > 2.4;
  const stop = eseg(T, 3.4, 4.8);
  const rise = clamp(0.55 + Math.min(T, 2.4) * 0.12, 0, 0.9);
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill="#3C4754" />
      <Rect x={0} y={130} width={200} height={20} fill="#5A646E" />
      <Rect x={20} y={36} width={56} height={52} rx={4} fill="#DDE3E8" stroke={OUT} strokeWidth={1.8} />
      <Rect x={22} y={88 - 40} width={52} height={38} fill={WATER} opacity={0.5} />
      <Rect x={16 + lid * 40} y={28 - lid * 22} width={64} height={8} rx={3} fill="#F6F8FA" stroke={OUT} strokeWidth={1.5} />
      <G transform={flap ? undefined : 'rotate(-50 50 84)'}>
        <Ellipse cx={58} cy={84} rx={10} ry={4} fill={RUBBER} stroke={OUT} strokeWidth={1.2} />
      </G>
      <Path d="M76 90 L150 90 Q152 116 128 124 L104 126 Q80 118 76 90 Z" fill={PORC} stroke={OUT} strokeWidth={1.8} />
      <Path d={`M80 ${124 - rise * 34} L148 ${124 - rise * 34}`} stroke={WATER} strokeWidth={3} />
      <PipeL d="M0 112 L16 112" w={3} />
      <OvalStop x={16} y={112} rot={stop * Math.PI * 4} />
      <Rect x={84} y={30} width={22} height={9} rx={3} fill={STEEL} stroke={OUT} strokeWidth={1.2} />
      <Cross x={112} y={28} r={6} />
      <Txt x={122} y={22} text="NO FLUSH" size={7} color={colors.red} anchor="start" />
      <Steps labels={['LID', 'FLAPPER', 'STOP']} active={T < 1.6 ? 0 : T < 3.4 ? 1 : 2} x={134} y={32} vertical w={60} />
    </G>
  );
}

/* Running toilet: water spilling into the overflow tube -> lower the float to ~1 in below. Dye shows a leaky flapper. Chain ~1/2 in slack. */
function HfClogTank({ t }: VP) {
  const T = t % 9;
  const lower = eseg(T, 2, 3.2);
  const level = lerp(36, 52, lower);
  const spill = lower < 0.6;
  const dye = T > 5.5;
  return (
    <G>
      <Rect x={14} y={20} width={120} height={120} rx={6} fill="#C9D1D8" stroke={OUT} strokeWidth={2} />
      <Rect x={18} y={level} width={112} height={136 - level} fill={dye ? '#3AB06A' : WATER} opacity={0.5} />
      <Rect x={92} y={40} width={8} height={94} fill={PORC} stroke={OUT} strokeWidth={1.2} />
      <Line x1={70} y1={52} x2={90} y2={52} stroke={OUT} strokeWidth={1} strokeDasharray="3 2" />
      <Txt x={66} y={50} text="~1 in" size={6.5} color={OUT} anchor="end" />
      {spill && [0, 1].map((k) => {
        const ph = (t * 2 + k / 2) % 1;
        return <Circle key={k} cx={96} cy={40 + ph * 20} r={1.6} fill={WATER} opacity={1 - ph} />;
      })}
      <Rect x={30} y={34} width={6} height={100} fill="#5D6B78" stroke={OUT} strokeWidth={1} />
      <Rect x={24} y={level - 2} width={18} height={14} rx={3} fill="#3A3F45" stroke={OUT} strokeWidth={1.2} />
      {lower > 0 && lower < 1 && <Arrow x1={50} y1={level - 6} x2={50} y2={level + 8} w={1.8} />}
      <Path d="M86 136 Q96 124 106 136 Z" fill={RUBBER} stroke={OUT} strokeWidth={1.2} />
      <Path d="M96 128 Q101 80 96 30" stroke="#8A949E" strokeWidth={1.5} strokeDasharray="2 1.5" fill="none" />
      <Txt x={90} y={112} text="chain: ½ in slack" size={6.5} color={OUT} anchor="end" />
      {/* bowl */}
      <Path d="M148 96 L194 96 Q192 124 171 128 Q150 124 148 96 Z" fill={PORC} stroke={OUT} strokeWidth={1.5} />
      <Ellipse cx={171} cy={110} rx={16} ry={5} fill={dye && T > 7 ? '#3AB06A' : WATER} opacity={0.6} />
      <Lbl x={100} y={10} text={T < 5 ? 'SPILLING IN THE TUBE? LOWER THE FLOAT' : 'DYE IN THE BOWL = LEAKY FLAPPER'} size={6.5} color={colors.gold} />
      <Txt x={171} y={88} text="BOWL" size={6.5} color={colors.textDim} />
    </G>
  );
}

/* P-trap: bucket first, hand-loosen slip nuts, clean, hand-tighten. Drain cleaner: never mix, never plunge after. */
function HfClogTrap({ t }: VP) {
  const T = t % 9;
  const bucket = eseg(T, 0.4, 1);
  const loose = eseg(T, 1.4, 2.6);
  const drop = eseg(T, 2.8, 3.6) * (1 - eseg(T, 5.6, 6.4));
  const tight = eseg(T, 6.6, 7.6);
  return (
    <G>
      <Rect x={0} y={0} width={130} height={150} fill="#2E2116" />
      <PipeL d="M50 0 L50 48" w={8} color={STEEL} />
      <PipeL d="M84 60 L130 60" w={8} color="#D9DEE3" />
      <G transform={`translate(0 ${drop * 30})`}>
        <PipeL d="M50 52 L50 86 Q50 104 67 104 Q84 104 84 86 L84 64" w={8} color="#D9DEE3" />
        {T < 5 && <Ellipse cx={67} cy={100} rx={6} ry={4} fill={GUNK} />}
      </G>
      {[{ x: 50, y: 50 }, { x: 84, y: 62 }].map((n, i) => (
        <G key={i} transform={`rotate(${(loose - tight) * -200} ${n.x} ${n.y + drop * 30 * (loose >= 1 && tight < 1 ? 1 : 0)})`}>
          <Rect x={n.x - 7} y={n.y - 5 + (loose >= 1 && tight < 1 ? drop * 30 : 0)} width={14} height={10} rx={2} fill="#F2EEE8" stroke={OUT} strokeWidth={1.2} />
        </G>
      ))}
      <Path d={`M${40 - (1 - bucket) * 60},116 L${96 - (1 - bucket) * 60},116 L${92 - (1 - bucket) * 60},146 L${44 - (1 - bucket) * 60},146 Z`} fill="#D9A92E" stroke={OUT} strokeWidth={1.5} />
      <Steps labels={['BUCKET', 'LOOSEN', 'CLEAN', 'HAND-TIGHT']} active={T < 1.4 ? 0 : T < 2.8 ? 1 : T < 6.6 ? 2 : 3} x={136} y={20} vertical w={60} />
      {/* chemicals: no */}
      <Rect x={150} y={104} width={20} height={28} rx={3} fill="#E8C83A" stroke={OUT} strokeWidth={1.5} />
      <Path d="M160 112 L166 124 L154 124 Z" fill="#2A2F35" />
      <Cross x={178} y={104} r={7} />
      <Txt x={164} y={144} text="NO CHEMICALS" size={6.5} color={colors.red} />
    </G>
  );
}

/** Extra lesson visuals. Key = the `visual` id used on a LessonSlide. */
export const homeAVisuals: Record<string, ComponentType<VP>> = {
  hfShutMain: HfShutMain,
  hfShutValves: HfShutValves,
  hfShutDrain: HfShutDrain,
  hfShutCurb: HfShutCurb,
  hfShutFixture: HfShutFixture,
  hfShutHeater: HfShutHeater,
  hfShutGas: HfShutGas,
  hfShutWaterPower: HfShutWaterPower,
  hfBrkWatts: HfBrkWatts,
  hfBrkReset: HfBrkReset,
  hfBrkOverload: HfBrkOverload,
  hfBrkShort: HfBrkShort,
  hfBrkGfci: HfBrkGfci,
  hfBrkStrip: HfBrkStrip,
  hfClogPlungers: HfClogPlungers,
  hfClogSeal: HfClogSeal,
  hfClogStroke: HfClogStroke,
  hfClogAuger: HfClogAuger,
  hfClogOverflow: HfClogOverflow,
  hfClogTank: HfClogTank,
  hfClogTrap: HfClogTrap,
};
