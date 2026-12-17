import type { ComponentType } from 'react';
import { Circle, Ellipse, G, Line, Path, Rect } from 'react-native-svg';
import { colors } from '@/src/theme';
import { Arrow, Check, Cross, Flame, Lbl, MiniCar, OUT, ST, SpinArrow, Txt, type VP, clamp, eseg, lerp, lerpColor, phaseOf, seg } from './kit';

const SKIN = '#E2AE88';
const SKIN_D = '#B9805C';
const SHIRT = '#4C7FB8';
const PANTS = '#3A4350';
const BLOOD = '#C8102E';
const BLOOD_D = '#7E0A1E';
const GAUZE = '#F4F1EA';

/* ---------- shared bits ---------- */

/** casualty lying face up, seen from above; head at (x, y) */
function TopBody({ x, y, s = 1, arm = 0, press = 0 }: { x: number; y: number; s?: number; arm?: number; press?: number }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${s})`}>
      <Path d="M-8,58 L-12,104 M8,58 L12,104" stroke={OUT} strokeWidth={13} strokeLinecap="round" />
      <Path d="M-8,58 L-12,104 M8,58 L12,104" stroke={PANTS} strokeWidth={9} strokeLinecap="round" />
      <Path d={`M-20,20 L${-30 - arm * 20},${50 - arm * 46} M20,20 L30,50`} stroke={OUT} strokeWidth={10} strokeLinecap="round" />
      <Path d={`M-20,20 L${-30 - arm * 20},${50 - arm * 46} M20,20 L30,50`} stroke={SHIRT} strokeWidth={6.5} strokeLinecap="round" />
      <Rect x={-22} y={14} width={44} height={48} rx={12} fill={press ? '#41709F' : SHIRT} {...ST} />
      <Circle cx={0} cy={0} r={13} fill={SKIN} {...ST} />
      <Path d="M-12,-3 Q-10,-14 0,-13 Q10,-14 12,-3 Q0,-8 -12,-3 Z" fill="#4A3222" />
    </G>
  );
}

/** horizontal limb from x0 to x1 at y, thickness w */
function LimbH({ x0, x1, y, w, color = SKIN }: { x0: number; x1: number; y: number; w: number; color?: string }) {
  return <Rect x={x0} y={y - w / 2} width={x1 - x0} height={w} rx={w / 2} fill={color} {...ST} />;
}

function Phone({ x, y, s = 1, lit = false }: { x: number; y: number; s?: number; lit?: boolean }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${s})`}>
      <Rect x={-9} y={-16} width={18} height={32} rx={4} fill={lit ? colors.green : '#E9EEF2'} {...ST} strokeWidth={2} />
      <Txt x={0} y={3} text="911" size={6.5} color={colors.red} />
    </G>
  );
}

function AedBox({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${s})`}>
      <Rect x={-14} y={-11} width={28} height={22} rx={5} fill="#2E9E5A" {...ST} strokeWidth={2} />
      <Path d="M0,7 C-10,0 -6,-9 0,-4 C6,-9 10,0 0,7 Z" fill={colors.red} stroke={OUT} strokeWidth={1.2} />
      <Path d="M1,-5 l-3,5 h3 l-2,4" stroke="#FFFFFF" strokeWidth={1.4} fill="none" />
    </G>
  );
}

/** two stacked hands pressing down, seen from above */
function Hands({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${s})`}>
      <Ellipse cx={0} cy={2} rx={10} ry={8} fill={SKIN} {...ST} strokeWidth={2} />
      <Ellipse cx={0} cy={-1} rx={8} ry={6} fill={SKIN_D} stroke={OUT} strokeWidth={1.5} />
      <Path d="M-5,-6 v-6 M0,-7 v-7 M5,-6 v-6" stroke={OUT} strokeWidth={1.5} strokeLinecap="round" />
    </G>
  );
}

function Clock({ x, y, r, k, text, color = colors.blue }: { x: number; y: number; r: number; k: number; text: string; color?: string }) {
  const a = -Math.PI / 2 + clamp(k) * Math.PI * 2;
  return (
    <G>
      <Circle cx={x} cy={y} r={r} fill="#1B2229" {...ST} strokeWidth={2} />
      {k > 0 && k < 1 && <Path d={`M${x},${y - r + 3} A${r - 3},${r - 3} 0 ${k > 0.5 ? 1 : 0} 1 ${x + Math.cos(a) * (r - 3)},${y + Math.sin(a) * (r - 3)}`} stroke={color} strokeWidth={3.5} fill="none" />}
      {k >= 1 && <Circle cx={x} cy={y} r={r - 3} stroke={colors.green} strokeWidth={3.5} fill="none" />}
      <Txt x={x} y={y + 3} text={text} size={7.5} />
    </G>
  );
}

function Drip({ x, y, t, len = 30, speed = 1.4, n = 3 }: { x: number; y: number; t: number; len?: number; speed?: number; n?: number }) {
  return (
    <G>
      {Array.from({ length: n }, (_, k) => {
        const ph = (t * speed + k / n) % 1;
        return <Circle key={k} cx={x} cy={y + ph * len} r={2} fill={BLOOD} opacity={1 - ph * 0.5} />;
      })}
    </G>
  );
}

/* ================= fa-1 ================= */

const DRS = ['D', 'R', 'S', 'A', 'B', 'C', 'D'];
const DRS_W = ['Danger', 'Response', 'Send help', 'Airway', 'Breathing', 'CPR', 'Defib'];

/** DRSABCD letters light up one by one, each with a tiny pictogram. */
export function Fa1Drsabcd({ t }: VP) {
  const T = t % 10.5;
  const i = Math.min(6, Math.floor(T / 1.4));
  return (
    <G>
      {DRS.map((l, k) => (
        <G key={k}>
          <Rect x={8 + k * 27} y={12} width={22} height={24} rx={6} fill={k === i ? colors.red : k < i ? '#2E3944' : '#1B2229'} {...ST} strokeWidth={2} />
          <Txt x={19 + k * 27} y={29} text={l} size={13} color={k === i ? '#FFFFFF' : colors.textDim} />
        </G>
      ))}
      <Rect x={20} y={46} width={160} height={78} rx={10} fill="#232C35" stroke="#2E3944" strokeWidth={2} />
      {i === 0 && (
        <G>
          <Path d="M70,98 L80,80 L90,98 Z" fill="#E8442A" {...ST} strokeWidth={2} />
          <Path d="M120,78 q8,-4 16,0 q8,4 16,0" stroke={colors.gold} strokeWidth={3} fill="none" />
          <Lbl x={100} y={114} text="Is it safe for ME?" size={8} />
        </G>
      )}
      {i === 1 && (
        <G>
          <TopBody x={100} y={64} s={0.6} />
          <Path d={`M${128 + Math.sin(t * 20) * 2},74 l-12,4`} stroke={SKIN} strokeWidth={5} strokeLinecap="round" />
          <Lbl x={100} y={114} text={'"Are you OK?"'} size={8} color={colors.gold} />
        </G>
      )}
      {i === 2 && (
        <G>
          <Phone x={80} y={84} lit={seg(T % 1.4, 0.3, 0.6) >= 1} />
          <AedBox x={124} y={84} />
          <Lbl x={100} y={114} text="911 + AED" size={8} />
        </G>
      )}
      {i === 3 && (
        <G>
          <SpinArrow cx={100} cy={86} r={18} from={200} sweep={-70 - eseg(T % 1.4, 0.1, 0.8) * 30} />
          <Lbl x={100} y={114} text="Tilt head, lift chin" size={8} />
        </G>
      )}
      {i === 4 && (
        <G>
          <Ellipse cx={100} cy={86} rx={26} ry={12 + Math.sin(t * 3) * 2} fill={SHIRT} {...ST} />
          <Lbl x={100} y={114} text="Watch 5-10 s" size={8} />
        </G>
      )}
      {i === 5 && (
        <G>
          <Hands x={100} y={84 + Math.abs(Math.sin(t * 5.8)) * 4} s={1.3} />
          <Lbl x={100} y={114} text="Push hard, push fast" size={8} />
        </G>
      )}
      {i === 6 && (
        <G>
          <AedBox x={100} y={82} s={1.4} />
          <Lbl x={100} y={114} text="Pads on, follow prompts" size={8} />
        </G>
      )}
      <Lbl x={100} y={138} text={`${DRS[i]} = ${DRS_W[i]}`} size={9} color={colors.gold} />
    </G>
  );
}

