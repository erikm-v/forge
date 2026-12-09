import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, G, Line, Path, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import { FlameIcon } from '@/src/components/Icons';
import { BITE_BAND, LIMIT_RPM, REDLINE_RPM } from './physics';
import type { Gear } from './physics';
import type { HudRow } from './missions';
import { InfoLayer, Tip } from './Tip';

/** HUD row label -> glossary key. */
const HUD_KEYS: Record<string, string> = {
  GAP: 'following-gap',
  STALLS: 'stall',
  PLATES: 'plate-temp',
  ENGINE: 'engine-health',
  PEAK: 'peak-rpm',
  GEARBOX: 'gearbox',
  FUEL: 'fuel',
  SMOOTH: 'rev-match',
  TARGET: 'rev-target',
  GRIP: 'grip',
  SPIN: 'wheelspin',
  LAUNCH: 'launch',
  REACTION: 'reaction-time',
  TIME: 'time-limit',
  'TO GO': 'distance-left',
};

const OUT = '#0C1014';
const A0 = 135;
const SWEEP = 270;
const MAXR = 7000;

function polar(cx: number, cy: number, r: number, deg: number) {
  const a = (deg * Math.PI) / 180;
  return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
}

function arc(cx: number, cy: number, r: number, d0: number, d1: number) {
  const p0 = polar(cx, cy, r, d0);
  const p1 = polar(cx, cy, r, d1);
  const large = d1 - d0 > 180 ? 1 : 0;
  return `M${p0.x},${p0.y} A${r},${r} 0 ${large} 1 ${p1.x},${p1.y}`;
}

const rpmDeg = (rpm: number) => A0 + (Math.max(0, Math.min(MAXR, rpm)) / MAXR) * SWEEP;

type TachoProps = {
  rpm: number;
  size: number;
  engineOn: boolean;
  cranking: boolean;
  /** green "sweet spot" arc */
  band?: [number, number];
  /** blue target needle (rev-match) */
  target?: number | null;
};

export function Tacho({ rpm, size, engineOn, cranking, band, target }: TachoProps) {
  const c = size / 2;
  const r = c - 6;
  const tgt = target ? [polar(c, c, r - 2, rpmDeg(target)), polar(c, c, r - 22, rpmDeg(target))] : null;
  const needle = polar(c, c, r - 14, rpmDeg(rpm));
  const ticks = [];
  for (let k = 0; k <= 7; k++) {
    const d = rpmDeg(k * 1000);
    const p0 = polar(c, c, r - 4, d);
    const p1 = polar(c, c, r - 14, d);
    const pl = polar(c, c, r - 26, d);
    ticks.push(
      <G key={k}>
        <Line x1={p0.x} y1={p0.y} x2={p1.x} y2={p1.y} stroke={k >= 6 ? colors.red : colors.text} strokeWidth={3} strokeLinecap="round" />
        <SvgText x={pl.x} y={pl.y + 5} fontSize={size * 0.09} fontFamily={fonts.heavy} fill={k >= 6 ? colors.red : colors.textDim} textAnchor="middle">
          {k}
        </SvgText>
      </G>,
    );
    if (k < 7) {
      const dm = rpmDeg(k * 1000 + 500);
      const m0 = polar(c, c, r - 4, dm);
      const m1 = polar(c, c, r - 9, dm);
      ticks.push(<Line key={`m${k}`} x1={m0.x} y1={m0.y} x2={m1.x} y2={m1.y} stroke={colors.textMute} strokeWidth={2} />);
    }
  }
  const limiting = rpm > LIMIT_RPM - 120;
  return (
    <Svg width={size} height={size}>
      <Circle cx={c} cy={c} r={r} fill="#10151A" stroke={OUT} strokeWidth={4} />
      <Circle cx={c} cy={c} r={r - 2} fill="none" stroke={colors.borderHi} strokeWidth={2} />
      <Path d={arc(c, c, r - 9, rpmDeg(REDLINE_RPM), rpmDeg(MAXR))} stroke={colors.red} strokeWidth={8} fill="none" />
      {band && <Path d={arc(c, c, r - 9, rpmDeg(band[0]), rpmDeg(band[1]))} stroke={colors.green} strokeWidth={8} fill="none" opacity={0.8} />}
      <Path d={arc(c, c, r - 9, A0, rpmDeg(Math.max(1, rpm)))} stroke={limiting ? colors.red : colors.orange} strokeWidth={4} fill="none" opacity={0.85} />
      {ticks}
      <SvgText x={c} y={c + size * 0.24} fontSize={size * 0.065} fontFamily={fonts.bold} fill={colors.textMute} textAnchor="middle">
        x1000 RPM
      </SvgText>
      {tgt && <Line x1={tgt[0].x} y1={tgt[0].y} x2={tgt[1].x} y2={tgt[1].y} stroke={colors.blue} strokeWidth={5} strokeLinecap="round" />}
      <Line x1={c} y1={c} x2={needle.x} y2={needle.y} stroke={OUT} strokeWidth={7} strokeLinecap="round" />
      <Line x1={c} y1={c} x2={needle.x} y2={needle.y} stroke={colors.orange} strokeWidth={3.5} strokeLinecap="round" />
      <Circle cx={c} cy={c} r={8} fill={colors.surfaceHi} stroke={OUT} strokeWidth={3} />
      <G>
        <Circle cx={c - size * 0.12} cy={c + size * 0.36} r={size * 0.035} fill={!engineOn ? colors.red : '#3A1C1C'} />
        <Circle cx={c + size * 0.12} cy={c + size * 0.36} r={size * 0.035} fill={cranking ? colors.gold : '#3A321A'} />
      </G>
    </Svg>
  );
}

