import type { ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, Line, Path, Polygon, Rect, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import { crustColor, mix, OUT, ramp, SteakArt, type Stop } from './art';
import type { Food, Item } from './foods';
import type { GrillVariant } from './variants';

const BURNT_TAIL: Stop[] = [
  [1.05, '#3A2216'],
  [1.3, '#161211'],
];
const SKIN: Stop[] = [[0, '#EED2BC'], [0.3, '#ECC990'], [0.6, '#D99A3E'], [0.85, '#A0601E'], ...BURNT_TAIL];
const MEAT: Stop[] = [[0, '#E4A09A'], [0.3, '#E6C3A0'], [0.6, '#C88A48'], [0.85, '#8E5424'], ...BURNT_TAIL];
const FISH_SKIN: Stop[] = [
  [0, '#8E9BA6'],
  [0.3, '#B3A48C'],
  [0.6, '#C68D3E'],
  [0.95, '#6E4220'],
  [1.2, '#1A1210'],
];
const FISH_FLESH: Stop[] = [
  [0, '#F0855E'],
  [0.25, '#F2AE86'],
  [0.55, '#D8945A'],
  [0.9, '#7A4A28'],
  [1.2, '#1A1210'],
];
const SAUSAGE: Stop[] = [
  [0, '#E8A49C'],
  [0.3, '#D9935E'],
  [0.6, '#A8602C'],
  [0.9, '#6A3A1C'],
  [1.1, '#2A1A12'],
  [1.3, '#120E0C'],
];
const CORN: Stop[] = [
  [0, '#F4D35E'],
  [0.3, '#E8B94A'],
  [0.6, '#B9822E'],
  [0.9, '#6E4A1E'],
  [1.1, '#2A1C10'],
  [1.3, '#100C08'],
];

/** Colour of one face at crust value v. */
export function paintFor(kind: Food['kind']) {
  switch (kind) {
    case 'thigh':
      return (face: number, v: number) => ramp(face === 0 ? SKIN : MEAT, v);
    case 'fish':
      return (face: number, v: number) => ramp(face === 0 ? FISH_SKIN : FISH_FLESH, v);
    case 'sausage':
      return (_f: number, v: number) => ramp(SAUSAGE, v);
    case 'corn':
      return (_f: number, v: number) => ramp(CORN, v);
    default:
      return (_f: number, v: number) => crustColor(v);
  }
}

function sideFor(kind: Food['kind']) {
  if (kind === 'thigh') return (c: number) => mix('#E79A9A', '#F1E4D6', (c - 30) / 45);
  if (kind === 'fish') return (c: number) => mix('#F07A5A', '#F6C9B2', (c - 30) / 28);
  if (kind === 'patty') return (c: number) => mix('#C25A64', '#7E665C', (c - 30) / 42);
  return undefined;
}

const ellipse = (r: number, ry: number) => `M ${-r} 0 A ${r} ${ry} 0 1 0 ${r} 0 A ${r} ${ry} 0 1 0 ${-r} 0 Z`;
const lacy = (() => {
  const pts = Array.from({ length: 28 }, (_, i) => {
    const a = (i / 28) * Math.PI * 2;
    const k = 1 + 0.07 * Math.sin(a * 7) + 0.05 * Math.sin(a * 11 + 1);
    return `${(Math.cos(a) * 34 * k).toFixed(1)} ${(Math.sin(a) * 20 * k).toFixed(1)}`;
  });
  return `M ${pts.join(' L ')} Z`;
})();
const BALL = ellipse(21, 14);
const THIGH = 'M -46 -4 C -48 -22 -18 -30 4 -26 C 26 -30 48 -18 46 2 C 44 18 22 28 -2 26 C -24 30 -44 16 -46 -4 Z';
const FISH = 'M -60 -2 C -58 -18 -20 -24 20 -22 C 44 -21 60 -12 62 0 C 60 14 42 22 18 22 C -20 24 -56 16 -60 -2 Z';

type ItemArtProps = {
  it: Item;
  f: Food;
  x: number;
  y: number;
  /** flip/roll progress, <0 = resting */
  flip: number;
  glow: number;
  t: number;
  id: string;
  scale?: number;
  label?: string;
};

/** Draws any food item in its current state (the base steak is plain SteakArt). */
export function ItemArt({ it, f, x, y, flip, glow, t, id, scale = 1, label }: ItemArtProps) {
  let body: ReactNode;
  if (f.faces === 4) {
    body = (
      <RollArt
        x={x}
        y={y}
        kind={f.kind === 'corn' ? 'corn' : 'sausage'}
        down={it.down}
        crust={it.crust}
        flip={flip}
        glow={glow}
        t={t}
        split={it.split}
        swell={f.kind === 'sausage' ? Math.max(0, (it.pEma - 0.62) / 0.3) : 0}
        id={id}
      />
    );
  } else {
    const up = (it.down === 0 ? 1 : 0) as 0 | 1;
    const smashed = it.presses > 0;
    const path = f.kind === 'patty' ? (smashed ? lacy : BALL) : f.kind === 'thigh' ? THIGH : f.kind === 'fish' ? FISH : undefined;
    const thick = f.kind === 'thick' ? 30 : f.kind === 'patty' ? (smashed ? 6 : 9) : f.kind === 'fish' ? 13 : f.kind === 'thigh' ? 14 : undefined;
    const rx = f.kind === 'patty' ? (smashed ? 38 : 26) : f.kind === 'thigh' ? 52 : f.kind === 'fish' ? 64 : undefined;
    body = (
      <G>
        <SteakArt
          x={x}
          y={y}
          up={up}
          crust={[it.crust[0], it.crust[1]]}
          soot={[it.soot[0], it.soot[1]]}
          core={it.core}
          flip={flip}
          heatGlow={glow}
          t={t}
          clipId={id}
          path={path}
          thick={thick}
          rx={rx}
          paint={f.kind === 'steak' || f.kind === 'thick' ? undefined : paintFor(f.kind)}
          side={sideFor(f.kind)}
          marks={f.kind !== 'patty' && !(f.kind === 'fish' && up === 0)}
          badge={!!label || f.kind === 'steak' || f.kind === 'thick'}
          label={label}
          wet={f.kind === 'thick' ? 1 - it.dry : undefined}
        />
        {it.torn > 0 && flip < 0 && <Path d={`M${x - 30},${y + 4} l8,-6 l7,7 l8,-7 l8,7 l8,-6 l7,6`} stroke="#F6D2C0" strokeWidth={3} fill="none" strokeLinejoin="round" />}
      </G>
    );
  }
  if (scale === 1) return body;
  return <G transform={`translate(${x} ${y}) scale(${scale}) translate(${-x} ${-y})`}>{body}</G>;
}

/** Sausage / corn cob seen from 3/4: back, top and front bands show three of its four faces. */
export function RollArt({
  x,
  y,
  kind,
  down,
  crust,
  flip,
  glow,
  t,
  split,
  swell,
  id,
}: {
  x: number;
  y: number;
  kind: 'sausage' | 'corn';
  down: number;
  crust: number[];
  flip: number;
  glow: number;
  t: number;
  split: boolean;
  swell: number;
  id: string;
}) {
  const corn = kind === 'corn';
  const len = corn ? 34 : 32;
  const r = (corn ? 13 : 10) * (1 + 0.1 * Math.min(1, swell) * (0.6 + 0.4 * Math.sin(t * 18)));
  const lift = flip >= 0 ? Math.sin(flip * Math.PI) * 12 : 0;
  const d = flip >= 0.5 ? down + 1 : down;
  const paint = paintFor(kind);
  const col = (k: number) => paint(0, crust[(d + k) % 4]);
  const mark = (k: number) => Math.max(0, Math.min(0.8, (crust[(d + k) % 4] - 0.3) * 1.8));
  return (
    <G>
      <Ellipse cx={x} cy={y + r + 5} rx={len + r} ry={6} fill={OUT} opacity={0.35} />
      {glow > 0.05 && <Ellipse cx={x} cy={y + r + 5} rx={len + r + 6} ry={9} fill="#FF7A1A" opacity={0.12 + 0.4 * glow} />}
      <G transform={`translate(${x} ${y - lift})`}>
        <Defs>
          <ClipPath id={id}>
            <Rect x={-len - r} y={-r} width={(len + r) * 2} height={r * 2} rx={r} />
          </ClipPath>
        </Defs>
        {swell > 0.2 && <Rect x={-len - r - 3} y={-r - 3} width={(len + r) * 2 + 6} height={r * 2 + 6} rx={r + 3} fill={colors.red} opacity={0.25 + 0.25 * Math.sin(t * 14)} />}
        <G clipPath={`url(#${id})`}>
          <Rect x={-len - r} y={-r} width={(len + r) * 2} height={r * 0.6} fill={col(3)} />
          <Rect x={-len - r} y={-r * 0.45} width={(len + r) * 2} height={r * 0.95} fill={col(2)} />
          <Rect x={-len - r} y={r * 0.5} width={(len + r) * 2} height={r * 0.5} fill={col(1)} />
          {corn &&
            Array.from({ length: 30 }, (_, i) => (
              <Circle key={i} cx={-len - 4 + (i % 10) * 8 + (Math.floor(i / 10) % 2) * 4} cy={-r * 0.62 + Math.floor(i / 10) * r * 0.62} r={2.3} fill="#000" opacity={0.13} />
            ))}
          {[-24, -8, 8, 24].map((m) => (
            <Line key={m} x1={m - 5} y1={-r * 0.4} x2={m + 5} y2={r * 0.45} stroke="#1E1009" strokeWidth={3.5} opacity={mark(2)} />
          ))}
          <Rect x={-len} y={-r * 0.7} width={len * 2} height={2.5} rx={1} fill="#FFFFFF" opacity={0.25} />
        </G>
        <Rect x={-len - r} y={-r} width={(len + r) * 2} height={r * 2} rx={r} fill="none" stroke={OUT} strokeWidth={2.5} />
        {corn ? (
          <Rect x={len + r - 4} y={-r * 0.45} width={14} height={r * 0.9} rx={3} fill="#C9B27A" stroke={OUT} strokeWidth={2} />
        ) : (
          <G>
            <Circle cx={-len - r - 2} cy={0} r={3} fill={col(2)} stroke={OUT} strokeWidth={2} />
            <Circle cx={len + r + 2} cy={0} r={3} fill={col(2)} stroke={OUT} strokeWidth={2} />
          </G>
        )}
        {split && <Path d={`M${-18},${-2} l6,-5 l6,6 l6,-6 l6,6 l6,-5 l6,5`} stroke="#F6D2C0" strokeWidth={3} fill="none" strokeLinejoin="round" />}
        {glow > 0.2 &&
          [-24, -8, 8, 24].map((bx, i) => {
            const ph = (t * 3 + i * 0.37) % 1;
            return <Circle key={bx} cx={bx + Math.sin(t * 9 + i) * 3} cy={r + 6 - ph * 8} r={1.4 + glow} fill="#FFF3D6" opacity={(1 - ph) * glow} />;
          })}
      </G>
    </G>
  );
}

export type ToolId = 'press' | 'rag' | 'lid' | 'water';

/** Hand tools resting on the top strip (and while dragged). */
export function ToolArt({ id, x, y, active }: { id: ToolId; x: number; y: number; active: boolean }) {
  const ring = active ? null : <Circle cx={x} cy={y} r={30} fill="#FFFFFF" opacity={0.06} stroke="#FFFFFF" strokeOpacity={0.25} strokeWidth={2} strokeDasharray="5 5" />;
  if (id === 'press')
    return (
      <G>
        {ring}
        <Rect x={x - 28} y={y + 6} width={56} height={12} rx={3} fill="#9AA6B2" stroke={OUT} strokeWidth={2.5} />
        <Rect x={x - 4} y={y - 14} width={8} height={22} fill="#5D6B78" stroke={OUT} strokeWidth={2} />
        <Rect x={x - 18} y={y - 24} width={36} height={12} rx={6} fill="#2A2F37" stroke={OUT} strokeWidth={2.5} />
        <SvgText x={x} y={y + 16} fontSize={8} fontFamily={fonts.heavy} fill={OUT} textAnchor="middle">
          PRESS
        </SvgText>
      </G>
    );
  if (id === 'rag')
    return (
      <G>
        {ring}
        <Path
          d={`M${x - 22},${y + 6} C${x - 26},${y - 16} ${x - 4},${y - 22} ${x + 8},${y - 16} C${x + 26},${y - 14} ${x + 26},${y + 10} ${x + 10},${y + 16} C${x - 4},${y + 22} ${x - 20},${y + 18} ${x - 22},${y + 6} Z`}
          fill="#EBDDB8"
          stroke={OUT}
          strokeWidth={2.5}
        />
        <Ellipse cx={x + 2} cy={y - 2} rx={12} ry={7} fill="#E3B23C" opacity={0.75} />
        <Ellipse cx={x - 2} cy={y - 5} rx={4} ry={2} fill="#FFFFFF" opacity={0.7} />
        <SvgText x={x} y={y + 30} fontSize={9} fontFamily={fonts.heavy} fill="#E3B23C" textAnchor="middle">
          OIL RAG
        </SvgText>
      </G>
    );
  if (id === 'water')
    return (
      <G>
        {ring}
        <Polygon points={`${x - 20},${y - 14} ${x + 20},${y - 14} ${x + 15},${y + 18} ${x - 15},${y + 18}`} fill="#3A9EE8" stroke={OUT} strokeWidth={2.5} />
        <Ellipse cx={x} cy={y - 14} rx={20} ry={5} fill="#8FD0FF" stroke={OUT} strokeWidth={2} />
        <Path d={`M${x - 20},${y - 14} Q${x},${y - 38} ${x + 20},${y - 14}`} stroke={OUT} strokeWidth={2.5} fill="none" />
        <SvgText x={x} y={y + 8} fontSize={8} fontFamily={fonts.heavy} fill="#FFFFFF" textAnchor="middle">
          WATER
        </SvgText>
      </G>
    );
  return (
    <G>
      {ring}
      <LidDome x={x} y={y + 14} w={28} h={24} />
    </G>
  );
}

export function LidDome({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  return (
    <G>
      <Path d={`M${x - w},${y} C${x - w},${y - h * 1.33} ${x + w},${y - h * 1.33} ${x + w},${y} Z`} fill="#2A2F37" stroke={OUT} strokeWidth={3} />
      <Path
        d={`M${x - w * 0.7},${y - h * 0.55} Q${x - w * 0.3},${y - h * 0.92} ${x + w * 0.1},${y - h * 0.95}`}
        stroke="#5D6B78"
        strokeWidth={3}
        fill="none"
        strokeLinecap="round"
      />
      <Rect x={x - w - 3} y={y - 4} width={w * 2 + 6} height={8} rx={3} fill="#3A424C" stroke={OUT} strokeWidth={2.5} />
      <Rect
        x={x - Math.max(8, w * 0.12)}
        y={y - h - Math.max(6, h * 0.08)}
        width={Math.max(16, w * 0.24)}
        height={Math.max(8, h * 0.1)}
        rx={4}
        fill="#B0302E"
        stroke={OUT}
        strokeWidth={2.5}
      />
    </G>
  );
}

/** Brief art: the food on a hot grill + the target chip. */
export function VariantBrief({ v, f }: { v: GrillVariant; f: Food }) {
  const n = Math.min(v.count ?? 1, 3);
  const sc = f.faces === 4 ? 1 : n > 1 ? 0.6 : 0.8;
  const card = v.card ?? ['PULL AT', `${f.goal.pull[0]}–${f.goal.pull[1]}°`, ''];
  return (
    <View style={{ width: '100%', height: 140 }}>
      <Svg width="100%" height="100%" viewBox="0 0 330 140">
        <Rect x={0} y={0} width={330} height={140} fill="#141920" />
        <Polygon points="16,40 200,40 214,124 4,124" fill="#191D22" stroke={OUT} strokeWidth={3} />
        <Polygon points="16,40 96,40 100,124 4,124" fill="#FF7A1A" opacity={0.3} />
        {Array.from({ length: 10 }, (_, i) => (
          <Line key={i} x1={22 + i * 19} y1={40} x2={10 + i * 21} y2={124} stroke="#5D6B78" strokeWidth={2.5} />
        ))}
        {Array.from({ length: n }, (_, i) => {
          const it: Item = {
            where: 'grate',
            grilled: true,
            sx: 0,
            sy: 0,
            down: 0,
            crust: Array.from({ length: f.faces }, () => 0.7),
            soot: [0, 0, 0, 0],
            core: 50,
            heatEma: 0,
            directTime: 0,
            flip: -1,
            flips: 0,
            grateT: 0,
            dry: 1,
            presses: 1,
            pressLate: false,
            torn: 0,
            freed: 0,
            pEma: 0,
            split: false,
            read: null,
            platedAt: 0,
            goal: f.goal,
          };
          const x = n === 1 ? 108 : f.faces === 4 ? 108 : 56 + i * (n === 2 ? 104 : 52);
          const y = f.faces === 4 ? 62 + i * 26 : 76;
          return (
            <G key={i} transform={`translate(${x} ${y}) scale(${sc}) translate(${-x} ${-y})`}>
              <ItemArt it={it} f={f} x={x} y={y} flip={-1} glow={0.5} t={0} id={`brief${i}`} label={v.goals?.[i]?.label} />
            </G>
          );
        })}
        <G transform="rotate(-3 272 76)">
          <Rect x={224} y={26} width={96} height={86} rx={8} fill="#F2E6C8" stroke={OUT} strokeWidth={3} />
          <SvgText x={272} y={48} fontSize={10.5} fontFamily={fonts.heavy} fill="#6B5A3A" textAnchor="middle">
            {card[0]}
          </SvgText>
          <SvgText x={272} y={78} fontSize={card[1].length > 7 ? 15 : 22} fontFamily={fonts.brand} fill={colors.redShadow} textAnchor="middle">
            {card[1]}
          </SvgText>
          <SvgText x={272} y={98} fontSize={9.5} fontFamily={fonts.bold} fill="#6B5A3A" textAnchor="middle">
            {card[2]}
          </SvgText>
        </G>
      </Svg>
    </View>
  );
}
