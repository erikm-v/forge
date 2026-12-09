import Svg, { Circle, Defs, Ellipse, G, Line, LinearGradient, Path, Polygon, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import type { Pt } from '../shared/scene';
import { C, RING, THICK, type Cell, type Piece } from './fireSim';

export const OUT = '#0C1014';
const deg = (a: number) => (a * 180) / Math.PI;
const mix = (a: string, b: string, u: number) => {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (sh: number) => Math.round(((pa >> sh) & 255) * (1 - u) + ((pb >> sh) & 255) * u);
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
};

// ---------------------------------------------------------------- scene backdrop
/** tree line runs well past the viewBox so wide screens never show a gap */
const TREES = [-596, -548, -500, -452, -404, -356, -308, -260, -212, -164, -116, -68, -20, 30, 78, 128, 250, 298, 346, 392, 440, 488, 536, 584, 632, 680, 728, 776, 824, 872, 920, 968];
export function Backdrop({ w, h }: { w: number; h: number }) {
  return (
    <G>
      <Defs>
        <LinearGradient id="fsky" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#141B2E" />
          <Stop offset="1" stopColor="#2B2A3A" />
        </LinearGradient>
      </Defs>
      <Rect x={-600} y={-600} width={w + 1200} height={790} fill="url(#fsky)" />
      <Rect x={-600} y={180} width={w + 1200} height={h + 600} fill="#2C3A22" />
      {/* tree line */}
      {TREES.map((x, i) => (
        <Polygon key={x} points={`${x - 30},${192} ${x},${100 + (i % 3) * 18} ${x + 30},${192}`} fill={i % 2 ? '#16221A' : '#1B2A1F'} stroke={OUT} strokeWidth={2} />
      ))}
      <Circle cx={228} cy={42} r={11} fill="#E9E4C8" opacity={0.85} />
      {/* dirt clearing */}
      <Ellipse cx={C.x} cy={C.y + 6} rx={RING.rx + 70} ry={RING.ry + 34} fill="#4A3B2A" stroke={OUT} strokeWidth={3} />
      <Ellipse cx={C.x} cy={C.y + 2} rx={RING.rx - 6} ry={RING.ry - 6} fill="#3A2E22" />
      {/* grass tufts */}
      {[
        [28, 230],
        [330, 250],
        [40, 380],
        [318, 392],
        [120, 412],
        [250, 418],
      ].map(([x, y]) => (
        <Path key={`${x}`} d={`M${x - 6},${y} l3,-10 l3,10 l3,-12 l3,12`} stroke="#4E6B32" strokeWidth={2.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </G>
  );
}

const STONES = Array.from({ length: 16 }, (_, i) => {
  const a = (i / 16) * Math.PI * 2 + 0.1;
  return { a, x: C.x + Math.cos(a) * RING.rx, y: C.y + Math.sin(a) * RING.ry, r: 13 + ((i * 7) % 4) };
});

/** ring stones, back half or front half */
export function Stones({ front }: { front: boolean }) {
  return (
    <G>
      {STONES.filter((s) => (Math.sin(s.a) > 0) === front).map((s) => (
        <G key={s.a}>
          <Ellipse cx={s.x} cy={s.y} rx={s.r + 2} ry={s.r * 0.72} fill="#6E767E" stroke={OUT} strokeWidth={3} />
          <Ellipse cx={s.x - 3} cy={s.y - 3} rx={s.r * 0.55} ry={s.r * 0.3} fill="#9AA3AB" />
        </G>
      ))}
    </G>
  );
}

// ---------------------------------------------------------------- wood
const BARK: Record<Piece['kind'], string> = { kindling: '#C9965C', stick: '#8E5D34', log: '#6E4526' };
export function Wood({ pc, t, glowOn }: { pc: Piece; t: number; glowOn: boolean }) {
  const th = THICK[pc.kind];
  const burnt = pc.lit ? 1 - pc.mass : 0;
  const base = pc.wet ? '#4D5960' : BARK[pc.kind];
  const col = mix(base.startsWith('#') ? base : '#6E4526', '#2A1C14', Math.min(0.85, burnt * 1.1));
  const { a, b } = pc.pose;
  const glow = glowOn && pc.lit && pc.mass > 0 ? 0.45 + 0.35 * Math.sin(t * 7 + pc.id * 1.7) : 0;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const l = Math.hypot(dx, dy) || 1;
  const nx = (-dy / l) * th * 0.22;
  const ny = (dx / l) * th * 0.22;
  return (
    <G>
      <Line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={OUT} strokeWidth={th + 5} strokeLinecap="round" />
      <Line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={col} strokeWidth={th} strokeLinecap="round" />
      {th > 6 && <Line x1={a.x + nx} y1={a.y + ny} x2={b.x + nx} y2={b.y + ny} stroke="rgba(255,255,255,0.18)" strokeWidth={Math.max(1.5, th * 0.22)} strokeLinecap="round" />}
      {glow > 0 && <Line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#FF8A2A" strokeWidth={th * 0.5} strokeLinecap="round" opacity={glow * Math.min(1, burnt * 3 + 0.3)} />}
      {pc.wet && (
        <G>
          <Circle cx={(a.x + b.x) / 2} cy={(a.y + b.y) / 2 + th / 2 + 4} r={2.4} fill="#7EC8F0" stroke={OUT} strokeWidth={1} />
          <Circle cx={a.x + dx * 0.25} cy={a.y + dy * 0.25 + th / 2 + 3} r={1.8} fill="#7EC8F0" />
        </G>
      )}
    </G>
  );
}

export function Tinder({ p, ember, t }: { p: Pt; ember: number; t: number }) {
  const g = ember > 0 ? 0.6 + 0.4 * Math.sin(t * 6) : 0;
  return (
    <G transform={`translate(${p.x},${p.y})`}>
      <Ellipse cx={0} cy={0} rx={19} ry={11} fill="#D8B56A" stroke={OUT} strokeWidth={3} />
      <Path d="M-14,-2 Q-4,-10 8,-4 M-10,4 Q2,-4 14,2 M-12,0 Q0,6 12,-2" stroke="#9E7B3C" strokeWidth={1.8} fill="none" strokeLinecap="round" />
      {ember > 0 && (
        <G>
          <Ellipse cx={0} cy={-1} rx={6 + ember * 12} ry={3 + ember * 7} fill="#FF6A1A" opacity={0.35 + 0.4 * ember * g} />
          <Ellipse cx={0} cy={-1} rx={3 + ember * 6} ry={2 + ember * 3} fill="#FFD24A" opacity={0.5 + 0.4 * g} />
        </G>
      )}
    </G>
  );
}

/** flicker is time-driven on purpose: fire should move */
export function Flames({ x, y, size, lean, t }: { x: number; y: number; size: number; lean: number; t: number }) {
  if (size <= 0.02) return null;
  const tongues = [
    { dx: -16, s: 0.7, ph: 0 },
    { dx: 14, s: 0.75, ph: 2.1 },
    { dx: 0, s: 1, ph: 1.1 },
  ];
  const H = 26 + size * 44;
  const W = 10 + size * 9;
  const one = (dx: number, sc: number, ph: number, col: string, k: number) => {
    const fl = 1 + 0.12 * Math.sin(t * 9 + ph) + 0.07 * Math.sin(t * 13.7 + ph * 2);
    const h = H * sc * k * fl;
    const w = W * sc * k;
    const lx = lean * h * 0.35 + 3 * Math.sin(t * 5 + ph);
    const bx = x + dx * Math.min(1, size);
    return <Path key={`${dx}${col}`} d={`M${bx - w},${y} Q${bx - w},${y - h * 0.55} ${bx + lx},${y - h} Q${bx + w},${y - h * 0.55} ${bx + w},${y} Q${bx},${y + w * 0.35} ${bx - w},${y} Z`} fill={col} />;
  };
  return (
    <G>
      <Ellipse cx={x} cy={y - 4} rx={W * 2.6} ry={W * 1.2} fill="#FF7A1A" opacity={0.18} />
      {tongues.map((tg) => one(tg.dx, tg.s, tg.ph, '#E8401C', 1))}
      {tongues.map((tg) => one(tg.dx, tg.s, tg.ph + 0.5, '#FF9A1F', 0.72))}
      {tongues.map((tg) => one(tg.dx, tg.s, tg.ph + 1, '#FFE066', 0.42))}
    </G>
  );
}

export function Smoke({ x, y, amt, t, lean }: { x: number; y: number; amt: number; t: number; lean: number }) {
  if (amt <= 0.02) return null;
  return (
    <G opacity={amt * 0.8}>
      {[0, 1, 2].map((i) => {
        const u = (t * 0.6 + i / 3) % 1;
        return <Circle key={i} cx={x + lean * u * 50 + Math.sin(t * 2 + i) * 6} cy={y - 20 - u * 90} r={10 + u * 16} fill="#8F969C" opacity={1 - u} />;
      })}
    </G>
  );
}

// ---------------------------------------------------------------- debris
export function DebrisArt({ kind, p, rot }: { kind: 'leaf' | 'cone' | 'twig'; p: Pt; rot: number }) {
  return (
    <G transform={`translate(${p.x},${p.y}) rotate(${rot})`}>
      {kind === 'leaf' && (
        <G>
          <Path d="M-15,0 Q0,-11 15,0 Q0,11 -15,0 Z" fill="#B8742E" stroke={OUT} strokeWidth={2.5} />
          <Line x1={-13} y1={0} x2={13} y2={0} stroke="#7A4A1A" strokeWidth={1.5} />
        </G>
      )}
      {kind === 'cone' && (
        <G>
          <Ellipse cx={0} cy={0} rx={11} ry={8} fill="#7A5232" stroke={OUT} strokeWidth={2.5} />
          <Path d="M-6,-4 l4,4 l4,-4 l4,4 M-8,2 l4,4 l4,-4 l4,4" stroke="#4E321C" strokeWidth={1.5} fill="none" />
        </G>
      )}
      {kind === 'twig' && (
        <G>
          <Path d="M-16,3 L14,-3 M2,0 L10,-9 M-6,1 L-10,-7" stroke={OUT} strokeWidth={5.5} strokeLinecap="round" />
          <Path d="M-16,3 L14,-3 M2,0 L10,-9 M-6,1 L-10,-7" stroke="#9A6A3A" strokeWidth={2.8} strokeLinecap="round" />
        </G>
      )}
    </G>
  );
}

// ---------------------------------------------------------------- light stage props
/** cupped hand held up as a wind shield; thumb curls toward the fire (downwind) */
export function ShieldHand({ p, dir }: { p: Pt; dir: number }) {
  const fingers = [
    { x: -15, h: 22 },
    { x: -7.5, h: 27 },
    { x: 0, h: 26 },
    { x: 7.5, h: 21 },
  ];
  return (
    <G transform={`translate(${p.x},${p.y}) scale(${dir},1) rotate(8)`}>
      <Ellipse cx={2} cy={8} rx={20} ry={5} fill="rgba(0,0,0,0.3)" />
      <Rect x={-14} y={-6} width={28} height={14} rx={4} fill="#3A6EA5" stroke={OUT} strokeWidth={3} />
      {fingers.map((f) => (
        <Rect key={f.x} x={f.x} y={-30 - f.h} width={8} height={f.h + 8} rx={4} fill="#E0A77E" stroke={OUT} strokeWidth={2.5} />
      ))}
      <Path d="M10,-20 Q22,-26 26,-38 Q30,-42 32,-36 Q30,-22 16,-8 Z" fill="#E0A77E" stroke={OUT} strokeWidth={2.5} strokeLinejoin="round" />
      <Rect x={-16} y={-34} width={30} height={30} rx={8} fill="#E0A77E" stroke={OUT} strokeWidth={3} />
      <Path d="M-11,-30 L-11,-24 M-3.5,-31 L-3.5,-25 M4,-30 L4,-24" stroke="#B87F58" strokeWidth={1.6} strokeLinecap="round" />
    </G>
  );
}

export function Matchbox({ p, count }: { p: Pt; count: number }) {
  return (
    <G transform={`translate(${p.x},${p.y})`}>
      <Rect x={-48} y={-22} width={96} height={46} rx={5} fill="#C93A2E" stroke={OUT} strokeWidth={3} />
      <Rect x={-40} y={-16} width={80} height={22} rx={3} fill="#F2E1B8" stroke={OUT} strokeWidth={2} />
      {Array.from({ length: Math.min(count, 8) }, (_, i) => (
        <G key={i}>
          <Line x1={-30 + i * 9} y1={-4} x2={-30 + i * 9} y2={4} stroke="#E8C27A" strokeWidth={3} />
          <Circle cx={-30 + i * 9} cy={-6} r={3.4} fill="#B3261E" stroke={OUT} strokeWidth={1.2} />
        </G>
      ))}
      <SvgText x={0} y={18} fontSize={9} fontFamily={fonts.heavy} fill="#F2E1B8" textAnchor="middle">
        {`× ${count}`}
      </SvgText>
      {/* striker strip */}
      <Rect x={-46} y={24} width={92} height={12} rx={3} fill="#5A3A2A" stroke={OUT} strokeWidth={2.5} />
      {Array.from({ length: 11 }, (_, i) => (
        <Circle key={i} cx={-40 + i * 8} cy={30} r={1.4} fill="#2A1A12" />
      ))}
    </G>
  );
}

export function MatchArt({ head, lit, h, lean, t }: { head: Pt; lit: boolean; h: number; lean: number; t: number }) {
  const fl = 1 + 0.15 * Math.sin(t * 14);
  const fh = (10 + 10 * h) * fl;
  return (
    <G>
      <Line x1={head.x} y1={head.y} x2={head.x + 12} y2={head.y + 40} stroke={OUT} strokeWidth={6} strokeLinecap="round" />
      <Line x1={head.x} y1={head.y} x2={head.x + 12} y2={head.y + 40} stroke="#E8C27A" strokeWidth={3} strokeLinecap="round" />
      <Circle cx={head.x} cy={head.y} r={4.5} fill={lit ? '#2A1A12' : '#B3261E'} stroke={OUT} strokeWidth={1.5} />
      {lit && h > 0 && (
        <G>
          <Path
            d={`M${head.x - 5},${head.y} Q${head.x - 6},${head.y - fh * 0.5} ${head.x + lean * fh * 0.8},${head.y - fh} Q${head.x + 6},${head.y - fh * 0.5} ${head.x + 5},${head.y} Z`}
            fill="#FF9A1F"
            opacity={0.5 + 0.5 * h}
          />
          <Path
            d={`M${head.x - 2.5},${head.y} Q${head.x - 3},${head.y - fh * 0.3} ${head.x + lean * fh * 0.5},${head.y - fh * 0.6} Q${head.x + 3},${head.y - fh * 0.3} ${head.x + 2.5},${head.y} Z`}
            fill="#FFE066"
          />
        </G>
      )}
    </G>
  );
}

// ---------------------------------------------------------------- put-out props
export function Coals({ cells, t, showDeep }: { cells: Cell[]; t: number; showDeep: boolean }) {
  return (
    <G>
      <Ellipse cx={C.x} cy={C.y + 2} rx={RING.rx - 16} ry={RING.ry - 12} fill="#2A2624" />
      {cells.map((c, i) => {
        const g = 0.75 + 0.25 * Math.sin(t * 3 + i * 1.3);
        const ash = mix('#5E5A56', '#2E3438', c.wet);
        return (
          <G key={i}>
            <Ellipse cx={c.x} cy={c.y} rx={30} ry={12} fill={ash} stroke={OUT} strokeWidth={2} />
            {[-14, 0, 13].map((dx, k) => (
              <Ellipse key={k} cx={c.x + dx} cy={c.y + (k === 1 ? -3 : 2)} rx={7} ry={4} fill="#1E1A18" />
            ))}
            {c.s > 0.02 && (
              <G opacity={Math.min(1, c.s * 1.2) * g}>
                {[-14, 0, 13].map((dx, k) => (
                  <Ellipse key={k} cx={c.x + dx} cy={c.y + (k === 1 ? -3 : 2)} rx={6} ry={3.4} fill={k === 1 ? '#FFB13A' : '#FF5A1F'} />
                ))}
              </G>
            )}
            {showDeep && c.d > 0.08 && c.s < 0.2 && (
              <Path d={`M${c.x - 4},${c.y - 6} q-5,-${8 + 3 * Math.sin(t * 2 + i)} 2,-16 q6,-8 0,-18`} stroke="#B9BEC2" strokeWidth={2.5} fill="none" strokeLinecap="round" opacity={0.25 + 0.35 * Math.min(1, c.d)} />
            )}
            {c.checked && (
              <G>
                <Circle cx={c.x + 22} cy={c.y - 10} r={7} fill={colors.green} stroke={OUT} strokeWidth={2} />
                <Path d={`M${c.x + 18.5},${c.y - 10} l2.4,2.6 l4.5,-5`} stroke={OUT} strokeWidth={2} fill="none" strokeLinecap="round" />
              </G>
            )}
          </G>
        );
      })}
    </G>
  );
}

export function Bucket({ p, water, cap, tilt }: { p: Pt; water: number; cap: number; tilt: number }) {
  const lvl = cap > 0 ? Math.max(0, Math.min(1, water / cap)) : 0;
  return (
    <G transform={`translate(${p.x},${p.y}) rotate(${tilt})`}>
      <Path d="M-18,-22 Q0,-44 18,-22" stroke={OUT} strokeWidth={3} fill="none" />
      <Path d="M-22,-20 L22,-20 L17,22 L-17,22 Z" fill="#8A99A8" stroke={OUT} strokeWidth={3} strokeLinejoin="round" />
      {lvl > 0 && <Rect x={-19} y={-18} width={38} height={6} rx={2} fill="#3A9EE8" opacity={0.35 + 0.65 * lvl} />}
      <Rect x={-26} y={-26} width={8} height={36} rx={3} fill="#3A444E" stroke={OUT} strokeWidth={2} />
      <Rect x={-24.5} y={-24.5 + 33 * (1 - lvl)} width={5} height={33 * lvl} rx={2} fill="#5BC0F8" />
      <Line x1={-12} y1={-6} x2={12} y2={-6} stroke="#6B7885" strokeWidth={2} />
      <Line x1={-11} y1={8} x2={11} y2={8} stroke="#6B7885" strokeWidth={2} />
    </G>
  );
}

export function Jug({ p, active }: { p: Pt; active: boolean }) {
  return (
    <G transform={`translate(${p.x},${p.y})`}>
      <Rect x={-20} y={-26} width={40} height={50} rx={7} fill="#2F7FBF" stroke={active ? '#FFFFFF' : OUT} strokeWidth={3} />
      <Rect x={-8} y={-34} width={12} height={10} rx={2} fill="#1E5A88" stroke={OUT} strokeWidth={2} />
      <Path d="M-12,-8 Q0,-18 12,-8 L12,12 Q0,4 -12,12 Z" fill="#4BA8E6" opacity={0.5} />
      <SvgText x={0} y={8} fontSize={8} fontFamily={fonts.heavy} fill="#FFFFFF" textAnchor="middle">
        WATER
      </SvgText>
    </G>
  );
}

export function StirStick({ p }: { p: Pt }) {
  return (
    <G>
      <Line x1={p.x} y1={p.y} x2={p.x + 44} y2={p.y - 62} stroke={OUT} strokeWidth={9} strokeLinecap="round" />
      <Line x1={p.x} y1={p.y} x2={p.x + 44} y2={p.y - 62} stroke="#8E5D34" strokeWidth={5} strokeLinecap="round" />
      <Circle cx={p.x} cy={p.y} r={3} fill="#2A1C14" />
    </G>
  );
}

/** back of the hand, knuckles down, used to feel for heat */
export function FeelHand({ p, heat }: { p: Pt; heat: number }) {
  const glow = Math.min(1, heat * 1.4);
  return (
    <G transform={`translate(${p.x},${p.y})`}>
      {glow > 0.02 && <Circle cx={0} cy={-4} r={26} fill="#FF5A1F" opacity={0.25 * glow} />}
      <Path d="M-20,-4 Q-20,-20 -4,-22 L14,-22 Q22,-20 22,-10 L22,0 Q20,8 8,8 L-12,8 Q-20,6 -20,-4 Z" fill={mix('#E0A77E', '#F05A3A', glow)} stroke={OUT} strokeWidth={3} strokeLinejoin="round" />
      <Path d="M-6,-14 L16,-14 M-6,-6 L16,-6 M-6,2 L14,2" stroke="#B87F58" strokeWidth={1.6} strokeLinecap="round" />
      <Path d="M22,-12 L40,-18 L42,-6 L22,-2" fill="#3A6EA5" stroke={OUT} strokeWidth={2.5} strokeLinejoin="round" />
    </G>
  );
}

export function Shovel({ p }: { p: Pt }) {
  return (
    <G>
      <Line x1={p.x + 4} y1={p.y - 10} x2={p.x + 34} y2={p.y - 66} stroke={OUT} strokeWidth={8} strokeLinecap="round" />
      <Line x1={p.x + 4} y1={p.y - 10} x2={p.x + 34} y2={p.y - 66} stroke="#A0703C" strokeWidth={4} strokeLinecap="round" />
      <Path d={`M${p.x - 14},${p.y - 12} L${p.x + 16},${p.y - 4} L${p.x + 8},${p.y + 14} Q${p.x - 8},${p.y + 16} ${p.x - 16},${p.y + 4} Z`} fill="#8A99A8" stroke={OUT} strokeWidth={3} strokeLinejoin="round" />
      <Ellipse cx={p.x - 2} cy={p.y + 2} rx={9} ry={5} fill="#5A4430" />
    </G>
  );
}

// ---------------------------------------------------------------- HUD
/** the fire triangle: each side lights up with its value */
export function TriangleHud({ heat, fuel, air, x, y }: { heat: number; fuel: number; air: number; x: number; y: number }) {
  const P = { top: { x: 38, y: 6 }, l: { x: 6, y: 60 }, r: { x: 70, y: 60 } };
  const side = (a: Pt, b: Pt, v: number, col: string) => (
    <G>
      <Line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={OUT} strokeWidth={9} strokeLinecap="round" />
      <Line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#323C46" strokeWidth={5} strokeLinecap="round" />
      <Line x1={a.x} y1={a.y} x2={a.x + (b.x - a.x) * Math.max(0, Math.min(1, v))} y2={a.y + (b.y - a.y) * Math.max(0, Math.min(1, v))} stroke={col} strokeWidth={5} strokeLinecap="round" />
    </G>
  );
  return (
    <G transform={`translate(${x},${y})`}>
      <Rect x={-6} y={-4} width={88} height={84} rx={12} fill="rgba(12,16,20,0.72)" stroke={OUT} strokeWidth={2} />
      {side(P.l, P.top, heat, '#FF6A1F')}
      {side(P.r, P.top, fuel, '#C9965C')}
      {side(P.l, P.r, air, '#5BC0F8')}
      <SvgText x={8} y={30} fontSize={8} fontFamily={fonts.heavy} fill="#FF9A5A" textAnchor="middle" transform="rotate(-59 8 30)">
        HEAT
      </SvgText>
      <SvgText x={68} y={30} fontSize={8} fontFamily={fonts.heavy} fill="#E2B985" textAnchor="middle" transform="rotate(59 68 30)">
        FUEL
      </SvgText>
      <SvgText x={38} y={74} fontSize={8} fontFamily={fonts.heavy} fill="#8FD4FA" textAnchor="middle">
        AIR
      </SvgText>
    </G>
  );
}

export function WindHud({ x, y, dir, gust, t, strength }: { x: number; y: number; dir: number; gust: number; t: number; strength: number }) {
  // dir eases 1 → -1 on a wind shift: the arrow swings round through "down"
  const ang = 90 * (1 - dir);
  return (
    <G transform={`translate(${x},${y})`}>
      <Rect x={-36} y={-20} width={72} height={46} rx={12} fill="rgba(12,16,20,0.72)" stroke={gust > 0 ? colors.red : OUT} strokeWidth={2} />
      <G transform={`rotate(${ang})`}>
        <Path d="M-20,0 L12,0 M4,-8 L14,0 L4,8" stroke={OUT} strokeWidth={7} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <Path d="M-20,0 L12,0 M4,-8 L14,0 L4,8" stroke={gust > 0 ? colors.red : '#DDE3E8'} strokeWidth={3.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        {strength > 1.3 && <Path d="M-22,-7 L-6,-7 M-22,7 L-6,7" stroke="#DDE3E8" strokeWidth={2} strokeLinecap="round" opacity={0.7 + 0.3 * Math.sin(t * 6)} />}
      </G>
      <SvgText x={0} y={20} fontSize={8} fontFamily={fonts.heavy} fill="#DDE3E8" textAnchor="middle">
        {gust > 0 ? 'GUST!' : 'WIND'}
      </SvgText>
    </G>
  );
}

/** streaks blowing across the scene during a gust (and a faint warning before) */
export function GustLines({ dir, amt, t, w }: { dir: number; amt: number; t: number; w: number }) {
  if (amt <= 0.02) return null;
  return (
    <G opacity={amt} pointerEvents="none">
      {[150, 205, 248, 330, 372].map((y, i) => {
        const u = (t * 1.6 + i * 0.37) % 1;
        const x = dir > 0 ? -60 + u * (w + 120) : w + 60 - u * (w + 120);
        return <Line key={y} x1={x} y1={y} x2={x - dir * 46} y2={y} stroke="#DDE3E8" strokeWidth={2.5} strokeLinecap="round" opacity={0.6} />;
      })}
    </G>
  );
}

export function Rain({ t, w, h }: { t: number; w: number; h: number }) {
  return (
    <G opacity={0.5} pointerEvents="none">
      {Array.from({ length: 22 }, (_, i) => {
        const x0 = (i * 53) % w;
        const u = (t * 1.3 + (i * 0.37) % 1) % 1;
        const y = -20 + u * (h + 40);
        return <Line key={i} x1={x0 + u * 20} y1={y} x2={x0 + u * 20 + 4} y2={y + 14} stroke="#9CC8E8" strokeWidth={1.6} strokeLinecap="round" />;
      })}
    </G>
  );
}

// ---------------------------------------------------------------- brief / result card art
export function FireDemo({ width, height, out }: { width: number; height: number; out?: boolean }) {
  const cx = 150;
  const cy = 150;
  return (
    <Svg width={width} height={height} viewBox="0 0 300 220">
      <Rect x={0} y={0} width={300} height={220} fill="#141B2E" />
      <Ellipse cx={cx} cy={cy + 12} rx={110} ry={34} fill="#4A3B2A" />
      <Polygon points={`${cx},18 ${cx - 92},${cy + 40} ${cx + 92},${cy + 40}`} fill="none" stroke="#323C46" strokeWidth={8} strokeLinejoin="round" />
      <Line x1={cx - 92} y1={cy + 40} x2={cx} y2={18} stroke="#FF6A1F" strokeWidth={5} strokeLinecap="round" opacity={out ? 0.3 : 1} />
      <Line x1={cx + 92} y1={cy + 40} x2={cx} y2={18} stroke="#C9965C" strokeWidth={5} strokeLinecap="round" opacity={out ? 0.3 : 1} />
      <Line x1={cx - 92} y1={cy + 40} x2={cx + 92} y2={cy + 40} stroke="#5BC0F8" strokeWidth={5} strokeLinecap="round" opacity={out ? 0.3 : 1} />
      <SvgText x={cx - 66} y={86} fontSize={11} fontFamily={fonts.heavy} fill="#FF9A5A" textAnchor="middle">
        HEAT
      </SvgText>
      <SvgText x={cx + 66} y={86} fontSize={11} fontFamily={fonts.heavy} fill="#E2B985" textAnchor="middle">
        FUEL
      </SvgText>
      <SvgText x={cx} y={cy + 62} fontSize={11} fontFamily={fonts.heavy} fill="#8FD4FA" textAnchor="middle">
        AIR
      </SvgText>
      {[-1.9, -1.1, -0.3, 0.6, 1.5, 2.4].map((a) => (
        <G key={a}>
          <Line x1={cx + Math.cos(a) * 34} y1={cy + 6 + Math.sin(a) * 12} x2={cx + Math.cos(a) * 4} y2={cy - 46} stroke={OUT} strokeWidth={8} strokeLinecap="round" />
          <Line x1={cx + Math.cos(a) * 34} y1={cy + 6 + Math.sin(a) * 12} x2={cx + Math.cos(a) * 4} y2={cy - 46} stroke={out ? '#3A3430' : '#C9965C'} strokeWidth={4} strokeLinecap="round" />
        </G>
      ))}
      {!out && <Flames x={cx} y={cy + 4} size={1.1} lean={0.2} t={0.4} />}
      {out && <Path d={`M${cx - 30},${cy - 20} q8,-16 0,-30 M${cx + 10},${cy - 24} q-8,-14 2,-28`} stroke="#B9BEC2" strokeWidth={3} fill="none" strokeLinecap="round" opacity={0.6} />}
    </Svg>
  );
}

export { deg };
