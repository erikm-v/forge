import { memo } from 'react';
import { Circle, G, Line, Path, Polygon, Rect, Text as SvgText } from 'react-native-svg';
import { fonts } from '@/src/theme';
import { FT, indexLabels, lineD, smoothD, type Pt, type TopoMap } from './terrain';

export { indexLabels };

/** Printed-map palette (USGS / OS-like). */
export const MAPC = {
  paper: '#F5F1E3',
  forest: '#CDE6B4',
  contour: '#B4763E',
  index: '#9A5F2A',
  water: '#2F86D6',
  lakeFill: '#A8D4F2',
  lakeLine: '#3D8BCB',
  road: '#E0533F',
  ink: '#1A1A1A',
  grid: '#3D6FB8',
  cliff: '#5A4636',
};

const labelCache = new WeakMap<TopoMap, ReturnType<typeof indexLabels>>();
function labelsOf(m: TopoMap) {
  let l = labelCache.get(m);
  if (!l) {
    l = indexLabels(m);
    labelCache.set(m, l);
  }
  return l;
}

/** Static printed layers of the map, drawn in map units (0..w, 0..h). Memoised: re-renders only when props change. */
export const TopoMapArt = memo(function TopoMapArt({
  m,
  grid = true,
  spot = true,
  contourLabels = true,
  dim = false,
  cliffSymbol = true,
}: {
  m: TopoMap;
  grid?: boolean;
  spot?: boolean;
  contourLabels?: boolean;
  /** red-light at night: brown and red ink nearly vanish */
  dim?: boolean;
  cliffSymbol?: boolean;
}) {
  const ge = m.spec.gridEvery ?? 100;
  const cW = dim ? 0.35 : 0.6;
  const iW = dim ? 0.8 : 1.25;
  return (
    <G>
      <Rect x={0} y={0} width={m.w} height={m.h} fill={MAPC.paper} />
      <Path d={m.forestD} fill={MAPC.forest} fillRule="evenodd" />
      {/* contours */}
      {m.levels.map((lv) => (
        <Path key={lv.z} d={lv.d} fill="none" stroke={lv.index ? MAPC.index : MAPC.contour} strokeWidth={lv.index ? iW : cW} opacity={dim ? 0.55 : 1} />
      ))}
      {m.cliff && cliffSymbol && <CliffSymbol a={m.cliff[0]} b={m.cliff[1]} />}
      {/* water */}
      {m.streams.map((s, i) => (
        <Path key={i} d={smoothD(s)} fill="none" stroke={MAPC.water} strokeWidth={1.3} strokeLinecap="round" />
      ))}
      {m.lake && <Path d={smoothD(m.lake, true)} fill={MAPC.lakeFill} stroke={MAPC.lakeLine} strokeWidth={1.1} />}
      {/* grid (map north lines) */}
      {grid && (
        <G>
          {Array.from({ length: Math.floor(m.w / ge) }, (_, i) => (
            <Line key={`x${i}`} x1={(i + 1) * ge - 20} y1={0} x2={(i + 1) * ge - 20} y2={m.h} stroke={MAPC.grid} strokeWidth={0.7} opacity={0.75} />
          ))}
          {Array.from({ length: Math.floor(m.h / ge) }, (_, i) => (
            <Line key={`y${i}`} x1={0} y1={(i + 1) * ge - 20} x2={m.w} y2={(i + 1) * ge - 20} stroke={MAPC.grid} strokeWidth={0.7} opacity={0.75} />
          ))}
        </G>
      )}
      {/* road + trails */}
      {m.road.length > 1 && (
        <G>
          <Path d={lineD(m.road)} fill="none" stroke={MAPC.ink} strokeWidth={4.2} strokeLinejoin="round" />
          <Path d={lineD(m.road)} fill="none" stroke={dim ? '#7A5A50' : MAPC.road} strokeWidth={2.4} strokeLinejoin="round" />
        </G>
      )}
      {m.trails.map((t, i) => (
        <Path key={i} d={lineD(t.pts)} fill="none" stroke={MAPC.ink} strokeWidth={1.2} strokeDasharray="4 2.5" strokeLinejoin="round" />
      ))}
      {m.buildings.map((b, i) => (
        <Rect key={i} x={b.x - 2.6} y={b.y - 2.6} width={5.2} height={5.2} fill={MAPC.ink} />
      ))}
      {/* contour labels: paper knock-out behind the number */}
      {contourLabels &&
        labelsOf(m).map((l, i) => (
          <G key={i} transform={`translate(${l.x.toFixed(1)} ${l.y.toFixed(1)}) rotate(${l.ang.toFixed(1)})`}>
            <Rect x={-l.text.length * 2.9 - 1.5} y={-4.6} width={l.text.length * 5.8 + 3} height={9.2} fill={MAPC.paper} opacity={0.92} />
            <SvgText x={0} y={3.3} fontSize={9} fontFamily={fonts.heavy} fontWeight="800" fill={dim ? '#8A6A50' : MAPC.index} textAnchor="middle">
              {l.text}
            </SvgText>
          </G>
        ))}
      {spot &&
        m.peaks.map((p, i) => (
          <G key={i}>
            <Polygon points={`${p.x},${p.y - 3.2} ${p.x - 3},${p.y + 2.2} ${p.x + 3},${p.y + 2.2}`} fill={MAPC.ink} />
            <SvgText x={p.x + 5} y={p.y + 3.5} fontSize={9.5} fontFamily={fonts.heavy} fontWeight="800" fill={MAPC.ink} stroke={MAPC.paper} strokeWidth={2.4} strokeLinejoin="round">
              {p.label.toLocaleString('en-US')}
            </SvgText>
            <SvgText x={p.x + 5} y={p.y + 3.5} fontSize={9.5} fontFamily={fonts.heavy} fontWeight="800" fill={MAPC.ink}>
              {p.label.toLocaleString('en-US')}
            </SvgText>
          </G>
        ))}
    </G>
  );
});

