import type { ComponentType, ReactNode } from 'react';
import { Circle, ClipPath, Defs, Ellipse, G, Line, Path, Polygon, RadialGradient, Rect, Stop } from 'react-native-svg';
import { colors } from '@/src/theme';
import { Arrow, Check, Cross, Lbl, OUT, Txt, type VP, clamp, eseg, lerp, phaseOf, seg } from './kit';
import { GRANITE } from '@/src/games/topo/map/presets';
import { buildMap, indexLabels, isForest, lineLength, pointAlong, type Pt, type TopoMap } from '@/src/games/topo/map/terrain';
import { MAPC, TopoMapArt } from '@/src/games/topo/map/MapArt';
import { BaseplateCompass } from '@/src/games/compass/CompassArt';

/* ------------------------------------------------------------------ shared bits */

const BROWN = MAPC.contour;
const BLUE = MAPC.water;
const PAPER = MAPC.paper;
const PURPLE = '#B03AD0';

let _m: TopoMap | null = null;
const gm = () => (_m ??= buildMap(GRANITE));

/** a 4:3 window onto the example topo map, scaled to the 200x150 visual */
function MapCrop({ x, y, w, id, children, labels = true }: { x: number; y: number; w: number; id: string; children?: ReactNode; labels?: boolean }) {
  const k = 200 / w;
  return (
    <G>
      <Defs>
        <ClipPath id={id}>
          <Rect x={0} y={0} width={200} height={150} />
        </ClipPath>
      </Defs>
      <G clipPath={`url(#${id})`}>
        <G transform={`scale(${k}) translate(${-x} ${-y})`}>
          <TopoMapArt m={gm()} contourLabels={labels} />
          {children}
        </G>
      </G>
      <Rect x={0.5} y={0.5} width={199} height={149} fill="none" stroke={OUT} strokeWidth={1} />
    </G>
  );
}

/** convert map units in a crop to visual units */
const cropPt = (p: Pt, x: number, y: number, w: number) => ({ x: (p.x - x) * (200 / w), y: (p.y - y) * (200 / w) });

function Paper({ children }: { children: ReactNode }) {
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill={PAPER} />
      {children}
    </G>
  );
}

/* ================================================================== nv-1: reading a map */

/* LEGEND: callouts cycle over a real piece of topo map. */
function NvTopoLegend({ t }: VP) {
  const m = gm();
  const X = 70;
  const Y = 60;
  const W = 280;
  const pk = m.peaks[0];
  const st = m.streams.slice().sort((a, b) => lineLength(b) - lineLength(a))[1] ?? m.streams[0];
  const stp = pointAlong(st, lineLength(st) * 0.4);
  const tr = pointAlong(m.trails[0].pts, lineLength(m.trails[0].pts) * 0.55);
  const lab = indexLabels(m).find((l) => l.x > X + 30 && l.x < X + W - 30 && l.y > Y + 30 && l.y < Y + 180) ?? { x: 200, y: 150 };
  let fp: Pt = { x: 120, y: 120 };
  for (let yy = Y + 40; yy < Y + 190; yy += 10)
    for (let xx = X + 20; xx < X + W - 20; xx += 10)
      if (isForest(m, xx, yy) && isForest(m, xx + 8, yy) && isForest(m, xx, yy + 8)) {
        fp = { x: xx + 4, y: yy + 4 };
        yy = 9999;
        break;
      }
  const lake = m.lake ? m.lake.reduce((a, p) => ({ x: a.x + p.x / m.lake!.length, y: a.y + p.y / m.lake!.length }), { x: 0, y: 0 }) : { x: 140, y: 260 };
  const thin = m.levels.find((l) => !l.index && l.z % 100 === 60)?.lines.flat().find((p) => p.x > X + 60 && p.x < X + W - 60 && p.y > Y + 40 && p.y < Y + 170) ?? { x: 200, y: 200 };
  const items: { p: Pt; text: string; color: string }[] = [
    { p: pk, text: 'SUMMIT ▲ + SPOT HEIGHT', color: colors.text },
    { p: thin, text: 'CONTOUR: EVERY 20 m', color: '#E8A060' },
    { p: lab, text: 'INDEX LINE: THICK, LABELLED', color: '#E8A060' },
    { p: stp, text: 'STREAM (BLUE)', color: '#7EC0FF' },
    { p: lake, text: 'LAKE (BLUE)', color: '#7EC0FF' },
    { p: fp, text: 'FOREST (GREEN)', color: colors.green },
    { p: tr, text: 'TRAIL (BLACK DASH)', color: colors.text },
  ];
  const i = Math.floor(t / 1.6) % items.length;
  const it = items[i];
  const q = cropPt(it.p, X, Y, W);
  const ly = q.y > 75 ? 16 : 136;
  return (
    <G>
      <MapCrop x={X} y={Y} w={W} id="nvLegClip" />
      <Circle cx={q.x} cy={q.y} r={7 + Math.sin(t * 6)} fill="none" stroke="#E8402A" strokeWidth={2.2} />
      <Line x1={q.x} y1={q.y + (ly < q.y ? -8 : 8)} x2={clamp(q.x, 50, 150)} y2={ly + (ly < q.y ? 6 : -6)} stroke="#E8402A" strokeWidth={1.5} />
      <Lbl x={clamp(q.x, 62, 138)} y={ly} text={it.text} color={it.color} size={8} />
    </G>
  );
}