/** Three hazards in turn: crash (hazards + triangle behind), downed line (stay 35 ft back), gas (no switches). */
export function Fa1Danger({ t }: VP) {
  const T = t % 12;
  const p = phaseOf(T, [4, 8, 12]);
  const k = (T % 4) / 4;
  if (p === 0) {
    const tri = eseg(k, 0.25, 0.6);
    return (
      <G>
        <Rect x={0} y={20} width={200} height={50} fill="#2B2F33" />
        <Line x1={0} y1={45} x2={200} y2={45} stroke={colors.gold} strokeWidth={2} strokeDasharray="10 8" />
        <Rect x={0} y={70} width={200} height={26} fill="#6B6257" />
        <Rect x={0} y={96} width={200} height={54} fill="#3E5A2E" />
        <MiniCar x={((t * 70) % 280) - 40} y={66} s={0.55} color="#C9D2DA" rot={0} />
        <Path d="M180,58 l-18,0 m6,-6 l-6,6 l6,6" stroke="#FFFFFF" strokeWidth={2.5} fill="none" opacity={0.6} />
        <MiniCar x={60} y={94} s={0.7} color="#7A8B4A" />
        {Math.sin(t * 8) > 0 && (
          <G>
            <Circle cx={64} cy={80} r={3} fill="#FFB020" />
            <Circle cx={102} cy={80} r={3} fill="#FFB020" />
          </G>
        )}
        <G transform={`translate(${lerp(40, 160, tri)} ${lerp(130, 84, tri)})`}>
          <Path d="M0,-8 L8,6 L-8,6 Z" fill="#E8442A" {...ST} strokeWidth={1.8} />
        </G>
        <Lbl x={100} y={12} text="Traffic comes from the right" size={7.5} />
        <Lbl x={100} y={140} text="Hazards on, triangle BEHIND" size={8} color={colors.gold} />
      </G>
    );
  }
  if (p === 1) {
    const r = 24 + eseg(k, 0, 0.4) * 36;
    return (
      <G>
        <Rect x={0} y={0} width={200} height={150} fill="#3E5A2E" />
        <Rect x={22} y={10} width={6} height={60} fill="#7A5634" {...ST} strokeWidth={1.5} />
        <Path d="M25,16 Q60,40 96,84" stroke={OUT} strokeWidth={3} fill="none" />
        {[0, 1, 2].map((j) => {
          const ph = (t * 3 + j / 3) % 1;
          return <Path key={j} d={`M96,84 l${Math.cos(j * 2) * 8 * ph},${-6 * ph - 3}`} stroke="#FFE27A" strokeWidth={2} opacity={1 - ph} />;
        })}
        <Circle cx={96} cy={84} r={r} fill="none" stroke={colors.red} strokeWidth={2.5} strokeDasharray="6 4" />
        <Circle cx={170} cy={120} r={7} fill={colors.orange} {...ST} strokeWidth={1.5} />
        <Lbl x={150} y={104} text="35+ ft (10 m)" size={7.5} color={colors.red} />
        <Phone x={170} y={36} s={0.8} lit={k > 0.5} />
        <Lbl x={100} y={140} text="Stay back. Call 911, wait" size={8} color={colors.gold} />
      </G>
    );
  }
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill="#454A50" />
      <Rect x={30} y={60} width={26} height={48} rx={10} fill="#C9D2DA" {...ST} />
      <Circle cx={43} cy={54} r={7} fill={k > 0.6 ? colors.green : colors.red} {...ST} strokeWidth={2} />
      {[0, 1, 2, 3].map((j) => {
        const ph = (t * 0.4 + j / 4) % 1;
        return <Circle key={j} cx={60 + ph * 90} cy={70 + Math.sin(j * 2) * 16} r={10 + ph * 12} fill="#9BD86A" opacity={(1 - k * 0.8) * 0.3 * (1 - ph * 0.5)} />;
      })}
      <Rect x={160} y={40} width={14} height={20} rx={2} fill="#E9EEF2" {...ST} strokeWidth={1.5} />
      <Cross x={176} y={36} r={7} />
      <Rect x={70} y={112} width={110} height={30 - eseg(k, 0.2, 0.5) * 24} fill="#C0B8A8" {...ST} strokeWidth={2} />
      <Lbl x={125} y={22} text="No switches, no flames" size={7.5} color={colors.red} />
      <Lbl x={100} y={140} text="Air it out, shut the valve" size={8} color={colors.gold} />
    </G>
  );
}

/** Tap both shoulders, shout; no movement = unresponsive. Head-shaking crossed out. */
export function Fa1Response({ t }: VP) {
  const T = t % 6;
  const tap = T < 3.5 ? Math.abs(Math.sin(T * 9)) : 0;
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill="#3E5A2E" />
      <TopBody x={80} y={36} s={1.1} />
      <Path d={`M${114 + tap * 3},${54} l18,-6`} stroke={OUT} strokeWidth={8} strokeLinecap="round" />
      <Path d={`M${114 + tap * 3},${54} l18,-6`} stroke={SKIN} strokeWidth={5} strokeLinecap="round" />
      <Path d={`M${46 - tap * 3},${54} l-18,-6`} stroke={OUT} strokeWidth={8} strokeLinecap="round" />
      <Path d={`M${46 - tap * 3},${54} l-18,-6`} stroke={SKIN} strokeWidth={5} strokeLinecap="round" />
      {T < 3.5 && <Lbl x={150} y={22} text={'"ARE YOU OK?"'} size={9} color={OUT} bg={colors.gold} />}
      {T >= 3.5 && <Lbl x={150} y={22} text="No answer, no movement" size={7.5} />}
      <G transform="translate(160 92)">
        <Circle cx={0} cy={0} r={12} fill={SKIN} {...ST} strokeWidth={2} />
        <Path d={`M-18,${Math.sin(t * 14) * 3} l-6,0 M18,${-Math.sin(t * 14) * 3} l6,0`} stroke={colors.textDim} strokeWidth={2} />
        <Cross x={12} y={-12} r={6} />
        <Txt x={0} y={26} text="never shake" size={7} color={colors.red} />
      </G>
      <Lbl x={80} y={140} text={T >= 3.5 ? 'UNRESPONSIVE' : 'Tap shoulders + shout'} size={8.5} color={T >= 3.5 ? colors.red : colors.text} />
    </G>
  );
}

