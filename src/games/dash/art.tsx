import { memo } from 'react';
import { Circle, Defs, G, Line, LinearGradient, Path, Polygon, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import { HORIZON, LIGHTS, LIGHT_RED, WIND_Y, sweepFrac, type Light, type Sim } from './dashSim';

export const OUT = '#0C1014';
export const AMBER = '#FFB020';
export const RED = '#FF4A3D';
export const GREEN_I = '#3DDC6A';
export const BLUE_I = '#3A8DFF';
const UNLIT = '#2B333B';

/* ------------------------------------------------------------------ layout (viewBox units) */
export const L = {
  cluster: { x: 12, y: 310, w: 238, h: 116 },
  speedo: { x: 66, y: 370, r: 44 },
  grid: { x: 122, y: 318, cw: 28, ch: 34 },
  tempG: { x: 228, y: 350, r: 18 },
  fuelG: { x: 228, y: 400, r: 18 },
  screen: { x: 258, y: 310, w: 134, h: 116 },
  carry: { x: 264, y: 356, w: 122, h: 28 },
  stop: { x: 264, y: 392, w: 122, h: 28 },
  knob: { x: 36, y: 452, r: 19 },
  high: { x: 84, y: 452, r: 15 },
  epb: { x: 146, y: 452, r: 14 },
  hazard: { x: 200, y: 450, r: 19 },
  ac: { x: 280, y: 438, w: 44, h: 28 },
  heat: { x: 332, y: 438, w: 56, h: 28 },
  wheel: { x: 200, y: 570, r: 62 },
  lstalk: { x: 102, y: 528 },
  rstalk: { x: 298, y: 528 },
  notch: [560, 545, 530, 515],
  brake: { x: 10, y: 556, w: 54, h: 78 },
  gas: { x: 70, y: 568, w: 40, h: 66 },
  ign: { x: 356, y: 606, r: 24 },
};

/* ------------------------------------------------------------------ dash symbols (centred, ~22 units) */
export function DashSymbol({ id, x, y, s = 1, color }: { id: Light | 'low' | 'high' | 'park'; x: number; y: number; s?: number; color: string }) {
  const sw = 1.8;
  const st = { stroke: color, strokeWidth: sw, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  let body: React.ReactNode = null;
  switch (id) {
    case 'oil':
      body = (
        <G>
          <Path d="M-10,-2 L1,-2 L10,-6 L11,-4.5 L3,3 L3,5 L-10,5 Z" {...st} fill={color} fillOpacity={0.25} />
          <Path d="M-7,-2 L-7,-5 M-9,-5 L-5,-5" {...st} />
          <Path d="M10.5,0.5 Q12.5,3.5 10.5,4.6 Q8.5,3.5 10.5,0.5 Z" fill={color} />
        </G>
      );
      break;
    case 'temp':
      body = (
        <G>
          <Path d="M0,-10 L0,1" {...st} strokeWidth={3} />
          <Circle cx={0} cy={2.5} r={3} fill={color} />
          <Path d="M2.5,-8 h3 M2.5,-5 h3 M2.5,-2 h3" {...st} strokeWidth={1.4} />
          <Path d="M-10,7 q2.5,-2 5,0 t5,0 t5,0 t5,0" {...st} strokeWidth={1.5} />
          <Path d="M-10,10.5 q2.5,-2 5,0 t5,0 t5,0 t5,0" {...st} strokeWidth={1.5} />
        </G>
      );
      break;
    case 'batt':
      body = (
        <G>
          <Rect x={-10} y={-5} width={20} height={12} rx={1.5} {...st} />
          <Rect x={-8} y={-8} width={4} height={3} fill={color} />
          <Rect x={4} y={-8} width={4} height={3} fill={color} />
          <Path d="M-8,1 h5 M-5.5,-1.5 v5 M3,1 h5" {...st} strokeWidth={1.6} />
        </G>
      );
      break;
    case 'brake':
      body = (
        <G>
          <Circle cx={0} cy={0} r={6.5} {...st} />
          <Path d="M0,-3.6 L0,1" {...st} strokeWidth={2} />
          <Circle cx={0} cy={3.4} r={1.1} fill={color} />
          <Path d="M-9,-6 A10,10 0 0 0 -9,6 M9,-6 A10,10 0 0 1 9,6" {...st} />
        </G>
      );
      break;
    case 'abs':
      body = (
        <G>
          <Circle cx={0} cy={0} r={7} {...st} />
          <SvgText x={0} y={2.6} fontSize={6.6} fontFamily={fonts.black} fontWeight="900" fill={color} textAnchor="middle">
            ABS
          </SvgText>
          <Path d="M-9.5,-6 A10.5,10.5 0 0 0 -9.5,6 M9.5,-6 A10.5,10.5 0 0 1 9.5,6" {...st} />
        </G>
      );
      break;
    case 'tpms':
      body = (
        <G>
          <Path d="M-7,-7 Q-11,1 -7.5,7 L7.5,7 Q11,1 7,-7" {...st} />
          <Path d="M-6,9.5 v-2.5 M-2,9.5 v-2.5 M2,9.5 v-2.5 M6,9.5 v-2.5" {...st} strokeWidth={1.4} />
          <Path d="M0,-4 L0,1.5" {...st} strokeWidth={2} />
          <Circle cx={0} cy={4} r={1.1} fill={color} />
        </G>
      );
      break;
    case 'cel':
      body = (
        <G>
          <Path d="M-11,-1 h2 v-3 h3 v-2 h7 v2 h3 l2,2 h2 v-2 h2 v9 h-2 v-2 h-2 l-3,4 h-9 l-2,-2 h-2 v2 h-1 z" {...st} fill={color} fillOpacity={0.2} />
        </G>
      );
      break;
    case 'airbag':
      body = (
        <G>
          <Circle cx={-4} cy={-7} r={2.4} fill={color} />
          <Path d="M-6,-3 L-3,5 L4,5 M-3,5 L-1,10 M-6,-3 L-9,6" {...st} strokeWidth={2.2} />
          <Circle cx={6} cy={-1} r={4.5} fill={color} fillOpacity={0.35} stroke={color} strokeWidth={sw} />
        </G>
      );
      break;
    case 'fuel':
      body = (
        <G>
          <Rect x={-8} y={-9} width={10} height={18} rx={1.5} {...st} />
          <Rect x={-6} y={-7} width={6} height={5} fill={color} />
          <Path d="M2,-4 h3 l3,3 v8 q0,2 -2,2 q-2,0 -2,-2 v-4 h-2" {...st} strokeWidth={1.5} />
          <Path d="M-10,9 h14" {...st} />
        </G>
      );
      break;
    case 'low':
    case 'high':
    case 'park':
      body = (
        <G>
          <Path d="M2,-7 Q10,-7 10,0 Q10,7 2,7 Z" {...st} fill={color} fillOpacity={0.3} />
          {id === 'park' ? (
            <Path d="M-1,-4 h-7 M-1,0 h-7 M-1,4 h-7" {...st} strokeWidth={1.6} />
          ) : id === 'high' ? (
            <Path d="M-1,-5 h-9 M-1,-1.7 h-9 M-1,1.7 h-9 M-1,5 h-9" {...st} strokeWidth={1.6} />
          ) : (
            <Path d="M-1,-5 l-8,3 M-1,-1.5 l-8,3 M-1,2 l-8,3 M-1,5.5 l-8,3" {...st} strokeWidth={1.6} />
          )}
        </G>
      );
      break;
  }
  return <G transform={`translate(${x} ${y}) scale(${s})`}>{body}</G>;
}

/* ------------------------------------------------------------------ road scene */
const D0 = 20;
const LANE_PX = 230;
const proj = (X: number, D: number, cam: number) => {
  const k = D0 / D;
  return { x: 200 + (X - cam) * LANE_PX * k, y: HORIZON + (WIND_Y - HORIZON) * k };
};
const quad = (xa: number, xb: number, d1: number, d2: number, cam: number) => {
  const a = proj(xa, d1, cam);
  const b = proj(xb, d1, cam);
  const c = proj(xb, d2, cam);
  const d = proj(xa, d2, cam);
  return `${a.x},${a.y} ${b.x},${b.y} ${c.x},${c.y} ${d.x},${d.y}`;
};

const DROPS = Array.from({ length: 34 }, (_, i) => ({ x: 20 + ((i * 97) % 360), y: 18 + ((i * 53) % 270), r: 2.5 + ((i * 7) % 4) }));
const mix = (a: string, b: string, k: number) => {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (sh: number) => Math.round(((pa >> sh) & 255) + ((((pb >> sh) & 255) - ((pa >> sh) & 255)) * Math.max(0, Math.min(1, k))));
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
};

export function RoadScene({ s, t }: { s: Sim; t: number }) {
  const cam = s.x - 0.12;
  const c = s.ctl;
  const dk = s.dark;
  const sky = mix(s.rain >= 2 ? '#8A98A6' : '#9ED4F5', '#070B12', dk);
  const skyLow = mix(s.rain >= 2 ? '#A8B2BC' : '#F2B27A', '#141B26', dk);
  const grass = mix('#4F7F35', '#0B120B', dk);
  const asph = mix('#4A5057', '#14171A', dk * 0.9);
  const far = 3200;
  const lit = c.lights === 2;
  const beamD = c.high && lit ? 480 : 150;
  const vis = dk * (lit ? (c.high ? 0.25 : 0.42) : c.lights === 1 ? 0.86 : 0.92);
  const dashes = [];
  const ph = s.odo % 40;
  for (let k = 0; k < 14; k++) {
    const d1 = D0 + k * 40 - ph;
    const d2 = d1 + 12;
    if (d2 < D0) continue;
    dashes.push(<Polygon key={`d${k}`} points={quad(-0.52, -0.48, Math.max(D0, d1), d2, cam)} fill={mix('#F2C230', '#8A7020', dk * 0.5)} />);
  }
  const posts = [];
  const pph = s.odo % 120;
  for (let k = 0; k < 8; k++) {
    const d = D0 + 10 + k * 120 - pph;
    if (d < D0 + 2) continue;
    const p = proj(1.75, d, cam);
    const h = 70 * (D0 / d);
    posts.push(
      <G key={`p${k}`}>
        <Line x1={p.x} y1={p.y} x2={p.x} y2={p.y - h} stroke={mix('#E8ECEF', '#2A3036', dk * 0.8)} strokeWidth={Math.max(1, 6 * (D0 / d))} />
        <Rect x={p.x - 3 * (D0 / d)} y={p.y - h} width={6 * (D0 / d)} height={10 * (D0 / d)} fill={lit && d < beamD * 1.3 ? '#FFB020' : mix('#E07A20', '#3A2A10', dk)} />
      </G>,
    );
  }
  const cars = s.cars.map((k, i) => {
    const p = proj(-1, k.d, cam);
    const sc = D0 / k.d;
    const w = 0.78 * LANE_PX * sc;
    const flashing = c.high && lit && k.d < 800 && Math.floor(t * 4) % 2 === 0;
    const hr = Math.max(1.5, 9 * sc * 4);
    return (
      <G key={`c${i}`}>
        {dk < 0.6 && <Rect x={p.x - w / 2} y={p.y - w * 0.55} width={w} height={w * 0.5} rx={w * 0.08} fill={mix('#B0413E', '#20262C', dk)} />}
        {[-1, 1].map((sd) => (
          <G key={sd}>
            <Circle cx={p.x + sd * w * 0.36} cy={p.y - w * 0.18} r={hr * (dk > 0.3 ? 2.6 : 1)} fill="#FFF6D0" opacity={dk > 0.3 ? 0.25 : 0} />
            <Circle cx={p.x + sd * w * 0.36} cy={p.y - w * 0.18} r={Math.max(1.2, hr * 0.6)} fill="#FFFBEA" />
          </G>
        ))}
        {flashing && <Circle cx={p.x} cy={p.y - w * 0.2} r={w * 1.4 + 10} fill="#FFFFFF" opacity={0.28} />}
      </G>
    );
  });
  let lead = null;
  if (s.traffic) {
    const d = 34 + 14 * Math.sin(s.t * 0.45 + 1.2) + (s.speed < 3 ? 0 : 0);
    const p = proj(0, d, cam);
    const sc = D0 / d;
    const w = 0.8 * LANE_PX * sc;
    const braking = Math.cos(s.t * 0.45) < 0;
    lead = (
      <G>
        <Rect x={p.x - w / 2} y={p.y - w * 0.62} width={w} height={w * 0.56} rx={w * 0.1} fill={mix('#3A6EA5', '#152030', dk)} stroke={OUT} strokeWidth={2} />
        <Rect x={p.x - w * 0.36} y={p.y - w * 0.56} width={w * 0.72} height={w * 0.18} rx={4} fill={mix('#9ED4F5', '#22303C', dk)} opacity={0.7} />
        {[-1, 1].map((sd) => (
          <Rect key={sd} x={p.x + sd * w * 0.38 - w * 0.07} y={p.y - w * 0.3} width={w * 0.14} height={w * 0.08} rx={2} fill={braking ? '#FF3B30' : '#7A1E1A'} />
        ))}
        {braking && <Circle cx={p.x} cy={p.y - w * 0.27} r={w * 0.6} fill="#FF3B30" opacity={0.12} />}
      </G>
    );
  }
  const beam = lit ? (
    <Polygon points={quad(-0.45 - (c.high ? 0.35 : 0), 0.75 + (c.high ? 0.35 : 0), D0, beamD, s.x - 0.12)} fill="#FFF3C4" opacity={0.16 * dk + (s.fog > 0.3 && c.high ? 0.25 : 0)} />
  ) : null;
  const rainN = [0, 10, 20, 34][s.rain];
  const sf = sweepFrac(s);
  const wa = -6 - 150 * Math.sin(Math.PI * sf);
  return (
    <G>
      <Defs>
        <LinearGradient id="dsky" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={sky} />
          <Stop offset="1" stopColor={skyLow} />
        </LinearGradient>
        <LinearGradient id="dfog" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#D8DEE3" stopOpacity={0.98} />
          <Stop offset="0.45" stopColor="#D8DEE3" stopOpacity={0.9} />
          <Stop offset="1" stopColor="#D8DEE3" stopOpacity={0.25} />
        </LinearGradient>
      </Defs>
      <Rect x={-400} y={-400} width={1200} height={400 + HORIZON} fill="url(#dsky)" />
      <Rect x={-400} y={HORIZON} width={1200} height={WIND_Y - HORIZON + 10} fill={grass} />
      {/* distant hills */}
      <Path d={`M-400,${HORIZON} L-60,${HORIZON - 14} L60,${HORIZON - 4} L160,${HORIZON - 18} L290,${HORIZON - 6} L420,${HORIZON - 16} L800,${HORIZON} Z`} fill={mix('#5C7F64', '#0A0F14', dk)} />
      <Polygon points={quad(-1.55, 1.4, D0 * 0.5, far, cam)} fill={mix('#6A6F73', '#1A1D20', dk)} />
      <Polygon points={quad(-1.5, 0.52, D0 * 0.5, far, cam)} fill={asph} />
      <Polygon points={quad(0.52, 1.35, D0 * 0.5, far, cam)} fill={mix('#575D63', '#191C1F', dk)} />
      <Polygon points={quad(0.47, 0.53, D0 * 0.5, far, cam)} fill={mix('#EEF1F3', '#5A6068', dk * 0.6)} />
      <Polygon points={quad(-1.53, -1.47, D0 * 0.5, far, cam)} fill={mix('#EEF1F3', '#5A6068', dk * 0.6)} />
      {dashes}
      {posts}
      {lead}
      {vis > 0.01 && <Rect x={-400} y={HORIZON - 30} width={1200} height={WIND_Y - HORIZON + 40} fill="#020406" opacity={vis} />}
      {beam}
      {cars}
      {s.fog > 0.02 && <Rect x={-400} y={-400} width={1200} height={400 + WIND_Y} fill="url(#dfog)" opacity={s.fog * (lit && c.high ? 1 : 0.92)} />}
      {/* rain streaks */}
      {rainN > 0 &&
        Array.from({ length: rainN }, (_, i) => {
          const x = (i * 71 + t * 30) % 420 - 10;
          const y = ((i * 37 + t * 520) % 320) - 20;
          return <Line key={`r${i}`} x1={x} y1={y} x2={x - 4} y2={y + 16} stroke="#C9D6E2" strokeWidth={1.3} opacity={0.55} />;
        })}
      {/* hood */}
      <Path d={`M-40,${WIND_Y} Q200,${WIND_Y - 34} 440,${WIND_Y} Z`} fill={mix('#B33A2E', '#2A0F0C', dk * 0.85)} stroke={OUT} strokeWidth={2} />
      {/* drops on the glass */}
      {s.blur > 0.04 &&
        DROPS.map((d, i) => (
          <Circle key={`w${i}`} cx={d.x} cy={d.y} r={d.r * (0.6 + s.blur)} fill="#DDE7EF" opacity={Math.min(0.75, s.blur * 0.8)} />
        ))}
      {s.blur > 0.3 && <Rect x={-400} y={-400} width={1200} height={400 + WIND_Y} fill="#AFC0CE" opacity={(s.blur - 0.3) * 0.7} />}
      {/* wipers */}
      {[70, 236].map((px) => (
        <G key={px} transform={`rotate(${wa} ${px} ${WIND_Y - 6})`}>
          <Line x1={px} y1={WIND_Y - 6} x2={px + 168} y2={WIND_Y - 6} stroke={OUT} strokeWidth={5} strokeLinecap="round" />
          <Line x1={px + 30} y1={WIND_Y - 6} x2={px + 168} y2={WIND_Y - 6} stroke="#2A3036" strokeWidth={2.5} strokeLinecap="round" />
        </G>
      ))}
      {/* A-pillars + roof */}
      <Path d={`M-400,-400 L800,-400 L800,0 L-400,0 Z`} fill="#11161B" />
      <Path d={`M0,0 L400,0 L400,14 Q200,4 0,14 Z`} fill="#1B2228" />
      <Path d={`M-400,0 L4,0 L-18,${WIND_Y} L-400,${WIND_Y} Z`} fill="#11161B" />
      <Path d={`M800,0 L396,0 L418,${WIND_Y} L800,${WIND_Y} Z`} fill="#11161B" />
    </G>
  );
}

/* ------------------------------------------------------------------ cluster */
function arcPt(cx: number, cy: number, r: number, k: number, a0 = -220, sweep = 260) {
  const a = ((a0 + sweep * k) * Math.PI) / 180;
  return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r };
}

function SmallGauge({ x, y, r, v, lo, hi, hot }: { x: number; y: number; r: number; v: number; lo: string; hi: string; hot?: number }) {
  const p = arcPt(x, y + 6, r * 0.92, Math.max(0, Math.min(1, v)), -160, 140);
  return (
    <G>
      {Array.from({ length: 5 }, (_, i) => {
        const a = arcPt(x, y + 6, r, i / 4, -160, 140);
        const b = arcPt(x, y + 6, r - 4, i / 4, -160, 140);
        return <Line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={hot !== undefined && i === 4 ? RED : '#8C99A6'} strokeWidth={1.6} />;
      })}
      <Line x1={x} y1={y + 6} x2={p.x} y2={p.y} stroke={hot !== undefined && v > 0.78 ? RED : '#FF8A3D'} strokeWidth={2.4} strokeLinecap="round" />
      <Circle cx={x} cy={y + 6} r={2.6} fill="#8C99A6" />
      <SvgText x={x - r + 1} y={y + 18} fontSize={11} fontFamily={fonts.heavy} fill={colors.textDim} textAnchor="middle">
        {lo}
      </SvgText>
      <SvgText x={x + r - 1} y={y + 18} fontSize={11} fontFamily={fonts.heavy} fill={hot !== undefined ? RED : colors.textDim} textAnchor="middle">
        {hi}
      </SvgText>
    </G>
  );
}

export const Cluster = memo(function Cluster({
  speed,
  temp,
  fuel,
  lit,
  flashOn,
  sigL,
  sigR,
  low,
  high,
  engine,
}: {
  speed: number;
  temp: number;
  fuel: number;
  lit: Record<Light, boolean>;
  flashOn: boolean | null;
  sigL: boolean;
  sigR: boolean;
  low: boolean;
  high: boolean;
  engine: boolean;
}) {
  const C = L.cluster;
  const S = L.speedo;
  const k = Math.min(1, speed / 120);
  const n = arcPt(S.x, S.y, S.r - 8, k, -225, 270);
  return (
    <G>
      <Rect x={C.x} y={C.y} width={C.w} height={C.h} rx={18} fill="#06080A" stroke="#2E3944" strokeWidth={2} />
      {/* speedometer */}
      <Circle cx={S.x} cy={S.y} r={S.r} fill="#0E1317" stroke="#38444F" strokeWidth={2} />
      {Array.from({ length: 13 }, (_, i) => {
        const a = arcPt(S.x, S.y, S.r - 2, i / 12, -225, 270);
        const b = arcPt(S.x, S.y, S.r - (i % 2 ? 6 : 10), i / 12, -225, 270);
        return <Line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#9AA6B2" strokeWidth={i % 2 ? 1.2 : 2} />;
      })}
      <Line x1={S.x} y1={S.y} x2={n.x} y2={n.y} stroke="#FF6A2A" strokeWidth={3} strokeLinecap="round" />
      <Circle cx={S.x} cy={S.y} r={4} fill="#38444F" />
      <SvgText x={S.x} y={S.y + 22} fontSize={17} fontFamily={fonts.brand} fill={colors.text} textAnchor="middle">
        {Math.round(speed)}
      </SvgText>
      <SvgText x={S.x} y={S.y + 34} fontSize={11} fontFamily={fonts.heavy} fill={colors.textDim} textAnchor="middle">
        mph
      </SvgText>
      {/* turn arrows + beam tell-tales */}
      <Path d={`M${C.x + 10},${C.y + 13} l9,-7 v4 h8 v6 h-8 v4 z`} fill={sigL ? GREEN_I : UNLIT} />
      <Path d={`M${C.x + 112},${C.y + 13} l-9,-7 v4 h-8 v6 h8 v4 z`} fill={sigR ? GREEN_I : UNLIT} />
      <DashSymbol id="low" x={C.x + 16} y={C.y + 104} s={0.75} color={low ? GREEN_I : UNLIT} />
      <DashSymbol id="high" x={C.x + 104} y={C.y + 104} s={0.75} color={high ? BLUE_I : UNLIT} />
      {/* warning grid */}
      {LIGHTS.map((id, i) => {
        const gx = L.grid.x + (i % 3) * L.grid.cw + L.grid.cw / 2;
        const gy = L.grid.y + Math.floor(i / 3) * L.grid.ch + L.grid.ch / 2;
        let on = lit[id];
        if (id === 'cel' && flashOn !== null) on = flashOn;
        if (!engine && id === 'oil') on = false;
        return <DashSymbol key={id} id={id} x={gx} y={gy} s={0.95} color={on ? (LIGHT_RED[id] ? RED : AMBER) : UNLIT} />;
      })}
      <SmallGauge x={L.tempG.x} y={L.tempG.y - 8} r={L.tempG.r} v={(temp - 0.2) / 0.8} lo="C" hi="H" hot={1} />
      <SmallGauge x={L.fuelG.x} y={L.fuelG.y - 8} r={L.fuelG.r} v={fuel} lo="E" hi="F" />
    </G>
  );
});

/* ------------------------------------------------------------------ centre screen */
export function Screen({ s, noLabels, showDecision, pulse }: { s: Sim; noLabels: boolean; showDecision: boolean; pulse: number }) {
  const R = L.screen;
  const lowTire = s.lit.tpms;
  return (
    <G>
      <Rect x={R.x} y={R.y} width={R.w} height={R.h} rx={12} fill="#0A1320" stroke={showDecision ? (s.ev && EVRED(s) ? RED : AMBER) : '#2E3944'} strokeWidth={showDecision ? 2 + pulse : 2} />
      {showDecision ? (
        <G>
          <SvgText x={R.x + R.w / 2} y={R.y + 22} fontSize={13} fontFamily={fonts.brand} fill={EVRED(s) ? RED : AMBER} textAnchor="middle">
            NEW WARNING
          </SvgText>
          <SvgText x={R.x + R.w / 2} y={R.y + 38} fontSize={11} fontFamily={fonts.heavy} fill={colors.textDim} textAnchor="middle">
            Your call:
          </SvgText>
          <Rect x={L.carry.x} y={L.carry.y} width={L.carry.w} height={L.carry.h} rx={9} fill="#1F3A24" stroke={colors.green} strokeWidth={2} />
          <SvgText x={L.carry.x + L.carry.w / 2} y={L.carry.y + 18.5} fontSize={11.5} fontFamily={fonts.heavy} fill={colors.text} textAnchor="middle">
            CARRY ON · BOOK IT
          </SvgText>
          <Rect x={L.stop.x} y={L.stop.y} width={L.stop.w} height={L.stop.h} rx={9} fill="#3A1F1F" stroke={colors.red} strokeWidth={2} />
          <SvgText x={L.stop.x + L.stop.w / 2} y={L.stop.y + 18.5} fontSize={11.5} fontFamily={fonts.heavy} fill={colors.text} textAnchor="middle">
            PULL OVER NOW
          </SvgText>
        </G>
      ) : lowTire ? (
        <G>
          <SvgText x={R.x + R.w / 2} y={R.y + 20} fontSize={12} fontFamily={fonts.heavy} fill={AMBER} textAnchor="middle">
            {noLabels ? 'PSI' : 'TIRE PRESSURE'}
          </SvgText>
          <Rect x={R.x + 52} y={R.y + 30} width={30} height={74} rx={10} fill="#1B2A3A" stroke="#3E5468" strokeWidth={2} />
          {[0, 1, 2, 3].map((i) => {
            const px = R.x + (i % 2 ? 108 : 26);
            const py = R.y + (i < 2 ? 50 : 94);
            const v = Math.round(s.psi[i]);
            return (
              <SvgText key={i} x={px} y={py} fontSize={14} fontFamily={fonts.brand} fill={v < 30 ? AMBER : colors.text} textAnchor="middle">
                {v}
              </SvgText>
            );
          })}
        </G>
      ) : (
        <G>
          <SvgText x={R.x + R.w / 2} y={R.y + 26} fontSize={12} fontFamily={fonts.heavy} fill={colors.textDim} textAnchor="middle">
            {s.ctl.engine ? (s.traffic ? 'TRAFFIC AHEAD' : 'ROUTE 9 · 41 mi') : 'ENGINE OFF'}
          </SvgText>
          <Path d={`M${R.x + 67},${R.y + 92} L${R.x + 67},${R.y + 48} M${R.x + 59},${R.y + 56} L${R.x + 67},${R.y + 46} L${R.x + 75},${R.y + 56}`} stroke={colors.blue} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <SvgText x={R.x + R.w / 2} y={R.y + 108} fontSize={11} fontFamily={fonts.heavy} fill={colors.textDim} textAnchor="middle">
            {s.ctl.ac ? 'A/C ON' : 'A/C OFF'}
            {s.ctl.heat ? ' · HEAT MAX' : ''}
          </SvgText>
        </G>
      )}
    </G>
  );
}
const EVRED = (s: Sim) => !!s.ev && (['oil', 'temp', 'brake', 'batt', 'belt', 'airbag'] as const).some((k) => s.ev!.kind === k);

/* ------------------------------------------------------------------ controls */
function Btn({ x, y, w, h, on, color = colors.gold, children }: { x: number; y: number; w: number; h: number; on: boolean; color?: string; children: React.ReactNode }) {
  return (
    <G>
      <Rect x={x} y={y + 3} width={w} height={h} rx={8} fill="#05070A" />
      <Rect x={x} y={y} width={w} height={h} rx={8} fill={on ? '#2E3A46' : '#1E252C'} stroke={on ? color : '#3A4652'} strokeWidth={2} />
      {children}
    </G>
  );
}

export function Controls({ s, t, noLabels, active }: { s: Sim; t: number; noLabels: boolean; active: Partial<Record<string, boolean>> }) {
  const c = s.ctl;
  const blink = Math.floor(t * 2.6) % 2 === 0;
  const K = L.knob;
  const kAng = [-50, 0, 50][c.lights];
  const W = L.wheel;
  const lTip = { x: L.lstalk.x, y: L.lstalk.y + (c.signal === 1 ? -12 : c.signal === -1 ? 12 : 0) };
  const rTip = { x: L.rstalk.x, y: L.notch[c.wipers] };
  const ring = (on?: boolean) => (on ? 0.55 + 0.45 * Math.sin(t * 6) : 0);
  const txt = (x: number, y: number, str: string, fill: string = colors.textDim, size = 11) => (
    <SvgText x={x} y={y} fontSize={size} fontFamily={fonts.heavy} fill={fill} textAnchor="middle">
      {str}
    </SvgText>
  );
  return (
    <G>
      {/* headlight knob */}
      <Circle cx={K.x} cy={K.y} r={K.r + 4} fill="none" stroke={colors.gold} strokeWidth={2.5} opacity={ring(active.knob)} />
      <Circle cx={K.x} cy={K.y} r={K.r} fill="#2A323A" stroke="#4A5562" strokeWidth={2} />
      <G transform={`rotate(${kAng} ${K.x} ${K.y})`}>
        <Rect x={K.x - 3} y={K.y - K.r + 3} width={6} height={K.r * 2 - 6} rx={3} fill="#4E5A66" />
        <Circle cx={K.x} cy={K.y - K.r + 7} r={2.6} fill={c.lights ? GREEN_I : colors.text} />
      </G>
      {noLabels ? (
        <DashSymbol id={c.lights === 2 ? 'low' : 'park'} x={K.x} y={K.y + 32} s={0.7} color={c.lights ? GREEN_I : '#7C8894'} />
      ) : (
        txt(K.x, K.y + 35, ['OFF', 'PARK', 'LOW'][c.lights], c.lights === 2 ? GREEN_I : colors.textDim)
      )}
      {/* high beam */}
      <Circle cx={L.high.x} cy={L.high.y} r={L.high.r + 4} fill="none" stroke={colors.gold} strokeWidth={2.5} opacity={ring(active.high)} />
      <Circle cx={L.high.x} cy={L.high.y} r={L.high.r} fill={c.high ? '#1E3150' : '#1E252C'} stroke={c.high ? BLUE_I : '#3A4652'} strokeWidth={2} />
      <DashSymbol id="high" x={L.high.x} y={L.high.y} s={0.7} color={c.high ? BLUE_I : '#8C99A6'} />
      {!noLabels && txt(L.high.x, L.high.y + 31, 'HIGH')}
      {/* electronic parking brake */}
      <Circle cx={L.epb.x} cy={L.epb.y} r={L.epb.r + 4} fill="none" stroke={colors.gold} strokeWidth={2.5} opacity={ring(active.epb)} />
      <Circle cx={L.epb.x} cy={L.epb.y} r={L.epb.r} fill="#1E252C" stroke={c.epb ? RED : '#3A4652'} strokeWidth={2} />
      <SvgText x={L.epb.x} y={L.epb.y + 4.5} fontSize={13} fontFamily={fonts.black} fontWeight="900" fill={c.epb ? RED : '#8C99A6'} textAnchor="middle">
        (P)
      </SvgText>
      {!noLabels && txt(L.epb.x, L.epb.y + 30, 'PARK BRK', colors.textDim, 10.5)}
      {/* hazard */}
      <Circle cx={L.hazard.x} cy={L.hazard.y} r={L.hazard.r + 4} fill="none" stroke={colors.gold} strokeWidth={2.5} opacity={ring(active.hazard)} />
      <Circle cx={L.hazard.x} cy={L.hazard.y} r={L.hazard.r} fill={c.hazard && blink ? '#5A1E1A' : '#2A1416'} stroke={RED} strokeWidth={2.5} />
      <Path d={`M${L.hazard.x},${L.hazard.y - 11} L${L.hazard.x + 11},${L.hazard.y + 8} L${L.hazard.x - 11},${L.hazard.y + 8} Z`} fill="none" stroke={c.hazard && blink ? '#FF8A7A' : RED} strokeWidth={2.6} strokeLinejoin="round" />
      <Path d={`M${L.hazard.x},${L.hazard.y - 4} L${L.hazard.x + 5},${L.hazard.y + 4} L${L.hazard.x - 5},${L.hazard.y + 4} Z`} fill="none" stroke={c.hazard && blink ? '#FF8A7A' : RED} strokeWidth={1.8} strokeLinejoin="round" />
      {/* climate */}
      <Btn x={L.ac.x} y={L.ac.y} w={L.ac.w} h={L.ac.h} on={c.ac} color={colors.blue}>
        {txt(L.ac.x + L.ac.w / 2, L.ac.y + 19, noLabels ? '❄' : 'A/C', c.ac ? '#8FD0FF' : colors.textDim, 12)}
      </Btn>
      <Btn x={L.heat.x} y={L.heat.y} w={L.heat.w} h={L.heat.h} on={c.heat} color={colors.red}>
        {txt(L.heat.x + L.heat.w / 2, L.heat.y + 19, noLabels ? '♨' : 'HEAT', c.heat ? '#FF8A7A' : colors.textDim, 12)}
      </Btn>
      {(active.ac || active.heat) && <Rect x={L.ac.x - 4} y={L.ac.y - 4} width={L.heat.x + L.heat.w - L.ac.x + 8} height={L.ac.h + 8} rx={10} fill="none" stroke={colors.gold} strokeWidth={2.5} opacity={ring(true)} />}
      {/* wiper notches */}
      {['OFF', 'INT', 'LO', 'HI'].map((lab, i) => (
        <G key={lab}>
          <Line x1={L.rstalk.x + 22} y1={L.notch[i]} x2={L.rstalk.x + 28} y2={L.notch[i]} stroke={c.wipers === i ? colors.blue : '#4A5562'} strokeWidth={2} />
          {!noLabels && txt(L.rstalk.x + 44, L.notch[i] + 4, lab, c.wipers === i ? '#8FD0FF' : '#6C7884', 11)}
        </G>
      ))}
      {/* steering column + wheel */}
      <Rect x={W.x - 22} y={W.y - 40} width={44} height={60} rx={10} fill="#161B20" />
      <Line x1={W.x - 30} y1={L.lstalk.y + 12} x2={lTip.x} y2={lTip.y} stroke={OUT} strokeWidth={10} strokeLinecap="round" />
      <Line x1={W.x - 30} y1={L.lstalk.y + 12} x2={lTip.x} y2={lTip.y} stroke="#3A444E" strokeWidth={6} strokeLinecap="round" />
      <Circle cx={lTip.x} cy={lTip.y} r={9} fill="#4A5562" stroke={active.lstalk ? colors.gold : OUT} strokeWidth={2} />
      <Path d={`M${lTip.x - 4},${lTip.y - 2} l4,-5 l4,5 M${lTip.x - 4},${lTip.y + 2} l4,5 l4,-5`} stroke={c.signal && blink ? GREEN_I : '#C9D2DA'} strokeWidth={1.6} fill="none" />
      {!noLabels && txt(lTip.x - 4, L.lstalk.y - 22, 'SIGNAL', colors.textDim, 10.5)}
      <Line x1={W.x + 30} y1={L.rstalk.y + 12} x2={rTip.x} y2={rTip.y} stroke={OUT} strokeWidth={10} strokeLinecap="round" />
      <Line x1={W.x + 30} y1={L.rstalk.y + 12} x2={rTip.x} y2={rTip.y} stroke="#3A444E" strokeWidth={6} strokeLinecap="round" />
      <Circle cx={rTip.x} cy={rTip.y} r={9} fill="#4A5562" stroke={active.rstalk ? colors.gold : OUT} strokeWidth={2} />
      {!noLabels && txt(rTip.x + 2, L.notch[3] - 14, 'WIPERS', colors.textDim, 10.5)}
      <G transform={`rotate(${s.wheelA} ${W.x} ${W.y})`}>
        <Circle cx={W.x} cy={W.y} r={W.r} fill="none" stroke={OUT} strokeWidth={17} />
        <Circle cx={W.x} cy={W.y} r={W.r} fill="none" stroke="#2C343C" strokeWidth={12} />
        <Path d={`M${W.x - W.r + 4},${W.y - 4} Q${W.x},${W.y - 18} ${W.x + W.r - 4},${W.y - 4} L${W.x + 18},${W.y + 12} L${W.x + 6},${W.y + W.r - 4} L${W.x - 6},${W.y + W.r - 4} L${W.x - 18},${W.y + 12} Z`} fill="#22292F" stroke={OUT} strokeWidth={2} />
        <Circle cx={W.x} cy={W.y} r={20} fill="#2E3740" stroke={OUT} strokeWidth={2} />
        <Rect x={W.x - 5} y={W.y - W.r - 7} width={10} height={9} rx={2} fill={colors.orange} />
      </G>
      {/* pedals */}
      <Rect x={L.brake.x} y={L.brake.y} width={L.brake.w} height={L.brake.h} rx={8} fill={c.brake ? '#4A2A2A' : '#262D34'} stroke={active.brake ? colors.gold : '#46525E'} strokeWidth={2} />
      {[0, 1, 2, 3, 4].map((i) => (
        <Line key={i} x1={L.brake.x + 9} y1={L.brake.y + 16 + i * 11} x2={L.brake.x + L.brake.w - 9} y2={L.brake.y + 16 + i * 11} stroke="#151A1F" strokeWidth={3} />
      ))}
      {txt(L.brake.x + L.brake.w / 2, L.brake.y + L.brake.h - 6, noLabels ? '' : 'BRAKE', c.brake ? '#FF9A8A' : colors.text, 11)}
      <Rect x={L.gas.x} y={L.gas.y} width={L.gas.w} height={L.gas.h} rx={6} fill={c.gas ? '#2E4A2E' : '#262D34'} stroke="#46525E" strokeWidth={2} />
      {[0, 1, 2, 3].map((i) => (
        <Line key={i} x1={L.gas.x + 8} y1={L.gas.y + 12 + i * 11} x2={L.gas.x + L.gas.w - 8} y2={L.gas.y + 12 + i * 11} stroke="#151A1F" strokeWidth={3} />
      ))}
      {txt(L.gas.x + L.gas.w / 2, L.gas.y + L.gas.h - 6, noLabels ? '' : 'GAS', c.gas ? '#9AE29A' : colors.text, 11)}
      {/* ignition */}
      <Circle cx={L.ign.x} cy={L.ign.y} r={L.ign.r + 4} fill="none" stroke={colors.gold} strokeWidth={2.5} opacity={ring(active.ign)} />
      <Circle cx={L.ign.x} cy={L.ign.y} r={L.ign.r} fill="#1A1F24" stroke={c.engine ? colors.green : '#5A6672'} strokeWidth={3} />
      <Path d={`M${L.ign.x - 6},${L.ign.y - 9} A9,9 0 1 0 ${L.ign.x + 6},${L.ign.y - 9} M${L.ign.x},${L.ign.y - 13} v9`} stroke={c.engine ? colors.green : '#9AA6B2'} strokeWidth={2.4} fill="none" strokeLinecap="round" />
      {!noLabels && txt(L.ign.x, L.ign.y + 16, 'START', colors.textDim, 10)}
      {!noLabels && txt(L.ign.x, L.ign.y - 30, 'ENGINE', colors.textDim, 10.5)}
    </G>
  );
}
