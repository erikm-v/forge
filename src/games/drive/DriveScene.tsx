import { useMemo, type ReactElement } from 'react';
import Svg, { Circle, Defs, Ellipse, G, Line, LinearGradient, Path, Polygon, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { fonts } from '@/src/theme';
import { CAR_LEN } from './arcade';
import type { MissionDef, MissionRun } from './missions';
import type { DriveInputs, DriveState, Road } from './physics';

export type Particle = {
  x: number;
  h: number;
  vx: number;
  vh: number;
  life: number;
  max: number;
  r0: number;
  r1: number;
  kind: 'exhaust' | 'dark' | 'smoke' | 'fire';
};

export type Burst = { text: string; color: string; age: number; max: number };

type Props = {
  width: number;
  height: number;
  s: DriveState;
  inputs: DriveInputs;
  def: MissionDef;
  run?: MissionRun;
  road: Road;
  particles: Particle[];
  bursts: Burst[];
};

const OUT = '#0C1014';
const VIS = 1.6;

function ridge(tw: number, base: number, amp: number, seed: number, step = 24) {
  let d = `M0,${base + 200}`;
  for (let x = 0; x <= tw; x += step) {
    const y =
      base -
      amp * (0.55 + 0.25 * Math.sin((x / tw) * Math.PI * 2 * 3 + seed) + 0.2 * Math.sin((x / tw) * Math.PI * 2 * 7 + seed * 2.3));
    d += ` L${x},${y.toFixed(1)}`;
  }
  return `${d} L${tw},${base + 200} Z`;
}

function pines(tw: number, base: number, seed: number) {
  const out: { x: number; h: number }[] = [];
  let x = 10;
  let i = 0;
  while (x < tw) {
    const r = Math.abs(Math.sin(i * 12.9898 + seed) * 43758.5453) % 1;
    out.push({ x, h: 26 + r * 30 });
    x += 22 + r * 46;
    i++;
  }
  return out.map(({ x, h }) => `M${x},${base} L${x + h * 0.32},${base - h} L${x + h * 0.64},${base} Z`).join(' ');
}

function DriveSceneImpl({ width: W, height: H, s, inputs, def, run, road, particles, bursts }: Props) {
  const S = Math.max(14, W / 30, H / 14);
  const carSX = W * 0.36;
  const groundY = H * 0.7;
  const baseH = road.height(s.x);
  const roadY = (wx: number) => groundY - (road.height(wx) - baseH) * S * VIS;
  const toSX = (wx: number) => carSX + (wx - s.x) * S;

  const x0 = s.x - carSX / S - 4;
  const x1 = s.x + (W - carSX) / S + 4;
  const T = Math.max(22, H * 0.09);

  const tiles = useMemo(() => {
    const tw = 1600;
    return {
      tw,
      far: ridge(tw, H * 0.58, H * 0.26, 1.3, 32),
      mid: ridge(tw, H * 0.66, H * 0.14, 4.1, 28),
      pines: pines(tw, H * 0.67, 2.2),
    };
  }, [H]);

  // Road profile
  const pts: [number, number][] = [];
  for (let wx = Math.floor(x0); wx <= x1; wx += 1) pts.push([toSX(wx), roadY(wx)]);
  const top = pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const asphalt = `${top} ${pts
    .slice()
    .reverse()
    .map(([x, y]) => `${x.toFixed(1)},${(y + T).toFixed(1)}`)
    .join(' ')}`;
  const dirt = `${pts.map(([x, y]) => `${x.toFixed(1)},${(y + T).toFixed(1)}`).join(' ')} ${pts[pts.length - 1][0]},${H} ${pts[0][0]},${H}`;

  const dashes: string[] = [];
  for (let wx = Math.floor(x0 / 4) * 4; wx < x1; wx += 4) {
    const ax = toSX(wx);
    const bx = toSX(wx + 2);
    dashes.push(`M${ax.toFixed(1)},${(roadY(wx) + T * 0.42).toFixed(1)} L${bx.toFixed(1)},${(roadY(wx + 2) + T * 0.42).toFixed(1)}`);
  }

  const poles: { x: number; y: number }[] = [];
  for (let wx = Math.floor(x0 / 16) * 16 - 16; wx < x1 + 16; wx += 16) poles.push({ x: toSX(wx), y: roadY(wx) });
  const poleH = S * 5.2;

  const grade = road.grade(s.x) * VIS;
  const slopeDeg = (-Math.atan(grade) * 180) / Math.PI;
  const pitch = Math.max(-4, Math.min(4, -s.accel * 0.9));
  const shake = s.engineOn ? 0.5 + s.shudder * 3 : s.shudder * 3;
  const bounceY = (Math.random() - 0.5) * shake;

  const bays = def.bays ?? (def.bay ? [def.bay] : []);
  const ice = !!def.ice;
  const rival = run?.arena.rival;
  const lead = run?.arena.lead;
  const lights = run?.arena.lights ?? 0;
  const behind = def.trailer ? 11.6 : 6.6;
  const farOff = -((s.x * S * 0.05) % tiles.tw);
  const midOff = -((s.x * S * 0.2) % tiles.tw);

  return (
    <Svg width={W} height={H}>
      <Defs>
        <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#141D38" />
          <Stop offset="0.55" stopColor="#4A3A63" />
          <Stop offset="0.85" stopColor="#E0784A" />
          <Stop offset="1" stopColor="#F5A05A" />
        </LinearGradient>
        <LinearGradient id="beam" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#FFF2B0" stopOpacity="0.55" />
          <Stop offset="1" stopColor="#FFF2B0" stopOpacity="0" />
        </LinearGradient>
      </Defs>

      <Rect x={0} y={0} width={W} height={H} fill="url(#sky)" />
      {[0.08, 0.21, 0.37, 0.55, 0.69, 0.83, 0.94].map((f, i) => (
        <Circle key={i} cx={W * f} cy={H * (0.06 + ((i * 37) % 17) / 100)} r={1.4} fill="#FFFFFF" opacity={0.7} />
      ))}
      <Circle cx={W * 0.78} cy={H * 0.5} r={H * 0.2} fill="#FFB25C" opacity={0.25} />
      <Circle cx={W * 0.78} cy={H * 0.5} r={H * 0.11} fill="#FFD27A" />

      <G transform={`translate(${farOff},0)`}>
        <Path d={tiles.far} fill="#2E2A50" />
        <G transform={`translate(${tiles.tw},0)`}>
          <Path d={tiles.far} fill="#2E2A50" />
        </G>
      </G>
      <G transform={`translate(${midOff},0)`}>
        <Path d={tiles.mid} fill="#22324A" />
        <Path d={tiles.pines} fill="#18263A" />
        <G transform={`translate(${tiles.tw},0)`}>
          <Path d={tiles.mid} fill="#22324A" />
          <Path d={tiles.pines} fill="#18263A" />
        </G>
      </G>

      {/* telephone poles + wires */}
      {poles.map((p, i) => {
        const n = poles[i + 1];
        return (
          <G key={i}>
            {n && (
              <Path
                d={`M${p.x},${p.y - poleH + 8} Q${(p.x + n.x) / 2},${(p.y + n.y) / 2 - poleH + 30} ${n.x},${n.y - poleH + 8}`}
                stroke="#0C1014"
                strokeWidth={1.5}
                fill="none"
                opacity={0.8}
              />
            )}
            <Rect x={p.x - 3} y={p.y - poleH} width={6} height={poleH} fill="#2A1E16" />
            <Rect x={p.x - 16} y={p.y - poleH + 6} width={32} height={4} fill="#2A1E16" />
          </G>
        );
      })}

      {/* markers behind road */}
      {bays.map((b, i) => (
        <StopSign key={i} x={toSX(b[1])} y={roadY(b[1])} S={S} label={def.bays ? def.bayLabel ?? (bays.length > 1 ? `BAY ${i + 1}` : 'STOP') : 'STOP'} />
      ))}
      {def.crestX !== undefined && <Flag x={toSX(def.crestX)} y={roadY(def.crestX)} S={S} />}
      {def.finishX !== undefined && <Flag x={toSX(def.finishX)} y={roadY(def.finishX)} S={S} />}
      {def.tree && <Tree x={toSX(def.startX + 4.5)} y={roadY(def.startX + 4.5)} S={S} lights={lights} />}

      {/* far lane + rival (drag strip) */}
      {rival && (
        <G>
          <Rect x={0} y={groundY - S * 1.45} width={W} height={S * 1.45} fill="#3A4049" />
          <Path d={`M0,${groundY - S * 1.45} L${W},${groundY - S * 1.45}`} stroke={OUT} strokeWidth={2} />
          <Car
            sx={toSX(rival.x)}
            sy={groundY - S * 1.25}
            u={(S / 50) * 0.82}
            slopeDeg={0}
            pitch={Math.max(-4, Math.min(4, -rival.accel * 0.9))}
            bounceY={0}
            wheelAngle={(rival.wheelAngle * 180) / Math.PI}
            body="#3D8BFF"
            bodyShadow="#215BB0"
            head
            brake={false}
            driver
          />
        </G>
      )}

      {/* road */}
      <Polygon points={dirt} fill={ice ? '#E9F1F7' : '#3B2A1F'} />
      <Polygon points={asphalt} fill={ice ? '#5E7487' : '#30353D'} />
      {ice && <Polygon points={asphalt} fill="#BFE3FF" opacity={0.28} />}
      {bays.map((b, i) => (
        <Polygon
          key={i}
          points={`${toSX(b[0])},${roadY(b[0]) + 2} ${toSX(b[1])},${roadY(b[1]) + 2} ${toSX(b[1])},${roadY(b[1]) + T - 2} ${toSX(b[0])},${roadY(b[0]) + T - 2}`}
          fill="rgba(255,201,60,0.3)"
          stroke="#FFC93C"
          strokeWidth={3}
        />
      ))}
      {def.finishX !== undefined && <Checker x={toSX(def.finishX)} y={roadY(def.finishX)} T={T} />}
      <Path d={dashes.join(' ')} stroke="#E8E2D0" strokeWidth={3} strokeLinecap="round" />
      <Line x1={toSX(def.startX)} y1={roadY(def.startX) + 3} x2={toSX(def.startX)} y2={roadY(def.startX) + T - 3} stroke="#FFFFFF" strokeWidth={4} />
      <Polyline points={top} />

      {lead && (
        <Car
          sx={toSX(lead.x)}
          sy={roadY(lead.x)}
          u={S / 50}
          slopeDeg={0}
          pitch={lead.braking && lead.v > 0.2 ? 2 : 0}
          bounceY={0}
          wheelAngle={(lead.x / 0.3) * (180 / Math.PI)}
          body="#7C5CFF"
          bodyShadow="#4E36B8"
          head
          brake={lead.braking}
          driver={false}
        />
      )}

      {def.hill && (
        <Car
          sx={toSX(def.startX - behind)}
          sy={roadY(def.startX - behind)}
          u={S / 50}
          slopeDeg={(-Math.atan(road.grade(def.startX - behind) * VIS) * 180) / Math.PI}
          pitch={0}
          bounceY={0}
          wheelAngle={0}
          body="#5D6B78"
          bodyShadow="#3C4A57"
          head={false}
          brake={false}
          driver={false}
        />
      )}

      {/* headlight beam */}
      {s.engineOn && (
        <G transform={`translate(${carSX},${groundY}) rotate(${slopeDeg})`}>
          <Polygon points={`${S * 1.95},${-S * 0.75} ${S * 9},${-S * 1.6} ${S * 9},${S * 0.2}`} fill="url(#beam)" />
        </G>
      )}

      {def.trailer && <Trailer x={toSX(s.x - CAR_LEN / 2 - 2.6)} y={roadY(s.x - CAR_LEN / 2 - 2.6)} S={S} slopeDeg={slopeDeg} wheelAngle={(s.wheelAngle * 180) / Math.PI} />}
      <Car
        sx={carSX}
        sy={groundY}
        u={S / 50}
        slopeDeg={slopeDeg}
        pitch={pitch}
        bounceY={bounceY}
        wheelAngle={(s.wheelAngle * 180) / Math.PI}
        body="#FF7A1A"
        bodyShadow="#C2510A"
        head={s.engineOn}
        brake={inputs.brake > 0.05}
        driver
      />

      {particles.map((p, i) => {
        const k = 1 - p.life / p.max;
        const r = (p.r0 + (p.r1 - p.r0) * k) * S;
        const fill = p.kind === 'dark' ? '#2B2B2B' : p.kind === 'smoke' ? '#B9B4AC' : p.kind === 'fire' ? '#FF7A1A' : '#D9D6D0';
        const op = (p.kind === 'smoke' ? 0.75 : 0.55) * (p.life / p.max);
        return <Circle key={i} cx={toSX(p.x)} cy={roadY(p.x) - p.h * S} r={r} fill={fill} opacity={op} />;
      })}

      {bursts.map((b, i) => (
        <BurstView key={`${b.text}-${i}`} b={b} cx={W / 2} cy={H * 0.26 + i * 8} size={Math.min(W, 700) * 0.12} />
      ))}
    </Svg>
  );
}

function Polyline({ points }: { points: string }) {
  return <Path d={`M${points.replace(/ /g, ' L')}`} stroke={OUT} strokeWidth={3} fill="none" />;
}

function StopSign({ x, y, S, label = 'STOP' }: { x: number; y: number; S: number; label?: string }) {
  const h = S * 2.6;
  const r = S * 0.7;
  const oct = Array.from({ length: 8 }, (_, i) => {
    const a = (Math.PI / 4) * i + Math.PI / 8;
    return `${x + r * Math.cos(a)},${y - h + r * Math.sin(a)}`;
  }).join(' ');
  return (
    <G>
      <Rect x={x - 2.5} y={y - h} width={5} height={h} fill="#8A99A8" stroke={OUT} strokeWidth={1.5} />
      <Polygon points={oct} fill="#E5484D" stroke={OUT} strokeWidth={2.5} />
      <SvgText x={x} y={y - h + r * 0.32} fontSize={(r * 0.62 * 4) / Math.max(4, label.length)} fontFamily={fonts.brand} fill="#FFFFFF" textAnchor="middle">
        {label}
      </SvgText>
    </G>
  );
}

function Flag({ x, y, S }: { x: number; y: number; S: number }) {
  const h = S * 3.2;
  const fw = S * 1.6;
  const fh = S * 1;
  const cells: ReactElement[] = [];
  const n = 4;
  const m = 3;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++)
      if ((i + j) % 2 === 0)
        cells.push(<Rect key={`${i}${j}`} x={x + (fw / n) * i} y={y - h + (fh / m) * j} width={fw / n} height={fh / m} fill={OUT} />);
  return (
    <G>
      <Rect x={x - 2} y={y - h} width={4} height={h} fill="#E8E2D0" stroke={OUT} strokeWidth={1.2} />
      <Rect x={x} y={y - h} width={fw} height={fh} fill="#FFFFFF" stroke={OUT} strokeWidth={2} />
      {cells}
    </G>
  );
}

