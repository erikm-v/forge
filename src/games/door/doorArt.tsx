import { Circle, Ellipse, G, Line, Path, Polygon, Rect } from 'react-native-svg';
import { colors } from '@/src/theme';
import { OUT, T } from '../caulk/jointArt';
import {
  CU,
  DOOR,
  DTOOL_NAME,
  HINGE_Y,
  HOLES,
  KNUCKLE,
  LATCH,
  NAILSET,
  OPEN,
  PIN_OUT,
  STRIKE,
  TSLOT,
  gaps,
  knobX,
  pull,
  rot,
  rubs,
  stage,
  type DTool,
  type DoorSim,
  type Screw,
} from './doorSim';

const ST = { stroke: OUT, strokeWidth: 2.5, strokeLinejoin: 'round' as const };
const WOOD = '#C98B4E';
const WOOD_D = '#8A5A2E';
const BRASS = '#D9A93A';
const STEEL = '#B8C2CC';

export function DToolIcon({ id }: { id: DTool }) {
  switch (id) {
    case 'driver':
      return (
        <G>
          <Rect x={-6} y={-28} width={12} height={22} rx={5} fill={colors.red} {...ST} strokeWidth={2} />
          <Rect x={-2} y={-6} width={4} height={22} fill={STEEL} stroke={OUT} strokeWidth={1.2} />
          <Path d="M-3 16 L0 21 L3 16" fill={STEEL} stroke={OUT} strokeWidth={1} />
        </G>
      );
    case 'long':
      return (
        <G>
          <Circle cx={0} cy={-22} r={6} fill={BRASS} {...ST} strokeWidth={1.8} />
          <Path d="M-3 -16 L3 -16 L1 20 L0 24 L-1 20 Z" fill="#C8A040" stroke={OUT} strokeWidth={1.5} />
          {[-10, -4, 2, 8, 14].map((y) => (
            <Line key={y} x1={-3} y1={y} x2={3} y2={y + 2} stroke={OUT} strokeWidth={1} />
          ))}
        </G>
      );
    case 'picks':
      return (
        <G>
          <Rect x={-14} y={-20} width={14} height={30} rx={4} fill="#F2F2F2" {...ST} strokeWidth={2} />
          <Rect x={-11} y={-28} width={8} height={9} fill={colors.orange} stroke={OUT} strokeWidth={1.5} />
          {[4, 8, 12].map((x) => (
            <Line key={x} x1={x} y1={-24} x2={x - 2} y2={14} stroke="#E8C690" strokeWidth={2.5} />
          ))}
        </G>
      );
    case 'hammer':
      return (
        <G>
          <Rect x={-3} y={-8} width={6} height={30} rx={2} fill={WOOD} {...ST} strokeWidth={1.8} />
          <Path d="M-14 -16 L12 -16 L12 -6 L-14 -6 Z" fill={STEEL} {...ST} strokeWidth={2} />
          <Path d="M14 -2 l6 20" stroke={STEEL} strokeWidth={3} />
        </G>
      );
    case 'grease':
    case 'oil':
      return id === 'grease' ? (
        <G>
          <Rect x={-9} y={-22} width={18} height={34} rx={4} fill="#F4F4F0" {...ST} strokeWidth={2} />
          <Rect x={-4} y={-30} width={8} height={9} fill="#8A99A8" stroke={OUT} strokeWidth={1.5} />
          <Rect x={-9} y={-10} width={18} height={10} fill={colors.blue} />
        </G>
      ) : (
        <G>
          <Path d="M-8 -14 L8 -14 L10 14 L-10 14 Z" fill="#E8C64A" {...ST} strokeWidth={2} opacity={0.9} />
          <Rect x={-4} y={-24} width={8} height={10} fill="#3A7A3A" stroke={OUT} strokeWidth={1.5} />
        </G>
      );
    case 'marker':
      return (
        <G transform="rotate(25)">
          <Rect x={-5} y={-22} width={10} height={34} rx={3} fill="#E05A8F" {...ST} strokeWidth={2} />
          <Path d="M-5 12 L5 12 L2 20 L-2 20 Z" fill="#C2185B" stroke={OUT} strokeWidth={1.5} />
        </G>
      );
    case 'file':
      return (
        <G transform="rotate(20)">
          <Rect x={-4} y={-26} width={8} height={36} fill="#7A8590" {...ST} strokeWidth={2} />
          {[-20, -14, -8, -2, 4].map((y) => (
            <Line key={y} x1={-4} y1={y} x2={4} y2={y + 3} stroke={OUT} strokeWidth={1} />
          ))}
          <Rect x={-4} y={10} width={8} height={14} rx={3} fill={WOOD} stroke={OUT} strokeWidth={1.5} />
        </G>
      );
  }
}