/* SCALE: ruler vs scale bar, metric then US. */
function NvTopoScale({ t }: VP) {
  const T = t % 8;
  const us = T > 4;
  const x0 = 26;
  const L = 148;
  const k = us ? eseg(T, 4.4, 6.2) : eseg(T, 0.4, 2.6);
  return (
    <Paper>
      <Txt x={100} y={18} text={us ? 'US QUAD 1:24,000' : 'MAP SCALE 1:25,000'} size={11} color={OUT} />
      {/* ruler */}
      <Rect x={x0 - 6} y={34} width={L + 12} height={22} rx={3} fill="#F7E7A8" stroke={OUT} strokeWidth={1.2} />
      {Array.from({ length: us ? 9 : 41 }, (_, j) => {
        const x = x0 + (L * j) / (us ? 8 : 40);
        const big = us ? j % 4 === 0 : j % 10 === 0;
        return <Line key={j} x1={x} y1={34} x2={x} y2={34 + (big ? 10 : us ? 7 : 4)} stroke={OUT} strokeWidth={big ? 1.2 : 0.6} />;
      })}
      {(us ? [0, 1, 2] : [0, 1, 2, 3, 4]).map((n) => (
        <Txt key={n} x={x0 + (L * n) / (us ? 2 : 4)} y={53} text={us ? `${n} in` : `${n} cm`} size={6.5} color={OUT} />
      ))}
      {/* ground */}
      {Array.from({ length: 4 }, (_, j) => (
        <Rect key={j} x={x0 + (L * j) / 4} y={80} width={L / 4} height={7} fill={j % 2 ? '#FFFFFF' : OUT} stroke={OUT} strokeWidth={1} />
      ))}
      {(us ? ['0', '1,000', '2,000', '3,000', '4,000 ft'] : ['0', '250', '500', '750', '1 km']).map((s2, n) => (
        <Txt key={n} x={x0 + (L * n) / 4} y={98} text={s2} size={7} color={OUT} />
      ))}
      <Rect x={x0} y={63} width={L * k} height={5} fill="#E8402A" />
      <Line x1={x0 + L * k} y1={34} x2={x0 + L * k} y2={90} stroke="#E8402A" strokeWidth={1.5} />
      <Lbl x={100} y={118} text={us ? '1 INCH = 2,000 FEET' : '1 cm = 250 m · 4 cm = 1 km'} size={9} />
      <Lbl x={100} y={136} text={us ? '1:24,000 = 1 in on map, 24,000 in real' : 'BEST: READ THE SCALE BAR'} size={8} color={colors.gold} />
    </Paper>
  );
}

/* CONTOURS: a hill sliced at equal heights; each slice drops to a ring on the map. */
function NvTopoContours({ t }: VP) {
  const T = t % 8;
  const hill = (x: number) => {
    // steep west face, gentle east slope
    if (x < 40 || x > 190) return 0;
    if (x < 80) return Math.pow((x - 40) / 40, 1.4) * 52;
    return 52 * Math.pow(1 - (x - 80) / 110, 1.6);
  };
  const pts: string[] = [];
  for (let x = 30; x <= 195; x += 3) pts.push(`${x},${70 - hill(x)}`);
  const n = 4;
  const shown = Math.floor(seg(T, 0.4, 4.4) * n + 0.0001);
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill={colors.surface} />
      <Txt x={8} y={12} text="SIDE VIEW" size={7} color={colors.textDim} anchor="start" />
      <Polygon points={`30,70 ${pts.join(' ')} 195,70`} fill="#6B4A2A" stroke={OUT} strokeWidth={1.4} />
      <Rect x={0} y={78} width={200} height={72} fill={PAPER} />
      <Txt x={8} y={90} text="MAP VIEW" size={7} color="#6A5A4A" anchor="start" />
      {Array.from({ length: n }, (_, j) => {
        const z = 10 + j * 12;
        // find x range where hill > z
        let xa = 0;
        let xb = 0;
        for (let x = 40; x <= 190; x += 0.5) {
          if (hill(x) >= z && !xa) xa = x;
          if (hill(x) >= z) xb = x;
        }
        const on = j < shown;
        const cx = (xa + xb) / 2;
        const rx = (xb - xa) / 2;
        return (
          <G key={j} opacity={on ? 1 : 0.15}>
            <Line x1={xa - 6} y1={70 - z} x2={xb + 6} y2={70 - z} stroke="#E8A060" strokeWidth={1} strokeDasharray="3 2" />
            <Line x1={xa} y1={70 - z} x2={xa} y2={114 - rx * 0} stroke="#E8A060" strokeWidth={0.5} opacity={0.5} />
            <Ellipse cx={cx} cy={114} rx={rx} ry={Math.max(4, rx * 0.42)} fill="none" stroke={BROWN} strokeWidth={j === 0 ? 1.8 : 1.1} />
          </G>
        );
      })}
      {T > 4.6 && <Lbl x={50} y={142} text="STEEP: CLOSE" size={7.5} color={colors.red} />}
      {T > 5.4 && <Lbl x={152} y={142} text="GENTLE: WIDE" size={7.5} color={colors.green} />}
    </G>
  );
}

/* INDEX LINES: every 5th line is thick and labelled; count up from it to read a height. */
function NvTopoIndex({ t }: VP) {
  const T = t % 8;
  const zs = Array.from({ length: 10 }, (_, j) => 900 + j * 20);
  const cx = 112;
  const cy = 74;
  const counted = Math.floor(seg(T, 1.6, 4.6) * 3.999);
  const X = { x: cx - 30, y: cy + 4 };
  return (
    <Paper>
      {zs.map((z, j) => {
        const r = 92 - j * 8.6;
        const idx = z % 100 === 0;
        const hot = T > 1.6 && z >= 1000 && z <= 1000 + counted * 20 && z <= 1040;
        return (
          <G key={z}>
            <Ellipse cx={cx + j * 1.5} cy={cy} rx={r} ry={r * 0.62} fill="none" stroke={hot ? '#E8402A' : idx ? MAPC.index : BROWN} strokeWidth={idx ? 2 : 0.9} />
            {idx && (
              <G>
                <Rect x={cx + j * 1.5 + r - 11} y={cy - 5} width={22} height={10} fill={PAPER} />
                <Txt x={cx + j * 1.5 + r} y={cy + 3} text={`${z}`} size={8} color={MAPC.index} />
              </G>
            )}
          </G>
        );
      })}
      <Path d={`M${X.x - 4} ${X.y - 4} L${X.x + 4} ${X.y + 4} M${X.x + 4} ${X.y - 4} L${X.x - 4} ${X.y + 4}`} stroke="#E8402A" strokeWidth={2.2} />
      <Txt x={X.x - 8} y={X.y - 6} text="X" size={8} color="#E8402A" />
      <Lbl x={100} y={12} text="INTERVAL 20 m · INDEX EVERY 100 m" size={7.5} />
      <Lbl x={100} y={138} text={T < 1.6 ? 'FIND AN INDEX LINE: 1000' : T < 4.8 ? ['1,000', '1,020', '1,040', '1,040'][counted] + ' m …' : 'X ≈ 1,050 m (between lines)'} size={8.5} color={T > 4.8 ? colors.gold : colors.text} />
    </Paper>
  );
}