/** Point at people: one calls 911 on speaker (location first), one runs for the AED. */
export function Fa1Send({ t }: VP) {
  const T = t % 8;
  const run = eseg(T, 1.5, 4);
  const lines = ['1. Location', '2. What happened', '3. How many hurt'];
  const shown = Math.min(3, Math.floor(seg(T, 4, 7.4) * 3.2));
  return (
    <G>
      <Circle cx={30} cy={60} r={10} fill={SKIN} {...ST} strokeWidth={2} />
      <Rect x={20} y={70} width={20} height={30} rx={6} fill={colors.orange} {...ST} strokeWidth={2} />
      <Path d="M40,78 L64,66" stroke={SKIN} strokeWidth={5} strokeLinecap="round" />
      <Lbl x={44} y={42} text={'"You! Call 911"'} size={7.5} color={OUT} bg={colors.gold} />
      <G>
        <Circle cx={84} cy={60} r={9} fill={SKIN} {...ST} strokeWidth={2} />
        <Rect x={76} y={69} width={16} height={26} rx={5} fill="#E0B23C" {...ST} strokeWidth={2} />
        <Phone x={100} y={70} s={0.6} lit />
      </G>
      <G transform={`translate(${lerp(140, 196, run)} 0)`} opacity={1 - run * 0.6}>
        <Circle cx={0} cy={60} r={9} fill={SKIN} {...ST} strokeWidth={2} />
        <Rect x={-8} y={69} width={16} height={26} rx={5} fill={colors.blue} {...ST} strokeWidth={2} />
      </G>
      {run > 0.9 && <AedBox x={170} y={84} s={0.9} />}
      <Lbl x={160} y={42} text={'"You! Get the AED"'} size={7.5} color={OUT} bg={colors.gold} />
      <Rect x={16} y={106} width={168} height={38} rx={8} fill="#1B2229" stroke="#2E3944" strokeWidth={2} />
      {lines.slice(0, Math.max(1, shown)).map((l, i) => (
        <Txt key={i} x={26 + i * 54} y={128} text={l} size={7} anchor="start" color={i === 0 ? colors.gold : colors.text} />
      ))}
      <Txt x={100} y={116} text="ON SPEAKER" size={6.5} color={colors.textDim} />
    </G>
  );
}

/** Side profile: head tilts back, chin lifts, the tongue comes off the back of the throat. */
export function Fa1Airway({ t }: VP) {
  const T = t % 6;
  const k = eseg(T, 1, 2.6) * (1 - eseg(T, 5.2, 5.9));
  const ang = -k * 22;
  const open = k > 0.6;
  return (
    <G>
      <Rect x={0} y={118} width={200} height={32} fill="#3A3F44" />
      <Rect x={110} y={84} width={100} height={36} rx={12} fill={SHIRT} {...ST} />
      <G transform={`rotate(${ang} 110 104)`}>
        <Path d="M110,92 Q90,86 74,84 L70,118 L112,120 Z" fill={SKIN} {...ST} />
        <Circle cx={58} cy={96} r={26} fill={SKIN} {...ST} />
        <Path d="M34,104 Q28,76 52,70 Q44,90 40,110 Z" fill="#4A3222" />
        <Path d="M50,72 L58,62 Q62,60 64,70 Q72,70 76,76 Q84,76 86,86" fill={SKIN} {...ST} strokeWidth={2} />
        {/* airway cutaway */}
        <Path d="M66,78 Q80,86 84,100 L84,118" stroke="#5A2A30" strokeWidth={6} fill="none" />
        <Ellipse cx={open ? 76 : 80} cy={open ? 84 : 92} rx={8} ry={5} fill="#D85A6A" stroke={OUT} strokeWidth={1.2} />
        <Path d="M30,62 Q44,58 56,66" stroke={SKIN_D} strokeWidth={8} strokeLinecap="round" fill="none" />
        <Path d="M96,64 Q92,74 84,84" stroke={SKIN_D} strokeWidth={5} strokeLinecap="round" fill="none" />
      </G>
      {open ? <Check x={150} y={40} r={9} /> : <Cross x={150} y={40} r={9} />}
      <Lbl x={150} y={60} text={open ? 'AIRWAY OPEN' : 'TONGUE BLOCKS'} size={8} color={open ? colors.green : colors.red} />
      <Lbl x={44} y={30} text="palm on forehead" size={7} />
      <Lbl x={120} y={20} text="fingers under chin bone" size={7} />
      <Lbl x={100} y={140} text="Head tilt, chin lift" size={8.5} color={colors.gold} />
    </G>
  );
}

/** Two chest traces over a 10-second window: regular breathing vs occasional gasps. */
export function Fa1Breathing({ t }: VP) {
  const T = t % 10;
  const W = 160;
  const trace = (fn: (s: number) => number, y: number) => {
    const pts: string[] = [];
    for (let i = 0; i <= 80; i++) {
      const s = (i / 80) * 10;
      if (s > T) break;
      pts.push(`${i ? 'L' : 'M'}${20 + (i / 80) * W},${y - fn(s) * 16}`);
    }
    return pts.join(' ');
  };
  const normal = (s: number) => 0.5 - 0.5 * Math.cos((s / 4) * Math.PI * 2);
  const gasp = (s: number) => {
    for (const g of [2.3, 7.4]) {
      const x = s - g;
      if (x > 0 && x < 0.7) return x < 0.15 ? x / 0.15 : 1 - (x - 0.15) / 0.55;
    }
    return 0;
  };
  return (
    <G>
      <Clock x={176} y={22} r={14} k={T / 10} text={`${Math.floor(T)}s`} color={colors.gold} />
      <Txt x={20} y={18} text="Look, listen, feel" size={8} anchor="start" />
      <Rect x={14} y={30} width={172} height={46} rx={8} fill="#1B2229" stroke="#2E3944" strokeWidth={1.5} />
      <Path d={trace(normal, 66)} stroke={colors.green} strokeWidth={2.5} fill="none" />
      <Lbl x={52} y={38} text="NORMAL: regular" size={7} color={colors.green} />
      <Rect x={14} y={82} width={172} height={46} rx={8} fill="#1B2229" stroke="#2E3944" strokeWidth={1.5} />
      <Path d={trace(gasp, 118)} stroke={colors.red} strokeWidth={2.5} fill="none" />
      <Lbl x={62} y={90} text="GASPING: not normal" size={7} color={colors.red} />
      <Lbl x={100} y={142} text="Gasping or none = start CPR" size={8.5} color={colors.gold} />
    </G>
  );
}

/** Hands on the lower breastbone pumping; then AED pads go on and everyone stands clear. */
export function Fa1CprAed({ t }: VP) {
  const T = t % 9;
  const cpr = T < 4.5;
  const push = cpr ? Math.abs(Math.sin(T * Math.PI * (110 / 60))) : 0;
  const pad1 = eseg(T, 5, 5.8);
  const pad2 = eseg(T, 6, 6.8);
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill="#3E5A2E" />
      <TopBody x={70} y={22} s={1.5} press={push > 0.6 ? 1 : 0} />
      <Line x1={70} y1={46} x2={70} y2={86} stroke="#3E6A98" strokeWidth={2} />
      {cpr && <Hands x={70} y={74} s={1 - push * 0.15} />}
      {!cpr && (
        <G>
          <Rect x={lerp(160, 52, pad1) - 7} y={lerp(110, 54, pad1) - 5} width={14} height={10} rx={2} fill={GAUZE} {...ST} strokeWidth={1.5} />
          <Rect x={lerp(160, 92, pad2) - 7} y={lerp(110, 88, pad2) - 5} width={14} height={10} rx={2} fill={GAUZE} {...ST} strokeWidth={1.5} transform={`rotate(-30 ${lerp(160, 92, pad2)} ${lerp(110, 88, pad2)})`} />
          <AedBox x={160} y={112} s={1.2} />
        </G>
      )}
      {cpr ? (
        <G>
          <Lbl x={152} y={30} text="100-120 / min" size={8} color={colors.gold} />
          <Lbl x={152} y={48} text="2 in (5 cm) deep" size={8} />
          <Lbl x={152} y={66} text="full recoil" size={8} />
          <Lbl x={100} y={140} text="Lower half of breastbone" size={8.5} color={colors.gold} />
        </G>
      ) : (
        <G>
          <Lbl x={40} y={14} text="upper right" size={7} />
          <Lbl x={130} y={80} text="lower left side" size={7} />
          <Lbl x={100} y={140} text={T > 7.5 ? '"EVERYONE CLEAR!"' : 'Pads where the AED shows'} size={8.5} color={T > 7.5 ? colors.red : colors.gold} />
        </G>
      )}
    </G>
  );
}

