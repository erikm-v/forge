import type { ReactNode } from 'react';
import { Circle, G, Path, Rect } from 'react-native-svg';
import { colors } from '@/src/theme';
import { Check, Cross, DARK, Lbl, OUT, ST, STEEL, Steps, Txt, type VP, WOOD, WOOD_DARK, clamp, eseg, lerp, phaseOf, seg } from './kit';

const pop = (k: number) => (k <= 0 ? 0 : k >= 1 ? 1 : 1 - Math.pow(1 - k, 3) + Math.sin(k * Math.PI) * 0.15);

/** Side-view screw pointing down, head at (x, y). */
function Screw({ x, y, len = 60, core = 6, outer = 12, rot = 0 }: { x: number; y: number; len?: number; core?: number; outer?: number; rot?: number }) {
  const n = Math.floor(len / 6);
  let d = `M${x - core / 2} ${y + 6}`;
  for (let i = 0; i < n; i++) {
    const yy = y + 6 + i * 6 + ((rot / 60) % 1) * 6;
    d += ` L${x - outer / 2} ${yy + 2} L${x - core / 2} ${yy + 6}`;
  }
  d += ` L${x} ${y + len + 4}`;
  for (let i = n - 1; i >= 0; i--) {
    const yy = y + 6 + i * 6 + ((rot / 60) % 1) * 6;
    d += ` L${x + core / 2} ${yy + 6} L${x + outer / 2} ${yy + 4} `;
  }
  d += ` L${x + core / 2} ${y + 6} Z`;
  return (
    <G>
      <Path d={d} fill={STEEL} {...ST} strokeWidth={1.6} />
      <Path d={`M${x - outer / 2 - 4} ${y} L${x + outer / 2 + 4} ${y} L${x + core / 2} ${y + 7} L${x - core / 2} ${y + 7} Z`} fill={STEEL} {...ST} strokeWidth={1.6} />
    </G>
  );
}

/* CORE KIT: six tools pop in. */
export function ToolKit({ t }: VP) {
  const T = t % 8;
  const k = (i: number) => pop(seg(T, 0.2 + i * 0.4, 0.6 + i * 0.4));
  const cell = (i: number, node: ReactNode) => {
    const cx = 36 + (i % 3) * 64;
    const cy = 44 + Math.floor(i / 3) * 56;
    const s = k(i);
    return (
      <G key={i} transform={`translate(${cx} ${cy}) scale(${s})`}>
        <Rect x={-28} y={-24} width={56} height={48} rx={10} fill="#1B2229" stroke="#2E3944" strokeWidth={2} />
        {node}
      </G>
    );
  };
  return (
    <G>
      {cell(
        0,
        <G>
          <Rect x={-14} y={-12} width={26} height={24} rx={6} fill={colors.gold} {...ST} />
          <Circle cx={-1} cy={0} r={6} fill={DARK} />
          <Rect x={12} y={6} width={10} height={5} fill={colors.gold} stroke={OUT} strokeWidth={1.5} />
        </G>,
      )}
      {cell(
        1,
        <G>
          <Rect x={-22} y={-6} width={44} height={12} rx={3} fill={colors.green} {...ST} />
          <Rect x={-6} y={-3.5} width={12} height={7} rx={3.5} fill="#E8F5A0" stroke={OUT} strokeWidth={1.2} />
          <Circle cx={0} cy={0} r={2} fill={OUT} />
        </G>,
      )}
      {cell(
        2,
        <G transform="rotate(-30)">
          <Rect x={-3} y={-6} width={6} height={28} rx={2} fill={WOOD} {...ST} strokeWidth={2} />
          <Path d="M-14 -14 L10 -14 L14 -8 L4 -8 L4 -4 L-10 -4 Z" fill={STEEL} {...ST} strokeWidth={2} />
        </G>,
      )}
      {cell(
        3,
        <G transform="rotate(35)">
          <Rect x={-4} y={-4} width={8} height={24} rx={3} fill={colors.red} {...ST} strokeWidth={2} />
          <Path d="M-1.5 -4 V-20 H1.5 V-4" fill={STEEL} stroke={OUT} strokeWidth={1.5} />
        </G>,
      )}
      {cell(
        4,
        <G transform="rotate(-35)">
          <Path d="M-3 -8 V20 H3 V-8" fill={STEEL} {...ST} strokeWidth={2} />
          <Path d="M-9 -12 Q-10 -22 0 -22 Q10 -22 9 -12 L4 -12 L4 -17 L-4 -17 L-4 -12 Z" fill={STEEL} {...ST} strokeWidth={2} />
        </G>,
      )}
      {cell(
        5,
        <G>
          <Rect x={-12} y={-16} width={24} height={32} rx={6} fill={colors.blue} {...ST} />
          <Rect x={-7} y={-10} width={14} height={8} rx={2} fill="#9ED4F5" stroke={OUT} strokeWidth={1.2} />
          <Circle cx={0} cy={8} r={3} fill={colors.green} stroke={OUT} strokeWidth={1.2} />
        </G>,
      )}
      <Lbl x={100} y={140} text="A FEW GOOD TOOLS = MOST FIXES" color={colors.gold} size={7.5} />
    </G>
  );
}

