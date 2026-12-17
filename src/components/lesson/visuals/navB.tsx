import type { ComponentType } from 'react';
import { Circle, Ellipse, G, Line, Path, Rect } from 'react-native-svg';
import { colors } from '@/src/theme';
import { Arrow, Check, Cross, Flame, Lbl, OUT, ST, Steps, Txt, type VP, clamp, eseg, lerp, seg } from './kit';

const D2R = Math.PI / 180;
const NIGHT = '#0B1428';
const GRASS = '#6E8B45';
const pol = (cx: number, cy: number, r: number, deg: number): [number, number] => [cx + Math.sin(deg * D2R) * r, cy - Math.cos(deg * D2R) * r];

function Sun({ x, y, r = 7 }: { x: number; y: number; r?: number }) {
  return (
    <G>
      <Circle cx={x} cy={y} r={r * 1.8} fill="#FFE27A" opacity={0.25} />
      <Circle cx={x} cy={y} r={r} fill="#FFD23F" stroke={OUT} strokeWidth={1.5} />
    </G>
  );
}

function Star({ x, y, r = 1.8, c = '#EAF1FF' }: { x: number; y: number; r?: number; c?: string }) {
  return <Circle cx={x} cy={y} r={r} fill={c} />;
}

function Stars({ n = 26, seed = 3, h = 120 }: { n?: number; seed?: number; h?: number }) {
  return (
    <G>
      {Array.from({ length: n }, (_, i) => (
        <Circle key={i} cx={(i * 73 + seed * 31) % 200} cy={(i * 41 + seed * 17) % h} r={0.6} fill="#C9D6F2" opacity={0.55} />
      ))}
    </G>
  );
}

function Treeline({ y = 128, color = '#04070C' }: { y?: number; color?: string }) {
  let d = `M-5 150 L-5 ${y}`;
  for (let x = 0; x <= 205; x += 8) d += ` L${x} ${y - 4 - ((x * 7) % 9)} L${x + 4} ${y}`;
  d += ' L205 150 Z';
  return <Path d={d} fill={color} />;
}