/** Recovery position in four moves, top-down. */
export function Fa1Recovery({ t }: VP) {
  const T = t % 10;
  const step = Math.min(4, Math.floor(T / 2));
  const k = eseg(T % 2, 0.1, 1.2);
  const labels = ['Near arm out', 'Far hand to cheek', 'Far knee up', 'Roll toward you', 'Tilt head, check'];
  const nearA = step > 0 ? 1 : step === 0 ? k : 0;
  const farA = step > 1 ? 1 : step === 1 ? k : 0;
  const knee = step > 2 ? 1 : step === 2 ? k : 0;
  const roll = step > 3 ? 1 : step === 3 ? k : 0;
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill="#3E5A2E" />
      {roll < 1 && (
        <G opacity={1 - roll}>
          <Path d={`M92,86 L${lerp(90, 76, knee)},${lerp(140, 112, knee)}`} stroke={OUT} strokeWidth={13} strokeLinecap="round" />
          <Path d={`M92,86 L${lerp(90, 76, knee)},${lerp(140, 112, knee)}`} stroke={PANTS} strokeWidth={9} strokeLinecap="round" />
          {knee > 0.3 && <Circle cx={lerp(90, 72, knee)} cy={lerp(112, 104, knee)} r={7} fill="#4A5462" {...ST} strokeWidth={1.5} />}
          <Path d="M108,86 L112,140" stroke={OUT} strokeWidth={13} strokeLinecap="round" />
          <Path d="M108,86 L112,140" stroke={PANTS} strokeWidth={9} strokeLinecap="round" />
          <Rect x={84} y={38} width={32} height={52} rx={10} fill={SHIRT} {...ST} />
          <Path d={`M114,44 L${lerp(126, 136, nearA)},${lerp(84, 30, nearA)}`} stroke={OUT} strokeWidth={9} strokeLinecap="round" />
          <Path d={`M114,44 L${lerp(126, 136, nearA)},${lerp(84, 30, nearA)}`} stroke={SHIRT} strokeWidth={6} strokeLinecap="round" />
          <Circle cx={100} cy={26} r={12} fill={SKIN} {...ST} />
          <Path d={`M86,44 L${lerp(74, 108, farA)},${lerp(84, 30, farA)}`} stroke={OUT} strokeWidth={9} strokeLinecap="round" />
          <Path d={`M86,44 L${lerp(74, 108, farA)},${lerp(84, 30, farA)}`} stroke={SHIRT} strokeWidth={6} strokeLinecap="round" />
        </G>
      )}
      {roll > 0 && (
        <G opacity={roll}>
          <Path d="M100,90 L98,140" stroke={OUT} strokeWidth={12} strokeLinecap="round" />
          <Path d="M100,90 L98,140" stroke="#2F3742" strokeWidth={8} strokeLinecap="round" />
          <Path d="M104,88 L134,96 L132,124" stroke={OUT} strokeWidth={13} strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <Path d="M104,88 L134,96 L132,124" stroke={PANTS} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <Rect x={90} y={38} width={22} height={54} rx={10} fill={SHIRT} {...ST} />
          <Path d="M98,44 L132,40 L140,18" stroke={OUT} strokeWidth={8} strokeLinecap="round" fill="none" />
          <Path d="M98,44 L132,40 L140,18" stroke="#3E6A98" strokeWidth={5} strokeLinecap="round" fill="none" />
          <Circle cx={104} cy={26} r={12} fill={SKIN} {...ST} />
          <Path d="M108,46 L124,50 L114,30" stroke={OUT} strokeWidth={8} strokeLinecap="round" fill="none" />
          <Path d="M108,46 L124,50 L114,30" stroke={SHIRT} strokeWidth={5} strokeLinecap="round" fill="none" />
        </G>
      )}
      <Ellipse cx={172} cy={70} rx={9} ry={16} fill={colors.orange} {...ST} strokeWidth={2} />
      <Txt x={172} y={98} text="YOU" size={7} color={colors.orange} />
      <Lbl x={100} y={142} text={`${step + 1}. ${labels[step]}`} size={9} color={colors.gold} />
    </G>
  );
}

/* ================= fa-2 ================= */

/** Life-threatening signs: spurting, pooling, soaking through. Gloves first. */
export function Fa2Recognize({ t }: VP) {
  const T = t % 9;
  const p = phaseOf(T, [3, 6, 9]);
  const labels = ['Spurting / pumping', 'Pooling on the ground', 'Soaking through dressings'];
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill="#2A3138" />
      <LimbH x0={-10} x1={190} y={70} w={30} />
      <Ellipse cx={120} cy={70} rx={9} ry={5} fill={BLOOD_D} />
      {p === 0 &&
        [0, 1, 2, 3].map((k) => {
          const ph = (t * 1.3 + k / 4) % 1;
          const a = 24 * (0.6 + 0.4 * Math.max(0, Math.sin(t * 8)));
          return <Circle key={k} cx={120 + ph * a} cy={66 - Math.sin(ph * Math.PI) * a} r={3 - ph} fill={BLOOD} />;
        })}
      {p === 1 && <Ellipse cx={124} cy={100} rx={20 + seg(T, 3, 6) * 44} ry={6 + seg(T, 3, 6) * 10} fill={BLOOD_D} />}
      {p === 2 && (
        <G>
          <Rect x={104} y={56} width={32} height={26} rx={4} fill={lerpColor('#F4F1EA', BLOOD, seg(T, 6, 8))} {...ST} strokeWidth={2} />
          <Drip x={128} y={84} t={t} len={22} />
        </G>
      )}
      <G transform="translate(36 116)">
        <Path d="M-10,12 L-10,-2 L-8,-12 L-5,-12 L-4,-4 L-3,-14 L0,-14 L1,-4 L2,-13 L5,-13 L5,-3 L7,-10 L10,-9 L9,3 L8,12 Z" fill="#5A9BE0" {...ST} strokeWidth={1.8} />
        <Txt x={0} y={26} text="gloves first" size={7} />
      </G>
      <Lbl x={130} y={22} text="LIFE-THREATENING" size={8} color={colors.red} />
      <Lbl x={130} y={128} text={labels[p]} size={8.5} color={colors.gold} />
    </G>
  );
}

