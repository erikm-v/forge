import type { ReactNode } from 'react';
import { Circle, Ellipse, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import type { Pt } from '../shared/scene';
import {
  AED_BOX,
  AED_POWER,
  AED_SHOCK,
  ARM,
  BREAKER,
  CAR,
  CASUALTY,
  CHEST,
  DOOR,
  HAZ_SPOT,
  HEAD,
  HIP_L,
  HIP_R,
  KEY_SPOT,
  LANE_EDGE,
  LEG,
  LOT_AISLE,
  OUTLET,
  PIVOT,
  POLE,
  SH_L,
  SH_R,
  STICK_HOME,
  SWITCH,
  VALVE,
  VBW,
  WIRE,
  doorHandleY,
  farKnee,
  gasLevel,
  joint,
  lotCarX,
  type Sim,
} from './sceneSim';

export const OUT = '#0C1014';
const SKIN = '#E8B894';
const SKIN_D = '#C98E68';
const SHIRT = '#4C7FB8';
const PANTS = '#3A4350';
const HAIR = '#4A3222';

/** text pill in viewBox units (keep size >= 12 for phones) */
export function Pill({ x, y, text, color = colors.text, bg = 'rgba(12,16,20,0.85)', size = 13 }: { x: number; y: number; text: string; color?: string; bg?: string; size?: number }) {
  const w = text.length * size * 0.62 + 14;
  const h = size + 9;
  return (
    <G>
      <Rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={h / 2} fill={bg} />
      <SvgText x={x} y={y + size * 0.36} fontSize={size} fontFamily={fonts.heavy} fontWeight="800" fill={color} textAnchor="middle">
        {text}
      </SvgText>
    </G>
  );
}

function Ring({ x, y, r, pulse, color = '#FFFFFF' }: { x: number; y: number; r: number; pulse: number; color?: string }) {
  return <Circle cx={x} cy={y} r={r + pulse * 4} fill="none" stroke={color} strokeWidth={2.5} strokeDasharray="6 5" opacity={0.55 + pulse * 0.35} />;
}

// ---------- small props ----------

export function TopCar({ x, y, w, h, color, faceLeft = true, lights = false, blink = false }: { x: number; y: number; w: number; h: number; color: string; faceLeft?: boolean; lights?: boolean; blink?: boolean }) {
  const f = faceLeft ? -1 : 1;
  const fx = x + (f * w) / 2;
  const rx = x - (f * w) / 2;
  return (
    <G>
      <Rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={12} fill={color} stroke={OUT} strokeWidth={3} />
      <Rect x={x + f * w * 0.12 - w * 0.13} y={y - h / 2 + 6} width={w * 0.26} height={h - 12} rx={5} fill="#9ED4F5" stroke={OUT} strokeWidth={2} />
      <Rect x={x - f * w * 0.28 - w * 0.08} y={y - h / 2 + 7} width={w * 0.16} height={h - 14} rx={4} fill="#7FB3D6" stroke={OUT} strokeWidth={2} />
      {lights && (
        <G>
          <Circle cx={fx - f * 4} cy={y - h / 2 + 7} r={4} fill="#FFF2B0" />
          <Circle cx={fx - f * 4} cy={y + h / 2 - 7} r={4} fill="#FFF2B0" />
        </G>
      )}
      {blink &&
        [fx - f * 5, rx + f * 5].map((cx, i) => (
          <G key={i}>
            <Circle cx={cx} cy={y - h / 2 + 5} r={7} fill="#FFB020" opacity={0.95} />
            <Circle cx={cx} cy={y + h / 2 - 5} r={7} fill="#FFB020" opacity={0.95} />
          </G>
        ))}
    </G>
  );
}

export function TriangleIcon({ x, y, s = 1, placed = false }: { x: number; y: number; s?: number; placed?: boolean }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${s})`}>
      <Path d="M0,-20 L19,14 L-19,14 Z" fill={placed ? '#FF5A3C' : '#E8442A'} stroke={OUT} strokeWidth={3} strokeLinejoin="round" />
      <Path d="M0,-9 L9,8 L-9,8 Z" fill="none" stroke="#FFFFFF" strokeWidth={2.5} strokeLinejoin="round" />
    </G>
  );
}

export function PersonTop({ x, y, color, s = 1, label }: { x: number; y: number; color: string; s?: number; label?: string }) {
  return (
    <G>
      <G transform={`translate(${x} ${y}) scale(${s})`}>
        <Ellipse cx={0} cy={6} rx={20} ry={12} fill={color} stroke={OUT} strokeWidth={2.5} />
        <Circle cx={0} cy={-6} r={11} fill={SKIN} stroke={OUT} strokeWidth={2.5} />
        <Path d="M-10,-9 Q0,-20 10,-9" fill={HAIR} stroke={OUT} strokeWidth={2} />
      </G>
      {label ? <Pill x={x} y={y + 30 * s} text={label} size={12} /> : null}
    </G>
  );
}

export function Rescuer({ p, pulse, active }: { p: Pt; pulse: number; active: boolean }) {
  return (
    <G>
      {active && <Ring x={p.x} y={p.y} r={26} pulse={pulse} color={colors.orange} />}
      <Circle cx={p.x} cy={p.y} r={22} fill={colors.orange} opacity={0.25} />
      <PersonTop x={p.x} y={p.y} color={colors.orange} />
      <Pill x={p.x} y={p.y + 34} text="YOU" color={OUT} bg={colors.orange} size={12} />
    </G>
  );
}

/** small casualty lying on the ground, seen from above */
export function MiniCasualty({ x, y, r = 0 }: { x: number; y: number; r?: number }) {
  return (
    <G transform={`translate(${x} ${y}) rotate(${r})`}>
      <Path d="M8,-6 L44,-10 M8,6 L44,10" stroke={PANTS} strokeWidth={9} strokeLinecap="round" />
      <Path d="M-14,-10 L-2,-24 M-14,10 L-4,24" stroke={SHIRT} strokeWidth={7} strokeLinecap="round" />
      <Rect x={-20} y={-12} width={32} height={24} rx={9} fill={SHIRT} stroke={OUT} strokeWidth={2.5} />
      <Circle cx={-30} cy={0} r={10} fill={SKIN} stroke={OUT} strokeWidth={2.5} />
    </G>
  );
}

export function PhoneIcon({ x, y, label, done }: { x: number; y: number; label: string; done?: boolean }) {
  return (
    <G>
      <Circle cx={x} cy={y} r={28} fill={done ? colors.green : '#1E2A34'} stroke={OUT} strokeWidth={3} />
      <Rect x={x - 10} y={y - 17} width={20} height={34} rx={4} fill="#E9EEF2" stroke={OUT} strokeWidth={2.5} />
      <SvgText x={x} y={y + 5} fontSize={11} fontFamily={fonts.black} fontWeight="900" fill={colors.red} textAnchor="middle">
        911
      </SvgText>
      <Pill x={x} y={y + 40} text={label} size={12} />
    </G>
  );
}

export function AedIcon({ x, y, label, done }: { x: number; y: number; label: string; done?: boolean }) {
  return (
    <G>
      <Circle cx={x} cy={y} r={28} fill={done ? colors.green : '#1E2A34'} stroke={OUT} strokeWidth={3} />
      <Path d={`M${x},${y + 14} C${x - 22},${y} ${x - 14},${y - 18} ${x},${y - 8} C${x + 14},${y - 18} ${x + 22},${y} ${x},${y + 14} Z`} fill={colors.red} stroke={OUT} strokeWidth={2.5} />
      <Path d={`M${x + 2},${y - 10} l-6,10 h6 l-4,9`} stroke="#FFFFFF" strokeWidth={2.5} fill="none" strokeLinejoin="round" />
      <Pill x={x} y={y + 40} text={label} size={12} />
    </G>
  );
}

export function HandsIcon({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${s})`}>
      <Path d="M-16,8 Q-18,-10 -4,-14 L10,-14 Q18,-12 18,-2 L18,8 Q18,16 8,16 L-8,16 Q-16,16 -16,8 Z" fill={SKIN} stroke={OUT} strokeWidth={2.5} />
      <Path d="M-12,2 Q-12,-8 0,-8 L12,-8 Q16,-6 16,0 L16,6 Q14,12 6,12 L-6,12 Q-12,10 -12,2 Z" fill={SKIN_D} stroke={OUT} strokeWidth={2} />
      <Path d="M-6,-8 v-8 M0,-8 v-9 M6,-8 v-8" stroke={OUT} strokeWidth={2} strokeLinecap="round" />
    </G>
  );
}

