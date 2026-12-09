import { G, Circle, Ellipse, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import { Track } from '../shared/path';
import type { Pt } from '../shared/scene';
import { CUT, DONE_AT, GRATE, HINGE_Y, HOT_X, OPEN_Y, OVER_AT, RY, SHUT_Y, type Flare, type Item, type Puff, type ToolId } from './flareSim';

export const OUT = '#0C1014';

function hex(c: string) {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function mix(a: string, b: string, t: number) {
  const k = Math.max(0, Math.min(1, t));
  const A = hex(a);
  const B = hex(b);
  const c = A.map((v, i) => Math.round(v + (B[i] - v) * k));
  return `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}
const poly = (pts: Pt[]) => `M${pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' L')} Z`;

/** smooth closed outline through points (quadratic midpoints) */
function blob(pts: Pt[]) {
  const n = pts.length;
  const mid = (a: Pt, b: Pt) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  const m0 = mid(pts[n - 1], pts[0]);
  let d = `M${m0.x.toFixed(1)},${m0.y.toFixed(1)}`;
  for (let i = 0; i < n; i++) {
    const m = mid(pts[i], pts[(i + 1) % n]);
    d += ` Q${pts[i].x.toFixed(1)},${pts[i].y.toFixed(1)} ${m.x.toFixed(1)},${m.y.toFixed(1)}`;
  }
  return d + ' Z';
}

// ---------- food ----------

const RAW: Record<Item['food'], [string, string]> = {
  patty: ['#B8505C', '#7A4A30'],
  chop: ['#E9A69C', '#C9925E'],
  thigh: ['#EED2BC', '#D99A3E'],
  sausage: ['#E39C94', '#A8602C'],
};
const CHOP = 'M -28 -4 C -31 10 -14 20 4 19 C 22 18 31 9 28 -4 C 20 -10 12 -12 0 -12 C -12 -12 -21 -10 -28 -4 Z';
const THIGH = 'M -26 -2 C -28 -14 -10 -19 4 -17 C 14 -18 21 -12 21 -2 C 21 9 13 17 -2 17 C -16 19 -25 10 -26 -2 Z';
const BLOTS: [number, number, number][] = [
  [-12, -2, 7],
  [8, 4, 8],
  [14, -6, 5],
  [-4, 8, 6],
  [-18, 6, 4],
];

function foodColor(it: Item) {
  const [raw, done] = RAW[it.food];
  const c = mix(raw, done, Math.min(1, it.cook));
  return it.cook > 1 ? mix(c, '#4A2A18', ((it.cook - 1) / (OVER_AT - 1)) * 0.6) : c;
}

/** One piece of food, drawn at its world position. `lift` = in the hand. */
export function FoodArt({ it, sc, lift }: { it: Item; sc: number; lift: boolean }) {
  const col = foodColor(it);
  const side = mix(col, '#2A140C', 0.35);
  const cut = it.food === 'thigh' ? CUT.thigh : CUT.chop;
  const fatCol = it.food === 'thigh' ? mix('#F2DCC6', '#DDA048', Math.min(1, it.cook)) : mix('#F4E8D2', '#E6B870', Math.min(1, it.cook));
  const showFat = it.trim && it.cutAnim < 1;
  const fatOff = it.cutAnim > 0 ? { x: cut.away.x * it.cutAnim * 26, y: cut.away.y * it.cutAnim * 26 } : { x: 0, y: 0 };
  const marks = Math.min(0.55, it.cook * 0.6);
  let body;
  if (it.food === 'patty') {
    body = (
      <G>
        <Ellipse cx={0} cy={5} rx={27} ry={17} fill={side} stroke={OUT} strokeWidth={2.5} />
        <Ellipse cx={0} cy={0} rx={27} ry={17} fill={col} stroke={OUT} strokeWidth={2.5} />
      </G>
    );
  } else if (it.food === 'sausage') {
    body = (
      <G>
        <Rect x={-31} y={-8} width={62} height={22} rx={11} fill={side} stroke={OUT} strokeWidth={2.5} />
        <Rect x={-31} y={-12} width={62} height={22} rx={11} fill={col} stroke={OUT} strokeWidth={2.5} />
        <Rect x={-22} y={-8} width={40} height={3} rx={1.5} fill="#FFFFFF" opacity={0.3} />
      </G>
    );
  } else {
    const d = it.food === 'chop' ? CHOP : THIGH;
    body = (
      <G>
        <Path d={d} fill={side} stroke={OUT} strokeWidth={2.5} transform="translate(0 4)" />
        <Path d={d} fill={col} stroke={OUT} strokeWidth={2.5} />
        {it.food === 'chop' && <Ellipse cx={-16} cy={4} rx={5} ry={4} fill="#F4EBDD" stroke={OUT} strokeWidth={1.5} />}
        {it.food === 'thigh' && <Path d="M -14 -6 Q -4 -11 8 -8" stroke="#FFFFFF" strokeWidth={2.5} opacity={0.35} fill="none" strokeLinecap="round" />}
      </G>
    );
  }
  return (
    <G transform={`translate(${it.x.toFixed(1)} ${it.y.toFixed(1)}) scale(${sc})`}>
      <Ellipse cx={lift ? 6 : 0} cy={lift ? 26 : 18} rx={lift ? 30 : 32} ry={lift ? 8 : 9} fill={OUT} opacity={lift ? 0.22 : 0.35} />
      <G transform={lift ? 'translate(0 -6)' : undefined}>
        {showFat && (
          <G opacity={1 - it.cutAnim} transform={`translate(${fatOff.x} ${fatOff.y})`}>
            <Path d={blob(cut.fat)} fill={fatCol} stroke={OUT} strokeWidth={2.5} />
          </G>
        )}
        {body}
        {marks > 0.02 &&
          [-14, -2, 10].map((m) => <Line key={m} x1={m - 5} y1={-9} x2={m + 5} y2={9} stroke="#2A140C" strokeWidth={3.5} strokeLinecap="round" opacity={marks} />)}
        {it.char > 0.05 && BLOTS.map(([x, y, r], i) => <Circle key={i} cx={x} cy={y} r={r * (0.5 + it.char * 0.6)} fill="#140C08" opacity={Math.min(0.9, it.char * (0.7 + i * 0.06))} />)}
        {it.wet > 0.02 && (
          <G opacity={it.wet}>
            <Ellipse cx={0} cy={0} rx={24} ry={13} fill="#8A2416" opacity={0.6} />
            <Circle cx={-8} cy={-3} r={2.5} fill="#E25A3A" />
            <Circle cx={10} cy={4} r={2} fill="#E25A3A" />
            <Circle cx={2} cy={-6} r={1.6} fill="#F5D07A" />
            <Path d="M 18 10 q 2 6 0 9" stroke="#8A2416" strokeWidth={3} strokeLinecap="round" />
          </G>
        )}
        {it.oil > 0.02 && <Ellipse cx={-6} cy={-5} rx={12} ry={4} fill="#FFF6C8" opacity={0.15 + it.oil * 0.45} />}
      </G>
    </G>
  );
}

/** knife line over a trimmable piece: dashed where still to cut, dark where cut */
export function CutGuide({ it, sc, t, guides }: { it: Item; sc: number; t: number; guides: boolean }) {
  if (!it.trim || it.cut.every((c) => c)) return null;
  const c = it.food === 'thigh' ? CUT.thigh : CUT.chop;
  const tr = new Track(c.line);
  const n = it.cut.length;
  return (
    <G transform={`translate(${it.x.toFixed(1)} ${it.y.toFixed(1)}) scale(${sc})`}>
      {it.cut.map((done, i) => {
        const a = tr.at((tr.len * i) / n);
        const b = tr.at((tr.len * (i + 1)) / n);
        return done ? (
          <Line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#7A1E1E" strokeWidth={3} strokeLinecap="round" />
        ) : guides ? (
          <Line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#FFFFFF" strokeWidth={2.5} strokeDasharray="3 3" strokeDashoffset={-((t * 12) % 6)} opacity={0.95} />
        ) : null;
      })}
    </G>
  );
}

/** doneness ring on a piece: fills orange, green once done, red if dried out */
export function CookBar({ it, sc }: { it: Item; sc: number }) {
  const cx = it.x + 24 * sc;
  const cy = it.y - 16 * sc;
  const r = 8;
  const done = it.cook >= DONE_AT;
  const f = done ? Math.min(1, (it.cook - DONE_AT) / (OVER_AT - DONE_AT)) : Math.min(1, it.cook / DONE_AT);
  const col = it.over ? colors.red : done ? colors.green : colors.orange;
  const a = -Math.PI / 2 + f * Math.PI * 2 * 0.999;
  const arc = `M${cx},${cy - r} A${r},${r} 0 ${f > 0.5 ? 1 : 0} 1 ${(cx + Math.cos(a) * r).toFixed(2)},${(cy + Math.sin(a) * r).toFixed(2)}`;
  return (
    <G>
      <Circle cx={cx} cy={cy} r={r + 3} fill={OUT} />
      <Circle cx={cx} cy={cy} r={r} fill="none" stroke={done ? '#2E4A1A' : '#3A2A1A'} strokeWidth={4} />
      {done && !it.over ? (
        <G>
          <Circle cx={cx} cy={cy} r={r} fill="none" stroke={colors.green} strokeWidth={4} />
          {f > 0.02 && <Path d={arc} stroke="#E0A030" strokeWidth={4} fill="none" />}
          <Path d={`M${cx - 3.5},${cy} l2.5,2.8 l4.5,-5.5`} stroke="#FFFFFF" strokeWidth={2.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </G>
      ) : (
        f > 0.02 && <Path d={arc} stroke={col} strokeWidth={4} fill="none" />
      )}
    </G>
  );
}

// ---------- fire ----------

function tongue(x: number, y: number, w: number, h: number) {
  return `M${x - w},${y} C${x - w},${y - h * 0.45} ${x - w * 0.25},${y - h * 0.7} ${x},${y - h} C${x + w * 0.25},${y - h * 0.7} ${x + w},${y - h * 0.45} ${x + w},${y} Z`;
}

export function FlameArt({ x, y, k, t, seed, s = 1 }: { x: number; y: number; k: number; t: number; seed: number; s?: number }) {
  const kk = Math.min(1.4, k);
  const op = Math.min(1, kk * 1.6);
  const parts = [-1, 0, 1].map((j) => {
    const h = (16 + 34 * kk) * s * (1 + 0.16 * Math.sin(t * 13 + seed + j * 2.1)) * (j === 0 ? 1 : 0.72);
    const w = (7 + 5 * kk) * s;
    return { x: x + j * w * 1.1 + Math.sin(t * 7 + seed * 3 + j) * 1.5, h, w };
  });
  return (
    <G opacity={op}>
      <Ellipse cx={x} cy={y - 4} rx={30 * s * Math.max(0.5, kk)} ry={12 * s} fill="#FF7A1A" opacity={0.25} />
      {parts.map((p, i) => (
        <Path key={`o${i}`} d={tongue(p.x, y, p.w, p.h)} fill="#E8402E" stroke={OUT} strokeWidth={2} />
      ))}
      {parts.map((p, i) => (
        <Path key={`m${i}`} d={tongue(p.x, y, p.w * 0.66, p.h * 0.72)} fill="#FF8A1A" />
      ))}
      {parts.map((p, i) => (
        <Path key={`i${i}`} d={tongue(p.x, y, p.w * 0.36, p.h * 0.42)} fill="#FFD84A" />
      ))}
    </G>
  );
}

export function Flares({ flares, t, sc }: { flares: Flare[]; t: number; sc: number }) {
  return (
    <G>
      {flares.map((f, i) => (
        <FlameArt key={i} x={f.x} y={f.y + RY * sc * 0.7} k={f.k} t={t} seed={f.seed} s={Math.max(0.8, sc)} />
      ))}
    </G>
  );
}

const GF_SPOTS = [
  [70, 252],
  [112, 246],
  [156, 252],
  [88, 300],
  [134, 306],
  [178, 298],
  [64, 330],
  [112, 334],
  [160, 332],
];
export function GreaseFire({ gf, t }: { gf: number; t: number }) {
  if (gf <= 0.01) return null;
  return (
    <G>
      <Rect x={GRATE.x0} y={GRATE.y0} width={HOT_X - GRATE.x0} height={GRATE.y1 - GRATE.y0} fill="#FF5A1A" opacity={0.18 * Math.min(1, gf)} />
      {GF_SPOTS.map(([x, y], i) => (
        <FlameArt key={i} x={x} y={y} k={gf * (0.75 + 0.25 * Math.sin(i * 1.7))} t={t} seed={i * 1.3} s={1.1} />
      ))}
    </G>
  );
}

export function Puffs({ puffs }: { puffs: Puff[] }) {
  return (
    <G>
      {puffs.map((p, i) => {
        const a = p.life / p.max;
        if (p.kind === 'grease') return <Circle key={i} cx={p.x} cy={p.y} r={2.4} fill="#7A5220" opacity={a} />;
        if (p.kind === 'ash') return <Circle key={i} cx={p.x} cy={p.y} r={2 + (1 - a) * 2} fill="#5A5A5A" opacity={a * 0.9} />;
        const r = 6 + (1 - a) * 18;
        const fill = p.kind === 'steam' ? '#F2F6FA' : p.kind === 'dark' ? '#2E2A28' : '#9AA6B2';
        return <Circle key={i} cx={p.x} cy={p.y} r={r} fill={fill} opacity={a * (p.kind === 'steam' ? 0.55 : 0.4)} />;
      })}
    </G>
  );
}

// ---------- grill ----------

/** firebox, coals/burner, grate (drawn under the food) */
export function GrillBox({ heat, gas, grime, guides, t }: { heat: number; gas: boolean; grime: number[]; guides: boolean; t: number }) {
  const glow = mix('#3A2A22', '#FF7A1A', heat);
  const coals: [number, number, number][] = [];
  for (let i = 0; i < 26; i++) {
    const x = GRATE.x0 + 10 + ((i * 37) % 130);
    const y = GRATE.y0 + 12 + ((i * 53) % 110);
    coals.push([x, y, 7 + ((i * 13) % 5)]);
  }
  const bars = [];
  for (let y = GRATE.y0 + 6; y < GRATE.y1; y += 12) bars.push(y);
  return (
    <G>
      {/* firebox */}
      <Path d={`M40,${HINGE_Y} L360,${HINGE_Y} L356,${GRATE.y1 + 6} L44,${GRATE.y1 + 6} Z`} fill="#101215" stroke={OUT} strokeWidth={3} />
      {gas ? (
        <G>
          {[GRATE.y0 + 30, GRATE.y0 + 66, GRATE.y0 + 102].map((y) => (
            <G key={y}>
              <Rect x={GRATE.x0 + 6} y={y - 4} width={HOT_X - GRATE.x0 - 14} height={8} rx={4} fill="#4A525C" stroke={OUT} strokeWidth={2} />
              {heat > 0.03 &&
                Array.from({ length: 9 }, (_, i) => (
                  <Path
                    key={i}
                    d={tongue(GRATE.x0 + 14 + i * 15, y - 3, 3.2, (6 + 6 * heat) * (1 + 0.15 * Math.sin(t * 15 + i)))}
                    fill="#4AA8FF"
                    opacity={0.35 + 0.6 * heat}
                  />
                ))}
            </G>
          ))}
          {[GRATE.y0 + 48, GRATE.y0 + 84].map((y) => (
            <Rect key={y} x={HOT_X + 8} y={y - 4} width={GRATE.x1 - HOT_X - 14} height={8} rx={4} fill="#3A424C" stroke={OUT} strokeWidth={2} />
          ))}
        </G>
      ) : (
        <G>
          <Ellipse cx={(GRATE.x0 + HOT_X) / 2} cy={(GRATE.y0 + GRATE.y1) / 2} rx={80} ry={62} fill="#FF7A1A" opacity={0.18 * heat} />
          {coals.map(([x, y, r], i) => (
            <G key={i}>
              <Circle cx={x} cy={y} r={r} fill="#2A2422" stroke={OUT} strokeWidth={1.5} />
              <Circle cx={x - 1} cy={y - 1} r={r * 0.6} fill={glow} opacity={0.6 + 0.4 * heat * (0.8 + 0.2 * Math.sin(t * 2 + i))} />
            </G>
          ))}
          {[0, 1, 2, 3].map((i) => (
            <Circle key={i} cx={HOT_X + 40 + i * 34} cy={GRATE.y0 + 40 + ((i * 29) % 60)} r={6} fill="#4A4644" opacity={0.6} />
          ))}
        </G>
      )}
      {/* grime on the bars */}
      {grime.map((g, i) =>
        g > 0.02 ? (
          <G key={i} opacity={Math.min(1, g * 1.2)}>
            <Rect x={GRATE.x0 + (i % 6) * 50 + 4} y={GRATE.y0 + Math.floor(i / 6) * 61 + 6} width={42} height={52} rx={10} fill="#3A2412" opacity={0.75} />
            <Circle cx={GRATE.x0 + (i % 6) * 50 + 16} cy={GRATE.y0 + Math.floor(i / 6) * 61 + 22} r={6} fill="#1A0E06" />
            <Circle cx={GRATE.x0 + (i % 6) * 50 + 32} cy={GRATE.y0 + Math.floor(i / 6) * 61 + 40} r={5} fill="#1A0E06" />
          </G>
        ) : null,
      )}
      {/* grate */}
      {bars.map((y) => (
        <G key={y}>
          <Line x1={GRATE.x0} y1={y} x2={GRATE.x1} y2={y} stroke={OUT} strokeWidth={5} />
          <Line x1={GRATE.x0} y1={y} x2={GRATE.x1} y2={y} stroke="#7A8590" strokeWidth={2.2} />
        </G>
      ))}
      <Rect x={GRATE.x0} y={GRATE.y0} width={GRATE.x1 - GRATE.x0} height={GRATE.y1 - GRATE.y0} fill="none" stroke={OUT} strokeWidth={4} rx={4} />
      {guides && <Line x1={HOT_X} y1={GRATE.y0 + 4} x2={HOT_X} y2={GRATE.y1 - 4} stroke="#FFFFFF" strokeWidth={2} strokeDasharray="6 6" opacity={0.35} />}
    </G>
  );
}

/** bowl front, air control, grease drawer, legs, bin */
export function GrillFront({
  air,
  gas,
  trayDx,
  tilt,
  grease,
  trayActive,
  airActive,
  pulse,
  vent,
  knob,
  tray,
  bin,
  guides,
}: {
  guides: boolean;
  air: number;
  gas: boolean;
  trayDx: number;
  tilt: number;
  grease: number;
  trayActive: boolean;
  airActive: boolean;
  pulse: number;
  vent: { x0: number; x1: number; y: number };
  knob: { x: number; y: number; r: number };
  tray: { x: number; y: number; w: number; h: number };
  bin: { x: number; y: number; w: number; h: number };
}) {
  const tx = tray.x + trayDx;
  const kx = vent.x0 + (vent.x1 - vent.x0) * air;
  const ka = (-135 + 270 * air) * (Math.PI / 180);
  return (
    <G>
      {/* legs */}
      {[78, 322].map((x) => (
        <G key={x}>
          <Rect x={x - 5} y={400} width={10} height={92} fill="#3A424C" stroke={OUT} strokeWidth={2.5} />
          <Circle cx={x} cy={494} r={7} fill="#1A1E23" stroke={OUT} strokeWidth={2.5} />
        </G>
      ))}
      {/* bin */}
      <G>
        <Path d={`M${bin.x},${bin.y} L${bin.x + bin.w},${bin.y} L${bin.x + bin.w - 6},${bin.y + bin.h} L${bin.x + 6},${bin.y + bin.h} Z`} fill="#4A5560" stroke={OUT} strokeWidth={2.5} />
        <Ellipse cx={bin.x + bin.w / 2} cy={bin.y} rx={bin.w / 2} ry={6} fill="#1A1E23" stroke={OUT} strokeWidth={2.5} />
        <SvgText x={bin.x + bin.w / 2} y={bin.y + 28} fontSize={9} fontFamily={fonts.heavy} fill="#C9D2DA" textAnchor="middle">
          BIN
        </SvgText>
      </G>
      {/* bowl front */}
      <Path d={`M40,${GRATE.y1 + 2} L360,${GRATE.y1 + 2} L344,408 Q200,420 56,408 Z`} fill="#2A2F37" stroke={OUT} strokeWidth={3} />
      <Path d={`M52,${GRATE.y1 + 12} L348,${GRATE.y1 + 12}`} stroke="#4A525C" strokeWidth={3} strokeLinecap="round" />
      {guides && (
        <G>
          <Rect x={72} y={GRATE.y1 + 18} width={50} height={17} rx={8.5} fill={colors.red} stroke={OUT} strokeWidth={2} />
          <SvgText x={97} y={GRATE.y1 + 30.5} fontSize={10} fontFamily={fonts.heavy} fill={OUT} textAnchor="middle">
            HOT
          </SvgText>
          <Rect x={276} y={GRATE.y1 + 18} width={54} height={17} rx={8.5} fill={colors.blue} stroke={OUT} strokeWidth={2} />
          <SvgText x={303} y={GRATE.y1 + 30.5} fontSize={10} fontFamily={fonts.heavy} fill={OUT} textAnchor="middle">
            COOL
          </SvgText>
        </G>
      )}
      {/* tray slot */}
      <Rect x={tray.x - tray.w / 2 - 4} y={tray.y - tray.h / 2 - 3} width={tray.w + 8} height={tray.h + 6} rx={4} fill="#111317" stroke={OUT} strokeWidth={2} />
      {/* air control */}
      {gas ? (
        <G>
          <Circle cx={knob.x} cy={knob.y} r={knob.r + 7} fill="#3A424C" stroke={OUT} strokeWidth={2} />
          <Circle cx={knob.x} cy={knob.y} r={knob.r} fill="#1A1E23" stroke={airActive ? '#FFFFFF' : OUT} strokeWidth={2.5} />
          <Line x1={knob.x} y1={knob.y} x2={knob.x + Math.sin(ka) * (knob.r - 3)} y2={knob.y - Math.cos(ka) * (knob.r - 3)} stroke={colors.red} strokeWidth={4} strokeLinecap="round" />
          <SvgText x={knob.x - 36} y={knob.y + 14} fontSize={9} fontFamily={fonts.heavy} fill="#C9D2DA" textAnchor="middle">
            OFF
          </SvgText>
          <SvgText x={knob.x + 36} y={knob.y + 14} fontSize={9} fontFamily={fonts.heavy} fill={colors.red} textAnchor="middle">
            HI
          </SvgText>
          {airActive && <Circle cx={knob.x} cy={knob.y} r={knob.r + 10 + pulse * 4} fill="none" stroke="#FFFFFF" strokeWidth={2} opacity={0.7 - pulse * 0.4} />}
        </G>
      ) : (
        <G>
          <SvgText x={vent.x0 - 26} y={vent.y + 4} fontSize={9} fontFamily={fonts.heavy} fill="#C9D2DA" textAnchor="middle">
            SHUT
          </SvgText>
          <SvgText x={vent.x1 + 27} y={vent.y + 4} fontSize={9} fontFamily={fonts.heavy} fill="#C9D2DA" textAnchor="middle">
            OPEN
          </SvgText>
          <Rect x={vent.x0 - 8} y={vent.y - 6} width={vent.x1 - vent.x0 + 16} height={12} rx={6} fill="#111317" stroke={OUT} strokeWidth={2} />
          {[0, 1, 2, 3].map((i) => (
            <Rect key={i} x={vent.x0 + 4 + i * 17} y={vent.y - 3} width={10 * air + 0.5} height={6} rx={2} fill="#FF7A1A" opacity={0.5} />
          ))}
          <Circle cx={kx} cy={vent.y} r={11} fill="#B0302E" stroke={airActive ? '#FFFFFF' : OUT} strokeWidth={2.5} />
          <Rect x={kx - 2} y={vent.y - 7} width={4} height={14} rx={2} fill={OUT} opacity={0.5} />
          {airActive && <Circle cx={kx} cy={vent.y} r={16 + pulse * 4} fill="none" stroke="#FFFFFF" strokeWidth={2} opacity={0.7 - pulse * 0.4} />}
        </G>
      )}
      {/* grease drawer */}
      <G transform={`rotate(${(tilt * 32).toFixed(2)} ${tx + tray.w / 2} ${tray.y + tray.h / 2})`}>
        <Rect x={tx - tray.w / 2} y={tray.y - tray.h / 2} width={tray.w} height={tray.h} rx={3} fill="#9AA6B2" stroke={OUT} strokeWidth={2.5} />
        {grease > 0.01 && <Rect x={tx - tray.w / 2 + 4} y={tray.y - tray.h / 2 + 2} width={(tray.w - 8) * Math.min(1, grease)} height={5} rx={2} fill={grease > 1.2 ? '#4A2C10' : '#6A4418'} />}
        <Rect x={tx + tray.w / 2 - 2} y={tray.y - 5} width={10} height={10} rx={3} fill="#3A424C" stroke={OUT} strokeWidth={2} />
      </G>
      {trayActive && (
        <G>
          <Circle cx={tx + tray.w / 2 + 3} cy={tray.y} r={14 + pulse * 5} fill="none" stroke="#FFFFFF" strokeWidth={2.5} opacity={0.8 - pulse * 0.4} />
        </G>
      )}
    </G>
  );
}

/** lid outline: open = standing up behind the grate, shut = dome over it */
export function lidShape(a: number) {
  const e = a * a * (3 - 2 * a);
  const N = 14;
  const open: Pt[] = [];
  const shut: Pt[] = [];
  const cx = 200;
  const rx = 168;
  const ry = SHUT_Y - 146;
  // squarish dome (superellipse) so the closed hood covers the firebox corners
  const sp = (v: number) => Math.sign(v) * Math.abs(v) ** 0.4;
  const arc = (deg: number) => ({ x: cx + rx * sp(Math.cos((deg * Math.PI) / 180)), y: SHUT_Y - ry * sp(Math.sin((deg * Math.PI) / 180)) });
  for (let i = 0; i <= N; i++) {
    open.push({ x: 50 + (300 * i) / N, y: HINGE_Y });
    shut.push(arc(160 - (140 * i) / N));
  }
  for (let i = 1; i <= 4; i++) {
    open.push({ x: 350 - (8 * i) / 4, y: HINGE_Y - ((HINGE_Y - OPEN_Y) * i) / 4 });
    shut.push(arc(20 - (20 * i) / 4));
  }
  for (let i = 1; i <= N; i++) {
    open.push({ x: 342 - (284 * i) / N, y: OPEN_Y });
    shut.push({ x: 368 - (336 * i) / N, y: SHUT_Y });
  }
  for (let i = 1; i < 4; i++) {
    open.push({ x: 58 - (8 * i) / 4, y: OPEN_Y + ((HINGE_Y - OPEN_Y) * i) / 4 });
    shut.push(arc(180 - (20 * i) / 4));
  }
  return open.map((p, i) => ({ x: p.x + (shut[i].x - p.x) * e, y: p.y + (shut[i].y - p.y) * e }));
}

export function LidArt({ a, gf, t, active, pulse, temp }: { a: number; gf: number; t: number; active: boolean; pulse: number; temp: number }) {
  const pts = lidShape(a);
  const e = a * a * (3 - 2 * a);
  const rim = OPEN_Y + (SHUT_Y - OPEN_Y) * e;
  const inside = mix('#15181C', '#2A2F37', (e - 0.35) / 0.3);
  const lip = pts.slice(-17, -3);
  return (
    <G>
      <Path d={poly(pts)} fill={inside} stroke={OUT} strokeWidth={3} />
      {e > 0.55 && (
        <Path d={`M${120},${rim - 150 * e + 40} Q${200},${rim - 182 * e} ${290},${rim - 150 * e + 40}`} stroke="#4A525C" strokeWidth={5} fill="none" strokeLinecap="round" opacity={(e - 0.55) * 2.2} />
      )}
      {e < 0.45 && <Rect x={70} y={OPEN_Y + 14} width={260} height={Math.max(0, HINGE_Y - OPEN_Y - 30) * (1 - e * 2)} rx={8} fill="#0C0E11" opacity={0.5} />}
      {/* lip along the rim */}
      <Path d={`M${lip.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' L')}`} stroke="#4A525C" strokeWidth={6} fill="none" strokeLinecap="round" />
      {gf > 0.05 && e > 0.8 && <Path d={`M48,${SHUT_Y + 1} L352,${SHUT_Y + 1}`} stroke="#FF7A1A" strokeWidth={4} opacity={Math.min(0.9, gf) * (0.6 + 0.4 * Math.sin(t * 9))} />}
      {/* thermometer */}
      {e > 0.6 && (
        <G opacity={(e - 0.6) * 2.5} transform={`translate(200 ${SHUT_Y - 118})`}>
          <Circle r={15} fill="#E9EEF2" stroke={OUT} strokeWidth={2.5} />
          <Path d="M -10 6 A 12 12 0 1 1 10 6" stroke={colors.red} strokeWidth={3} fill="none" opacity={0.5} />
          <Line x1={0} y1={0} x2={Math.sin((-120 + 240 * temp) * (Math.PI / 180)) * 11} y2={-Math.cos((-120 + 240 * temp) * (Math.PI / 180)) * 11} stroke={OUT} strokeWidth={2.5} strokeLinecap="round" />
          <Circle r={2.5} fill={OUT} />
        </G>
      )}
      {/* handle */}
      <G transform={`translate(200 ${rim.toFixed(1)})`}>
        <Rect x={-30} y={-8} width={60} height={14} rx={7} fill="#B0302E" stroke={OUT} strokeWidth={2.5} />
        <Rect x={-22} y={-5} width={30} height={3} rx={1.5} fill="#FFFFFF" opacity={0.3} />
        {active && <Rect x={-38 - pulse * 3} y={-14 - pulse * 3} width={76 + pulse * 6} height={26 + pulse * 6} rx={13} fill="none" stroke="#FFFFFF" strokeWidth={2.5} opacity={0.8 - pulse * 0.4} />}
      </G>
    </G>
  );
}

// ---------- tools ----------

export function ToolArt({ id, x, y, held, active, pulse }: { id: ToolId; x: number; y: number; held: boolean; active: boolean; pulse: number }) {
  let art;
  if (id === 'knife')
    art = (
      <G>
        <Path d="M0,0 L4,-34 L13,-34 L11,-8 Z" fill="#D7DEE4" stroke={OUT} strokeWidth={2.5} strokeLinejoin="round" />
        <Rect x={3} y={-58} width={11} height={26} rx={4} fill="#5A3A22" stroke={OUT} strokeWidth={2.5} />
        <Circle cx={8.5} cy={-50} r={1.6} fill="#D7DEE4" />
        <Circle cx={8.5} cy={-41} r={1.6} fill="#D7DEE4" />
      </G>
    );
  else if (id === 'wire')
    art = (
      <G>
        <Rect x={-16} y={-12} width={32} height={10} rx={3} fill="#5A3A22" stroke={OUT} strokeWidth={2.5} />
        {[-12, -6, 0, 6, 12].map((bx) => (
          <Line key={bx} x1={bx} y1={-2} x2={bx} y2={4} stroke="#B8C2CC" strokeWidth={2.5} />
        ))}
        <Rect x={-4} y={-52} width={8} height={42} rx={3} fill="#7A5232" stroke={OUT} strokeWidth={2.5} />
      </G>
    );
  else if (id === 'brush')
    art = (
      <G>
        <Path d="M-8,-12 L8,-12 L6,2 L-6,2 Z" fill="#E3B23C" stroke={OUT} strokeWidth={2.5} strokeLinejoin="round" />
        <Rect x={-9} y={-20} width={18} height={9} rx={2} fill="#B8C2CC" stroke={OUT} strokeWidth={2.5} />
        <Rect x={-3.5} y={-54} width={7} height={36} rx={3} fill="#7A5232" stroke={OUT} strokeWidth={2.5} />
        <Circle cx={0} cy={3} r={2.5} fill="#F5D07A" />
      </G>
    );
  else if (id === 'towel')
    art = (
      <G>
        <Path d="M-18,-16 L16,-20 L18,14 L-16,16 Z" fill="#F4F1EA" stroke={OUT} strokeWidth={2.5} strokeLinejoin="round" />
        <Path d="M-10,-6 L10,-8 M-9,4 L11,2" stroke="#C9C3B5" strokeWidth={2} />
      </G>
    );
  else
    art = (
      <G>
        <Rect x={-3} y={-8} width={7} height={8} rx={1} fill="#D7DEE4" stroke={OUT} strokeWidth={2} />
        <Path d="M-6,-8 L16,-8 L18,-24 L-2,-24 Z" fill="#E8EEF2" stroke={OUT} strokeWidth={2.5} strokeLinejoin="round" />
        <Path d="M14,-12 q8,4 6,14" stroke={OUT} strokeWidth={3} fill="none" strokeLinecap="round" />
        <Rect x={0} y={-60} width={24} height={38} rx={7} fill="#3A9EE8" stroke={OUT} strokeWidth={2.5} />
        <SvgText x={12} y={-37} fontSize={7} fontFamily={fonts.heavy} fill="#FFFFFF" textAnchor="middle">
          H₂O
        </SvgText>
      </G>
    );
  return (
    <G transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
      {!held && active && <Circle cx={4} cy={-24} r={26 + pulse * 4} fill="#FFFFFF" opacity={0.08} stroke="#FFFFFF" strokeWidth={2} strokeDasharray="5 5" strokeOpacity={0.8 - pulse * 0.4} />}
      {art}
    </G>
  );
}

export const TOOL_NAME: Record<ToolId, string> = { knife: 'KNIFE', wire: 'WIRE BRUSH', brush: 'OIL', towel: 'TOWEL', water: 'WATER' };

export function Board({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  return (
    <G>
      <Rect x={x} y={y + 5} width={w} height={h} rx={14} fill="#5A3A22" stroke={OUT} strokeWidth={3} />
      <Rect x={x} y={y} width={w} height={h} rx={14} fill="#B07A48" stroke={OUT} strokeWidth={3} />
      {[0.3, 0.55, 0.8].map((k) => (
        <Path key={k} d={`M${x + 14},${y + h * k} Q${x + w / 2},${y + h * k - 5} ${x + w - 14},${y + h * k}`} stroke="#9A6A3C" strokeWidth={2} fill="none" />
      ))}
    </G>
  );
}

export function Plate({ x, y, r, glow }: { x: number; y: number; r: number; glow: number }) {
  return (
    <G>
      <Ellipse cx={x} cy={y + 6} rx={r} ry={r * 0.82} fill={OUT} opacity={0.4} />
      <Ellipse cx={x} cy={y} rx={r} ry={r * 0.82} fill="#E9EEF2" stroke={OUT} strokeWidth={3} />
      <Ellipse cx={x} cy={y} rx={r - 10} ry={r * 0.82 - 9} fill="#D3DBE2" />
      {glow > 0 && <Ellipse cx={x} cy={y} rx={r + 6} ry={r * 0.82 + 6} fill="none" stroke={colors.green} strokeWidth={3} opacity={glow} />}
    </G>
  );
}