/** Press on gauze; when it soaks, a fresh pad goes on top. Never peel the old one off. */
export function Fa2Pressure({ t }: VP) {
  const T = t % 8;
  const pads = T < 3 ? 1 : T < 5.5 ? 2 : 3;
  const sat = T < 3 ? seg(T, 0.5, 3) : T < 5.5 ? seg(T, 3, 5.5) * 0.5 : 0.1;
  const press = Math.sin(t * 2) * 1.5;
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill="#2A3138" />
      <LimbH x0={-10} x1={210} y={92} w={36} />
      {Array.from({ length: pads }, (_, k) => (
        <Rect key={k} x={78 + k} y={74 - k * 5 + press} width={44} height={28} rx={5} fill={k === pads - 1 ? lerpColor(GAUZE, BLOOD, sat) : lerpColor(GAUZE, BLOOD, 0.85)} {...ST} strokeWidth={2} />
      ))}
      <Path d={`M84,${58 - pads * 5 + press} q16,-26 32,0 l0,14 l-32,0 Z`} fill="#4F8FD8" {...ST} strokeWidth={2} />
      <Arrow x1={100} y1={14} x2={100} y2={34 - pads * 4} color={colors.gold} />
      <G transform="translate(160 54)">
        <Rect x={-14} y={-10} width={28} height={20} rx={3} fill={lerpColor(GAUZE, BLOOD, 0.9)} {...ST} strokeWidth={1.5} />
        <Arrow x1={0} y1={-12} x2={14} y2={-34} color={colors.red} w={2} />
        <Cross x={16} y={-12} r={6} />
      </G>
      <Lbl x={100} y={130} text={pads > 1 ? 'Soaked? Stack more on top' : 'Press hard. No peeking'} size={8.5} color={colors.gold} />
    </G>
  );
}

/** Limb with a ruler: the band slides to 2-3 in above the wound; a joint is crossed out. */
export function Fa2TqPlace({ t }: VP) {
  const T = t % 8;
  const near = T > 4;
  const wound = near ? 132 : 150;
  const target = near ? 82 : 150 - 2.5 * 14;
  const k = eseg(T % 4, 0.4, 1.8);
  const x = lerp(190, target, k);
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill="#2A3138" />
      <Rect x={-20} y={40} width={30} height={70} rx={8} fill={SHIRT} {...ST} />
      <Path d="M8,58 L200,64 L200,90 L8,96 Z" fill={SKIN} {...ST} />
      <Path d="M100,60 q6,17 0,34" stroke={SKIN_D} strokeWidth={2.5} fill="none" />
      <Txt x={100} y={52} text="JOINT" size={7} color={colors.textDim} />
      <Ellipse cx={wound} cy={77} rx={7} ry={4} fill={BLOOD_D} />
      <Rect x={x - 6} y={54} width={12} height={46} rx={3} fill="#22262B" {...ST} strokeWidth={1.5} />
      {[0, 1, 2, 3].map((i) => (
        <G key={i}>
          <Line x1={wound - i * 14} y1={106} x2={wound - i * 14} y2={114} stroke="#FFFFFF" strokeWidth={1.5} />
          <Txt x={wound - i * 14} y={123} text={`${i}`} size={7} color={colors.textDim} />
        </G>
      ))}
      <Line x1={wound} y1={110} x2={wound - 42} y2={110} stroke="#FFFFFF" strokeWidth={1.5} />
      <Arrow x1={60} y1={22} x2={20} y2={22} color={colors.red} w={2} />
      <Txt x={64} y={25} text="heart" size={7} anchor="start" color={colors.red} />
      {near && <Cross x={100} y={36} r={7} />}
      <Lbl x={100} y={140} text={near ? 'Near a joint? Go above it' : '2-3 in above the wound'} size={8.5} color={colors.gold} />
    </G>
  );
}

/** Strap pulled, windlass twisted until the bleeding stops, locked, time written. */
export function Fa2TqTighten({ t }: VP) {
  const T = t % 9;
  const strap = eseg(T, 0.3, 1.5);
  const turn = eseg(T, 1.8, 4.5);
  const flow = Math.max(0, 1 - turn * 1.1);
  const locked = T > 4.8;
  const timed = T > 6;
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill="#2A3138" />
      <LimbH x0={-10} x1={210} y={84} w={34} />
      <Ellipse cx={150} cy={84} rx={7} ry={4} fill={BLOOD_D} />
      {flow > 0.02 &&
        [0, 1, 2].map((k) => {
          const ph = (t * 1.3 + k / 3) % 1;
          return <Circle key={k} cx={150 + ph * 22 * flow} cy={80 - Math.sin(ph * Math.PI) * 20 * flow} r={2.5} fill={BLOOD} />;
        })}
      <Rect x={98} y={62 + strap * 2} width={14} height={44 - strap * 4} rx={3} fill="#22262B" {...ST} strokeWidth={1.5} />
      <Path d={`M105,106 L105,${112 + (1 - strap) * 16}`} stroke="#22262B" strokeWidth={8} />
      <G transform={`rotate(${turn * 540} 105 56)`}>
        <Rect x={86} y={52} width={38} height={8} rx={4} fill="#5A6168" {...ST} strokeWidth={1.5} />
      </G>
      {locked && (
        <G>
          <Path d="M84,60 l0,-8 l4,0 M126,60 l0,-8 l-4,0" stroke={colors.green} strokeWidth={3} fill="none" />
        </G>
      )}
      {timed && (
        <G>
          <Rect x={118} y={22} width={58} height={18} rx={3} fill="#F2EEE8" {...ST} strokeWidth={1.5} />
          <Txt x={147} y={34} text="TQ 2:14 PM" size={7.5} color={colors.red} />
        </G>
      )}
      {T > 2 && T < 4.8 && <Lbl x={44} y={30} text={'"ARGH!"'} size={8} color={OUT} bg={colors.gold} />}
      <Lbl x={100} y={140} text={T < 1.8 ? 'Pull the strap tight' : T < 4.8 ? 'Twist until it STOPS' : timed ? 'Time it. Never loosen' : 'Lock it in the clip'} size={8.5} color={colors.gold} />
    </G>
  );
}

/** Junctional wound packed then pressed; impaled object padded on both sides. */
export function Fa2Pack({ t }: VP) {
  const T = t % 10;
  if (T < 5) {
    const fill = Math.min(1, seg(T, 0.4, 3));
    return (
      <G>
        <Rect x={0} y={0} width={200} height={150} fill="#2A3138" />
        <Rect x={-10} y={30} width={80} height={90} rx={14} fill="#3D5A80" {...ST} />
        <Path d="M60,50 L200,58 L200,110 L60,116 Z" fill={SKIN} {...ST} />
        <Ellipse cx={80} cy={78} rx={14} ry={8} fill={BLOOD_D} {...ST} strokeWidth={1.5} />
        <Ellipse cx={80} cy={78} rx={13 * fill} ry={7 * fill} fill={GAUZE} />
        {T < 3 && <Path d={`M${120 - (T % 1) * 30},${30 + (T % 1) * 40} l-10,6`} stroke={GAUZE} strokeWidth={6} strokeLinecap="round" />}
        {T >= 3 && <Path d="M64,42 q16,-22 32,0 l0,14 l-32,0 Z" fill="#4F8FD8" {...ST} strokeWidth={2} />}
        <Lbl x={140} y={22} text="Groin: no tourniquet" size={7.5} color={colors.red} />
        <Lbl x={100} y={140} text={T < 3 ? 'Pack gauze deep, fill it' : 'Then press hard and hold'} size={8.5} color={colors.gold} />
      </G>
    );
  }
  const pads = seg(T, 5.6, 7.4);
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill="#2A3138" />
      <LimbH x0={-10} x1={210} y={88} w={34} />
      {pads > 0.3 && <Rect x={70} y={72} width={18} height={32} rx={8} fill={GAUZE} {...ST} strokeWidth={1.5} />}
      {pads > 0.8 && <Rect x={112} y={72} width={18} height={32} rx={8} fill={GAUZE} {...ST} strokeWidth={1.5} />}
      <Path d="M98,88 L92,40 L104,38 L104,88 Z" fill="#B8C2CC" {...ST} strokeWidth={2} />
      <Arrow x1={140} y1={44} x2={140} y2={20} color={colors.red} w={2} />
      <Cross x={154} y={30} r={7} />
      <Txt x={166} y={52} text="don't pull" size={7} color={colors.red} />
      <Lbl x={100} y={140} text="Impaled? Leave it, pad both sides" size={8.5} color={colors.gold} />
    </G>
  );
}