// ---------- site views ----------

function Traffic({ t, mirror }: { t: number; mirror: boolean }) {
  const lanes = [
    { y: 244, dir: mirror ? 1 : -1, speed: 170, cols: ['#C9D2DA', '#B23A3A'] },
    { y: 154, dir: mirror ? -1 : 1, speed: 140, cols: ['#3A6FB0', '#D8B13A'] },
  ];
  return (
    <G>
      {lanes.map((ln, li) =>
        ln.cols.map((c, k) => {
          const span = VBW + 260;
          const raw = (t * ln.speed + k * (span / 2) + li * 90) % span;
          const x = ln.dir > 0 ? raw - 130 : VBW + 130 - raw;
          return <TopCar key={`${li}${k}`} x={x} y={ln.y} w={96} h={46} color={c} faceLeft={ln.dir < 0} lights />;
        }),
      )}
    </G>
  );
}

function LaneArrow({ x, y, dir }: { x: number; y: number; dir: number }) {
  return <Path d={`M${x - dir * 22},${y} L${x + dir * 22},${y} M${x + dir * 10},${y - 10} L${x + dir * 22},${y} L${x + dir * 10},${y + 10}`} stroke="#FFFFFF" strokeWidth={4} fill="none" opacity={0.5} strokeLinecap="round" strokeLinejoin="round" />;
}

function Puffs({ x, y, t, dir }: { x: number; y: number; t: number; dir: number }) {
  return (
    <G>
      {[0, 1, 2].map((k) => {
        const ph = (t * 0.9 + k / 3) % 1;
        return <Circle key={k} cx={x + dir * ph * 40} cy={y - ph * 10} r={5 + ph * 9} fill="#AEB6BE" opacity={(1 - ph) * 0.55} />;
      })}
    </G>
  );
}

function Sparks({ x, y, t }: { x: number; y: number; t: number }) {
  return (
    <G>
      {[0, 1, 2, 3, 4, 5].map((k) => {
        const ph = (t * 3 + k * 0.17) % 1;
        const a = k * 1.05 + Math.sin(t * 7 + k) * 0.4;
        return <Path key={k} d={`M${x + Math.cos(a) * ph * 8},${y + Math.sin(a) * ph * 8} l${Math.cos(a) * 9},${Math.sin(a) * 9}`} stroke="#FFE27A" strokeWidth={3} strokeLinecap="round" opacity={1 - ph} />;
      })}
      <Circle cx={x} cy={y} r={5 + Math.sin(t * 30) * 2} fill="#FFF6C8" />
    </G>
  );
}

