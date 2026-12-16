import type { ReactElement } from 'react';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

export type ArtMood = 'happy' | 'stoked' | 'worried';

type Props = {
  moduleId: string;
  size?: number;
  mood?: ArtMood;
  /** Each craft has a couple of scenes; any integer picks one. */
  variant?: number;
};

const OUT = '#0C1014';
const ST = { stroke: OUT, strokeWidth: 3, strokeLinejoin: 'round' as const };
const STEEL = '#B8C2CC';
const DARK = '#2A2F35';

function Shadow({ rx = 40 }: { rx?: number }) {
  return <Ellipse cx={60} cy={112} rx={rx} ry={5} fill="rgba(0,0,0,0.35)" />;
}

function Car() {
  return (
    <G>
      <Shadow rx={50} />
      <Path d="M0 60 h10 M2 72 h7" stroke="#6B7885" strokeWidth={3} strokeLinecap="round" />
      <Path d="M12 92 L12 76 Q12 68 20 66 L34 62 L46 46 Q49 42 55 42 L82 42 Q88 42 91 47 L100 62 Q110 64 110 74 L110 92 Z" fill="#FF7A1A" {...ST} />
      <Rect x={14} y={78} width={94} height={5} fill="rgba(0,0,0,0.22)" />
      <Path d="M50 48 Q52 46 56 46 L67 46 L67 62 L40 62 Z" fill="#9ED4F5" {...ST} />
      <Path d="M71 46 L82 46 Q86 46 88 50 L95 62 L71 62 Z" fill="#9ED4F5" {...ST} />
      <Path d="M53 50 l-4 8 M76 50 l-3 7" stroke="rgba(255,255,255,0.7)" strokeWidth={3} strokeLinecap="round" />
      <Path d="M69 64 L69 88" stroke={OUT} strokeWidth={2} />
      <Rect x={73} y={67} width={8} height={3} rx={1.5} fill={OUT} />
      <Rect x={102} y={68} width={7} height={7} rx={2} fill="#FFE9A8" stroke={OUT} strokeWidth={2} />
      <Rect x={13} y={68} width={5} height={8} rx={1.5} fill="#F0524F" stroke={OUT} strokeWidth={2} />
      {[34, 88].map((cx) => (
        <G key={cx}>
          <Circle cx={cx} cy={94} r={13} fill={DARK} {...ST} />
          <Circle cx={cx} cy={94} r={5.5} fill={STEEL} stroke={OUT} strokeWidth={2} />
        </G>
      ))}
    </G>
  );
}

function Shifter() {
  return (
    <G>
      <Shadow />
      <Rect x={22} y={98} width={76} height={14} rx={5} fill="#3C4A57" {...ST} />
      <Path d="M36 102 L46 74 L74 74 L84 102 Z" fill={DARK} {...ST} />
      <Path d="M48 80 q12 6 24 0 M44 90 q16 7 32 0" stroke="#12171C" strokeWidth={3} fill="none" />
      <Rect x={55} y={42} width={10} height={36} fill={STEEL} {...ST} />
      <Circle cx={60} cy={32} r={22} fill="#FF7A1A" {...ST} />
      <Path d="M46 22 q8 -9 18 -8" stroke="rgba(255,255,255,0.5)" strokeWidth={4} fill="none" strokeLinecap="round" />
      <Path d="M50 25 v15 M60 25 v15 M70 25 v15 M50 32.5 h20" stroke={OUT} strokeWidth={3} strokeLinecap="round" />
      <Circle cx={50} cy={25} r={2.4} fill={OUT} />
    </G>
  );
}