/** Lean forward, pinch the soft part 10-15 min. Head back crossed out. */
export function Fa2Nosebleed({ t }: VP) {
  const T = t % 9;
  const bad = T < 2.5;
  const ang = bad ? -18 : 18;
  const clockK = seg(T, 3, 8.5);
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill="#2B3440" />
      <Path d="M30,150 L36,108 Q46,96 66,96 Q84,98 92,110 L98,150 Z" fill="#C24A3A" {...ST} />
      <G transform={`rotate(${ang} 64 96)`}>
        <Circle cx={68} cy={66} r={28} fill={SKIN} {...ST} />
        <Path d="M40,62 Q40,36 68,38 Q88,40 92,52 Q74,48 58,52 Q46,58 46,74 Z" fill="#4A3222" />
        <Path d="M94,56 L102,72 Q102,78 96,78" fill={SKIN} {...ST} strokeWidth={2} />
        {!bad && <Circle cx={97} cy={72} r={5} fill={SKIN_D} {...ST} strokeWidth={1.5} />}
      </G>
      {bad ? (
        <G>
          <Path d="M88,74 q-10,10 -26,16" stroke={BLOOD} strokeWidth={3} fill="none" />
          <Cross x={130} y={40} r={9} />
          <Lbl x={140} y={62} text="Not back: blood to throat" size={7.5} color={colors.red} />
        </G>
      ) : (
        <G>
          <Clock x={160} y={50} r={18} k={clockK} text={`${Math.floor(clockK * 15)}m`} color={colors.green} />
          <Lbl x={150} y={84} text="soft part, below bone" size={7.5} />
        </G>
      )}
      <Lbl x={100} y={140} text={bad ? 'Head back is a myth' : 'Lean forward, pinch 10-15 min'} size={8.5} color={colors.gold} />
    </G>
  );
}

/** Minor cut: press, rinse, cover. */
export function Fa2MinorCut({ t }: VP) {
  const T = t % 9;
  const step = phaseOf(T, [3, 6, 9]);
  const labels = ['1. Press until it stops', '2. Rinse with running water', '3. Clean bandage on'];
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill="#2A3138" />
      <LimbH x0={-10} x1={210} y={86} w={36} />
      <Path d="M84,86 q16,4 32,0" stroke={BLOOD_D} strokeWidth={3} strokeLinecap="round" fill="none" />
      {step === 0 && (
        <G>
          <Rect x={80} y={72} width={40} height={26} rx={5} fill={GAUZE} {...ST} strokeWidth={2} />
          <Path d="M84,58 q16,-24 32,0 l0,14 l-32,0 Z" fill="#4F8FD8" {...ST} strokeWidth={2} />
        </G>
      )}
      {step === 1 && (
        <G>
          <Rect x={92} y={0} width={16} height={22} fill="#C9D2DA" {...ST} strokeWidth={2} />
          <Rect x={96} y={22} width={8} height={46} fill="#8FD0FF" opacity={0.85} strokeDasharray="4 3" />
          {[0, 1, 2, 3].map((k) => {
            const ph = (t * 3 + k / 4) % 1;
            return <Circle key={k} cx={100 + (k % 2 ? 1 : -1) * (8 + ph * 24)} cy={70 + ph * ph * 30} r={2} fill="#8FD0FF" opacity={1 - ph} />;
          })}
        </G>
      )}
      {step === 2 && <Rect x={76} y={74} width={48} height={24} rx={10} fill="#E8C9A0" {...ST} strokeWidth={2} />}
      <Lbl x={100} y={22} text="Doctor: gaping, deep, dirty, 10+ min" size={7} color={colors.red} />
      <Lbl x={100} y={136} text={labels[step]} size={8.5} color={colors.gold} />
    </G>
  );
}

/* ================= fa-3 ================= */

/** Stop, drop, roll: standing figure with a burning sleeve drops and rolls until the flames die. */
export function Fa3Stop({ t }: VP) {
  const T = t % 7;
  const drop = eseg(T, 1, 1.8);
  const rolling = T > 2;
  const fire = T < 2 ? 1 : Math.max(0, 1 - (T - 2) / 2.6);
  const rx = rolling ? Math.sin((T - 2) * 4) * 18 : 0;
  return (
    <G>
      <Rect x={0} y={120} width={200} height={30} fill="#4A4F55" />
      <G transform={`translate(${100 + rx} 120) rotate(${-drop * 90 + (rolling ? Math.sin((T - 2) * 4) * 20 : 0)} 0 -6)`}>
        <Path d="M-6,0 L-4,-44 L6,-44 L8,0 Z" fill={PANTS} {...ST} strokeWidth={2} />
        <Rect x={-9} y={-82} width={18} height={40} rx={6} fill={SHIRT} {...ST} strokeWidth={2} />
        <Circle cx={0} cy={-92} r={10} fill={SKIN} {...ST} strokeWidth={2} />
        {drop > 0.9 && <Path d="M4,-80 L10,-92 L6,-98" stroke={SKIN} strokeWidth={5} strokeLinecap="round" fill="none" />}
        <Flame x={8} y={-56} s={fire * 0.9} t={t} />
        <Flame x={-2} y={-66} s={fire * 0.7} t={t} phase={2} />
      </G>
      <Lbl x={100} y={16} text={T < 1 ? 'STOP: do not run' : T < 2 ? 'DROP: hands over face' : fire > 0 ? 'ROLL: smother the flames' : 'Flames out'} size={9} color={colors.gold} />
      <Lbl x={100} y={138} text="Electrical? Power off first" size={8} />
    </G>
  );
}

/** Arm under the tap while a clock runs to 20 minutes and the burn fades from angry red. */
export function Fa3Cool({ t }: VP) {
  const T = t % 8;
  const k = seg(T, 0.6, 6.6);
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill="#3A434C" />
      <Rect x={78} y={0} width={14} height={30} fill="#C9D2DA" {...ST} strokeWidth={2} />
      <Path d="M78,30 Q78,44 85,48 Q92,44 92,30 Z" fill="#C9D2DA" {...ST} strokeWidth={2} />
      <Rect x={81} y={48} width={8} height={36} fill="#8FD0FF" opacity={0.85} />
      <LimbH x0={-10} x1={170} y={98} w={30} />
      <Ellipse cx={85} cy={98} rx={28} ry={10} fill={lerpColor('#E83A30', '#E8A090', k)} stroke="#A83A30" strokeWidth={1.5} />
      {[0, 1, 2, 3].map((j) => {
        const ph = (t * 3 + j / 4) % 1;
        return <Circle key={j} cx={85 + (j % 2 ? 1 : -1) * (6 + ph * 26)} cy={84 + ph * ph * 30} r={2} fill="#8FD0FF" opacity={1 - ph} />;
      })}
      <Clock x={160} y={40} r={20} k={k} text={`${Math.floor(k * 20)}:00`} />
      <Lbl x={150} y={72} text="cool, not icy" size={7.5} />
      <Lbl x={100} y={138} text="20 minutes, within 3 hours" size={8.5} color={colors.gold} />
    </G>
  );
}