/* DRILL vs DRIVER */
export function DrillDriver({ t }: VP) {
  const T = t % 6;
  const depth = eseg(T, 0.4, 3.5);
  const sink = eseg(T, 0.4, 3);
  const clicking = T > 3 && T < 5;
  const spin = t * 900;
  return (
    <G>
      {/* left: drill */}
      <Rect x={10} y={96} width={80} height={34} fill={WOOD} {...ST} />
      <Rect x={44} y={96} width={12} height={depth * 26} fill={WOOD_DARK} />
      <G transform={`translate(0 ${depth * 26})`}>
        <Rect x={46} y={56} width={8} height={40} fill={STEEL} {...ST} strokeWidth={1.5} />
        <Path d={`M46 ${62 + ((spin / 40) % 8)} l8 4 M46 ${72 + ((spin / 40) % 8)} l8 4 M46 ${82 + ((spin / 40) % 8)} l8 4`} stroke={OUT} strokeWidth={1.2} />
        <Rect x={36} y={18} width={28} height={40} rx={6} fill={colors.gold} {...ST} />
      </G>
      {depth > 0.05 && depth < 0.99 && [0, 1, 2].map((i) => {
        const k = (t * 2 + i / 3) % 1;
        return <Circle key={i} cx={50 + (i - 1) * 10 * (1 + k * 2)} cy={94 - k * 12 + k * k * 14} r={1.8} fill={WOOD} stroke={OUT} strokeWidth={0.8} />;
      })}
      <Lbl x={50} y={10} text="DRILL = HOLES" color={colors.gold} size={7.5} />
      {/* right: driver */}
      <Rect x={110} y={96} width={80} height={34} fill={WOOD} {...ST} />
      <G transform={`translate(0 ${sink * 34})`}>
        <Screw x={150} y={62} len={34} core={5} outer={10} rot={clicking ? 0 : spin} />
        <Rect x={146} y={40} width={8} height={22} fill={STEEL} {...ST} strokeWidth={1.5} />
        <Rect x={134} y={8} width={32} height={34} rx={6} fill={colors.blue} {...ST} />
        <Rect x={132} y={36} width={36} height={8} rx={3} fill={colors.gold} {...ST} strokeWidth={1.5} />
        <Txt x={150} y={42.5} text="1 · 5 · 9" size={5.5} color={OUT} />
      </G>
      {clicking && <Path d="M176 50 l8 -4 M176 58 l10 0 M176 66 l8 4" stroke={colors.gold} strokeWidth={2} strokeLinecap="round" />}
      {clicking ? <Lbl x={150} y={140} text="clutch clicks = stop" color={colors.gold} size={6.5} /> : <Lbl x={150} y={140} text="DRIVER = SCREWS" color={colors.blue} size={7.5} />}
    </G>
  );
}