/** Cliff: heavy line with teeth hanging on the downhill side. */
export function CliffSymbol({ a, b }: { a: Pt; b: Pt }) {
  const L = Math.hypot(b.x - a.x, b.y - a.y);
  const ux = (b.x - a.x) / L;
  const uy = (b.y - a.y) / L;
  // right-hand normal = downhill (field is higher on the left of a->b)
  const nx = -uy;
  const ny = ux;
  const teeth: string[] = [];
  for (let s = 3; s < L - 2; s += 4.5) {
    const x = a.x + ux * s;
    const y = a.y + uy * s;
    teeth.push(`M${x.toFixed(1)} ${y.toFixed(1)}l${(-nx * 3.2).toFixed(1)} ${(-ny * 3.2).toFixed(1)}`);
  }
  return (
    <G>
      <Path d={`M${a.x} ${a.y}L${b.x} ${b.y}`} stroke={MAPC.cliff} strokeWidth={1.6} strokeLinecap="round" />
      <Path d={teeth.join('')} stroke={MAPC.cliff} strokeWidth={1} />
    </G>
  );
}

/** Scale bar: alternating blocks. Metric 0-1 km in 250 m blocks, imperial 0-1 mile in quarters. */
export function ScaleBar({ x, y, m, text = '#1A1A1A', size = 9 }: { x: number; y: number; m: TopoMap; text?: string; size?: number }) {
  const imperial = m.unit === 'ft';
  const total = imperial ? 1609.34 : 1000;
  const W = total / m.spec.mPerU;
  const n = 4;
  const bw = W / n;
  return (
    <G>
      {Array.from({ length: n }, (_, i) => (
        <Rect key={i} x={x + i * bw} y={y} width={bw} height={4.5} fill={i % 2 ? '#FFFFFF' : MAPC.ink} stroke={MAPC.ink} strokeWidth={0.8} />
      ))}
      {Array.from({ length: n + 1 }, (_, i) => {
        const lbl = imperial ? ['0', '¼', '½', '¾', '1 mi'][i] : ['0', '250', '500', '750', '1 km'][i];
        return (
          <SvgText key={i} x={x + i * bw} y={y + 6 + size} fontSize={size} fontFamily={fonts.heavy} fontWeight="800" fill={text} textAnchor="middle">
            {lbl}
          </SvgText>
        );
      })}
    </G>
  );
}

/** Map north arrow plus a declination diagram (MN at its real angle, labelled). decl > 0 = east. */
export function NorthArrow({ x, y, decl, text = '#1A1A1A', size = 9 }: { x: number; y: number; decl?: number; text?: string; size?: number }) {
  return (
    <G>
      <Line x1={x} y1={y + 22} x2={x} y2={y} stroke={MAPC.ink} strokeWidth={1.4} />
      <Polygon points={`${x},${y - 4} ${x - 4},${y + 5} ${x + 4},${y + 5}`} fill={MAPC.ink} />
      <SvgText x={x} y={y - 6} fontSize={size} fontFamily={fonts.black} fontWeight="900" fill={text} textAnchor="middle">
        N
      </SvgText>
      {decl !== undefined && decl !== 0 && (
        <G>
          <G transform={`rotate(${decl} ${x} ${y + 22})`}>
            <Line x1={x} y1={y + 22} x2={x} y2={y + 2} stroke={MAPC.grid} strokeWidth={1.4} strokeDasharray="2.5 1.5" />
            <Path d={`M${x - 2.5} ${y + 6} L${x} ${y + 1} L${x + 2.5} ${y + 6}`} stroke={MAPC.grid} strokeWidth={1.3} fill="none" />
          </G>
          <SvgText x={x + (decl > 0 ? 7 : -7)} y={y + 12} fontSize={size - 1} fontFamily={fonts.heavy} fontWeight="800" fill={MAPC.grid} textAnchor={decl > 0 ? 'start' : 'end'}>
            {`MN ${Math.abs(decl)}°${decl > 0 ? 'E' : 'W'}`}
          </SvgText>
        </G>
      )}
    </G>
  );
}