/** Ice, butter, toothpaste each slide toward the burn and get crossed out; blister left alone. */
export function Fa3Myths({ t }: VP) {
  const T = t % 9;
  const i = Math.min(3, Math.floor(T / 2.2));
  const k = eseg(T % 2.2, 0.2, 1);
  const items = ['ICE', 'BUTTER', 'TOOTHPASTE'];
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill="#2A3138" />
      <LimbH x0={-10} x1={210} y={96} w={34} />
      <Ellipse cx={100} cy={96} rx={30} ry={11} fill="#E06050" stroke="#A83A30" strokeWidth={1.5} />
      <Ellipse cx={108} cy={93} rx={7} ry={5} fill="#F6E6D8" stroke="#C9A08A" strokeWidth={1} />
      {i < 3 && (
        <G transform={`translate(${lerp(40, 92, k)} ${lerp(30, 70, k)})`}>
          {i === 0 && <Rect x={-8} y={-8} width={16} height={16} rx={2} fill="#DDF3FF" {...ST} strokeWidth={1.5} />}
          {i === 1 && <Rect x={-12} y={-5} width={24} height={10} rx={2} fill="#F7E07A" {...ST} strokeWidth={1.5} />}
          {i === 2 && <Rect x={-14} y={-4} width={28} height={8} rx={3} fill="#E9EEF2" {...ST} strokeWidth={1.5} />}
        </G>
      )}
      {i < 3 && k > 0.8 && <Cross x={118} y={62} r={9} />}
      {i < 3 && <Lbl x={100} y={22} text={`NO ${items[i]}`} size={9} color={colors.red} />}
      {i === 3 && (
        <G>
          <Circle cx={108} cy={93} r={12} fill="none" stroke={colors.green} strokeWidth={2} strokeDasharray="3 3" />
          <Lbl x={100} y={22} text="Leave blisters intact" size={9} color={colors.green} />
        </G>
      )}
      <Lbl x={100} y={138} text="Water only. They trap heat" size={8.5} color={colors.gold} />
    </G>
  );
}

/** Ring and watch slide off before swelling; stuck fabric stays, cut around it. */
export function Fa3Remove({ t }: VP) {
  const T = t % 8;
  const watch = eseg(T, 0.6, 1.8);
  const ring = eseg(T, 2, 3.2);
  const swell = seg(T, 3.6, 5.5);
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill="#2A3138" />
      <Rect x={-10} y={70 - swell * 2} width={150} height={32 + swell * 4} rx={16} fill={SKIN} {...ST} />
      <Path d={`M136,${68 - swell * 2} L176,72 L176,80 L150,82 L180,86 L180,94 L136,${104 + swell * 2} Z`} fill={SKIN} {...ST} strokeWidth={2} />
      <Ellipse cx={64} cy={86} rx={30} ry={11} fill="#E06050" stroke="#A83A30" strokeWidth={1.5} />
      <Path d="M54,80 l12,-3 l5,8 l-10,6 Z" fill="#3A2A22" />
      <Lbl x={60} y={118} text="stuck: leave it, cut around" size={7} color={colors.gold} />
      <G transform={`translate(${watch * 90} ${-watch * 50})`} opacity={1 - watch * 0.5}>
        <Rect x={118} y={66} width={9} height={40} rx={3} fill="#3A3F45" {...ST} strokeWidth={1.5} />
        <Circle cx={122} cy={70} r={6} fill="#E9EEF2" {...ST} strokeWidth={1.5} />
      </G>
      <G transform={`translate(${ring * 40} ${-ring * 30})`} opacity={1 - ring * 0.5}>
        <Rect x={166} y={84} width={5} height={12} rx={2} fill={colors.gold} {...ST} strokeWidth={1.2} />
      </G>
      <Lbl x={100} y={22} text={swell > 0.2 ? 'Swelling starts: glad they are off' : 'Rings, watch off EARLY'} size={8.5} color={colors.gold} />
    </G>
  );
}

/** Cling film laid lengthwise in strips; wrapping round tightly and cotton wool crossed out. */
export function Fa3Cover({ t }: VP) {
  const T = t % 8;
  const lay = eseg(T, 0.4, 2.4);
  const bad = T > 4.5;
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill="#2A3138" />
      <LimbH x0={-10} x1={210} y={80} w={36} />
      <Ellipse cx={100} cy={80} rx={34} ry={12} fill="#E08070" stroke="#A83A30" strokeWidth={1.5} />
      {!bad && <Rect x={56} y={64} width={88 * lay} height={32} rx={6} fill="#DDEFFF" opacity={0.5} stroke="#9ED4F5" strokeWidth={1.5} />}
      {!bad && <Rect x={52 + 88 * lay} y={60} width={10} height={40} rx={4} fill="#DDEFFF" {...ST} strokeWidth={1.5} />}
      {bad && (
        <G>
          {[0, 1, 2].map((j) => (
            <Path key={j} d={`M${84 + j * 12},58 l-6,44`} stroke="#9ED4F5" strokeWidth={4} />
          ))}
          <Cross x={150} y={46} r={8} />
          <Lbl x={150} y={30} text="not wrapped tight" size={7.5} color={colors.red} />
          <G transform="translate(40 120)">
            {[-6, 0, 6].map((dx, j) => (
              <Circle key={j} cx={dx} cy={j === 1 ? -4 : 0} r={6} fill="#FFFFFF" {...ST} strokeWidth={1.2} />
            ))}
            <Cross x={14} y={-10} r={6} />
          </G>
          <Txt x={80} y={124} text="no cotton wool" size={7} anchor="start" color={colors.red} />
        </G>
      )}
      {!bad && <Lbl x={100} y={130} text="Lay it on lengthwise, loosely" size={8.5} color={colors.gold} />}
    </G>
  );
}

/** Their palm (with fingers) is ~1% of the body; burns are measured in palms. */
export function Fa3Palm({ t }: VP) {
  const T = t % 8;
  const k = eseg(T, 0.5, 2);
  const second = eseg(T, 3, 4.5);
  const palm = (x: number, y: number, o: number) => (
    <G opacity={o}>
      <Ellipse cx={x} cy={y + 6} rx={14} ry={13} fill="#FFFFFF" fillOpacity={0.25} stroke="#FFFFFF" strokeWidth={2} strokeDasharray="4 3" />
      {[-9, -3, 3, 9].map((dx, i) => (
        <Rect key={i} x={x + dx - 2.5} y={y - 18 - (i === 1 || i === 2 ? 3 : 0)} width={5} height={14} rx={2.5} fill="#FFFFFF" fillOpacity={0.25} stroke="#FFFFFF" strokeWidth={1.5} />
      ))}
    </G>
  );
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill="#2A3138" />
      <LimbH x0={-10} x1={210} y={82} w={44} />
      <Ellipse cx={100} cy={82} rx={42} ry={16} fill="#E06050" stroke="#A83A30" strokeWidth={1.5} />
      {palm(lerp(30, 80, k), lerp(130, 86, k), 1)}
      {palm(120, 86, second)}
      <Lbl x={100} y={22} text="Palm + fingers = about 1%" size={8.5} color={colors.gold} />
      <Lbl x={100} y={134} text={second > 0.5 ? '2 palms: get medical help' : 'Use THEIR hand, not yours'} size={8.5} color={second > 0.5 ? colors.red : colors.text} />
    </G>
  );
}