/* BIT MATCH: the wrong bit cams out, the right one seats and turns. */
export function BitMatch({ t }: VP) {
  const T = t % 7;
  const right = T > 3.5;
  const lt = right ? T - 3.5 : T;
  const camout = !right && lt > 1.2 ? Math.abs(Math.sin(lt * 9)) * 6 : 0;
  const rot = right ? eseg(lt, 0.8, 3) * 180 : Math.sin(lt * 9) * 12;
  const cross = (w: number, l: number) => `M${100 - w} ${74 - l} H${100 + w} V${74 - w} H${100 + l} V${74 + w} H${100 + w} V${74 + l} H${100 - w} V${74 + w} H${100 - l} V${74 - w} H${100 - w} Z`;
  return (
    <G>
      <Circle cx={100} cy={74} r={44} fill={STEEL} {...ST} />
      <Path d={cross(6, 26)} fill={DARK} stroke={OUT} strokeWidth={2} />
      <G transform={`translate(0 ${-camout}) rotate(${rot} 100 74)`}>
        {right ? <Path d={cross(5.5, 25)} fill={colors.gold} stroke={OUT} strokeWidth={2} opacity={0.9} /> : <Path d={cross(3, 13)} fill={colors.gold} stroke={OUT} strokeWidth={2} opacity={0.9} />}
      </G>
      {!right && camout > 3 && [0, 1, 2].map((i) => <Path key={i} d={`M${120 + i * 6} ${60 - i * 5} l8 -6`} stroke={colors.gold} strokeWidth={2} strokeLinecap="round" />)}
      {right ? <Check x={166} y={40} r={11} on={lt > 1} /> : <Cross x={166} y={40} r={11} on={lt > 1.2} />}
      <Lbl x={100} y={136} text={right ? 'FILLS THE RECESS = GRIPS' : 'TOO SMALL = CAMS OUT'} color={right ? colors.green : colors.red} size={8} />
    </G>
  );
}

/* TAPE: hook the edge, read at eye level, sharp V mark. */
export function TapeMeasure({ t }: VP) {
  const T = t % 7;
  const ext = eseg(T, 0.3, 2);
  const mark = eseg(T, 2.6, 3.6);
  const left = 20;
  const caseX = lerp(70, 170, ext);
  return (
    <G>
      <Rect x={left} y={80} width={170} height={30} fill={WOOD} {...ST} />
      <Path d={`M${left + 4} 88 H186 M${left + 4} 100 H186`} stroke={WOOD_DARK} strokeWidth={1} />
      {/* blade */}
      <Rect x={left - 3} y={70} width={caseX - left + 3} height={10} fill={colors.gold} {...ST} strokeWidth={1.5} />
      {Array.from({ length: Math.floor((caseX - left) / 8) }, (_, i) => (
        <Path key={i} d={`M${left + 4 + i * 8} 70 v${i % 2 ? 3 : 5}`} stroke={OUT} strokeWidth={1} />
      ))}
      <Rect x={left - 5} y={68} width={4} height={18} fill={STEEL} stroke={OUT} strokeWidth={1.5} />
      <Rect x={caseX} y={56} width={30} height={30} rx={8} fill={colors.gold} {...ST} />
      <Circle cx={caseX + 15} cy={71} r={6} fill={DARK} />
      {/* V mark */}
      {mark > 0 && <Path d={`M${118 - 7 * mark} ${82 + 12} L118 82 L${118 + 7 * mark} ${82 + 12}`} stroke={OUT} strokeWidth={2.2} fill="none" strokeLinecap="round" />}
      {mark > 0 && (
        <G transform={`translate(${118 + (1 - mark) * 10} ${82 - 34})`}>
          <Path d="M0 34 L-4 26 L4 26 Z" fill="#F2C9A0" stroke={OUT} strokeWidth={1.2} />
          <Rect x={-4} y={0} width={8} height={26} fill={colors.gold} stroke={OUT} strokeWidth={1.5} />
        </G>
      )}
      <Lbl x={left + 10} y={52} text="HOOK EDGE" color={colors.gold} size={7} anchor="start" />
      {mark > 0.5 && <Lbl x={118} y={128} text="POINT OF THE V = THE SPOT" color={colors.green} size={7.5} />}
      {T > 4.5 && <Lbl x={100} y={20} text="MEASURE TWICE" color={colors.text} size={8} />}
    </G>
  );
}