/** Compact legend: symbol + word, laid out in rows inside width w. */
export function Legend({ x, y, w, m, text = '#E9EEF2', size = 10 }: { x: number; y: number; w: number; m: TopoMap; text?: string; size?: number }) {
  const unit = m.unit;
  const items: { k: string; label: string }[] = [
    { k: 'contour', label: `Contour ${m.interval} ${unit}` },
    { k: 'index', label: `Index ${m.interval * 5} ${unit}` },
    { k: 'stream', label: 'Stream' },
    { k: 'lake', label: 'Lake' },
    { k: 'forest', label: 'Forest' },
    { k: 'trail', label: 'Trail' },
    { k: 'road', label: 'Road' },
    { k: 'bldg', label: 'Building' },
    { k: 'peak', label: 'Summit' },
  ];
  const cols = w > 300 ? 3 : 3;
  const cw = w / cols;
  const rh = size + 5;
  return (
    <G>
      {items.map((it, i) => {
        const cx = x + (i % cols) * cw;
        const cy = y + Math.floor(i / cols) * rh;
        let sym = null;
        switch (it.k) {
          case 'contour':
            sym = <Path d={`M${cx} ${cy} q5 -4 10 0 t10 0`} stroke={MAPC.contour} strokeWidth={1} fill="none" />;
            break;
          case 'index':
            sym = <Path d={`M${cx} ${cy} q5 -4 10 0 t10 0`} stroke={MAPC.index} strokeWidth={2} fill="none" />;
            break;
          case 'stream':
            sym = <Path d={`M${cx} ${cy} q5 -4 10 0 t10 0`} stroke={MAPC.water} strokeWidth={1.6} fill="none" />;
            break;
          case 'lake':
            sym = <Rect x={cx} y={cy - 4} width={20} height={8} rx={4} fill={MAPC.lakeFill} stroke={MAPC.lakeLine} strokeWidth={1} />;
            break;
          case 'forest':
            sym = <Rect x={cx} y={cy - 4} width={20} height={8} rx={2} fill={MAPC.forest} />;
            break;
          case 'trail':
            sym = <Line x1={cx} y1={cy} x2={cx + 20} y2={cy} stroke={text} strokeWidth={1.4} strokeDasharray="4 2.5" />;
            break;
          case 'road':
            sym = (
              <G>
                <Line x1={cx} y1={cy} x2={cx + 20} y2={cy} stroke="#000" strokeWidth={4.5} />
                <Line x1={cx} y1={cy} x2={cx + 20} y2={cy} stroke={MAPC.road} strokeWidth={2.6} />
              </G>
            );
            break;
          case 'bldg':
            sym = <Rect x={cx + 7} y={cy - 3} width={6} height={6} fill={text} />;
            break;
          case 'peak':
            sym = <Polygon points={`${cx + 10},${cy - 4} ${cx + 6},${cy + 3} ${cx + 14},${cy + 3}`} fill={text} />;
            break;
        }
        return (
          <G key={it.k}>
            {sym}
            <SvgText x={cx + 24} y={cy + size * 0.36} fontSize={size} fontFamily={fonts.bold} fontWeight="700" fill={text}>
              {it.label}
            </SvgText>
          </G>
        );
      })}
    </G>
  );
}

/** Map distance (units) to display string. */
export function fmtDist(m: TopoMap, units: number) {
  const meters = units * m.spec.mPerU;
  if (m.unit === 'ft') return `${(meters / 1609.34).toFixed(2)} mi`;
  return meters >= 1000 ? `${(meters / 1000).toFixed(2)} km` : `${Math.round(meters)} m`;
}
export const toFeet = (m: number) => m * FT;

/** Small location marker with a letter. */
export function MapPin({ x, y, label, color = '#E8402A', r = 6 }: { x: number; y: number; label: string; color?: string; r?: number }) {
  return (
    <G>
      <Circle cx={x} cy={y} r={r + 1.6} fill="#FFFFFF" opacity={0.9} />
      <Circle cx={x} cy={y} r={r} fill="none" stroke={color} strokeWidth={2} />
      <Circle cx={x} cy={y} r={1.4} fill={color} />
      <SvgText x={x + r + 3} y={y - r + 2} fontSize={11} fontFamily={fonts.black} fontWeight="900" fill={color} stroke="#FFFFFF" strokeWidth={2.6} strokeLinejoin="round">
        {label}
      </SvgText>
      <SvgText x={x + r + 3} y={y - r + 2} fontSize={11} fontFamily={fonts.black} fontWeight="900" fill={color}>
        {label}
      </SvgText>
    </G>
  );
}