function Checker({ x, y, T }: { x: number; y: number; T: number }) {
  const n = 6;
  const c = (T - 4) / n;
  const cells: ReactElement[] = [];
  for (let i = 0; i < n; i++)
    for (let j = 0; j < 2; j++) cells.push(<Rect key={`${i}${j}`} x={x + j * c} y={y + 2 + i * c} width={c} height={c} fill={(i + j) % 2 ? OUT : '#FFFFFF'} />);
  return <G>{cells}</G>;
}

/** Drag-strip "Christmas tree": three ambers then green (red on a jump start). */
function Tree({ x, y, S, lights }: { x: number; y: number; S: number; lights: number }) {
  const h = S * 3.4;
  const r = S * 0.22;
  const bulbs = [
    { on: lights >= 1 && lights < 4, c: '#FFB020' },
    { on: lights >= 2 && lights < 4, c: '#FFB020' },
    { on: lights === 3, c: '#FFB020' },
    { on: lights === 4, c: '#3DDC84' },
    { on: lights === -1, c: '#FF3B30' },
  ];
  return (
    <G>
      <Rect x={x - 2.5} y={y - h} width={5} height={h} fill="#8A99A8" stroke={OUT} strokeWidth={1.5} />
      <Rect x={x - r * 1.8} y={y - h - r * 1.2} width={r * 3.6} height={r * 2.6 * bulbs.length + r * 0.6} rx={r} fill="#1A1E24" stroke={OUT} strokeWidth={2} />
      {bulbs.map((b, i) => (
        <Circle key={i} cx={x} cy={y - h + i * r * 2.6 + r * 0.4} r={r} fill={b.on ? b.c : '#3A3F47'} stroke={OUT} strokeWidth={1.5} />
      ))}
    </G>
  );
}

