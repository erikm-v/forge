import Svg, { Circle, Ellipse, G, Line, Path, Polygon, Rect, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';

export const OUT = '#0C1014';
const TAU = Math.PI * 2;

/** Pulsing value 0..1 from time. */
export const pulse = (t: number, speed = 4) => 0.5 + 0.5 * Math.sin(t * speed);

/** Animated dashed arc with arrowhead showing a rotation direction. dir 1 = clockwise. */
export function ArcArrow({
  cx,
  cy,
  r,
  dir,
  t,
  color = colors.gold,
  opacity = 0.9,
  width = 4,
}: {
  cx: number;
  cy: number;
  r: number;
  dir: 1 | -1;
  t: number;
  color?: string;
  opacity?: number;
  width?: number;
}) {
  const sweep = Math.PI * 1.35;
  const a0 = -Math.PI / 2 - (dir * sweep) / 2;
  const a1 = a0 + dir * sweep;
  const p0 = { x: cx + Math.cos(a0) * r, y: cy + Math.sin(a0) * r };
  const p1 = { x: cx + Math.cos(a1) * r, y: cy + Math.sin(a1) * r };
  // tangent at end in direction of travel
  const tx = -Math.sin(a1) * dir;
  const ty = Math.cos(a1) * dir;
  const nx = Math.cos(a1);
  const ny = Math.sin(a1);
  const h = 9 + width;
  const tip = { x: p1.x + tx * h, y: p1.y + ty * h };
  const l = { x: p1.x + nx * h * 0.6, y: p1.y + ny * h * 0.6 };
  const rr = { x: p1.x - nx * h * 0.6, y: p1.y - ny * h * 0.6 };
  return (
    <G opacity={opacity}>
      <Path
        d={`M${p0.x},${p0.y} A${r},${r} 0 1 ${dir > 0 ? 1 : 0} ${p1.x},${p1.y}`}
        stroke={color}
        strokeWidth={width}
        fill="none"
        strokeLinecap="round"
        strokeDasharray={`${width * 2.5} ${width * 1.8}`}
        strokeDashoffset={-t * 30 * dir}
      />
      <Polygon points={`${tip.x},${tip.y} ${l.x},${l.y} ${rr.x},${rr.y}`} fill={color} />
    </G>
  );
}

/** Hex lug nut. */
export function Nut({
  x,
  y,
  r = 12,
  spin = 0,
  color = '#C9D0D6',
  ring,
  lock,
}: {
  x: number;
  y: number;
  r?: number;
  spin?: number;
  color?: string;
  ring?: string;
  lock?: boolean;
}) {
  if (lock) {
    // round locking nut with a wavy key pattern
    const wave = Array.from({ length: 13 }, (_, i) => {
      const a = spin + (i * TAU) / 12;
      const rr = r * (0.42 + (i % 2) * 0.16);
      return `${i ? 'L' : 'M'}${x + Math.cos(a) * rr},${y + Math.sin(a) * rr}`;
    }).join(' ');
    return (
      <G>
        {ring ? <Circle cx={x} cy={y} r={r + 6} fill="none" stroke={ring} strokeWidth={3} /> : null}
        <Circle cx={x} cy={y} r={r} fill={color} stroke={OUT} strokeWidth={2} />
        <Path d={wave} fill="#5A646E" stroke={OUT} strokeWidth={1.5} />
      </G>
    );
  }
  const pts = Array.from({ length: 6 }, (_, i) => {
    const a = spin + (i * TAU) / 6;
    return `${x + Math.cos(a) * r},${y + Math.sin(a) * r}`;
  }).join(' ');
  return (
    <G>
      {ring ? <Circle cx={x} cy={y} r={r + 6} fill="none" stroke={ring} strokeWidth={3} /> : null}
      <Polygon points={pts} fill={color} stroke={OUT} strokeWidth={2} />
      <Circle cx={x} cy={y} r={r * 0.42} fill="#7D8892" stroke={OUT} strokeWidth={1.2} />
      <Line x1={x} y1={y} x2={x + Math.cos(spin) * r * 0.8} y2={y + Math.sin(spin) * r * 0.8} stroke={OUT} strokeWidth={1.5} />
    </G>
  );
}

/** Brake rotor + hub + studs (face view). */
export function Hub({ cx, cy, lugR, studs }: { cx: number; cy: number; lugR: number; studs: { x: number; y: number }[] }) {
  return (
    <G>
      <Circle cx={cx} cy={cy} r={lugR + 36} fill="#6E777F" stroke={OUT} strokeWidth={3} />
      <Circle cx={cx} cy={cy} r={lugR + 30} fill="none" stroke="#5A636B" strokeWidth={3} strokeDasharray="4 6" />
      <Circle cx={cx} cy={cy} r={lugR + 12} fill="#8A949D" stroke={OUT} strokeWidth={3} />
      <Circle cx={cx} cy={cy} r={18} fill="#5A636B" stroke={OUT} strokeWidth={2.5} />
      {studs.map((s, i) => (
        <G key={i}>
          <Circle cx={s.x} cy={s.y} r={7} fill="#D9B44A" stroke={OUT} strokeWidth={2} />
          <Circle cx={s.x} cy={s.y} r={3} fill="#9C7C24" />
        </G>
      ))}
    </G>
  );
}

/** Wheel face: tire, rim, stud holes. rot rotates the wheel (holes). */
export function WheelFace({
  cx,
  cy,
  R,
  rimR,
  lugR,
  rot,
  flat,
  squash,
  scale = 1,
  holeGlow,
  opacity = 1,
  lugs = 5,
  donut,
}: {
  cx: number;
  cy: number;
  R: number;
  rimR: number;
  lugR: number;
  rot: number;
  flat: boolean;
  squash: number;
  scale?: number;
  holeGlow?: string;
  opacity?: number;
  lugs?: number;
  donut?: boolean;
}) {
  const deg = (rot * 180) / Math.PI;
  return (
    <G transform={`translate(${cx},${cy}) scale(${scale})`} opacity={opacity}>
      {/* tire */}
      <Circle cx={0} cy={0} r={R} fill={flat ? '#262A30' : '#1A1D22'} stroke={OUT} strokeWidth={4} />
      {flat && squash > 0 ? (
        <Ellipse cx={0} cy={R - 16 * squash} rx={R * 0.98} ry={16 * squash} fill="#262A30" stroke={OUT} strokeWidth={3} />
      ) : null}
      <Circle cx={0} cy={0} r={R - 10} fill="none" stroke="#33383F" strokeWidth={3} strokeDasharray="10 8" />
      <G transform={`rotate(${deg})`}>
        {/* rim */}
        <Circle cx={0} cy={0} r={rimR} fill={donut ? '#E8C64A' : flat ? '#7D868E' : '#AEB7BF'} stroke={OUT} strokeWidth={3.5} />
        {Array.from({ length: lugs }, (_, i) => {
          const a = -Math.PI / 2 + (i * TAU) / lugs + Math.PI / lugs;
          return (
            <Path
              key={i}
              d={`M${Math.cos(a - 0.22) * (lugR + 16)},${Math.sin(a - 0.22) * (lugR + 16)} L${Math.cos(a - 0.3) * (rimR - 8)},${Math.sin(a - 0.3) * (rimR - 8)} L${Math.cos(a + 0.3) * (rimR - 8)},${Math.sin(a + 0.3) * (rimR - 8)} L${Math.cos(a + 0.22) * (lugR + 16)},${Math.sin(a + 0.22) * (lugR + 16)} Z`}
              fill="#3A4148"
              stroke={OUT}
              strokeWidth={2}
            />
          );
        })}
        <Circle cx={0} cy={0} r={lugR + 16} fill={donut ? '#F2D873' : flat ? '#8E979F' : '#C3CBD2'} stroke={OUT} strokeWidth={2.5} />
        <Circle cx={0} cy={0} r={18} fill="#2A2F37" stroke={OUT} strokeWidth={2} />
        {Array.from({ length: lugs }, (_, i) => {
          const a = -Math.PI / 2 + (i * TAU) / lugs;
          return (
            <Circle
              key={i}
              cx={Math.cos(a) * lugR}
              cy={Math.sin(a) * lugR}
              r={9}
              fill="#14171B"
              stroke={holeGlow ?? OUT}
              strokeWidth={holeGlow ? 3.5 : 2}
            />
          );
        })}
        {/* alignment tick on the rim */}
        <Polygon points={`0,${-rimR + 2} -7,${-rimR - 10} 7,${-rimR - 10}`} fill={colors.gold} stroke={OUT} strokeWidth={1.5} />
      </G>
    </G>
  );
}

/** Lug wrench: socket on the nut, handle at angle. */
export function Wrench({ x, y, ang, len = 92, hot, warn = 0 }: { x: number; y: number; ang: number; len?: number; hot?: boolean; warn?: number }) {
  const ex = x + Math.cos(ang) * len;
  const ey = y + Math.sin(ang) * len;
  return (
    <G>
      <Line x1={x} y1={y} x2={ex} y2={ey} stroke={OUT} strokeWidth={15} strokeLinecap="round" />
      <Line x1={x} y1={y} x2={ex} y2={ey} stroke="#9AA6B2" strokeWidth={9} strokeLinecap="round" />
      {warn > 0 ? <Line x1={x} y1={y} x2={ex} y2={ey} stroke={colors.red} strokeWidth={9} strokeLinecap="round" opacity={Math.min(1, warn)} /> : null}
      <Circle cx={x} cy={y} r={17} fill="#7D8892" stroke={OUT} strokeWidth={3} />
      <Circle cx={x} cy={y} r={8} fill="#5A646E" />
      <Circle cx={ex} cy={ey} r={hot ? 15 : 13} fill={hot ? colors.orange : '#C4512A'} stroke={OUT} strokeWidth={3} />
    </G>
  );
}

/** Scissor jack side view. base on ground gy, total height h. */
export function ScissorJack({ x, gy, h, ghost }: { x: number; gy: number; h: number; ghost?: boolean }) {
  const top = gy - h;
  const vh = Math.max(4, (h - 12) / 2);
  const L = 40;
  const w = Math.sqrt(Math.max(16, L * L - vh * vh));
  const midY = gy - 6 - vh;
  const c = '#E8B84A';
  return (
    <G opacity={ghost ? 0.85 : 1}>
      <Rect x={x - 30} y={gy - 7} width={60} height={7} rx={2} fill="#C49A2E" stroke={OUT} strokeWidth={2.5} />
      <Polygon
        points={`${x},${top + 6} ${x + w},${midY} ${x},${gy - 6} ${x - w},${midY}`}
        fill="none"
        stroke={OUT}
        strokeWidth={9}
        strokeLinejoin="round"
      />
      <Polygon
        points={`${x},${top + 6} ${x + w},${midY} ${x},${gy - 6} ${x - w},${midY}`}
        fill="none"
        stroke={c}
        strokeWidth={5}
        strokeLinejoin="round"
      />
      <Line x1={x - w - 4} y1={midY} x2={x + w + 10} y2={midY} stroke={OUT} strokeWidth={4} />
      <Circle cx={x + w + 10} cy={midY} r={4} fill="#9AA6B2" stroke={OUT} strokeWidth={2} />
      <Rect x={x - 16} y={top} width={32} height={7} rx={2} fill="#C49A2E" stroke={OUT} strokeWidth={2.5} />
      <Rect x={x - 3} y={top - 3} width={6} height={4} fill={OUT} />
    </G>
  );
}

/** Wheel chock (side profile wedge). */
export function ChockSide({ x, y, s = 1, flip }: { x: number; y: number; s?: number; flip?: boolean }) {
  return (
    <G transform={`translate(${x},${y}) scale(${flip ? -s : s},${s})`}>
      <Path d="M-18,0 L18,0 L18,-6 L-6,-22 L-18,-22 Z" fill="#E0662A" stroke={OUT} strokeWidth={3} strokeLinejoin="round" />
      <Line x1={-10} y1={-4} x2={10} y2={-4} stroke="#F4D24A" strokeWidth={3} />
    </G>
  );
}

/** Wheel chock top-down. */
export function ChockTop({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <G transform={`translate(${x},${y}) scale(${s})`}>
      <Rect x={-18} y={-11} width={36} height={22} rx={4} fill="#E0662A" stroke={OUT} strokeWidth={3} />
      <Line x1={-10} y1={-11} x2={-10} y2={11} stroke="#F4D24A" strokeWidth={3} />
      <Line x1={0} y1={-11} x2={0} y2={11} stroke="#F4D24A" strokeWidth={3} />
      <Line x1={10} y1={-11} x2={10} y2={11} stroke="#F4D24A" strokeWidth={3} />
    </G>
  );
}

/** Torque gauge (semicircle). value 0..~1.1; green band lo..hi; red beyond redAt. */
export function TorqueGauge({
  cx,
  cy,
  r,
  value,
  lo,
  hi,
  redAt,
  label = 'TORQUE',
}: {
  cx: number;
  cy: number;
  r: number;
  value: number;
  lo: number;
  hi: number;
  redAt: number;
  label?: string;
}) {
  const maxV = 1.15;
  const ang = (v: number) => Math.PI + (Math.min(maxV, Math.max(0, v)) / maxV) * Math.PI;
  const arc = (v0: number, v1: number, color: string) => {
    const a0 = ang(v0);
    const a1 = ang(v1);
    return (
      <Path
        d={`M${cx + Math.cos(a0) * r},${cy + Math.sin(a0) * r} A${r},${r} 0 0 1 ${cx + Math.cos(a1) * r},${cy + Math.sin(a1) * r}`}
        stroke={color}
        strokeWidth={10}
        fill="none"
      />
    );
  };
  const na = ang(value);
  return (
    <G>
      <Path
        d={`M${cx - r - 10},${cy} A${r + 10},${r + 10} 0 0 1 ${cx + r + 10},${cy} Z`}
        fill={colors.bgDeep}
        stroke={OUT}
        strokeWidth={3}
      />
      {arc(0, lo, '#3C4A57')}
      {arc(lo, hi, colors.green)}
      {arc(hi, redAt, colors.gold)}
      {arc(redAt, maxV, colors.red)}
      <Line x1={cx} y1={cy} x2={cx + Math.cos(na) * (r - 4)} y2={cy + Math.sin(na) * (r - 4)} stroke={colors.text} strokeWidth={4} strokeLinecap="round" />
      <Circle cx={cx} cy={cy} r={5} fill={colors.text} stroke={OUT} strokeWidth={2} />
      <SvgText x={cx} y={cy - r * 0.38} fontSize={10} fontFamily={fonts.heavy} fill={colors.textDim} textAnchor="middle">
        {label}
      </SvgText>
    </G>
  );
}

/** Side profile of the car body (drawn in body-local coords, ground at 420). */
export function CarBody({ notchF, notchR, flashSill, flashNotch }: { notchF: number; notchR: number; flashSill?: boolean; flashNotch?: number | null }) {
  return (
    <G>
      <Path
        d="M20,372 L49,372 A46,46 0 0 1 141,372 L229,372 A46,46 0 0 1 321,372 L342,372 L342,322 Q342,306 326,302 L298,296 L268,262 Q260,254 248,254 L168,254 Q154,254 146,262 L112,298 L44,304 Q22,308 20,326 Z"
        fill={colors.blue}
        stroke={OUT}
        strokeWidth={4}
        strokeLinejoin="round"
      />
      <Path d="M122,296 L150,267 L200,267 L200,296 Z" fill="#1A2834" stroke={OUT} strokeWidth={3} />
      <Path d="M208,296 L208,267 L250,267 Q256,267 262,272 L284,296 Z" fill="#1A2834" stroke={OUT} strokeWidth={3} />
      <Line x1={204} y1={300} x2={204} y2={366} stroke={colors.blueShadow} strokeWidth={3} />
      <Rect x={24} y={318} width={16} height={9} rx={3} fill="#F2E6B8" stroke={OUT} strokeWidth={2} />
      <Rect x={330} y={316} width={10} height={10} rx={2} fill={colors.red} stroke={OUT} strokeWidth={2} />
      <Rect x={214} y={312} width={16} height={5} rx={2} fill={OUT} />
      {/* plastic rocker cover */}
      <Rect x={notchF + 10} y={362} width={notchR - notchF - 20} height={10} fill={flashSill ? colors.red : '#2A2F37'} stroke={OUT} strokeWidth={2} />
      {/* pinch-weld jack notches */}
      {[notchF, notchR].map((nx, i) => (
        <G key={nx}>
          <Rect x={nx - 8} y={368} width={16} height={8} fill={flashNotch === i ? colors.red : '#AEB7BF'} stroke={OUT} strokeWidth={2} />
          <Polygon points={`${nx - 5},${358} ${nx + 5},${358} ${nx},${365}`} fill={colors.gold} stroke={OUT} strokeWidth={1.5} />
        </G>
      ))}
    </G>
  );
}

/** Small side-view wheel. */
export function SideWheel({ x, y, r, flat, squash = 0 }: { x: number; y: number; r: number; flat?: boolean; squash?: number }) {
  return (
    <G>
      <Circle cx={x} cy={y} r={r} fill={flat ? '#262A30' : '#1A1D22'} stroke={OUT} strokeWidth={3.5} />
      {flat && squash > 0 ? <Ellipse cx={x} cy={y + r - 7 * squash} rx={r * 1.02} ry={7 * squash} fill="#262A30" stroke={OUT} strokeWidth={3} /> : null}
      <Circle cx={x} cy={y} r={r * 0.6} fill={flat ? '#7D868E' : '#AEB7BF'} stroke={OUT} strokeWidth={2.5} />
      <Circle cx={x} cy={y} r={r * 0.2} fill="#2A2F37" stroke={OUT} strokeWidth={2} />
    </G>
  );
}

/** Top-down car. Wheels at given centres; index 0 is the flat (front-left). */
export function CarTop({ wheels, flashWheel }: { wheels: { x: number; y: number }[]; flashWheel?: number | null }) {
  return (
    <G>
      {wheels.map((w, i) => (
        <G key={i}>
          <Rect
            x={w.x - (i === 0 ? 15 : 12)}
            y={w.y - 28}
            width={i === 0 ? 30 : 24}
            height={56}
            rx={6}
            fill={flashWheel === i ? colors.red : i === 0 ? '#3A2A2A' : '#1A1D22'}
            stroke={OUT}
            strokeWidth={3}
          />
          {i === 0 ? (
            <G>
              <Path d={`M${w.x - 30},${w.y - 10} q-6,5 0,10 q6,5 0,10`} stroke={colors.red} strokeWidth={3} fill="none" />
              <Path d={`M${w.x - 40},${w.y - 14} q-6,7 0,14 q6,7 0,14`} stroke={colors.red} strokeWidth={2.5} fill="none" opacity={0.7} />
            </G>
          ) : null}
        </G>
      ))}
      <Rect x={126} y={64} width={108} height={340} rx={34} fill={colors.blue} stroke={OUT} strokeWidth={4} />
      <Path d="M138,150 Q180,132 222,150 L214,192 Q180,184 146,192 Z" fill="#1A2834" stroke={OUT} strokeWidth={3} />
      <Rect x={146} y={198} width={68} height={104} rx={10} fill={colors.blueShadow} stroke={OUT} strokeWidth={3} />
      <Path d="M146,310 Q180,318 214,310 L220,346 Q180,356 140,346 Z" fill="#1A2834" stroke={OUT} strokeWidth={3} />
      <Rect x={138} y={70} width={22} height={10} rx={4} fill="#F2E6B8" stroke={OUT} strokeWidth={2} />
      <Rect x={200} y={70} width={22} height={10} rx={4} fill="#F2E6B8" stroke={OUT} strokeWidth={2} />
      <Rect x={138} y={390} width={22} height={8} rx={3} fill={colors.red} stroke={OUT} strokeWidth={2} />
      <Rect x={200} y={390} width={22} height={8} rx={3} fill={colors.red} stroke={OUT} strokeWidth={2} />
      <Polygon points="180,28 168,46 192,46" fill={colors.textDim} />
      <SvgText x={180} y={58} fontSize={10} fontFamily={fonts.heavy} fill={colors.textDim} textAnchor="middle">
        FRONT
      </SvgText>
    </G>
  );
}

/** Looping brief demo: star pattern on the left, lefty-loosey wrench on the right. */
const STAR_ORDER: Record<number, number[]> = { 4: [0, 2, 1, 3], 5: [0, 2, 4, 1, 3], 6: [0, 3, 1, 4, 2, 5] };

export function BriefVisual({ t, lugs = 5 }: { t: number; lugs?: number }) {
  const order = STAR_ORDER[lugs] ?? STAR_ORDER[5];
  const cx = 82;
  const cy = 80;
  const lr = 40;
  const pos = (i: number) => ({ x: cx + Math.cos(-Math.PI / 2 + (i * TAU) / lugs) * lr, y: cy + Math.sin(-Math.PI / 2 + (i * TAU) / lugs) * lr });
  const cyc = t % (lugs + 1);
  const shown = Math.min(lugs, Math.floor(cyc / 0.9));
  const wAng = -Math.PI / 4 - ((t * 1.4) % (Math.PI * 0.9));
  return (
    <Svg width="100%" height={160} viewBox="0 0 300 160">
      <Circle cx={cx} cy={cy} r={66} fill="#1A1D22" stroke={OUT} strokeWidth={3} />
      <Circle cx={cx} cy={cy} r={54} fill="#AEB7BF" stroke={OUT} strokeWidth={3} />
      {order.slice(1, shown).map((n, k) => {
        const a = pos(order[k]);
        const b = pos(n);
        return <Line key={k} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={colors.orange} strokeWidth={4} strokeLinecap="round" />;
      })}
      {order.map((n, k) => {
        const p = pos(n);
        const done = k < shown;
        return (
          <G key={n}>
            <Circle cx={p.x} cy={p.y} r={11} fill={done ? colors.green : '#C9D0D6'} stroke={OUT} strokeWidth={2} />
            <SvgText x={p.x} y={p.y + 4} fontSize={11} fontFamily={fonts.black} fill={OUT} textAnchor="middle">
              {n + 1}
            </SvgText>
          </G>
        );
      })}
      <G>
        <Nut x={222} y={84} r={14} spin={wAng} />
        <Wrench x={222} y={84} ang={wAng} len={56} />
        <ArcArrow cx={222} cy={84} r={66} dir={-1} t={t} color={colors.gold} width={4} />
        <SvgText x={222} y={154} fontSize={12} fontFamily={fonts.heavy} fill={colors.gold} textAnchor="middle">
          LEFTY-LOOSEY
        </SvgText>
      </G>
    </Svg>
  );
}

/* ───────────── variant props ───────────── */

/** Penetrating-oil spray can. Nozzle points up-left. */
export function SprayCan({ x, y, s = 1, spraying }: { x: number; y: number; s?: number; spraying?: boolean }) {
  return (
    <G transform={`translate(${x},${y}) scale(${s})`}>
      {spraying ? <Path d="M-12,-30 L-40,-46 L-34,-22 Z" fill="#BFE3FF" opacity={0.6} /> : null}
      <Rect x={-12} y={-22} width={24} height={44} rx={6} fill="#2F7DD1" stroke={OUT} strokeWidth={3} />
      <Rect x={-12} y={-6} width={24} height={12} fill={colors.gold} stroke={OUT} strokeWidth={2} />
      <Rect x={-6} y={-30} width={12} height={9} rx={2} fill="#C9D0D6" stroke={OUT} strokeWidth={2} />
      <Rect x={-14} y={-30} width={9} height={4} fill={OUT} />
    </G>
  );
}

/** Locking-nut key adapter (socket with a wavy pattern). */
export function LockKey({ x, y, r = 15 }: { x: number; y: number; r?: number }) {
  return (
    <G>
      <Circle cx={x} cy={y} r={r + 3} fill={colors.gold} stroke={OUT} strokeWidth={3} />
      <Circle cx={x} cy={y} r={r - 4} fill="#8C6A14" stroke={OUT} strokeWidth={2} />
      <Nut x={x} y={y} r={r - 7} lock color="#C99412" />
    </G>
  );
}

/** Wooden board for soft ground. */
export function Board({ x, y, w = 76 }: { x: number; y: number; w?: number }) {
  return (
    <G>
      <Rect x={x - w / 2} y={y - 5} width={w} height={10} rx={2} fill="#B07A3E" stroke={OUT} strokeWidth={2.5} />
      <Line x1={x - w / 2 + 8} y1={y} x2={x + w / 2 - 20} y2={y} stroke="#8A5A2A" strokeWidth={1.5} />
    </G>
  );
}

/** Foot pump: base, pedal hinged at the right, gauge hose out the bottom. pedal 0 = up, 1 = pressed. */
export function FootPump({ x, y, pedal }: { x: number; y: number; pedal: number }) {
  const a = -0.55 + pedal * 0.5;
  const hx = x + 22;
  const hy = y;
  const ex = hx - Math.cos(a) * 52;
  const ey = hy + Math.sin(a) * 52;
  return (
    <G>
      <Rect x={x - 36} y={y - 2} width={66} height={12} rx={4} fill="#3A4148" stroke={OUT} strokeWidth={2.5} />
      <Line x1={x - 8} y1={y} x2={x - 8} y2={ey + 4} stroke="#9AA6B2" strokeWidth={5} />
      <Line x1={hx} y1={hy} x2={ex} y2={ey} stroke={OUT} strokeWidth={12} strokeLinecap="round" />
      <Line x1={hx} y1={hy} x2={ex} y2={ey} stroke={colors.red} strokeWidth={7} strokeLinecap="round" />
      <Circle cx={hx} cy={hy} r={5} fill="#9AA6B2" stroke={OUT} strokeWidth={2} />
    </G>
  );
}

/** Torch knob: the handle the player drags to aim the beam. */
export function TorchKnob({ x, y, t }: { x: number; y: number; t: number }) {
  return (
    <G>
      <Circle cx={x} cy={y} r={20 + 2 * pulse(t)} fill="none" stroke={colors.gold} strokeWidth={2} opacity={0.6} />
      <Rect x={x - 7} y={y - 2} width={14} height={22} rx={3} fill="#3A4148" stroke={OUT} strokeWidth={2.5} />
      <Polygon points={`${x - 12},${y - 14} ${x + 12},${y - 14} ${x + 7},${y - 2} ${x - 7},${y - 2}`} fill={colors.gold} stroke={OUT} strokeWidth={2.5} />
    </G>
  );
}

/** Everything dark except a circle of torchlight. */
export function Darkness({ w, h, cx, cy, r }: { w: number; h: number; cx: number; cy: number; r: number }) {
  const d = `M0,0 H${w} V${h} H0 Z M${cx - r},${cy} a${r},${r} 0 1,0 ${2 * r},0 a${r},${r} 0 1,0 ${-2 * r},0 Z`;
  const d2 = `M0,0 H${w} V${h} H0 Z M${cx - r * 0.8},${cy} a${r * 0.8},${r * 0.8} 0 1,0 ${1.6 * r},0 a${r * 0.8},${r * 0.8} 0 1,0 ${-1.6 * r},0 Z`;
  return (
    <G>
      <Path d={d2} fill="#05070A" fillRule="evenodd" opacity={0.35} />
      <Path d={d} fill="#05070A" fillRule="evenodd" opacity={0.9} />
      <Circle cx={cx} cy={cy} r={r} fill="none" stroke="#FFE7A0" strokeWidth={2} opacity={0.25} />
    </G>
  );
}

/** Falling rain streaks. */
export function Rain({ w, h, t }: { w: number; h: number; t: number }) {
  return (
    <G opacity={0.45}>
      {Array.from({ length: 34 }, (_, i) => {
        const x0 = (i * 97.3) % (w + 60);
        const y0 = (((i * 53.7) % h) + t * 520) % (h + 40) - 20;
        return <Line key={i} x1={x0 - y0 * 0.18} y1={y0} x2={x0 - y0 * 0.18 - 5} y2={y0 + 22} stroke="#BFE3FF" strokeWidth={2} strokeLinecap="round" />;
      })}
    </G>
  );
}