/* LANDFORMS: summit, saddle, ridge, valley. */
function NvTopoShapes({ t }: VP) {
  const i = Math.floor(t / 2) % 4;
  const panel = (k: number, x: number, y: number, title: string, body: ReactNode) => (
    <G>
      <Rect x={x + 2} y={y + 2} width={96} height={71} rx={6} fill={PAPER} stroke={k === i ? '#E8402A' : '#9A8A70'} strokeWidth={k === i ? 2.5 : 1} />
      {body}
      <Lbl x={x + 50} y={y + 66} text={title} size={7.5} color={k === i ? colors.gold : colors.text} />
    </G>
  );
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill={colors.surface} />
      {panel(
        0,
        0,
        0,
        'SUMMIT: RINGS',
        <G>
          {[30, 21, 12, 5].map((r, j) => (
            <Ellipse key={j} cx={50} cy={30} rx={r * 1.25} ry={r * 0.8} fill="none" stroke={BROWN} strokeWidth={j === 0 ? 1.6 : 1} />
          ))}
          <Polygon points="50,26 47,32 53,32" fill={OUT} />
        </G>,
      )}
      {panel(
        1,
        100,
        0,
        'SADDLE: HOURGLASS',
        <G>
          {[-1, 1].map((d) => [13, 7].map((r, j) => <Ellipse key={`${d}${j}`} cx={150 + d * 24} cy={30} rx={r * 1.2} ry={r} fill="none" stroke={BROWN} strokeWidth={1} />))}
          <Path d="M112 12 Q150 30 188 12 M112 50 Q150 30 188 50" stroke={BROWN} strokeWidth={1} fill="none" />
          <Path d="M106 8 Q150 22 194 8 M106 54 Q150 38 194 54" stroke={BROWN} strokeWidth={1} fill="none" />
          {i === 1 && <Circle cx={150} cy={30} r={3.5} fill="#E8402A" />}
        </G>,
      )}
      {panel(
        2,
        0,
        75,
        'RIDGE: V POINTS DOWN',
        <G>
          {[0, 1, 2, 3].map((j) => (
            <Path key={j} d={`M${14 + j * 6} ${80} Q50 ${108 + j * 8} ${86 - j * 6} 80`} stroke={BROWN} strokeWidth={1} fill="none" />
          ))}
          <Txt x={50} y={86} text="HIGH" size={6} color="#6A4A2A" />
          {i === 2 && <Arrow x1={50} y1={112} x2={50} y2={128} color={colors.gold} w={2} />}
        </G>,
      )}
      {panel(
        3,
        100,
        75,
        'VALLEY: V POINTS UP',
        <G>
          {[0, 1, 2, 3].map((j) => (
            <Path key={j} d={`M${108} ${100 + j * 8} L150 ${82 + j * 8} L192 ${100 + j * 8}`} stroke={BROWN} strokeWidth={1} fill="none" />
          ))}
          <Line x1={150} y1={80} x2={150} y2={130} stroke={BLUE} strokeWidth={1.6} />
          <Txt x={170} y={86} text="HIGH" size={6} color="#6A4A2A" />
        </G>,
      )}
    </G>
  );
}

/* STREAMS: contour V's point upstream; water flows away from the tips. */
function NvTopoStream({ t }: VP) {
  const zs = [720, 700, 680, 660, 640, 620];
  return (
    <Paper>
      {zs.map((z, j) => {
        const y = 18 + j * 21;
        const idx = z === 700;
        return (
          <G key={z}>
            <Path d={`M8 ${y + 20} Q60 ${y + 18} 100 ${y} Q140 ${y + 18} 192 ${y + 20}`} stroke={idx ? MAPC.index : BROWN} strokeWidth={idx ? 1.8 : 1} fill="none" />
            <Txt x={20} y={y + 17} text={`${z}`} size={6.5} color={MAPC.index} />
          </G>
        );
      })}
      <Line x1={100} y1={14} x2={100} y2={148} stroke={BLUE} strokeWidth={2.2} />
      {[0, 1, 2, 3].map((k) => {
        const ph = (t * 0.45 + k / 4) % 1;
        return <Circle key={k} cx={100} cy={18 + ph * 128} r={2.4} fill="#FFFFFF" stroke={BLUE} strokeWidth={1.2} />;
      })}
      <Arrow x1={140} y1={70} x2={140} y2={108} color={BLUE} w={2.5} />
      <Lbl x={150} y={60} text="FLOW: DOWNHILL" size={7.5} color="#7EC0FF" />
      <Lbl x={56} y={10} text="V TIPS POINT UPSTREAM" size={7.5} color={colors.gold} />
      <Lbl x={160} y={128} text="HIGH ↑  LOW ↓" size={7} />
    </Paper>
  );
}

/* MEASURE: string along every bend, then laid straight on the scale bar. */
function NvTopoMeasure({ t }: VP) {
  const T = t % 8;
  const trail: Pt[] = [
    { x: 22, y: 112 },
    { x: 44, y: 100 },
    { x: 34, y: 84 },
    { x: 62, y: 76 },
    { x: 52, y: 58 },
    { x: 84, y: 52 },
    { x: 78, y: 34 },
    { x: 120, y: 30 },
    { x: 150, y: 22 },
  ];
  const L = lineLength(trail);
  const kTrace = eseg(T, 0.4, 3.2);
  const kLay = eseg(T, 3.6, 5);
  const traced: Pt[] = [];
  let acc = 0;
  for (let i = 0; i < trail.length; i++) {
    if (i) acc += Math.hypot(trail[i].x - trail[i - 1].x, trail[i].y - trail[i - 1].y);
    if (acc <= L * kTrace) traced.push(trail[i]);
  }
  traced.push(pointAlong(trail, L * kTrace));
  // scale: 1 km = 60 units; trail length in km
  const km = 1.8;
  const unit = 60;
  const sx = 24;
  const sy = 132;
  return (
    <Paper>
      <Path d={trail.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join('')} stroke={OUT} strokeWidth={1.4} strokeDasharray="4 2.5" fill="none" />
      <Line x1={trail[0].x} y1={trail[0].y} x2={trail[trail.length - 1].x} y2={trail[trail.length - 1].y} stroke="#6A6A6A" strokeWidth={0.8} strokeDasharray="2 2" />
      {kLay < 0.05 && <Path d={traced.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join('')} stroke="#E8402A" strokeWidth={2.2} fill="none" strokeLinecap="round" />}
      <Txt x={18} y={124} text="A" size={9} color="#E8402A" />
      <Txt x={158} y={22} text="B" size={9} color="#E8402A" />
      {/* scale bar */}
      {[0, 1, 2, 3].map((j) => (
        <Rect key={j} x={sx + j * (unit / 2)} y={sy} width={unit / 2} height={5} fill={j % 2 ? '#FFFFFF' : OUT} stroke={OUT} strokeWidth={0.8} />
      ))}
      {['0', '0.5', '1', '1.5', '2 km'].map((s2, j) => (
        <Txt key={j} x={sx + (j * unit) / 2} y={sy + 14} text={s2} size={6.5} color={OUT} />
      ))}
      {kLay > 0.05 && <Line x1={sx} y1={sy - 4} x2={sx + unit * km * kLay} y2={sy - 4} stroke="#E8402A" strokeWidth={2.4} strokeLinecap="round" />}
      {T > 5.2 && <Lbl x={150} y={96} text="TRAIL ≈ 1.8 km" size={8.5} color={colors.gold} />}
      {T > 5.8 && <Lbl x={150} y={112} text="STRAIGHT: ONLY 1.3 km" size={7} color={colors.textDim} />}
    </Paper>
  );
}

