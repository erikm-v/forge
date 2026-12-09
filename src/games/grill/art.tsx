import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, Line, Path, Polygon, Rect, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import { useGameLoop } from '../shared/scene';

export const OUT = '#0C1014';

/** Steak top surface, centred on 0,0 (about 110 x 61 viewBox units). */
export const STEAK_PATH = 'M -54 -6 C -56 -26 -20 -34 6 -31 C 34 -30 58 -22 56 0 C 55 20 30 31 0 30 C -28 30 -52 18 -54 -6 Z';
/** Visible thickness of the steak at the 3/4 angle. */
export const STEAK_T = 16;

export type Stop = [number, string];

function hexRgb(h: string) {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function mix(a: string, b: string, t: number) {
  const A = hexRgb(a);
  const B = hexRgb(b);
  const k = Math.max(0, Math.min(1, t));
  const c = A.map((v, i) => Math.round(v + (B[i] - v) * k));
  return `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

export function ramp(stops: Stop[], v: number) {
  if (v <= stops[0][0]) return stops[0][1];
  for (let i = 1; i < stops.length; i++) {
    if (v <= stops[i][0]) {
      const [a, ca] = stops[i - 1];
      const [b, cb] = stops[i];
      return mix(ca, cb, (v - a) / (b - a));
    }
  }
  return stops[stops.length - 1][1];
}

/** Crust 0 = raw, 0.55–0.85 golden-brown (goal), ≥1 burnt. */
const CRUST_STOPS: Stop[] = [
  [0, '#C9606A'],
  [0.3, '#CFA27C'],
  [0.6, '#B8742E'],
  [0.85, '#7A4220'],
  [1.05, '#3A2216'],
  [1.3, '#161211'],
];
export const crustColor = (c: number) => ramp(CRUST_STOPS, c);

const CORE_STOPS: Stop[] = [
  [20, '#9E1B32'],
  [50, '#C8263C'],
  [55, '#E0566A'],
  [60, '#D9918A'],
  [65, '#B9A196'],
  [70, '#9A8478'],
];
export const coreColor = (t: number) => ramp(CORE_STOPS, t);
export const sideColor = (core: number) => mix('#C04A58', '#8E7A70', (core - 25) / 45);

const TOP_SOOT = [
  [-30, -10],
  [-10, 8],
  [18, -14],
  [32, 6],
  [-4, -20],
  [8, 18],
  [-38, 10],
  [40, -8],
];
const BAND_SOOT = [
  [-42, 17],
  [-18, 27],
  [10, 29],
  [34, 21],
];
const MARKS = [-60, -36, -12, 12, 36, 60];

type SteakProps = {
  x: number;
  y: number;
  /** side index (0 = A, 1 = B) facing up */
  up: 0 | 1;
  crust: [number, number];
  soot: [number, number];
  core: number;
  /** flip progress 0..1, or <0 when not flipping */
  flip?: number;
  /** 0..1 heat under the steak while it sits on the grate (drives the glow + bubbles) */
  heatGlow?: number;
  t?: number;
  clipId: string;
  badge?: boolean;
  /** variant overrides (all optional; omitted = the base steak) */
  path?: string;
  thick?: number;
  paint?: (face: number, v: number) => string;
  side?: (core: number) => string;
  marks?: boolean;
  /** badge text override */
  label?: string;
  /** 0..1 wet sheen on the top surface */
  wet?: number;
  /** footprint half-width for shadow / glow / bubbles (default 60) */
  rx?: number;
};

/**
 * 3/4 view steak. TOP surface = the side facing up; the thin band at the bottom edge = the side
 * touching the grate (the one that is cooking). Middle band = cut edge of the meat.
 */
export function SteakArt(props: SteakProps) {
  const { x, y, up, crust, soot, core, flip = -1, heatGlow = 0, t = 0, clipId, badge = true } = props;
  const P = props.path ?? STEAK_PATH;
  const T = props.thick ?? STEAK_T;
  const paint = props.paint ?? ((_f: number, v: number) => crustColor(v));
  const side = props.side ?? sideColor;
  const R = props.rx ?? 60;
  const down = up === 0 ? 1 : 0;
  if (flip >= 0) {
    const a = flip * Math.PI;
    const c = Math.cos(a);
    const vis = c >= 0 ? up : down;
    const hid = vis === 0 ? 1 : 0;
    const sY = Math.max(0.08, Math.abs(c));
    const lift = Math.sin(a) * 60;
    return (
      <G>
        <Ellipse cx={x} cy={y + T + 6} rx={(R * 5) / 6 - lift * 0.3} ry={10} fill={OUT} opacity={0.3} />
        <G transform={`translate(${x} ${y - lift})`}>
          <G transform={`translate(0 ${T * 0.7}) scale(1 ${sY})`}>
            <Path d={P} fill={paint(hid, crust[hid])} stroke={OUT} strokeWidth={2.5} />
          </G>
          <G transform={`scale(1 ${sY})`}>
            <Path d={P} fill={paint(vis, crust[vis])} stroke={OUT} strokeWidth={2.5} />
          </G>
        </G>
      </G>
    );
  }
  const markOp = Math.max(0, Math.min(0.85, (crust[up] - 0.3) * 1.8));
  const markCol = crust[up] > 0.95 ? '#0A0706' : '#2A160C';
  return (
    <G>
      <Ellipse cx={x} cy={y + T + 8} rx={R} ry={12} fill={OUT} opacity={0.35} />
      {heatGlow > 0.05 && <Ellipse cx={x} cy={y + T + 10} rx={R * 1.1} ry={16} fill="#FF7A1A" opacity={0.12 + 0.4 * heatGlow} />}
      <G transform={`translate(${x} ${y})`}>
        {/* down side (touching the grate) */}
        <G transform={`translate(0 ${T})`}>
          <Path d={P} fill={paint(down, crust[down])} stroke={OUT} strokeWidth={2.5} strokeLinejoin="round" />
          {soot[down] > 0.04 && BAND_SOOT.map(([sx, sy], i) => <Circle key={i} cx={sx} cy={sy} r={3} fill="#050404" opacity={Math.min(0.9, soot[down] * 2)} />)}
        </G>
        {/* cut edge */}
        <G transform={`translate(0 ${T * 0.45})`}>
          <Path d={P} fill={side(core)} stroke="#4A1E18" strokeWidth={1.2} />
        </G>
        {/* top side (facing up) */}
        <Path d={P} fill={paint(up, crust[up])} stroke={OUT} strokeWidth={2.5} strokeLinejoin="round" />
        <Defs>
          <ClipPath id={clipId}>
            <Path d={P} />
          </ClipPath>
        </Defs>
        {markOp > 0 && props.marks !== false && (
          <G clipPath={`url(#${clipId})`}>
            {MARKS.map((m) => (
              <Line key={m} x1={m - 22} y1={-34} x2={m + 22} y2={34} stroke={markCol} strokeWidth={5} opacity={markOp} />
            ))}
          </G>
        )}
        {soot[up] > 0.04 && TOP_SOOT.map(([sx, sy], i) => <Circle key={i} cx={sx} cy={sy} r={3.2} fill="#050404" opacity={Math.min(0.9, soot[up] * 2)} />)}
        <Ellipse cx={-16} cy={-14} rx={18} ry={6} fill="#FFFFFF" opacity={0.1} />
        {!!props.wet && props.wet > 0.05 && (
          <G opacity={props.wet}>
            <Ellipse cx={-10} cy={-8} rx={26} ry={8} fill="#FFFFFF" opacity={0.35} />
            {[-28, 6, 26].map((wx) => (
              <Circle key={wx} cx={wx} cy={wx / 3} r={2.6} fill="#FFFFFF" opacity={0.7} />
            ))}
          </G>
        )}
        {/* sizzle bubbles at the contact edge */}
        {heatGlow > 0.2 &&
          [-40, -20, 0, 20, 40].map((bx, i) => {
            const ph = (t * 3 + i * 0.37) % 1;
            return <Circle key={bx} cx={(bx * R) / 60 + Math.sin(t * 9 + i) * 3} cy={T + 26 - ph * 10} r={1.6 + heatGlow * 1.4} fill="#FFF3D6" opacity={(1 - ph) * heatGlow} />;
          })}
        {badge && (
          <G>
            {props.label && props.label.length > 1 ? (
              <Rect x={38 - props.label.length * 4 - 5} y={-23} width={props.label.length * 8 + 10} height={18} rx={9} fill="#F2EEE8" stroke={OUT} strokeWidth={2} />
            ) : (
              <Circle cx={38} cy={-14} r={9} fill="#F2EEE8" stroke={OUT} strokeWidth={2} />
            )}
            <SvgText x={38} y={-10} fontSize={11} fontFamily={fonts.heavy} fill={OUT} textAnchor="middle">
              {props.label ?? (up === 0 ? 'A' : 'B')}
            </SvgText>
          </G>
        )}
      </G>
    </G>
  );
}