function Overview({ s, pulse }: { s: DoorSim; pulse: number }) {
  const st = stage(s);
  const sw = s.swing;
  const lx = knobX(sw) + (DOOR.x1 - DOOR.x0 - 172);
  const persp = 20 * sw;
  const corners = [
    { x: DOOR.x0, y: DOOR.y0 },
    { x: DOOR.x0 + (lx - DOOR.x0), y: DOOR.y0 - persp },
    { x: DOOR.x0 + (lx - DOOR.x0), y: DOOR.y1 + persp },
    { x: DOOR.x0, y: DOOR.y1 },
  ].map((p) => rot(s, p));
  const pts = corners.map((p) => `${p.x},${p.y}`).join(' ');
  const g = gaps(s);
  const rub = rubs(s) && sw < 0.1;
  const knob = rot(s, { x: knobX(sw) - 10 + (DOOR.x1 - DOOR.x0 - 172), y: LATCH.y });
  const latch = rot(s, { x: lx, y: LATCH.y });
  return (
    <G>
      {/* wall + casing */}
      <Rect x={-400} y={-400} width={1200} height={400 + CU.y0 - 4} fill="#D8CFC0" />
      <Rect x={OPEN.x0 - 16} y={OPEN.y0 - 16} width={OPEN.x1 - OPEN.x0 + 32} height={OPEN.y1 - OPEN.y0 + 16} fill="#F2EEE6" {...ST} />
      <Rect x={OPEN.x0} y={OPEN.y0} width={OPEN.x1 - OPEN.x0} height={OPEN.y1 - OPEN.y0} fill="#2A2320" />
      <Rect x={-400} y={OPEN.y1} width={1200} height={14} fill="#8A6844" />
      {/* strike plate on the latch jamb */}
      <Rect x={OPEN.x1 - 4} y={LATCH.y - 14 - s.strikeOff} width={6} height={28} fill={BRASS} stroke={OUT} strokeWidth={1.5} />
      {s.marked && <Rect x={OPEN.x1 - 4} y={LATCH.y - 2 + (g.drop - s.strikeOff)} width={5} height={6} fill="#E05A8F" />}
      {/* door slab */}
      <Polygon points={pts} fill={WOOD} {...ST} />
      {sw < 0.15 && (
        <G>
          {[0, 1].map((k) => {
            const a = rot(s, { x: DOOR.x0 + 22, y: DOOR.y0 + 22 + k * 140 });
            const b = rot(s, { x: DOOR.x1 - 22, y: DOOR.y0 + 22 + k * 140 });
            const c = rot(s, { x: DOOR.x1 - 22, y: DOOR.y0 + 122 + k * 140 });
            const d = rot(s, { x: DOOR.x0 + 22, y: DOOR.y0 + 122 + k * 140 });
            return <Polygon key={k} points={`${a.x},${a.y} ${b.x},${b.y} ${c.x},${c.y} ${d.x},${d.y}`} fill="none" stroke={WOOD_D} strokeWidth={2} />;
          })}
        </G>
      )}
      {/* knob + latch */}
      <Circle cx={knob.x} cy={knob.y} r={9} fill={BRASS} {...ST} strokeWidth={2} />
      {(st === 'test1' || st === 'final') && !s.grabbing && <Circle cx={knob.x} cy={knob.y} r={18 + pulse * 3} fill="none" stroke={colors.gold} strokeWidth={2} strokeDasharray="5 4" />}
      {sw < 0.1 && <Rect x={latch.x - 2} y={latch.y - 4} width={6} height={8} fill={s.marked ? '#E05A8F' : STEEL} stroke={OUT} strokeWidth={1} />}
      {/* hinges */}
      {HINGE_Y.map((y, i) => {
        const pin = s.pins[i];
        const sel = st === 'pin' && s.focus === i;
        const squeaky = pin.squeaky && s.swing > 0.02 && s.grabbing;
        return (
          <G key={i}>
            <Rect x={OPEN.x0 - 6} y={y - 14} width={10} height={28} fill={BRASS} {...ST} strokeWidth={1.8} />
            {pin.out && <Rect x={OPEN.x0 - 5} y={y - 14} width={8} height={28} fill="#7A5A1A" />}
            {(sel || (st === 'which' && false)) && <Circle cx={OPEN.x0 - 1} cy={y} r={22 + pulse * 3} fill="none" stroke={colors.gold} strokeWidth={2} />}
            {squeaky && (
              <G>
                <Path d={`M${OPEN.x0 - 18} ${y - 10} q-6 10 0 20`} stroke="#FFFFFF" strokeWidth={2.5} fill="none" />
                <Path d={`M${OPEN.x0 - 26} ${y - 14} q-8 14 0 28`} stroke="#FFFFFF" strokeWidth={2} fill="none" opacity={0.7} />
              </G>
            )}
            {st === 'pin' && pin.squeaky && !sel && <T x={OPEN.x0 - 20} y={y + 4} text="!" size={14} color={colors.red} />}
          </G>
        );
      })}
      {rub && <Circle cx={OPEN.x1 - 2} cy={OPEN.y0 + 6} r={10 + pulse * 3} fill="none" stroke={colors.red} strokeWidth={3} />}
    </G>
  );
}