/* LEVEL LINE: mark both ends, level line, find studs on it. */
export function LevelLine({ t }: VP) {
  const T = t % 10;
  const step = phaseOf(T, [2, 4, 6, 10]);
  const marks = seg(T, 0.3, 1.6);
  const bub = step === 1 ? Math.cos(seg(T, 2, 3.6) * Math.PI) * 0.5 * (1 - seg(T, 2, 3.6)) * 16 : 0;
  const line = eseg(T, 4, 5.6);
  const finderX = step === 3 ? 30 + ((Math.sin((T - 6) * 1.6 - Math.PI / 2) + 1) / 2) * 140 : -100;
  const studs = [70, 134];
  const found = (sx: number) => step === 3 && (T > 7.9 || finderX >= sx - 6);
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill="#D8D2C6" />
      {studs.map((sx) => (found(sx) ? <Rect key={sx} x={sx - 8} y={0} width={16} height={150} fill={WOOD} opacity={0.35} /> : null))}
      {marks > 0 && <Path d={`M22 ${66} h${10 * marks} M168 66 h${10 * marks}`} stroke={OUT} strokeWidth={2.5} />}
      {line > 0 && <Path d={`M26 66 H${26 + 148 * line}`} stroke={OUT} strokeWidth={1.8} />}
      {step === 1 && (
        <G>
          <Rect x={30} y={70} width={140} height={14} rx={3} fill={colors.green} {...ST} />
          <Rect x={86} y={72.5} width={28} height={9} rx={4.5} fill="#E8F5A0" stroke={OUT} strokeWidth={1.2} />
          <Circle cx={100 + bub} cy={77} r={3.5} fill="#FFFFFF" stroke={OUT} strokeWidth={1} />
          <Path d="M94 72 v10 M106 72 v10" stroke={OUT} strokeWidth={1} />
        </G>
      )}
      {step === 3 && (
        <G transform={`translate(${finderX} 0)`}>
          <Rect x={-12} y={78} width={24} height={34} rx={6} fill={colors.blue} {...ST} />
          <Circle cx={0} cy={86} r={3.5} fill={studs.some((s) => Math.abs(finderX - s) < 10) ? colors.green : '#1B2229'} stroke={OUT} strokeWidth={1.2} />
        </G>
      )}
      {studs.map((sx) => (found(sx) ? <Path key={sx} d={`M${sx - 4} 60 l8 12 M${sx + 4} 60 l-8 12`} stroke={colors.red} strokeWidth={2.5} strokeLinecap="round" /> : null))}
      <Steps labels={['Mark', 'Level', 'Line', 'Studs']} active={step} x={18} y={130} w={40} color={colors.gold} />
    </G>
  );
}

/* TOLERANCE: rough work allows a wide band, visible work a tight one. */
export function Tolerance({ t }: VP) {
  const wobbleA = Math.sin(t * 1.7) * 14 + Math.sin(t * 3.1) * 6;
  const wobbleB = Math.sin(t * 1.3) * 3 + Math.sin(t * 2.9) * 1.5;
  const row = (y: number, band: number, off: number, title: string, sub: string, color: string) => (
    <G>
      <Lbl x={14} y={y - 30} text={title} color={color} size={8} anchor="start" />
      <Txt x={186} y={y - 27} text={sub} size={7} color={colors.textDim} anchor="end" />
      <Rect x={14} y={y - 8} width={172} height={16} rx={8} fill="#1B2229" stroke="#2E3944" strokeWidth={2} />
      <Rect x={100 - band} y={y - 8} width={band * 2} height={16} rx={4} fill={color} opacity={0.45} />
      <Path d={`M100 ${y - 10} v20`} stroke={colors.text} strokeWidth={1.5} strokeDasharray="2 2" />
      <Path d={`M${100 + off} ${y - 12} l-5 -7 h10 Z`} fill={colors.gold} stroke={OUT} strokeWidth={1.5} />
      <Path d={`M${100 + off} ${y - 8} v16`} stroke={colors.gold} strokeWidth={2.5} />
    </G>
  );
  return (
    <G>
      {row(50, 24, wobbleA, 'ROUGH: CABINET BACK', '± a few mm', colors.green)}
      {row(108, 6, wobbleB, 'VISIBLE: DOOR FRAME', '± 1 mm', colors.orange)}
      <Lbl x={100} y={140} text="DECIDE CLOSE-ENOUGH FIRST" color={colors.gold} size={7.5} />
    </G>
  );
}