export function SiteView({ s, pulse, playing }: { s: Sim; pulse: number; playing: boolean }) {
  const st = s.cfg.setting;
  const t = s.t;
  const c = CASUALTY[st];
  const big = 2000;
  const body: ReactNode[] = [];
  if (st === 'road') {
    const m = s.cfg.mirror;
    const mx = (x: number) => (m ? VBW - x : x);
    body.push(
      <G key="road">
        <Rect x={-big} y={-big} width={big * 2 + VBW} height={big * 2} fill="#3E5A2E" />
        <Rect x={-big} y={110} width={big * 2 + VBW} height={LANE_EDGE - 110} fill="#2B2F33" />
        <Line x1={-big} y1={199} x2={VBW + big} y2={199} stroke="#E8C547" strokeWidth={4} strokeDasharray="22 18" />
        <Line x1={-big} y1={LANE_EDGE} x2={VBW + big} y2={LANE_EDGE} stroke="#E9EEF2" strokeWidth={4} />
        <Line x1={-big} y1={113} x2={VBW + big} y2={113} stroke="#E9EEF2" strokeWidth={4} />
        <Rect x={-big} y={LANE_EDGE + 2} width={big * 2 + VBW} height={64} fill="#6B6257" />
        <LaneArrow x={70} y={268} dir={m ? 1 : -1} />
        <LaneArrow x={330} y={268} dir={m ? 1 : -1} />
        <LaneArrow x={200} y={134} dir={m ? -1 : 1} />
        <Traffic t={t} mirror={m} />
        <TopCar x={CAR.x} y={CAR.y} w={CAR.w} h={CAR.h} color="#7A8B4A" faceLeft={!m} blink={s.hazardsOn && Math.sin(t * 8) > 0} />
        {/* open driver door */}
        <Path d={`M${mx(CAR.x - 14)},${CAR.y + CAR.h / 2} l${m ? 26 : -26},22`} stroke={OUT} strokeWidth={6} strokeLinecap="round" />
        <Path d={`M${mx(CAR.x - 14)},${CAR.y + CAR.h / 2} l${m ? 26 : -26},22`} stroke="#7A8B4A" strokeWidth={3} strokeLinecap="round" />
        {!s.engineOff && <Puffs x={mx(CAR.x + CAR.w / 2 + 4)} y={CAR.y + 14} t={t} dir={m ? -1 : 1} />}
        <G>
          <Circle cx={mx(KEY_SPOT.x)} cy={KEY_SPOT.y} r={17} fill={s.engineOff ? colors.green : '#1E2A34'} stroke={OUT} strokeWidth={2.5} />
          <Circle cx={mx(KEY_SPOT.x) - 4} cy={KEY_SPOT.y} r={5} fill="none" stroke="#E9EEF2" strokeWidth={2.5} />
          <Path d={`M${mx(KEY_SPOT.x) + 1},${KEY_SPOT.y} h10 m-4,0 v4`} stroke="#E9EEF2" strokeWidth={2.5} strokeLinecap="round" />
          <Circle cx={mx(HAZ_SPOT.x)} cy={HAZ_SPOT.y} r={17} fill={s.hazardsOn ? colors.green : '#1E2A34'} stroke={OUT} strokeWidth={2.5} />
          <Path d={`M${mx(HAZ_SPOT.x)},${HAZ_SPOT.y - 9} l9,15 h-18 Z`} fill="none" stroke={colors.red} strokeWidth={3} strokeLinejoin="round" />
          {playing && !s.engineOff && <Ring x={mx(KEY_SPOT.x)} y={KEY_SPOT.y} r={19} pulse={pulse} />}
          {playing && !s.hazardsOn && <Ring x={mx(HAZ_SPOT.x)} y={HAZ_SPOT.y} r={19} pulse={pulse} />}
        </G>
        {s.tri.placed && <TriangleIcon x={s.tri.x} y={s.tri.y} placed />}
        {!s.tri.placed && s.held?.kind !== 'triangle' && (
          <G>
            <Rect x={14} y={566} width={88} height={64} rx={12} fill="#1E2A34" stroke={OUT} strokeWidth={2.5} />
            <Pill x={58} y={556} text="KIT" size={12} />
          </G>
        )}
        {!s.tri.placed && <TriangleIcon x={s.tri.x} y={s.tri.y} s={s.held?.kind === 'triangle' ? 1.2 : 1} />}
      </G>,
    );
  } else if (st === 'workshop') {
    body.push(
      <G key="ws">
        <Rect x={-big} y={-big} width={big * 2 + VBW} height={big * 2} fill="#5B5F63" />
        <Rect x={-big} y={-big} width={big * 2 + VBW} height={big + 104} fill="#3A3F45" />
        <Rect x={-big} y={100} width={big * 2 + VBW} height={8} fill="#2A2E33" />
        {[160, 260, 360, 460, 560].map((y) => (
          <Line key={y} x1={-big} y1={y} x2={VBW + big} y2={y} stroke="#53575B" strokeWidth={2} />
        ))}
        <Rect x={250} y={120} width={140} height={60} rx={6} fill="#8A6A44" stroke={OUT} strokeWidth={3} />
        <Rect x={264} y={132} width={36} height={18} rx={3} fill="#C24A3A" stroke={OUT} strokeWidth={2} />
        {/* outlet */}
        <Rect x={OUTLET.x - 18} y={OUTLET.y - 22} width={36} height={44} rx={6} fill="#E9EEF2" stroke={OUT} strokeWidth={2.5} />
        {!s.powerOff ? (
          <Rect x={OUTLET.x - 9} y={OUTLET.y - 4} width={18} height={20} rx={3} fill="#2A2F35" stroke={OUT} strokeWidth={2} />
        ) : (
          <Rect x={OUTLET.x - 9} y={OUTLET.y + 30} width={18} height={20} rx={3} fill="#2A2F35" stroke={OUT} strokeWidth={2} />
        )}
        <Pill x={OUTLET.x} y={OUTLET.y - 38} text="OUTLET" size={12} />
        {/* breaker */}
        <Rect x={BREAKER.x - 26} y={BREAKER.y - 30} width={52} height={60} rx={6} fill="#9AA6B2" stroke={OUT} strokeWidth={2.5} />
        {[0, 1, 2].map((k) => (
          <Rect key={k} x={BREAKER.x - 16} y={BREAKER.y - 20 + k * 15} width={32} height={10} rx={2} fill={k === 1 && s.powerOff ? colors.red : '#2A2F35'} />
        ))}
        <Pill x={BREAKER.x} y={BREAKER.y + 44} text="BREAKER" size={12} />
        {playing && !s.powerOff && (
          <G>
            <Ring x={OUTLET.x} y={OUTLET.y} r={28} pulse={pulse} />
            <Ring x={BREAKER.x} y={BREAKER.y} r={36} pulse={pulse} />
          </G>
        )}
        {/* cord to the drill */}
        <Path d={`M${OUTLET.x},${s.powerOff ? OUTLET.y + 40 : OUTLET.y + 6} C${OUTLET.x + 10},180 90,300 140,330 S${c.x - 40},${c.y + 30} ${c.x - 28},${c.y + 28}`} stroke={OUT} strokeWidth={7} fill="none" />
        <Path d={`M${OUTLET.x},${s.powerOff ? OUTLET.y + 40 : OUTLET.y + 6} C${OUTLET.x + 10},180 90,300 140,330 S${c.x - 40},${c.y + 30} ${c.x - 28},${c.y + 28}`} stroke="#E0A43A" strokeWidth={4} fill="none" />
        <Rect x={c.x - 46} y={c.y + 16} width={30} height={18} rx={5} fill="#E0A43A" stroke={OUT} strokeWidth={2.5} />
        {!s.powerOff && <Sparks x={140} y={330} t={t} />}
      </G>,
    );
  } else if (st === 'garage') {
    const gas = gasLevel(s);
    const hy = doorHandleY(s);
    body.push(
      <G key="gar">
        <Rect x={-big} y={-big} width={big * 2 + VBW} height={big * 2} fill="#6A6E72" />
        <Rect x={-big} y={-big} width={big * 2 + VBW} height={big + 96} fill="#454A50" />
        {/* light switch */}
        <Rect x={SWITCH.x - 14} y={SWITCH.y - 20} width={28} height={40} rx={4} fill="#E9EEF2" stroke={OUT} strokeWidth={2.5} />
        <Rect x={SWITCH.x - 4} y={SWITCH.y - 12} width={8} height={12} rx={2} fill="#9AA6B2" stroke={OUT} strokeWidth={1.5} />
        <Pill x={SWITCH.x - 2} y={SWITCH.y + 34} text="LIGHT" size={12} />
        {/* heater + cylinder */}
        <Rect x={VALVE.x - 30} y={VALVE.y + 14} width={60} height={92} rx={24} fill="#C9D2DA" stroke={OUT} strokeWidth={3} />
        <Rect x={VALVE.x - 8} y={VALVE.y + 2} width={16} height={16} fill="#7A8590" stroke={OUT} strokeWidth={2} />
        <Circle cx={VALVE.x} cy={VALVE.y} r={18} fill={s.valve >= 1 ? colors.green : colors.red} stroke={OUT} strokeWidth={3} />
        <Line x1={VALVE.x} y1={VALVE.y} x2={VALVE.x + Math.cos(s.valve * Math.PI * 2.5 - 1.57) * 15} y2={VALVE.y + Math.sin(s.valve * Math.PI * 2.5 - 1.57) * 15} stroke="#FFFFFF" strokeWidth={4} strokeLinecap="round" />
        <Pill x={VALVE.x} y={VALVE.y - 32} text="VALVE" size={12} />
        <Rect x={150} y={250} width={44} height={44} rx={6} fill="#B84A2A" stroke={OUT} strokeWidth={3} />
        {playing && s.valve < 1 && <Ring x={VALVE.x} y={VALVE.y} r={22} pulse={pulse} />}
        {/* gas cloud */}
        {gas > 0.02 &&
          [0, 1, 2, 3, 4, 5].map((k) => {
            const ph = (t * 0.25 + k / 6) % 1;
            return <Circle key={k} cx={VALVE.x + 30 + ph * 220 + Math.sin(t + k) * 20} cy={VALVE.y + 20 + Math.sin(k * 2 + t * 0.7) * 60} r={30 + ph * 40} fill="#9BD86A" opacity={gas * 0.28 * (1 - ph * 0.6)} />;
          })}
        {s.valve < 1 && (
          <SvgText x={VALVE.x + 26} y={VALVE.y - 2} fontSize={14} fontFamily={fonts.heavy} fill="#CFF0A8" opacity={0.6 + Math.sin(t * 9) * 0.3}>
            hssss
          </SvgText>
        )}
        {/* roll-up door */}
        <Rect x={DOOR.x0 - 10} y={DOOR.y0 - 6} width={DOOR.x1 - DOOR.x0 + 20} height={DOOR.y1 - DOOR.y0 + 14} fill="#BFD7E6" />
        <Rect x={DOOR.x0} y={DOOR.y0} width={DOOR.x1 - DOOR.x0} height={Math.max(10, hy + 14 - DOOR.y0)} fill="#C0B8A8" stroke={OUT} strokeWidth={3} />
        {Array.from({ length: 6 }, (_, k) => DOOR.y0 + 12 + k * 20)
          .filter((y) => y < hy)
          .map((y) => (
            <Line key={y} x1={DOOR.x0} y1={y} x2={DOOR.x1} y2={y} stroke="#8F8878" strokeWidth={3} />
          ))}
        <Rect x={170} y={hy - 6} width={60} height={14} rx={7} fill="#2A2F35" stroke={OUT} strokeWidth={2} />
        <Pill x={200} y={hy - 22} text="DOOR" size={12} />
        {playing && s.door < 0.7 && <Path d={`M282,${hy} l0,-40 m-10,12 l10,-12 l10,12`} stroke="#FFFFFF" strokeWidth={3} fill="none" opacity={0.6 + pulse * 0.3} strokeLinecap="round" strokeLinejoin="round" />}
        {/* side door */}
        <Rect x={386} y={370} width={14} height={80} fill="#BFD7E6" stroke={OUT} strokeWidth={2} />
      </G>,
    );
  } else if (st === 'yard') {
    const live = !s.lineDead;
    const end = WIRE[WIRE.length - 1];
    const truckX = s.called ? Math.min(140, -120 + (7 - Math.max(0, s.utilityT)) * 40) : -200;
    body.push(
      <G key="yard">
        <Rect x={-big} y={-big} width={big * 2 + VBW} height={big * 2} fill="#4C6E36" />
        <Rect x={-big} y={-big} width={big * 2 + VBW} height={big + 40} fill="#4A4F55" />
        {[0, 1, 2, 3, 4, 5, 6].map((k) => (
          <Path key={k} d={`M${(k * 61 + t * 60) % 460 - 40},${470 + (k % 3) * 40} l18,-8`} stroke="#9AA6B2" strokeWidth={2} opacity={0.35} />
        ))}
        <Rect x={272} y={70} width={128} height={150} fill="#8A6A54" stroke={OUT} strokeWidth={3} />
        <Path d="M262,76 L336,20 L410,76" fill="#5A3A2A" stroke={OUT} strokeWidth={3} />
        <Rect x={300} y={150} width={32} height={70} fill="#4A2E22" stroke={OUT} strokeWidth={2} />
        {/* pole */}
        <Rect x={POLE.x - 7} y={10} width={14} height={160} fill="#7A5634" stroke={OUT} strokeWidth={2.5} />
        <Rect x={POLE.x - 34} y={26} width={68} height={8} fill="#7A5634" stroke={OUT} strokeWidth={2} />
        <Path d={`M${POLE.x + 34},30 L${VBW + big},14`} stroke={OUT} strokeWidth={3} />
        <Path d={WIRE.map((p, i) => `${i ? 'L' : 'M'}${p.x},${p.y}`).join(' ')} stroke={OUT} strokeWidth={6} fill="none" strokeLinejoin="round" />
        <Path d={WIRE.map((p, i) => `${i ? 'L' : 'M'}${p.x},${p.y}`).join(' ')} stroke={live ? '#3A3F45' : '#6B7885'} strokeWidth={3} fill="none" strokeLinejoin="round" />
        {live && <Sparks x={end.x} y={end.y} t={t} />}
        {!live && <Pill x={end.x + 20} y={end.y - 22} text="LINE DEAD" color={OUT} bg={colors.green} size={12} />}
        {/* stick */}
        <Path d={`M${s.stick.x - 34},${s.stick.y + 8} L${s.stick.x + 34},${s.stick.y - 8}`} stroke={OUT} strokeWidth={8} strokeLinecap="round" />
        <Path d={`M${s.stick.x - 34},${s.stick.y + 8} L${s.stick.x + 34},${s.stick.y - 8}`} stroke="#9A6A3A" strokeWidth={5} strokeLinecap="round" />
        {s.stick.x === STICK_HOME.x && <Pill x={STICK_HOME.x} y={STICK_HOME.y + 24} text="DRY STICK" size={12} />}
        {/* utility truck */}
        {s.called && <TopCar x={truckX} y={470} w={110} h={50} color="#E0B23C" faceLeft={false} lights />}
        <PhoneIcon x={346} y={44} label={s.called ? 'CALLED' : 'CALL 911'} done={s.called} />
        {playing && !s.called && <Ring x={346} y={44} r={30} pulse={pulse} />}
        {!s.walker.stopped || s.walker.turned ? (
          <G>
            <PersonTop x={s.walker.x} y={s.walker.y} color="#B05AA8" label="NEIGHBOR" />
            {!s.walker.turned && playing && t > 2.5 && <Ring x={s.walker.x} y={s.walker.y} r={24} pulse={pulse} color={colors.red} />}
          </G>
        ) : (
          <PersonTop x={s.walker.x} y={s.walker.y} color="#B05AA8" label="STAYING BACK" />
        )}
        {live && s.called && <Pill x={200} y={600} text={`Utility on the way · ${Math.max(0, Math.ceil(s.utilityT))}s`} size={13} color={colors.gold} />}
      </G>,
    );
  } else {
    const cx = lotCarX(t);
    const moving = Math.abs(Math.sin(t * 0.75)) > 0.05;
    body.push(
      <G key="lot">
        <Rect x={-big} y={-big} width={big * 2 + VBW} height={big * 2} fill="#3B3F44" />
        {[40, 120, 280, 360].map((x) => (
          <Line key={x} x1={x} y1={160} x2={x} y2={380} stroke="#E9EEF2" strokeWidth={3} />
        ))}
        {[60, 380].map((x) => (
          <TopCar key={x} x={x === 60 ? 80 : 320} y={260} w={64} h={110} color={x === 60 ? '#8A4A4A' : '#4A6A8A'} />
        ))}
        {[40, 120, 280, 360].map((x) => (
          <Line key={`b${x}`} x1={x} y1={530} x2={x} y2={660} stroke="#E9EEF2" strokeWidth={3} />
        ))}
        <TopCar x={cx} y={LOT_AISLE.y} w={LOT_AISLE.w} h={LOT_AISLE.h} color="#D8D2C2" faceLeft={Math.sin(t * 0.75) < 0} />
        {moving && (
          <G>
            <Circle cx={cx + (Math.sin(t * 0.75) < 0 ? 46 : -46)} cy={LOT_AISLE.y - 15} r={5} fill="#FFFFFF" opacity={0.9} />
            <Circle cx={cx + (Math.sin(t * 0.75) < 0 ? 46 : -46)} cy={LOT_AISLE.y + 15} r={5} fill="#FFFFFF" opacity={0.9} />
          </G>
        )}
        {s.bump > 0 && <Pill x={200} y={410} text="BEEEP!" color={OUT} bg={colors.gold} />}
      </G>,
    );
  }
  return (
    <G>
      {body}
      <MiniCasualty x={c.x} y={c.y} r={st === 'lot' ? 10 : 0} />
      {s.stage === 'danger' && <Rescuer p={s.rescuer} pulse={pulse} active={playing} />}
    </G>
  );
}