function Tire() {
  const treads = Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * Math.PI * 2;
    return `M${56 + Math.cos(a) * 33} ${60 + Math.sin(a) * 33} L${56 + Math.cos(a) * 41} ${60 + Math.sin(a) * 41}`;
  }).join(' ');
  return (
    <G>
      <Shadow />
      <Circle cx={56} cy={60} r={42} fill={DARK} {...ST} />
      <Path d={treads} stroke="#12171C" strokeWidth={5} />
      <Circle cx={56} cy={60} r={30} fill="#3A424B" {...ST} />
      <Circle cx={56} cy={60} r={21} fill={STEEL} {...ST} />
      <Circle cx={56} cy={60} r={7} fill="#8A99A8" stroke={OUT} strokeWidth={2} />
      {[0, 1, 2, 3, 4].map((i) => {
        const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
        return <Circle key={i} cx={56 + Math.cos(a) * 14} cy={60 + Math.sin(a) * 14} r={2.6} fill={OUT} />;
      })}
      <Path d="M28 40 q8 -14 24 -16" stroke="rgba(255,255,255,0.18)" strokeWidth={5} fill="none" strokeLinecap="round" />
      <G transform="rotate(-40 92 92)">
        <Rect x={68} y={87} width={44} height={10} rx={5} fill={STEEL} {...ST} />
        <Circle cx={114} cy={92} r={10} fill={STEEL} {...ST} />
        <Rect x={113} y={88} width={9} height={8} fill="#12171C" />
      </G>
    </G>
  );
}

function Battery() {
  return (
    <G>
      <Shadow />
      <Path d="M35 32 Q30 12 14 16" stroke={OUT} strokeWidth={8} fill="none" strokeLinecap="round" />
      <Path d="M35 32 Q30 12 14 16" stroke="#F0524F" strokeWidth={4} fill="none" strokeLinecap="round" />
      <Path d="M85 32 Q90 12 106 16" stroke={OUT} strokeWidth={8} fill="none" strokeLinecap="round" />
      <Path d="M85 32 Q90 12 106 16" stroke="#5D6B78" strokeWidth={4} fill="none" strokeLinecap="round" />
      <Path d="M2 8 L16 12 L15 20 L2 22 Z" fill="#F0524F" {...ST} />
      <Path d="M118 8 L104 12 L105 20 L118 22 Z" fill="#5D6B78" {...ST} />
      <Rect x={28} y={32} width={14} height={10} rx={2} fill="#F0524F" {...ST} />
      <Rect x={78} y={32} width={14} height={10} rx={2} fill="#8A99A8" {...ST} />
      <Rect x={18} y={48} width={84} height={58} rx={6} fill={DARK} {...ST} />
      <Rect x={14} y={42} width={92} height={12} rx={4} fill="#3C4A57" {...ST} />
      <Path d="M65 58 L51 80 L60 80 L55 98 L71 74 L62 74 L67 58 Z" fill="#FFC93C" {...ST} />
      <Path d="M26 88 h10 M31 83 v10" stroke="#F0524F" strokeWidth={3.5} strokeLinecap="round" />
      <Path d="M84 88 h10" stroke={STEEL} strokeWidth={3.5} strokeLinecap="round" />
    </G>
  );
}

function Drill() {
  return (
    <G>
      <Shadow rx={44} />
      <Path d="M16 32 Q16 22 26 22 L84 22 Q92 22 92 30 L92 50 Q92 58 84 58 L26 58 Q16 58 16 48 Z" fill="#FFC93C" {...ST} />
      <Path d="M42 58 L60 58 L54 90 L36 90 Z" fill={DARK} {...ST} />
      <Path d="M60 60 L66 60 L64 70 L58 70 Z" fill="#F0524F" {...ST} />
      <Rect x={24} y={90} width={44} height={18} rx={4} fill={DARK} {...ST} />
      <Rect x={29} y={95} width={34} height={4} rx={2} fill="#FFC93C" />
      <Path d="M27 32 v16 M34 32 v16 M41 32 v16" stroke="#C99412" strokeWidth={3} strokeLinecap="round" />
      <Path d="M50 28 L84 28" stroke="rgba(255,255,255,0.45)" strokeWidth={3} strokeLinecap="round" />
      <Rect x={92} y={30} width={12} height={20} rx={3} fill="#5D6B78" {...ST} />
      <Path d="M104 37 L116 37 L119 40 L116 43 L104 43 Z" fill={STEEL} stroke={OUT} strokeWidth={2} />
      <Path d="M107 37 l2 6 M111 37 l2 6" stroke={OUT} strokeWidth={1.5} />
    </G>
  );
}