/* PILOT HOLE: bit matches the screw core, not the threads. */
export function PilotHole({ t }: VP) {
  const T = t % 9;
  const state = phaseOf(T, [3, 6, 9]); // 0 too wide, 1 right, 2 too narrow
  const bitW = [12, 6, 2.5][state];
  return (
    <G>
      {/* screw vs bit */}
      <Screw x={40} y={20} len={70} core={6} outer={12} />
      <Rect x={70 - bitW / 2} y={22} width={bitW} height={74} fill={state === 1 ? colors.green : colors.gold} {...ST} strokeWidth={1.5} />
      <Path d={`M37 104 v-6 M43 104 v-6`} stroke={colors.text} strokeWidth={1.2} />
      <Path d={`M37 14 V108 M43 14 V108`} stroke={colors.text} strokeWidth={1} strokeDasharray="2 3" opacity={0.7} />
      <Txt x={40} y={118} text="core" size={7} color={colors.textDim} />
      <Txt x={70} y={118} text="bit" size={7} color={colors.textDim} />
      {/* wood section */}
      <Rect x={104} y={30} width={84} height={70} fill={WOOD} {...ST} />
      <Rect x={146 - bitW / 2} y={30} width={bitW} height={60} fill={WOOD_DARK} />
      <Screw x={146} y={26} len={58} core={6} outer={state === 0 ? 10 : 12} />
      {state === 2 && <Path d="M146 92 l-6 8 l4 0 l-5 8 M150 30 l6 -6" stroke={OUT} strokeWidth={2} fill="none" />}
      {state === 0 && <Path d="M139 40 v40 M153 40 v40" stroke={colors.red} strokeWidth={1.5} strokeDasharray="2 2" />}
      {state === 1 ? <Check x={180} y={20} r={9} /> : <Cross x={180} y={20} r={9} />}
      <Lbl x={146} y={118} text={['TOO WIDE: NO BITE', 'MATCH THE CORE', 'TOO NARROW: SPLITS'][state]} color={state === 1 ? colors.green : colors.red} size={7.5} />
      <Steps labels={['Wide', 'Core', 'Thin']} active={state} x={46} y={132} w={34} color={state === 1 ? colors.green : colors.red} />
    </G>
  );
}

/* STUDS & ANCHORS: find the stud first; hollow wall needs a rated anchor. */
export function StudFinder({ t }: VP) {
  const T = t % 10;
  const phaseB = T > 5.5;
  const fx = 30 + ((Math.sin(T * 1.2 - Math.PI / 2) + 1) / 2) * 130;
  const studX = 120;
  const on = Math.abs(fx - studX) < 10;
  if (!phaseB) {
    return (
      <G>
        <Rect x={0} y={0} width={200} height={150} fill="#D8D2C6" />
        <Rect x={studX - 9} y={0} width={18} height={150} fill={WOOD} opacity={on || T > 4 ? 0.45 : 0.08} />
        <G transform={`translate(${fx} 0)`}>
          <Rect x={-14} y={54} width={28} height={42} rx={7} fill={colors.blue} {...ST} />
          <Rect x={-8} y={60} width={16} height={9} rx={2} fill="#9ED4F5" stroke={OUT} strokeWidth={1.2} />
          <Circle cx={0} cy={82} r={4} fill={on ? colors.green : '#1B2229'} stroke={OUT} strokeWidth={1.2} />
          {on && <Path d="M16 66 q6 6 0 12 M20 62 q10 10 0 20" stroke={colors.green} strokeWidth={2} fill="none" />}
        </G>
        <Lbl x={100} y={20} text={on ? 'BEEP! STUD' : 'SLIDE TO FIND STUDS'} color={on ? colors.green : OUT} bg={on ? 'rgba(12,16,20,0.82)' : 'rgba(255,255,255,0.6)'} size={8} />
        <Lbl x={100} y={134} text="studs first for heavy loads" bg="rgba(12,16,20,0.82)" size={7} />
      </G>
    );
  }
  const open = eseg(T, 6.4, 7.4);
  return (
    <G>
      {/* section through hollow drywall */}
      <Rect x={84} y={10} width={10} height={120} fill="#E8E2D6" {...ST} strokeWidth={2} />
      <Rect x={30} y={60} width={54} height={8} rx={2} fill={STEEL} {...ST} strokeWidth={1.5} />
      <Rect x={20} y={40} width={10} height={40} rx={2} fill={colors.gold} {...ST} strokeWidth={1.5} />
      <Path d={`M94 60 L${110 + open * 4} ${56 - open * 10} M94 68 L${110 + open * 4} ${72 + open * 10}`} stroke={OUT} strokeWidth={6} strokeLinecap="round" />
      <Path d={`M94 60 L${110 + open * 4} ${56 - open * 10} M94 68 L${110 + open * 4} ${72 + open * 10}`} stroke={colors.gold} strokeWidth={3} strokeLinecap="round" />
      <Rect x={130} y={44} width={62} height={38} rx={4} fill="#F2EEE8" {...ST} strokeWidth={2} />
      <Txt x={161} y={58} text="RATED" size={7} color={OUT} />
      <Txt x={161} y={74} text="20 kg" size={11} color={OUT} />
      <Check x={188} y={44} r={7} on={T > 7.6} />
      <Lbl x={100} y={140} text="HOLLOW WALL: RATED ANCHOR" color={colors.gold} size={7.5} />
      <Txt x={56} y={96} text="load + margin" size={6.5} color={colors.textDim} />
    </G>
  );
}