/* PROFILE: drop each contour crossing onto a graph, join the dots. */
function NvTopoProfile({ t }: VP) {
  const T = t % 8;
  const cx = 90;
  const cy = 36;
  const zs = [0, 1, 2, 3, 4];
  const P = { x: 14, y: 36 };
  const Q = { x: 186, y: 36 };
  // rings offset east so the west side is steep
  const rings = zs.map((j) => ({ rx: 70 - j * 13, off: j * 4 }));
  const xs: { x: number; z: number }[] = [];
  rings.forEach((r, j) => {
    xs.push({ x: cx + r.off - r.rx, z: j });
    xs.push({ x: cx + r.off + r.rx, z: j });
  });
  xs.sort((a, b) => a.x - b.x);
  const shown = Math.floor(seg(T, 0.8, 4.8) * xs.length);
  const gy = (z: number) => 138 - z * 14;
  return (
    <Paper>
      {rings.map((r, j) => (
        <Ellipse key={j} cx={cx + r.off} cy={cy} rx={r.rx} ry={Math.max(4, r.rx * 0.36)} fill="none" stroke={BROWN} strokeWidth={1} />
      ))}
      <Line x1={P.x} y1={P.y} x2={Q.x} y2={Q.y} stroke="#E8402A" strokeWidth={1.4} />
      <Txt x={P.x - 6} y={P.y + 3} text="P" size={8} color="#E8402A" />
      <Txt x={Q.x + 7} y={Q.y + 3} text="Q" size={8} color="#E8402A" />
      <Line x1={14} y1={138} x2={186} y2={138} stroke="#6A5A4A" strokeWidth={0.8} />
      {xs.slice(0, shown).map((p, k) => (
        <G key={k}>
          <Line x1={p.x} y1={cy} x2={p.x} y2={gy(p.z)} stroke="#E8A060" strokeWidth={0.5} strokeDasharray="2 2" />
          <Circle cx={p.x} cy={gy(p.z)} r={2} fill="#E8402A" />
        </G>
      ))}
      {shown >= xs.length && <Path d={`M${xs[0].x} ${gy(0)} ${xs.map((p) => `L${p.x} ${gy(p.z)}`).join(' ')}`} stroke="#6B4A2A" strokeWidth={2} fill="none" />}
      {T > 5.2 && <Lbl x={100} y={86} text="STEEP WEST, GENTLE EAST" size={7.5} color={colors.gold} />}
    </Paper>
  );
}

/* ================================================================== nv-2: compass basics */

const PARTS: { k: 'dot' | 'bezel' | 'index' | 'arrow' | 'lines' | 'needle' | 'edge'; name: string; what: string }[] = [
  { k: 'dot', name: 'TRAVEL ARROW', what: 'Points where you go' },
  { k: 'bezel', name: 'BEZEL', what: 'Turns, 0–360°' },
  { k: 'index', name: 'INDEX LINE', what: 'Read the bearing here' },
  { k: 'arrow', name: 'ORIENTING ARROW', what: 'The "shed"' },
  { k: 'lines', name: 'ORIENTING LINES', what: 'Match map grid' },
  { k: 'needle', name: 'NEEDLE', what: 'Red = magnetic north' },
  { k: 'edge', name: 'BASEPLATE EDGE', what: 'Ruler, map lines' },
];

function NvCompassParts({ t }: VP) {
  const i = Math.floor(t / 1.6) % PARTS.length;
  const p = PARTS[i];
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill={colors.surface} />
      <BaseplateCompass x={62} y={86} R={24} bezel={30} needle={-30} highlight={p.k} labels={false} />
      <Txt x={138} y={62} text={p.name} size={9.5} color={colors.gold} />
      <Txt x={138} y={78} text={p.what} size={8} color={colors.text} />
      {PARTS.map((q, j) => (
        <Circle key={q.k} cx={114 + j * 8} cy={96} r={2.5} fill={j === i ? colors.gold : colors.borderHi} />
      ))}
    </G>
  );
}

/* RED IN THE SHED: needle swings into the orienting arrow; white end in = 180° wrong. */
function NvCompassShed({ t }: VP) {
  const T = t % 7;
  const bez = 60;
  const target = T < 4 ? -bez : -bez + 180;
  const k = T < 4 ? eseg(T, 0.2, 2.2) : eseg(T, 4.2, 5.4);
  const from = T < 4 ? -bez + 70 : -bez;
  const wob = T < 4 ? Math.sin(T * 7) * Math.max(0, 2.4 - T) * 6 : 0;
  const needle = lerp(from, target, k) + wob;
  const ok = T > 2.4 && T < 4;
  const bad = T > 5.4;
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill={colors.surface} />
      <BaseplateCompass x={64} y={88} R={26} bezel={bez} needle={needle} labels={false} />
      <Txt x={142} y={56} text="ORIENTING ARROW" size={8} color="#FF8A7A" />
      <Txt x={142} y={68} text="= THE SHED" size={8} color={colors.textDim} />
      {ok && (
        <G>
          <Check x={142} y={92} r={9} />
          <Txt x={142} y={116} text="RED IN THE SHED" size={9} color={colors.green} />
        </G>
      )}
      {bad && (
        <G>
          <Cross x={142} y={92} r={9} />
          <Txt x={142} y={116} text="WHITE IN: 180° OFF" size={8.5} color={colors.red} />
        </G>
      )}
    </G>
  );
}

