import { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import type { Pt } from '../shared/scene';
import { OUT } from './art';
import { CAR_H, CAR_W, LOCAL2, PACK, type CapL, type CarL } from './layout';

const lp = (c: CarL, x: number, y: number) => ({ x: c.x + x, y: c.y + y });

function Post({ p, plus }: { p: Pt; plus: boolean }) {
  return (
    <G>
      <Circle cx={p.x} cy={p.y} r={13} fill={plus ? colors.red : '#1A1E23'} stroke={OUT} strokeWidth={3} />
      <Circle cx={p.x} cy={p.y} r={7} fill="#D5DDE4" stroke={OUT} strokeWidth={2} />
      <SvgText x={p.x + 20} y={p.y + 6} fontSize={16} fontFamily={fonts.black} fill={plus ? colors.red : '#DDE3E8'} textAnchor="middle">
        {plus ? '+' : '−'}
      </SvgText>
    </G>
  );
}

/** Light frost over a car's bay. */
export function Frost({ car }: { car: CarL }) {
  return (
    <G opacity={0.9}>
      <Rect x={car.x + 4} y={car.y + 4} width={CAR_W - 8} height={CAR_H - 8} rx={18} fill="#BFE6FF" opacity={0.14} />
      {[18, 70, 150, 236, 300].map((x, i) => (
        <Path
          key={x}
          d={`M${car.x + x},${car.y + 4} l5,${10 + (i % 3) * 6} l5,${-10 - (i % 3) * 6}`}
          fill="#E8F6FF"
          stroke={OUT}
          strokeWidth={1}
        />
      ))}
    </G>
  );
}

/** Dead car with the battery in the trunk: blank bay + remote + post in a fuse box. */
export function TrunkBay({ car, charge }: { car: CarL; charge: number }) {
  const b = lp(car, 26, 36);
  const f = lp(car, 194, 156);
  return (
    <G>
      <Rect x={b.x} y={b.y} width={124} height={80} rx={10} fill="#3E4852" stroke={OUT} strokeWidth={3} />
      <Circle cx={b.x + 36} cy={b.y + 34} r={22} fill="#2B333B" stroke={OUT} strokeWidth={2} />
      <SvgText x={b.x + 88} y={b.y + 36} fontSize={10} fontFamily={fonts.heavy} fill="#AEB8C1" textAnchor="middle">
        BATTERY
      </SvgText>
      <SvgText x={b.x + 88} y={b.y + 50} fontSize={10} fontFamily={fonts.heavy} fill="#AEB8C1" textAnchor="middle">
        IN TRUNK
      </SvgText>
      <Path d={`M${b.x + 74},${b.y + 62} h24 l-6,-5 m6,5 l-6,5`} stroke={colors.gold} strokeWidth={2.5} fill="none" strokeLinecap="round" />
      <Rect x={f.x} y={f.y} width={60} height={40} rx={6} fill="#1E2329" stroke={OUT} strokeWidth={2.5} />
      <Post p={lp(car, LOCAL2.post.x, LOCAL2.post.y)} plus />
      <Rect x={b.x + 6} y={b.y + 66} width={62} height={10} rx={4} fill="#15191E" stroke={OUT} strokeWidth={2} />
      <Rect
        x={b.x + 8}
        y={b.y + 68}
        width={Math.max(0, 58 * charge)}
        height={6}
        rx={3}
        fill={charge > 0.97 ? colors.green : charge > 0.5 ? colors.gold : colors.red}
      />
    </G>
  );
}

/** Hybrid donor: orange HV pack, fuse box jump terminal, ground bolt. */
export function HybridBay({ car }: { car: CarL }) {
  const b = lp(car, 22, 32);
  const f = lp(car, 13, 156);
  const g = lp(car, 298, 170);
  return (
    <G>
      <Rect x={b.x} y={b.y} width={132} height={88} rx={8} fill="#F08A1C" stroke={OUT} strokeWidth={3} />
      {[0, 1, 2, 3, 4].map((i) => (
        <Line
          key={i}
          x1={b.x + 10 + i * 26}
          y1={b.y + 80}
          x2={b.x + 24 + i * 26}
          y2={b.y + 66}
          stroke={OUT}
          strokeWidth={4}
          opacity={0.5}
        />
      ))}
      <Path d={`M${b.x + 40},${b.y + 14} l-10,22 h12 l-8,20 l22,-28 h-12 l8,-14 z`} fill={colors.gold} stroke={OUT} strokeWidth={2} />
      <SvgText x={b.x + 90} y={b.y + 44} fontSize={20} fontFamily={fonts.black} fill={OUT} textAnchor="middle">
        HV
      </SvgText>
      <Path
        d={`M${b.x + 132},${b.y + 30} C${b.x + 150},${b.y + 30} ${b.x + 150},${b.y + 80} ${b.x + 158},${b.y + 110}`}
        stroke="#F08A1C"
        strokeWidth={8}
        fill="none"
      />
      <Rect x={f.x} y={f.y} width={40} height={40} rx={6} fill="#1E2329" stroke={OUT} strokeWidth={2.5} />
      <Post p={lp(car, LOCAL2.jump.x, LOCAL2.jump.y)} plus />
      <Rect x={g.x - 24} y={g.y - 22} width={50} height={42} rx={6} fill="#59646F" stroke={OUT} strokeWidth={2.5} />
      <Post p={g} plus={false} />
    </G>
  );
}

/** Decoy grounds: shiny engine lift hook + fuel line. */
export function Decoys({ car }: { car: CarL }) {
  const h = lp(car, LOCAL2.hook.x, LOCAL2.hook.y);
  const y = car.y + LOCAL2.fuelY;
  const x0 = car.x + LOCAL2.fuelX[0];
  const x1 = car.x + LOCAL2.fuelX[1];
  return (
    <G>
      <Path d={`M${x0},${y} L${x1},${y}`} stroke={OUT} strokeWidth={10} strokeLinecap="round" />
      <Path d={`M${x0},${y} L${x1},${y}`} stroke="#E8C23A" strokeWidth={6} strokeLinecap="round" />
      <Path d={`M${x0 + 30},${y - 9} q-5,6 0,9 q5,-3 0,-9 z`} fill="#E8C23A" stroke={OUT} strokeWidth={1.2} />
      <Path d={`M${x1},${y} L${x1 + 10},${y - 40}`} stroke="#E8C23A" strokeWidth={6} strokeLinecap="round" />
      <Circle cx={h.x} cy={h.y} r={14} fill="none" stroke={OUT} strokeWidth={9} />
      <Circle cx={h.x} cy={h.y} r={14} fill="none" stroke="#E9EEF2" strokeWidth={5} />
      <Line x1={h.x - 7} y1={h.y - 9} x2={h.x - 3} y2={h.y - 12} stroke="#FFFFFF" strokeWidth={2} />
      <Circle cx={h.x} cy={h.y} r={5} fill="#AEB8C1" stroke={OUT} strokeWidth={1.5} />
    </G>
  );
}

/** White-green corrosion over a terminal; k = 1 crusty … 0 clean. */
export function Crust({ p, k }: { p: Pt; k: number }) {
  if (k <= 0.02) return null;
  const blobs = [
    [-6, -4, 7],
    [5, -6, 6],
    [7, 4, 7],
    [-4, 7, 6],
    [0, 0, 6],
    [-10, 3, 4],
    [11, -1, 4],
  ];
  return (
    <G opacity={0.25 + 0.75 * k}>
      {blobs.map(([x, y, r], i) => (
        <Circle
          key={i}
          cx={p.x + x}
          cy={p.y + y}
          r={r * (0.5 + 0.5 * k)}
          fill={i % 2 ? '#CFE9C8' : '#F1F4E6'}
          stroke="#7BAE84"
          strokeWidth={1}
        />
      ))}
    </G>
  );
}

/** Closed caps / covers. */
export function CapArt({ cap, car }: { cap: CapL; car: CarL }) {
  const p = cap.p;
  if (cap.big) {
    const b = lp(car, 22, 32);
    return (
      <G>
        <Rect x={b.x} y={b.y} width={132} height={88} rx={10} fill="#454F59" stroke={OUT} strokeWidth={3} />
        {[0, 1, 2, 3].map((i) => (
          <Line key={i} x1={b.x + 16} y1={b.y + 18 + i * 16} x2={b.x + 116} y2={b.y + 18 + i * 16} stroke="#2B333B" strokeWidth={3} />
        ))}
        <Path
          d={`M${b.x + 120},${b.y + 44} h22 l-7,-7 m7,7 l-7,7`}
          stroke={colors.gold}
          strokeWidth={3}
          fill="none"
          strokeLinecap="round"
        />
      </G>
    );
  }
  return (
    <G>
      <Rect x={p.x - 16} y={p.y - 16} width={32} height={30} rx={9} fill={colors.red} stroke={OUT} strokeWidth={3} />
      <SvgText x={p.x} y={p.y + 6} fontSize={17} fontFamily={fonts.black} fill="#FFE1DE" textAnchor="middle">
        +
      </SvgText>
      <Rect x={p.x + 12} y={p.y - 6} width={10} height={10} rx={3} fill="#B0302E" stroke={OUT} strokeWidth={2} />
    </G>
  );
}

/** An opened small cap, flipped to the side. */
export function CapOpen({ p }: { p: Pt }) {
  return <Rect x={p.x + 16} y={p.y - 10} width={12} height={28} rx={5} fill={colors.red} stroke={OUT} strokeWidth={2.5} />;
}

/** Cracked, bulging, leaking battery + acid puddle. */
export function LeakBattery({ car, t }: { car: CarL; t: number }) {
  const b = lp(car, 26, 36);
  const drip = (t * 0.9) % 1;
  return (
    <G>
      <Path
        d={`M${b.x + 104},${b.y + 70} C${b.x + 150},${b.y + 66} ${b.x + 158},${b.y + 104} ${b.x + 134},${b.y + 112} C${b.x + 112},${b.y + 118} ${b.x + 96},${b.y + 96} ${b.x + 104},${b.y + 70} Z`}
        fill="#B8E04A"
        opacity={0.55}
        stroke="#7FA82A"
        strokeWidth={2}
      />
      <Path d={`M${b.x},${b.y + 10} Q${b.x - 9},${b.y + 40} ${b.x},${b.y + 72}`} stroke={OUT} strokeWidth={3} fill="#2C3138" />
      <Path
        d={`M${b.x + 62},${b.y + 2} l-8,16 l10,8 l-12,14 l8,10 l-6,14`}
        stroke="#0A0C0E"
        strokeWidth={3.5}
        fill="none"
        strokeLinejoin="round"
      />
      <Path d={`M${b.x + 62},${b.y + 2} l-8,16 l10,8 l-12,14 l8,10 l-6,14`} stroke="#B8E04A" strokeWidth={1.2} fill="none" opacity={0.8} />
      <Circle cx={b.x + 118} cy={b.y + 60 + drip * 34} r={3.5 * (1 - drip * 0.4)} fill="#B8E04A" stroke={OUT} strokeWidth={1} />
    </G>
  );
}

/** Portable jump pack, power button lit when on. */
export function PackArt({ car, on, t }: { car: CarL; on: boolean; t: number }) {
  const x = car.x;
  const y = car.y;
  const btn = lp(car, PACK.btn.x, PACK.btn.y);
  const glow = on ? 0.6 + 0.4 * Math.sin(t * 6) : 0;
  return (
    <G>
      <Rect x={x} y={y} width={PACK.w} height={PACK.h} rx={16} fill="#E8B21C" stroke={OUT} strokeWidth={4} />
      <Rect x={x + 8} y={y + 8} width={PACK.w - 16} height={PACK.h - 16} rx={10} fill="#2B3036" stroke={OUT} strokeWidth={2.5} />
      <Post p={lp(car, PACK.pos.x, PACK.pos.y)} plus />
      <Post p={lp(car, PACK.neg.x, PACK.neg.y)} plus={false} />
      {[0, 1, 2, 3].map((i) => (
        <Rect key={i} x={x + 116 + i * 10} y={y + 72} width={7} height={14} rx={2} fill={colors.green} stroke={OUT} strokeWidth={1} />
      ))}
      {on && <Circle cx={btn.x} cy={btn.y} r={24} fill={colors.green} opacity={0.25 * glow} />}
      <Circle cx={btn.x} cy={btn.y} r={17} fill={on ? colors.green : '#59646F'} stroke={OUT} strokeWidth={3} />
      <Path
        d={`M${btn.x - 6},${btn.y - 6} A8.5,8.5 0 1,0 ${btn.x + 6},${btn.y - 6}`}
        stroke={OUT}
        strokeWidth={2.5}
        fill="none"
        strokeLinecap="round"
      />
      <Line x1={btn.x} y1={btn.y - 11} x2={btn.x} y2={btn.y - 2} stroke={OUT} strokeWidth={2.5} strokeLinecap="round" />
      <SvgText
        x={x + PACK.w / 2}
        y={y + PACK.h + 16}
        fontSize={12}
        fontFamily={fonts.heavy}
        fill="#E6EBEF"
        textAnchor="middle"
        letterSpacing={1}
      >
        JUMP PACK
      </SvgText>
    </G>
  );
}

/** Starter heat bar beside the dead car's key. */
export function HeatBar({ car, heat }: { car: CarL; heat: number }) {
  const x = car.x + 140;
  const y = car.y + 128;
  const h = 64;
  const col = heat > 0.75 ? colors.red : heat > 0.45 ? colors.orange : colors.gold;
  return (
    <G>
      <Rect x={x} y={y} width={12} height={h} rx={5} fill="#15191E" stroke={OUT} strokeWidth={2} />
      <Rect x={x + 2} y={y + 2 + (h - 4) * (1 - heat)} width={8} height={(h - 4) * heat} rx={3} fill={col} />
      <Path
        d={`M${x + 6},${y - 14} q-6,6 0,11 q6,-5 0,-11 z`}
        fill={heat > 0.75 ? colors.red : colors.orange}
        stroke={OUT}
        strokeWidth={1.2}
      />
    </G>
  );
}

export function BrushArt({ p, held }: { p: Pt; held: boolean }) {
  return (
    <G transform={`translate(${p.x},${p.y}) rotate(-35) scale(${held ? 1.12 : 1})`}>
      <Rect x={-14} y={-8} width={28} height={16} rx={3} fill="#8A6A44" stroke={OUT} strokeWidth={2.5} />
      {[-10, -5, 0, 5, 10].map((x) => (
        <Line key={x} x1={x} y1={8} x2={x} y2={15} stroke="#C9D0D6" strokeWidth={2} />
      ))}
      <Rect x={-5} y={-44} width={10} height={38} rx={4} fill="#B6875A" stroke={OUT} strokeWidth={2.5} />
    </G>
  );
}

export function TorchArt({ p, held }: { p: Pt; held: boolean }) {
  return (
    <G transform={`translate(${p.x},${p.y}) scale(${held ? 1.12 : 1})`}>
      <Circle cx={0} cy={0} r={13} fill="#FFF6C8" stroke={OUT} strokeWidth={2.5} />
      <Rect x={-7} y={12} width={14} height={30} rx={4} fill="#3A444E" stroke={OUT} strokeWidth={2.5} />
      <Rect x={-3} y={20} width={6} height={6} rx={2} fill={colors.gold} />
    </G>
  );
}

export function PhoneArt({ p, k }: { p: Pt; k: number }) {
  const r = 26;
  const a = k * Math.PI * 2;
  return (
    <G>
      <Circle cx={p.x} cy={p.y} r={r} fill="#1E2329" stroke={OUT} strokeWidth={3} />
      {k > 0 && (
        <Path
          d={`M${p.x},${p.y - r + 3} A${r - 3},${r - 3} 0 ${a > Math.PI ? 1 : 0},1 ${p.x + Math.sin(a) * (r - 3)},${p.y - Math.cos(a) * (r - 3)}`}
          stroke={colors.green}
          strokeWidth={5}
          fill="none"
          strokeLinecap="round"
        />
      )}
      <Rect x={p.x - 8} y={p.y - 14} width={16} height={26} rx={4} fill="#59646F" stroke={OUT} strokeWidth={2} />
      <Rect x={p.x - 5} y={p.y - 10} width={10} height={15} rx={1} fill="#7FC8F0" />
      <SvgText x={p.x + r + 22} y={p.y + 4} fontSize={11} fontFamily={fonts.heavy} fill="#E6EBEF" textAnchor="middle" letterSpacing={1}>
        TOW
      </SvgText>
    </G>
  );
}

/** Night: dark sheet with a soft hole of light at p. */
export function Darkness({ w, h, p, r }: { w: number; h: number; p: Pt; r: number }) {
  const ring = (rr: number) => `M0,0 H${w} V${h} H0 Z M${p.x - rr},${p.y} a${rr},${rr} 0 1,0 ${rr * 2},0 a${rr},${rr} 0 1,0 ${-rr * 2},0 Z`;
  return (
    <G pointerEvents="none">
      <Path d={ring(r)} fill="#05070A" opacity={0.4} fillRule="evenodd" />
      <Path d={ring(r * 1.15)} fill="#05070A" opacity={0.5} fillRule="evenodd" />
      <Path d={ring(r * 1.35)} fill="#05070A" opacity={0.85} fillRule="evenodd" />
      <Circle cx={p.x} cy={p.y} r={r} fill="#FFF6C8" opacity={0.06} />
    </G>
  );
}