/** Tachometer with hover/tap zones: red arc -> redline, green arc -> sweet spot, blue tick -> target, else the gauge. */
export function TachoWithInfo(p: TachoProps) {
  const c = p.size / 2;
  const r = c - 6;
  const info = (x: number, y: number) => {
    const dx = x - c;
    const dy = y - c;
    const d = Math.hypot(dx, dy);
    let deg = (Math.atan2(dy, dx) * 180) / Math.PI;
    if (deg < 0) deg += 360;
    const rel = ((deg - A0 + 360) % 360) / SWEEP;
    if (rel <= 1 && d > r - 30 && d < r + 2) {
      const rpm = rel * MAXR;
      if (rpm >= REDLINE_RPM) return 'redline';
      if (p.target && Math.abs(rpm - p.target) < 350) return 'rev-target';
    }
    return 'tachometer';
  };
  return (
    <View style={{ width: p.size, height: p.size }}>
      <Tacho {...p} />
      <InfoLayer info={info} />
    </View>
  );
}

export function GearBox({ gear, broken }: { gear: Gear; broken?: boolean }) {
  const label = broken ? 'X' : gear === 0 ? 'N' : String(gear);
  const color = broken ? colors.red : gear === 0 ? colors.green : colors.text;
  return (
    <Tip k="gear" style={styles.gearBox}>
      <Text style={styles.gearCap}>GEAR</Text>
      <Text style={[styles.gearVal, { color }]}>{label}</Text>
    </Tip>
  );
}

export function SpeedReadout({ kmh }: { kmh: number }) {
  return (
    <Tip k="speedometer" style={styles.speed}>
      <Text style={styles.speedVal}>{Math.abs(Math.round(kmh))}</Text>
      <Text style={styles.speedCap}>KM/H</Text>
    </Tip>
  );
}