/* DEGREES: clockwise from north. */
function NvCompassDegrees({ t }: VP) {
  const marks = [
    [0, 'N 0°'],
    [45, 'NE 45°'],
    [90, 'E 90°'],
    [135, 'SE 135°'],
    [180, 'S 180°'],
    [225, 'SW 225°'],
    [270, 'W 270°'],
    [315, 'NW 315°'],
  ] as const;
  const i = Math.floor(t / 1.1) % marks.length;
  const a = marks[i][0];
  const prev = marks[(i + marks.length - 1) % marks.length][0];
  const k = eseg(t % 1.1, 0, 0.5);
  const ang = i === 0 ? lerp(-45, 0, k) : lerp(prev, a, k);
  const cx = 100;
  const cy = 76;
  const r = 56;
  const rad = (ang * Math.PI) / 180;
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill={colors.surface} />
      <Circle cx={cx} cy={cy} r={r} fill="#EAF3F7" stroke={OUT} strokeWidth={2} />
      {Array.from({ length: 36 }, (_, j) => {
        const aa = (j * 10 * Math.PI) / 180;
        const big = j % 9 === 0;
        return <Line key={j} x1={cx + Math.sin(aa) * (r - (big ? 9 : 5))} y1={cy - Math.cos(aa) * (r - (big ? 9 : 5))} x2={cx + Math.sin(aa) * r} y2={cy - Math.cos(aa) * r} stroke={OUT} strokeWidth={big ? 1.6 : 0.8} />;
      })}
      {['N', 'E', 'S', 'W'].map((d, j) => (
        <Txt key={d} x={cx + Math.sin((j * Math.PI) / 2) * (r - 17)} y={cy - Math.cos((j * Math.PI) / 2) * (r - 17) + 3.5} text={d} size={10} color={d === 'N' ? colors.red : OUT} />
      ))}
      <Path d={`M${cx} ${cy} L${cx + Math.sin(rad) * (r - 6)} ${cy - Math.cos(rad) * (r - 6)}`} stroke="#E8402A" strokeWidth={3} strokeLinecap="round" />
      <Circle cx={cx} cy={cy} r={3} fill={OUT} />
      <Lbl x={100} y={142} text={marks[i][1]} size={10} color={colors.gold} />
      <Txt x={176} y={20} text="CLOCKWISE" size={7} color={colors.textDim} />
    </G>
  );
}

/* TAKE A BEARING: aim at the tree, turn the bezel till red is in the shed, read. */
function NvCompassTake({ t }: VP) {
  const T = t % 7;
  const brg = 50;
  const bez = lerp(0, brg, eseg(T, 1.4, 3.6));
  const step = phaseOf(T, [1.4, 3.8, 7]);
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill="#7FA35A" />
      <Rect x={0} y={0} width={200} height={34} fill="#9ED4F5" />
      <Polygon points="100,4 90,26 110,26" fill="#1F4A2A" stroke={OUT} strokeWidth={1.2} />
      <Rect x={98} y={26} width={4} height={8} fill="#5A3A22" />
      <Line x1={100} y1={34} x2={100} y2={50} stroke="#FFFFFF" strokeWidth={1.2} strokeDasharray="3 2" />
      <BaseplateCompass x={100} y={108} R={18} bezel={bez} needle={-brg} labels={false} />
      <Lbl x={160} y={62} text={['1 AIM ARROW AT TREE', '2 TURN BEZEL', '3 RED IN SHED: READ'][step]} size={7.5} color={step === 2 ? colors.gold : colors.text} />
      {step === 2 && <Lbl x={160} y={82} text="050°" size={12} color={colors.gold} />}
      <Lbl x={40} y={62} text="FLAT, AT CHEST" size={7} />
    </G>
  );
}

/* FOLLOW A BEARING: bezel preset, turn the whole body until red is in the shed, then walk. */
function NvCompassFollow({ t }: VP) {
  const T = t % 7.5;
  const bez = 120;
  const turn = lerp(0, bez, eseg(T, 0.8, 3.6));
  const walk = eseg(T, 4.4, 6.6) * 40;
  const a = (turn * Math.PI) / 180;
  const px = 70 + Math.sin(a) * walk;
  const py = 80 - Math.cos(a) * walk;
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill="#6E9450" />
      <Txt x={14} y={14} text="N" size={9} color={colors.red} />
      <Arrow x1={14} y1={36} x2={14} y2={18} color={colors.red} w={2} />
      <G transform={`translate(${px} ${py}) rotate(${turn})`}>
        <Ellipse cx={0} cy={0} rx={13} ry={8} fill="#3A6EA8" stroke={OUT} strokeWidth={1.5} />
        <Circle cx={0} cy={0} r={6} fill="#D9A57E" stroke={OUT} strokeWidth={1.4} />
      </G>
      <BaseplateCompass x={150} y={88} R={18} rot={0} bezel={bez} needle={-turn} labels={false} />
      <Lbl x={150} y={16} text="SET 120° FIRST" size={7.5} />
      <Lbl x={150} y={140} text={T < 3.8 ? 'TURN YOUR BODY' : 'RED IN SHED: WALK'} size={8} color={T < 3.8 ? colors.text : colors.green} />
    </G>
  );
}

/* BACK BEARING: ±180. */
function NvCompassBack({ t }: VP) {
  const T = t % 8;
  const second = T > 4;
  const out = second ? 300 : 60;
  const back = second ? 120 : 240;
  const k1 = second ? eseg(T, 4.2, 5.4) : eseg(T, 0.2, 1.4);
  const k2 = second ? eseg(T, 5.8, 7) : eseg(T, 1.8, 3);
  const c = { x: 100, y: 78 };
  const R = 52;
  const end = (b: number, k: number) => ({ x: c.x + Math.sin((b * Math.PI) / 180) * R * k, y: c.y - Math.cos((b * Math.PI) / 180) * R * k });
  const e1 = end(out, k1);
  const e2 = end(out, 1);
  const back2 = { x: e2.x + (c.x - e2.x) * k2, y: e2.y + (c.y - e2.y) * k2 };
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill={colors.surface} />
      <Circle cx={c.x} cy={c.y} r={R} fill="none" stroke={colors.border} strokeWidth={1} strokeDasharray="3 3" />
      <Txt x={c.x} y={c.y - R - 4} text="N" size={8} color={colors.red} />
      <Circle cx={c.x} cy={c.y} r={4} fill={colors.orange} stroke={OUT} strokeWidth={1.4} />
      {k1 > 0.05 && <Arrow x1={c.x} y1={c.y} x2={e1.x} y2={e1.y} color={colors.gold} w={2.5} />}
      {k2 > 0.05 && <Arrow x1={e2.x} y1={e2.y} x2={back2.x} y2={back2.y} color={colors.blue} w={2.5} />}
      <Lbl x={100} y={142} text={`${out}° ${out < 180 ? '+' : '−'} 180 = ${String(back).padStart(3, '0')}° BACK`} size={9} color={k2 > 0.9 ? colors.gold : colors.text} />
    </G>
  );
}