function Trailer({ x, y, S, slopeDeg, wheelAngle }: { x: number; y: number; S: number; slopeDeg: number; wheelAngle: number }) {
  const u = S / 50;
  // local units: trailer is ~4.4 m long (220 units), hitch at +125
  return (
    <G transform={`translate(${x},${y}) rotate(${slopeDeg}) scale(${u})`}>
      <Path d="M60,-30 L125,-30 L132,-24" stroke={OUT} strokeWidth={5} fill="none" />
      <Rect x={-100} y={-36} width={170} height={10} rx={3} fill="#8A99A8" stroke={OUT} strokeWidth={2.5} />
      <Path d="M-110,-40 Q-104,-92 -40,-96 L70,-96 Q96,-90 106,-62 L80,-40 Z" fill="#F4F1E8" stroke={OUT} strokeWidth={3} strokeLinejoin="round" />
      <Path d="M-104,-58 L96,-58" stroke="#2F7DD1" strokeWidth={7} />
      <Path d="M-40,-96 L-30,-118 L30,-118 L40,-96" fill="#8FC9EA" stroke={OUT} strokeWidth={2.5} />
      <Circle cx={-10} cy={-17} r={19} fill={OUT} />
      <Wheel cx={-10} cy={-17} angle={wheelAngle} />
    </G>
  );
}

