import Svg, { Circle, Ellipse, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import type { Pt } from '../shared/scene';
import {
  CALLOUT,
  FLUIDS,
  FV,
  GAUGE,
  HOT,
  INSET,
  ITEM,
  LATCH,
  LEVER,
  PIVOT,
  STICK,
  TRAY,
  VBH,
  VBW,
  capPos,
  dipHandle,
  hoodSpan,
  hoodY,
  leverHandle,
  pumpNozzle,
  rodTip,
  type FluidId,
  type ItemId,
  type Rect as R,
  type TankId,
  type World,
} from './sim';

export const OUT = '#0C1014';
const BODY = colors.blue;
const BODY_HI = '#62B6F2';
const BODY_DK = '#22709F';
const FLUID: Record<FluidId, string> = { oil: '#D8962A', coolant: '#F06FA8', brake: '#E3C77A', washer: '#4DB3F0' };
const OIL_LOOK = { fresh: '#D8962A', dark: '#3A2414', milky: '#E2D2B4' };
export const CAP_COL: Record<FluidId, { fill: string; sym: string; r: number }> = {
  oil: { fill: '#FFC93C', sym: OUT, r: 15 },
  coolant: { fill: '#2B3137', sym: '#FFC93C', r: 16 },
  brake: { fill: '#F2E27A', sym: OUT, r: 12 },
  washer: { fill: '#3A9EE8', sym: '#FFFFFF', r: 15 },
};

/* ------------------------------------------------------------------ symbols */

export function Symbol({ f, color, s = 1 }: { f: FluidId; color: string; s?: number }) {
  const sw = 1.8;
  return (
    <G transform={`scale(${s})`}>
      {f === 'oil' && (
        <G>
          <Path d="M-8,-1 L2,-1 L4,-4 L9,-6 L5,1 L4,5 L-8,5 Z" fill={color} />
          <Path d="M-8,0 Q-12,1 -10,-4" stroke={color} strokeWidth={sw} fill="none" />
          <Rect x={-4} y={-4} width={4} height={3} fill={color} />
          <Circle cx={8} cy={3} r={1.6} fill={color} />
        </G>
      )}
      {f === 'coolant' && (
        <G>
          <Rect x={-1.8} y={-9} width={3.6} height={10} rx={1.8} fill={color} />
          <Circle cx={0} cy={2} r={3.2} fill={color} />
          <Path d="M-9,6 q2.2,-2 4.5,0 t4.5,0 t4.5,0 t4.5,0" stroke={color} strokeWidth={sw} fill="none" />
          <Path d="M-9,9.5 q2.2,-2 4.5,0 t4.5,0 t4.5,0 t4.5,0" stroke={color} strokeWidth={sw} fill="none" />
          <Line x1={2} y1={-6} x2={5} y2={-6} stroke={color} strokeWidth={1.4} />
          <Line x1={2} y1={-3} x2={5} y2={-3} stroke={color} strokeWidth={1.4} />
        </G>
      )}
      {f === 'brake' && (
        <G>
          <Circle cx={0} cy={0} r={4.6} stroke={color} strokeWidth={sw} fill="none" />
          <Path d="M-6.8,-5.5 Q-9.8,0 -6.8,5.5 M6.8,-5.5 Q9.8,0 6.8,5.5" stroke={color} strokeWidth={sw} fill="none" strokeLinecap="round" />
          <Line x1={-3} y1={7.5} x2={3} y2={7.5} stroke={color} strokeWidth={1.4} strokeDasharray="1.5 1.5" />
        </G>
      )}
      {f === 'washer' && (
        <G>
          <Path d="M-9,3 Q0,-8 9,3 Z" stroke={color} strokeWidth={sw} fill="none" strokeLinejoin="round" />
          <Line x1={0} y1={8} x2={-5} y2={-1} stroke={color} strokeWidth={1.4} strokeDasharray="2 1.6" />
          <Line x1={0} y1={8} x2={0} y2={-3} stroke={color} strokeWidth={1.4} strokeDasharray="2 1.6" />
          <Line x1={0} y1={8} x2={5} y2={-1} stroke={color} strokeWidth={1.4} strokeDasharray="2 1.6" />
        </G>
      )}
    </G>
  );
}

function CapArt({ f, at, turn, plain, flip = 0 }: { f: FluidId; at: Pt; turn: number; plain: boolean; flip?: number }) {
  const c = CAP_COL[f];
  const deg = (-turn * 540) % 360;
  const ticks = Array.from({ length: 10 }, (_, i) => (i / 10) * Math.PI * 2);
  if (f === 'washer') {
    // flip-top: it hinges up out of the way
    const sy = 1 - flip * 0.62;
    return (
      <G>
        <G transform={`translate(${at.x},${at.y - flip * 16}) scale(1,${sy})`}>
          <Circle r={c.r} fill={flip > 0.5 ? '#2C79B4' : c.fill} stroke={OUT} strokeWidth={3} />
          {!plain && flip < 0.5 && <Symbol f={f} color={c.sym} s={0.95} />}
          <Rect x={-6} y={c.r - 3} width={12} height={6} rx={2} fill={c.fill} stroke={OUT} strokeWidth={2} />
        </G>
      </G>
    );
  }
  return (
    <G transform={`translate(${at.x},${at.y})`}>
      <Circle r={c.r + 1} fill={OUT} />
      <G transform={`rotate(${deg}) scale(${1 + Math.min(1, turn) * 0.14})`}>
        <Circle r={c.r} fill={c.fill} stroke={OUT} strokeWidth={3} />
        {ticks.map((a) => (
          <Line key={a} x1={Math.cos(a) * (c.r - 4)} y1={Math.sin(a) * (c.r - 4)} x2={Math.cos(a) * (c.r - 1)} y2={Math.sin(a) * (c.r - 1)} stroke={OUT} strokeWidth={1.5} opacity={0.5} />
        ))}
        {!plain && <Symbol f={f} color={c.sym} s={c.r / 15} />}
        {plain && <Circle r={c.r * 0.35} fill="none" stroke={OUT} strokeWidth={1.2} opacity={0.35} />}
      </G>
    </G>
  );
}

/* ------------------------------------------------------------------ items */

export function ItemArt({ id, at, tilt = 0, plain }: { id: ItemId; at: Pt; tilt?: number; plain?: boolean }) {
  const d = ITEM[id];
  const tx = `translate(${at.x},${at.y})`;
  if (id === 'funnel') {
    return (
      <G transform={tx}>
        <Path d="M-20,-18 L20,-18 L5,7 L5,18 L-5,18 L-5,7 Z" fill={colors.orange} stroke={OUT} strokeWidth={3} strokeLinejoin="round" />
        <Path d="M-14,-13 L12,-13" stroke="#FFB070" strokeWidth={2.5} strokeLinecap="round" />
      </G>
    );
  }
  if (id === 'tag') {
    return (
      <G transform={tx}>
        <Path d="M0,-20 Q6,-26 3,-14" stroke="#E8E2D0" strokeWidth={1.6} fill="none" />
        <Path d="M-12,-10 L-6,-16 L6,-16 L12,-10 L12,18 L-12,18 Z" fill={colors.red} stroke={OUT} strokeWidth={2.5} strokeLinejoin="round" />
        <Circle cx={0} cy={-10} r={2.6} fill={OUT} />
        <SvgText x={0} y={3} fontSize={7.5} fontFamily={fonts.black} fill="#FFFFFF" textAnchor="middle">
          SEE
        </SvgText>
        <SvgText x={0} y={12} fontSize={7.5} fontFamily={fonts.black} fill="#FFFFFF" textAnchor="middle">
          MECH
        </SvgText>
      </G>
    );
  }
  if (id === 'pump') {
    return (
      <G transform={tx}>
        <Path d="M0,18 Q-12,30 0,42" stroke="#2A2F36" strokeWidth={5} fill="none" strokeLinecap="round" />
        <Path d="M0,18 Q-12,30 0,42" stroke="#59636D" strokeWidth={2} fill="none" strokeLinecap="round" />
        <Rect x={-3} y={-38} width={6} height={12} fill="#AEB8C1" stroke={OUT} strokeWidth={2} />
        <Rect x={-11} y={-42} width={22} height={6} rx={3} fill={colors.red} stroke={OUT} strokeWidth={2} />
        <Rect x={-11} y={-27} width={22} height={46} rx={6} fill="#B9C8D4" stroke={OUT} strokeWidth={3} />
        <Rect x={-7} y={0} width={14} height={15} rx={3} fill="#3A2414" opacity={0.75} />
      </G>
    );
  }
  // bottles: rotate about the spout so the spout stays where you hold it
  const sp = d.spout!;
  const top = -d.h / 2 + 9;
  const body = id === 'oil' ? '#F2B530' : id === 'washer' ? '#7CC8F5' : '#E9EDF0';
  const f = d.fluid!;
  return (
    <G transform={`${tx} rotate(${-tilt * 78},${sp.x},${sp.y})`}>
      <Rect x={sp.x - 5} y={sp.y - 2} width={10} height={top - sp.y + 4} fill={body} stroke={OUT} strokeWidth={2.5} />
      <Rect x={sp.x - 6} y={sp.y - 5} width={12} height={6} rx={2} fill={id === 'oil' ? OUT : id === 'green' ? '#3E9A30' : id === 'coolant' ? '#D94E8E' : id === 'brake' ? '#FFC93C' : '#2C79B4'} stroke={OUT} strokeWidth={2} />
      <Rect x={-d.w / 2} y={top} width={d.w} height={d.h / 2 - top} rx={7} fill={body} stroke={OUT} strokeWidth={3} />
      {id !== 'oil' && (
        <Rect x={-d.w / 2 + 4} y={top + (d.h / 2 - top) * 0.35} width={d.w - 8} height={(d.h / 2 - top) * 0.6} rx={4} fill={d.color} opacity={id === 'washer' ? 0.85 : 0.9} />
      )}
      <Rect x={-d.w / 2 + 2} y={top + 8} width={d.w - 4} height={id === 'brake' ? 18 : 22} fill={id === 'oil' ? OUT : '#FFFFFF'} stroke={OUT} strokeWidth={1.5} />
      {!plain && (
        <G transform={`translate(0,${top + (id === 'brake' ? 15 : 17)}) scale(${id === 'brake' ? 0.55 : 0.62})`}>
          <Symbol f={f} color={id === 'oil' ? '#F2B530' : id === 'green' ? '#3E9A30' : f === 'coolant' ? '#D94E8E' : f === 'washer' ? '#2C79B4' : OUT} />
        </G>
      )}
    </G>
  );
}

/* ------------------------------------------------------------------ front view */

export function FrontView({ w, t }: { w: World; t: number }) {
  const yF = hoodY(w.hood);
  const sp = hoodSpan(w.hood);
  const open = yF < FV.hinge;
  const rodAfter = yF < PIVOT.y - 6;
  const tip = rodTip(w.rod);
  const rod = (
    <G>
      <Line x1={PIVOT.x} y1={PIVOT.y} x2={tip.x} y2={tip.y} stroke={OUT} strokeWidth={8} strokeLinecap="round" />
      <Line x1={PIVOT.x} y1={PIVOT.y} x2={tip.x} y2={tip.y} stroke="#C9D2DA" strokeWidth={4} strokeLinecap="round" />
      <Circle cx={PIVOT.x} cy={PIVOT.y} r={5} fill="#59636D" stroke={OUT} strokeWidth={2} />
    </G>
  );
  const lh = leverHandle(w.lever);
  const latchX = LATCH.x + w.latch * 24;
  return (
    <G>
      {/* garage wall + floor */}
      <Rect x={-600} y={-600} width={VBW + 1200} height={600 + 470} fill="#161B21" />
      <Rect x={-600} y={470} width={VBW + 1200} height={800} fill="#262B31" />
      <Line x1={-600} y1={470} x2={VBW + 600} y2={470} stroke={OUT} strokeWidth={3} />
      {/* roof + windshield */}
      <Path d="M92,54 L308,54 L330,112 L70,112 Z" fill={BODY} stroke={OUT} strokeWidth={4} strokeLinejoin="round" />
      <Path d="M72,112 L328,112 L350,194 L50,194 Z" fill="#2B4A63" stroke={OUT} strokeWidth={4} strokeLinejoin="round" />
      <Path d="M110,124 L150,124 L120,184 L84,184 Z" fill="#FFFFFF" opacity={0.12} />
      {/* tyres peeking under */}
      <Rect x={38} y={440} width={66} height={62} rx={10} fill="#1A1D21" stroke={OUT} strokeWidth={3} />
      <Rect x={296} y={440} width={66} height={62} rx={10} fill="#1A1D21" stroke={OUT} strokeWidth={3} />
      {/* engine bay seen past the hood edge */}
      <Path d={`M56,${FV.hinge} L344,${FV.hinge} L374,${FV.closed} L26,${FV.closed} Z`} fill="#1E2328" stroke={OUT} strokeWidth={3} />
      <Rect x={130} y={236} width={140} height={60} rx={10} fill="#7A8691" stroke={OUT} strokeWidth={3} />
      {[0, 1, 2, 3].map((i) => (
        <Line key={i} x1={146 + i * 34} y1={244} x2={146 + i * 34} y2={288} stroke={OUT} strokeWidth={2} opacity={0.4} />
      ))}
      <Circle cx={244} cy={226} r={9} fill="#FFC93C" stroke={OUT} strokeWidth={2.5} />
      <Rect x={290} y={240} width={46} height={50} rx={6} fill="rgba(232,238,242,0.55)" stroke={OUT} strokeWidth={2.5} />
      <Rect x={68} y={242} width={50} height={46} rx={6} fill="#2B3137" stroke={OUT} strokeWidth={2.5} />
      <Rect x={34} y={FV.closed - 14} width={332} height={12} rx={4} fill="#3A4148" stroke={OUT} strokeWidth={2} />
      {!rodAfter && rod}
      {/* hood */}
      {open ? (
        <G>
          <Path d={`M56,${FV.hinge} L344,${FV.hinge} L${sp.r},${yF} L${sp.l},${yF} Z`} fill="#3B444D" stroke={OUT} strokeWidth={4} strokeLinejoin="round" />
          <Path d={`M${lerpN(56, sp.l, 0.8) + 16},${lerpN(FV.hinge, yF, 0.8)} L${lerpN(344, sp.r, 0.8) - 16},${lerpN(FV.hinge, yF, 0.8)} L${lerpN(344, sp.r, 0.15) - 10},${lerpN(FV.hinge, yF, 0.15)} L${lerpN(56, sp.l, 0.15) + 10},${lerpN(FV.hinge, yF, 0.15)} Z`} fill="#2C333A" />
          <Rect x={sp.l} y={yF - 9} width={sp.r - sp.l} height={10} rx={3} fill={BODY_DK} stroke={OUT} strokeWidth={3} />
          {w.hood > 0.97 && <Rect x={90} y={yF + 11} width={14} height={9} rx={2} fill="#15191E" stroke="#8A99A8" strokeWidth={1.5} />}
        </G>
      ) : (
        <G>
          <Path d={`M56,${FV.hinge} L344,${FV.hinge} L${sp.r},${yF} L${sp.l},${yF} Z`} fill={BODY} stroke={OUT} strokeWidth={4} strokeLinejoin="round" />
          <Path d={`M120,${FV.hinge + 10} L280,${FV.hinge + 10} L${lerpN(280, 300, 0.9)},${yF - 18} L${lerpN(120, 100, 0.9)},${yF - 18} Z`} fill={BODY_HI} opacity={0.35} />
          <Rect x={sp.l} y={yF - 1} width={sp.r - sp.l} height={9} rx={3} fill={BODY_DK} stroke={OUT} strokeWidth={3} />
        </G>
      )}
      {rodAfter && rod}
      {/* safety latch, visible in the popped gap */}
      {w.released && !w.latched && yF < LATCH.y - 3 && (
        <G>
          <Rect x={LATCH.x - 26} y={LATCH.y - 4} width={74} height={8} rx={3} fill="#2A2F36" />
          <Rect x={latchX - 9} y={LATCH.y - 6} width={18} height={12} rx={3} fill={colors.gold} stroke={OUT} strokeWidth={2.5} />
          {!w.latchFree && <Path d={`M${latchX + 14},${LATCH.y} l10,0 m-4,-4 l4,4 l-4,4`} stroke="#FFFFFF" strokeWidth={2} fill="none" opacity={0.8} />}
        </G>
      )}
      {/* grille, lights, bumper */}
      <Rect x={22} y={FV.closed + 6} width={356} height={92} rx={14} fill={BODY} stroke={OUT} strokeWidth={4} />
      <Rect x={136} y={FV.closed + 22} width={128} height={56} rx={10} fill="#1A1E23" stroke={OUT} strokeWidth={3} />
      {[0, 1, 2, 3].map((i) => (
        <Line key={i} x1={144} y1={FV.closed + 34 + i * 11} x2={256} y2={FV.closed + 34 + i * 11} stroke="#3A444E" strokeWidth={3} />
      ))}
      <Rect x={40} y={FV.closed + 24} width={76} height={34} rx={12} fill="#EAF2F8" stroke={OUT} strokeWidth={3} />
      <Rect x={284} y={FV.closed + 24} width={76} height={34} rx={12} fill="#EAF2F8" stroke={OUT} strokeWidth={3} />
      <Rect x={16} y={FV.closed + 92} width={368} height={34} rx={14} fill={BODY_DK} stroke={OUT} strokeWidth={4} />
      <Rect x={150} y={FV.closed + 100} width={100} height={18} rx={3} fill="#E8E2D0" stroke={OUT} strokeWidth={2} />
      {/* inside the cabin: the release lever */}
      <G>
        <Rect x={INSET.x} y={INSET.y} width={INSET.w} height={INSET.h} rx={14} fill="#1B2229" stroke={w.released ? colors.green : colors.blue} strokeWidth={3} />
        <SvgText x={INSET.x + 10} y={INSET.y + 18} fontSize={10} fontFamily={fonts.heavy} fill={colors.textDim}>
          INSIDE · FOOTWELL
        </SvgText>
        <Rect x={INSET.x + 8} y={INSET.y + 26} width={INSET.w - 16} height={14} rx={4} fill="#2A323A" />
        <Circle cx={LEVER.x} cy={LEVER.y} r={7} fill="#3A444E" stroke={OUT} strokeWidth={2} />
        <Line x1={LEVER.x} y1={LEVER.y} x2={lh.x} y2={lh.y} stroke={OUT} strokeWidth={11} strokeLinecap="round" />
        <Line x1={LEVER.x} y1={LEVER.y} x2={lh.x} y2={lh.y} stroke="#59636D" strokeWidth={7} strokeLinecap="round" />
        <G transform={`translate(${lh.x},${lh.y})`}>
          <Rect x={-14} y={-10} width={28} height={20} rx={6} fill="#2A2F36" stroke={OUT} strokeWidth={2.5} />
          <Path d="M-8,4 L-8,0 L-4,-3 L4,-3 L8,0 L8,4 Z M-5,-3 L-1,-8" stroke="#DDE3E8" strokeWidth={1.4} fill="none" />
        </G>
        {!w.released && (
          <Path d={`M${LEVER.x - 70},${LEVER.y + 16} q4,26 30,36`} stroke="#FFFFFF" strokeWidth={2} fill="none" strokeDasharray="4 4" opacity={0.6 + 0.3 * Math.sin(t * 4)} />
        )}
      </G>
    </G>
  );
}

const lerpN = (a: number, b: number, k: number) => a + (b - a) * k;

/* ------------------------------------------------------------------ bay view */

function fillFrac(f: FluidId, level: number) {
  if (f === 'washer') return Math.max(0.03, Math.min(0.97, level));
  return Math.max(0.04, Math.min(0.96, 0.32 + level * 0.42));
}

function Tank({ f, r, w, t }: { f: TankId; r: R; w: World; t: number }) {
  const lvl = w.level[f];
  const ff = fillFrac(f, lvl);
  const innerH = r.h - 10;
  const fy = r.y + 5 + innerH * (1 - ff);
  const grime = f === 'washer' ? 0 : 1 - w.revealed[f];
  const lines = f !== 'washer';
  const yMin = r.y + 5 + innerH * (1 - fillFrac(f, 0));
  const yMax = r.y + 5 + innerH * (1 - fillFrac(f, 1));
  const wob = Math.sin(t * 3 + r.x) * 0.8 * (w.pouring?.f === f ? 1 : 0);
  return (
    <G>
      <Rect x={r.x} y={r.y} width={r.w} height={r.h} rx={10} fill={f === 'washer' ? '#DDE6EC' : 'rgba(232,238,242,0.45)'} stroke={OUT} strokeWidth={3} />
      <Path d={`M${r.x + 4},${fy + wob} Q${r.x + r.w / 2},${fy - wob} ${r.x + r.w - 4},${fy + wob} L${r.x + r.w - 4},${r.y + r.h - 8} Q${r.x + r.w - 4},${r.y + r.h - 4} ${r.x + r.w - 9},${r.y + r.h - 4} L${r.x + 9},${r.y + r.h - 4} Q${r.x + 4},${r.y + r.h - 4} ${r.x + 4},${r.y + r.h - 8} Z`} fill={FLUID[f]} opacity={0.88} />
      {lines && (
        <G>
          <Line x1={r.x + r.w - 16} y1={yMax} x2={r.x + r.w - 3} y2={yMax} stroke={OUT} strokeWidth={2} />
          <Line x1={r.x + r.w - 16} y1={yMin} x2={r.x + r.w - 3} y2={yMin} stroke={OUT} strokeWidth={2} />
          <SvgText x={r.x + r.w - 18} y={yMax + 3} fontSize={7} fontFamily={fonts.black} fill={OUT} textAnchor="end">
            MAX
          </SvgText>
          <SvgText x={r.x + r.w - 18} y={yMin + 3} fontSize={7} fontFamily={fonts.black} fill={OUT} textAnchor="end">
            MIN
          </SvgText>
        </G>
      )}
      {grime > 0.01 && (
        <G opacity={Math.min(1, grime * 1.15)}>
          <Rect x={r.x + 2} y={r.y + 2} width={r.w - 4} height={r.h - 4} rx={9} fill="#5A4A38" />
          <Ellipse cx={r.x + r.w * 0.3} cy={r.y + r.h * 0.45} rx={r.w * 0.22} ry={r.h * 0.16} fill="#3F3326" />
          <Ellipse cx={r.x + r.w * 0.7} cy={r.y + r.h * 0.72} rx={r.w * 0.18} ry={r.h * 0.12} fill="#6E5C46" />
        </G>
      )}
      <Rect x={r.x} y={r.y} width={r.w} height={r.h} rx={10} fill="none" stroke={OUT} strokeWidth={3} />
    </G>
  );
}

function Badge({ x, y, text, color }: { x: number; y: number; text: string; color: string }) {
  const wdt = text.length * 6.4 + 12;
  return (
    <G>
      <Rect x={x - wdt / 2} y={y - 8} width={wdt} height={16} rx={8} fill={color} stroke={OUT} strokeWidth={2} />
      <SvgText x={x} y={y + 3.5} fontSize={9} fontFamily={fonts.black} fill={OUT} textAnchor="middle">
        {text}
      </SvgText>
    </G>
  );
}

function Check({ at }: { at: Pt }) {
  return (
    <G transform={`translate(${at.x},${at.y})`}>
      <Circle r={9} fill={colors.green} stroke={OUT} strokeWidth={2.5} />
      <Path d="M-4,0 L-1,3 L4,-3" stroke={OUT} strokeWidth={2.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </G>
  );
}

function oilColor(w: World) {
  return OIL_LOOK[w.K.oilLook];
}

function Dipstick({ w }: { w: World }) {
  const h = dipHandle(w);
  const dp = w.dip;
  const tipY = h.y + STICK;
  const visEnd = dp.mode === 'in' ? Math.min(tipY, w.L.tube.y) : tipY;
  const r = w.reading;
  const col = oilColor(w);
  // oil on the stick: up to the level after a clean dip, all over when smeared
  let wetTop = tipY;
  if (dp.mode !== 'in' && r && dp.clean < 1) {
    if (r.kind === 'smeared') wetTop = tipY - 74;
    else wetTop = tipY - 14 - Math.max(-0.5, Math.min(2, r.level)) * 22;
  }
  const wetA = dp.mode !== 'in' && r ? 1 - dp.clean : 0;
  return (
    <G>
      <Line x1={h.x} y1={h.y + 6} x2={h.x} y2={visEnd} stroke={OUT} strokeWidth={6} strokeLinecap="round" />
      <Line x1={h.x} y1={h.y + 6} x2={h.x} y2={visEnd} stroke="#C9D2DA" strokeWidth={3} strokeLinecap="round" />
      {dp.mode !== 'in' && (
        <G>
          <Line x1={h.x - 3} y1={tipY - 14} x2={h.x + 3} y2={tipY - 14} stroke={OUT} strokeWidth={1.5} />
          <Line x1={h.x - 3} y1={tipY - 36} x2={h.x + 3} y2={tipY - 36} stroke={OUT} strokeWidth={1.5} />
          {wetA > 0.02 && <Line x1={h.x} y1={Math.max(wetTop, h.y + 10)} x2={h.x} y2={tipY} stroke={col} strokeWidth={5} strokeLinecap="round" opacity={wetA} />}
          {r?.kind === 'smeared' && wetA > 0.02 && <Circle cx={h.x + 2} cy={tipY - 40} r={3.5} fill={col} opacity={wetA} />}
        </G>
      )}
      <Circle cx={h.x} cy={h.y - 4} r={9} fill="none" stroke={OUT} strokeWidth={8} />
      <Circle cx={h.x} cy={h.y - 4} r={9} fill="none" stroke="#FFC93C" strokeWidth={4.5} />
      <Rect x={h.x - 4} y={h.y + 3} width={8} height={8} rx={2} fill="#FFC93C" stroke={OUT} strokeWidth={2} />
    </G>
  );
}

function Callout({ w }: { w: World }) {
  const r = w.reading;
  if (!r || w.dip.mode === 'in' || w.dip.clean > 0.5) return null;
  const c = CALLOUT;
  const x0 = c.x + 12;
  const x1 = c.x + c.w - 12;
  const y = c.y + 30;
  const xMin = x0 + 30;
  const xMax = x0 + 78;
  const xl = (u: number) => xMin + (xMax - xMin) * u;
  const col = oilColor(w);
  const wet = r.kind === 'smeared' ? x1 : r.kind === 'draining' ? xl(-0.4) : xl(Math.max(-0.55, Math.min(1.9, r.level)));
  const verdict =
    r.kind === 'smeared'
      ? { t: 'SMEARED', c: colors.gold }
      : r.kind === 'partial'
        ? { t: 'NOT SEATED', c: colors.gold }
        : r.kind === 'draining'
          ? { t: 'WAIT', c: colors.gold }
          : r.level < 0
            ? { t: 'LOW', c: colors.red }
            : r.level > 1
              ? { t: 'HIGH', c: colors.red }
              : { t: w.K.oilLook === 'milky' ? 'MILKY' : 'OK', c: w.K.oilLook === 'milky' ? colors.gold : colors.green };
  return (
    <G>
      <Rect x={c.x} y={c.y} width={c.w} height={c.h} rx={12} fill="#11161B" stroke={OUT} strokeWidth={3} />
      <Rect x={c.x + 2} y={c.y + 2} width={c.w - 4} height={c.h - 4} rx={10} fill="none" stroke="#FFC93C" strokeWidth={1.5} opacity={0.6} />
      <SvgText x={c.x + 12} y={c.y + 15} fontSize={9} fontFamily={fonts.heavy} fill={colors.textDim}>
        DIPSTICK
      </SvgText>
      <Badge x={c.x + c.w - 12 - (verdict.t.length * 6.4 + 12) / 2} y={c.y + 12} text={verdict.t} color={verdict.c} />
      <Rect x={x0} y={y - 6} width={x1 - x0} height={12} rx={6} fill="#C9D2DA" stroke={OUT} strokeWidth={2} />
      {/* crosshatch between the marks */}
      {Array.from({ length: 7 }, (_, i) => (
        <Line key={i} x1={xMin + i * 8} y1={y - 5} x2={xMin + i * 8 - 5} y2={y + 5} stroke="#6B7885" strokeWidth={1.2} />
      ))}
      <Rect x={x0} y={y - 6} width={Math.max(0, wet - x0)} height={12} rx={6} fill={col} opacity={0.92} />
      {r.kind === 'draining' && <Path d={`M${wet},${y - 4} q6,4 0,8`} stroke={col} strokeWidth={3} fill="none" />}
      <Line x1={xMin} y1={y - 9} x2={xMin} y2={y + 9} stroke={OUT} strokeWidth={2.5} />
      <Line x1={xMax} y1={y - 9} x2={xMax} y2={y + 9} stroke={OUT} strokeWidth={2.5} />
      <SvgText x={xMin} y={y + 21} fontSize={9} fontFamily={fonts.black} fill={colors.text} textAnchor="middle">
        MIN
      </SvgText>
      <SvgText x={xMax} y={y + 21} fontSize={9} fontFamily={fonts.black} fill={colors.text} textAnchor="middle">
        MAX
      </SvgText>
    </G>
  );
}

function Gauge({ w, t }: { w: World; t: number }) {
  const g = GAUGE;
  const isHot = w.temp > HOT;
  const x0 = g.x + 30;
  const x1 = g.x + g.w - 16;
  const nx = x0 + (x1 - x0) * Math.max(0, Math.min(1, w.temp));
  const pulse = isHot ? 0.5 + 0.5 * Math.sin(t * 6) : 0;
  return (
    <G>
      <Rect x={g.x} y={g.y} width={g.w} height={g.h} rx={8} fill="#11161B" stroke={isHot ? colors.red : OUT} strokeWidth={isHot ? 2 + pulse : 2.5} />
      <G transform={`translate(${g.x + 15},${g.y + 14}) scale(0.72)`}>
        <Symbol f="coolant" color={isHot ? colors.red : colors.textDim} />
      </G>
      <Rect x={x0} y={g.y + 11} width={(x1 - x0) * 0.4} height={6} fill={colors.blue} />
      <Rect x={x0 + (x1 - x0) * 0.4} y={g.y + 11} width={(x1 - x0) * 0.6} height={6} fill={colors.red} opacity={0.85} />
      <SvgText x={x0 - 2} y={g.y + 26} fontSize={7} fontFamily={fonts.black} fill={colors.textDim} textAnchor="middle">
        C
      </SvgText>
      <SvgText x={x1 + 2} y={g.y + 26} fontSize={7} fontFamily={fonts.black} fill={colors.textDim} textAnchor="middle">
        H
      </SvgText>
      <Path d={`M${nx},${g.y + 6} l-4,-3 l8,0 Z M${nx},${g.y + 6} L${nx},${g.y + 21}`} stroke="#FFFFFF" strokeWidth={2.5} fill="#FFFFFF" />
    </G>
  );
}

export function BayView({ w, t }: { w: World; t: number }) {
  const L = w.L;
  const plain = w.K.noSymbols;
  const held = w.held;
  const heldItem = held?.k === 'item' ? held.id : null;
  const e = L.engine;
  const tagFor = w.tagged;
  return (
    <G>
      {/* floor */}
      <Rect x={-600} y={-600} width={VBW + 1200} height={VBH + 1200} fill="#262B31" />
      {/* body, bay, bumper */}
      <Rect x={4} y={24} width={VBW - 8} height={480} rx={22} fill={BODY} stroke={OUT} strokeWidth={4} />
      <Rect x={28} y={40} width={VBW - 56} height={416} rx={14} fill="#20262C" stroke={OUT} strokeWidth={3} />
      <Rect x={10} y={458} width={VBW - 20} height={42} rx={14} fill={BODY_DK} stroke={OUT} strokeWidth={3} />
      <Rect x={60} y={446} width={VBW - 120} height={12} rx={4} fill="#3A4148" stroke={OUT} strokeWidth={2} />
      {/* open hood seen from the front: underside band */}
      <Rect x={10} y={-10} width={VBW - 20} height={42} rx={10} fill="#3B444D" stroke={OUT} strokeWidth={4} />
      <Rect x={40} y={4} width={VBW - 80} height={20} rx={6} fill="#2C333A" />
      {/* hoses */}
      <Path d={`M${e.x + e.w / 2},${e.y + e.h} Q${e.x + e.w / 2},${430} ${L.mirror ? 110 : 290},${438}`} stroke="#15191E" strokeWidth={10} fill="none" />
      <Path d={`M${L.tanks.coolant.x + L.tanks.coolant.w / 2},${L.tanks.coolant.y + L.tanks.coolant.h} Q${L.tanks.coolant.x + L.tanks.coolant.w / 2},${330} ${L.mirror ? e.x + e.w : e.x},${300}`} stroke="#15191E" strokeWidth={7} fill="none" />
      {/* air box + battery */}
      <Rect x={L.airbox.x} y={L.airbox.y} width={L.airbox.w} height={L.airbox.h} rx={12} fill="#2E343B" stroke={OUT} strokeWidth={3} />
      {[0, 1, 2, 3, 4].map((i) => (
        <Line key={i} x1={L.airbox.x + 12} y1={L.airbox.y + 22 + i * 18} x2={L.airbox.x + L.airbox.w - 12} y2={L.airbox.y + 22 + i * 18} stroke="#3C4650" strokeWidth={3} />
      ))}
      <Rect x={L.battery.x} y={L.battery.y} width={L.battery.w} height={L.battery.h} rx={8} fill="#1A1E23" stroke={OUT} strokeWidth={3} />
      <Circle cx={L.battery.x + 18} cy={L.battery.y + 16} r={8} fill={colors.red} stroke={OUT} strokeWidth={2} />
      <Circle cx={L.battery.x + L.battery.w - 18} cy={L.battery.y + 16} r={8} fill="#3A444E" stroke={OUT} strokeWidth={2} />
      {/* engine */}
      <Rect x={e.x} y={e.y} width={e.w} height={e.h} rx={16} fill="#4E5862" stroke={OUT} strokeWidth={4} />
      <Rect x={e.x + 16} y={e.y + 12} width={e.w - 32} height={e.h - 50} rx={12} fill="#8A96A1" stroke={OUT} strokeWidth={3} />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <Line key={i} x1={e.x + 30} y1={e.y + 90 + i * 14} x2={e.x + e.w - 30} y2={e.y + 90 + i * 14} stroke={OUT} strokeWidth={2} opacity={0.25} />
      ))}
      <Rect x={e.x + 24} y={e.y + e.h - 30} width={e.w - 48} height={18} rx={9} fill="#15191E" stroke={OUT} strokeWidth={2} />
      {/* dipstick tube mouth */}
      <Circle cx={L.tube.x} cy={L.tube.y} r={7} fill="#15191E" stroke={OUT} strokeWidth={3} />
      <Circle cx={L.tube.x} cy={L.tube.y} r={7} fill="none" stroke="#FFC93C" strokeWidth={1.5} opacity={0.6} />
      {/* tanks */}
      <Tank f="brake" r={L.tanks.brake} w={w} t={t} />
      <Tank f="coolant" r={L.tanks.coolant} w={w} t={t} />
      <Tank f="washer" r={L.tanks.washer} w={w} t={t} />
      {w.K.leak && (
        <G opacity={0.75}>
          <Path d={`M${L.tanks.coolant.x + 14},${L.tanks.coolant.y + L.tanks.coolant.h} q-3,40 4,74`} stroke="#F06FA8" strokeWidth={4} fill="none" strokeLinecap="round" />
          <Ellipse cx={L.tanks.coolant.x + 18} cy={L.tanks.coolant.y + L.tanks.coolant.h + 80} rx={22} ry={7} fill="#F06FA8" opacity={0.7} />
        </G>
      )}
      {/* necks under caps */}
      {FLUIDS.map((f) => {
        const c = capPos(L, f);
        return <Circle key={f} cx={c.x} cy={c.y} r={CAP_COL[f].r - 3} fill="#0E1114" stroke={OUT} strokeWidth={3} />;
      })}
      {/* fluid visible in an open neck */}
      {FLUIDS.map((f) =>
        f !== 'washer' && !w.caps[f].on ? <Circle key={`n${f}`} cx={capPos(L, f).x} cy={capPos(L, f).y} r={CAP_COL[f].r - 7} fill={f === 'oil' ? oilColor(w) : FLUID[f]} opacity={0.6} /> : null,
      )}
      {/* seated funnel */}
      {w.funnelOn && (
        <G transform={`translate(${w.items.funnel!.pos.x},${w.items.funnel!.pos.y})`}>
          <Circle r={21} fill={colors.orange} stroke={OUT} strokeWidth={3} />
          <Circle r={14} fill="#C2510A" stroke={OUT} strokeWidth={1.5} />
          <Circle r={5} fill="#0E1114" />
        </G>
      )}
      {/* caps on their necks */}
      {FLUIDS.map((f) => (w.caps[f].on ? <CapArt key={f} f={f} at={w.caps[f].pos} turn={w.caps[f].open} plain={plain} flip={w.caps.washer.open} /> : null))}
      {/* heat haze over a hot coolant cap */}
      {w.temp > HOT && (
        <G opacity={0.75}>
          {[0, 1, 2].map((i) => {
            const c = capPos(L, 'coolant');
            const ph = (t * 0.8 + i / 3) % 1;
            return <Path key={i} d={`M${c.x - 10 + i * 10},${c.y - 14 - ph * 26} q-4,-5 0,-10 q4,-5 0,-10`} stroke={colors.orange} strokeWidth={2} fill="none" opacity={1 - ph} />;
          })}
        </G>
      )}
      {/* verdict badges for read tanks */}
      {(['brake', 'coolant'] as TankId[]).map((f) => {
        if (w.revealed[f] < 1) return null;
        const r = L.tanks[f];
        const bx = r.x + r.w / 2;
        const by = r.y + r.h + 12;
        if (f === 'coolant' && w.temp > HOT) return <Badge key={f} x={bx} y={by} text="HOT" color={colors.orange} />;
        const lv = w.level[f];
        return <Badge key={f} x={bx} y={by} text={lv < 0 ? 'LOW' : lv > 1.05 ? 'HIGH' : 'OK'} color={lv < 0 || lv > 1.05 ? colors.red : colors.green} />;
      })}
      {/* done ticks */}
      {FLUIDS.map((f) => {
        if (!w.done[f]) return null;
        const c = f === 'oil' ? { x: L.tube.x, y: L.tube.y } : capPos(L, f);
        return <Check key={f} at={{ x: c.x + (f === 'oil' ? 16 : CAP_COL[f].r + 6), y: c.y + (f === 'oil' ? 6 : -10) }} />;
      })}
      {/* caps that are off, resting beside their necks */}
      {FLUIDS.map((f) => (!w.caps[f].on && !(held?.k === 'capMove' && held.f === f) ? <CapArt key={f} f={f} at={w.caps[f].pos} turn={0} plain={plain} /> : null))}
      {/* rag on the bumper */}
      <G>
        <Rect x={L.rag.x} y={L.rag.y} width={L.rag.w} height={L.rag.h} rx={6} fill="#C8463E" stroke={OUT} strokeWidth={3} />
        <Path d={`M${L.rag.x + 10},${L.rag.y + 8} L${L.rag.x + L.rag.w - 12},${L.rag.y + 12} M${L.rag.x + 8},${L.rag.y + 22} L${L.rag.x + L.rag.w - 20},${L.rag.y + 25}`} stroke="#E8746B" strokeWidth={2.5} strokeLinecap="round" />
        <SvgText x={L.rag.x + L.rag.w / 2} y={L.rag.y + L.rag.h + 0} fontSize={8} fontFamily={fonts.black} fill="#F3C2BC" textAnchor="middle" opacity={0}>
          RAG
        </SvgText>
      </G>
      {/* tray */}
      <Rect x={TRAY.x} y={TRAY.y} width={TRAY.w} height={TRAY.h} rx={16} fill="#1A1F25" stroke={OUT} strokeWidth={3} />
      {w.order.map((id) => (
        <SvgText key={id} x={w.items[id]!.home.x} y={TRAY.y + TRAY.h - 12} fontSize={9} fontFamily={fonts.heavy} fill={colors.textDim} textAnchor="middle">
          {id === 'green' ? 'GREEN' : id === 'coolant' && w.K.decoy ? 'PINK' : ITEM[id].label}
        </SvgText>
      ))}
      {/* tag hanging on a cap */}
      {tagFor && <ItemArt id="tag" at={w.items.tag!.pos} />}
      {/* tray items not in hand */}
      {w.order.map((id) => {
        if (id === heldItem || (id === 'funnel' && w.funnelOn) || (id === 'tag' && tagFor)) return null;
        return <ItemArt key={id} id={id} at={w.items[id]!.pos} tilt={w.items[id]!.tilt} plain={plain && false} />;
      })}
      {/* dipstick */}
      <Dipstick w={w} />
      {/* a cap being carried */}
      {held?.k === 'capMove' && <CapArt f={held.f} at={w.caps[held.f].pos} turn={0} plain={plain} />}
      {/* pour stream */}
      {w.pouring && (
        <Path
          d={`M${w.pouring.from.x},${w.pouring.from.y} Q${w.pouring.from.x - 4},${(w.pouring.from.y + w.pouring.to.y) / 2} ${w.pouring.to.x},${w.pouring.to.y}`}
          stroke={w.pouring.f === 'oil' ? oilColor(w) : w.pouring.color}
          strokeWidth={5}
          strokeDasharray="8 5"
          strokeDashoffset={-((t * 60) % 13)}
          strokeLinecap="round"
          fill="none"
        />
      )}
      {/* item in hand */}
      {heldItem && <ItemArt id={heldItem} at={w.items[heldItem]!.pos} tilt={w.items[heldItem]!.tilt} />}
      {w.pumping && heldItem === 'pump' && (
        <Line x1={pumpNozzle(w.items.pump!.pos).x} y1={pumpNozzle(w.items.pump!.pos).y} x2={L.tube.x} y2={L.tube.y} stroke={oilColor(w)} strokeWidth={4} strokeDasharray="4 4" strokeDashoffset={(t * 40) % 8} />
      )}
      <Callout w={w} />
      <Gauge w={w} t={t} />
    </G>
  );
}