/* DECLINATION: true north vs magnetic north; east is least, west is best. */
function NvCompassDecl({ t }: VP) {
  const T = t % 9;
  const west = T > 4.5;
  const d = west ? -15 : 10;
  const k = west ? eseg(T, 4.6, 5.6) : eseg(T, 0.2, 1.2);
  const ang = d * k;
  const base = { x: 52, y: 124 };
  const L = 92;
  const mx = base.x + Math.sin((ang * Math.PI) / 180) * L;
  const my = base.y - Math.cos((ang * Math.PI) / 180) * L;
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill={colors.surface} />
      <Line x1={base.x} y1={base.y} x2={base.x} y2={base.y - L} stroke={colors.text} strokeWidth={2} />
      <Polygon points={`${base.x},${base.y - L - 7} ${base.x - 3},${base.y - L + 1} ${base.x + 3},${base.y - L + 1}`} fill={colors.text} />
      <Txt x={base.x} y={base.y - L - 10} text="★ TRUE N (MAP)" size={7} color={colors.text} />
      <Arrow x1={base.x} y1={base.y} x2={mx} y2={my} color={colors.red} w={2.2} />
      <Txt x={mx + (west ? -4 : 4)} y={my + 12} text="MAG N" size={7} color={colors.red} anchor={west ? 'end' : 'start'} />
      <Txt x={150} y={22} text={west ? '15° WEST' : '10° EAST'} size={10} color={colors.gold} />
      <Txt x={150} y={40} text="MAP 300°" size={8.5} color={colors.text} />
      <Txt x={150} y={54} text={west ? '+ 15 (west is best)' : '− 10 (east is least)'} size={7.5} color={colors.textDim} />
      <Lbl x={150} y={74} text={west ? 'SET 315°' : 'SET 290°'} size={10} color={colors.gold} />
      <Txt x={150} y={104} text="COMPASS → MAP:" size={7} color={colors.textDim} />
      <Txt x={150} y={116} text="do the reverse" size={7} color={colors.textDim} />
      <Txt x={150} y={140} text={west ? 'e.g. Maine ≈ 15° W' : 'e.g. Colorado ≈ 8° E'} size={7} color={colors.textMute} />
    </G>
  );
}

/* METAL: a phone beside the compass drags the needle off. */
function NvCompassMetal({ t }: VP) {
  const T = t % 7;
  const near = eseg(T, 1, 2.2) * (1 - eseg(T, 4.6, 5.6));
  const px = lerp(180, 112, near);
  const dev = 35 * near * near;
  const wob = Math.sin(T * 9) * 2 * near;
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill={colors.surface} />
      <BaseplateCompass x={64} y={92} R={22} bezel={0} needle={dev + wob} labels={false} />
      <G transform={`translate(${px} 96) rotate(-10)`}>
        <Rect x={-11} y={-19} width={22} height={38} rx={4} fill="#1C1F24" stroke={OUT} strokeWidth={1.6} />
        <Rect x={-8} y={-15} width={16} height={27} rx={2} fill="#3A6EA8" />
      </G>
      <Lbl x={100} y={16} text={near > 0.5 ? `NEEDLE PULLED ${Math.round(dev)}° OFF` : 'PHONE AWAY: TRUE READING'} size={8.5} color={near > 0.5 ? colors.red : colors.green} />
      <Lbl x={100} y={140} text="PHONES · KNIVES · BUCKLES · CARS" size={7.5} color={colors.textDim} />
    </G>
  );
}

/* ================================================================== nv-3: taking a bearing */

const BA = { x: 120, y: 205 };
const BB = { x: 205, y: 140 };
const BRG = (Math.atan2(BB.x - BA.x, -(BB.y - BA.y)) * 180) / Math.PI;
const CROP = { x: 70, y: 90, w: 200 };

function plateFor(rot: number, R: number) {
  const a = (rot * Math.PI) / 180;
  const HW = R * 1.18;
  return { x: BA.x + Math.cos(a) * HW + Math.sin(a) * (R * 1.5 - 3), y: BA.y + Math.sin(a) * HW - Math.cos(a) * (R * 1.5 - 3) };
}

/* PLACE: compass edge from A to B, travel arrow toward B. */
function NvBearPlace({ t }: VP) {
  const T = t % 6;
  const k = eseg(T, 0.4, 3);
  const rot = BRG * k;
  const g = plateFor(rot, 22);
  const st = { x: 240, y: 230 };
  const cx = lerp(st.x, g.x, k);
  const cy = lerp(st.y, g.y, k);
  const a = cropPt(BA, CROP.x, CROP.y, CROP.w);
  return (
    <G>
      <MapCrop x={CROP.x} y={CROP.y} w={CROP.w} id="nvBPclip" labels={false}>
        <Line x1={BA.x} y1={BA.y} x2={BB.x} y2={BB.y} stroke={PURPLE} strokeWidth={1.4} strokeDasharray="3 2" />
        <Circle cx={BA.x} cy={BA.y} r={4} fill="none" stroke={PURPLE} strokeWidth={2} />
        <Circle cx={BB.x} cy={BB.y} r={4} fill="none" stroke={PURPLE} strokeWidth={2} />
        <BaseplateCompass x={cx} y={cy} R={22} rot={rot} bezel={0} needle={0} showNeedle={false} labels={false} plateAlpha={0.6} />
      </MapCrop>
      <Txt x={a.x - 8} y={a.y + 4} text="A" size={10} color={PURPLE} />
      <Lbl x={100} y={140} text={T < 3.2 ? 'EDGE FROM A TO B' : 'TRAVEL ARROW POINTS TO B ✓'} size={8.5} color={T < 3.2 ? colors.text : colors.green} />
    </G>
  );
}

