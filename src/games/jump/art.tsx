import { useRef } from 'react';
import Svg, { Circle, G, Line, Path, Polyline, Rect, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import { useGameLoop, type Pt } from '../shared/scene';
import { KEY_ON, KEY_START, LOCAL, type CarL } from './layout';

export const OUT = '#0C1014';
export const CABLE = {
  red: { main: '#E0433F', hi: '#FF8F86', handle: colors.red },
  black: { main: '#1E2228', hi: '#7A8591', handle: '#2A2F36' },
};

const deg = (a: number) => (a * 180) / Math.PI;

function Terminal({ p, plus }: { p: Pt; plus: boolean }) {
  return (
    <G>
      <Circle cx={p.x} cy={p.y} r={15} fill={plus ? colors.red : '#1A1E23'} stroke={OUT} strokeWidth={3} />
      <Circle cx={p.x} cy={p.y} r={8} fill="#BFC7CF" stroke={OUT} strokeWidth={2} />
      <SvgText x={p.x} y={p.y - 19} fontSize={17} fontFamily={fonts.black} fill={plus ? colors.red : '#DDE3E8'} textAnchor="middle">
        {plus ? '+' : '−'}
      </SvgText>
    </G>
  );
}

function Key({ ang, running }: { ang: number; running: boolean }) {
  const k = LOCAL.key;
  const tick = (a: number, c: string) => (
    <Circle key={a} cx={k.x + Math.sin(a) * 36} cy={k.y - Math.cos(a) * 36} r={3.5} fill={c} stroke={OUT} strokeWidth={1.5} />
  );
  return (
    <G>
      <Circle cx={k.x} cy={k.y} r={30} fill="#15191E" stroke={OUT} strokeWidth={3} />
      {tick(0, '#6B7885')}
      {tick(KEY_ON, colors.green)}
      {tick(KEY_START + 0.12, colors.orange)}
      <Circle cx={k.x + 40} cy={k.y + 24} r={5} fill={running ? colors.green : '#3A444E'} stroke={OUT} strokeWidth={1.5} />
      <G transform={`translate(${k.x},${k.y}) rotate(${deg(ang)})`}>
        <Circle cx={0} cy={0} r={13} fill="#AEB8C1" stroke={OUT} strokeWidth={2.5} />
        <Rect x={-4} y={-10} width={8} height={12} fill="#8A99A8" stroke={OUT} strokeWidth={1.5} />
        <Rect x={-12} y={-42} width={24} height={34} rx={10} fill="#2B3036" stroke={OUT} strokeWidth={2.5} />
        <Circle cx={0} cy={-33} r={4} fill="#15191E" />
        <Rect x={-8} y={-24} width={16} height={4} rx={2} fill={colors.gold} />
      </G>
    </G>
  );
}

/** One car seen from above with the hood up. Drawn in local units and translated. */
export function CarArt({
  car,
  dead,
  running,
  t,
  charge,
  keyAng,
  hideBattery,
  painted,
  hideCoolant,
}: {
  car: CarL;
  dead: boolean;
  running: boolean;
  t: number;
  charge: number;
  keyAng: number;
  /** variant art draws its own battery bay */
  hideBattery?: boolean;
  /** ground bracket is painted body colour (not a ground) */
  painted?: boolean;
  hideCoolant?: boolean;
}) {
  const jx = running ? Math.sin(t * 57) * 0.8 : 0;
  const jy = running ? Math.cos(t * 43) * 0.6 : 0;
  const body = dead ? '#6B7682' : colors.blue;
  const meterCol = charge > 0.97 ? colors.green : charge > 0.5 ? colors.gold : colors.red;
  return (
    <G transform={`translate(${car.x + jx},${car.y + jy})`}>
      <Rect x={0} y={0} width={340} height={210} rx={22} fill={body} stroke={OUT} strokeWidth={4} />
      <Rect x={10} y={10} width={320} height={190} rx={14} fill="#262D35" stroke={OUT} strokeWidth={3} />
      <SvgText x={163} y={27} fontSize={12} fontFamily={fonts.heavy} fill="#E6EBEF" textAnchor="middle" letterSpacing={1}>
        {dead ? 'DEAD' : 'DONOR'}
      </SvgText>

      {/* battery */}
      {!hideBattery && (
        <G>
          <Rect x={26} y={36} width={124} height={80} rx={6} fill="#2C3138" stroke={OUT} strokeWidth={3} />
          <Rect x={29} y={39} width={118} height={8} rx={3} fill="#3A4048" />
          {dead ? (
            <G>
              <Rect x={38} y={92} width={100} height={14} rx={4} fill="#15191E" stroke={OUT} strokeWidth={2} />
              <Rect x={40} y={94} width={Math.max(0, 96 * charge)} height={10} rx={3} fill={meterCol} />
              <Path d="M86,93 L80,100 L86,100 L82,107" stroke="#F2EEE8" strokeWidth={1.6} fill="none" opacity={0.7} />
            </G>
          ) : (
            <Rect x={38} y={94} width={100} height={10} rx={3} fill="#3A4048" />
          )}
          <Terminal p={LOCAL.pos} plus />
          <Terminal p={LOCAL.neg} plus={false} />
        </G>
      )}

      {/* engine */}
      <Rect x={176} y={30} width={144} height={118} rx={12} fill="#59646F" stroke={OUT} strokeWidth={3} />
      <Rect x={192} y={44} width={112} height={46} rx={8} fill="#3E4852" stroke={OUT} strokeWidth={2} />
      {[212, 236, 260, 284].map((x) => (
        <Line key={x} x1={x} y1={50} x2={x} y2={84} stroke="#2B333B" strokeWidth={3} strokeLinecap="round" />
      ))}
      <Circle cx={206} cy={118} r={10} fill={colors.gold} stroke={OUT} strokeWidth={2} />
      <Path d="M176,128 C160,134 160,160 176,176" stroke="#1B1F24" strokeWidth={7} fill="none" strokeLinecap="round" />

      {dead && painted ? (
        // painted panel: looks like a ground, isn't
        <G>
          <Rect x={268} y={138} width={58} height={48} rx={6} fill={body} stroke={OUT} strokeWidth={3} />
          <Line x1={274} y1={145} x2={318} y2={145} stroke="#FFFFFF" strokeWidth={2} opacity={0.35} />
          <Circle cx={LOCAL.ground.x} cy={LOCAL.ground.y} r={10} fill={body} stroke={OUT} strokeWidth={2.5} />
        </G>
      ) : hideCoolant ? null : dead ? (
        // bare, unpainted bracket bolted to the engine
        <G>
          <Rect x={268} y={138} width={58} height={48} rx={6} fill="#D5DDE4" stroke={OUT} strokeWidth={3} />
          <Line x1={274} y1={145} x2={318} y2={145} stroke="#FFFFFF" strokeWidth={2} opacity={0.8} />
          <Circle cx={LOCAL.ground.x} cy={LOCAL.ground.y} r={10} fill="#AEB8C1" stroke={OUT} strokeWidth={2.5} />
          <Path
            d={`M${LOCAL.ground.x - 5},${LOCAL.ground.y} L${LOCAL.ground.x - 2.5},${LOCAL.ground.y - 4.3} L${LOCAL.ground.x + 2.5},${LOCAL.ground.y - 4.3} L${LOCAL.ground.x + 5},${LOCAL.ground.y} L${LOCAL.ground.x + 2.5},${LOCAL.ground.y + 4.3} L${LOCAL.ground.x - 2.5},${LOCAL.ground.y + 4.3} Z`}
            fill="#8A99A8"
            stroke={OUT}
            strokeWidth={1.2}
          />
        </G>
      ) : (
        // coolant tank (painted plastic, not a ground)
        <G>
          <Rect x={268} y={150} width={54} height={38} rx={8} fill="#E8DDB0" stroke={OUT} strokeWidth={3} opacity={0.95} />
          <Rect x={274} y={168} width={42} height={14} rx={4} fill="#4FC3A1" />
          <Circle cx={295} cy={150} r={7} fill="#2B3036" stroke={OUT} strokeWidth={2} />
        </G>
      )}

      <Key ang={keyAng} running={running} />
    </G>
  );
}

/** Jumper clamp: jaw tip at (0,0), handle trailing back along -x, rotated to `ang`. */
export function ClampArt({ p, ang, red, attached, held }: { p: Pt; ang: number; red: boolean; attached: boolean; held: boolean }) {
  const open = attached ? 0 : 5;
  const col = red ? CABLE.red.handle : CABLE.black.handle;
  return (
    <G transform={`translate(${p.x},${p.y}) rotate(${deg(ang)}) scale(${held ? 1.15 : 1})`}>
      <Path d={`M-18,-5 L3,${-open - 3} L3,${-open + 1} L-18,-1 Z`} fill="#C9D0D6" stroke={OUT} strokeWidth={2} />
      <Path d={`M-18,5 L3,${open + 3} L3,${open - 1} L-18,1 Z`} fill="#C9D0D6" stroke={OUT} strokeWidth={2} />
      <Rect x={-48} y={-10} width={32} height={20} rx={8} fill={col} stroke={OUT} strokeWidth={3} />
      <Line x1={-40} y1={-5} x2={-24} y2={-5} stroke={red ? '#FF8F86' : '#59616B'} strokeWidth={2} strokeLinecap="round" />
      <Circle cx={-17} cy={0} r={4} fill="#8A99A8" stroke={OUT} strokeWidth={1.5} />
    </G>
  );
}

export function SparkArt({ p, t, big }: { p: Pt; t: number; big: boolean }) {
  const life = big ? 0.9 : 0.6;
  const k = Math.min(1, t / life);
  const len = (big ? 18 : 10) + (big ? 50 : 26) * k;
  return (
    <G opacity={1 - k}>
      <Circle cx={p.x} cy={p.y} r={(big ? 22 : 12) * (1 - k * 0.5)} fill="#FFF6C8" opacity={0.8} />
      {Array.from({ length: big ? 14 : 9 }, (_, i) => {
        const a = i * 2.39996 + t * 3;
        return (
          <Line
            key={i}
            x1={p.x + Math.cos(a) * 6}
            y1={p.y + Math.sin(a) * 6}
            x2={p.x + Math.cos(a) * len}
            y2={p.y + Math.sin(a) * len}
            stroke={i % 2 ? colors.gold : '#FFFFFF'}
            strokeWidth={2.5}
            strokeLinecap="round"
          />
        );
      })}
    </G>
  );
}

// ---------- brief card animation ----------

function bez(a: Pt, c: Pt, b: Pt, u: number): Pt {
  const v = 1 - u;
  return {
    x: v * v * a.x + 2 * v * u * c.x + u * u * b.x,
    y: v * v * a.y + 2 * v * u * c.y + u * u * b.y,
  };
}

function partial(a: Pt, c: Pt, b: Pt, f: number) {
  const n = 24;
  const pts: string[] = [];
  for (let i = 0; i <= n; i++) {
    const q = bez(a, c, b, (i / n) * f);
    pts.push(`${q.x.toFixed(1)},${q.y.toFixed(1)}`);
  }
  return pts.join(' ');
}

function Badge({ p, n }: { p: Pt; n: number }) {
  return (
    <G>
      <Circle cx={p.x} cy={p.y - 24} r={10} fill={colors.gold} stroke={OUT} strokeWidth={2.5} />
      <SvgText x={p.x} y={p.y - 19.5} fontSize={12} fontFamily={fonts.black} fill={OUT} textAnchor="middle">
        {n}
      </SvgText>
    </G>
  );
}

function MiniBattery({ x, label }: { x: number; label: string }) {
  return (
    <G>
      <Rect x={x} y={34} width={100} height={56} rx={6} fill="#2C3138" stroke={OUT} strokeWidth={3} />
      <Circle cx={x + 22} cy={50} r={10} fill={colors.red} stroke={OUT} strokeWidth={2.5} />
      <Circle cx={x + 22} cy={50} r={5} fill="#BFC7CF" />
      <Circle cx={x + 78} cy={50} r={10} fill="#1A1E23" stroke={OUT} strokeWidth={2.5} />
      <Circle cx={x + 78} cy={50} r={5} fill="#BFC7CF" />
      <SvgText x={x + 50} y={80} fontSize={11} fontFamily={fonts.heavy} fill="#DDE3E8" textAnchor="middle">
        {label}
      </SvgText>
    </G>
  );
}

/** Animated demo of the 4-clamp order: cables draw on in sequence with numbers. */
export function BriefVisual() {
  const t = useRef(0);
  useGameLoop((dt) => {
    t.current += dt;
  }, true);
  const T = t.current % 7;
  const deadP = { x: 42, y: 50 };
  const donorP = { x: 222, y: 50 };
  const donorN = { x: 278, y: 50 };
  const gnd = { x: 104, y: 140 };
  const f1 = Math.min(1, Math.max(0, (T - 0.8) / 1.2));
  const f2 = Math.min(1, Math.max(0, (T - 3) / 1.3));
  const sparkOn = T > 4.3 && T < 4.9;
  return (
    <Svg width="100%" height={150} viewBox="0 0 320 170">
      <Rect x={0} y={0} width={320} height={170} fill="#1A222A" />
      <MiniBattery x={20} label="DEAD" />
      <MiniBattery x={200} label="DONOR" />
      {/* bare metal bracket on the dead car */}
      <Rect x={80} y={124} width={48} height={32} rx={5} fill="#D5DDE4" stroke={OUT} strokeWidth={2.5} />
      <Circle cx={gnd.x} cy={gnd.y} r={7} fill="#AEB8C1" stroke={OUT} strokeWidth={2} />
      {T > 0.3 && (
        <Polyline
          points={partial(deadP, { x: 132, y: 150 }, donorP, f1)}
          stroke={CABLE.red.main}
          strokeWidth={5}
          fill="none"
          strokeLinecap="round"
        />
      )}
      {T > 2.4 && (
        <Polyline
          points={partial(donorN, { x: 230, y: 168 }, gnd, f2)}
          stroke="#0B0D10"
          strokeWidth={5}
          fill="none"
          strokeLinecap="round"
        />
      )}
      {T > 2.4 && (
        <Polyline
          points={partial(donorN, { x: 230, y: 168 }, gnd, f2)}
          stroke="#7A8591"
          strokeWidth={1.5}
          fill="none"
          strokeLinecap="round"
        />
      )}
      {T > 0.3 && <Badge p={deadP} n={1} />}
      {f1 >= 1 && <Badge p={donorP} n={2} />}
      {T > 2.4 && <Badge p={donorN} n={3} />}
      {f2 >= 1 && <Badge p={{ x: gnd.x + 34, y: gnd.y + 10 }} n={4} />}
      {sparkOn && <SparkArt p={gnd} t={T - 4.3} big={false} />}
    </Svg>
  );
}