/* SNUG: drive until firm, stop; recheck level. */
export function SnugScrew({ t }: VP) {
  const T = t % 8;
  const drive = eseg(T, 0.3, 3);
  const torque = clamp(drive * 0.72);
  const stopped = T > 3;
  const levelOn = T > 4;
  const bub = levelOn ? Math.cos(seg(T, 4, 5.5) * Math.PI * 3) * (1 - seg(T, 4, 5.5)) * 6 : 0;
  return (
    <G>
      <Rect x={0} y={0} width={44} height={150} fill="#D8D2C6" />
      <Path d="M44 0 V150" stroke={OUT} strokeWidth={2.5} />
      {/* bracket */}
      <Path d="M44 40 H52 V110 H44 Z M52 100 H120 V108 H52 Z" fill={STEEL} {...ST} strokeWidth={2} />
      <G transform={`translate(${lerp(30, -18, drive)} 0) rotate(90 70 60)`}>
        <Screw x={70} y={60} len={30} core={5} outer={10} rot={stopped ? 0 : t * 900} />
      </G>
      {/* torque meter */}
      <Rect x={140} y={26} width={16} height={90} rx={8} fill="#1B2229" {...ST} strokeWidth={2} />
      <Rect x={142} y={30 + 82 * (1 - 0.82)} width={12} height={82 * 0.1} fill={colors.green} opacity={0.5} />
      <Rect x={142} y={30} width={12} height={82 * 0.18} fill={colors.red} opacity={0.4} />
      <Rect x={143} y={112 - 82 * torque} width={10} height={82 * torque} rx={4} fill={stopped ? colors.green : colors.gold} />
      <Txt x={162} y={46} text="SNUG" size={7} color={colors.green} anchor="start" />
      <Txt x={162} y={30} text="strip" size={6} color={colors.red} anchor="start" />
      {levelOn && (
        <G>
          <Rect x={56} y={86} width={60} height={12} rx={3} fill={colors.green} {...ST} strokeWidth={2} />
          <Rect x={78} y={88.5} width={16} height={7} rx={3.5} fill="#E8F5A0" stroke={OUT} strokeWidth={1} />
          <Circle cx={86 + bub} cy={92} r={2.6} fill="#FFFFFF" stroke={OUT} strokeWidth={0.8} />
        </G>
      )}
      <Lbl x={110} y={136} text={levelOn ? 'RECHECK LEVEL' : stopped ? 'SNUG? STOP.' : 'DRIVE IN'} color={stopped ? colors.green : colors.gold} size={8} />
    </G>
  );
}

export const toolVisuals = {
  toolKit: ToolKit,
  drillDriver: DrillDriver,
  bitMatch: BitMatch,
  tapeMeasure: TapeMeasure,
  levelLine: LevelLine,
  tolerance: Tolerance,
  pilotHole: PilotHole,
  studFinder: StudFinder,
  snugScrew: SnugScrew,
};