// ---------- body view (face up, head at top) ----------

function Limb({ a, b, j, w, color }: { a: Pt; b: Pt; j: Pt; w: number; color: string }) {
  const dd = `M${a.x},${a.y} L${j.x},${j.y} L${b.x},${b.y}`;
  return (
    <G>
      <Path d={dd} stroke={OUT} strokeWidth={w + 5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Path d={dd} stroke={color} strokeWidth={w} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </G>
  );
}

function Head({ x, y, r, turn = 0, mouthOpen = 0 }: { x: number; y: number; r: number; turn?: number; mouthOpen?: number }) {
  return (
    <G>
      <Circle cx={x} cy={y} r={r} fill={SKIN} stroke={OUT} strokeWidth={3} />
      <Path d={`M${x - r * 0.92},${y - r * 0.2} Q${x - r * 0.7},${y - r * 1.08} ${x},${y - r} Q${x + r * 0.7},${y - r * 1.08} ${x + r * 0.92},${y - r * 0.2} Q${x},${y - r * 0.55} ${x - r * 0.92},${y - r * 0.2} Z`} fill={HAIR} stroke={OUT} strokeWidth={2.5} />
      <Path d={`M${x - 14 + turn * 6},${y + 2} h9 M${x + 5 + turn * 6},${y + 2} h9`} stroke={OUT} strokeWidth={2.5} strokeLinecap="round" />
      <Path d={`M${x + turn * 7},${y + 6} l-3,8 h5`} stroke={SKIN_D} strokeWidth={2.2} fill="none" strokeLinecap="round" />
      <Ellipse cx={x + turn * 7} cy={y + 20} rx={7} ry={1.5 + mouthOpen * 4} fill="#7A3A30" />
    </G>
  );
}

export function BodyTop({ s, compress = 0 }: { s: Sim; compress?: number }) {
  const roll = s.roll;
  const shakeX = Math.sin(s.t * 40) * s.shake * 3;
  const footR = { x: 234, y: 592 };
  const elbowR = joint(SH_R, s.near, ARM, ARM, s.recStep >= 1 || s.held?.kind === 'limb' ? -1 : 1);
  const elbowL = joint(SH_L, s.far, ARM, ARM, s.far.x > 160 ? 1 : -1);
  const kneeL = farKnee(s);
  const kneeR = joint(HIP_R, footR, LEG, LEG, -1);
  const kneeUp = Math.max(0, 1 - Math.hypot(s.foot.x - HIP_L.x, s.foot.y - HIP_L.y) / (LEG * 2));
  return (
    <G>
      {roll < 1 && (
        <G opacity={1 - roll} transform={`translate(${shakeX} 0)`}>
          {/* legs */}
          <Limb a={HIP_R} j={kneeR} b={footR} w={34} color={PANTS} />
          <Limb a={HIP_L} j={kneeL} b={s.foot} w={34} color={PANTS} />
          {kneeUp > 0.1 && <Circle cx={kneeL.x} cy={kneeL.y} r={19 + kneeUp * 8} fill="#4A5462" stroke={OUT} strokeWidth={3} />}
          <Ellipse cx={footR.x} cy={footR.y + 8} rx={15} ry={20} fill="#2A2018" stroke={OUT} strokeWidth={3} />
          <Ellipse cx={s.foot.x} cy={s.foot.y + 8} rx={15} ry={kneeUp > 0.3 ? 14 : 20} fill="#2A2018" stroke={OUT} strokeWidth={3} />
          {/* torso */}
          <Path d={`M${SH_L.x - 10},${SH_L.y - 8} Q200,${150 + compress * 6} ${SH_R.x + 10},${SH_R.y - 8} L${HIP_R.x + 24},${HIP_R.y + 6} Q200,${HIP_R.y + 22} ${HIP_L.x - 24},${HIP_L.y + 6} Z`} fill={compress > 0 ? '#41709F' : SHIRT} stroke={OUT} strokeWidth={3} />
          <Path d={`M200,${172} L200,${270}`} stroke="#3E6A98" strokeWidth={3} opacity={0.6} />
          {/* arms */}
          <Limb a={SH_R} j={elbowR} b={s.near} w={22} color={SHIRT} />
          <Circle cx={s.near.x} cy={s.near.y} r={12} fill={SKIN} stroke={OUT} strokeWidth={2.5} />
          <Head x={HEAD.x} y={HEAD.y} r={HEAD.r} />
          <Limb a={SH_L} j={elbowL} b={s.far} w={22} color={SHIRT} />
          <Circle cx={s.far.x} cy={s.far.y} r={12} fill={SKIN} stroke={OUT} strokeWidth={2.5} />
        </G>
      )}
      {roll > 0 && <SideLying k={roll} tilt={s.headTilt} />}
    </G>
  );
}

/** recovery position seen from above: lying on his left side, facing you (right) */
function SideLying({ k, tilt }: { k: number; tilt: number }) {
  const hx = 214 + tilt * 6;
  return (
    <G opacity={k}>
      {/* bottom leg straight, top leg bent at hip and knee */}
      <Limb a={{ x: 206, y: 360 }} j={{ x: 204, y: 470 }} b={{ x: 200, y: 580 }} w={30} color="#2F3742" />
      <Ellipse cx={200} cy={590} rx={13} ry={18} fill="#2A2018" stroke={OUT} strokeWidth={3} />
      <Limb a={{ x: 214, y: 356 }} j={{ x: 312, y: 372 }} b={{ x: 306, y: 474 }} w={34} color={PANTS} />
      <Ellipse cx={306} cy={486} rx={14} ry={18} fill="#2A2018" stroke={OUT} strokeWidth={3} />
      {/* bottom arm out above the head */}
      <Limb a={{ x: 196, y: 190 }} j={{ x: 260, y: 178 }} b={{ x: 300, y: 120 }} w={20} color="#3E6A98" />
      <Circle cx={300} cy={120} r={11} fill={SKIN} stroke={OUT} strokeWidth={2.5} />
      {/* torso on its side: narrower */}
      <Rect x={176} y={168} width={62} height={200} rx={26} fill={SHIRT} stroke={OUT} strokeWidth={3} />
      <Path d="M228,176 Q240,260 230,350" stroke="#3E6A98" strokeWidth={3} fill="none" opacity={0.7} />
      {/* head turned to you, top hand under cheek */}
      <G transform={`rotate(${-tilt * 18} ${hx} 150)`}>
        <Circle cx={hx} cy={118} r={32} fill={SKIN} stroke={OUT} strokeWidth={3} />
        <Path d={`M${hx - 30},${110} Q${hx - 28},${84} ${hx},${86} Q${hx + 10},${88} ${hx + 6},${100} Q${hx - 14},${104} ${hx - 30},${110} Z`} fill={HAIR} stroke={OUT} strokeWidth={2.5} />
        <Path d={`M${hx + 14},${112} h8`} stroke={OUT} strokeWidth={2.5} strokeLinecap="round" />
        <Path d={`M${hx + 30},${118} l7,6 l-6,3`} stroke={SKIN_D} strokeWidth={2.5} fill={SKIN} strokeLinejoin="round" />
        <Ellipse cx={hx + 26} cy={136} rx={4} ry={2.5} fill="#7A3A30" />
      </G>
      <Limb a={{ x: 222, y: 196 }} j={{ x: 268, y: 214 }} b={{ x: 248, y: 146 }} w={20} color={SHIRT} />
      <Circle cx={248} cy={146} r={11} fill={SKIN} stroke={OUT} strokeWidth={2.5} />
    </G>
  );
}

export function Knees() {
  return (
    <G opacity={0.85}>
      <Ellipse cx={338} cy={236} rx={18} ry={30} fill={colors.orange} stroke={OUT} strokeWidth={3} />
      <Ellipse cx={338} cy={312} rx={18} ry={30} fill={colors.orange} stroke={OUT} strokeWidth={3} />
      <Pill x={338} y={360} text="YOU" color={OUT} bg={colors.orange} size={12} />
    </G>
  );
}

export function Target({ x, y, r, pulse, color = '#FFFFFF' }: { x: number; y: number; r: number; pulse: number; color?: string }) {
  return <Ring x={x} y={y} r={r} pulse={pulse} color={color} />;
}

export function AedUnit({ s, pulse }: { s: Sim; pulse: number }) {
  const b = AED_BOX;
  const ph = s.aedPhase;
  const screen = ph === 'power' ? 'OFF' : ph === 'pads' ? 'PADS ON' : ph === 'analyze' ? 'ANALYZING' : ph === 'shock' ? 'SHOCK!' : 'CPR NOW';
  return (
    <G>
      {s.pads.map((p, i) => (
        <Path key={`w${i}`} d={`M${b.x + 30 + i * 30},${b.y + 10} Q${(p.x + b.x) / 2},${p.y + 40} ${p.x},${p.y}`} stroke="#2A2F35" strokeWidth={3} fill="none" />
      ))}
      <Rect x={b.x} y={b.y} width={b.w} height={b.h} rx={14} fill="#2E9E5A" stroke={OUT} strokeWidth={3} />
      <Rect x={b.x + 10} y={b.y + 52} width={b.w - 20} height={22} rx={5} fill="#13201A" stroke={OUT} strokeWidth={2} />
      <SvgText x={b.x + b.w / 2} y={b.y + 68} fontSize={12} fontFamily={fonts.heavy} fontWeight="800" fill={ph === 'shock' ? colors.gold : '#9BE8B0'} textAnchor="middle">
        {screen}
      </SvgText>
      <Circle cx={AED_POWER.x} cy={AED_POWER.y} r={13} fill={ph === 'power' ? '#7BE07B' : '#1E5A34'} stroke={OUT} strokeWidth={2.5} />
      <Path d={`M${AED_POWER.x},${AED_POWER.y - 7} v6 M${AED_POWER.x - 5},${AED_POWER.y - 4} a7,7 0 1 0 10,0`} stroke={OUT} strokeWidth={2} fill="none" />
      <Circle cx={AED_SHOCK.x} cy={AED_SHOCK.y} r={13 + (ph === 'shock' ? pulse * 3 : 0)} fill={ph === 'shock' ? colors.orange : '#7A4A2A'} stroke={OUT} strokeWidth={2.5} />
      <Path d={`M${AED_SHOCK.x + 2},${AED_SHOCK.y - 8} l-6,9 h6 l-4,8`} stroke="#FFFFFF" strokeWidth={2.4} fill="none" strokeLinejoin="round" />
      {ph === 'power' && <Ring x={AED_POWER.x} y={AED_POWER.y} r={15} pulse={pulse} />}
      {s.pads.map((p, i) => (
        <G key={i}>
          <Rect x={p.x - 20} y={p.y - 14} width={40} height={28} rx={7} fill="#F2EEE8" stroke={OUT} strokeWidth={2.5} transform={`rotate(${p.placed && i === 1 ? -30 : 0} ${p.x} ${p.y})`} />
          <Path d={`M${p.x - 4},${p.y - 6} l-4,7 h7 l-3,6`} stroke={colors.red} strokeWidth={2} fill="none" />
        </G>
      ))}
    </G>
  );
}

export function ToucherHand({ on }: { on: boolean }) {
  if (!on) return null;
  return (
    <G>
      <Path d="M-40,330 Q40,320 104,304" stroke={OUT} strokeWidth={26} strokeLinecap="round" fill="none" />
      <Path d="M-40,330 Q40,320 104,304" stroke="#B05AA8" strokeWidth={21} strokeLinecap="round" fill="none" />
      <Circle cx={116} cy={300} r={14} fill={SKIN} stroke={OUT} strokeWidth={2.5} />
      <Pill x={70} y={276} text="BYSTANDER" size={12} />
    </G>
  );
}

// ---------- side view (airway + breathing) ----------

export function SideView({ s, tilt, rise, gasp }: { s: Sim; tilt: number; rise: number; gasp: boolean }) {
  const ang = -tilt * 22;
  const P = PIVOT;
  const chestY = 398 - rise * 16;
  return (
    <G>
      <Rect x={-2000} y={470} width={4400} height={2000} fill="#3A3F44" />
      {/* torso and legs off to the right */}
      <Path d={`M${P.x - 6},${P.y - 30} Q${P.x + 30},${chestY - 4} ${P.x + 90},${chestY} Q${P.x + 150},${chestY - 2 + rise * 4} ${P.x + 220},${404} L${P.x + 400},${408} L${P.x + 400},${470} L${P.x - 6},${470} Z`} fill={SHIRT} stroke={OUT} strokeWidth={3} />
      <Path d={`M${P.x + 20},${448} L${P.x + 170},${452}`} stroke="#3E6A98" strokeWidth={22} strokeLinecap="round" />
      <Circle cx={P.x + 178} cy={452} r={12} fill={SKIN} stroke={OUT} strokeWidth={2.5} />
      {rise > 0.15 && (
        <G opacity={Math.min(1, rise * 1.5)}>
          <Path d={`M${P.x + 90},${chestY - 18} v-18 m-7,7 l7,-7 l7,7`} stroke="#9ED4F5" strokeWidth={3} fill="none" strokeLinecap="round" />
        </G>
      )}
      {/* head + neck rotate about the pivot */}
      <G transform={`rotate(${ang} ${P.x} ${P.y})`}>
        <Path d={`M${P.x - 4},${P.y - 34} Q${P.x - 30},${P.y - 50} ${P.x - 56},${P.y - 56} L${P.x - 70},${P.y + 30} L${P.x},${P.y + 40} Z`} fill={SKIN} stroke={OUT} strokeWidth={3} />
        <Circle cx={P.x - 88} cy={P.y - 22} r={54} fill={SKIN} stroke={OUT} strokeWidth={3} />
        <Path d={`M${P.x - 140},${P.y - 10} Q${P.x - 150},${P.y - 60} ${P.x - 110},${P.y - 74} Q${P.x - 120},${P.y - 40} ${P.x - 126},${P.y + 10} Z`} fill={HAIR} stroke={OUT} strokeWidth={2.5} />
        {/* face profile pointing up */}
        <Path d={`M${P.x - 112},${P.y - 72} Q${P.x - 100},${P.y - 84} ${P.x - 92},${P.y - 82} L${P.x - 86},${P.y - 100} Q${P.x - 80},${P.y - 104} ${P.x - 76},${P.y - 86} Q${P.x - 68},${P.y - 84} ${P.x - 64},${P.y - 80} Q${P.x - 54},${P.y - 82} ${P.x - 48},${P.y - 74} Q${P.x - 34},${P.y - 72} ${P.x - 30},${P.y - 58}`} fill={SKIN} stroke={OUT} strokeWidth={3} strokeLinejoin="round" />
        <Path d={`M${P.x - 100},${P.y - 66} h12`} stroke={OUT} strokeWidth={2.5} strokeLinecap="round" />
        <Path d={`M${P.x - 64},${P.y - 81} h10`} stroke="#7A3A30" strokeWidth={gasp ? 5 : 2.5} strokeLinecap="round" />
        {/* your hands: palm on forehead, two fingers under the chin */}
        <Path d={`M${P.x - 150},${P.y - 110} Q${P.x - 126},${P.y - 102} ${P.x - 104},${P.y - 86}`} stroke={OUT} strokeWidth={24} strokeLinecap="round" fill="none" opacity={0.9} />
        <Path d={`M${P.x - 150},${P.y - 110} Q${P.x - 126},${P.y - 102} ${P.x - 104},${P.y - 86}`} stroke="#F0C8A0" strokeWidth={19} strokeLinecap="round" fill="none" />
        <Path d={`M${P.x + 6},${P.y - 116} Q${P.x - 10},${P.y - 80} ${P.x - 28},${P.y - 60}`} stroke={OUT} strokeWidth={14} strokeLinecap="round" fill="none" />
        <Path d={`M${P.x + 6},${P.y - 116} Q${P.x - 10},${P.y - 80} ${P.x - 28},${P.y - 60}`} stroke="#F0C8A0" strokeWidth={10} strokeLinecap="round" fill="none" />
      </G>
      {gasp && <Pill x={P.x - 50} y={P.y - 150} text="*gasp*" color={colors.gold} size={14} />}
    </G>
  );
}

/** magnified airway cutaway: tongue drops onto the back of the throat until the head is tilted */
export function AirwayInset({ tilt, x, y }: { tilt: number; x: number; y: number }) {
  const open = tilt >= 0.62;
  const k = Math.min(1, tilt / 0.62);
  const tongueX = x - 4 + k * 26;
  return (
    <G>
      <Circle cx={x} cy={y} r={78} fill="#2A1E22" stroke={OUT} strokeWidth={4} />
      <Path d={`M${x - 70},${y - 26} Q${x - 10},${y - 34} ${x + 6},${y - 10} Q${x + 16},${y + 30} ${x + 8},${y + 80}`} stroke="#E08A8A" strokeWidth={30} fill="none" opacity={0.35} />
      <Path d={`M${x - 70},${y - 26} Q${x - 10},${y - 34} ${x + 6},${y - 10} Q${x + 16},${y + 30} ${x + 8},${y + 80}`} stroke="#5A2A30" strokeWidth={22} fill="none" />
      <Path d={`M${x + 24},${y - 50} Q${x + 34},${y} ${x + 28},${y + 74}`} stroke="#C96A6A" strokeWidth={10} fill="none" />
      <Ellipse cx={tongueX} cy={y - 4} rx={26} ry={18} fill="#D85A6A" stroke={OUT} strokeWidth={2.5} transform={`rotate(${-20 + k * 20} ${tongueX} ${y - 4})`} />
      {open ? (
        [0, 1, 2].map((i) => <Path key={i} d={`M${x - 60 + i * 6},${y - 24} q40,-14 66,${18 + i * 4}`} stroke="#9ED4F5" strokeWidth={3} fill="none" strokeDasharray="6 5" />)
      ) : (
        <Path d={`M${x + 14},${y - 20} l18,18 M${x + 32},${y - 20} l-18,18`} stroke={colors.red} strokeWidth={5} strokeLinecap="round" />
      )}
      <Pill x={x} y={y + 64} text={open ? 'AIRWAY OPEN' : 'TONGUE BLOCKS'} color={open ? OUT : '#FFFFFF'} bg={open ? colors.green : colors.red} size={12} />
    </G>
  );
}

export function BreathTimer({ x, y, bt }: { x: number; y: number; bt: number }) {
  const k = Math.min(1, bt / 10);
  const a = -Math.PI / 2 + k * Math.PI * 2;
  const large = k > 0.5 ? 1 : 0;
  const r = 34;
  const col = bt < 5 ? colors.textDim : bt <= 10 ? colors.green : colors.red;
  return (
    <G>
      <Circle cx={x} cy={y} r={r} fill="#1B2229" stroke={OUT} strokeWidth={3} />
      {k > 0 && k < 1 && <Path d={`M${x},${y - r + 4} A${r - 4},${r - 4} 0 ${large} 1 ${x + Math.cos(a) * (r - 4)},${y + Math.sin(a) * (r - 4)}`} stroke={col} strokeWidth={6} fill="none" />}
      {k >= 1 && <Circle cx={x} cy={y} r={r - 4} stroke={col} strokeWidth={6} fill="none" />}
      <Line x1={x} y1={y + r - 10} x2={x} y2={y + r - 2} stroke="#FFFFFF" strokeWidth={2} />
      <SvgText x={x} y={y + 7} fontSize={20} fontFamily={fonts.brand} fill={colors.text} textAnchor="middle">
        {Math.min(99, Math.floor(bt))}s
      </SvgText>
      <Pill x={x} y={y + r + 16} text="LOOK · LISTEN · FEEL" size={12} />
    </G>
  );
}

export function Token({ x, y, kind, pulse, active }: { x: number; y: number; kind: 'cpr' | 'rec'; pulse: number; active: boolean }) {
  return (
    <G>
      {active && <Ring x={x} y={y} r={34} pulse={pulse} color={kind === 'cpr' ? colors.red : colors.blue} />}
      <Circle cx={x} cy={y} r={32} fill={kind === 'cpr' ? '#5A2224' : '#1E3A5A'} stroke={OUT} strokeWidth={3} />
      {kind === 'cpr' ? (
        <HandsIcon x={x} y={y} s={1} />
      ) : (
        <Path d={`M${x - 16},${y + 8} A16,16 0 1 1 ${x + 14},${y + 6} m-8,-8 l8,8 l8,-8`} stroke="#9ED4F5" strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      )}
      <Pill x={x} y={y + 44} text={kind === 'cpr' ? 'START CPR' : 'RECOVERY POS.'} size={12} />
    </G>
  );
}

export function RateGauge({ x, y, rate, good, need }: { x: number; y: number; rate: number; good: number; need: number }) {
  const lo = 60;
  const hi = 160;
  const ang = (v: number) => Math.PI + (Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo) * Math.PI;
  const r = 46;
  const arc = (a: number, b: number) => `M${x + Math.cos(ang(a)) * r},${y + Math.sin(ang(a)) * r} A${r},${r} 0 0 1 ${x + Math.cos(ang(b)) * r},${y + Math.sin(ang(b)) * r}`;
  const n = ang(rate || lo);
  return (
    <G>
      <Path d={arc(lo, hi)} stroke="#2E3944" strokeWidth={12} fill="none" />
      <Path d={arc(100, 120)} stroke={colors.green} strokeWidth={12} fill="none" />
      <Line x1={x} y1={y} x2={x + Math.cos(n) * (r - 4)} y2={y + Math.sin(n) * (r - 4)} stroke={colors.red} strokeWidth={4} strokeLinecap="round" />
      <Circle cx={x} cy={y} r={6} fill="#B8C2CC" stroke={OUT} strokeWidth={2} />
      <SvgText x={x} y={y + 24} fontSize={13} fontFamily={fonts.heavy} fill={colors.text} textAnchor="middle">
        {rate ? `${Math.round(rate)}/min` : '100-120'}
      </SvgText>
      <SvgText x={x} y={y - r - 12} fontSize={18} fontFamily={fonts.brand} fill={colors.gold} textAnchor="middle">
        {`${Math.min(good, need)}/${need}`}
      </SvgText>
    </G>
  );
}

export { CHEST };
