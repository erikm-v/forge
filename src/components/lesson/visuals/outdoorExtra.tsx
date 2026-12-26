import type { ComponentType, ReactNode } from 'react';
import { Circle, Ellipse, G, Line, Path, Rect } from 'react-native-svg';
import { colors } from '@/src/theme';
import {
  Arrow,
  Check,
  Cross,
  Flame,
  GrillBody,
  Ground,
  Lbl,
  OUT,
  ROPE,
  Rope,
  ST,
  STEEL,
  Steak,
  Thermo,
  Txt,
  type P,
  type VP,
  WOOD,
  clamp,
  eseg,
  lerp,
  lerpColor,
  phaseOf,
  seg,
} from './kit';

/* ============================================================== shared bits */
const MEAT_RAW = '#C9564A';

function Probe({ x, y, len = 46, read }: { x: number; y: number; len?: number; read?: string }) {
  return (
    <G>
      <Path d={`M${x} ${y} L${x} ${y - len}`} stroke={OUT} strokeWidth={4.5} strokeLinecap="round" />
      <Path d={`M${x} ${y} L${x} ${y - len}`} stroke={STEEL} strokeWidth={2.2} strokeLinecap="round" />
      <Circle cx={x} cy={y} r={1.8} fill={colors.red} />
      <Rect x={x - 12} y={y - len - 16} width={24} height={16} rx={4} fill={colors.orange} {...ST} strokeWidth={2} />
      {read ? <Lbl x={x} y={y - len - 8} text={read} bg="transparent" color={OUT} size={7.5} /> : null}
    </G>
  );
}

function Person({ x, y, c = colors.orange, crouch = false, s = 1 }: { x: number; y: number; c?: string; crouch?: boolean; s?: number }) {
  if (crouch)
    return (
      <G transform={`translate(${x} ${y}) scale(${s})`}>
        <Rect x={-9} y={-2} width={18} height={3} rx={1.5} fill="#3A6EA5" />
        <Ellipse cx={0} cy={-9} rx={6} ry={7} fill={c} stroke={OUT} strokeWidth={1.5} />
        <Circle cx={2} cy={-17} r={4} fill="#F2D2B0" stroke={OUT} strokeWidth={1.5} />
      </G>
    );
  return (
    <G transform={`translate(${x} ${y}) scale(${s})`}>
      <Path d="M-2 -9 L-3 0 M2 -9 L3 0" stroke={OUT} strokeWidth={2.5} strokeLinecap="round" />
      <Rect x={-4.5} y={-22} width={9} height={14} rx={4} fill={c} stroke={OUT} strokeWidth={1.5} />
      <Circle cx={0} cy={-26} r={4} fill="#F2D2B0" stroke={OUT} strokeWidth={1.5} />
    </G>
  );
}

function Pine({ x, y, h = 30, c = '#3A6B44' }: { x: number; y: number; h?: number; c?: string }) {
  const w = h * 0.4;
  return (
    <G>
      <Rect x={x - 1.5} y={y - h * 0.2} width={3} height={h * 0.2} fill="#5A3A22" />
      <Path d={`M${x} ${y - h} L${x + w} ${y - h * 0.18} L${x - w} ${y - h * 0.18} Z`} fill={c} stroke={OUT} strokeWidth={1.2} strokeLinejoin="round" />
    </G>
  );
}

function Bolt({ x, y0, y1, on }: { x: number; y0: number; y1: number; on: boolean }) {
  if (!on) return null;
  const d = `M${x + 8} ${y0} L${x - 4} ${lerp(y0, y1, 0.35)} L${x + 5} ${lerp(y0, y1, 0.45)} L${x - 3} ${lerp(y0, y1, 0.75)} L${x + 2} ${lerp(y0, y1, 0.8)} L${x} ${y1}`;
  return (
    <G>
      <Path d={d} stroke="#BFD4FF" strokeWidth={6} fill="none" opacity={0.4} />
      <Path d={d} stroke="#FFFFFF" strokeWidth={2.2} fill="none" />
    </G>
  );
}