/* NORTH: turn the bezel until the orienting lines run along the grid lines, arrow to map north. */
function NvBearNorth({ t }: VP) {
  const T = t % 6;
  const bez = lerp(0, BRG, eseg(T, 0.6, 3.2));
  const g = plateFor(BRG, 22);
  const ok = T > 3.3;
  return (
    <G>
      <MapCrop x={CROP.x} y={CROP.y} w={CROP.w} id="nvBNclip" labels={false}>
        {ok && [80, 180].map((x) => <Line key={x} x1={x} y1={0} x2={x} y2={400} stroke="#2A8AFF" strokeWidth={2.4} opacity={0.55 + 0.4 * Math.sin(t * 6)} />)}
        <BaseplateCompass x={g.x} y={g.y} R={22} rot={BRG} bezel={bez} needle={0} showNeedle={false} labels={false} plateAlpha={0.6} />
      </MapCrop>
      <Lbl x={100} y={14} text="ORIENTING LINES ∥ GRID LINES" size={8} color={ok ? colors.green : colors.text} />
      <Lbl x={100} y={140} text={ok ? `ARROW TO MAP NORTH · READ ${String(Math.round(BRG)).padStart(3, '0')}°` : 'TURN THE BEZEL'} size={8} color={ok ? colors.gold : colors.text} />
    </G>
  );
}

/* DECLINATION ON THE BEARING: map 050, west adds, east subtracts. */
function NvBearDecl({ t }: VP) {
  const T = t % 8;
  const east = T > 4;
  const map = 50;
  const d = east ? -10 : 10;
  const k = east ? eseg(T, 4.8, 6) : eseg(T, 0.8, 2);
  const bez = map + d * k;
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill={colors.surface} />
      <BaseplateCompass x={56} y={92} R={22} bezel={bez} needle={-bez} labels={false} />
      <Txt x={142} y={26} text="MAP BEARING 050°" size={8.5} color={colors.text} />
      <Txt x={142} y={46} text={east ? 'DECLINATION 10° E' : 'DECLINATION 10° W'} size={8.5} color={colors.blue} />
      <Txt x={142} y={62} text={east ? 'east is least: − 10' : 'west is best: + 10'} size={8} color={colors.textDim} />
      <Lbl x={142} y={88} text={`SET ${String(Math.round(bez)).padStart(3, '0')}°`} size={12} color={k > 0.95 ? colors.gold : colors.text} />
      <Txt x={142} y={118} text="Then red in the shed," size={7.5} color={colors.textDim} />
      <Txt x={142} y={130} text="and walk." size={7.5} color={colors.textDim} />
    </G>
  );
}

const TREES: Pt[] = [
  { x: 30, y: 30 },
  { x: 60, y: 20 },
  { x: 150, y: 24 },
  { x: 176, y: 50 },
  { x: 24, y: 80 },
  { x: 48, y: 112 },
  { x: 160, y: 96 },
  { x: 182, y: 126 },
  { x: 136, y: 136 },
  { x: 70, y: 66 },
  { x: 128, y: 62 },
  { x: 40, y: 140 },
];

function Tree({ x, y, r = 7, on }: { x: number; y: number; r?: number; on?: boolean }) {
  return (
    <G>
      <Circle cx={x} cy={y} r={r} fill="#2E5A30" stroke={on ? colors.gold : '#0C1A0E'} strokeWidth={on ? 2.2 : 1} />
      <Circle cx={x - r * 0.3} cy={y - r * 0.3} r={r * 0.45} fill="#4A7E44" />
    </G>
  );
}
function Walker({ x, y, rot = 0 }: { x: number; y: number; rot?: number }) {
  return (
    <G transform={`translate(${x} ${y}) rotate(${rot})`}>
      <Circle cx={0} cy={0} r={5.5} fill={colors.orange} stroke={OUT} strokeWidth={1.4} />
      <Polygon points="0,-9 -3,-4 3,-4" fill={OUT} />
    </G>
  );
}

/* LEAPFROG: sight a tree on the line, walk to it, sight the next. */
function NvBearLeapfrog({ t }: VP) {
  const T = t % 8;
  const hops: Pt[] = [
    { x: 100, y: 138 },
    { x: 103, y: 104 },
    { x: 97, y: 70 },
    { x: 101, y: 36 },
    { x: 99, y: 8 },
  ];
  const n = hops.length - 1;
  const ph = (T / 8) * n;
  const i = Math.min(n - 1, Math.floor(ph));
  const f = eseg(ph - i, 0.35, 1);
  const p = { x: lerp(hops[i].x, hops[i + 1].x, f), y: lerp(hops[i].y, hops[i + 1].y, f) };
  return (
    <G>
      <Defs>
        <RadialGradient id="nvLeapFog" cx={p.x} cy={p.y} r={70} gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#DCE3E6" stopOpacity={0} />
          <Stop offset="0.6" stopColor="#DCE3E6" stopOpacity={0.15} />
          <Stop offset="1" stopColor="#DCE3E6" stopOpacity={0.96} />
        </RadialGradient>
      </Defs>
      <Rect x={0} y={0} width={200} height={150} fill="#5E8A48" />
      {TREES.map((tr, k) => (
        <Tree key={k} x={tr.x} y={tr.y} />
      ))}
      {hops.slice(1).map((h, k) => (
        <Tree key={`h${k}`} x={h.x + 7} y={h.y} on={k === i} />
      ))}
      <Line x1={100} y1={148} x2={100} y2={0} stroke="#FFFFFF" strokeWidth={1.2} strokeDasharray="4 3" opacity={0.8} />
      <Walker x={p.x} y={p.y} />
      <Rect x={0} y={0} width={200} height={150} fill="url(#nvLeapFog)" />
      <Lbl x={100} y={140} text="SIGHT · WALK · SIGHT AGAIN" size={8.5} />
      <Lbl x={160} y={14} text={`HOP ${i + 1}`} size={8} color={colors.gold} />
    </G>
  );
}