function Toolbox() {
  return (
    <G>
      <Shadow rx={48} />
      <G transform="rotate(-24 92 44)">
        <Rect x={87} y={8} width={10} height={44} rx={3} fill="#B07A45" {...ST} />
        <Rect x={74} y={2} width={34} height={13} rx={3} fill="#8A99A8" {...ST} />
      </G>
      <G transform="rotate(16 28 40)">
        <Rect x={22} y={16} width={13} height={22} rx={5} fill="#FFC93C" {...ST} />
        <Rect x={26} y={38} width={5} height={14} fill={STEEL} stroke={OUT} strokeWidth={2} />
      </G>
      <Path d="M44 48 L44 38 Q44 34 48 34 L72 34 Q76 34 76 38 L76 48" fill="none" stroke={OUT} strokeWidth={8} />
      <Path d="M44 48 L44 38 Q44 34 48 34 L72 34 Q76 34 76 38 L76 48" fill="none" stroke="#5D6B78" strokeWidth={3.5} />
      <Rect x={12} y={56} width={96} height={50} rx={6} fill="#F0524F" {...ST} />
      <Rect x={13} y={76} width={94} height={6} fill="#B0302E" />
      <Rect x={9} y={46} width={102} height={15} rx={4} fill="#B0302E" {...ST} />
      <Rect x={24} y={58} width={12} height={10} rx={2} fill={STEEL} stroke={OUT} strokeWidth={2} />
      <Rect x={84} y={58} width={12} height={10} rx={2} fill={STEEL} stroke={OUT} strokeWidth={2} />
      <Path d="M18 90 h30" stroke="rgba(255,255,255,0.25)" strokeWidth={3} strokeLinecap="round" />
    </G>
  );
}

function Kettle() {
  return (
    <G>
      <Shadow rx={44} />
      <Path d="M36 90 L24 110 M84 90 L96 110 M60 92 L60 108" stroke={OUT} strokeWidth={5} strokeLinecap="round" />
      <Circle cx={24} cy={110} r={4} fill="#5D6B78" stroke={OUT} strokeWidth={2} />
      <Circle cx={96} cy={110} r={4} fill="#5D6B78" stroke={OUT} strokeWidth={2} />
      <Path d="M28 54 Q24 40 34 28 Q34 40 41 42 Q41 28 52 16 Q52 32 59 36 Q61 24 68 20 Q68 34 76 38 Q79 30 86 28 Q94 42 90 54 Z" fill="#FF7A1A" {...ST} />
      <Path d="M40 54 Q38 46 45 40 Q47 48 53 48 Q55 38 62 32 Q65 44 71 46 Q75 42 77 40 Q82 48 80 54 Z" fill="#FFC93C" />
      <Path d="M36 54 Q34 44 48 42 Q62 38 76 44 Q86 48 82 54 Z" fill="#8B3A22" {...ST} />
      <Path d="M48 44 l6 9 M60 41 l7 12 M71 43 l6 10" stroke="#3B160C" strokeWidth={3} strokeLinecap="round" />
      <Path d="M14 58 L106 58 Q104 94 60 94 Q16 94 14 58 Z" fill={DARK} {...ST} />
      <Rect x={10} y={53} width={100} height={7} rx={3.5} fill="#5D6B78" {...ST} />
      <Path d="M24 66 Q28 82 44 88" stroke="rgba(255,255,255,0.18)" strokeWidth={5} fill="none" strokeLinecap="round" />
      <Circle cx={60} cy={78} r={4} fill="#5D6B78" stroke={OUT} strokeWidth={2} />
    </G>
  );
}

function Steak() {
  return (
    <G>
      <Shadow rx={52} />
      <Rect x={6} y={80} width={108} height={20} rx={7} fill="#B07A45" {...ST} />
      <Circle cx={102} cy={90} r={4} fill="#7A4A26" stroke={OUT} strokeWidth={2} />
      <Path d="M14 96 h70" stroke="rgba(0,0,0,0.18)" strokeWidth={3} strokeLinecap="round" />
      <Path d="M18 72 Q12 50 34 44 Q60 36 86 46 Q106 54 100 70 Q96 82 60 82 Q22 82 18 72 Z" fill="#8B3A22" {...ST} />
      <Path d="M88 47 Q104 55 99 70" stroke="#F2D7B8" strokeWidth={5} fill="none" strokeLinecap="round" />
      <Path d="M32 52 L46 72 M48 46 L63 74 M64 44 L79 72" stroke="#3B160C" strokeWidth={5} strokeLinecap="round" />
      <Path d="M28 56 q4 -6 12 -8" stroke="rgba(255,255,255,0.25)" strokeWidth={3} fill="none" strokeLinecap="round" />
      <Path d="M74 22 L64 58" stroke={OUT} strokeWidth={5} strokeLinecap="round" />
      <Path d="M74 22 L64 58" stroke={STEEL} strokeWidth={2.5} strokeLinecap="round" />
      <Circle cx={76} cy={16} r={11} fill="#F2EEE8" {...ST} />
      <Path d="M76 16 L81 10" stroke="#F0524F" strokeWidth={2.5} strokeLinecap="round" />
      <Path d="M68 13 a9 9 0 0 1 6 -6" stroke="#7BC62D" strokeWidth={2.5} fill="none" />
    </G>
  );
}