const sixteenths = (px: number) => Math.max(0, Math.round((px / 6) * 2));
function Gauge({ y, label, v, good }: { y: number; label: string; v: string; good: boolean }) {
  return (
    <G>
      <T x={262} y={y} text={label} size={11} color={colors.textDim} anchor="start" />
      <Rect x={262} y={y + 5} width={124} height={24} rx={8} fill={good ? '#1E2E14' : '#341818'} stroke={good ? colors.green : colors.red} strokeWidth={2} />
      <T x={324} y={y + 22} text={v} size={13} color={good ? colors.green : colors.red} />
    </G>
  );
}

function Readouts({ s }: { s: DoorSim }) {
  const g = gaps(s);
  const hs = sixteenths(g.hinge);
  const ls = sixteenths(g.latch);
  const even = Math.abs(g.hinge - g.latch) < 2.6;
  const latchOk = Math.abs(g.drop) <= 2.5 || (s.strikeOff > 0 && s.fileBot * 0.333 >= g.drop - 1);
  return (
    <G>
      <Rect x={254} y={24} width={140} height={226} rx={12} fill="rgba(12,16,20,0.82)" />
      <T x={324} y={44} text="GAPS (reveal)" size={12} color={colors.text} />
      <Gauge y={64} label="Hinge side, top" v={`${hs}/16 in`} good={even} />
      <Gauge y={114} label="Latch side, top" v={g.latch < 1.5 ? 'RUBBING' : `${ls}/16 in`} good={even && g.latch >= 1.5} />
      <Gauge y={164} label="Latch vs strike" v={latchOk ? 'lined up' : `${(Math.abs(g.drop) / 48).toFixed(2)} in ${g.drop > 0 ? 'low' : 'high'}`} good={latchOk} />
      <T x={324} y={232} text="even ~1/8 in = good" size={11} color={colors.textDim} />
    </G>
  );
}

function ScrewHead({ x, y, sc }: { x: number; y: number; sc: Screw }) {
  if (sc.kind === 'empty') {
    return (
      <G>
        <Circle cx={x} cy={y} r={7} fill="#2A2320" stroke={OUT} strokeWidth={1.5} />
        <Circle cx={x} cy={y} r={11} fill="none" stroke={colors.gold} strokeWidth={2} strokeDasharray="4 3" />
      </G>
    );
  }
  const proud = Math.min(1, sc.back / 1.2);
  const fill = sc.kind === 'long' ? BRASS : STEEL;
  return (
    <G>
      {proud > 0.05 && <Circle cx={x + 3 * proud} cy={y + 3 * proud} r={12} fill="rgba(0,0,0,0.35)" />}
      <Circle cx={x} cy={y} r={11 + proud * 2} fill={fill} {...ST} strokeWidth={2} />
      <G transform={`rotate(${(sc.rot * 180) / Math.PI} ${x} ${y})`}>
        <Path d={`M${x - 6} ${y} H${x + 6} M${x} ${y - 6} V${y + 6}`} stroke={OUT} strokeWidth={2.5} />
      </G>
      {sc.stripped && <Circle cx={x} cy={y} r={15} fill="none" stroke={colors.red} strokeWidth={2} strokeDasharray="3 3" />}
    </G>
  );
}

