import { useEffect, useState, type ReactNode } from 'react';
import { Circle, G, Path, Rect, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';

/** All lesson visuals draw into a 200 x 150 viewBox and are pure functions of time `t` (seconds). */
export type VP = { t: number };
export type P = [number, number];

export const VW = 200;
export const VH = 150;
export const OUT = '#0C1014';
export const ST = { stroke: OUT, strokeWidth: 2.5, strokeLinejoin: 'round' as const };
export const STEEL = '#B8C2CC';
export const DARK = '#2A2F35';
export const ROPE = '#E9B44C';
export const ROPE_DARK = '#B07D22';
export const WOOD = '#B9783E';
export const WOOD_DARK = '#7A4A22';
export const MEAT = '#A8473A';
export const MEAT_IN = '#E06A6A';
export const SKY = '#9ED4F5';

/** Shared rAF clock, throttled to ~30fps. Restarts when the component remounts. */
export function useClock(fps = 30) {
  const [t, setT] = useState(0);
  useEffect(() => {
    let raf = 0;
    let start = -1;
    let last = 0;
    const tick = (now: number) => {
      if (start < 0) start = now;
      if (now - last >= 1000 / fps) {
        last = now;
        setT((now - start) / 1000);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [fps]);
  return t;
}

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
/** 0..1 progress of t between a and b. */
export const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const ease = (k: number) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
export const eseg = (t: number, a: number, b: number) => ease(seg(t, a, b));
/** Index of the active phase given phase end times (cumulative). */
export function phaseOf(t: number, ends: number[]) {
  for (let i = 0; i < ends.length; i++) if (t < ends[i]) return i;
  return ends.length - 1;
}
export const lerpColor = (a: string, b: string, k: number) => {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (s: number) => Math.round(lerp((pa >> s) & 255, (pb >> s) & 255, clamp(k)));
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
};

/** Catmull-Rom spline through waypoints, `n` samples per span. */
export function spline(p: P[], n = 8): P[] {
  const out: P[] = [];
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[i - 1] ?? p[i];
    const p1 = p[i];
    const p2 = p[i + 1];
    const p3 = p[i + 2] ?? p[i + 1];
    for (let k = 0; k < n; k++) {
      const s = k / n;
      const s2 = s * s;
      const s3 = s2 * s;
      const f = (j: 0 | 1) =>
        0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * s + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * s2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * s3);
      out.push([f(0), f(1)]);
    }
  }
  out.push(p[p.length - 1]);
  return out;
}

/** Slice samples [a, b], cut off at fractional sample index `upto`. */
export function slicePts(pts: P[], a: number, b: number, upto = Infinity): P[] {
  const end = Math.min(b, upto);
  if (end <= a) return [];
  const whole = Math.floor(end);
  const out = pts.slice(a, whole + 1);
  const frac = end - whole;
  if (frac > 0 && whole + 1 < pts.length) {
    const p = pts[whole];
    const q = pts[whole + 1];
    out.push([lerp(p[0], q[0], frac), lerp(p[1], q[1], frac)]);
  }
  return out;
}

/** Truncate a polyline to a fraction of its length. */
export function trimPts(pts: P[], frac: number): P[] {
  if (frac >= 1) return pts;
  if (frac <= 0 || pts.length < 2) return [];
  const lens = [0];
  for (let i = 1; i < pts.length; i++) lens.push(lens[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const target = lens[lens.length - 1] * frac;
  const out: P[] = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    if (lens[i] >= target) {
      const k = (target - lens[i - 1]) / (lens[i] - lens[i - 1] || 1);
      out.push([lerp(pts[i - 1][0], pts[i][0], k), lerp(pts[i - 1][1], pts[i][1], k)]);
      break;
    }
    out.push(pts[i]);
  }
  return out;
}

export const toD = (pts: P[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');

/** Thick rope: dark outline, body, twist stripes and highlight. Butt caps so segments join seamlessly. */
export function Rope({ pts, color = ROPE, shade = ROPE_DARK, w = 8, startCap, endCap }: { pts: P[]; color?: string; shade?: string; w?: number; startCap?: boolean; endCap?: boolean }) {
  if (pts.length < 2) return null;
  const d = toD(pts);
  const a = pts[0];
  const b = pts[pts.length - 1];
  return (
    <G>
      <Path d={d} stroke={OUT} strokeWidth={w + 4.5} fill="none" strokeLinejoin="round" />
      {startCap && <Circle cx={a[0]} cy={a[1]} r={(w + 4.5) / 2} fill={OUT} />}
      {endCap && <Circle cx={b[0]} cy={b[1]} r={(w + 4.5) / 2} fill={OUT} />}
      <Path d={d} stroke={color} strokeWidth={w} fill="none" strokeLinejoin="round" />
      {startCap && <Circle cx={a[0]} cy={a[1]} r={w / 2} fill={color} />}
      {endCap && <Circle cx={b[0]} cy={b[1]} r={w / 2} fill={color} />}
      <Path d={d} stroke={shade} strokeWidth={w * 0.55} strokeDasharray="2.5 4" fill="none" strokeLinejoin="round" />
      <Path d={d} stroke="rgba(255,255,255,0.4)" strokeWidth={w * 0.22} fill="none" strokeLinejoin="round" transform="translate(-0.8,-1.2)" />
    </G>
  );
}

/** A small label pill. */
export function Lbl({ x, y, text, color = colors.text, bg = 'rgba(12,16,20,0.82)', size = 8, anchor = 'middle' }: { x: number; y: number; text: string; color?: string; bg?: string; size?: number; anchor?: 'start' | 'middle' | 'end' }) {
  const w = text.length * size * 0.66 + 8;
  const h = size + 6;
  const x0 = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
  return (
    <G>
      <Rect x={x0} y={y - h / 2} width={w} height={h} rx={h / 2} fill={bg} />
      <SvgText x={x0 + w / 2} y={y + size * 0.36} fontSize={size} fontFamily={fonts.heavy} fontWeight="800" fill={color} textAnchor="middle">
        {text}
      </SvgText>
    </G>
  );
}

/** Plain text, no pill. */
export function Txt({ x, y, text, color = colors.text, size = 8, anchor = 'middle', family = fonts.heavy }: { x: number; y: number; text: string; color?: string; size?: number; anchor?: 'start' | 'middle' | 'end'; family?: string }) {
  return (
    <SvgText x={x} y={y} fontSize={size} fontFamily={family} fontWeight="800" fill={color} textAnchor={anchor}>
      {text}
    </SvgText>
  );
}

/** Row or column of numbered step chips; `active` is highlighted, earlier ones are done. */
export function Steps({ labels, active, x, y, vertical, color = colors.green, w = 36 }: { labels: string[]; active: number; x: number; y: number; vertical?: boolean; color?: string; w?: number }) {
  return (
    <G>
      {labels.map((l, i) => {
        const cx = vertical ? x : x + i * (w + 3);
        const cy = vertical ? y + i * 19 : y;
        const on = i === active;
        const done = i < active;
        return (
          <G key={i}>
            <Rect x={cx} y={cy} width={w} height={15} rx={7.5} fill={on ? color : done ? '#2E3944' : '#1B2229'} stroke={on ? OUT : '#3C4A57'} strokeWidth={1.5} />
            <SvgText x={cx + w / 2} y={cy + 10.5} fontSize={7.5} fontFamily={fonts.heavy} fontWeight="800" fill={on ? OUT : done ? colors.textDim : colors.textMute} textAnchor="middle">
              {`${i + 1} ${l}`}
            </SvgText>
          </G>
        );
      })}
    </G>
  );
}

export function Check({ x, y, r = 8, on = true }: { x: number; y: number; r?: number; on?: boolean }) {
  if (!on) return null;
  return (
    <G>
      <Circle cx={x} cy={y} r={r} fill={colors.green} {...ST} strokeWidth={2} />
      <Path d={`M${x - r * 0.45} ${y} l${r * 0.3} ${r * 0.35} l${r * 0.55} ${-r * 0.65}`} stroke={OUT} strokeWidth={2.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </G>
  );
}

export function Cross({ x, y, r = 8, on = true }: { x: number; y: number; r?: number; on?: boolean }) {
  if (!on) return null;
  const k = r * 0.4;
  return (
    <G>
      <Circle cx={x} cy={y} r={r} fill={colors.red} {...ST} strokeWidth={2} />
      <Path d={`M${x - k} ${y - k} L${x + k} ${y + k} M${x + k} ${y - k} L${x - k} ${y + k}`} stroke="#FFFFFF" strokeWidth={2.2} strokeLinecap="round" />
    </G>
  );
}

/** Flickering flame, base centred at (x, y). */
export function Flame({ x, y, s = 1, t, phase = 0 }: { x: number; y: number; s?: number; t: number; phase?: number }) {
  if (s <= 0.02) return null;
  const f = 1 + Math.sin(t * 13 + phase) * 0.08 + Math.sin(t * 7.3 + phase * 2) * 0.06;
  const h = 26 * s * f;
  const w = 11 * s;
  const lean = Math.sin(t * 5 + phase) * 2.5 * s;
  const outer = `M${x - w} ${y} Q${x - w * 1.1} ${y - h * 0.5} ${x + lean} ${y - h} Q${x + w * 1.1} ${y - h * 0.5} ${x + w} ${y} Z`;
  const inner = `M${x - w * 0.5} ${y} Q${x - w * 0.6} ${y - h * 0.35} ${x + lean * 0.6} ${y - h * 0.62} Q${x + w * 0.6} ${y - h * 0.35} ${x + w * 0.5} ${y} Z`;
  return (
    <G>
      <Path d={outer} fill={colors.orange} {...ST} strokeWidth={2} />
      <Path d={inner} fill={colors.gold} />
    </G>
  );
}

/** Round gauge (tach / thermometer dial). `v` 0..1 maps to -120..120 degrees. */
export function Dial({ cx, cy, r, v, bands = [], label, value, ticks = 8 }: { cx: number; cy: number; r: number; v: number; bands?: { a: number; b: number; color: string }[]; label?: string; value?: string; ticks?: number }) {
  const ang = (k: number) => ((-210 + 240 * k) * Math.PI) / 180;
  const pt = (k: number, rr: number): P => [cx + Math.cos(ang(k)) * rr, cy + Math.sin(ang(k)) * rr];
  const arc = (a: number, b: number, rr: number) => {
    const p = pt(a, rr);
    const q = pt(b, rr);
    const large = (b - a) * 240 > 180 ? 1 : 0;
    return `M${p[0]} ${p[1]} A${rr} ${rr} 0 ${large} 1 ${q[0]} ${q[1]}`;
  };
  const n = pt(clamp(v), r * 0.78);
  return (
    <G>
      <Circle cx={cx} cy={cy} r={r} fill="#1B2229" {...ST} />
      {bands.map((b, i) => (
        <Path key={i} d={arc(b.a, b.b, r * 0.8)} stroke={b.color} strokeWidth={r * 0.16} fill="none" />
      ))}
      {Array.from({ length: ticks + 1 }, (_, i) => {
        const p = pt(i / ticks, r * 0.9);
        const q = pt(i / ticks, r * 0.98);
        return <Path key={i} d={`M${p[0]} ${p[1]} L${q[0]} ${q[1]}`} stroke={colors.textDim} strokeWidth={1.2} />;
      })}
      <Path d={`M${cx} ${cy} L${n[0]} ${n[1]}`} stroke={colors.red} strokeWidth={2.6} strokeLinecap="round" />
      <Circle cx={cx} cy={cy} r={r * 0.12} fill={STEEL} stroke={OUT} strokeWidth={1.5} />
      {value ? <Txt x={cx} y={cy + r * 0.55} text={value} size={r * 0.3} /> : null}
      {label ? <Txt x={cx} y={cy + r + 9} text={label} size={7} color={colors.textDim} /> : null}
    </G>
  );
}

/** Vertical bar thermometer with coloured fill. */
export function Thermo({ x, y, h, v, color = colors.red }: { x: number; y: number; h: number; v: number; color?: string }) {
  const fh = (h - 8) * clamp(v);
  return (
    <G>
      <Rect x={x - 5} y={y} width={10} height={h} rx={5} fill="#1B2229" {...ST} strokeWidth={2} />
      <Rect x={x - 2.5} y={y + h - 4 - fh} width={5} height={fh} rx={2.5} fill={color} />
      <Circle cx={x} cy={y + h + 4} r={7} fill={color} {...ST} strokeWidth={2} />
    </G>
  );
}

/** Pedal seen from the side: pivot at top, pad swings by `press` 0..1. */
export function Pedal({ x, y, press, color = STEEL, label }: { x: number; y: number; press: number; color?: string; label?: string }) {
  const a = (-10 + press * 32) * (Math.PI / 180);
  const L = 44;
  const px = x + Math.sin(a) * L;
  const py = y + Math.cos(a) * L;
  return (
    <G>
      <Path d={`M${x} ${y} L${px} ${py}`} stroke={OUT} strokeWidth={7} strokeLinecap="round" />
      <Path d={`M${x} ${y} L${px} ${py}`} stroke={'#5D6B78'} strokeWidth={3.5} strokeLinecap="round" />
      <Rect x={px - 9} y={py - 4} width={18} height={9} rx={3} fill={color} {...ST} strokeWidth={2} transform={`rotate(${-a * 57.3} ${px} ${py})`} />
      <Circle cx={x} cy={y} r={3.5} fill={STEEL} stroke={OUT} strokeWidth={1.5} />
      {label ? <Txt x={x + 6} y={y + L + 22} text={label} size={7} color={colors.textDim} /> : null}
    </G>
  );
}

/** Small side-view hatchback, wheels at y=0 baseline offset; origin at rear-bottom. */
export function MiniCar({ x, y, s = 1, color = colors.orange, rot = 0, wheelRot = 0 }: { x: number; y: number; s?: number; color?: string; rot?: number; wheelRot?: number }) {
  return (
    <G transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      <Path d="M0 -8 L0 -20 Q0 -25 6 -26 L16 -28 L24 -38 Q26 -40 30 -40 L46 -40 Q50 -40 52 -37 L58 -28 Q66 -27 66 -20 L66 -8 Z" fill={color} {...ST} />
      <Path d="M27 -36 L36 -36 L36 -28 L21 -28 Z" fill={SKY} stroke={OUT} strokeWidth={1.8} />
      <Path d="M39 -36 L47 -36 Q49 -36 50 -34 L54 -28 L39 -28 Z" fill={SKY} stroke={OUT} strokeWidth={1.8} />
      <Rect x={61} y={-24} width={5} height={4} rx={1} fill="#FFE9A8" stroke={OUT} strokeWidth={1.2} />
      {[14, 52].map((cx) => (
        <G key={cx} transform={`rotate(${wheelRot} ${cx} -8)`}>
          <Circle cx={cx} cy={-8} r={8} fill={DARK} {...ST} strokeWidth={2} />
          <Circle cx={cx} cy={-8} r={3.4} fill={STEEL} stroke={OUT} strokeWidth={1.2} />
          <Path d={`M${cx} -14 v3`} stroke={STEEL} strokeWidth={1.5} />
        </G>
      ))}
    </G>
  );
}

/** Steak seen from the side or top, centred at (x, y). `sear` 0..1 browns the surface. */
export function Steak({ x, y, w = 40, h = 14, sear = 0, fat = true, rot = 0 }: { x: number; y: number; w?: number; h?: number; sear?: number; fat?: boolean; rot?: number }) {
  const c = lerpColor('#C9564A', '#6E3A22', sear);
  return (
    <G transform={`rotate(${rot} ${x} ${y})`}>
      <Rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={h * 0.45} fill={c} {...ST} strokeWidth={2} />
      {fat && <Path d={`M${x - w / 2 + 4} ${y - h / 2 + 2.5} Q${x} ${y - h / 2 - 0.5} ${x + w / 2 - 4} ${y - h / 2 + 2.5}`} stroke="#F2E2C8" strokeWidth={2.4} fill="none" strokeLinecap="round" />}
      {sear > 0.4 && <Path d={`M${x - w * 0.25} ${y + h / 2 - 1} l3 -3 M${x} ${y + h / 2 - 1} l3 -3 M${x + w * 0.25} ${y + h / 2 - 1} l3 -3`} stroke="#3A1D10" strokeWidth={1.6} strokeLinecap="round" />}
    </G>
  );
}

/** Grill body cross-section: bowl from x0..x1 with grate at gy; coals on the left half when `zones`. */
export function GrillBody({ t, x0 = 30, x1 = 170, gy = 88, zones = true, heat = 1, flare = 0 }: { t: number; x0?: number; x1?: number; gy?: number; zones?: boolean; heat?: number; flare?: number }) {
  const mid = (x0 + x1) / 2;
  const coalEnd = zones ? mid : x1 - 10;
  const coals: ReactNode[] = [];
  for (let x = x0 + 16, i = 0; x < coalEnd - 4; x += 11, i++) {
    const glow = 0.55 + 0.45 * Math.sin(t * 3 + i * 1.7);
    coals.push(<Circle key={`c${i}`} cx={x} cy={gy + 22 - (i % 2) * 4} r={6} fill={lerpColor('#5A2A1A', '#FF7A1A', glow * heat)} stroke={OUT} strokeWidth={1.5} />);
  }
  return (
    <G>
      <Path d={`M${x0} ${gy} Q${x0 + 4} ${gy + 44} ${mid} ${gy + 46} Q${x1 - 4} ${gy + 44} ${x1} ${gy} Z`} fill="#2A2F35" {...ST} />
      <Path d={`M${mid - 20} ${gy + 45} l-8 14 M${mid + 20} ${gy + 45} l8 14`} stroke={OUT} strokeWidth={4} strokeLinecap="round" />
      {coals}
      {heat > 0.3 && zones && [0, 1, 2].map((i) => {
        const k = (t * 0.9 + i / 3) % 1;
        return <Path key={`h${i}`} d={`M${x0 + 24 + i * 18} ${gy + 10 - k * 18} q4 -4 0 -8 q-4 -4 0 -8`} stroke={`rgba(255,122,26,${(1 - k) * 0.7})`} strokeWidth={2} fill="none" />;
      })}
      {flare > 0 && [0, 1, 2, 3].map((i) => <Flame key={`f${i}`} x={x0 + 26 + i * 14} y={gy + 6} s={flare * (0.8 + 0.3 * Math.sin(t * 9 + i))} t={t} phase={i * 1.3} />)}
      <Path d={`M${x0 - 4} ${gy} L${x1 + 4} ${gy}`} stroke={OUT} strokeWidth={5} strokeLinecap="round" />
      <Path d={`M${x0 - 3} ${gy} L${x1 + 3} ${gy}`} stroke={STEEL} strokeWidth={2.2} strokeDasharray="6 3" />
    </G>
  );
}

export function Ground({ y = 132, color = '#2E3944' }: { y?: number; color?: string }) {
  return <Rect x={0} y={y} width={VW} height={VH - y} fill={color} />;
}

/** Arrow from (x1,y1) to (x2,y2). */
export function Arrow({ x1, y1, x2, y2, color = colors.gold, w = 3 }: { x1: number; y1: number; x2: number; y2: number; color?: string; w?: number }) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const h = 6 + w;
  const p1: P = [x2 - Math.cos(a - 0.5) * h, y2 - Math.sin(a - 0.5) * h];
  const p2: P = [x2 - Math.cos(a + 0.5) * h, y2 - Math.sin(a + 0.5) * h];
  return (
    <G>
      <Path d={`M${x1} ${y1} L${x2} ${y2}`} stroke={OUT} strokeWidth={w + 3} strokeLinecap="round" />
      <Path d={`M${p1[0]} ${p1[1]} L${x2} ${y2} L${p2[0]} ${p2[1]} Z`} fill={color} stroke={OUT} strokeWidth={1.5} strokeLinejoin="round" />
      <Path d={`M${x1} ${y1} L${x2 - Math.cos(a) * h * 0.6} ${y2 - Math.sin(a) * h * 0.6}`} stroke={color} strokeWidth={w} strokeLinecap="round" />
    </G>
  );
}

/** Curved rotation arrow around (cx,cy). dir -1 = counter-clockwise. */
export function SpinArrow({ cx, cy, r, from, sweep, color = colors.gold }: { cx: number; cy: number; r: number; from: number; sweep: number; color?: string }) {
  const a0 = (from * Math.PI) / 180;
  const a1 = ((from + sweep) * Math.PI) / 180;
  const p: P = [cx + Math.cos(a0) * r, cy + Math.sin(a0) * r];
  const q: P = [cx + Math.cos(a1) * r, cy + Math.sin(a1) * r];
  const large = Math.abs(sweep) > 180 ? 1 : 0;
  const sw = sweep > 0 ? 1 : 0;
  const tang = a1 + (sweep > 0 ? Math.PI / 2 : -Math.PI / 2);
  const h = 7;
  const t1: P = [q[0] - Math.cos(tang - 0.55) * h, q[1] - Math.sin(tang - 0.55) * h];
  const t2: P = [q[0] - Math.cos(tang + 0.55) * h, q[1] - Math.sin(tang + 0.55) * h];
  const d = `M${p[0]} ${p[1]} A${r} ${r} 0 ${large} ${sw} ${q[0]} ${q[1]}`;
  return (
    <G>
      <Path d={d} stroke={OUT} strokeWidth={6} fill="none" strokeLinecap="round" />
      <Path d={d} stroke={color} strokeWidth={3} fill="none" strokeLinecap="round" />
      <Path d={`M${t1[0]} ${t1[1]} L${q[0]} ${q[1]} L${t2[0]} ${t2[1]} Z`} fill={color} stroke={OUT} strokeWidth={1.5} strokeLinejoin="round" />
    </G>
  );
}

export function Panel({ x, y, w, h, fill = '#1B2229' }: { x: number; y: number; w: number; h: number; fill?: string }) {
  return <Rect x={x} y={y} width={w} height={h} rx={10} fill={fill} stroke="#2E3944" strokeWidth={2} />;
}