function Hiker({ x, y, s = 1, color = colors.orange, sit = false }: { x: number; y: number; s?: number; color?: string; sit?: boolean }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${s})`}>
      <Circle cx={0} cy={sit ? -10 : -18} r={4} fill="#F2D2B0" stroke={OUT} strokeWidth={1.5} />
      <Rect x={-4.5} y={sit ? -6 : -14} width={9} height={sit ? 8 : 12} rx={3} fill={color} stroke={OUT} strokeWidth={1.5} />
      {!sit && <Path d="M-2.5 -2 L-3.5 6 M2.5 -2 L3.5 6" stroke={OUT} strokeWidth={2.2} strokeLinecap="round" />}
      {sit && <Path d="M-4 2 L4 2 L6 4" stroke={OUT} strokeWidth={2.2} strokeLinecap="round" />}
    </G>
  );
}

/* ============================================================ nv-4: SUN PATH (facing south, side view) */
export function NvSunPath({ t }: VP) {
  const T = t % 8;
  const k = seg(T, 0.4, 6.4);
  const ang = lerp(-80, 80, k);
  const cx = 100;
  const cy = 118;
  const [sx, sy] = pol(cx, cy, 84, ang);
  const sun = { x: sx, y: cy - (cy - sy) * 0.95 };
  const atNoon = Math.abs(ang) < 9;
  // stick shadow (seen from above in the inset): points away from the sun
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill="#9ED4F5" />
      <Path d={`M16 ${cy} A84 80 0 0 1 184 ${cy}`} stroke="#FFFFFF" strokeWidth={1.5} strokeDasharray="3 4" fill="none" opacity={0.8} />
      {k > 0 && k < 1 && <Sun x={sun.x} y={sun.y} />}
      <Rect x={0} y={cy} width={200} height={32} fill={GRASS} />
      <Txt x={14} y={cy + 13} text="E" size={10} />
      <Txt x={100} y={cy + 13} text="S" size={10} color={atNoon ? colors.gold : colors.text} />
      <Txt x={186} y={cy + 13} text="W" size={10} />
      <Lbl x={30} y={cy - 12} text="rises E" size={7} />
      <Lbl x={170} y={cy - 12} text="sets W" size={7} />
      {atNoon && <Lbl x={100} y={22} text="SOLAR NOON: DUE SOUTH" color={colors.gold} size={8} />}
      {/* inset: stick and its shadow seen from above, north up */}
      <G transform="translate(62 140)">
        <Line x1={0} y1={0} x2={Math.sin(ang * D2R) * (5 + (Math.abs(ang) / 80) * 14)} y2={-Math.cos(ang * D2R) * (5 + (Math.abs(ang) / 80) * 14) * 0.5} stroke="#24301A" strokeWidth={3} strokeLinecap="round" opacity={0.8} />
        <Circle cx={0} cy={0} r={2.5} fill="#B9783E" stroke={OUT} strokeWidth={1} />
        <Txt x={-26} y={3} text="N^" size={6.5} color={colors.textDim} />
      </G>
      <Lbl x={150} y={141} text={atNoon ? 'shadow: north, shortest' : 'northern half'} size={6.5} color={atNoon ? colors.gold : colors.textDim} />
    </G>
  );
}

/* ============================================================ nv-4: SEASONS (top-down sunrise/sunset azimuths at 40°N) */
export function NvSunSeasons({ t }: VP) {
  const cx = 100;
  const cy = 78;
  const R = 56;
  const seasons = [
    { name: 'JUNE', rise: 58, color: colors.orange, lbl: 'rise 58° NE' },
    { name: 'MAR / SEP', rise: 90, color: colors.gold, lbl: 'rise 90° E' },
    { name: 'DEC', rise: 122, color: colors.blue, lbl: 'rise 122° SE' },
  ];
  const cyc = t % 9;
  const idx = Math.min(2, Math.floor(cyc / 3));
  const k = seg(cyc % 3, 0.2, 2.6);
  const s = seasons[idx];
  const set = 360 - s.rise;
  // arc from rise through south to set
  const arcAng = lerp(s.rise, set, k);
  const [sx, sy] = pol(cx, cy, R, arcAng);
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill="#24301A" />
      <Circle cx={cx} cy={cy} r={R + 6} fill={GRASS} stroke={OUT} strokeWidth={2} />
      {seasons.map((q, i) => {
        const [ax, ay] = pol(cx, cy, R, q.rise);
        const [bx, by] = pol(cx, cy, R, 360 - q.rise);
        return (
          <G key={q.name} opacity={i === idx ? 1 : 0.35}>
            <Line x1={cx} y1={cy} x2={ax} y2={ay} stroke={q.color} strokeWidth={2} />
            <Line x1={cx} y1={cy} x2={bx} y2={by} stroke={q.color} strokeWidth={2} strokeDasharray="3 3" />
          </G>
        );
      })}
      {(['N', 'E', 'S', 'W'] as const).map((l, i) => {
        const [x, y] = pol(cx, cy, R + 14, i * 90);
        return <Txt key={l} x={x} y={y + 3.5} text={l} size={10} color={l === 'N' ? colors.red : colors.text} />;
      })}
      <Sun x={sx} y={sy} r={6} />
      <Circle cx={cx} cy={cy} r={3} fill={colors.orange} stroke={OUT} strokeWidth={1} />
      <Lbl x={100} y={144} text={`${s.name}: ${s.lbl}, sets ${set}°`} color={s.color} size={7.5} />
      <Lbl x={42} y={12} text="40°N" size={7} color={colors.textDim} />
    </G>
  );
}

/* ============================================================ nv-4: SHADOW STICK (top-down) */
export function NvShadowStick({ t }: VP) {
  const T = t % 10;
  const stick = { x: 100, y: 118 };
  const k = eseg(T, 1.6, 3.2);
  const tip0 = { x: 62, y: 46 };
  const tip1 = { x: 118, y: 42 };
  const tip = { x: lerp(tip0.x, tip1.x, k), y: lerp(tip0.y, tip1.y, k) };
  const line = eseg(T, 4, 4.8);
  const labels = T > 5;
  const arrow = eseg(T, 6, 7);
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill={GRASS} />
      <Path d={`M${stick.x - 2.5} ${stick.y} L${tip.x} ${tip.y} L${stick.x + 2.5} ${stick.y} Z`} fill="#24301A" opacity={0.75} />
      <Circle cx={stick.x} cy={stick.y} r={4} fill="#B9783E" stroke={OUT} strokeWidth={1.5} />
      {T > 0.8 && <Ellipse cx={tip0.x} cy={tip0.y} rx={5} ry={4} fill="#A9ADB0" stroke={OUT} strokeWidth={1.5} />}
      {T > 3.4 && <Ellipse cx={tip1.x} cy={tip1.y} rx={5} ry={4} fill="#A9ADB0" stroke={OUT} strokeWidth={1.5} />}
      {T > 1.6 && T < 3.4 && <Lbl x={160} y={20} text="wait 15+ min" size={8} color={colors.gold} />}
      {line > 0 && <Line x1={tip0.x - 30 * line} y1={tip0.y + 2.2 * line} x2={tip1.x + 30 * line} y2={tip1.y - 2.2 * line} stroke="#5A3D1E" strokeWidth={2.5} strokeDasharray="5 3" />}
      {labels && (
        <G>
          <Lbl x={tip0.x} y={tip0.y + 14} text="1st = W" size={7.5} color={colors.gold} />
          <Lbl x={tip1.x} y={tip1.y + 14} text="2nd = E" size={7.5} color={colors.gold} />
        </G>
      )}
      {arrow > 0 && (
        <G>
          <Arrow x1={90} y1={88} x2={88} y2={88 - 70 * arrow} color={colors.green} w={3} />
          {arrow > 0.9 && <Lbl x={108} y={20} text="NORTH" color={colors.green} size={8} />}
        </G>
      )}
      <Lbl x={100} y={140} text={T < 1.6 ? 'Mark the shadow tip' : T < 4 ? 'Tip moves west to east' : 'W on your left: you face N'} size={8} />
    </G>
  );
}

/* ============================================================ nv-4: POLARIS FROM THE POINTERS */
const DIP: [number, number][] = [
  [0, 0],
  [1, 12],
  [13, 14],
  [15, 3],
  [25, 0],
  [34, -3],
  [44, 2],
];
export function NvPolarisPointers({ t }: VP) {
  const pole = { x: 128, y: 56 };
  const rot = (t * 8) % 360;
  // dipper placed so Merak->Dubhe points at the pole, ~5.3 gaps away
  const gap = 12;
  const R = gap * 5.3;
  const base = rot + 220; // direction from pole to Dubhe
  const [dx, dy] = pol(pole.x, pole.y, R, base);
  const toPole = base + 180;
  // simpler and exact: compute Merak as Dubhe minus one gap toward the pole
  const u = [Math.sin(toPole * D2R), -Math.cos(toPole * D2R)];
  const merak: [number, number] = [dx - u[0] * gap, dy - u[1] * gap];
  const n = [-u[1], u[0]];
  const pts: [number, number][] = DIP.map(([x, y], i) => (i === 0 ? [dx, dy] : i === 1 ? merak : [dx + n[0] * x - u[0] * y, dy + n[1] * x - u[1] * y]));
  const k = seg(t % 6, 1, 3.5);
  const ticks = Math.floor(k * 5.3);
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill={NIGHT} />
      <Stars />
      {[
        [0, 1],
        [1, 2],
        [2, 3],
        [3, 0],
        [3, 4],
        [4, 5],
        [5, 6],
      ].map(([a, b], i) => (
        <Line key={i} x1={pts[a][0]} y1={pts[a][1]} x2={pts[b][0]} y2={pts[b][1]} stroke="#6E8BFF" strokeWidth={0.8} opacity={0.6} />
      ))}
      {pts.map((p, i) => (
        <Star key={i} x={p[0]} y={p[1]} r={i < 2 ? 2.3 : 1.7} c={i < 2 ? colors.gold : '#EAF1FF'} />
      ))}
      <Line x1={dx} y1={dy} x2={lerp(dx, pole.x, k)} y2={lerp(dy, pole.y, k)} stroke={colors.gold} strokeWidth={1.2} strokeDasharray="3 2" />
      {Array.from({ length: ticks }, (_, i) => (
        <Circle key={i} cx={dx + u[0] * gap * (i + 1)} cy={dy + u[1] * gap * (i + 1)} r={1.2} fill={colors.gold} />
      ))}
      <Star x={pole.x} y={pole.y} r={2} />
      {k >= 1 && <Circle cx={pole.x} cy={pole.y} r={6} fill="none" stroke={colors.green} strokeWidth={1.5} />}
      <Lbl x={pole.x} y={pole.y - 13} text="POLARIS" color={colors.green} size={7} />
      <Lbl x={44} y={14} text={`${Math.min(5, ticks)} x gap`} color={colors.gold} size={8} />
      <Treeline />
      <Lbl x={100} y={142} text="Pointers x5. Sky turns, Polaris stays" size={7.5} />
    </G>
  );
}

/* ============================================================ nv-4: CASSIOPEIA + DROP TO THE HORIZON */
export function NvCassiopeia({ t }: VP) {
  const pole = { x: 100, y: 58 };
  const rot = t * 10;
  const [cx, cy] = pol(pole.x, pole.y, 40, rot + 70);
  const [dx, dy] = pol(pole.x, pole.y, 40, rot + 250);
  const W: [number, number][] = [
    [-12, -3],
    [-6, 4],
    [0, -2],
    [6, 4],
    [12, -4],
  ];
  const a = (rot + 70 + 90) * D2R;
  const wp = W.map(([x, y]) => [cx + x * Math.cos(a) - y * Math.sin(a), cy + x * Math.sin(a) + y * Math.cos(a)] as [number, number]);
  const drop = eseg(t % 7, 3.5, 4.5);
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill={NIGHT} />
      <Stars seed={5} />
      {wp.slice(0, -1).map((p, i) => (
        <Line key={i} x1={p[0]} y1={p[1]} x2={wp[i + 1][0]} y2={wp[i + 1][1]} stroke="#6E8BFF" strokeWidth={0.8} opacity={0.7} />
      ))}
      {wp.map((p, i) => (
        <Star key={i} x={p[0]} y={p[1]} r={1.8} c={i === 2 ? colors.gold : '#EAF1FF'} />
      ))}
      <Lbl x={cx} y={cy + (cy < pole.y ? -12 : 14)} text="W" size={7} color="#9FB4FF" />
      <Ellipse cx={dx} cy={dy} rx={10} ry={5} fill="none" stroke="#6E8BFF" strokeWidth={0.8} opacity={0.7} transform={`rotate(${rot + 160} ${dx} ${dy})`} />
      <Lbl x={dx} y={dy + (dy < pole.y ? -12 : 14)} text="Dipper" size={7} color="#9FB4FF" />
      <Line x1={cx} y1={cy} x2={dx} y2={dy} stroke="#FFFFFF" strokeWidth={0.8} strokeDasharray="2 3" opacity={0.5} />
      <Star x={pole.x} y={pole.y} r={2.2} />
      <Circle cx={pole.x} cy={pole.y} r={6} fill="none" stroke={colors.green} strokeWidth={1.5} />
      {drop > 0 && <Line x1={pole.x} y1={pole.y + 7} x2={pole.x} y2={lerp(pole.y + 7, 124, drop)} stroke={colors.green} strokeWidth={1.5} strokeDasharray="3 3" />}
      <Treeline y={128} />
      {drop >= 1 && <Lbl x={pole.x} y={138} text="NORTH" color={colors.green} size={8} />}
      <Lbl x={160} y={100} text="height = latitude" size={6.5} color={colors.textDim} />
      <Lbl x={44} y={14} text="halfway between" size={7} color={colors.gold} />
    </G>
  );
}

/* ============================================================ nv-4: SOUTHERN CROSS */
export function NvSouthernCross({ t }: VP) {
  const T = t % 8;
  const top = { x: 60, y: 18 };
  const foot = { x: 66, y: 33 };
  const gap = Math.hypot(foot.x - top.x, foot.y - top.y);
  const u = { x: (foot.x - top.x) / gap, y: (foot.y - top.y) / gap };
  const scp = { x: foot.x + u.x * gap * 4.5, y: foot.y + u.y * gap * 4.5 };
  const k = eseg(T, 1, 3);
  const mid = { x: 132, y: 54 };
  const toS = { x: scp.x - mid.x, y: scp.y - mid.y };
  const tl = Math.hypot(toS.x, toS.y);
  const ax = { x: -toS.y / tl, y: toS.x / tl };
  const pA = { x: mid.x - ax.x * 7, y: mid.y - ax.y * 7 };
  const pB = { x: mid.x + ax.x * 7, y: mid.y + ax.y * 7 };
  const bis = eseg(T, 3.2, 4.4);
  const drop = eseg(T, 5, 6);
  const end = { x: foot.x + (scp.x - foot.x) * k, y: foot.y + (scp.y - foot.y) * k };
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill={NIGHT} />
      <Stars seed={8} />
      <Line x1={top.x} y1={top.y} x2={foot.x} y2={foot.y} stroke="#6E8BFF" strokeWidth={1} />
      <Line x1={55} y1={27} x2={71} y2={24} stroke="#6E8BFF" strokeWidth={1} />
      <Star x={top.x} y={top.y} r={1.9} c={colors.gold} />
      <Star x={foot.x} y={foot.y} r={2.4} c={colors.gold} />
      <Star x={55} y={27} r={1.6} />
      <Star x={71} y={24} r={2} />
      <Star x={pA.x} y={pA.y} r={2.5} />
      <Star x={pB.x} y={pB.y} r={2.1} />
      <Lbl x={150} y={38} text="pointers" size={6.5} color="#9FB4FF" />
      {k > 0 && <Line x1={foot.x} y1={foot.y} x2={end.x} y2={end.y} stroke={colors.gold} strokeWidth={1.2} strokeDasharray="3 2" />}
      {bis > 0 && <Line x1={mid.x} y1={mid.y} x2={mid.x + toS.x * bis} y2={mid.y + toS.y * bis} stroke="#9FB4FF" strokeWidth={1} strokeDasharray="3 2" />}
      {k >= 1 && <Circle cx={scp.x} cy={scp.y} r={5} fill="none" stroke={colors.green} strokeWidth={1.5} />}
      {k >= 1 && <Lbl x={scp.x + 36} y={scp.y + 2} text="pole (no star)" size={6.5} color={colors.green} />}
      {drop > 0 && <Line x1={scp.x} y1={scp.y + 6} x2={scp.x} y2={lerp(scp.y + 6, 124, drop)} stroke={colors.green} strokeWidth={1.5} strokeDasharray="3 3" />}
      <Treeline />
      {drop >= 1 && <Lbl x={scp.x} y={138} text="SOUTH" color={colors.green} size={8} />}
      <Lbl x={40} y={12} text="long axis x4.5" color={colors.gold} size={7.5} />
    </G>
  );
}

/* ============================================================ nv-4: MOSS MYTH */
export function NvMossMyth({ t }: VP) {
  const T = t % 6;
  const show = (i: number) => clamp((T - i * 0.7) / 0.5);
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill="#3A4E2C" />
      {/* top-down trunk with moss patches on several sides */}
      <Circle cx={70} cy={70} r={34} fill="#6B4524" stroke={OUT} strokeWidth={2.5} />
      <Circle cx={70} cy={70} r={24} fill="#8A5A30" />
      {[
        [0, 'N'],
        [120, 'SE'],
        [230, 'SW'],
      ].map(([a, l], i) => {
        const [x, y] = pol(70, 70, 34, a as number);
        return (
          <G key={i} opacity={show(i)}>
            <Ellipse cx={x} cy={y} rx={11} ry={7} fill="#5FAE3A" stroke={OUT} strokeWidth={1.2} transform={`rotate(${a} ${x} ${y})`} />
            <Lbl x={pol(70, 70, 52, a as number)[0]} y={pol(70, 70, 52, a as number)[1]} text={`moss ${l}`} size={6.5} color="#9BE07A" />
          </G>
        );
      })}
      <Cross x={70} y={70} r={10} on={T > 2.4} />
      <G opacity={clamp((T - 2.8) / 0.5)}>
        <Lbl x={150} y={50} text="Moss = damp + shade" size={7.5} />
        <Lbl x={150} y={68} text="on ANY side" size={7.5} color={colors.red} />
        <Sun x={140} y={100} r={6} />
        <Star x={168} y={96} r={2.4} c={colors.gold} />
        <Check x={154} y={124} r={8} />
        <Lbl x={150} y={142} text="Use sun, stars, compass" size={7} color={colors.green} />
      </G>
    </G>
  );
}

/* ============================================================ nv-5: TRIP PLAN */
export function NvTripPlan({ t }: VP) {
  const T = t % 8;
  const hand = eseg(T, 0.4, 1.6);
  const late = T > 4;
  const clock = lerp(15, 18.5, seg(T, 1.8, 4.6));
  const ang = (clock % 12) * 30;
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill="#1B2229" />
      <G transform={`translate(${lerp(30, 104, hand)} ${lerp(30, 40, hand)}) rotate(${lerp(-8, 4, hand)})`}>
        <Rect x={0} y={0} width={70} height={66} rx={4} fill="#F4ECD8" stroke={OUT} strokeWidth={2} />
        <Txt x={35} y={13} text="TRIP PLAN" size={7.5} color="#3A2A18" />
        <Txt x={6} y={27} text="Route: Ridge Loop" size={5.8} color="#3A2A18" anchor="start" family="Rubik_700Bold" />
        <Txt x={6} y={38} text="Who: me + car plate" size={5.8} color="#3A2A18" anchor="start" family="Rubik_700Bold" />
        <Txt x={6} y={49} text="Back by: 6 pm" size={5.8} color="#3A2A18" anchor="start" family="Rubik_700Bold" />
        <Txt x={6} y={60} text="Late? Call 911" size={5.8} color={colors.red} anchor="start" family="Rubik_700Bold" />
      </G>
      <Hiker x={34} y={112} s={1.3} />
      <Hiker x={170} y={112} s={1.3} color={colors.blue} />
      <Lbl x={34} y={132} text="you" size={7} />
      <Lbl x={170} y={132} text="a friend" size={7} />
      {/* clock */}
      <Circle cx={100} cy={118} r={14} fill="#F2EEE8" stroke={OUT} strokeWidth={2} />
      <Line x1={100} y1={118} x2={pol(100, 118, 10, ang)[0]} y2={pol(100, 118, 10, ang)[1]} stroke={OUT} strokeWidth={2} strokeLinecap="round" />
      <Line x1={100} y1={118} x2={100} y2={110} stroke={OUT} strokeWidth={1.5} />
      {late && <Lbl x={100} y={142} text="Overdue: friend calls 911" color={colors.gold} size={7.5} />}
      {!late && <Lbl x={100} y={142} text="Leave it with someone" size={7.5} />}
      <Lbl x={36} y={14} text="phone ≠ plan" size={7} color={colors.textDim} />
    </G>
  );
}

/* ============================================================ nv-5: STOP */
export function NvStop({ t }: VP) {
  const T = t % 10;
  const active = Math.min(3, Math.floor(T / 2.3));
  const lookA = T > 2.3 * 2 && T < 2.3 * 3 ? ((T - 4.6) / 2.3) * 360 : 0;
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill="#2C4A2E" />
      {Array.from({ length: 14 }, (_, i) => (
        <Circle key={i} cx={(i * 53) % 200} cy={20 + ((i * 37) % 90)} r={9} fill="#24492A" stroke="#12221A" strokeWidth={1} />
      ))}
      <Ellipse cx={100} cy={92} rx={42} ry={22} fill="#7E9A4C" />
      <Hiker x={100} y={98} s={1.4} sit={active >= 0} />
      {active === 0 && <Lbl x={100} y={56} text="sit, drink, breathe" size={7.5} />}
      {active === 1 && <Lbl x={100} y={56} text="what do I know?" size={7.5} />}
      {active === 2 && (
        <Path d={`M100 84 L${pol(100, 84, 50, lookA - 20)[0]} ${pol(100, 84, 50, lookA - 20)[1]} L${pol(100, 84, 50, lookA + 20)[0]} ${pol(100, 84, 50, lookA + 20)[1]} Z`} fill="#FFF6C8" opacity={0.3} />
      )}
      {active === 3 && <Lbl x={100} y={56} text="stay or go? decide" size={7.5} color={colors.gold} />}
      <Steps labels={['STOP', 'THINK', 'OBSERVE', 'PLAN']} active={active} x={2} y={126} w={47} color={colors.gold} />
      <Lbl x={100} y={12} text="Panic walks you deeper" size={7} color={colors.red} />
    </G>
  );
}

/* ============================================================ nv-5: STAY OR BACKTRACK */
export function NvStayPut({ t }: VP) {
  const T = t % 8;
  const sweep = seg(T, 0.6, 5);
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill="#24301A" />
      {/* left: someone knows -> stay */}
      <Rect x={4} y={18} width={94} height={112} rx={8} fill="#2C4A2E" />
      <Path d="M20 26 Q40 70 30 124" stroke="#B49468" strokeWidth={3} strokeDasharray="5 3" fill="none" />
      <Circle cx={56} cy={78} r={32} fill="none" stroke="#FFFFFF" strokeWidth={1} strokeDasharray="3 4" opacity={0.5} />
      <Hiker x={58} y={84} s={1.1} sit />
      {[0, 1].map((k) => (
        <Circle key={k} cx={lerp(24, 50, sweep) + k * 8} cy={lerp(30, 76, sweep)} r={3.5} fill="#FF3B30" stroke={OUT} strokeWidth={1} />
      ))}
      <Check x={84} y={30} r={7} on={sweep >= 1} />
      <Lbl x={51} y={10} text="Someone knows: STAY" size={7} color={colors.green} />
      <Lbl x={51} y={140} text="still = easy to find" size={6.5} />
      {/* right: sure of tracks -> backtrack to a catching feature */}
      <Rect x={102} y={18} width={94} height={112} rx={8} fill="#2C4A2E" />
      <Path d="M184 22 L180 126" stroke="#B49468" strokeWidth={3} strokeDasharray="5 3" />
      {Array.from({ length: 7 }, (_, i) => (
        <Ellipse key={i} cx={118 + i * 9} cy={88 - i * 1.5 + (i % 2 ? 2 : -2)} rx={2} ry={1.3} fill="#1A120A" />
      ))}
      <Hiker x={lerp(116, 178, eseg(T, 1, 5))} y={lerp(90, 80, eseg(T, 1, 5))} s={1} />
      <Lbl x={168} y={44} text="trail" size={6.5} color="#D7B98A" />
      <Lbl x={149} y={10} text="Sure? BACKTRACK" size={7} color={colors.gold} />
      <Lbl x={149} y={140} text="own tracks to a line" size={6.5} />
    </G>
  );
}

/* ============================================================ nv-5: GROUND SIGNALS */
export function NvGroundSignals({ t }: VP) {
  const T = t % 9;
  const v = eseg(T, 0.5, 1.5);
  const x = eseg(T, 1.8, 2.8);
  const fires = [3.2, 3.6, 4.0].map((a) => T > a);
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill="#2C4A2E" />
      {Array.from({ length: 16 }, (_, i) => (
        <Circle key={i} cx={(i * 61) % 200} cy={(i % 2 ? 8 : 142) + ((i * 7) % 6)} r={10} fill="#24492A" stroke="#12221A" strokeWidth={1} />
      ))}
      <Ellipse cx={100} cy={76} rx={94} ry={58} fill="#8CA857" />
      {/* jacket */}
      <Path d="M150 34 l6 -2 l4 3 l4 -3 l6 2 l3 12 l-5 0 l0 6 l-16 0 l0 -6 l-5 0 Z" fill="#FF6A00" stroke={OUT} strokeWidth={1.5} />
      <Lbl x={160} y={64} text="bright" size={6.5} color="#FF9A4A" />
      {/* V */}
      <Line x1={22} y1={40} x2={lerp(22, 36, v)} y2={lerp(40, 86, v)} stroke="#93653C" strokeWidth={5} strokeLinecap="round" />
      {v > 0.5 && <Line x1={36} y1={86} x2={lerp(36, 50, v)} y2={lerp(86, 40, v)} stroke="#93653C" strokeWidth={5} strokeLinecap="round" />}
      <Lbl x={34} y={98} text="V: help" size={7} />
      {/* X */}
      <Line x1={64} y1={40} x2={lerp(64, 96, x)} y2={lerp(40, 86, x)} stroke="#93653C" strokeWidth={5} strokeLinecap="round" />
      {x > 0.5 && <Line x1={96} y1={40} x2={lerp(96, 64, x)} y2={lerp(40, 86, x)} stroke="#93653C" strokeWidth={5} strokeLinecap="round" />}
      <Lbl x={82} y={98} text="X: medical" size={7} />
      {/* three fires in a triangle */}
      {[
        [130, 84],
        [168, 84],
        [149, 112],
      ].map(([fx, fy], i) =>
        fires[i] ? (
          <G key={i}>
            <Flame x={fx} y={fy} s={0.45} t={t} phase={i} />
            {[0, 1].map((k) => {
              const ph = (t * 0.5 + k / 2 + i * 0.3) % 1;
              return <Circle key={k} cx={fx + ph * 10} cy={fy - 12 - ph * 26} r={3 + ph * 6} fill="#E8ECEF" opacity={(1 - ph) * 0.6} />;
            })}
          </G>
        ) : null,
      )}
      <Lbl x={149} y={126} text="3 fires, triangle" size={6.5} />
      <Lbl x={60} y={124} text="big: 3 m+ (10 ft)" size={6.5} color={colors.gold} />
    </G>
  );
}

/* ============================================================ nv-5: WHISTLE + MIRROR */
export function NvWhistleMirror({ t }: VP) {
  const T = t % 8;
  // whistle pattern: blast 0.6s x3 with 0.4 gaps, then 2s pause
  const cyc = T % 4;
  const blasting = cyc < 3 && cyc % 1 < 0.6;
  const heli = { x: lerp(210, -20, seg(T, 0, 8)), y: 30 };
  const flash = Math.abs(heli.x - 120) < 40;
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill="#9ED4F5" />
      <Rect x={0} y={96} width={200} height={54} fill={GRASS} />
      {/* helicopter */}
      <G transform={`translate(${heli.x} ${heli.y})`}>
        <Ellipse cx={0} cy={0} rx={9} ry={5} fill="#D8DEE4" stroke={OUT} strokeWidth={1.5} />
        <Rect x={6} y={-1.5} width={14} height={3} fill="#C9302C" stroke={OUT} strokeWidth={1} />
        <Line x1={-14} y1={-6} x2={14} y2={-6} stroke={OUT} strokeWidth={1.5} />
      </G>
      <Hiker x={120} y={104} s={1.3} />
      {flash && <Line x1={124} y1={84} x2={heli.x} y2={heli.y} stroke="#FFFFFF" strokeWidth={2.5} opacity={0.9} />}
      {flash && <Circle cx={124} cy={84} r={4} fill="#FFFFFF" />}
      {flash && <Lbl x={heli.x} y={heli.y + 16} text="flash!" size={7} color={colors.gold} />}
      {/* whistle pattern strip */}
      <Rect x={10} y={112} width={86} height={30} rx={6} fill="#1B2229" />
      {[0, 1, 2].map((i) => (
        <Rect key={i} x={16 + i * 14} y={120} width={9} height={14} rx={2} fill={cyc >= i && cyc < i + 0.6 ? colors.gold : '#56616C'} />
      ))}
      <Txt x={74} y={131} text="pause" size={7} color={cyc >= 3 ? colors.gold : colors.textMute} />
      {blasting &&
        [0, 1].map((k) => {
          const ph = ((T * 2) % 1 + k / 2) % 1;
          return <Circle key={k} cx={58} cy={104} r={6 + ph * 22} fill="none" stroke={colors.gold} strokeWidth={1.5} opacity={1 - ph} />;
        })}
      <Hiker x={58} y={104} s={1.1} color={colors.blue} />
      <Lbl x={52} y={14} text="3 blasts, pause, repeat" size={7} />
      <Lbl x={160} y={140} text="mirror: aim at aircraft" size={6.5} />
    </G>
  );
}

/* ============================================================ nv-5: PHONE BATTERY */
export function NvPhone({ t }: VP) {
  const T = t % 9;
  const texted = T > 3;
  const airplane = T > 5;
  const bat = airplane ? lerp(31, 30, seg(T, 5, 9)) : lerp(40, 31, seg(T, 0, 5));
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill="#1B2229" />
      <Rect x={70} y={10} width={60} height={118} rx={10} fill="#11161B" stroke="#3C4A57" strokeWidth={2.5} />
      <Rect x={76} y={22} width={48} height={96} rx={3} fill="#0E2030" />
      <Txt x={80} y={32} text={airplane ? 'AIRPLANE' : '1 bar'} size={6} anchor="start" color={airplane ? colors.gold : colors.textDim} />
      <Txt x={120} y={32} text={`${Math.round(bat)}%`} size={6} anchor="end" color={colors.textDim} />
      <Rect x={80} y={40} width={40} height={20} rx={4} fill={texted ? colors.green : '#2A3A4A'} />
      <Txt x={100} y={53} text={texted ? 'SENT 911' : 'Text 911'} size={6.5} color={texted ? OUT : colors.text} />
      <Rect x={80} y={66} width={40} height={18} rx={4} fill="#2A3A4A" />
      <Txt x={100} y={78} text="Call: 1 bar?" size={5.5} color={colors.textMute} />
      <Rect x={80} y={90} width={40} height={18} rx={9} fill={airplane ? colors.gold : '#2A3A4A'} />
      <Txt x={100} y={102} text="airplane" size={6} color={airplane ? OUT : colors.text} />
      {/* battery drain bars */}
      <Lbl x={36} y={44} text={airplane ? 'slow drain' : 'fast drain'} size={7} color={airplane ? colors.green : colors.red} />
      <Lbl x={36} y={60} text="hunting signal" size={6} color={colors.textDim} />
      <Lbl x={166} y={44} text="Text gets out" size={7} color={colors.green} />
      <Lbl x={166} y={58} text="on weak signal" size={6.5} />
      <Lbl x={100} y={140} text="Call if you can, text if you can't" size={7} color={colors.gold} />
    </G>
  );
}

/* ============================================================ nv-5: SHELTER SITE (side profile) */
export function NvShelterSite({ t }: VP) {
  const T = t % 9;
  const pick = Math.min(2, Math.floor(T / 3));
  const terrain = 'M0 46 L40 30 Q70 50 84 74 Q96 98 112 112 Q124 122 140 112 Q160 96 200 80 L200 150 L0 150 Z';
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill="#9ED4F5" />
      <Path d={terrain} fill="#5C7A36" {...ST} />
      {/* ridge wind */}
      {[0, 1, 2].map((k) => {
        const ph = (t * 1.2 + k / 3) % 1;
        return <Path key={k} d={`M${-10 + ph * 60} ${18 + k * 6} q10 -3 20 0`} stroke="#FFFFFF" strokeWidth={1.8} fill="none" opacity={1 - ph} />;
      })}
      {/* cold air pooling in the drainage */}
      <Ellipse cx={124} cy={116} rx={20} ry={6} fill={colors.blue} opacity={0.35 + 0.15 * Math.sin(t * 2)} />
      <Path d="M110 112 Q124 120 138 112" stroke={colors.blue} strokeWidth={2.5} fill="none" />
      {/* boulders + trees mid-slope on the far side */}
      <Ellipse cx={170} cy={86} rx={10} ry={7} fill="#8C8F92" stroke={OUT} strokeWidth={1.5} />
      <Path d="M182 84 l6 -18 l6 18 Z" fill="#2F5A26" stroke={OUT} strokeWidth={1.2} />
      <Path d="M150 90 l3 -10 l10 10 Z" fill="#6B4524" stroke={OUT} strokeWidth={1.2} />
      <Cross x={34} y={22} r={7} on={pick >= 0} />
      <Lbl x={36} y={46} text="ridge: wind" size={6.5} color={colors.red} />
      <Cross x={124} y={98} r={7} on={pick >= 1} />
      <Lbl x={124} y={136} text="drainage: cold, floods" size={6.5} color={colors.red} />
      <Check x={160} y={66} r={7} on={pick >= 2} />
      <Lbl x={160} y={52} text="lee, near signals" size={6.5} color={colors.green} />
      <Lbl x={60} y={92} text="don't follow it down" size={6.5} color={colors.gold} />
      <Arrow x1={70} y1={70} x2={96} y2={100} color={colors.gold} w={2} />
    </G>
  );
}

/** Extra lesson visuals. Key = the `visual` id used on a LessonSlide. */
export const navBVisuals: Record<string, ComponentType<VP>> = {
  nvSunPath: NvSunPath,
  nvSunSeasons: NvSunSeasons,
  nvShadowStick: NvShadowStick,
  nvPolarisPointers: NvPolarisPointers,
  nvCassiopeia: NvCassiopeia,
  nvSouthernCross: NvSouthernCross,
  nvMossMyth: NvMossMyth,
  nvTripPlan: NvTripPlan,
  nvStop: NvStop,
  nvStayPut: NvStayPut,
  nvGroundSignals: NvGroundSignals,
  nvWhistleMirror: NvWhistleMirror,
  nvPhone: NvPhone,
  nvShelterSite: NvShelterSite,
};