function HingeCloseup({ s }: { s: DoorSim }) {
  const P = pull(s);
  const active = s.turning ? s.screws[s.turning.i] : null;
  const torque = active ? (active.back > 0.02 ? 0.12 : Math.min(1, active.extra / 0.6)) : 0;
  return (
    <G>
      {/* jamb face, stud behind (dashed), shim gap */}
      <Rect x={90} y={CU.y0 + 6} width={160} height={CU.y1 - CU.y0 - 12} fill="#EADFCB" {...ST} strokeWidth={2} />
      <Rect x={162} y={CU.y0 + 10} width={84} height={CU.y1 - CU.y0 - 20} fill="none" stroke={WOOD_D} strokeWidth={2} strokeDasharray="6 4" />
      <T x={204} y={CU.y1 - 12} text="stud behind" size={11} color={WOOD_D} />
      <T x={126} y={CU.y1 - 12} text="shim gap" size={11} color="#9A8A70" />
      <Rect x={238} y={CU.y0 + 6} width={12} height={CU.y1 - CU.y0 - 12} fill="#D9CCB4" stroke={OUT} strokeWidth={1.5} />
      <T x={244} y={CU.y0 + 2} text="stop" size={11} color={colors.textDim} />
      {/* hinge leaf + knuckle */}
      <Rect x={126} y={CU.y0 + 18} width={80} height={124} rx={4} fill={BRASS} {...ST} />
      <Rect x={114} y={CU.y0 + 14} width={16} height={132} rx={6} fill="#C8A040" {...ST} />
      {HOLES.map((h, i) => (
        <ScrewHead key={i} x={h.x} y={h.y} sc={s.screws[i]} />
      ))}
      {s.turning && <Circle cx={HOLES[s.turning.i].x} cy={HOLES[s.turning.i].y} r={34} fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth={5} />}
      {/* torque meter */}
      <T x={20} y={CU.y0 + 18} text="Snug" size={11} color={colors.textDim} anchor="start" />
      <Rect x={30} y={CU.y0 + 26} width={18} height={110} rx={6} fill="#2A333C" />
      <Rect x={30} y={CU.y0 + 26 + 110 * 0.25} width={18} height={110 * 0.35} fill={colors.green} opacity={0.35} />
      <Rect x={30} y={CU.y0 + 26} width={18} height={110 * 0.25} fill={colors.red} opacity={0.35} />
      <Rect x={26} y={CU.y0 + 26 + 110 * (1 - torque) - 3} width={26} height={6} rx={2} fill="#FFFFFF" />
      <T x={60} y={CU.y0 + 40} text="strip" size={11} color={colors.red} anchor="start" />
      {/* pull meter */}
      <T x={320} y={CU.y0 + 20} text="Top hinge pull" size={11} color={colors.textDim} />
      <Rect x={262} y={CU.y0 + 30} width={116} height={14} rx={7} fill="#2A333C" />
      <Rect x={262 + 116 * (0.89 / 1.3)} y={CU.y0 + 30} width={116 * (0.22 / 1.3)} height={14} fill={colors.green} opacity={0.5} />
      <Rect x={262 + Math.min(116, (116 * P) / 1.3) - 2} y={CU.y0 + 26} width={4} height={22} fill="#FFFFFF" />
      <T x={262} y={CU.y0 + 62} text="loose" size={11} color={colors.textDim} anchor="start" />
      <T x={378} y={CU.y0 + 62} text="bowed" size={11} color={colors.textDim} anchor="end" />
    </G>
  );
}

