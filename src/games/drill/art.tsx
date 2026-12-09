import { G, Line, Path, Polygon, Rect, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';

export const OUT = '#0C1014';

export type BitId = 'b16' | 'b8' | 'b4' | 'drv' | 'mas' | 'hss' | 'spear' | 'cs';
/** Plain wood twist bits (sized against the screw core). */
export const isTwist = (id: BitId) => id === 'b16' || id === 'b8' || id === 'b4';
export type ScrewState = 'none' | 'placed' | 'flush' | 'sunk' | 'stripped';

/** Visual diameters in viewBox units. b8 matches the screw core. */
export const BITS: Record<BitId, { label: string; d: number; len: number }> = {
  b16: { label: '1/16"', d: 3, len: 74 },
  b8: { label: '1/8"', d: 6, len: 74 },
  b4: { label: '1/4"', d: 12, len: 74 },
  drv: { label: 'PH2', d: 7, len: 40 },
  mas: { label: 'MASON', d: 8, len: 74 },
  hss: { label: 'METAL', d: 6, len: 74 },
  spear: { label: 'TILE', d: 6, len: 74 },
  cs: { label: 'C-SINK', d: 14, len: 40 },
};

/** Screw core / thread outer diameters (same units as BITS.d). */
export const SCREW_CORE = 6;
export const SCREW_OD = 10;

/** A bit drawn vertically, shank top at `top`, tip at `top + len`. `tape` = distance of the depth tape above the tip. */
export function BitArt({
  x,
  top,
  id,
  spin = 0,
  t = 0,
  tape,
  tapeTol = 5,
  tint,
}: {
  x: number;
  top: number;
  id: BitId;
  spin?: number;
  t?: number;
  tape?: number;
  tapeTol?: number;
  tint?: string;
}) {
  const b = BITS[id];
  const tip = top + b.len;
  if (id === 'cs') {
    const cone = 16;
    return (
      <G>
        <Rect x={x - 3} y={top} width={6} height={b.len - cone} fill="#5D6B78" stroke={OUT} strokeWidth={2} />
        <Polygon points={`${x - 8},${tip - cone} ${x + 8},${tip - cone} ${x},${tip}`} fill={tint ?? '#C9D2DA'} stroke={OUT} strokeWidth={2} />
        <Line x1={x - 4 + (spin > 0 ? (t * 40) % 6 : 0)} y1={tip - cone + 2} x2={x} y2={tip - 3} stroke={OUT} strokeWidth={1.5} />
        {typeof tape === 'number' && <Rect x={x - 9} y={tip - tape - 4} width={18} height={6} rx={2} fill={colors.blue} stroke={OUT} strokeWidth={1.5} />}
      </G>
    );
  }
  if (id === 'drv') {
    const w = 7;
    return (
      <G>
        <Rect x={x - w / 2} y={top} width={w} height={b.len - 10} fill="#9AA8B6" stroke={OUT} strokeWidth={2} />
        <Line x1={x} y1={top + 2} x2={x} y2={top + b.len - 12} stroke="#D6DEE6" strokeWidth={1.5} />
        <Polygon points={`${x - w / 2},${tip - 10} ${x + w / 2},${tip - 10} ${x + 1.5},${tip} ${x - 1.5},${tip}`} fill="#C9D2DA" stroke={OUT} strokeWidth={2} />
        {spin > 0 && <Line x1={x - w / 2} y1={top + ((t * 300) % (b.len - 12))} x2={x + w / 2} y2={top + ((t * 300 + 4) % (b.len - 12))} stroke={OUT} strokeWidth={1.5} />}
      </G>
    );
  }
  const d = b.d;
  const shank = Math.max(5, d);
  const flutes = [];
  const phase = spin > 0 ? (t * 90) % 9 : 0;
  const body = tint ?? (id === 'hss' ? '#D2A64A' : '#C9D2DA');
  for (let y = top + 16 + phase; id !== 'spear' && y < tip - 8; y += 9) {
    flutes.push(<Line key={y} x1={x - d / 2} y1={y} x2={x + d / 2} y2={y + 5} stroke={OUT} strokeWidth={1.5} />);
  }
  return (
    <G>
      <Rect x={x - shank / 2} y={top} width={shank} height={14} fill="#5D6B78" stroke={OUT} strokeWidth={2} />
      <Rect x={x - d / 2} y={top + 14} width={d} height={b.len - 20} fill={body} stroke={OUT} strokeWidth={2} />
      {flutes}
      {id === 'mas' ? (
        <Polygon points={`${x - d / 2 - 2},${tip - 9} ${x + d / 2 + 2},${tip - 9} ${x + 2},${tip} ${x - 2},${tip}`} fill="#6E7882" stroke={OUT} strokeWidth={2} />
      ) : id === 'spear' ? (
        <Polygon points={`${x},${tip - 16} ${x + d / 2 + 3},${tip - 7} ${x},${tip} ${x - d / 2 - 3},${tip - 7}`} fill="#6E7882" stroke={OUT} strokeWidth={2} />
      ) : (
        <Polygon points={`${x - d / 2},${tip - 6} ${x + d / 2},${tip - 6} ${x},${tip}`} fill={body} stroke={OUT} strokeWidth={2} />
      )}
      {typeof tape === 'number' && (
        <G>
          <Rect x={x - d / 2 - 2} y={tip - tape - tapeTol} width={d + 4} height={tapeTol * 2} fill={colors.blue} stroke={OUT} strokeWidth={1.5} />
          <Line x1={x - d / 2 - 2} y1={tip - tape} x2={x + d / 2 + 2} y2={tip - tape} stroke="#FFFFFF" strokeWidth={1.5} />
        </G>
      )}
    </G>
  );
}

/** The drill, positioned by its bit tip. `bit` may be null (empty chuck). */
export function DrillArt({
  x,
  tipY,
  bit,
  spin,
  trig,
  t,
  held,
  tape,
  tapeTol,
  tint,
}: {
  x: number;
  tipY: number;
  bit: BitId | null;
  spin: number;
  trig: number;
  t: number;
  held: boolean;
  tape?: number;
  tapeTol?: number;
  tint?: string;
}) {
  const len = bit ? BITS[bit].len : 74;
  const bitTop = tipY - len;
  const chuckTop = bitTop - 18;
  const bodyTop = chuckTop - 46;
  return (
    <G>
      {held && <Rect x={x - 30} y={bodyTop - 6} width={94} height={chuckTop + 44 - bodyTop} rx={14} fill="#FFFFFF" opacity={0.08} />}
      {spin > 0.1 &&
        [0, 1, 2].map((k) => (
          <Path
            key={k}
            d={`M${x - 26 - k * 6},${chuckTop + 4 + k * 6} q-6,4 0,8`}
            stroke="#FFFFFF"
            strokeWidth={2.5}
            fill="none"
            opacity={(0.3 + 0.6 * Math.abs(Math.sin(t * 20 + k))) * Math.min(1, spin * 1.5)}
          />
        ))}
      {bit && <BitArt x={x} top={bitTop} id={bit} spin={spin} t={t} tape={tape} tapeTol={tapeTol} tint={tint} />}
      <Rect x={x - 11} y={chuckTop} width={22} height={18} rx={3} fill="#2B2F36" stroke={OUT} strokeWidth={2.5} />
      <Line x1={x - 8} y1={chuckTop + 5 + (spin > 0 ? (t * 60) % 8 : 0)} x2={x + 8} y2={chuckTop + 5 + (spin > 0 ? (t * 60) % 8 : 0)} stroke="#555C66" strokeWidth={2} />
      <Path
        d={`M${x - 22},${chuckTop} L${x - 22},${bodyTop + 10} Q${x - 22},${bodyTop} ${x - 12},${bodyTop} L${x + 46},${bodyTop} Q${x + 56},${bodyTop} ${x + 56},${bodyTop + 10} L${x + 56},${bodyTop + 30} L${x + 22},${bodyTop + 30} L${x + 22},${chuckTop} Z`}
        fill={colors.gold}
        stroke={OUT}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <Rect x={x + 22} y={bodyTop + 30} width={22} height={34} rx={4} fill="#2B2F36" stroke={OUT} strokeWidth={3} />
      <Rect x={x + 14} y={bodyTop + 64} width={40} height={16} rx={3} fill="#2B2F36" stroke={OUT} strokeWidth={3} />
      {/* trigger moves in as the player pulls */}
      <Rect x={x + 15 + trig * 5} y={bodyTop + 34} width={8} height={13} rx={2} fill={spin > 0.05 ? colors.red : '#7A2A28'} stroke={OUT} strokeWidth={2} />
      <Rect x={x - 14} y={bodyTop + 8} width={30} height={6} rx={3} fill="#FFFFFF" opacity={0.45} />
      {/* grip dots tell the player where to grab */}
      {[0, 1, 2].map((k) => (
        <Rect key={k} x={x + 27} y={bodyTop + 36 + k * 8} width={12} height={3} rx={1.5} fill="#4A515B" />
      ))}
    </G>
  );
}

export function ScrewArt({ x, headTop, state, spinning, t }: { x: number; headTop: number; state: ScrewState; spinning: boolean; t: number }) {
  const shankTop = headTop + 8;
  const shankLen = 54;
  const threads = [];
  const phase = spinning ? (t * 50) % 7 : 0;
  for (let y = shankTop + 4 + phase; y < shankTop + shankLen - 4; y += 7) {
    threads.push(<Line key={y} x1={x - SCREW_OD / 2} y1={y} x2={x + SCREW_OD / 2} y2={y + 3.5} stroke={OUT} strokeWidth={1.8} />);
  }
  const head = state === 'stripped' ? '#9A7070' : state === 'flush' ? '#E3EEDA' : '#D9DEE3';
  return (
    <G>
      <Rect x={x - SCREW_CORE / 2} y={shankTop} width={SCREW_CORE} height={shankLen} fill="#B8C2CC" stroke={OUT} strokeWidth={1.8} />
      {threads}
      <Polygon
        points={`${x - SCREW_CORE / 2},${shankTop + shankLen} ${x + SCREW_CORE / 2},${shankTop + shankLen} ${x},${shankTop + shankLen + 8}`}
        fill="#B8C2CC"
        stroke={OUT}
        strokeWidth={1.8}
      />
      <Polygon points={`${x - 12},${headTop} ${x + 12},${headTop} ${x + 4},${headTop + 8} ${x - 4},${headTop + 8}`} fill={head} stroke={OUT} strokeWidth={2.2} />
      <Line x1={x - 4} y1={headTop + 1.5} x2={x + 4} y2={headTop + 1.5} stroke={OUT} strokeWidth={2} />
      {state === 'stripped' && <Path d={`M${x - 10},${headTop - 8} l6,4 l-4,3 l6,3`} stroke={colors.red} strokeWidth={2.5} fill="none" />}
    </G>
  );
}

/** Vertical depth gauge. `lo..hi` is the good band, above `bad` is red. */
export function Gauge({
  x,
  y,
  h,
  value,
  max,
  lo,
  hi,
  bad,
  icon,
}: {
  x: number;
  y: number;
  h: number;
  value: number;
  max: number;
  lo: number;
  hi: number;
  bad: number;
  icon: 'bit' | 'screw';
}) {
  const toY = (v: number) => y + (Math.min(max, Math.max(0, v)) / max) * h;
  const inBand = value >= lo && value <= hi;
  return (
    <G>
      <Rect x={x - 14} y={y - 30} width={28} height={h + 38} rx={9} fill="#1B2229" stroke={OUT} strokeWidth={3} />
      {icon === 'bit' ? (
        <G>
          <Rect x={x - 2.5} y={y - 24} width={5} height={16} fill="#C9D2DA" stroke={OUT} strokeWidth={1.5} />
          <Rect x={x - 4} y={y - 20} width={8} height={4} fill={colors.blue} />
        </G>
      ) : (
        <G>
          <Polygon points={`${x - 8},${y - 24} ${x + 8},${y - 24} ${x + 3},${y - 18} ${x - 3},${y - 18}`} fill="#D9DEE3" stroke={OUT} strokeWidth={1.5} />
          <Rect x={x - 2} y={y - 18} width={4} height={10} fill="#B8C2CC" stroke={OUT} strokeWidth={1.2} />
        </G>
      )}
      <Rect x={x - 8} y={y} width={16} height={h} fill="#0C1014" />
      {/* depth fills downward, like the bit going in */}
      <Rect x={x - 8} y={y} width={16} height={toY(value) - y} fill={colors.steel} opacity={0.75} />
      <Rect x={x - 8} y={toY(lo)} width={16} height={toY(hi) - toY(lo)} fill={colors.green} opacity={0.85} />
      <Rect x={x - 8} y={toY(bad)} width={16} height={y + h - toY(bad)} fill={colors.red} opacity={0.85} />
      <Line x1={x - 13} y1={toY(value)} x2={x + 13} y2={toY(value)} stroke={inBand ? colors.green : '#FFFFFF'} strokeWidth={3.5} />
    </G>
  );
}

/** Variable-speed trigger: a tall slot with a thumb the player pulls down. */
export function TriggerArt({
  x,
  top,
  travel,
  input,
  speed,
  active,
  ready,
  t,
  limit,
}: {
  x: number;
  top: number;
  travel: number;
  input: number;
  speed: number;
  active: boolean;
  ready: boolean;
  t: number;
  /** optional red line: don't pull past this */
  limit?: number;
}) {
  const w = 46;
  const thumbY = top + input * travel;
  const fillColor = speed > 0.75 ? colors.red : speed > 0.4 ? colors.orange : colors.green;
  return (
    <G>
      <Rect x={x - w / 2} y={top - 18} width={w} height={travel + 92} rx={16} fill="#161C22" stroke={active ? colors.gold : OUT} strokeWidth={3} />
      {/* speed ticks */}
      {[0, 0.25, 0.5, 0.75, 1].map((k) => (
        <Line key={k} x1={x + w / 2 - 9} y1={top + 26 + k * travel} x2={x + w / 2 - 4} y2={top + 26 + k * travel} stroke="#3C4A57" strokeWidth={2} />
      ))}
      <Rect x={x - 4} y={top} width={8} height={travel + 52} rx={4} fill="#0C1014" />
      <Rect x={x - 4} y={top} width={8} height={Math.max(0, speed * travel)} rx={4} fill={fillColor} />
      {typeof limit === 'number' && (
        <G>
          <Rect x={x - 4} y={top + limit * travel + 26} width={8} height={travel * (1 - limit)} fill={colors.red} opacity={0.35} />
          <Line x1={x - w / 2 + 3} y1={top + limit * travel + 26} x2={x + w / 2 - 3} y2={top + limit * travel + 26} stroke={colors.red} strokeWidth={3} />
        </G>
      )}
      {/* thumb shaped like a trigger blade */}
      <G transform={`translate(${x},${thumbY})`}>
        <Path d="M-19,0 L19,0 Q22,0 22,4 L22,40 Q22,52 10,52 L-12,52 Q-19,52 -19,44 Z" fill={ready ? colors.red : '#5A2A28'} stroke={OUT} strokeWidth={3} strokeLinejoin="round" />
        <Rect x={-12} y={10} width={24} height={4} rx={2} fill="#FFFFFF" opacity={0.4} />
        <Rect x={-12} y={20} width={24} height={4} rx={2} fill="#FFFFFF" opacity={0.25} />
        {ready && input < 0.05 && (
          <Path d="M-7,64 L7,64 L0,74 Z" fill={colors.gold} opacity={0.6 + 0.4 * Math.sin(t * 6)} />
        )}
      </G>
      <SvgText x={x} y={top + travel + 70} fontSize={11} fontFamily={fonts.brand} fill="#9AA6B2" textAnchor="middle">
        {Math.round(speed * 100)}%
      </SvgText>
    </G>
  );
}

/** Quick visual of why a bit is wrong: the bit laid over the screw. */
export function ReasonInset({ id, cx, cy, want = 'b8', screw = '#8' }: { id: BitId; cx: number; cy: number; want?: BitId; screw?: string }) {
  const d = BITS[id].d;
  const ok = id === want;
  const CORE = BITS[want].d;
  const OD = CORE + 4;
  const tooThin = d < CORE;
  const L = 130;
  const x0 = cx - L / 2;
  const threads = [];
  for (let x = x0 + 18; x < x0 + L - 8; x += 8) threads.push(<Line key={x} x1={x} y1={cy - OD} x2={x + 4} y2={cy + OD} stroke={OUT} strokeWidth={1.6} />);
  const color = ok ? colors.green : colors.red;
  return (
    <G>
      <Rect x={cx - 100} y={cy - 40} width={200} height={84} rx={14} fill="#161C22" stroke={color} strokeWidth={3} />
      {/* screw lying sideways */}
      <Polygon points={`${x0},${cy - 14} ${x0 + 10},${cy - 6} ${x0 + 10},${cy + 6} ${x0},${cy + 14}`} fill="#D9DEE3" stroke={OUT} strokeWidth={2} />
      <Rect x={x0 + 10} y={cy - OD} width={L - 18} height={OD * 2} fill="#8D98A3" stroke={OUT} strokeWidth={1.5} />
      <Rect x={x0 + 10} y={cy - CORE} width={L - 18} height={CORE * 2} fill="#B8C2CC" />
      {threads}
      {/* the bit's hole, scaled the same */}
      <Rect x={x0 + 10} y={cy - d} width={L - 10} height={d * 2} fill={color} opacity={0.55} stroke={color} strokeWidth={2} />
      <SvgText x={cx} y={cy + 36} fontSize={13} fontFamily={fonts.brand} fill={color} textAnchor="middle">
        {ok ? '= SCREW CORE ✓' : tooThin ? 'TOO THIN · SPLITS WOOD' : 'TOO FAT · NO BITE'}
      </SvgText>
      <SvgText x={cx} y={cy - 24} fontSize={11} fontFamily={fonts.brand} fill="#9AA6B2" textAnchor="middle">
        {BITS[id].label} BIT vs {screw} SCREW
      </SvgText>
    </G>
  );
}