/** Instant-read thermometer: grip point = body centre, probe tip at (x, y + len). */
export function ThermoArt({ x, y, len, reading, stable, active }: { x: number; y: number; len: number; reading: string; stable: boolean; active: boolean }) {
  return (
    <G>
      <Line x1={x} y1={y + 18} x2={x} y2={y + len} stroke={OUT} strokeWidth={7} strokeLinecap="round" />
      <Line x1={x} y1={y + 18} x2={x} y2={y + len} stroke="#C9D3DC" strokeWidth={3.5} strokeLinecap="round" />
      <Rect x={x - 36} y={y - 24} width={72} height={46} rx={12} fill="#E8443A" stroke={OUT} strokeWidth={3} />
      <Rect x={x - 28} y={y - 17} width={56} height={30} rx={5} fill={active ? '#CFE8C0' : '#7F9478'} stroke={stable ? colors.green : OUT} strokeWidth={stable ? 3 : 2} />
      <SvgText x={x} y={y + 7} fontSize={21} fontFamily={fonts.heavy} fill={OUT} textAnchor="middle">
        {reading}
      </SvgText>
    </G>
  );
}

/** Doneness reference: colour swatches, optional "yours" highlight. */
const DONENESS = [
  { name: 'Rare', temp: '50°', lo: -99, hi: 54, col: '#C8263C' },
  { name: 'Med-rare', temp: '55–57°', lo: 54, hi: 58, col: '#E0566A' },
  { name: 'Medium', temp: '60°', lo: 58, hi: 64, col: '#D9918A' },
  { name: 'Well', temp: '70°', lo: 64, hi: 999, col: '#9A8478' },
];