/* ------------------------------------------------------------------ brief visual */

const LEG: { f: FluidId; name: string; sub: string }[] = [
  { f: 'oil', name: 'OIL', sub: 'dipstick' },
  { f: 'coolant', name: 'COOLANT', sub: 'cold only' },
  { f: 'brake', name: 'BRAKE', sub: 'near MAX' },
  { f: 'washer', name: 'WASHER', sub: 'fill anytime' },
];

export function Legend({ width = 300, height = 150, plain = false, checked = false }: { width?: number; height?: number; plain?: boolean; checked?: boolean }) {
  return (
    <Svg width={width} height={height} viewBox="0 0 300 150">
      <Rect x={0} y={0} width={300} height={150} fill="#1B2229" />
      {LEG.map((l, i) => {
        const x = 40 + i * 73;
        const c = CAP_COL[l.f];
        return (
          <G key={l.f}>
            <G transform={`translate(${x},58) scale(1.6)`}>
              <Circle r={c.r + 1} fill={OUT} />
              <Circle r={c.r} fill={c.fill} stroke={OUT} strokeWidth={2.5} />
              {!plain && <Symbol f={l.f} color={c.sym} s={c.r / 15} />}
            </G>
            {checked && <Check at={{ x: x + 22, y: 36 }} />}
            <SvgText x={x} y={110} fontSize={12} fontFamily={fonts.black} fill={colors.text} textAnchor="middle">
              {l.name}
            </SvgText>
            <SvgText x={x} y={127} fontSize={10} fontFamily={fonts.bold} fill={colors.textDim} textAnchor="middle">
              {l.sub}
            </SvgText>
          </G>
        );
      })}
    </Svg>
  );
}