function Tent() {
  return (
    <G>
      <Shadow rx={52} />
      <Path d="M10 102 L2 110 M82 102 L90 110" stroke={OUT} strokeWidth={2} />
      <Path d="M44 30 L44 20" stroke={OUT} strokeWidth={3} strokeLinecap="round" />
      <Path d="M6 104 L44 30 L82 104 Z" fill="#7BC62D" {...ST} />
      <Path d="M44 30 L82 104 L66 104 Z" fill="#55901A" {...ST} />
      <Path d="M44 56 L34 104 L56 104 Z" fill="#14200C" {...ST} />
      <Path d="M30 52 L20 74" stroke="rgba(255,255,255,0.3)" strokeWidth={3} strokeLinecap="round" />
      <Path d="M88 108 L116 100 M88 100 L116 108" stroke={OUT} strokeWidth={9} strokeLinecap="round" />
      <Path d="M88 108 L116 100 M88 100 L116 108" stroke="#7A4A26" strokeWidth={5} strokeLinecap="round" />
      <Path d="M102 102 Q90 92 96 78 Q98 86 102 85 Q99 74 106 66 Q116 84 108 102 Z" fill="#FF7A1A" {...ST} />
      <Path d="M102 101 Q97 94 100 88 Q103 92 105 90 Q108 96 106 101 Z" fill="#FFC93C" />
      <Circle cx={92} cy={22} r={2} fill="#FFE9A8" />
      <Circle cx={108} cy={36} r={1.6} fill="#FFE9A8" />
      <Circle cx={18} cy={18} r={1.6} fill="#FFE9A8" />
    </G>
  );
}

function RopeCoil() {
  const rope = (d: string, k: string) => (
    <G key={k}>
      <Path d={d} stroke={OUT} strokeWidth={10} fill="none" strokeLinecap="round" />
      <Path d={d} stroke="#D9A55B" strokeWidth={6} fill="none" strokeLinecap="round" />
      <Path d={d} stroke="#F0C98A" strokeWidth={2} strokeDasharray="4 6" fill="none" strokeLinecap="round" />
    </G>
  );
  const rings = [36, 27, 18].map((r) => `M${56 - r} 70 a${r} ${r * 0.6} 0 1 0 ${r * 2} 0 a${r} ${r * 0.6} 0 1 0 ${-r * 2} 0`);
  return (
    <G>
      <Shadow rx={46} />
      <Rect x={14} y={10} width={20} height={34} rx={10} fill="none" stroke={OUT} strokeWidth={8} />
      <Rect x={14} y={10} width={20} height={34} rx={10} fill="none" stroke="#FF7A1A" strokeWidth={4} />
      <Path d="M34 20 L34 34" stroke={STEEL} strokeWidth={3} />
      {rings.map((d, i) => rope(d, `r${i}`))}
      {rope('M92 70 Q106 66 106 50 Q106 32 90 30 Q72 30 76 44', 'end')}
      <Circle cx={77} cy={45} r={7} fill="#D9A55B" {...ST} />
      <Path d="M73 42 q4 4 8 0" stroke={OUT} strokeWidth={2} fill="none" />
    </G>
  );
}

function MedKit() {
  return (
    <G>
      <Shadow rx={44} />
      <Path d="M44 34 v-8 q0-6 6-6 h20 q6 0 6 6 v8" fill="none" stroke={OUT} strokeWidth={7} />
      <Path d="M44 34 v-8 q0-6 6-6 h20 q6 0 6 6 v8" fill="none" stroke="#E8EDF2" strokeWidth={3} />
      <Rect x={16} y={34} width={88} height={70} rx={10} fill="#FF6B9A" {...ST} />
      <Rect x={16} y={34} width={88} height={12} rx={6} fill="rgba(255,255,255,0.25)" />
      <Path d="M53 52 h14 v12 h12 v14 h-12 v12 h-14 v-12 h-12 v-14 h12 z" fill="#FFFFFF" {...ST} />
    </G>
  );
}