export function DonenessChart({ marker, goal = true }: { marker?: number; goal?: boolean }) {
  return (
    <View style={styles.chart}>
      {DONENESS.map((d) => {
        const mine = marker !== undefined && marker >= d.lo && marker < d.hi;
        const isGoal = goal && d.name === 'Med-rare';
        return (
          <View key={d.name} style={[styles.chip, (mine || isGoal) && { borderColor: mine ? '#FFFFFF' : colors.green }]}>
            <View style={[styles.swatch, { backgroundColor: d.col }]}>
              <View style={[styles.swatchCrust]} />
            </View>
            <Text style={styles.chipName} numberOfLines={1}>
              {d.name}
            </Text>
            <Text style={styles.chipTemp}>{d.temp}</Text>
            {mine ? <Text style={styles.chipTag}>YOURS</Text> : isGoal ? <Text style={[styles.chipTag, { color: colors.green }]}>GOAL</Text> : null}
          </View>
        );
      })}
    </View>
  );
}

/** Cross-section of the plated steak: true crust on both faces, grey band, core colour. */
export function SliceArt({ crust, soot, core, grey }: { crust: [number, number]; soot: [number, number]; core: number; grey: number }) {
  const gb = 4 + 12 * Math.max(0, Math.min(1, grey));
  return (
    <Svg width={280} height={104} viewBox="0 0 300 110">
      <Defs>
        <ClipPath id="grillSliceClip">
          <Rect x={22} y={18} width={260} height={74} rx={16} />
        </ClipPath>
      </Defs>
      <Ellipse cx={152} cy={98} rx={130} ry={8} fill={OUT} opacity={0.4} />
      <G clipPath="url(#grillSliceClip)">
        <Rect x={22} y={18} width={260} height={74} fill={sideColor(core + 8)} />
        <Rect x={22 + gb} y={27 + gb} width={260 - gb * 2} height={56 - gb * 2} rx={14} fill={coreColor(core)} />
        <Rect x={22} y={18} width={260} height={9} fill={crustColor(crust[0])} />
        <Rect x={22} y={83} width={260} height={9} fill={crustColor(crust[1])} />
        {soot[0] > 0.1 && [50, 110, 190, 250].map((sx) => <Circle key={sx} cx={sx} cy={21} r={3} fill="#050404" opacity={Math.min(0.9, soot[0] * 2)} />)}
        {soot[1] > 0.1 && [70, 140, 210, 260].map((sx) => <Circle key={sx} cx={sx} cy={89} r={3} fill="#050404" opacity={Math.min(0.9, soot[1] * 2)} />)}
      </G>
      <Rect x={22} y={18} width={260} height={74} rx={16} fill="none" stroke={OUT} strokeWidth={3} />
      <SvgText x={10} y={27} fontSize={11} fontFamily={fonts.heavy} fill={colors.textDim} textAnchor="middle">
        A
      </SvgText>
      <SvgText x={10} y={92} fontSize={11} fontFamily={fonts.heavy} fill={colors.textDim} textAnchor="middle">
        B
      </SvgText>
    </Svg>
  );
}