/* CATCHING FEATURE: miss the spring, hit the stream beyond, turn back. */
function NvBearCatch({ t }: VP) {
  const T = t % 8;
  const spring = { x: 112, y: 54 };
  const path: Pt[] = [
    { x: 80, y: 140 },
    { x: 92, y: 30 },
    { x: 104, y: 52 },
  ];
  const k1 = eseg(T, 0.3, 3.4);
  const k2 = eseg(T, 4.6, 6);
  const p = k2 > 0 ? { x: lerp(path[1].x, path[2].x, k2), y: lerp(path[1].y, path[2].y, k2) } : { x: lerp(path[0].x, path[1].x, k1), y: lerp(path[0].y, path[1].y, k1) };
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill="#6E9450" />
      <Path d="M0 30 Q50 20 100 28 T200 24" stroke={BLUE} strokeWidth={6} fill="none" />
      <Txt x={170} y={16} text="STREAM" size={8} color="#CFE8FF" />
      <Circle cx={spring.x} cy={spring.y} r={6} fill="#5FB4F0" stroke="#FFFFFF" strokeWidth={1.5} />
      <Txt x={spring.x + 26} y={spring.y + 3} text="SPRING" size={7.5} color={colors.text} />
      <Line x1={80} y1={140} x2={spring.x} y2={spring.y} stroke="#FFFFFF" strokeWidth={1} strokeDasharray="3 3" opacity={0.6} />
      <Walker x={p.x} y={p.y} rot={k2 > 0 ? 150 : 6} />
      {T > 3.4 && T < 4.6 && <Lbl x={100} y={48} text="HIT THE STREAM: TOO FAR!" size={8} color={colors.red} />}
      {T > 6 && <Check x={spring.x} y={spring.y - 16} r={7} />}
      <Lbl x={100} y={140} text="CATCHING FEATURE = STOP SIGN" size={8} />
    </G>
  );
}

/* HANDRAIL: follow a long feature to the goal. */
function NvBearHandrail({ t }: VP) {
  const T = t % 7;
  const k1 = eseg(T, 0.3, 2.4);
  const k2 = eseg(T, 2.8, 5.4);
  const y = 60;
  const p = k2 > 0 ? { x: lerp(70, 160, k2), y } : { x: 70, y: lerp(140, y, k1) };
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill="#5E8A48" />
      {TREES.map((tr, k) => (Math.abs(tr.y - y) > 12 ? <Tree key={k} x={tr.x} y={tr.y} r={6} /> : null))}
      <Path d={`M0 ${y + 4} Q60 ${y - 4} 120 ${y + 2} T200 ${y}`} stroke="#D8C49A" strokeWidth={6} fill="none" />
      <Rect x={160} y={y - 20} width={18} height={12} fill="#8A5A32" stroke={OUT} strokeWidth={1.2} />
      <Polygon points={`${158},${y - 20} ${169},${y - 28} ${180},${y - 20}`} fill="#4A3A30" stroke={OUT} strokeWidth={1.2} />
      <Walker x={p.x} y={p.y} rot={k2 > 0 ? 90 : 0} />
      <Lbl x={60} y={y - 16} text="TRAIL = HANDRAIL" size={8} color={colors.gold} />
      <Lbl x={100} y={140} text="TRAILS · STREAMS · FENCES · RIDGES" size={7.5} />
    </G>
  );
}

/* AIM OFF: dead on = which way? Aim left = turn right. */
function NvBearAimOff({ t }: VP) {
  const T = t % 8;
  const k = eseg(T, 0.4, 3.2);
  const k2 = eseg(T, 3.8, 5.4);
  const trailY = 34;
  const lane = (x0: number, aimX: number, label: string, good: boolean) => {
    const start = { x: x0 + 50, y: 140 };
    const hit = { x: aimX, y: trailY };
    const p = { x: lerp(start.x, hit.x, k), y: lerp(start.y, hit.y, k) };
    const j = { x: x0 + 50, y: trailY };
    const q = good && k2 > 0 ? { x: lerp(hit.x, j.x, k2), y: trailY } : p;
    return (
      <G>
        <Rect x={x0 + 1} y={0} width={98} height={150} fill="#6E9450" />
        <Line x1={x0} y1={trailY} x2={x0 + 100} y2={trailY} stroke="#D8C49A" strokeWidth={5} />
        <Line x1={j.x} y1={trailY} x2={j.x} y2={0} stroke="#D8C49A" strokeWidth={5} />
        <Circle cx={j.x} cy={trailY} r={4} fill="none" stroke={colors.gold} strokeWidth={2} />
        <Line x1={start.x} y1={start.y} x2={hit.x} y2={hit.y} stroke="#FFFFFF" strokeWidth={1} strokeDasharray="3 3" opacity={0.6} />
        <Walker x={q.x} y={q.y} rot={good && k2 > 0 ? 90 : 0} />
        <Lbl x={x0 + 50} y={128} text={label} size={7} />
        {k > 0.98 && !good && <Lbl x={x0 + 50} y={56} text="LEFT OR RIGHT?" size={7.5} color={colors.red} />}
        {k2 > 0.9 && good && <Check x={j.x} y={trailY + 16} r={6} />}
      </G>
    );
  };
  return (
    <G>
      {lane(0, 108 - 50 + 5, 'AIM DEAD ON', false)}
      {lane(100, 128, 'AIM 10° LEFT', true)}
      <Line x1={100} y1={0} x2={100} y2={150} stroke={OUT} strokeWidth={2} />
      {T > 5 && <Lbl x={150} y={60} text="SO TURN RIGHT" size={7.5} color={colors.green} />}
    </G>
  );
}

/** Extra lesson visuals. Key = the `visual` id used on a LessonSlide. */
export const navAVisuals: Record<string, ComponentType<VP>> = {
  nvTopoLegend: NvTopoLegend,
  nvTopoScale: NvTopoScale,
  nvTopoContours: NvTopoContours,
  nvTopoIndex: NvTopoIndex,
  nvTopoShapes: NvTopoShapes,
  nvTopoStream: NvTopoStream,
  nvTopoMeasure: NvTopoMeasure,
  nvTopoProfile: NvTopoProfile,
  nvCompassParts: NvCompassParts,
  nvCompassShed: NvCompassShed,
  nvCompassDegrees: NvCompassDegrees,
  nvCompassTake: NvCompassTake,
  nvCompassFollow: NvCompassFollow,
  nvCompassBack: NvCompassBack,
  nvCompassDecl: NvCompassDecl,
  nvCompassMetal: NvCompassMetal,
  nvBearPlace: NvBearPlace,
  nvBearNorth: NvBearNorth,
  nvBearDecl: NvBearDecl,
  nvBearLeapfrog: NvBearLeapfrog,
  nvBearCatch: NvBearCatch,
  nvBearHandrail: NvBearHandrail,
  nvBearAimOff: NvBearAimOff,
};