type CarProps = {
  sx: number;
  sy: number;
  u: number;
  slopeDeg: number;
  pitch: number;
  bounceY: number;
  wheelAngle: number;
  body: string;
  bodyShadow: string;
  head: boolean;
  brake: boolean;
  driver: boolean;
};

const BODY =
  'M8,60 L8,40 Q8,30 18,26 L30,12 Q34,8 44,8 L112,8 Q120,8 126,14 L150,32 L184,36 Q196,38 196,48 L196,60 Z';

function Car({ sx, sy, u, slopeDeg, pitch, bounceY, wheelAngle, body, bodyShadow, head, brake, driver }: CarProps) {
  return (
    <G transform={`translate(${sx},${sy}) rotate(${slopeDeg}) scale(${u}) translate(-100,-79)`}>
      <Ellipse cx={100} cy={80} rx={92} ry={5} fill="rgba(0,0,0,0.35)" />
      <G transform={`translate(0,${bounceY}) rotate(${pitch},100,50)`}>
        <Path d={BODY} fill={body} />
        <Path d="M8,50 L196,50 L196,60 L8,60 Z" fill={bodyShadow} />
        <Path d="M34,14 Q36,12 44,12 L82,12 L82,30 L22,30 Z" fill="#8FC9EA" stroke={OUT} strokeWidth={2.5} strokeLinejoin="round" />
        <Path d="M88,12 L110,12 Q116,12 120,16 L138,30 L88,30 Z" fill="#8FC9EA" stroke={OUT} strokeWidth={2.5} strokeLinejoin="round" />
        <Path d="M40,28 L52,14 M58,28 L68,14" stroke="#FFFFFF" strokeWidth={3} opacity={0.55} strokeLinecap="round" />
        {driver && (
          <G>
            <Circle cx={100} cy={23} r={7} fill="#E8B48A" stroke={OUT} strokeWidth={2} />
            <Path d="M93,21 Q94,13 100,13 Q106,13 107,21 Z" fill="#FF7A1A" stroke={OUT} strokeWidth={2} />
            <Path d="M94,26 Q100,33 106,26" fill="#7A4A26" stroke={OUT} strokeWidth={1.5} />
          </G>
        )}
        <Path d="M86,32 L86,58" stroke={OUT} strokeWidth={2} />
        <Rect x={92} y={36} width={10} height={3} rx={1.5} fill={OUT} />
        <Rect x={188} y={38} width={8} height={7} rx={2} fill={head ? '#FFF6C8' : '#C9C2A0'} stroke={OUT} strokeWidth={2} />
        <Rect x={8} y={32} width={6} height={10} rx={1.5} fill={brake ? '#FF3B30' : '#8E2420'} stroke={OUT} strokeWidth={2} />
        {brake && <Circle cx={8} cy={37} r={9} fill="#FF3B30" opacity={0.35} />}
        <Rect x={4} y={58} width={10} height={4} rx={1} fill="#5D6B78" stroke={OUT} strokeWidth={1.5} />
        <Path d={BODY} fill="none" stroke={OUT} strokeWidth={3.2} strokeLinejoin="round" />
        <Circle cx={42} cy={62} r={21} fill={OUT} />
        <Circle cx={160} cy={62} r={21} fill={OUT} />
      </G>
      <Wheel cx={42} cy={62} angle={wheelAngle} />
      <Wheel cx={160} cy={62} angle={wheelAngle} />
    </G>
  );
}