function Cloud({ x, y, s = 1, c = '#3A434C' }: { x: number; y: number; s?: number; c?: string }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${s})`}>
      <Ellipse cx={-16} cy={4} rx={16} ry={10} fill={c} />
      <Ellipse cx={4} cy={-2} rx={20} ry={14} fill={c} />
      <Ellipse cx={22} cy={5} rx={14} ry={9} fill={c} />
      <Rect x={-30} y={4} width={64} height={10} rx={5} fill={c} />
    </G>
  );
}

function Pot({ x, y, stage, t }: { x: number; y: number; stage: number; t: number }) {
  return (
    <G>
      <Path d={`M${x - 20} ${y - 14} L${x - 17} ${y + 12} Q${x} ${y + 16} ${x + 17} ${y + 12} L${x + 20} ${y - 14} Z`} fill="#9AA6B1" {...ST} strokeWidth={2} />
      <Ellipse cx={x} cy={y - 11} rx={18} ry={4} fill="#5AA8E0" stroke={OUT} strokeWidth={1.2} />
      {stage > 0 &&
        Array.from({ length: stage === 3 ? 9 : stage === 2 ? 4 : 2 }, (_, i) => {
          const ph = (t * (stage === 3 ? 2.6 : 1) + i * 0.31) % 1;
          return <Circle key={i} cx={x - 14 + ((i * 11) % 28)} cy={y - 11 - ph * (stage === 3 ? 7 : 3)} r={stage === 3 ? 2.2 : 1.3} fill="none" stroke="#E8F4FC" strokeWidth={1} opacity={1 - ph * 0.5} />;
        })}
      {stage >= 2 &&
        [0, 1].map((i) => {
          const ph = (t * 0.7 + i / 2) % 1;
          return <Path key={`s${i}`} d={`M${x - 6 + i * 12} ${y - 18 - ph * 22} q-3 -5 0 -10`} stroke="#E8EEF2" strokeWidth={2} fill="none" opacity={1 - ph} />;
        })}
    </G>
  );
}

function Stove({ x, y, lit, t }: { x: number; y: number; lit: boolean; t: number }) {
  return (
    <G>
      <Rect x={x - 16} y={y} width={32} height={12} rx={4} fill={STEEL} {...ST} strokeWidth={1.8} />
      {lit && [-8, 0, 8].map((dx, i) => <Path key={i} d={`M${x + dx - 2} ${y} Q${x + dx} ${y - 7 - Math.sin(t * 14 + i) * 2} ${x + dx + 2} ${y} Z`} fill="#5AB4FF" />)}
    </G>
  );
}

/* ============================================================== GRILL: gr-1 */

/* Chimney: coals ash over, pour onto one side, rake level. */
function GrChimney({ t }: VP) {
  const T = t % 9;
  const ash = seg(T, 0.3, 3);
  const tip = eseg(T, 3.3, 4.3) * (1 - eseg(T, 8.3, 9));
  const pour = seg(T, 4.2, 5.6);
  const rake = seg(T, 5.8, 7.6);
  const coals: ReactNode[] = [];
  for (let i = 0; i < 8; i++) {
    const shown = pour > i / 8;
    if (!shown) continue;
    const pileX = 54 + (i % 4) * 4;
    const flatX = 40 + (i % 4) * 14;
    const cx = lerp(pileX, flatX, rake);
    const cy = lerp(118 - Math.floor(i / 4) * 8, 118 - Math.floor(i / 4) * 5, rake);
    coals.push(<Circle key={i} cx={cx} cy={cy} r={5.5} fill={lerpColor('#5A2A1A', '#FF7A1A', 0.5 + 0.5 * Math.sin(t * 3 + i))} stroke={OUT} strokeWidth={1.2} />);
  }
  const cx = 86;
  const cy = 46;
  return (
    <G>
      <Path d="M20 100 Q24 140 100 142 Q176 140 180 100 Z" fill="#2A2F35" {...ST} />
      {coals}
      <G transform={`rotate(${-tip * 115} ${cx + 16} ${cy + 30})`}>
        <Rect x={cx - 16} y={cy - 10} width={32} height={42} rx={3} fill="#9AA6B1" {...ST} strokeWidth={2} />
        {[0, 1, 2].map((i) => (
          <Circle key={i} cx={cx - 8 + i * 8} cy={cy - 6} r={4.5} fill={lerpColor('#2A2A2A', '#C9C3BA', ash)} stroke={OUT} strokeWidth={1} />
        ))}
        {ash < 1 && tip < 0.1 && [0, 1].map((i) => <Flame key={i} x={cx - 6 + i * 12} y={cy - 8} s={0.35 + ash * 0.2} t={t} phase={i} />)}
        <Path d={`M${cx + 16} ${cy + 6} h10`} stroke={OUT} strokeWidth={4} strokeLinecap="round" />
      </G>
      {rake > 0 && rake < 1 && <Path d={`M${lerp(70, 40, rake)} 90 l-6 24`} stroke={WOOD} strokeWidth={3} />}
      <Path d="M100 96 V140" stroke={colors.textMute} strokeWidth={1.5} strokeDasharray="3 3" />
      <Lbl x={100} y={12} text={T < 3.2 ? 'WAIT: GRAY ASH ON TOP' : T < 5.7 ? 'POUR ON ONE SIDE' : 'RAKE LEVEL'} color={colors.orange} size={8} />
      {T > 5.8 && <Lbl x={55} y={146} text="HOT" color={colors.orange} size={7} />}
      {T > 5.8 && <Lbl x={145} y={146} text="COOL (empty)" color={colors.blue} size={7} />}
    </G>
  );
}

/* Vents: bottom vent = throttle; top vent over the cool side draws heat across the food. */
function GrVents({ t }: VP) {
  const T = t % 8;
  const open = T < 4 ? eseg(T, 0.4, 1.4) : 1 - eseg(T, 4.4, 5.4);
  const heat = 0.35 + open * 0.65;
  return (
    <G>
      <GrillBody t={t} heat={heat} />
      <Path d="M28 88 Q30 40 100 36 Q170 40 172 88" fill="none" stroke="#5C6B78" strokeWidth={3} />
      {/* top vent over the cool side */}
      <Rect x={138} y={38} width={18} height={6} rx={2} fill={OUT} />
      <Steak x={135} y={81} w={40} h={12} sear={0.5} />
      {/* airflow */}
      {[0, 1, 2, 3].map((i) => {
        const k = (t * (0.4 + open * 0.6) + i / 4) % 1;
        const pts: P[] = [
          [60, 138],
          [62, 104],
          [100, 64],
          [147, 44],
        ];
        const a = Math.min(2, Math.floor(k * 3));
        const f = k * 3 - a;
        const x = lerp(pts[a][0], pts[a + 1][0], f);
        const y = lerp(pts[a][1], pts[a + 1][1], f);
        return <Circle key={i} cx={x} cy={y} r={2.2 + open} fill={colors.orange} opacity={0.4 + open * 0.5} />;
      })}
      {/* bottom vent */}
      <Rect x={46} y={136} width={28} height={6} rx={2} fill="#1B2229" stroke={OUT} strokeWidth={1.5} />
      <Rect x={46} y={136} width={28 * open} height={6} rx={2} fill={colors.gold} />
      <Thermo x={186} y={30} h={60} v={heat} />
      <Lbl x={60} y={14} text={open > 0.5 ? 'BOTTOM VENT OPEN = HOTTER' : 'VENT CLOSED = COOLER'} color={open > 0.5 ? colors.orange : colors.blue} size={7.5} />
      <Lbl x={150} y={28} text="top vent: cool side" size={7} />
    </G>
  );
}

/* What goes where: thin & fast hot, thick & slow cool. */
function GrWhereFood({ t }: VP) {
  const T = t % 6;
  const k = eseg(T, 0.5, 2) ;
  const k2 = eseg(T, 2.5, 4);
  return (
    <G>
      <GrillBody t={t} />
      <Path d="M100 50 V128" stroke={colors.textMute} strokeWidth={1.5} strokeDasharray="3 3" />
      <G transform={`translate(0 ${(1 - k) * -40})`} opacity={k}>
        <Ellipse cx={58} cy={83} rx={14} ry={4.5} fill="#7A3E2A" {...ST} strokeWidth={1.8} />
        <Steak x={82} y={83} w={24} h={6} sear={0.7} fat={false} />
      </G>
      <G transform={`translate(0 ${(1 - k2) * -40})`} opacity={k2}>
        <Steak x={130} y={80} w={30} h={16} sear={0.3} />
        <Path d="M152 86 q8 -14 18 -4 q4 8 -6 10 Z" fill="#E8B07A" {...ST} strokeWidth={1.8} />
      </G>
      <Lbl x={62} y={18} text="HOT: thin & fast" color={colors.orange} size={8} />
      <Lbl x={62} y={32} text="burgers, thin steaks" size={7} />
      <Lbl x={145} y={18} text="COOL: thick & slow" color={colors.blue} size={8} />
      <Lbl x={145} y={32} text="thick steaks, chicken" size={7} />
      <Lbl x={100} y={144} text="medium heat: sausages, veg" color={colors.gold} size={7} />
    </G>
  );
}

/* Gas: lid open to light, one side on. */
function GrGasLight({ t }: VP) {
  const T = t % 8;
  const shut = T > 4;
  const lit = (T > 1.4 && T < 4) || T > 7;
  const boom = T > 5.6 && T < 6.6;
  const gas = T > 4.4 && T < 5.6 ? seg(T, 4.4, 5.6) : 0;
  return (
    <G>
      <Rect x={30} y={76} width={140} height={40} rx={6} fill="#3C4A57" {...ST} />
      <G transform={`rotate(${shut ? 0 : -70} 168 76)`}>
        <Path d="M30 76 Q32 40 100 38 Q168 40 170 76 Z" fill="#4E5B67" {...ST} />
      </G>
      {[52, 78, 104, 130].map((x, i) => (
        <G key={x}>
          <Path d={`M${x} 84 h16`} stroke={OUT} strokeWidth={3} />
          {lit && i < 2 && [0, 1, 2].map((j) => <Path key={j} d={`M${x + 2 + j * 6} 84 q2 -6 4 0`} fill="#5AB4FF" />)}
        </G>
      ))}
      {gas > 0 && <Ellipse cx={100} cy={64} rx={60 * gas} ry={14 * gas} fill="#C9E3B8" opacity={0.35} />}
      {boom && <Circle cx={100} cy={60} r={46} fill={colors.orange} opacity={0.6} />}
      {[0, 1, 2, 3].map((i) => (
        <Circle key={i} cx={58 + i * 26} cy={128} r={6} fill={i < 2 && (lit || boom) ? colors.orange : '#9AA6B1'} {...ST} strokeWidth={1.5} />
      ))}
      {shut ? <Cross x={30} y={30} r={10} on={T > 5.6} /> : <Check x={30} y={30} r={10} on={T > 1.4} />}
      <Lbl x={110} y={18} text={shut ? 'LID SHUT: GAS POOLS' : 'LID OPEN TO LIGHT'} color={shut ? colors.red : colors.green} size={8} />
      <Lbl x={100} y={146} text="left burners on, right off = two zones" size={7} />
    </G>
  );
}

/* ============================================================== GRILL: gr-2 */
const BANDS2 = [
  { name: 'RARE', lo: 49, hi: 52, c: '#C23B44' },
  { name: 'MED-RARE', lo: 54, hi: 57, c: '#D95E66' },
  { name: 'MEDIUM', lo: 57, hi: 63, c: '#DE8F86' },
  { name: 'WELL', lo: 68, hi: 74, c: '#A88C7C' },
];
/* Doneness chart: rested core temperatures, with the USDA line. */
function GrDoneChart({ t }: VP) {
  const T = t % 8;
  const i = phaseOf(T, [2, 4, 6, 8]);
  const b = BANDS2[i];
  return (
    <G>
      {BANDS2.map((bb, k) => (
        <G key={bb.name}>
          <Rect x={14} y={22 + k * 26} width={60} height={22} rx={8} fill={bb.c} stroke={k === i ? colors.gold : OUT} strokeWidth={k === i ? 3 : 2} />
          <Txt x={44} y={36 + k * 26} text={bb.name} size={7.5} color={OUT} />
          <Txt x={80} y={36 + k * 26} text={`${bb.lo}-${bb.hi}°C`} size={8} anchor="start" color={k === i ? colors.gold : colors.text} />
          <Txt x={80} y={44 + k * 26} text={`${Math.round((bb.lo * 9) / 5 + 32)}-${Math.round((bb.hi * 9) / 5 + 32)}°F`} size={6.5} anchor="start" color={colors.textDim} />
        </G>
      ))}
      <Rect x={130} y={34} width={58} height={40} rx={14} fill="#6E3A22" {...ST} />
      <Rect x={136} y={40} width={46} height={28} rx={10} fill={b.c} />
      <Probe x={159} y={56} len={30} read={`${Math.round(lerp(b.lo, b.hi, 0.5))}°`} />
      <Lbl x={159} y={88} text="after resting" size={7} />
      <Lbl x={100} y={136} text="USDA safe minimum for steak: 63°C / 145°F" color={colors.gold} size={7} />
    </G>
  );
}

/* Sear then finish: crust over direct heat, flare = slide to cool. */
function GrSearFinish({ t }: VP) {
  const T = t % 8;
  const flip = eseg(T, 1.8, 2.3) * 180;
  const flare = T > 3 && T < 4.6 ? Math.sin(seg(T, 3, 4.6) * Math.PI) : 0;
  const move = eseg(T, 4, 4.8) * (1 - eseg(T, 7.6, 8));
  const x = lerp(62, 136, move);
  return (
    <G>
      <GrillBody t={t} flare={flare * 0.9} />
      <Path d="M100 50 V128" stroke={colors.textMute} strokeWidth={1.5} strokeDasharray="3 3" />
      <G transform={`rotate(${flip} ${x} 80)`}>
        <Steak x={x} y={80} w={44} h={15} sear={clamp(T / 3)} />
      </G>
      {T > 4 && T < 4.9 && <Arrow x1={80} y1={60} x2={120} y2={60} />}
      <Lbl x={100} y={14} text={T < 3 ? 'SEAR BOTH SIDES HOT' : T < 4.8 ? 'FLARE? SLIDE IT COOL' : 'FINISH ON THE COOL SIDE'} color={T < 3 ? colors.orange : T < 4.8 ? colors.red : colors.blue} size={8} />
      {T > 5 && <Lbl x={136} y={56} text="probe, pull 52-54°C" color={colors.gold} size={7} />}
    </G>
  );
}

/* ============================================================== GRILL: gr-3 */
/* Grease fire: lid down, vents shut (gas: burners off), wait. */
function GrGreaseFire({ t }: VP) {
  const T = t % 9;
  const lid = eseg(T, 1.6, 2.4);
  const vents = eseg(T, 2.8, 3.4);
  const fire = T < 2.4 ? 1 : Math.max(0, 1 - (T - 2.4) / 3.5);
  const ang = (1 - lid) * 60;
  return (
    <G>
      <GrillBody t={t} zones={false} flare={fire * 1.1} />
      <G transform={`rotate(${ang} 172 88)`}>
        <Path d="M28 88 Q30 40 100 38 Q170 40 172 88 Z" fill="#4E5B67" {...ST} />
        <Rect x={92} y={34} width={16} height={6} rx={2} fill={vents > 0.5 ? '#1B2229' : colors.gold} stroke={OUT} strokeWidth={1.2} />
      </G>
      <Rect x={86} y={136} width={28} height={6} rx={2} fill="#1B2229" stroke={OUT} strokeWidth={1.5} />
      <Rect x={86} y={136} width={28 * (1 - vents)} height={6} rx={2} fill={colors.gold} />
      <Steps labels={['LID', 'VENTS', 'WAIT']} active={T < 2.4 ? 0 : T < 3.4 ? 1 : 2} />
      <Lbl x={100} y={14} text={T < 2.4 ? 'GREASE FIRE' : T < 3.4 ? 'SHUT THE AIR' : 'WAIT. NO PEEKING'} color={T < 2.4 ? colors.red : colors.gold} size={8} />
      <G transform="translate(176 120)">
        <Rect x={-7} y={-12} width={14} height={18} rx={4} fill="#3A9EE8" stroke={OUT} strokeWidth={1.5} />
        <Path d="M-11 -14 L11 8 M11 -14 L-11 8" stroke={colors.red} strokeWidth={3} strokeLinecap="round" />
      </G>
    </G>
  );
}
function Steps({ labels, active }: { labels: string[]; active: number }) {
  return (
    <G>
      {labels.map((l, i) => (
        <G key={l}>
          <Rect x={14} y={30 + i * 18} width={44} height={14} rx={7} fill={i === active ? colors.gold : i < active ? '#2E3944' : '#1B2229'} stroke={OUT} strokeWidth={1.2} />
          <Txt x={36} y={40 + i * 18} text={`${i + 1} ${l}`} size={7} color={i === active ? OUT : colors.textDim} />
        </G>
      ))}
    </G>
  );
}

/* ============================================================== GRILL: gr-4 */
/* Safe minimums table with icons. */
function GrSafeTemps({ t }: VP) {
  const T = t % 6;
  const hi = phaseOf(T, [2, 4, 6]);
  const rows = [
    { c: '74°C', f: '165°F', name: 'POULTRY', sub: 'whole, pieces, ground', icon: 'bird' },
    { c: '71°C', f: '160°F', name: 'GROUND MEAT', sub: 'burgers, sausages', icon: 'patty' },
    { c: '63°C', f: '145°F', name: 'WHOLE CUTS + FISH', sub: 'steak, chops: rest 3 min', icon: 'chop' },
  ];
  return (
    <G>
      {rows.map((r, i) => {
        const y = 18 + i * 42;
        const on = i === hi;
        return (
          <G key={r.name}>
            <Rect x={8} y={y} width={184} height={36} rx={10} fill={on ? '#26303A' : '#1B2229'} stroke={on ? colors.gold : '#2E3944'} strokeWidth={on ? 2.5 : 1.5} />
            {r.icon === 'bird' && <Path d={`M22 ${y + 26} q-6 -14 6 -16 q10 -2 14 6 q6 0 6 6 q-2 6 -12 6 Z`} fill="#E8B07A" stroke={OUT} strokeWidth={1.5} />}
            {r.icon === 'patty' && <Ellipse cx={32} cy={y + 20} rx={13} ry={6} fill="#7A3E2A" stroke={OUT} strokeWidth={1.5} />}
            {r.icon === 'chop' && <Steak x={32} y={y + 19} w={24} h={11} sear={0.4} />}
            <Txt x={52} y={y + 16} text={r.name} size={8} anchor="start" />
            <Txt x={52} y={y + 28} text={r.sub} size={6.5} anchor="start" color={colors.textDim} />
            <Txt x={186} y={y + 17} text={r.c} size={11} anchor="end" color={on ? colors.gold : colors.text} />
            <Txt x={186} y={y + 29} text={r.f} size={7.5} anchor="end" color={colors.textDim} />
          </G>
        );
      })}
      <Lbl x={100} y={146} text="USDA minimums, measured at the thickest centre" size={6.5} />
    </G>
  );
}

/* Whole cut vs ground: surface germs stay outside vs get mixed in. */
function GrGroundMeat({ t }: VP) {
  const T = t % 8;
  const sear = eseg(T, 1, 2.5);
  const grind = eseg(T, 4, 6);
  const dots = Array.from({ length: 14 }, (_, i) => i);
  return (
    <G>
      {/* steak */}
      <Rect x={14} y={50} width={76} height={40} rx={12} fill={lerpColor(MEAT_RAW, '#7A4632', sear * 0.4)} {...ST} />
      <Rect x={20} y={56} width={64} height={28} rx={8} fill={MEAT_RAW} opacity={0.6} />
      {dots.map((i) => {
        const a = (i / 14) * Math.PI * 2;
        return <Circle key={i} cx={52 + Math.cos(a) * 38} cy={70 + Math.sin(a) * 20} r={2} fill={colors.green} opacity={1 - sear} />;
      })}
      <Lbl x={52} y={28} text="WHOLE STEAK" size={8} />
      <Lbl x={52} y={104} text={sear > 0.6 ? 'sear kills surface germs' : 'germs sit on the surface'} size={6.5} color={sear > 0.6 ? colors.green : colors.text} />
      {/* patty */}
      <Ellipse cx={148} cy={72} rx={38} ry={20} fill="#B4424E" {...ST} />
      {dots.map((i) => {
        const a = (i / 14) * Math.PI * 2;
        const ox = 148 + Math.cos(a) * 36;
        const oy = 72 + Math.sin(a) * 18;
        const ix = 148 + Math.cos(a * 3.1 + i) * (6 + (i % 5) * 5);
        const iy = 72 + Math.sin(a * 2.3 + i) * (3 + (i % 4) * 3);
        return <Circle key={i} cx={lerp(ox, ix, grind)} cy={lerp(oy, iy, grind)} r={2} fill={colors.green} />;
      })}
      <Lbl x={148} y={28} text="GROUND BEEF" size={8} />
      <Lbl x={148} y={104} text={grind > 0.5 ? 'germs mixed all through' : 'grinding...'} size={6.5} color={grind > 0.5 ? colors.red : colors.text} />
      <Lbl x={100} y={136} text="steak 63°C · burgers 71°C (160°F)" color={colors.gold} size={7.5} />
    </G>
  );
}

/* Coldest spot: heat rings move inward; probe the centre of the thickest part. */
function GrColdSpot({ t }: VP) {
  const T = t % 7;
  const k = eseg(T, 0, 3);
  const tipX = T < 3.5 ? 160 : lerp(160, 62, eseg(T, 3.5, 4.6));
  const reading = T < 3.5 ? 78 : Math.round(lerp(78, 66, eseg(T, 3.6, 5)));
  const shape = 'M14 112 L16 84 L28 66 L52 58 L84 58 L120 66 L160 80 L186 94 L188 112 Z';
  return (
    <G>
      <Path d={shape} fill="#F4E1D4" {...ST} />
      {[0, 1, 2].map((i) => {
        const inset = (1 - k) * 0 + i * 8 + k * 4;
        return <Path key={i} d={shape} fill="none" stroke={['#F2CDC0', '#F0BCB2', '#EFAAA8'][i]} strokeWidth={8} transform={`translate(${inset * 0.3} ${inset * 0.25}) scale(${1 - inset * 0.004})`} opacity={0.9} />;
      })}
      <Ellipse cx={62} cy={90} rx={18 - k * 6} ry={9 - k * 3} fill="#EFAAA8" />
      <Path d="M8 114 H192" stroke="#9AA6B1" strokeWidth={3} strokeDasharray="8 4" />
      <Probe x={tipX} y={tipX > 150 ? 98 : 90} len={52} read={`${reading}°`} />
      <Lbl x={62} y={130} text="thickest centre = coldest" color={colors.green} size={7.5} />
      {T < 3.5 ? <Lbl x={160} y={130} text="thin end reads hot" color={colors.red} size={7} /> : null}
      <Lbl x={100} y={14} text="HEAT MOVES IN FROM OUTSIDE" color={colors.orange} size={8} />
    </G>
  );
}

/* Bone gives false readings; whole bird: breast and thigh. */
function GrBoneProbe({ t }: VP) {
  const T = t % 8;
  const bone = T < 4;
  const x = bone ? lerp(70, 92, eseg(T, 0.3, 1.2)) : lerp(92, 60, eseg(T, 4.2, 5.2));
  return (
    <G>
      <Rect x={20} y={60} width={140} height={46} rx={10} fill="#F1D6CA" {...ST} />
      <Rect x={84} y={62} width={16} height={42} rx={4} fill="#EFE8DA" stroke={OUT} strokeWidth={1.5} />
      <Rect x={140} y={60} width={20} height={46} rx={6} fill="#F3E6CF" stroke={OUT} strokeWidth={1.5} />
      <Lbl x={92} y={116} text="BONE" size={7} />
      <Lbl x={150} y={116} text="FAT" size={7} />
      <Probe x={x} y={86} len={40} read={bone && T > 1.2 ? '71°' : !bone && T > 5.2 ? '63°' : '…'} />
      {bone ? <Cross x={180} y={36} r={10} on={T > 1.4} /> : <Check x={180} y={36} r={10} on={T > 5.4} />}
      <Lbl x={100} y={14} text={bone ? 'TOUCHING BONE: FALSE READING' : 'IN THE MEAT: REAL NUMBER'} color={bone ? colors.red : colors.green} size={7.5} />
      <Lbl x={100} y={138} text="whole bird: thickest breast + inner thigh" color={colors.gold} size={7} />
    </G>
  );
}

/* Ice-water calibration. */
function GrIceTest({ t }: VP) {
  const T = t % 8;
  const inX = eseg(T, 0.3, 1.2);
  const settle = seg(T, 1.2, 3.2);
  const fix = eseg(T, 4.2, 5.4);
  const err = 3 * (1 - fix);
  const read = lerp(21, err, settle);
  return (
    <G>
      <Path d="M60 40 L66 136 L134 136 L140 40" fill="rgba(158,212,245,0.15)" stroke="#CFE6F5" strokeWidth={2.5} />
      <Path d="M62 58 L67 134 L133 134 L138 58 Z" fill="rgba(90,170,230,0.45)" />
      {[
        [76, 66, 10],
        [104, 70, -15],
        [124, 64, 20],
        [86, 98, 30],
        [118, 106, -8],
      ].map(([x, y, r], i) => (
        <Rect key={i} x={x - 9} y={y - 9} width={18} height={18} rx={4} fill="rgba(235,247,255,0.85)" stroke="#9FC8E6" strokeWidth={1.5} transform={`rotate(${r} ${x} ${y})`} />
      ))}
      <Probe x={100} y={lerp(30, 100, inX)} len={56} />
      <Rect x={148} y={20} width={46} height={26} rx={6} fill="#C9E3B8" {...ST} strokeWidth={2} />
      <Txt x={171} y={38} text={`${read.toFixed(1)}°`} size={10} color={OUT} />
      {T > 3.2 && T < 4.4 && <Lbl x={171} y={58} text="should be 0°C" color={colors.red} size={7} />}
      {T > 4.2 && (
        <G>
          <Circle cx={171} cy={78} r={9} fill={STEEL} {...ST} strokeWidth={1.5} />
          <Path d={`M171 78 L${171 + Math.cos(fix * 6) * 7} ${78 + Math.sin(fix * 6) * 7}`} stroke={OUT} strokeWidth={2} />
          <Lbl x={171} y={98} text="adjust" size={7} />
        </G>
      )}
      {fix > 0.95 && <Check x={171} y={120} r={9} />}
      <Lbl x={70} y={14} text="ICE + WATER = 0°C / 32°F" color={colors.blue} size={8} />
    </G>
  );
}

/* ============================================================== GRILL: gr-5 */
/* Water pan & small fire. */
function GrWaterPan({ t }: VP) {
  const T = t % 7;
  const pan = eseg(T, 0.5, 1.6);
  const meat = eseg(T, 2.2, 3.2);
  return (
    <G>
      <Path d="M30 88 Q34 132 100 134 Q166 132 170 88 Z" fill="#2A2F35" {...ST} />
      {[0, 1, 2].map((i) => (
        <Circle key={i} cx={48 + i * 11} cy={118 - (i % 2) * 4} r={5.5} fill={lerpColor('#5A2A1A', '#FF7A1A', 0.5 + 0.5 * Math.sin(t * 3 + i))} stroke={OUT} strokeWidth={1.2} />
      ))}
      <G transform={`translate(0 ${(1 - pan) * -50})`} opacity={pan}>
        <Path d="M104 108 L110 124 L156 124 L162 108 Z" fill={STEEL} {...ST} strokeWidth={1.8} />
        <Rect x={108} y={110} width={50} height={5} fill="#5AA8E0" />
      </G>
      <Path d="M26 88 H174" stroke={OUT} strokeWidth={4} />
      <Path d="M27 88 H173" stroke={STEEL} strokeWidth={2} strokeDasharray="6 3" />
      <G transform={`translate(0 ${(1 - meat) * -40})`} opacity={meat}>
        <Rect x={108} y={70} width={52} height={18} rx={8} fill="#5A3020" {...ST} strokeWidth={2} />
      </G>
      {T > 3.4 && [0, 1, 2].map((i) => {
        const k = (t * 0.6 + i / 3) % 1;
        return <Path key={i} d={`M${118 + i * 14} ${106 - k * 12} q-3 -5 0 -10`} stroke="#E8EEF2" strokeWidth={1.8} fill="none" opacity={1 - k} />;
      })}
      <Lbl x={58} y={60} text="1/2 chimney" color={colors.orange} size={7.5} />
      <Lbl x={134} y={50} text="meat over the pan" color={colors.blue} size={7.5} />
      <Lbl x={100} y={14} text="SMALL FIRE · WATER PAN · COOL SIDE" color={colors.gold} size={7.5} />
    </G>
  );
}

/* Nudge the vent, wait, check: hold 110-135°C. */
function GrVentTrim({ t }: VP) {
  const T = t % 10;
  // temperature wanders: overshoot then settles in band after small vent nudges
  const temp = T < 2 ? lerp(150, 150, 0) : T < 5 ? lerp(150, 128, eseg(T, 2, 5)) : lerp(128, 122, eseg(T, 5, 9));
  const vent = T < 2 ? 0.8 : 0.45;
  const X = (s: number) => 20 + s * 16;
  const Y = (c: number) => 120 - (c - 90) * 1.3;
  const pts: string[] = [];
  for (let s = 0; s <= Math.min(T, 9.9); s += 0.25) {
    const c = s < 2 ? 150 : s < 5 ? lerp(150, 128, eseg(s, 2, 5)) : lerp(128, 122, eseg(s, 5, 9));
    pts.push(`${X(s)} ${Y(c)}`);
  }
  return (
    <G>
      <Rect x={20} y={Y(135)} width={160} height={Y(110) - Y(135)} fill={colors.green} opacity={0.2} />
      <Txt x={182} y={Y(135) + 3} text="135" size={7} anchor="start" color={colors.textDim} />
      <Txt x={182} y={Y(110) + 3} text="110" size={7} anchor="start" color={colors.textDim} />
      <Txt x={100} y={Y(114) + 3} text="target pit temp" size={7} color={colors.green} />
      <Txt x={180} y={121} text="time →" size={6} anchor="end" color={colors.textDim} />
      <Path d={`M${pts.join(' L')}`} stroke={colors.orange} strokeWidth={2.5} fill="none" />
      <Path d="M20 124 H180" stroke={colors.textMute} strokeWidth={1.2} />
      <Rect x={60} y={132} width={40} height={8} rx={3} fill="#1B2229" stroke={OUT} strokeWidth={1.2} />
      <Rect x={60} y={132} width={40 * vent} height={8} rx={3} fill={colors.gold} />
      <Txt x={110} y={139} text={T < 2 ? 'vent wide' : 'nudged smaller'} size={7} anchor="start" />
      <Lbl x={100} y={14} text={T < 2 ? 'TOO HOT: 150°C' : T < 5 ? 'NUDGE, THEN WAIT 10-15 MIN' : `HOLDING ${Math.round(temp)}°C`} color={T < 2 ? colors.red : colors.gold} size={8} />
    </G>
  );
}

/* Smoke colour: thin blue good, thick white bad. */
function GrSmokeColor({ t }: VP) {
  const puff = (x: number, color: string, thick: boolean) =>
    [0, 1, 2, 3, 4].map((i) => {
      const k = (t * 0.35 + i / 5) % 1;
      const r = thick ? 8 + k * 14 : 3 + k * 6;
      return <Circle key={i} cx={x + Math.sin(k * 6 + i) * (thick ? 6 : 3)} cy={104 - k * 80} r={r} fill={color} opacity={(1 - k) * (thick ? 0.8 : 0.45)} />;
    });
  return (
    <G>
      <Rect x={26} y={104} width={50} height={22} rx={6} fill="#2A2F35" {...ST} />
      <Rect x={124} y={104} width={50} height={22} rx={6} fill="#2A2F35" {...ST} />
      {puff(51, '#A9C4E6', false)}
      {puff(149, '#E8E8E8', true)}
      <Check x={51} y={138} r={8} />
      <Cross x={149} y={138} r={8} />
      <Lbl x={51} y={14} text="THIN BLUE" color={colors.blue} size={8} />
      <Lbl x={149} y={14} text="THICK WHITE" color={colors.red} size={8} />
      <Lbl x={51} y={28} text="clean flavour" size={7} />
      <Lbl x={149} y={28} text="bitter, acrid" size={7} />
    </G>
  );
}

/* The stall: internal temp plateaus as moisture evaporates; wrap pushes through. */
function GrStall({ t }: VP) {
  const T = t % 9;
  const X = (h: number) => 24 + h * 14;
  const Y = (c: number) => 128 - (c - 20) * 1.25;
  const curve = (h: number) => (h < 4 ? lerp(20, 68, h / 4) : h < 7 ? 68 + (h - 4) * 1.5 : 72.5 + (h - 7) * 5.5);
  const upto = Math.min(11.5, T * 1.4);
  const pts: string[] = [];
  for (let h = 0; h <= upto; h += 0.25) pts.push(`${X(h)} ${Y(curve(h))}`);
  const evap = upto > 4 && upto < 7;
  return (
    <G>
      <Path d="M24 128 H190 M24 128 V20" stroke={colors.textMute} strokeWidth={1.2} />
      <Rect x={X(4)} y={Y(76)} width={X(7) - X(4)} height={Y(64) - Y(76)} fill={colors.gold} opacity={0.18} />
      <Path d={`M${pts.join(' L')}`} stroke={colors.orange} strokeWidth={2.5} fill="none" />
      {evap && [0, 1, 2].map((i) => {
        const k = (t * 0.8 + i / 3) % 1;
        return <Path key={i} d={`M${X(5) + i * 10} ${Y(80) - k * 16} q-3 -4 0 -8`} stroke="#9FC8E6" strokeWidth={1.8} fill="none" opacity={1 - k} />;
      })}
      {upto > 7 && <Lbl x={X(8.5)} y={Y(98)} text="wrapped" color={colors.green} size={7} />}
      <Txt x={20} y={Y(70) + 3} text="65-75°C" size={6.5} anchor="end" color={colors.gold} />
      <Txt x={20} y={Y(95) + 3} text="95°C" size={6.5} anchor="end" color={colors.textDim} />
      <Path d={`M24 ${Y(95)} H190`} stroke={colors.green} strokeWidth={1} strokeDasharray="3 3" />
      <Lbl x={110} y={14} text={evap ? 'THE STALL: SWEAT COOLS IT' : upto > 7 ? 'PUSH ON TO 93-96°C' : 'HOURS AT 110-135°C'} color={colors.gold} size={7.5} />
      <Txt x={190} y={140} text="hours" size={6.5} anchor="end" color={colors.textDim} />
    </G>
  );
}

/* Wrap: foil vs butcher paper. */
function GrWrap({ t }: VP) {
  const T = t % 6;
  const wrap = eseg(T, 0.5, 2.2);
  return (
    <G>
      {[50, 150].map((x, i) => (
        <G key={x}>
          <Rect x={x - 30} y={60} width={60} height={26} rx={10} fill="#4A2818" {...ST} />
          <Rect x={x - 34 + (1 - wrap) * 70} y={56} width={68 * wrap} height={34} rx={6} fill={i === 0 ? '#C9D1D8' : '#D9B98E'} stroke={OUT} strokeWidth={2} opacity={0.95} />
          {i === 0 && wrap > 0.9 && <Path d={`M${x - 24} 66 l10 4 l10 -4 l10 4 l10 -4`} stroke="#9AA6B1" strokeWidth={1.5} fill="none" />}
          {i === 1 && wrap > 0.9 && [0, 1].map((k) => {
            const ph = (t * 0.6 + k / 2) % 1;
            return <Path key={k} d={`M${x - 6 + k * 12} ${52 - ph * 14} q-3 -4 0 -8`} stroke="#E8EEF2" strokeWidth={1.6} fill="none" opacity={1 - ph} />;
          })}
        </G>
      ))}
      <Lbl x={50} y={24} text="FOIL" color={STEEL} size={9} />
      <Lbl x={50} y={106} text="fastest, softer bark" size={7} />
      <Lbl x={150} y={24} text="BUTCHER PAPER" color="#D9B98E" size={8} />
      <Lbl x={150} y={106} text="breathes, firmer bark" size={7} />
      <Lbl x={100} y={136} text="done when a probe slides in like butter" color={colors.gold} size={7} />
    </G>
  );
}

/* ============================================================== KNOTS: kn-1, kn-2 */
/* Bowline limits: size the loop, long tail, not life-safety. */
function KnBowlineLimits({ t }: VP) {
  const T = t % 8;
  const i = phaseOf(T, [2.7, 5.4, 8]);
  return (
    <G>
      <Rope pts={[[40, 20], [40, 60]]} w={6} />
      <Ellipse cx={40} cy={88} rx={i === 0 ? 14 + eseg(T, 0.4, 1.8) * 10 : 24} ry={28} fill="none" stroke={OUT} strokeWidth={9} />
      <Ellipse cx={40} cy={88} rx={i === 0 ? 14 + eseg(T, 0.4, 1.8) * 10 : 24} ry={28} fill="none" stroke={ROPE} strokeWidth={5} />
      <Circle cx={40} cy={60} r={7} fill={ROPE} stroke={OUT} strokeWidth={2} />
      <Rope pts={[[46, 62], [60, 74]]} w={5} />
      {i === 1 && (
        <G>
          <Path d="M62 76 L74 88" stroke={colors.gold} strokeWidth={2} />
          <Lbl x={110} y={84} text="tail ≈ 12 rope widths" color={colors.gold} size={7.5} />
        </G>
      )}
      {i === 0 && <Lbl x={120} y={60} text="size the loop first" color={colors.green} size={8} />}
      {i === 2 && (
        <G>
          <Path d="M130 30 v70" stroke={colors.textMute} strokeWidth={2} />
          <Person x={130} y={126} c={colors.blue} />
          <Cross x={160} y={70} r={11} />
          <Lbl x={140} y={20} text="NOT FOR CLIMBING" color={colors.red} size={8} />
        </G>
      )}
      <Lbl x={100} y={144} text={i === 2 ? 'can shake loose unloaded: rated gear for people' : 'fixed loop, unties after a load'} size={7} />
    </G>
  );
}

/* Guy line tension: slack flaps, drum-tight rips stakes, rain stretches nylon. */
function KnGuyTension({ t }: VP) {
  const T = t % 9;
  const i = phaseOf(T, [3, 6, 9]);
  const sag = i === 0 ? 16 : i === 1 ? 0 : 6 + Math.sin(t * 3) * 2;
  const stakeLift = i === 1 ? eseg(T, 4, 5.4) * 10 : 0;
  return (
    <G>
      <Ground y={124} color="#3E5238" />
      <Path d="M30 124 L60 50 L90 124 Z" fill="#E2683C" {...ST} />
      <Path d={`M75 86 Q120 ${100 + sag} 164 ${118 - stakeLift}`} stroke={OUT} strokeWidth={4.5} fill="none" />
      <Path d={`M75 86 Q120 ${100 + sag} 164 ${118 - stakeLift}`} stroke={ROPE} strokeWidth={2.5} fill="none" />
      <G transform={`rotate(${-20 - stakeLift * 2} 166 ${126 - stakeLift})`}>
        <Rect x={163} y={110 - stakeLift} width={5} height={22} rx={1.5} fill={STEEL} stroke={OUT} strokeWidth={1.5} />
      </G>
      {i === 2 && Array.from({ length: 8 }, (_, k) => {
        const ph = (t * 1.5 + k * 0.13) % 1;
        return <Line key={k} x1={20 + k * 22} y1={ph * 120} x2={16 + k * 22} y2={ph * 120 + 8} stroke="#9FC8E6" strokeWidth={1.5} opacity={0.6} />;
      })}
      {i === 0 && <Cross x={120} y={40} r={9} />}
      {i === 1 && <Cross x={120} y={40} r={9} on={T > 4.4} />}
      {i === 2 && <Check x={120} y={40} r={9} on={T > 7.4} />}
      <Lbl x={100} y={14} text={i === 0 ? 'TOO SLACK: FLAPS, SAGS' : i === 1 ? 'DRUM-TIGHT: STAKE PULLS' : 'RAIN STRETCHES NYLON: RE-SLIDE'} color={i === 2 ? colors.gold : colors.red} size={7.5} />
      <Lbl x={100} y={142} text="snug and adjustable: slide the taut-line" size={7} />
    </G>
  );
}

/* ============================================================== KNOTS: kn-3 fire */
function KnFireSite({ t }: VP) {
  const T = t % 8;
  const clear = eseg(T, 1, 3);
  return (
    <G>
      <Ground y={110} color="#4E5F3E" />
      <Ellipse cx={100} cy={112} rx={34} ry={9} fill="#3A2E26" stroke={OUT} strokeWidth={2} />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
        const a = (i / 8) * Math.PI * 2;
        return <Ellipse key={i} cx={100 + Math.cos(a) * 34} cy={112 + Math.sin(a) * 9} rx={6} ry={4} fill="#7B7F82" stroke={OUT} strokeWidth={1.2} />;
      })}
      {/* debris swept out */}
      {[0, 1, 2, 3].map((i) => (
        <Path key={i} d={`M${lerp(90 + i * 6, 40 + i * 40 - (i > 1 ? -60 : 0), clear)} ${lerp(110, 128, clear)} l6 -2 l2 4 Z`} fill="#B58A3E" />
      ))}
      <Path d="M100 112 m-46 0 a46 14 0 1 0 92 0 a46 14 0 1 0 -92 0" fill="none" stroke={colors.green} strokeWidth={1.5} strokeDasharray="4 3" opacity={clear} />
      <G transform="translate(168 100)">
        <Path d="M-10 -14 L-8 12 L8 12 L10 -14 Z" fill="#5A88B0" stroke={OUT} strokeWidth={1.5} />
        <Ellipse cx={0} cy={-14} rx={10} ry={3} fill="#9FD0F5" stroke={OUT} strokeWidth={1.2} />
      </G>
      <Pine x={26} y={110} h={54} />
      <Lbl x={100} y={14} text="EXISTING RING · CLEARED · WATER READY" color={colors.gold} size={7} />
      <Lbl x={46} y={140} text="away from branches" size={7} />
      <Lbl x={168} y={140} text="bucket" size={7} />
    </G>
  );
}

function KnLightUpwind({ t }: VP) {
  const T = t % 8;
  const lit = T > 2.6;
  const blow = T > 4.6 && T < 6.6;
  const grow = eseg(T, 2.8, 7);
  return (
    <G>
      <Ground y={118} color="#4E5F3E" />
      {[0, 1, 2, 3].map((i) => {
        const k = (t * 0.9 + i / 4) % 1;
        return <Path key={i} d={`M${10 + k * 60} ${40 + i * 12} h18`} stroke="#E8EEF2" strokeWidth={2} opacity={(1 - k) * 0.7} strokeLinecap="round" />;
      })}
      <Lbl x={30} y={20} text="WIND →" color={colors.blue} size={8} />
      {/* teepee */}
      {[-14, -6, 6, 14].map((dx) => (
        <Path key={dx} d={`M${100 + dx} 116 L100 74`} stroke={WOOD} strokeWidth={3.5} strokeLinecap="round" />
      ))}
      <Ellipse cx={100} cy={112} rx={10} ry={5} fill="#E6C97A" stroke={OUT} strokeWidth={1.2} />
      {lit && <Flame x={92 + grow * 8} y={114} s={0.4 + grow * 0.6} t={t} />}
      {/* hand cupping on upwind side */}
      {T < 4.6 && (
        <G>
          <Path d="M70 112 q-4 -16 8 -22 q8 -2 8 6 l0 16 Z" fill="#F2D2B0" stroke={OUT} strokeWidth={1.8} />
          <Line x1={84} y1={108} x2={90} y2={112} stroke="#E8C14A" strokeWidth={2} />
        </G>
      )}
      {blow && [0, 1, 2].map((i) => {
        const k = (t * 2 + i / 3) % 1;
        return <Path key={i} d={`M${66 + k * 20} ${110 - i * 3} h6`} stroke="#E8EEF2" strokeWidth={1.8} opacity={1 - k} />;
      })}
      <Lbl x={120} y={40} text={T < 2.6 ? 'cup the match, upwind side' : blow ? 'blow gently at the base' : 'wind pushes flame into fuel'} size={7.5} color={colors.gold} />
    </G>
  );
}

/* ============================================================== KNOTS: kn-4 camp */
function KnSiteSelect({ t }: VP) {
  const T = t % 9;
  const i = phaseOf(T, [3, 6, 9]);
  return (
    <G>
      <Path d="M0 110 Q40 108 70 112 L100 126 Q120 130 140 118 L200 112 L200 150 L0 150 Z" fill="#4E6A44" stroke={OUT} strokeWidth={2} />
      <Rect x={150} y={118} width={50} height={32} fill="#3D7FB0" />
      <Rect x={96} y={122} width={30} height={8} rx={3} fill="#3D7FB0" opacity={0.6} />
      <Pine x={40} y={110} h={56} />
      <Path d="M44 62 L64 52" stroke="#7A5A3A" strokeWidth={3} />
      {i === 0 && (
        <G>
          <Path d="M12 110 L24 92 L36 110 Z" fill="#E2683C" {...ST} strokeWidth={1.8} />
          <Check x={24} y={80} r={8} />
          <Lbl x={60} y={20} text="FLAT, DURABLE, 60 m FROM WATER" color={colors.green} size={7} />
          <Path d="M36 98 H150" stroke={colors.gold} strokeWidth={1.2} strokeDasharray="3 3" />
          <Lbl x={100} y={92} text="200 ft / 60 m" color={colors.gold} size={7} />
        </G>
      )}
      {i === 1 && (
        <G>
          <Path d="M48 110 L60 92 L72 110 Z" fill="#E2683C" {...ST} strokeWidth={1.8} />
          <Cross x={66} y={42} r={8} />
          <Lbl x={120} y={40} text="DEAD LIMB OVERHEAD" color={colors.red} size={7.5} />
        </G>
      )}
      {i === 2 && (
        <G>
          <Path d="M98 124 L110 106 L122 124 Z" fill="#E2683C" {...ST} strokeWidth={1.8} />
          <Cross x={110} y={94} r={8} />
          <Lbl x={110} y={40} text="LOW HOLLOW: COLD AIR, WATER" color={colors.red} size={7.5} />
          <Arrow x1={60} y1={80} x2={96} y2={108} color={colors.blue} w={2} />
        </G>
      )}
    </G>
  );
}

function KnPitchTent({ t }: VP) {
  const T = t % 9;
  const step = phaseOf(T, [2, 4, 6, 9]);
  return (
    <G>
      <Ground y={118} color="#4E6A44" />
      <Rect x={50} y={114} width={100} height={6} rx={2} fill="#3C4A57" />
      {step >= 1 && <Path d="M58 116 Q100 50 142 116" stroke={OUT} strokeWidth={4} fill="none" />}
      {step >= 1 && <Path d="M58 116 Q100 50 142 116" stroke={STEEL} strokeWidth={2} fill="none" />}
      {step >= 2 && [54, 146].map((x, i) => (
        <G key={x}>
          <Path d={`M${x} 116 L${x + (i ? 10 : -10)} 128`} stroke={STEEL} strokeWidth={3} />
          <Lbl x={x + (i ? 18 : -18)} y={138} text="45° away" size={6.5} />
        </G>
      ))}
      {step >= 3 && <Path d="M44 118 Q100 40 156 118 Z" fill="#3FA56B" opacity={0.85} stroke={OUT} strokeWidth={2} />}
      {step >= 3 && <Path d="M100 62 L170 110" stroke={ROPE} strokeWidth={2} />}
      <Lbl x={100} y={14} text={['FOOTPRINT, TUCKED UNDER', 'POLES UP', 'STAKES ANGLED AWAY', 'FLY ON, GUYS TAUT'][step]} color={colors.gold} size={8} />
      {step === 0 && <Lbl x={100} y={104} text="smaller than the fly" size={7} />}
    </G>
  );
}

function KnLeaveNoTrace({ t }: VP) {
  const T = t % 9;
  const i = phaseOf(T, [3, 6, 9]);
  return (
    <G>
      <Ground y={112} color="#4E6A44" />
      {i === 0 && (
        <G>
          <Rect x={70} y={60} width={40} height={50} rx={8} fill="#E2683C" {...ST} />
          <Path d={`M90 ${lerp(30, 64, eseg(T, 0.4, 1.6))} l6 6 l-10 4 Z`} fill="#C9D1D8" stroke={OUT} strokeWidth={1.2} />
          <Lbl x={100} y={20} text="PACK IT IN, PACK IT OUT" color={colors.green} size={8} />
        </G>
      )}
      {i === 1 && (
        <G>
          <Rect x={92} y={40} width={1.5} height={60} fill="#7A5A3A" />
          <Path d="M60 40 H150" stroke={ROPE} strokeWidth={2} />
          <Rect x={136} y={42} width={16} height={22} rx={4} fill="#3A6EA5" {...ST} strokeWidth={1.5} />
          <Lbl x={100} y={20} text="FOOD HUNG OR IN A CANISTER" color={colors.gold} size={7.5} />
          <Lbl x={100} y={130} text="away from camp, out of reach" size={7} />
        </G>
      )}
      {i === 2 && (
        <G>
          <Path d="M80 112 L80 128 L120 128 L120 112" fill="#3A2E26" stroke={OUT} strokeWidth={1.5} />
          <Path d="M124 112 V128" stroke={colors.gold} strokeWidth={1.5} />
          <Lbl x={150} y={122} text="15-20 cm" color={colors.gold} size={7} />
          <Lbl x={100} y={20} text="CAT HOLE 6-8 in DEEP" color={colors.gold} size={8} />
          <Lbl x={100} y={36} text="60 m (200 ft) from water" size={7} />
        </G>
      )}
    </G>
  );
}

/* ============================================================== KNOTS: kn-5 water & weather */
function KnFlashBang({ t }: VP) {
  const T = t % 8;
  const flash = T < 0.25;
  const count = T < 0.3 ? 0 : Math.min(15, Math.floor((T - 0.3) * 4.5));
  const boom = T > 3.6 && T < 4.4;
  return (
    <G>
      {flash && <Rect x={0} y={0} width={200} height={150} fill="#EEF3FF" opacity={0.5} />}
      <Cloud x={34} y={24} s={0.9} />
      <Bolt x={30} y0={34} y1={112} on={T < 0.4} />
      <Ground y={112} color="#4E6A44" />
      <Person x={176} y={112} />
      {boom && <Path d="M150 70 q8 -6 0 -12 M140 76 q14 -12 0 -24" stroke="#FFFFFF" strokeWidth={2} fill="none" />}
      <Path d="M30 122 H176" stroke={colors.gold} strokeWidth={1.2} strokeDasharray="3 3" />
      <Lbl x={103} y={132} text={T > 4.4 ? '15 s ÷ 3 = 5 km (÷ 5 = 3 mi)' : 'sound: ~3 s per km'} color={colors.gold} size={7.5} />
      <Rect x={110} y={16} width={80} height={30} rx={8} fill="#0E1317" stroke={boom ? colors.red : '#2E3944'} strokeWidth={2} />
      <Txt x={150} y={36} text={boom ? 'BOOM 15 s' : `⚡ ${count} s`} size={11} color={boom ? colors.red : '#FFFFFF'} />
      <Lbl x={100} y={146} text="≤30 s: storm is close. Be somewhere safer" size={6.5} color={colors.red} />
    </G>
  );
}

function KnLightningTerrain({ t }: VP) {
  const T = t % 10;
  const i = phaseOf(T, [2, 4, 6, 8, 10]);
  const spots = [
    { x: 150, y: 44, ok: false, label: 'SUMMIT / RIDGE' },
    { x: 104, y: 84, ok: false, label: 'LONE TREE' },
    { x: 186, y: 124, ok: false, label: 'WATER' },
    { x: 40, y: 120, ok: true, label: 'LOW DENSE FOREST' },
    { x: 14, y: 128, ok: true, label: 'HARD-TOP CAR: BEST' },
  ];
  const s = spots[i];
  return (
    <G>
      <Path d="M0 130 L60 128 L110 96 L150 46 L176 70 L186 118 L200 120 L200 150 L0 150 Z" fill="#55704A" stroke={OUT} strokeWidth={2} />
      <Rect x={176} y={118} width={30} height={32} fill="#3D7FB0" />
      {[22, 32, 42, 52, 62].map((x) => (
        <Pine key={x} x={x} y={129} h={22} />
      ))}
      <Rect x={102} y={68} width={3} height={30} fill="#5A3A22" />
      <Circle cx={103} cy={66} r={10} fill="#3F7A4A" stroke={OUT} strokeWidth={1.5} />
      <Path d="M2 128 l0 -7 q0 -2 3 -2 l3 0 l3 -5 l8 0 l3 5 q3 0 3 3 l0 6 Z" fill="#C9463D" stroke={OUT} strokeWidth={1.2} />
      <Cloud x={120} y={14} s={0.8} />
      <Bolt x={s.ok ? 150 : s.x} y0={22} y1={s.ok ? 46 : s.y} on={(T % 2) < 0.3} />
      <Circle cx={s.x} cy={s.y} r={12} fill="none" stroke={s.ok ? colors.green : colors.red} strokeWidth={2.5} />
      {s.ok ? <Check x={s.x + 16} y={s.y - 16} r={7} /> : <Cross x={s.x + 16} y={s.y - 16} r={7} />}
      <Lbl x={70} y={14} text={s.label} color={s.ok ? colors.green : colors.red} size={8} />
      <Lbl x={70} y={30} text="tents & overhangs: no protection" size={6.5} />
    </G>
  );
}

function KnSpreadWait({ t }: VP) {
  const T = t % 10;
  const spread = eseg(T, 0.6, 2.4);
  const waiting = T > 4;
  const mins = Math.min(30, Math.floor(seg(T, 4.4, 9) * 30));
  return (
    <G>
      <Ground y={112} color="#4E6A44" />
      {[0, 1, 2].map((k) => (
        <G key={k}>
          <Person x={lerp(92 + k * 8, 40 + k * 60, spread)} y={112} c={['#F28B30', '#4FB3E8', '#9BD15A'][k]} crouch={k === 2 && T > 3} />
          {spread > 0.9 && k < 2 && (
            <G>
              <Path d={`M${46 + k * 60} 124 H${94 + k * 60}`} stroke={colors.gold} strokeWidth={1.2} />
              <Txt x={70 + k * 60} y={134} text="15 m / 50 ft" size={6.5} color={colors.gold} />
            </G>
          )}
        </G>
      ))}
      {T > 3 && <Lbl x={160} y={88} text="last resort: crouch on pad" size={6.5} />}
      {waiting && (
        <G>
          <Rect x={54} y={20} width={92} height={34} rx={8} fill="#0E1317" stroke={mins >= 30 ? colors.green : '#2E3944'} strokeWidth={2} />
          <Txt x={100} y={34} text="since last thunder" size={6.5} color={colors.textDim} />
          <Txt x={100} y={48} text={`${mins} / 30 min`} size={10} color={mins >= 30 ? colors.green : '#FFFFFF'} />
        </G>
      )}
      {!waiting && <Lbl x={100} y={30} text="SPREAD OUT" color={colors.gold} size={9} />}
    </G>
  );
}

function KnWaterTreat({ t }: VP) {
  const T = t % 10;
  const stage = T < 2 ? 0 : T < 3.5 ? 1 : T < 5 ? 2 : 3;
  const timer = T < 5 ? 0 : Math.min(3, seg(T, 5, 9) * 3);
  return (
    <G>
      <Stove x={70} y={110} lit t={t} />
      <Pot x={70} y={94} stage={stage} t={t} />
      <Lbl x={70} y={134} text={['STILL', 'TINY BUBBLES', 'SIMMER: NOT YET', 'ROLLING BOIL'][stage]} color={stage === 3 ? colors.green : stage === 2 ? colors.red : colors.textDim} size={7} />
      <Rect x={118} y={40} width={74} height={50} rx={8} fill="#0E1317" stroke={stage === 3 ? colors.gold : '#2E3944'} strokeWidth={2} />
      <Txt x={155} y={56} text="timer" size={7} color={colors.textDim} />
      <Txt x={155} y={76} text={`${timer.toFixed(1)} min`} size={11} color={timer >= 3 ? colors.green : '#FFFFFF'} />
      <Lbl x={155} y={104} text="1 min low" size={7} />
      <Lbl x={155} y={118} text="3 min above 2,000 m" color={colors.gold} size={7} />
      <Lbl x={155} y={132} text="(6,500 ft)" size={6.5} />
      <Lbl x={70} y={20} text="START AT A ROLLING BOIL" color={colors.gold} size={8} />
    </G>
  );
}

function KnFilterTabs({ t }: VP) {
  const T = t % 10;
  const i = phaseOf(T, [3, 6.5, 10]);
  const pump = (Math.sin(t * 5) + 1) / 2;
  return (
    <G>
      {/* cloudy -> cloth */}
      <Path d="M14 70 L18 120 L48 120 L52 70 Z" fill="#9A7A52" opacity={i === 0 ? 1 : 0.5} stroke={OUT} strokeWidth={1.8} />
      {i === 0 && <Path d={`M10 ${lerp(40, 66, eseg(T, 0.5, 1.5))} h46 l-6 8 h-34 Z`} fill="#C4473D" stroke={OUT} strokeWidth={1.5} />}
      {/* pump */}
      <Rect x={88} y={70} width={16} height={40} rx={5} fill="#E2683C" stroke={OUT} strokeWidth={1.8} />
      <Rect x={84} y={60 + (i === 1 ? pump * 10 : 0)} width={24} height={7} rx={3} fill={i === 1 ? colors.gold : STEEL} stroke={OUT} strokeWidth={1.5} />
      <Path d="M52 90 Q70 70 88 96 M104 96 Q124 70 142 84" stroke="#3C4A57" strokeWidth={2.5} fill="none" />
      {/* bottle */}
      <Rect x={140} y={72} width={26} height={48} rx={7} fill="rgba(200,230,250,0.25)" stroke="#CFE6F5" strokeWidth={2} />
      <Rect x={142} y={120 - (i >= 1 ? 44 : 0) * (i === 1 ? seg(T, 3, 6.5) : 1)} width={22} height={(i >= 1 ? 44 : 0) * (i === 1 ? seg(T, 3, 6.5) : 1)} rx={5} fill="#5AA8E0" opacity={0.8} />
      {i === 2 && <Rect x={146} y={lerp(40, 80, eseg(T, 6.7, 7.4))} width={14} height={8} rx={2} fill="#F2F5F7" stroke={OUT} strokeWidth={1.2} />}
      {i === 2 && <Lbl x={153} y={136} text={`${Math.min(30, Math.floor(seg(T, 7.4, 9.8) * 30))} / 30 min`} color={colors.gold} size={7} />}
      <Lbl x={100} y={16} text={['1 STRAIN CLOUDY WATER', '2 FILTER: BACTERIA, PROTOZOA', '3 TABLET: WAIT LABEL TIME'][i]} color={colors.gold} size={7.5} />
      {i === 1 && <Lbl x={100} y={136} text="many filters miss viruses" size={7} />}
    </G>
  );
}

function KnLayers({ t }: VP) {
  const T = t % 9;
  const n = phaseOf(T, [2, 4, 6, 9]);
  const torso = (w: number, c: string, hood = false) => (
    <G>
      <Path d={`M${100 - w} 58 Q${100 - w} 48 ${100 - 12} 46 L${100 + 12} 46 Q${100 + w} 48 ${100 + w} 58 L${100 + w - 2} 118 L${100 - w + 2} 118 Z`} fill={c} {...ST} strokeWidth={2} />
      {hood && <Path d={`M86 48 Q84 22 100 20 Q116 22 114 48`} fill="none" stroke={c} strokeWidth={5} />}
    </G>
  );
  return (
    <G>
      <Rect x={90} y={116} width={8} height={26} fill="#3B4654" />
      <Rect x={102} y={116} width={8} height={26} fill="#3B4654" />
      {torso(18, '#4FB3E8')}
      {n >= 1 && torso(23, '#E2683C')}
      {n >= 2 && torso(27, '#3FA56B', true)}
      <Circle cx={100} cy={34} r={11} fill="#F2D2B0" {...ST} strokeWidth={2} />
      <Lbl x={42} y={60} text="BASE: wicks" color="#4FB3E8" size={7.5} />
      {n >= 1 && <Lbl x={42} y={80} text="MID: fleece/down" color="#E2683C" size={7.5} />}
      {n >= 2 && <Lbl x={160} y={60} text="SHELL: wind, rain" color={colors.green} size={7.5} />}
      {n === 3 && (
        <G>
          <Rect x={140} y={86} width={44} height={30} rx={6} fill="#D8D2C4" stroke={OUT} strokeWidth={1.5} />
          <Txt x={162} y={104} text="COTTON" size={7} color={OUT} />
          <Cross x={182} y={86} r={8} />
        </G>
      )}
      <Lbl x={100} y={146} text="shed before you sweat, add before you shiver" size={6.5} />
    </G>
  );
}

function KnUmbles({ t }: VP) {
  const T = t % 10;
  const i = phaseOf(T, [4.5, 10]);
  const sh = i === 0 ? Math.sin(t * 40) * 1.5 : 0;
  return (
    <G>
      <Ground y={124} color="#3E5238" />
      {i === 1 && <Path d="M40 124 L100 40 L160 124 Z" fill="#3FA56B" opacity={0.4} stroke={OUT} strokeWidth={2} />}
      {i === 1 && <Rect x={70} y={116} width={60} height={9} rx={4} fill="#3A6EA5" stroke={OUT} strokeWidth={1.5} />}
      <G transform={`translate(${sh} 0)`}>
        <Path d="M84 118 Q82 82 100 80 Q118 82 116 118 Z" fill={i === 1 ? '#E2683C' : '#8A8F98'} {...ST} strokeWidth={2} />
        <Circle cx={100} cy={70} r={10} fill="#E8D2C4" {...ST} strokeWidth={2} />
      </G>
      {i === 0 && (
        <G>
          <Lbl x={160} y={52} text="mumbles" color={colors.gold} size={7} />
          <Lbl x={40} y={78} text="shivering" color={colors.gold} size={7} />
          <Lbl x={150} y={114} text="fumbles" color={colors.gold} size={7} />
          <Rect x={130} y={118} width={10} height={6} rx={2} fill="#3A3F46" transform="rotate(20 135 121)" />
          <Lbl x={40} y={104} text="stumbles" color={colors.gold} size={7} />
          <Lbl x={100} y={16} text="THE UMBLES = HYPOTHERMIA" color={colors.red} size={8} />
        </G>
      )}
      {i === 1 && (
        <G>
          <Rect x={116} y={92} width={10} height={13} rx={2} fill="#F2F5F7" stroke={OUT} strokeWidth={1.2} />
          <Lbl x={100} y={16} text="SHELTER · DRY · INSULATE · WARM DRINK" color={colors.green} size={7} />
          <G transform="translate(176 96)">
            <Rect x={-7} y={-10} width={14} height={20} rx={4} fill="#B8C2CC" stroke={OUT} strokeWidth={1.2} />
            <Path d="M-10 -12 L10 10 M10 -12 L-10 10" stroke={colors.red} strokeWidth={2.5} />
          </G>
          <Lbl x={176} y={124} text="no alcohol" size={6.5} />
        </G>
      )}
    </G>
  );
}

/** Extra lesson visuals. Key = the `visual` id used on a LessonSlide. */
export const outdoorExtraVisuals: Record<string, ComponentType<VP>> = {
  grChimney: GrChimney,
  grVents: GrVents,
  grWhereFood: GrWhereFood,
  grGasLight: GrGasLight,
  grDoneChart: GrDoneChart,
  grSearFinish: GrSearFinish,
  grGreaseFire: GrGreaseFire,
  grSafeTemps: GrSafeTemps,
  grGroundMeat: GrGroundMeat,
  grColdSpot: GrColdSpot,
  grBoneProbe: GrBoneProbe,
  grIceTest: GrIceTest,
  grWaterPan: GrWaterPan,
  grVentTrim: GrVentTrim,
  grSmokeColor: GrSmokeColor,
  grStall: GrStall,
  grWrap: GrWrap,
  knBowlineLimits: KnBowlineLimits,
  knGuyTension: KnGuyTension,
  knFireSite: KnFireSite,
  knLightUpwind: KnLightUpwind,
  knSiteSelect: KnSiteSelect,
  knPitchTent: KnPitchTent,
  knLeaveNoTrace: KnLeaveNoTrace,
  knFlashBang: KnFlashBang,
  knLightningTerrain: KnLightningTerrain,
  knSpreadWait: KnSpreadWait,
  knWaterTreat: KnWaterTreat,
  knFilterTabs: KnFilterTabs,
  knLayers: KnLayers,
  knUmbles: KnUmbles,
};