function Bandage() {
  return (
    <G>
      <Shadow rx={40} />
      <G transform="rotate(-30 60 66)">
        <Rect x={12} y={50} width={96} height={32} rx={16} fill="#F2C9A0" {...ST} />
        <Rect x={44} y={50} width={32} height={32} fill="#FFFFFF" stroke={OUT} strokeWidth={3} />
        {[50, 58, 66].map((x) => [58, 66, 74].map((y) => <Circle key={`${x}-${y}`} cx={x + 2} cy={y} r={1.6} fill="#D7B48E" />))}
      </G>
      <Path d="M88 20 h8 v8 h8 v8 h-8 v8 h-8 v-8 h-8 v-8 h8 z" fill="#FF6B9A" {...ST} />
    </G>
  );
}

function House() {
  return (
    <G>
      <Shadow rx={48} />
      <Rect x={22} y={56} width={76} height={52} fill="#E8DCC8" {...ST} />
      <Path d="M12 60 L60 20 L108 60 Z" fill="#A98BF5" {...ST} />
      <Rect x={80} y={26} width={10} height={20} fill="#7457C9" {...ST} />
      <Rect x={50} y={78} width={20} height={30} fill="#7457C9" {...ST} />
      <Circle cx={65} cy={94} r={2} fill={OUT} />
      <Rect x={30} y={66} width={14} height={14} fill="#9ED4F5" {...ST} />
      <Rect x={76} y={66} width={14} height={14} fill="#9ED4F5" {...ST} />
    </G>
  );
}

function Faucet() {
  return (
    <G>
      <Shadow rx={40} />
      <Rect x={20} y={88} width={80} height={18} rx={4} fill={STEEL} {...ST} />
      <Path d="M44 88 V52 q0-16 16-16 h12 q14 0 14 14 v6 h-12 v-4 q0-4-4-4 h-8 q-6 0-6 6 v34 z" fill="#D5DCE3" {...ST} />
      <Rect x={50} y={24} width={20} height={10} rx={4} fill="#A98BF5" {...ST} />
      <Path d="M80 62 q-4 8 0 12 q4-4 0-12 z" fill="#5FB8F0" stroke={OUT} strokeWidth={2} />
      <Path d="M80 80 q-3 6 0 9 q3-3 0-9 z" fill="#5FB8F0" stroke={OUT} strokeWidth={2} />
    </G>
  );
}

function KnifeBoard() {
  return (
    <G>
      <Shadow rx={48} />
      <Rect x={10} y={70} width={100} height={34} rx={8} fill="#C9935A" {...ST} />
      <Circle cx={98} cy={80} r={4} fill="#8A5E33" stroke={OUT} strokeWidth={2} />
      <Path d="M20 62 L82 40 q12-4 14 4 q2 6-10 10 L24 70 z" fill="#E8EDF2" {...ST} />
      <Path d="M20 62 L6 68 q-4 2-2 6 q2 3 6 1 L24 70 z" fill={DARK} {...ST} />
      <Circle cx={36} cy={86} r={7} fill="#F0524F" {...ST} />
      <Circle cx={52} cy={88} r={6} fill="#7BC62D" {...ST} />
      <Circle cx={66} cy={86} r={6} fill="#FFC93C" {...ST} />
    </G>
  );
}

function Pan() {
  return (
    <G>
      <Shadow rx={46} />
      <Path d="M80 72 L114 58" stroke={OUT} strokeWidth={10} strokeLinecap="round" />
      <Path d="M80 72 L114 58" stroke={DARK} strokeWidth={5} strokeLinecap="round" />
      <Ellipse cx={50} cy={76} rx={40} ry={22} fill={DARK} {...ST} />
      <Ellipse cx={50} cy={74} rx={32} ry={16} fill="#3A434C" />
      <Path d="M30 74 q-2-10 12-12 q8-8 18 0 q14 0 10 12 q-6 8-20 6 q-18 2-20-6 z" fill="#FFFFFF" {...ST} />
      <Circle cx={50} cy={72} r={7} fill="#FFC93C" stroke={OUT} strokeWidth={2.5} />
      <Path d="M34 40 q4-8 0-14 M50 36 q4-8 0-14 M66 40 q4-8 0-14" stroke="#9AA6B2" strokeWidth={3} strokeLinecap="round" fill="none" />
    </G>
  );
}

