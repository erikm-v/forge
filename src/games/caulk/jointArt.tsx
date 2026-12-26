import { G, Circle, Ellipse, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import {
  CURE_H,
  GUN_SLOT,
  JX0,
  JX1,
  JY,
  N,
  NZ,
  SEG,
  SKIN,
  SLOTS,
  TUBES,
  WATER,
  WIRE,
  coverage,
  nozzleD,
  xForIn,
  type JointSim,
  type ToolId,
} from './jointSim';

export const OUT = '#0C1014';
const ST = { stroke: OUT, strokeWidth: 2.5, strokeLinejoin: 'round' as const };

export function T({ x, y, text, size = 12, color = colors.text, anchor = 'middle' }: { x: number; y: number; text: string; size?: number; color?: string; anchor?: 'start' | 'middle' | 'end' }) {
  return (
    <SvgText x={x} y={y} fontSize={size} fontFamily={fonts.heavy} fontWeight="800" fill={color} textAnchor={anchor}>
      {text}
    </SvgText>
  );
}

/* ---------- tool icons (drawn with the working tip at 0,0) ---------- */

export function ToolIcon({ id, wet = false, flow = 0 }: { id: ToolId; wet?: boolean; flow?: number }) {
  switch (id) {
    case 'knife':
      return (
        <G>
          <Path d="M0 0 L16 -8 L22 -4 L6 4 Z" fill="#DDE3E8" {...ST} strokeWidth={2} />
          <Rect x={18} y={-10} width={34} height={14} rx={5} fill={colors.gold} {...ST} strokeWidth={2} transform="rotate(-26 18 -10)" />
        </G>
      );
    case 'scraper':
      return (
        <G>
          <Path d="M-14 0 L14 0 L10 -12 L-10 -12 Z" fill="#DDE3E8" {...ST} strokeWidth={2} />
          <Rect x={-6} y={-40} width={12} height={30} rx={4} fill={colors.red} {...ST} strokeWidth={2} />
        </G>
      );
    case 'cleaner':
      return (
        <G>
          <Rect x={-18} y={-10} width={36} height={18} rx={5} fill="#F2F2F2" {...ST} strokeWidth={2} />
          <Path d="M-14 -4 h28 M-14 2 h28" stroke="#C9D2DA" strokeWidth={2} />
          <Rect x={-7} y={-42} width={14} height={30} rx={4} fill="#7FD3C9" {...ST} strokeWidth={2} />
          <Rect x={-5} y={-50} width={10} height={9} rx={2} fill="#4A5560" {...ST} strokeWidth={1.5} />
        </G>
      );
    case 'tape':
      return (
        <G>
          <Circle cx={0} cy={-16} r={16} fill="#3A7BD5" {...ST} strokeWidth={2} />
          <Circle cx={0} cy={-16} r={7} fill="#1B2229" {...ST} strokeWidth={1.5} />
          <Rect x={-2} y={-2} width={14} height={4} fill="#3A7BD5" stroke={OUT} strokeWidth={1} />
        </G>
      );
    case 'gun':
      return (
        <G>
          <Path d="M0 0 L10 -10 L18 -10 L18 -16 L10 -16 Z" fill="#F4EFE6" {...ST} strokeWidth={1.8} />
          <Rect x={18} y={-22} width={52} height={18} rx={4} fill="#E8E2D6" {...ST} strokeWidth={2} />
          <Rect x={70} y={-20} width={16} height={14} fill="#8A99A8" {...ST} strokeWidth={2} />
          <Path d="M86 -14 h22" stroke="#8A99A8" strokeWidth={4} />
          <Path d="M74 -6 l10 26 l10 0 l-4 -26 Z" fill={colors.red} {...ST} strokeWidth={2} />
          <Path d={`M62 -4 l${8 - flow * 6} 22`} stroke={OUT} strokeWidth={4} strokeLinecap="round" />
        </G>
      );
    case 'cup':
      return (
        <G>
          <Path d="M-16 -26 L16 -26 L12 4 L-12 4 Z" fill="#D8E6F2" {...ST} strokeWidth={2} />
          <Ellipse cx={0} cy={-24} rx={14} ry={4} fill="#8FC8F0" />
          <Circle cx={-5} cy={-30} r={3} fill="#FFFFFF" opacity={0.8} />
          <Circle cx={4} cy={-33} r={2} fill="#FFFFFF" opacity={0.8} />
        </G>
      );
    case 'finger':
      return (
        <G>
          <Path d="M-7 0 Q-8 -4 -7 -30 L7 -30 Q8 -4 7 0 Q0 6 -7 0 Z" fill="#E8B894" {...ST} strokeWidth={2} />
          <Path d="M-4 -3 Q0 -6 4 -3" stroke="#C88E68" strokeWidth={1.5} fill="none" />
          {wet && <Path d="M-5 -10 q-2 4 0 7" stroke="#BFE6FF" strokeWidth={2.5} strokeLinecap="round" />}
          <Path d="M-14 -30 L14 -30 L16 -50 L-16 -50 Z" fill="#E8B894" {...ST} strokeWidth={2} />
        </G>
      );
    case 'clock':
      return (
        <G>
          <Circle cx={0} cy={-16} r={18} fill="#F2EEE8" {...ST} strokeWidth={2} />
          <Path d="M0 -16 V-28 M0 -16 L8 -12" stroke={OUT} strokeWidth={2.5} strokeLinecap="round" />
        </G>
      );
  }
}

const LABEL: Record<ToolId, string> = {
  knife: 'Knife',
  scraper: 'Scraper',
  cleaner: 'Cleaner',
  tape: 'Tape',
  gun: 'Caulk gun',
  cup: 'Soapy water',
  finger: 'Finger',
  clock: 'Wait',
};

function activeTool(s: JointSim): ToolId[] {
  switch (s.stage) {
    case 'cut':
      return ['knife'];
    case 'scrape':
      return ['scraper'];
    case 'clean':
      return ['cleaner'];
    case 'dry':
    case 'cure':
      return s.stage === 'cure' && s.cureH >= CURE_H ? [] : ['clock'];
    case 'tape':
      return ['tape'];
    case 'nozzle':
      return s.hole > 0 ? [] : ['knife'];
    case 'bead':
      return ['gun'];
    case 'tool':
      return s.fingerWet > 0 ? ['finger'] : ['cup', 'finger'];
    default:
      return [];
  }
}

/* ---------- backgrounds ---------- */

function Wall({ s }: { s: JointSim }) {
  if (s.spot === 'window') {
    return (
      <G>
        <Rect x={-400} y={-400} width={1200} height={1100} fill="#6F8FA6" />
        {Array.from({ length: 18 }, (_, i) => (
          <Line key={i} x1={-400} y1={330 + i * 22} x2={800} y2={330 + i * 22} stroke="#5B7A90" strokeWidth={3} />
        ))}
        {/* window frame + glass */}
        <Rect x={10} y={40} width={380} height={JY - 36} fill="#F4F4F0" {...ST} />
        <Rect x={34} y={62} width={332} height={JY - 92} fill="#9ED4F5" {...ST} />
        <Path d="M34 62 L120 62 L34 160 Z" fill="#FFFFFF" opacity={0.35} />
        <Line x1={200} y1={62} x2={200} y2={JY - 30} stroke="#F4F4F0" strokeWidth={8} />
        <Rect x={10} y={JY - 30} width={380} height={26} fill="#E9E9E2" {...ST} strokeWidth={2} />
        {/* sill trim */}
        <Rect x={0} y={JY + 4} width={400} height={30} fill="#D9D4C8" {...ST} strokeWidth={2} />
      </G>
    );
  }
  const kitchen = s.spot === 'kitchen';
  const tile = kitchen ? '#E7DCC8' : '#DCE7EE';
  const grout = kitchen ? '#BFB29A' : '#B5C4CE';
  return (
    <G>
      <Rect x={-400} y={-400} width={1200} height={400 + JY} fill={tile} />
      {Array.from({ length: 8 }, (_, i) => (
        <Line key={`h${i}`} x1={-400} y1={JY - i * (kitchen ? 40 : 80)} x2={800} y2={JY - i * (kitchen ? 40 : 80)} stroke={grout} strokeWidth={3} />
      ))}
      {Array.from({ length: 14 }, (_, i) => (
        <Line key={`v${i}`} x1={-60 + i * (kitchen ? 80 : 80)} y1={-400} x2={-60 + i * 80} y2={JY} stroke={grout} strokeWidth={3} />
      ))}
      {kitchen ? (
        <G>
          <Rect x={-400} y={JY} width={1200} height={60} fill="#5C6670" />
          {Array.from({ length: 20 }, (_, i) => (
            <Circle key={i} cx={(i * 47) % 420} cy={JY + 12 + ((i * 17) % 40)} r={2} fill="#8A96A1" />
          ))}
          <Rect x={-400} y={JY + 60} width={1200} height={14} fill="#3B444D" />
          <Rect x={-400} y={JY + 74} width={1200} height={400} fill="#7A5A3A" />
          <Rect x={30} y={JY + 90} width={160} height={90} rx={6} fill="#8A6844" {...ST} strokeWidth={2} />
          <Rect x={210} y={JY + 90} width={160} height={90} rx={6} fill="#8A6844" {...ST} strokeWidth={2} />
        </G>
      ) : (
        <G>
          <Rect x={-400} y={JY} width={1200} height={44} fill="#F7F5F0" />
          <Path d={`M-400 ${JY + 44} H800 V${JY + 150} H-400 Z`} fill="#ECE8E0" />
          <Path d={`M-400 ${JY + 44} H800`} stroke="#CFC8BB" strokeWidth={3} />
          <Rect x={-400} y={JY + 150} width={1200} height={400} fill="#4A5966" />
        </G>
      )}
    </G>
  );
}

function WaterControl({ s, pulse }: { s: JointSim; pulse: number }) {
  const on = s.waterOn > 0;
  const ready = s.stage === 'cure' && s.cureH >= CURE_H;
  const ring = ready ? <Circle cx={WATER.x} cy={WATER.y} r={32 + pulse * 3} fill="none" stroke={colors.green} strokeWidth={3} /> : null;
  if (s.spot === 'window') {
    // rain cloud test
    return (
      <G>
        {ring}
        <Path d={`M${WATER.x - 22} ${WATER.y + 8} q-6 -18 12 -18 q6 -14 22 -4 q16 0 12 22 Z`} fill="#E8EEF2" {...ST} strokeWidth={2} />
        <T x={WATER.x} y={WATER.y + 30} text="Rain test" size={12} color={OUT} />
        {on && [0, 1, 2, 3, 4].map((k) => <Line key={k} x1={WATER.x - 18 + k * 9} y1={WATER.y + 12 + ((s.t * 200 + k * 20) % 120)} x2={WATER.x - 22 + k * 9} y2={WATER.y + 24 + ((s.t * 200 + k * 20) % 120)} stroke="#3A9EE8" strokeWidth={3} />)}
      </G>
    );
  }
  return (
    <G>
      {ring}
      <Circle cx={WATER.x} cy={WATER.y} r={24} fill="#C9D2DA" {...ST} />
      <Rect x={WATER.x - 5} y={WATER.y - 26} width={10} height={28} rx={5} fill="#8A99A8" {...ST} strokeWidth={2} transform={`rotate(${on ? 90 : 0} ${WATER.x} ${WATER.y})`} />
      <Circle cx={WATER.x} cy={WATER.y} r={6} fill="#5D6B78" />
      <T x={WATER.x} y={WATER.y + 40} text={s.spot === 'kitchen' ? 'Tap' : 'Shower'} size={12} color={OUT} />
      {on && [0, 1, 2, 3, 4, 5].map((k) => <Line key={k} x1={60 + k * 50} y1={(s.t * 400 + k * 37) % 280} x2={58 + k * 50} y2={((s.t * 400 + k * 37) % 280) + 18} stroke="#3A9EE8" strokeWidth={3} opacity={0.7} />)}
    </G>
  );
}

/* ---------- the joint ---------- */

function Joint({ s }: { s: JointSim }) {
  const g = s.gapPx;
  const els = [];
  // the gap itself
  els.push(<Rect key="gap" x={JX0 - 20} y={JY - g / 2} width={JX1 - JX0 + 40} height={g} fill="#3A3F45" />);
  for (let i = 0; i < N; i++) {
    const x = JX0 + i * SEG;
    if (s.old[i] > 0.02) {
      els.push(<Rect key={`o${i}`} x={x} y={JY - g / 2 - 5} width={SEG + 0.5} height={g + 10} fill="#E9E1C4" opacity={Math.min(1, s.old[i] * 1.2)} />);
      if (i % 3 === 1) els.push(<Path key={`c${i}`} d={`M${x + 2} ${JY - 3} l4 5 l3 -4`} stroke="#9C9070" strokeWidth={1.5} fill="none" opacity={s.old[i]} />);
      if (s.scored[i]) {
        els.push(<Line key={`s${i}`} x1={x} y1={JY - g / 2 - 5} x2={x + SEG} y2={JY - g / 2 - 5} stroke={OUT} strokeWidth={1.6} />);
        els.push(<Line key={`t${i}`} x1={x} y1={JY + g / 2 + 5} x2={x + SEG} y2={JY + g / 2 + 5} stroke={OUT} strokeWidth={1.6} />);
      }
    }
    if (s.residue[i] > 0.03) els.push(<Rect key={`r${i}`} x={x} y={JY - g / 2 - 6} width={SEG + 0.5} height={g + 12} fill="#D8D2BC" opacity={s.residue[i] * 0.7} />);
  }
  for (const [k, m] of s.mildew.entries()) {
    if (m.k <= 0.02) continue;
    els.push(
      <G key={`m${k}`} opacity={Math.min(1, m.k * 1.3)}>
        <Circle cx={m.x} cy={m.y} r={5} fill="#2A2E26" />
        <Circle cx={m.x + 6} cy={m.y + 3} r={3.5} fill="#2A2E26" />
        <Circle cx={m.x - 6} cy={m.y + 4} r={3} fill="#3A4032" />
        <Circle cx={m.x + 2} cy={m.y + 7} r={2.5} fill="#2A2E26" />
      </G>,
    );
  }
  for (const w of s.weeps) {
    const x = JX0 + w * SEG + SEG / 2;
    els.push(<Rect key={`w${w}`} x={x - 9} y={JY - 7} width={18} height={6} rx={3} fill="#1B2229" stroke={OUT} strokeWidth={1.5} />);
  }
  if (s.wet > 0.02) {
    for (let i = 0; i < 14; i++) els.push(<Ellipse key={`d${i}`} cx={JX0 + 12 + i * 24} cy={JY + ((i % 3) - 1) * 7} rx={4} ry={3} fill="#9FD8FF" opacity={s.wet * 0.9} stroke="#5FA8DA" strokeWidth={1} />);
  }
  // fresh bead
  for (let i = 0; i < N; i++) {
    const b = s.bead[i];
    if (b <= 0.05) continue;
    const x = JX0 + i * SEG;
    const h = Math.min(2.6, b) * (g + 8) * 0.55 + 2;
    if (s.tooled[i] === 1) {
      const hh = Math.min(h, g + 12);
      els.push(<Rect key={`b${i}`} x={x - 0.3} y={JY - hh / 2} width={SEG + 0.8} height={hh} fill="#FFFFFF" />);
      els.push(<Line key={`bl${i}`} x1={x} y1={JY - hh / 2 + 1.5} x2={x + SEG} y2={JY - hh / 2 + 1.5} stroke="#DDE6EE" strokeWidth={1.5} />);
    } else if (s.tooled[i] === 2) {
      els.push(<Path key={`b${i}`} d={`M${x} ${JY - h / 2} l3 -2 l4 3 l3 -2 V${JY + h / 2} l-3 2 l-4 -2 l-3 2 Z`} fill="#EDEDED" stroke="#B8C2CC" strokeWidth={1} />);
    } else {
      els.push(<Rect key={`b${i}`} x={x - 0.3} y={JY - h / 2} width={SEG + 0.8} height={h} rx={Math.min(5, h / 2)} fill={b > 2.2 ? '#F4F4F4' : '#FAFAFA'} stroke="#C9D2DA" strokeWidth={0.8} />);
    }
  }
  // tape
  for (const [k, st] of s.strips.entries()) {
    if (st.peel >= 1) continue;
    const x0 = st.x0 + (st.x1 - st.x0) * st.peel;
    els.push(<Rect key={`tp${k}`} x={x0} y={st.y - 7} width={st.x1 - x0} height={14} fill="#3A7BD5" opacity={0.92} stroke="#1F4F95" strokeWidth={1} />);
    if (s.stage === 'untape') {
      const ty = st.side === 'top' ? st.y - 22 : st.y + 22;
      els.push(<Path key={`tt${k}`} d={`M${x0} ${st.y - 7} L${x0 - 10} ${ty - 6} L${x0 + 6} ${ty} L${x0 + 2} ${st.y + 7} Z`} fill="#5C97E8" stroke="#1F4F95" strokeWidth={1.5} />);
    }
    if (st.torn) els.push(<Path key={`tr${k}`} d={`M${x0} ${JY} l8 -3 l8 4 l8 -3`} stroke="#FFFFFF" strokeWidth={2} fill="none" />);
  }
  if (s.lay && s.lay.n > 0) {
    const y = s.lay.sumY / s.lay.n;
    els.push(<Rect key="lay" x={s.lay.x0} y={y - 7} width={Math.max(0, s.lay.x1 - s.lay.x0)} height={14} fill="#3A7BD5" opacity={0.75} />);
  }
  return <G>{els}</G>;
}

function BeadMeter({ s }: { s: JointSim }) {
  if (s.stage !== 'bead' && s.stage !== 'tool') return null;
  const y = 448;
  const v = s.speed;
  const spd = Math.min(1, v / 160);
  const cov = Math.round(coverage(s) * 100);
  return (
    <G>
      <Rect x={JX0 - 8} y={y - 26} width={JX1 - JX0 + 16} height={44} rx={10} fill="rgba(12,16,20,0.85)" />
      {Array.from({ length: N }, (_, i) => {
        const b = s.bead[i];
        const c = s.weeps.includes(i) ? (b > 0.3 ? colors.red : '#55616C') : b < 0.45 ? colors.red : b > 2.2 ? colors.orange : b < 0.6 ? colors.gold : colors.green;
        return <Rect key={i} x={JX0 + i * SEG + 1} y={y - 20} width={SEG - 2} height={10} rx={2} fill={c} />;
      })}
      <T x={JX0} y={y + 10} text={`Bead ${cov}%`} anchor="start" size={12} />
      {s.stage === 'bead' && (
        <G>
          <Rect x={190} y={y} width={176} height={10} rx={5} fill="#2A333C" />
          <Rect x={190 + 176 * (27 / 160)} y={y} width={176 * ((100 - 27) / 160)} height={10} fill={colors.green} opacity={0.55} />
          <Path d={`M${190 + 176 * spd} ${y - 3} v16`} stroke="#FFFFFF" strokeWidth={3} />
          <T x={186} y={y + 10} text="slow" anchor="end" size={11} color={colors.textDim} />
          <T x={366} y={y - 4} text="fast" anchor="end" size={11} color={colors.textDim} />
        </G>
      )}
    </G>
  );
}

function Tray({ s, pulse }: { s: JointSim; pulse: number }) {
  const act = activeTool(s);
  return (
    <G>
      <Rect x={-400} y={482} width={1200} height={400} fill="#1E252C" />
      <Line x1={-400} y1={482} x2={800} y2={482} stroke="#0C1014" strokeWidth={4} />
      {(Object.keys(SLOTS) as ToolId[]).map((id) => {
        const p = SLOTS[id];
        const on = act.includes(id);
        const held = s.held === id;
        return (
          <G key={id}>
            <Rect x={p.x - 40} y={p.y - 30} width={80} height={62} rx={12} fill={on ? '#2D3A2A' : '#252E37'} stroke={on ? colors.green : '#36424E'} strokeWidth={on ? 2 + pulse * 2 : 2} />
            {!held && (
              <G transform={`translate(${p.x + (id === 'gun' ? -30 : id === 'knife' ? -18 : 0)} ${p.y + (id === 'gun' ? 8 : 12)}) scale(${id === 'gun' ? 0.62 : 0.8})`}>
                <ToolIcon id={id} wet={id === 'finger' && s.fingerWet > 0} />
              </G>
            )}
            <T x={p.x} y={p.y + 28} text={id === 'clock' && (s.stage === 'cure' || s.stage === 'dry') ? (s.stage === 'cure' ? `${Math.floor(s.cureH)} h` : `${Math.floor(s.hours)} h`) : LABEL[id]} size={11} color={on ? colors.text : colors.textDim} />
          </G>
        );
      })}
    </G>
  );
}

/* ---------- overlay panels ---------- */

function Tube({ x, y, label, sub, color }: { x: number; y: number; label: string; sub: string; color: string }) {
  return (
    <G>
      <Rect x={x - 70} y={y - 16} width={120} height={32} rx={6} fill="#F4F1EA" {...ST} strokeWidth={2} />
      <Rect x={x - 70} y={y - 16} width={20} height={32} rx={4} fill={color} {...ST} strokeWidth={2} />
      <Path d={`M${x + 50} ${y - 7} L${x + 80} ${y - 2} L${x + 80} ${y + 2} L${x + 50} ${y + 7} Z`} fill="#F4F1EA" {...ST} strokeWidth={2} />
      <T x={x - 44} y={y - 2} text={label} size={12} color={OUT} anchor="start" />
      <T x={x - 44} y={y + 12} text={sub} size={11} color="#4A5560" anchor="start" />
    </G>
  );
}

function LoadPanel({ s }: { s: JointSim }) {
  const names =
    s.spot === 'window'
      ? [
          ['Painter\u2019s caulk', 'acrylic, interior'],
          ['Exterior sealant', 'window & siding'],
        ]
      : [
          ['Kitchen & bath', '100% silicone'],
          ['Painter\u2019s caulk', 'acrylic, dry trim'],
        ];
  const colorsT = s.spot === 'window' ? ['#E9E1C4', '#6E8BFF'] : ['#7FD3C9', '#E9E1C4'];
  return (
    <G>
      <Rect x={14} y={84} width={372} height={196} rx={16} fill="rgba(12,16,20,0.92)" stroke="#3C4A57" strokeWidth={2} />
      <G transform={`translate(${GUN_SLOT.x - 70} ${GUN_SLOT.y + 30})`}>
        <ToolIcon id="gun" />
      </G>
      <Rect x={GUN_SLOT.x - 52} y={GUN_SLOT.y + 6} width={54} height={20} rx={4} fill="none" stroke={colors.gold} strokeDasharray="5 4" strokeWidth={2} />
      <T x={GUN_SLOT.x - 24} y={GUN_SLOT.y + 66} text="Empty gun" size={12} color={colors.textDim} />
      {TUBES.map((p, i) =>
        s.tube && s.tube.i === i ? null : <Tube key={i} x={p.x} y={p.y} label={names[i][0]} sub={names[i][1]} color={colorsT[i]} />,
      )}
      {s.tube && <Tube x={s.tube.x} y={s.tube.y} label={names[s.tube.i][0]} sub={names[s.tube.i][1]} color={colorsT[s.tube.i]} />}
    </G>
  );
}

function NozzlePanel({ s }: { s: JointSim; pulse: number }) {
  const y = NZ.y;
  const xs = s.nozzleX;
  const d0 = NZ.d0 / 2;
  const dt = nozzleD(xs) / 2;
  const marks: [number, string][] = [
    [1 / 8, '1/8'],
    [1 / 4, '1/4'],
    [3 / 8, '3/8'],
    [1 / 2, '1/2'],
  ];
  return (
    <G>
      <Rect x={14} y={84} width={372} height={196} rx={16} fill="rgba(12,16,20,0.92)" stroke="#3C4A57" strokeWidth={2} />
      <T x={28} y={108} text={`Gap: ${s.gapIn === 0.25 ? '1/4' : '1/8'} in`} size={13} color={colors.gold} anchor="start" />
      {/* tube end + nozzle cone */}
      <Rect x={30} y={y - 26} width={60} height={52} rx={6} fill="#F4F1EA" {...ST} />
      <Path d={`M${NZ.base} ${y - d0} L${xs} ${y - dt} L${xs} ${y + dt} L${NZ.base} ${y + d0} Z`} fill="#F7F3E8" {...ST} />
      {s.nozzleX >= NZ.tip - 0.5 && <Circle cx={NZ.tip} cy={y} r={2.5} fill="#F7F3E8" {...ST} strokeWidth={1.5} />}
      {marks.map(([inch, l]) => {
        const x = xForIn(inch);
        if (x > xs) return null;
        const r = nozzleD(x) / 2;
        return (
          <G key={l}>
            <Line x1={x} y1={y - r} x2={x} y2={y + r} stroke="#8A99A8" strokeWidth={1.5} />
            <T x={x} y={y - r - 6} text={l} size={11} color={colors.textDim} />
          </G>
        );
      })}
      {s.hole > 0 && (
        <G>
          <Ellipse cx={xs} cy={y} rx={3} ry={dt} fill="#1B2229" />
          <T x={xs + 6} y={y + dt + 18} text={`hole ${s.hole >= 0.06 ? Math.round(s.hole * 16) + '/16' : '<1/16'} in`} size={12} color={colors.green} />
        </G>
      )}
      {s.hole === 0 && (
        <G opacity={0.5}>
          <Line x1={xForIn(s.gapIn) - 22} y1={y + 32} x2={xForIn(s.gapIn) + 22} y2={y - 32} stroke="#FFFFFF" strokeWidth={2} strokeDasharray="5 5" />
          <T x={200} y={268} text="45\u00b0 swipe across the tip" size={12} color={colors.textDim} />
        </G>
      )}
      {s.cutPath.length > 1 && <Path d={s.cutPath.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join(' ')} stroke={colors.gold} strokeWidth={2} fill="none" />}
      {s.hole > 0 && !s.pierced && (
        <G>
          {(() => {
            const w = s.wire ?? WIRE;
            return (
              <G>
                <Path d={`M${w.x} ${w.y} l40 22`} stroke="#B8C2CC" strokeWidth={4} strokeLinecap="round" />
                <Circle cx={w.x + 42} cy={w.y + 23} r={6} fill="none" stroke="#B8C2CC" strokeWidth={3} />
              </G>
            );
          })()}
          <T x={300} y={268} text="seal wire" size={11} color={colors.textDim} />
        </G>
      )}
    </G>
  );
}

/* ---------- held tool ---------- */

function Held({ s }: { s: JointSim }) {
  if (!s.held) return null;
  const tp = s.tip;
  const id = s.held;
  return (
    <G>
      <Circle cx={s.hp.x} cy={s.hp.y} r={10} fill="rgba(255,255,255,0.15)" stroke="rgba(255,255,255,0.4)" strokeWidth={1.5} />
      <G transform={`translate(${tp.x} ${tp.y})`}>
        <ToolIcon id={id} wet={id === 'finger' && s.fingerWet > 0} flow={s.flow} />
      </G>
      {id === 'gun' && s.flow > 0.3 && <Circle cx={tp.x} cy={tp.y} r={3} fill="#FFFFFF" stroke="#C9D2DA" strokeWidth={1} />}
    </G>
  );
}

export function JointArt({ s, pulse }: { s: JointSim; pulse: number }) {
  const skin = s.stage === 'tool' || s.stage === 'untape';
  return (
    <G>
      <Wall s={s} />
      <WaterControl s={s} pulse={pulse} />
      <Joint s={s} />
      <T x={JX0} y={JY + 66} text={s.spot === 'window' ? 'frame / sill joint' : s.spot === 'kitchen' ? 'counter / backsplash' : 'tub / tile joint'} size={12} color={s.spot === 'kitchen' ? '#E8E2D6' : '#5D6B78'} anchor="start" />
      {skin && (
        <G>
          <Rect x={JX0} y={392} width={200} height={10} rx={5} fill="#2A333C" />
          <Rect x={JX0} y={392} width={200 * Math.max(0, 1 - s.skinT / SKIN)} height={10} rx={5} fill={s.skinT > SKIN * 0.7 ? colors.red : colors.green} />
          <T x={JX0 + 206} y={402} text="working time" size={11} color={colors.text} anchor="start" />
        </G>
      )}
      <BeadMeter s={s} />
      <Tray s={s} pulse={pulse} />
      {s.stage === 'load' && <LoadPanel s={s} />}
      {s.stage === 'nozzle' && <NozzlePanel s={s} pulse={pulse} />}
      <Held s={s} />
    </G>
  );
}