/** Body outline with the special areas lighting up, then the burn types that always need help. */
export function Fa3WhenHelp({ t }: VP) {
  const T = t % 8;
  const glow = 0.5 + 0.5 * Math.sin(t * 4);
  const spots: [number, number][] = [
    [60, 26],
    [36, 82],
    [84, 82],
    [52, 132],
    [68, 132],
    [60, 86],
    [42, 58],
    [78, 58],
  ];
  return (
    <G>
      <Circle cx={60} cy={26} r={12} fill={SKIN} {...ST} strokeWidth={2} />
      <Rect x={46} y={40} width={28} height={46} rx={8} fill={SKIN} {...ST} strokeWidth={2} />
      <Path d="M46,46 L36,82 M74,46 L84,82" stroke={OUT} strokeWidth={9} strokeLinecap="round" />
      <Path d="M46,46 L36,82 M74,46 L84,82" stroke={SKIN} strokeWidth={6} strokeLinecap="round" />
      <Path d="M54,86 L52,132 M66,86 L68,132" stroke={OUT} strokeWidth={10} strokeLinecap="round" />
      <Path d="M54,86 L52,132 M66,86 L68,132" stroke={SKIN} strokeWidth={7} strokeLinecap="round" />
      {spots.map(([x, y], i) => (
        <Circle key={i} cx={x} cy={y} r={6} fill={colors.red} opacity={0.35 + glow * 0.5} />
      ))}
      <Txt x={60} y={148} text="face, hands, feet, groin, joints" size={6.5} color={colors.red} />
      {[
        ['Bigger than a palm', 0],
        ['White, leathery, charred', 1],
        ['Chemical or electrical', 2],
        ['Child or older adult', 3],
      ].map(([text, i]) => (
        <G key={text as string} opacity={T > (i as number) * 1.2 ? 1 : 0.2}>
          <Rect x={104} y={20 + (i as number) * 28} width={92} height={22} rx={6} fill="#2E1A1A" stroke={colors.red} strokeWidth={1.5} />
          <Txt x={150} y={34 + (i as number) * 28} text={text as string} size={7} />
        </G>
      ))}
      <Lbl x={150} y={138} text="= get medical help" size={8} color={colors.gold} />
    </G>
  );
}

/** Chemical: brush the powder off, then flush 20+ minutes. Electrical: power off, entry + exit. */
export function Fa3ChemElec({ t }: VP) {
  const T = t % 10;
  if (T < 5) {
    const brushed = seg(T, 0.5, 2.5);
    return (
      <G>
        <Rect x={0} y={0} width={200} height={150} fill="#2A3138" />
        <LimbH x0={-10} x1={210} y={84} w={36} />
        {Array.from({ length: 16 }, (_, i) => (
          <Circle key={i} cx={70 + (i % 8) * 8} cy={78 + Math.floor(i / 8) * 10} r={3.5} fill="#F4F1EA" opacity={1 - brushed} />
        ))}
        {T < 2.6 && (
          <G transform={`translate(${70 + Math.sin(T * 8) * 26} 56)`}>
            <Rect x={-12} y={-4} width={20} height={8} rx={3} fill="#9A6A3A" {...ST} strokeWidth={1.5} />
            <Rect x={6} y={-7} width={12} height={14} rx={2} fill="#E0B23C" {...ST} strokeWidth={1.5} />
          </G>
        )}
        {T >= 2.6 && <Rect x={96} y={20} width={8} height={48} fill="#8FD0FF" opacity={0.85} />}
        <Lbl x={100} y={22} text={T < 2.6 ? '1. Brush dry powder off' : '2. Flush 20+ minutes'} size={8.5} color={colors.gold} />
        <Lbl x={100} y={134} text="Strip contaminated clothing" size={8} />
      </G>
    );
  }
  const off = T > 6;
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill="#30363D" />
      <Rect x={14} y={40} width={22} height={30} rx={4} fill="#E9EEF2" {...ST} strokeWidth={1.5} />
      <Rect x={20} y={off ? 78 : 50} width={10} height={12} rx={2} fill="#2A2F35" />
      <Path d={`M25,${off ? 90 : 62} C40,110 100,120 132,98`} stroke="#E0A43A" strokeWidth={3} fill="none" />
      <Rect x={60} y={100} width={80} height={20} rx={8} fill={SHIRT} {...ST} strokeWidth={2} />
      <Circle cx={150} cy={108} r={10} fill={SKIN} {...ST} strokeWidth={2} />
      <Path d="M30,110 L60,110" stroke={PANTS} strokeWidth={10} strokeLinecap="round" />
      <Circle cx={132} cy={98} r={4} fill="#3A2A22" />
      <Circle cx={26} cy={112} r={4} fill="#3A2A22" />
      {T > 7 && <Lbl x={132} y={84} text="ENTRY" size={7} color={OUT} bg={colors.gold} />}
      {T > 7.8 && <Lbl x={30} y={130} text="EXIT" size={7} color={OUT} bg={colors.gold} />}
      <Lbl x={100} y={22} text={off ? 'Unplugged. Now touch him' : 'Power OFF first'} size={8.5} color={colors.gold} />
      <Lbl x={130} y={142} text="Always call 911" size={8} color={colors.red} />
    </G>
  );
}

/** Sunburn: into the shade, cool shower, aloe, water. */
export function Fa3Sun({ t }: VP) {
  const T = t % 8;
  const step = phaseOf(T, [2, 4, 6, 8]);
  const labels = ['Into the shade', 'Cool shower or compress', 'Aloe or moisturizer', 'Drink plenty of water'];
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill="#7EC4F0" />
      <Rect x={0} y={110} width={200} height={40} fill="#9A7A54" />
      <Circle cx={170} cy={26} r={14} fill="#FFD84A" {...ST} strokeWidth={2} />
      <Path d="M10,50 L90,56 L84,66 L10,64 Z" fill="#C24A3A" {...ST} strokeWidth={2} />
      <G transform={`translate(${step === 0 ? lerp(140, 50, eseg(T, 0.3, 1.6)) : 50} 110)`}>
        <Rect x={-10} y={-40} width={20} height={34} rx={7} fill={lerpColor('#F0604E', '#E8A090', step >= 1 ? seg(T, 2, 4) : 0)} {...ST} strokeWidth={2} />
        <Circle cx={0} cy={-50} r={9} fill={lerpColor('#F0604E', SKIN, 0.5)} {...ST} strokeWidth={2} />
      </G>
      {step === 1 && <Rect x={44} y={0} width={12} height={56} fill="#8FD0FF" opacity={0.7} />}
      {step === 2 && <Rect x={70} y={74} width={10} height={20} rx={3} fill="#7BC62D" {...ST} strokeWidth={1.5} />}
      {step === 3 && <Rect x={64} y={52} width={8} height={18} rx={3} fill="#8FD0FF" {...ST} strokeWidth={1.5} />}
      <Lbl x={120} y={86} text={labels[step]} size={8.5} color={OUT} bg={colors.gold} />
      <Lbl x={100} y={138} text="Big blisters, fever, chills: doctor" size={7.5} />
    </G>
  );
}

/** Extra lesson visuals. Key = the `visual` id used on a LessonSlide. */
export const firstAidAVisuals: Record<string, ComponentType<VP>> = {
  fa1Drsabcd: Fa1Drsabcd,
  fa1Danger: Fa1Danger,
  fa1Response: Fa1Response,
  fa1Send: Fa1Send,
  fa1Airway: Fa1Airway,
  fa1Breathing: Fa1Breathing,
  fa1CprAed: Fa1CprAed,
  fa1Recovery: Fa1Recovery,
  fa2Recognize: Fa2Recognize,
  fa2Pressure: Fa2Pressure,
  fa2TqPlace: Fa2TqPlace,
  fa2TqTighten: Fa2TqTighten,
  fa2Pack: Fa2Pack,
  fa2Nosebleed: Fa2Nosebleed,
  fa2MinorCut: Fa2MinorCut,
  fa3Stop: Fa3Stop,
  fa3Cool: Fa3Cool,
  fa3Myths: Fa3Myths,
  fa3Remove: Fa3Remove,
  fa3Cover: Fa3Cover,
  fa3Palm: Fa3Palm,
  fa3WhenHelp: Fa3WhenHelp,
  fa3ChemElec: Fa3ChemElec,
  fa3Sun: Fa3Sun,
};