/** Animated brief: steak sears over coals, flare-up, steak dragged to the cool side. */
export function BriefVisual() {
  const [t, setT] = useState(0);
  useGameLoop((_dt, time) => setT(time), true);
  const T = t % 7;
  const ease = (v: number) => v * v * (3 - 2 * v);
  const slide = T < 3.4 ? 0 : T < 4.4 ? ease((T - 3.4) / 1) : T < 6.2 ? 1 : 1 - ease((T - 6.2) / 0.8);
  const sx = 95 + slide * 135;
  const flare = T < 2.2 ? 0 : T < 2.7 ? (T - 2.2) / 0.5 : T < 3.6 ? 1 : T < 4.4 ? 1 - (T - 3.6) / 0.8 : 0;
  const dragging = T > 3.2 && T < 4.6;
  const crust: [number, number] = [0.3, Math.min(0.7, 0.2 + T * 0.08)];
  return (
    <View style={{ width: '100%' }}>
      <View style={{ width: '100%', height: 150 }}>
        <Svg width="100%" height="100%" viewBox="0 0 330 150">
          <Rect x={0} y={0} width={330} height={150} fill="#141920" />
          <Polygon points="40,62 290,62 315,128 15,128" fill="#191D22" stroke={OUT} strokeWidth={3} />
          <Polygon points="40,62 150,62 165,128 15,128" fill="#FF7A1A" opacity={0.28 + 0.06 * Math.sin(t * 6)} />
          {Array.from({ length: 14 }, (_, i) => {
            const f = Math.floor(t * 3 + i * 1.7) % 3;
            return <Circle key={i} cx={30 + (i % 7) * 18 + (i > 6 ? 9 : 0)} cy={i > 6 ? 116 : 104} r={7} fill={['#FF3B1E', '#FF7A1A', '#FFC93C'][f]} opacity={0.85} />;
          })}
          {flare > 0 &&
            [-30, -15, 0, 15, 30].map((fx, i) => {
              const h = flare * (34 + 10 * Math.sin(t * 18 + i));
              const bx = 95 + fx;
              return (
                <G key={fx}>
                  <Path d={`M${bx - 9},100 Q${bx - 6},${100 - h * 0.6} ${bx},${100 - h} Q${bx + 6},${100 - h * 0.6} ${bx + 9},100 Z`} fill="#FF3B1E" />
                  <Path d={`M${bx - 5},100 Q${bx - 3},${100 - h * 0.4} ${bx},${100 - h * 0.65} Q${bx + 3},${100 - h * 0.4} ${bx + 5},100 Z`} fill="#FFC93C" />
                </G>
              );
            })}
          {Array.from({ length: 12 }, (_, i) => (
            <Line key={i} x1={48 + i * 21.5} y1={62} x2={22 + i * 26} y2={128} stroke="#5D6B78" strokeWidth={2.5} />
          ))}
          <G transform="scale(0.62)">
            <SteakArt
              x={sx / 0.62}
              y={(dragging ? 78 : 84) / 0.62}
              up={1}
              crust={crust}
              soot={[0, 0]}
              core={40}
              clipId="grillBriefClip"
              badge={false}
              heatGlow={slide < 0.3 ? 0.9 : 0.1}
              t={t}
            />
          </G>
          {dragging && <Circle cx={sx} cy={82} r={10} fill="#FFFFFF" opacity={0.55} stroke={OUT} strokeWidth={2} />}
          {flare > 0.3 && T < 4.2 && (
            <G opacity={0.6 + 0.4 * Math.sin(t * 10)}>
              <Rect x={150} y={22} width={80} height={10} fill={colors.red} />
              <Polygon points="228,12 252,27 228,42" fill={colors.red} />
            </G>
          )}
          <SvgText x={90} y={18} fontSize={13} fontFamily={fonts.heavy} fill="#FFB347" textAnchor="middle">
            HOT
          </SvgText>
          <SvgText x={240} y={18} fontSize={13} fontFamily={fonts.heavy} fill="#7FB8E8" textAnchor="middle">
            COOL
          </SvgText>
          <SvgText x={90} y={145} fontSize={10} fontFamily={fonts.bold} fill={colors.textDim} textAnchor="middle">
            sear crust
          </SvgText>
          <SvgText x={240} y={145} fontSize={10} fontFamily={fonts.bold} fill={colors.textDim} textAnchor="middle">
            finish + escape flames
          </SvgText>
        </Svg>
      </View>
      <View style={{ padding: 8 }}>
        <DonenessChart />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  chart: { flexDirection: 'row', gap: 6, width: '100%' },
  chip: { flex: 1, alignItems: 'center', borderRadius: 10, borderWidth: 2, borderColor: 'transparent', paddingVertical: 4, paddingHorizontal: 2 },
  swatch: { width: '86%', height: 22, borderRadius: 6, borderWidth: 2, borderColor: OUT, overflow: 'hidden' },
  swatchCrust: { position: 'absolute', left: 0, right: 0, top: 0, height: 4, backgroundColor: '#7A4220' },
  chipName: { fontFamily: fonts.heavy, fontSize: 11, color: colors.text, marginTop: 3 },
  chipTemp: { fontFamily: fonts.bold, fontSize: 11, color: colors.textDim },
  chipTag: { fontFamily: fonts.black, fontSize: 9, color: '#FFFFFF', letterSpacing: 1 },
});