function Compass() {
  return (
    <G>
      <Shadow rx={40} />
      <Circle cx={60} cy={64} r={42} fill="#C9935A" {...ST} />
      <Circle cx={60} cy={64} r={33} fill="#F2EEE8" {...ST} />
      <Circle cx={60} cy={20} r={6} fill="#C9935A" {...ST} />
      {[0, 90, 180, 270].map((a) => (
        <Path key={a} d="M60 34 v6" stroke={OUT} strokeWidth={3} strokeLinecap="round" transform={`rotate(${a} 60 64)`} />
      ))}
      <Path d="M60 38 L68 64 L52 64 Z" fill="#F0524F" {...ST} />
      <Path d="M60 90 L52 64 L68 64 Z" fill="#E8EDF2" {...ST} />
      <Circle cx={60} cy={64} r={4} fill={OUT} />
    </G>
  );
}

function TrailMap() {
  return (
    <G>
      <Shadow rx={48} />
      <Path d="M12 30 L42 22 L78 30 L108 22 V96 L78 104 L42 96 L12 104 Z" fill="#E8DCC8" {...ST} />
      <Path d="M42 22 V96 M78 30 V104" stroke="rgba(12,16,20,0.25)" strokeWidth={2} />
      <Path d="M24 48 q14-10 28 0 q10 8 24-2 M28 62 q12-8 22 0 q10 6 20-2" stroke="#7BC62D" strokeWidth={3} fill="none" />
      <Path d="M20 90 q20-10 30-28 q12-18 34-14 q12 2 16-12" stroke="#F0524F" strokeWidth={3.5} strokeDasharray="6 5" fill="none" strokeLinecap="round" />
      <Path d="M92 28 l6 8 l-6 2 l-6-2 z" fill="#6E8BFF" stroke={OUT} strokeWidth={2} />
      <Circle cx={20} cy={90} r={5} fill="#FFC93C" stroke={OUT} strokeWidth={2.5} />
    </G>
  );
}

const ART: Record<string, (() => ReactElement)[]> = {
  'manual-driving': [Car, Shifter],
  'car-care': [Tire, Battery],
  'tools-diy': [Drill, Toolbox],
  grill: [Kettle, Steak],
  'knots-camping': [Tent, RopeCoil],
  'first-aid': [MedKit, Bandage],
  'home-fixes': [House, Faucet],
  kitchen: [KnifeBoard, Pan],
  navigation: [Compass, TrailMap],
};

function sparkle(x: number, y: number, r: number) {
  return `M${x} ${y - r} Q${x} ${y} ${x + r} ${y} Q${x} ${y} ${x} ${y + r} Q${x} ${y} ${x - r} ${y} Q${x} ${y} ${x} ${y - r} Z`;
}

/** Topic illustration for a craft, with a small mood accent (sparkles when stoked, alert badge when worried). */
export function CraftArt({ moduleId, size = 120, mood = 'happy', variant = 0 }: Props) {
  const set = ART[moduleId] ?? ART['manual-driving'];
  const scene = set[Math.abs(variant) % set.length];
  return (
    <Svg width={size} height={size} viewBox="0 0 120 120">
      {scene()}
      {mood === 'stoked' && (
        <G>
          <Path d={sparkle(10, 12, 8)} fill="#FFC93C" stroke={OUT} strokeWidth={2} />
          <Path d={sparkle(110, 70, 6)} fill="#FFC93C" stroke={OUT} strokeWidth={2} />
          <Path d={sparkle(104, 10, 5)} fill="#FFC93C" stroke={OUT} strokeWidth={2} />
        </G>
      )}
      {mood === 'worried' && (
        <G>
          <Circle cx={106} cy={14} r={12} fill="#F0524F" {...ST} />
          <Path d="M106 8 v8" stroke="#FFFFFF" strokeWidth={3.5} strokeLinecap="round" />
          <Circle cx={106} cy={21} r={2} fill="#FFFFFF" />
        </G>
      )}
    </Svg>
  );
}