function Wheel({ cx, cy, angle }: { cx: number; cy: number; angle: number }) {
  return (
    <G transform={`translate(${cx},${cy}) rotate(${angle})`}>
      <Circle r={17} fill="#1A1E24" stroke={OUT} strokeWidth={3} />
      <Circle r={10} fill="#B8C2CC" stroke={OUT} strokeWidth={2} />
      {[0, 72, 144, 216, 288].map((a) => (
        <Rect key={a} x={-1.6} y={-9.5} width={3.2} height={8} fill="#5D6B78" transform={`rotate(${a})`} />
      ))}
      <Circle r={3} fill={OUT} />
    </G>
  );
}

function BurstView({ b, cx, cy, size }: { b: Burst; cx: number; cy: number; size: number }) {
  const k = b.age / b.max;
  const scale = b.age < 0.12 ? (b.age / 0.12) * 1.15 : k > 0.75 ? 1 - (k - 0.75) * 2 : 1;
  const opacity = k > 0.75 ? 1 - (k - 0.75) * 4 : 1;
  const pts = Array.from({ length: 18 }, (_, i) => {
    const a = (Math.PI * 2 * i) / 18;
    const r = i % 2 === 0 ? 1 : 0.72;
    return `${(Math.cos(a) * r * 1.9).toFixed(3)},${(Math.sin(a) * r).toFixed(3)}`;
  }).join(' ');
  return (
    <G transform={`translate(${cx},${cy}) scale(${size * Math.max(0.01, scale)})`} opacity={Math.max(0, opacity)}>
      <Polygon points={pts} fill={b.color} stroke={OUT} strokeWidth={0.08} />
      <SvgText x={0} y={0.2} fontSize={0.55} fontFamily={fonts.brand} fill="#FFFFFF" stroke={OUT} strokeWidth={0.04} textAnchor="middle">
        {b.text}
      </SvgText>
    </G>
  );
}

export const DriveScene = DriveSceneImpl;