export function ClutchMeter({ pedal, heat, band = BITE_BAND }: { pedal: number; heat: number; band?: [number, number] }) {
  const heatColor = heat > 0.75 ? colors.red : heat > 0.45 ? colors.orange : colors.green;
  const [b0, b1] = band;
  return (
    <View style={styles.meter}>
      <Tip k="clutch-meter">
        <View style={styles.meterRow}>
          <Text style={styles.meterCap}>CLUTCH</Text>
          <Text style={styles.meterVal}>{Math.round(pedal * 100)}%</Text>
        </View>
        <View style={styles.track}>
          <View style={[styles.bite, { left: `${b0 * 100}%`, width: `${(b1 - b0) * 100}%` }]} />
          <View style={[styles.fill, { width: `${pedal * 100}%`, backgroundColor: colors.blue }]} />
        </View>
      </Tip>
      <Tip k="plate-temp">
      <View style={[styles.meterRow, { marginTop: 8 }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <FlameIcon size={14} color={heatColor} />
          <Text style={styles.meterCap}>PLATE TEMP</Text>
        </View>
        <Text style={[styles.meterVal, { color: heatColor }]}>{Math.round(heat * 100)}%</Text>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${Math.min(1, heat) * 100}%`, backgroundColor: heatColor }]} />
      </View>
      </Tip>
    </View>
  );
}

const LIGHT_ON = ['#FFB020', '#FFB020', '#FFB020', '#3DDC84'];

/** Variant HUD: a few labelled readouts/bars, plus an optional drag-strip tree. */
export function HudPanel({ rows, width, lights, style }: { rows: HudRow[]; width: number; lights?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.hud, { width }, style]} pointerEvents="box-none">
      {lights !== undefined && (
        <Tip k="start-tree" style={styles.tree}>
          {[1, 2, 3, 4].map((i) => {
            const on = lights === -1 ? i === 4 : i === 4 ? lights === 4 : lights >= i && lights < 4;
            const col = lights === -1 && i === 4 ? colors.red : LIGHT_ON[i - 1];
            return <View key={i} style={[styles.bulb, { backgroundColor: on ? col : '#2A2F36' }]} />;
          })}
        </Tip>
      )}
      {rows.map((r) => (
        <Tip key={r.label} k={HUD_KEYS[r.label] ?? 'objectives'}>
          <View style={styles.hudRow}>
            <Text style={styles.hudLabel}>{r.label}</Text>
            <Text style={[styles.hudVal, r.color ? { color: r.color } : null]} numberOfLines={1}>
              {r.text}
            </Text>
          </View>
          {r.frac !== undefined && (
            <View style={[styles.track, { height: 8, marginTop: 2 }]}>
              <View style={[styles.fill, { width: `${Math.max(0, Math.min(1, r.frac)) * 100}%`, backgroundColor: r.color ?? colors.blue }]} />
            </View>
          )}
        </Tip>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  hud: {
    backgroundColor: 'rgba(12,16,20,0.82)',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: OUT,
    paddingHorizontal: 8,
    paddingVertical: 6,
    gap: 4,
  },
  hudRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 4 },
  hudLabel: { fontFamily: fonts.heavy, fontSize: 10, color: colors.textMute, letterSpacing: 1 },
  hudVal: { fontFamily: fonts.heavy, fontSize: 13, color: colors.text, flexShrink: 1 },
  tree: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 2 },
  bulb: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: OUT },
  gearBox: {
    width: 64,
    height: 72,
    borderRadius: 14,
    backgroundColor: '#10151A',
    borderWidth: 3,
    borderColor: OUT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gearCap: { fontFamily: fonts.heavy, fontSize: 10, color: colors.textMute, letterSpacing: 1 },
  gearVal: { fontFamily: fonts.brand, fontSize: 34, lineHeight: 40 },
  speed: { alignItems: 'flex-start' },
  speedVal: { fontFamily: fonts.brand, fontSize: 40, lineHeight: 44, color: colors.text },
  speedCap: { fontFamily: fonts.heavy, fontSize: 11, color: colors.textMute, letterSpacing: 1.5 },
  meter: { flex: 1, minWidth: 120 },
  meterRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  meterCap: { fontFamily: fonts.heavy, fontSize: 11, color: colors.textDim, letterSpacing: 1 },
  meterVal: { fontFamily: fonts.heavy, fontSize: 12, color: colors.text },
  track: {
    height: 12,
    borderRadius: 6,
    backgroundColor: '#10151A',
    borderWidth: 2,
    borderColor: OUT,
    overflow: 'hidden',
  },
  bite: { position: 'absolute', top: 0, bottom: 0, backgroundColor: 'rgba(255,201,60,0.35)' },
  fill: { height: '100%', borderRadius: 4 },
});