function PinCloseup({ s, pulse }: { s: DoorSim; pulse: number }) {
  const pin = s.pins[s.focus];
  const rise = pin.rise * 60;
  const dragging = s.pinDrag;
  const pinAt = pin.out ? (dragging ? dragging : PIN_OUT) : dragging ? { x: KNUCKLE.x, y: Math.min(KNUCKLE.top - 10 - rise, dragging.y) } : { x: KNUCKLE.x, y: KNUCKLE.top - 10 - rise };
  const horizontal = pin.out && !dragging;
  return (
    <G>
      <T x={20} y={CU.y0 + 18} text={`${['Top', 'Middle', 'Bottom'][s.focus]} hinge`} size={12} color={colors.text} anchor="start" />
      {/* leaves */}
      <Rect x={KNUCKLE.x - 70} y={KNUCKLE.top} width={62} height={KNUCKLE.bot - KNUCKLE.top} fill={BRASS} {...ST} strokeWidth={2} />
      <Rect x={KNUCKLE.x + 8} y={KNUCKLE.top} width={62} height={KNUCKLE.bot - KNUCKLE.top} fill={BRASS} {...ST} strokeWidth={2} />
      {/* knuckles */}
      {[0, 1, 2, 3, 4].map((k) => {
        const h = (KNUCKLE.bot - KNUCKLE.top) / 5;
        return <Rect key={k} x={KNUCKLE.x - 10} y={KNUCKLE.top + k * h} width={20} height={h} rx={4} fill={k % 2 ? '#C8A040' : BRASS} {...ST} strokeWidth={2} />;
      })}
      {/* pin */}
      {!pin.out || dragging ? (
        <G>
          <Rect x={pinAt.x - 4} y={pinAt.y} width={8} height={pin.out ? 116 : Math.min(116, KNUCKLE.bot - pinAt.y)} fill={pin.greased ? '#9AA6B2' : '#7A8590'} stroke={OUT} strokeWidth={1.2} opacity={pin.out || dragging ? 1 : 0} />
          <Ellipse cx={pinAt.x} cy={pinAt.y} rx={12} ry={6} fill={STEEL} {...ST} strokeWidth={2} />
        </G>
      ) : null}
      {horizontal && (
        <G>
          <Rect x={PIN_OUT.x - 50} y={PIN_OUT.y - 4} width={100} height={8} rx={3} fill={pin.greased ? '#DDE6F0' : '#7A8590'} stroke={OUT} strokeWidth={1.5} />
          <Ellipse cx={PIN_OUT.x - 52} cy={PIN_OUT.y} rx={6} ry={11} fill={STEEL} {...ST} strokeWidth={2} />
          {pin.greased && <Path d={`M${PIN_OUT.x - 40} ${PIN_OUT.y - 5} h80`} stroke="#FFFFFF" strokeWidth={2} opacity={0.8} />}
          <Circle cx={PIN_OUT.x} cy={PIN_OUT.y} r={30 + pulse * 3} fill="none" stroke={colors.gold} strokeWidth={2} strokeDasharray="4 4" />
          <T x={PIN_OUT.x} y={PIN_OUT.y + 30} text={pin.greased ? 'greased' : 'dry, rusty pin'} size={11} color={colors.textDim} />
        </G>
      )}
      {pin.out && !dragging && <Circle cx={KNUCKLE.x} cy={KNUCKLE.top - 20} r={14} fill="none" stroke={colors.gold} strokeWidth={2} strokeDasharray="4 4" />}
      {/* nail set below */}
      {!pin.out && !pin.greased && (
        <G>
          <Path d={`M${NAILSET.x - 3} ${KNUCKLE.bot} L${NAILSET.x + 3} ${KNUCKLE.bot} L${NAILSET.x + 5} ${NAILSET.y + 2} L${NAILSET.x - 5} ${NAILSET.y + 2} Z`} fill="#5D6B78" stroke={OUT} strokeWidth={1.5} />
          <T x={NAILSET.x + 40} y={NAILSET.y} text="nail set" size={11} color={colors.textDim} />
        </G>
      )}
      <T x={300} y={CU.y0 + 18} text={pin.squeaky ? 'squeaky' : 'quiet'} size={12} color={pin.squeaky ? colors.red : colors.green} />
    </G>
  );
}

