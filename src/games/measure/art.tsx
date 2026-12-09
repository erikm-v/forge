import Svg, { Circle, G, Line, Path, Polygon, Rect, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import { K, LEG, LIP, RE, type Cfg } from './sim';

export const OUT = '#0C1014';
export const TAPE = '#F2C230';
export const TAPE_DK = '#B88A12';
export const BENCH = '#3B2A1C';
export const BENCH_DK = '#2A1D13';
export const GRAPHITE = '#2E3236';
export const SQ_ORANGE = '#FF7A1A';
export const STEEL = '#C3CCD5';

/** tick marks + numbers of a tape blade whose zero sits at board mm `z`, drawn for board range [lo, hi] */
export function TapeTicks({ c, z, lo, hi, X }: { c: Cfg; z: number; lo: number; hi: number; X: (b: number) => number }) {
  let d = '';
  const labels: { x: number; t: string; red: boolean; box: boolean }[] = [];
  if (c.units === 'in') {
    const step = 25.4 / 16;
    const n0 = Math.max(0, Math.ceil((lo - z) / step));
    const n1 = Math.floor((hi - z) / step);
    for (let n = n0; n <= n1; n++) {
      const x = X(z + n * step);
      const len = n % 16 === 0 ? 30 : n % 8 === 0 ? 22 : n % 4 === 0 ? 16 : n % 2 === 0 ? 11 : 7;
      d += `M${x.toFixed(1)},${RE}v${-len}`;
      if (n % 16 === 0 && n > 0) labels.push({ x, t: String(n / 16), red: false, box: n % 256 === 0 });
    }
  } else {
    const n0 = Math.max(0, Math.ceil(lo - z));
    const n1 = Math.floor(hi - z);
    for (let n = n0; n <= n1; n++) {
      const x = X(z + n);
      const len = n % 10 === 0 ? 28 : n % 5 === 0 ? 18 : 10;
      d += `M${x.toFixed(1)},${RE}v${-len}`;
      if (n % 10 === 0 && n > 0) labels.push({ x, t: String(n / 10), red: n % 100 === 0, box: false });
    }
  }
  return (
    <G>
      <Path d={d} stroke={OUT} strokeWidth={1.6} />
      {labels.map((l) => (
        <G key={l.t}>
          {l.box && <Rect x={l.x - 12} y={RE - 52} width={24} height={17} fill={colors.red} />}
          <SvgText x={l.x} y={RE - 38} fontSize={14} fontFamily={fonts.black} fill={l.red || l.box ? (l.box ? '#FFFFFF' : '#C0201C') : OUT} textAnchor="middle">
            {l.t}
          </SvgText>
        </G>
      ))}
    </G>
  );
}

/** speed square, corner (guide edge meets fence) at origin; triangle to the left (keep side) */
export function SpeedSquare({ units }: { units: 'mm' | 'in' }) {
  const inner = LEG - 420;
  const hole = `M-130,-96 L-130,${-96 - inner} L${-130 - inner},-96 Z`;
  const outer = `M0,0 L0,${-LEG} L${-LEG},0 Z`;
  const step = units === 'in' ? 25.4 / 8 : 5;
  const n = Math.floor(170 / step);
  let ticks = '';
  const labels: { y: number; t: string }[] = [];
  for (let i = 1; i <= n; i++) {
    const y = -i * step * K;
    const major = units === 'in' ? i % 8 === 0 : i % 2 === 0;
    ticks += `M0,${y.toFixed(1)}h${major ? -14 : -8}`;
    if (major) labels.push({ y, t: units === 'in' ? String(i / 8) : String((i * step) / 10) });
  }
  return (
    <G>
      <Path d={outer + ' ' + hole} fill={SQ_ORANGE} fillRule="evenodd" opacity={0.55} />
      <Path d={outer + ' ' + hole} fill="none" stroke={OUT} strokeWidth={3} />
      <Rect x={-LEG} y={0} width={LEG} height={LIP} fill="#E0600C" stroke={OUT} strokeWidth={3} />
      <Rect x={-LEG} y={LIP - 7} width={LEG} height={4} fill="#B84C08" />
      <Path d={ticks} stroke={OUT} strokeWidth={1.4} />
      {labels.map((l) => (
        <SvgText key={l.t} x={-22} y={l.y + 4} fontSize={10} fontFamily={fonts.heavy} fill={OUT} textAnchor="end">
          {l.t}
        </SvgText>
      ))}
      <Line x1={0} y1={0} x2={0} y2={-LEG} stroke="#FFD2AE" strokeWidth={1.2} />
    </G>
  );
}

/** hand saw seen from above: blade straight up from the handle at (0,0) */
export function HandSaw({ kerfPx, phase, len = 640 }: { kerfPx: number; phase: number; len?: number }) {
  const w = Math.max(5, kerfPx - 3);
  const top = -len;
  let teeth = '';
  const off = ((phase % 12) + 12) % 12;
  for (let y = -40 - off; y > top; y -= 12) {
    teeth += `M${-w / 2},${y} l${-(kerfPx - w) / 2 - 0.5},-4 l${(kerfPx - w) / 2 + 0.5},-4 M${w / 2},${y - 6} l${(kerfPx - w) / 2 + 0.5},-4 l${-(kerfPx - w) / 2 - 0.5},-4`;
  }
  return (
    <G>
      <Rect x={-w / 2} y={top} width={w} height={-top - 30} fill={STEEL} stroke={OUT} strokeWidth={2} />
      <Path d={teeth} stroke="#7B8794" strokeWidth={1.4} fill="none" />
      <Line x1={0} y1={top} x2={0} y2={-32} stroke="#E8EEF3" strokeWidth={1} />
      {/* handle */}
      <Path d="M-22,-40 Q-28,-40 -28,-30 L-28,30 Q-28,44 -14,44 L14,44 Q28,44 28,30 L28,-30 Q28,-40 22,-40 Z" fill="#9A5530" stroke={OUT} strokeWidth={3} />
      <Rect x={-12} y={-18} width={24} height={44} rx={10} fill="#5B2F18" stroke={OUT} strokeWidth={2.5} />
      <Circle cx={-18} cy={-30} r={3} fill={STEEL} stroke={OUT} strokeWidth={1.5} />
      <Circle cx={18} cy={-30} r={3} fill={STEEL} stroke={OUT} strokeWidth={1.5} />
    </G>
  );
}

/** pencil with its tip at the origin */
export function Pencil() {
  return (
    <G transform="rotate(28)">
      <Polygon points="0,0 -5,-14 5,-14" fill="#E9D3A8" stroke={OUT} strokeWidth={1.5} />
      <Polygon points="0,0 -1.8,-5 1.8,-5" fill={GRAPHITE} />
      <Rect x={-5} y={-66} width={10} height={52} fill="#FFC93C" stroke={OUT} strokeWidth={1.8} />
      <Line x1={0} y1={-66} x2={0} y2={-14} stroke="#E0A61E" strokeWidth={2} />
      <Rect x={-5} y={-76} width={10} height={10} fill="#E58C9A" stroke={OUT} strokeWidth={1.8} />
    </G>
  );
}

/** small tape-measure case, centred */
export function TapeCase({ scale = 1 }: { scale?: number }) {
  return (
    <G transform={`scale(${scale})`}>
      <Rect x={-12} y={-11} width={24} height={22} rx={6} fill={TAPE} stroke={OUT} strokeWidth={2.4} />
      <Rect x={-6} y={-7} width={14} height={14} rx={4} fill="#2B3035" stroke={OUT} strokeWidth={1.4} />
      <Rect x={2} y={-14} width={6} height={4} rx={1.5} fill={colors.red} stroke={OUT} strokeWidth={1.2} />
    </G>
  );
}

/** tolerance gauge: green band ±tol, needle at dev (mm) */
export function ToleranceGauge({ x, y, w, tol, dev, label }: { x: number; y: number; w: number; tol: number; dev: number; label: string }) {
  const span = tol * 3;
  const sx = (d: number) => x + w / 2 + (Math.max(-span, Math.min(span, d)) / span) * (w / 2);
  const ok = Math.abs(dev) <= tol;
  return (
    <G>
      <Rect x={x - 8} y={y - 22} width={w + 16} height={46} rx={12} fill="rgba(12,16,20,0.92)" stroke={ok ? colors.green : colors.red} strokeWidth={2.5} />
      <Rect x={x} y={y + 6} width={w} height={8} rx={4} fill="#3A4652" />
      <Rect x={sx(-tol)} y={y + 6} width={sx(tol) - sx(-tol)} height={8} fill={colors.green} />
      <Line x1={x + w / 2} y1={y + 3} x2={x + w / 2} y2={y + 17} stroke="#FFFFFF" strokeWidth={1.5} />
      <Polygon points={`${sx(dev)},${y + 4} ${sx(dev) - 6},${y - 4} ${sx(dev) + 6},${y - 4}`} fill="#FFFFFF" stroke={OUT} strokeWidth={1.5} />
      <SvgText x={x + w / 2} y={y - 7} fontSize={12} fontFamily={fonts.heavy} fill="#FFFFFF" textAnchor="middle">
        {label}
      </SvgText>
    </G>
  );
}

/** static brief / result picture: V, squared line, X on the waste, kerf */
export function MeasureBriefArt({ width, height, done }: { width: number; height: number; done?: boolean }) {
  return (
    <Svg width={width} height={height} viewBox="0 0 300 200">
      <Rect x={0} y={0} width={300} height={200} fill={BENCH} />
      <Rect x={14} y={46} width={done ? 172 : 272} height={110} fill="#E3B574" stroke={OUT} strokeWidth={3} />
      <Path d={done ? 'M16,84 Q90,78 184,84 M16,122 Q100,130 184,120' : 'M14,80 Q90,74 170,82 T286,78 M14,120 Q100,128 180,118 T286,124'} stroke="#C99A5C" strokeWidth={2} fill="none" />
      {!done && (
        <G>
          <Rect x={14} y={46} width={200} height={26} fill={TAPE} stroke={OUT} strokeWidth={2} />
          <Path d="M40,72v-10M60,72v-10M80,72v-14M100,72v-10M120,72v-10M140,72v-18M160,72v-10M180,72v-10" stroke={OUT} strokeWidth={1.6} />
          <SvgText x={140} y={66} fontSize={11} fontFamily={fonts.black} fill={OUT} textAnchor="middle">
            74
          </SvgText>
          <Path d="M174,96 L180,73 L186,96" stroke={GRAPHITE} strokeWidth={2.4} fill="none" strokeLinejoin="round" />
          <Line x1={180} y1={74} x2={180} y2={156} stroke={GRAPHITE} strokeWidth={2} />
          <Path d="M220,104 l26,26 M246,104 l-26,26" stroke={GRAPHITE} strokeWidth={2.6} />
          <Rect x={182} y={120} width={5} height={36} fill={BENCH_DK} />
          <SvgText x={234} y={150} fontSize={10} fontFamily={fonts.heavy} fill="#7A5530" textAnchor="middle">
            WASTE
          </SvgText>
        </G>
      )}
      {done && (
        <G>
          <Path d="M174,96 L180,73 L186,96" stroke={GRAPHITE} strokeWidth={2.4} fill="none" strokeLinejoin="round" opacity={0.6} />
          <Rect x={14} y={168} width={172} height={6} fill={colors.green} />
          <Path d="M14,164v14M186,164v14" stroke={colors.green} strokeWidth={3} />
        </G>
      )}
    </Svg>
  );
}