function StrikeCloseup({ s }: { s: DoorSim }) {
  const g = gaps(s);
  const ly = (STRIKE.top + STRIKE.bot) / 2 + g.drop * 3;
  return (
    <G>
      <Rect x={130} y={CU.y0 + 6} width={140} height={CU.y1 - CU.y0 - 12} fill="#F2EEE6" {...ST} strokeWidth={2} />
      <Rect x={STRIKE.x - 36} y={CU.y0 + 16} width={72} height={CU.y1 - CU.y0 - 32} rx={8} fill={BRASS} {...ST} />
      <Rect x={STRIKE.x - 16} y={STRIKE.top - s.fileTop} width={32} height={STRIKE.bot - STRIKE.top + s.fileBot + s.fileTop} rx={3} fill="#2A2320" stroke={OUT} strokeWidth={1.5} />
      <Circle cx={STRIKE.x} cy={CU.y0 + 30} r={6} fill={STEEL} stroke={OUT} strokeWidth={1.5} />
      <Circle cx={STRIKE.x} cy={CU.y1 - 30} r={6} fill={STEEL} stroke={OUT} strokeWidth={1.5} />
      {s.marked && <Rect x={STRIKE.x - 14} y={ly - 11} width={28} height={22} rx={6} fill="#E05A8F" opacity={0.7} />}
      <T x={300} y={ly + 4} text="latch hits" size={11} color="#E05A8F" anchor="start" />
      <Line x1={276} y1={ly} x2={296} y2={ly} stroke="#E05A8F" strokeWidth={2} />
      <T x={20} y={CU.y0 + 18} text="Strike plate" size={12} color={colors.text} anchor="start" />
      <T x={20} y={CU.y0 + 36} text={`filed ${(s.fileBot / 3 / 48).toFixed(2)} in`} size={11} color={colors.textDim} anchor="start" />
    </G>
  );
}

function Tray({ s }: { s: DoorSim }) {
  return (
    <G>
      <Rect x={-400} y={500} width={1200} height={400} fill="#1E252C" />
      <Line x1={-400} y1={500} x2={800} y2={500} stroke={OUT} strokeWidth={4} />
      <T x={200} y={524} text={s.tool ? `Holding: ${DTOOL_NAME[s.tool]}` : 'Tap a tool to hold it'} size={12} color={colors.textDim} />
      {s.tools.map((id, i) => {
        const p = TSLOT(s, i);
        const on = s.tool === id;
        return (
          <G key={id}>
            <Rect x={p.x - 32} y={p.y - 28} width={64} height={66} rx={12} fill={on ? '#3A3020' : '#252E37'} stroke={on ? colors.gold : '#36424E'} strokeWidth={on ? 3 : 2} />
            <G transform={`translate(${p.x} ${p.y})`}>
              <DToolIcon id={id} />
            </G>
            <T x={p.x} y={p.y + 32} text={DTOOL_NAME[id].split(' ')[0]} size={11} color={on ? colors.text : colors.textDim} />
          </G>
        );
      })}
    </G>
  );
}

export function DoorArt({ s, pulse }: { s: DoorSim; pulse: number }) {
  const st = stage(s);
  return (
    <G>
      <Overview s={s} pulse={pulse} />
      <Readouts s={s} />
      <Rect x={-400} y={CU.y0 - 4} width={1200} height={CU.y1 - CU.y0 + 12} fill="#262E36" />
      <Line x1={-400} y1={CU.y0 - 4} x2={800} y2={CU.y0 - 4} stroke={OUT} strokeWidth={3} />
      {st === 'fix' && <HingeCloseup s={s} />}
      {st === 'pin' && <PinCloseup s={s} pulse={pulse} />}
      {(st === 'file' || st === 'mark') && <StrikeCloseup s={s} />}
      {(st === 'test1' || st === 'final' || st === 'rub' || st === 'which') && (
        <G>
          <T x={200} y={CU.y0 + 40} text={st === 'rub' ? 'Compare the gaps all around the door' : st === 'which' ? 'Sag pivots on the bottom hinge' : 'Drag the brass knob left to open'} size={13} color={colors.text} />
          <T x={200} y={CU.y0 + 64} text={st === 'which' ? 'The loose hinge lets the top tip toward the latch' : 'Push it back right to close'} size={12} color={colors.textDim} />
          {st !== 'which' && st !== 'rub' && (
            <G>
              <Path d="M120 440 H280" stroke={colors.gold} strokeWidth={3} />
              <Path d="M120 440 l10 -7 M120 440 l10 7 M280 440 l-10 -7 M280 440 l-10 7" stroke={colors.gold} strokeWidth={3} />
              <T x={110} y={470} text="open" size={12} color={colors.textDim} />
              <T x={290} y={470} text="shut" size={12} color={colors.textDim} />
            </G>
          )}
        </G>
      )}
      <Tray s={s} />
    </G>
  );
}
