import type { ReactNode } from 'react';
import { Circle, G, Path, Rect } from 'react-native-svg';
import { colors } from '@/src/theme';
import { Arrow, Check, Cross, DARK, Dial, Lbl, MiniCar, OUT, type P, Pedal, ST, STEEL, Steps, Txt, type VP, clamp, eseg, lerp, phaseOf, seg } from './kit';

const RPM_MAX = 6000;
const rv = (rpm: number) => clamp(rpm / RPM_MAX);
const TACH_BANDS = [{ a: 0.83, b: 1, color: colors.red }];

/** Clutch seen side-on: engine plate and wheel plate. Joined they spin together; cut, the wheel plate stops. */
function Link({ x, y, link, t, heat = 0 }: { x: number; y: number; link: number; t: number; heat?: number }) {
  const gap = (1 - link) * 14;
  const joined = link > 0.6;
  const plate = heat > 0 ? `rgb(${Math.round(lerp(184, 240, heat))},${Math.round(lerp(194, 82, heat))},${Math.round(lerp(204, 79, heat))})` : STEEL;
  const disc = (cx: number, spin: boolean, color: string) => {
    const ph = spin ? (t * 2.2) % 1 : 0.3;
    return (
      <G>
        <Rect x={cx - 6} y={y - 26} width={12} height={52} rx={6} fill={color} {...ST} />
        <Rect x={cx - 4} y={y - 22 + ph * 38} width={8} height={6} rx={2} fill={OUT} />
      </G>
    );
  };
  const ex = x - 7 - gap / 2;
  const wx = x + 7 + gap / 2;
  return (
    <G>
      <Path d={`M${x - 44} ${y} H${ex}`} stroke={OUT} strokeWidth={7} />
      <Path d={`M${x - 44} ${y} H${ex}`} stroke="#5D6B78" strokeWidth={3.5} />
      <Path d={`M${wx} ${y} H${x + 44}`} stroke={OUT} strokeWidth={7} />
      <Path d={`M${wx} ${y} H${x + 44}`} stroke="#5D6B78" strokeWidth={3.5} />
      {disc(ex, true, plate)}
      {disc(wx, joined, plate)}
      <Txt x={x - 28} y={y + 38} text="ENGINE" size={6} color={colors.textDim} />
      <Txt x={x + 28} y={y + 38} text="WHEELS" size={6} color={colors.textDim} />
    </G>
  );
}

/* THREE PEDALS: clutch down cuts the link, up joins it. */
export function Pedals({ t }: VP) {
  const T = t % 5;
  const press = eseg(T, 0.5, 1.2) * (1 - eseg(T, 3, 3.8));
  return (
    <G>
      <Pedal x={26} y={18} press={press} color={colors.orange} label="CLUTCH" />
      <Pedal x={60} y={18} press={0} label="BRAKE" />
      <Pedal x={92} y={18} press={0} label="GAS" />
      <Lbl x={26} y={108} text="left foot" color={colors.orange} size={6.5} />
      <Lbl x={78} y={108} text="right foot" size={6.5} />
            <Link x={156} y={66} link={1 - press} t={t} />
      <Lbl x={156} y={22} text={press > 0.5 ? 'DOWN = CUT' : 'UP = LINKED'} color={press > 0.5 ? colors.red : colors.green} size={8} />
    </G>
  );
}

/** H-pattern gate. Slot coords: col -1..1, row -1 (top) / 0 neutral / 1 (bottom). */
function Gate({ cx, cy, pos, s = 22, glow }: { cx: number; cy: number; pos: P; s?: number; glow?: string }) {
  const slots: [string, number, number][] = [
    ['1', -1, -1],
    ['2', -1, 1],
    ['3', 0, -1],
    ['4', 0, 1],
    ['5', 1, -1],
    ['R', 1, 1],
  ];
  const d = `M${cx - s} ${cy - s} V${cy + s} M${cx} ${cy - s} V${cy + s} M${cx + s} ${cy - s} V${cy + s} M${cx - s} ${cy} H${cx + s}`;
  const kx = cx + pos[0] * s;
  const ky = cy + pos[1] * s;
  return (
    <G>
      <Rect x={cx - s - 16} y={cy - s - 16} width={s * 2 + 32} height={s * 2 + 32} rx={12} fill={DARK} {...ST} />
      <Path d={d} stroke={OUT} strokeWidth={8} strokeLinecap="round" />
      <Path d={d} stroke="#12171C" strokeWidth={5} strokeLinecap="round" />
      {slots.map(([l, c, r]) => (
        <Txt key={l} x={cx + c * s + (c === 1 ? 9 : -9)} y={cy + r * s + 3} text={l} size={7} color={colors.textDim} />
      ))}
      <Circle cx={kx} cy={ky} r={9} fill={glow ?? colors.orange} {...ST} />
      <Path d={`M${kx - 4} ${ky - 3} q3 -3 7 -1`} stroke="rgba(255,255,255,0.5)" strokeWidth={2} fill="none" />
    </G>
  );
}

function Key({ x, y, turn }: { x: number; y: number; turn: number }) {
  return (
    <G>
      <Circle cx={x} cy={y} r={16} fill={DARK} {...ST} />
      <G transform={`rotate(${turn * 70} ${x} ${y})`}>
        <Rect x={x - 3} y={y - 22} width={6} height={22} rx={2} fill={STEEL} {...ST} strokeWidth={1.5} />
        <Circle cx={x} cy={y - 24} r={6} fill={colors.gold} {...ST} strokeWidth={1.5} />
      </G>
    </G>
  );
}

/* START: clutch down, wiggle in neutral, key, idle. */
export function StartEngine({ t }: VP) {
  const T = t % 8;
  const step = phaseOf(T, [1.6, 3.4, 4.8, 8]);
  const press = eseg(T, 0.2, 1) * (1 - eseg(T, 7.4, 8));
  const wiggle = step === 1 ? Math.sin((T - 1.6) * 12) * 0.5 : 0;
  const turn = step === 2 ? eseg(T, 3.5, 3.9) : 0;
  const rpm = step === 2 ? 200 + Math.abs(Math.sin(T * 30)) * 150 : step === 3 ? lerp(1300, 850, eseg(T, 4.8, 5.8)) : 0;
  return (
    <G>
      <Pedal x={24} y={30} press={press} color={step === 0 ? colors.orange : STEEL} label="CLUTCH" />
      <Gate cx={88} cy={74} pos={[wiggle, 0]} s={16} glow={step === 1 ? colors.orange : STEEL} />
      <Key x={148} y={82} turn={turn} />
      <Dial cx={176} cy={34} r={18} v={rv(rpm)} bands={TACH_BANDS} />
      <Lbl x={88} y={124} text="N" color={step === 1 ? colors.orange : colors.textDim} size={8} />
      <Lbl x={148} y={124} text={step === 3 ? '850 idle' : 'key'} color={step >= 2 ? colors.orange : colors.textDim} size={7} />
      <Steps labels={['Clutch', 'Neutral', 'Key', 'Idle']} active={step} x={8} y={134} w={44} color={colors.orange} />
    </G>
  );
}

/* BITE POINT: lift slowly, revs dip, car creeps. */
export function BitePoint({ t }: VP) {
  const T = t % 9;
  const press = T < 1 ? eseg(T, 0, 0.8) : T < 3.6 ? lerp(1, 0.5, eseg(T, 1, 3.6)) : T < 6 ? 0.5 : lerp(0.5, 0, eseg(T, 6, 7)) + eseg(T, 8.3, 9);
  const biting = press <= 0.55 && press > 0.05;
  const rpm = biting ? 730 : 850;
  const creep = T < 3.6 ? 0 : T < 6 ? (T - 3.6) * 8 : 19.2 + (T - 6) * 25;
  const carX = 100 + Math.min(creep, 70);
  return (
    <G>
      <Pedal x={28} y={14} press={press} color={biting ? colors.gold : colors.orange} label="CLUTCH" />
      {/* travel bar with bite zone */}
      <Rect x={66} y={18} width={10} height={70} rx={5} fill="#1B2229" {...ST} strokeWidth={2} />
      <Rect x={67.5} y={44} width={7} height={16} fill={colors.gold} />
      <Circle cx={71} cy={18 + press * 70} r={5} fill={colors.orange} {...ST} strokeWidth={1.5} />
      <Txt x={80} y={55} text="BITE" size={7} color={colors.gold} anchor="start" />
      <Txt x={80} y={22} text="up" size={6} color={colors.textDim} anchor="start" />
      <Txt x={80} y={90} text="down" size={6} color={colors.textDim} anchor="start" />
      <Dial cx={160} cy={46} r={30} v={rv(rpm)} bands={TACH_BANDS} value={`${Math.round(rpm)}`} label="RPM" />
      <Path d="M90 132 H200" stroke="#2E3944" strokeWidth={4} />
      <MiniCar x={carX - 30} y={132} s={0.9} wheelRot={creep * 8} />
      {biting && <Lbl x={130} y={102} text="revs dip · car creeps" color={colors.gold} size={7} />}
    </G>
  );
}

/* STALL: braking to a stop with the clutch up kills the engine; clutch down keeps it alive. */
export function Stall({ t }: VP) {
  const T = t % 9;
  const good = T > 4.5;
  const lt = good ? T - 4.5 : T;
  const speed = 1 - eseg(lt, 0.6, 2.6);
  const rpm = good ? (lt < 1.6 ? lerp(2000, 850, eseg(lt, 0.4, 1.6)) : 850) : speed > 0.05 ? lerp(300, 2000, speed) : 0;
  const clutch = good ? eseg(lt, 0.8, 1.4) : 0;
  const jolt = !good && lt > 2.6 && lt < 3 ? Math.sin(lt * 60) * 2 : 0;
  const carX = 20 + (1 - (1 - eseg(lt, 0, 2.6)) ** 2) * 40;
  return (
    <G>
      <Pedal x={22} y={10} press={clutch} color={colors.orange} label="CLUTCH" />
      <Pedal x={54} y={10} press={lt > 0.5 ? 0.7 : 0} label="BRAKE" />
      <Dial cx={150} cy={44} r={30} v={rv(rpm)} bands={[{ a: 0, b: 0.07, color: colors.red }, ...TACH_BANDS]} value={`${Math.round(rpm)}`} label="RPM" />
      <Path d="M0 134 H200" stroke="#2E3944" strokeWidth={4} />
      <G transform={`translate(${jolt} 0)`}>
        <MiniCar x={carX + 40} y={134} s={0.9} wheelRot={carX * 6} />
      </G>
      {!good && lt > 2.6 && (
        <G>
          <Cross x={190} y={88} r={8} />
          <Lbl x={150} y={100} text="CLUTCH UP = STALL" color={colors.red} size={7.5} />
        </G>
      )}
      {good && lt > 2.2 && (
        <G>
          <Check x={190} y={88} r={8} />
          <Lbl x={150} y={100} text="CLUTCH DOWN = OK" color={colors.green} size={7.5} />
        </G>
      )}
    </G>
  );
}

/* REV LAUNCH: steady ~1500 rpm with a slow clutch. */
export function RevLaunch({ t }: VP) {
  const T = t % 7;
  const rpm = lerp(850, 1500, eseg(T, 0.3, 1.2)) + Math.sin(t * 8) * 25 - eseg(T, 6.3, 7) * 650;
  const press = 1 - eseg(T, 1.4, 4.4) + eseg(T, 6.3, 7);
  const roll = eseg(T, 2.6, 6.2);
  return (
    <G>
      <Dial cx={56} cy={56} r={40} v={rv(rpm)} bands={[{ a: rv(1200), b: rv(2000), color: colors.green }, ...TACH_BANDS]} value={`${Math.round(rpm / 50) * 50}`} label="RPM" />
      <Pedal x={124} y={12} press={press} color={colors.orange} label="CLUTCH" />
      <Arrow x1={152} y1={56} x2={152} y2={28} color={colors.orange} w={2} />
      <Txt x={164} y={44} text="slow" size={7} color={colors.orange} anchor="start" />
      <Path d="M0 136 H200" stroke="#2E3944" strokeWidth={4} />
      <MiniCar x={20 + roll * 110} y={136} s={0.8} wheelRot={roll * 600} />
      <Lbl x={56} y={10} text="~1500 RPM, STEADY" color={colors.green} size={8} />
    </G>
  );
}

/* SHIFT: H-gate, lever moves through neutral; clutch in for every move. */
export function ShiftGate({ t }: VP) {
  const T = t % 9;
  // keyframes: [time, col, row, gear label]
  const keys: [number, number, number][] = [
    [0, -1, -1],
    [2.2, -1, -1],
    [2.6, -1, 0],
    [3, -1, 1],
    [5.2, -1, 1],
    [5.5, -1, 0],
    [5.8, 0, 0],
    [6.2, 0, -1],
    [8.4, 0, -1],
    [8.8, -1, -1],
  ];
  let pos: P = [-1, -1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [ta, ca, ra] = keys[i];
    const [tb, cb, rb] = keys[i + 1];
    if (T >= ta && T <= tb) {
      const k = eseg(T, ta, tb);
      pos = [lerp(ca, cb, k), lerp(ra, rb, k)];
    }
  }
  if (T > 8.8) pos = [-1, -1];
  const shifting = (T > 2.1 && T < 3.1) || (T > 5.1 && T < 6.3);
  const gear = T < 2.6 ? 1 : T < 5.5 ? 2 : 3;
  const inGear = (a: number) => seg(T, a, a + 2);
  const rpm = shifting ? 1800 : gear === 1 ? lerp(1500, 2900, inGear(0.2)) : gear === 2 ? lerp(1800, 2900, inGear(3.1)) : lerp(1800, 2600, inGear(6.3));
  return (
    <G>
      <Gate cx={64} cy={72} pos={pos} s={26} />
      <Dial cx={158} cy={52} r={30} v={rv(rpm)} bands={[{ a: rv(2500), b: rv(3000), color: colors.gold }, ...TACH_BANDS]} value={shifting ? 'N' : `${gear}`} label="RPM" />
      <Lbl x={158} y={110} text={shifting ? 'CLUTCH IN' : 'CLUTCH UP + GAS'} color={shifting ? colors.orange : colors.green} size={7.5} />
      <Lbl x={158} y={128} text="shift ~2500-3000" size={6.5} />
      <Lbl x={64} y={140} text="one smooth move" size={6.5} />
    </G>
  );
}

function Shoe({ x, y, rot = 0 }: { x: number; y: number; rot?: number }) {
  return (
    <G transform={`rotate(${rot} ${x} ${y})`}>
      <Path d={`M${x - 14} ${y - 6} Q${x - 16} ${y + 8} ${x} ${y + 8} L${x + 26} ${y + 6} Q${x + 32} ${y} ${x + 24} ${y - 6} Z`} fill="#3C4A57" {...ST} strokeWidth={2} />
      <Path d={`M${x - 14} ${y - 6} L${x - 22} ${y - 34}`} stroke={OUT} strokeWidth={14} strokeLinecap="round" />
      <Path d={`M${x - 14} ${y - 6} L${x - 22} ${y - 34}`} stroke={colors.blue} strokeWidth={10} strokeLinecap="round" />
    </G>
  );
}

/* RIDING THE CLUTCH: foot resting on the pedal heats the plates. */
export function RideClutch({ t }: VP) {
  const T = t % 8;
  const off = eseg(T, 4, 4.8) * (1 - eseg(T, 7.4, 8));
  const heat = clamp(seg(T, 0.5, 3.8) - off * 1.5);
  const press = (1 - off) * (0.18 + Math.sin(t * 5) * 0.03);
  const footX = lerp(68, 20, off);
  const footY = lerp(80, 104, off);
  return (
    <G>
      <Rect x={6} y={100} width={26} height={8} rx={3} fill="#3C4A57" {...ST} strokeWidth={1.5} />
      <Txt x={19} y={120} text="REST" size={6} color={colors.textDim} />
      <Pedal x={66} y={20} press={press} color={colors.orange} />
      <Shoe x={footX} y={footY} rot={-20} />
      <Link x={150} y={60} link={1 - press * 1.5} t={t} heat={heat} />
      {heat > 0.3 &&
        [0, 1, 2].map((i) => {
          const k = (t * 0.8 + i / 3) % 1;
          return <Path key={i} d={`M${140 + i * 10} ${34 - k * 20} q-4 -4 0 -8 q4 -4 0 -8`} stroke={`rgba(240,82,79,${(1 - k) * heat})`} strokeWidth={2.5} fill="none" />;
        })}
      {off > 0.5 ? <Check x={150} y={118} r={9} /> : <Cross x={150} y={118} r={9} on={heat > 0.4} />}
      <Lbl x={150} y={138} text={off > 0.5 ? 'FOOT OFF = COOL' : 'RIDING = BURNING'} color={off > 0.5 ? colors.green : colors.red} size={7.5} />
    </G>
  );
}

/* Slope helpers: hill rises to the right at ANG degrees. */
const ANG = -14;
function Hill({ children }: { children?: ReactNode }) {
  return (
    <G>
      <G transform={`rotate(${ANG} 100 120)`}>
        <Rect x={-60} y={120} width={320} height={80} fill="#2E3944" />
        <Path d="M-60 120 H260" stroke="#3C4A57" strokeWidth={3} />
        {children}
      </G>
    </G>
  );
}

function Handbrake({ x, y, on }: { x: number; y: number; on: number }) {
  return (
    <G>
      <Rect x={x - 12} y={y + 8} width={30} height={8} rx={3} fill={DARK} {...ST} strokeWidth={1.5} />
      <G transform={`rotate(${-on * 30} ${x - 6} ${y + 10})`}>
        <Rect x={x - 6} y={y + 4} width={34} height={8} rx={4} fill={on > 0.5 ? colors.red : STEEL} {...ST} strokeWidth={1.5} />
      </G>
      <Txt x={x + 4} y={y + 28} text={on > 0.5 ? 'BRAKE ON' : 'OFF'} size={6} color={on > 0.5 ? colors.red : colors.textDim} />
    </G>
  );
}

/* ROLLBACK: release the brake with no bite and gravity wins. */
export function HillRollback({ t }: VP) {
  const T = t % 8;
  const good = T > 4;
  const lt = good ? T - 4 : T;
  const x = good ? 70 + eseg(lt, 1.6, 3.6) * 40 : 70 - eseg(lt, 1, 3) * 40;
  return (
    <G>
      <Hill>
        <MiniCar x={x} y={126} s={1.1} wheelRot={x * 6} />
        {!good && lt > 1 && <Arrow x1={x + 10} y1={96} x2={x - 22} y2={96} color={colors.red} />}
        {good && lt > 1.6 && <Arrow x1={x + 50} y1={96} x2={x + 80} y2={96} color={colors.green} />}
      </Hill>
      {!good ? <Cross x={176} y={22} r={9} on={lt > 1.4} /> : <Check x={176} y={22} r={9} on={lt > 2} />}
      <Lbl x={80} y={16} text={good ? 'ENGINE PULLING FIRST' : 'IDLE ONLY = ROLL BACK'} color={good ? colors.green : colors.red} size={8} />
    </G>
  );
}

/* HILL START: revs, bite, feel the pull, release handbrake, go. */
export function HillStart({ t }: VP) {
  const T = t % 9;
  const step = phaseOf(T, [1.5, 3.2, 4.6, 7.4, 9]);
  const rpm = T < 1.5 ? lerp(850, 2000, eseg(T, 0.2, 1.2)) : 2000 + Math.sin(t * 8) * 30;
  const nose = eseg(T, 1.8, 3) * -2.5 * (1 - eseg(T, 4.6, 5.2));
  const hb = 1 - eseg(T, 4.6, 5) + eseg(T, 8.4, 9);
  const x = 50 + eseg(T, 4.8, 7.4) * 60;
  return (
    <G>
      <Hill>
        <G transform={`rotate(${nose} ${x + 10} 126)`}>
          <MiniCar x={x} y={126} s={1.1} wheelRot={x * 6} />
        </G>
      </Hill>
      <Handbrake x={22} y={18} on={hb} />
      <Dial cx={176} cy={30} r={20} v={rv(rpm)} bands={[{ a: rv(1800), b: rv(2200), color: colors.green }, ...TACH_BANDS]} />
      {step === 2 && <Lbl x={100} y={22} text="FEEL THE PULL" color={colors.gold} size={8} />}
      {step === 3 && <Lbl x={100} y={22} text="NOW DROP HANDBRAKE" color={colors.green} size={8} />}
      <Steps labels={['Revs', 'Bite', 'Pull', 'Go']} active={Math.min(step, 3)} x={18} y={134} w={40} color={colors.orange} />
    </G>
  );
}

/* HILL STALL: stalled? brake on at once, clutch, neutral, restart. */
export function HillStall({ t }: VP) {
  const T = t % 9;
  const step = phaseOf(T, [1.8, 3.4, 5, 6.6, 9]);
  const hb = eseg(T, 1.0, 1.4);
  const roll = T < 1.2 ? eseg(T, 0.6, 1.2) * 4 : 4;
  const rpm = T < 0.6 ? 900 : T < 6.6 ? 0 : lerp(1400, 850, eseg(T, 6.6, 7.6));
  const blink = Math.floor(t * 3) % 2 === 0;
  return (
    <G>
      <Hill>
        <MiniCar x={74 - roll} y={126} s={1.1} />
        {blink && T > 1.4 && (
          <G>
            <Circle cx={74 - roll + 2} cy={104} r={3} fill={colors.gold} />
            <Circle cx={74 - roll + 70} cy={104} r={3} fill={colors.gold} />
          </G>
        )}
      </Hill>
      <Handbrake x={22} y={18} on={hb} />
      <Dial cx={176} cy={30} r={20} v={rv(rpm)} bands={TACH_BANDS} />
      <Lbl x={110} y={20} text={step === 0 ? 'STALLED? BRAKE ON' : step === 4 ? 'RUNNING · REBUILD' : 'HOLD · RESET'} color={step === 4 ? colors.green : colors.gold} size={8} />
      <Steps labels={['Brake', 'Clutch', 'N', 'Start']} active={Math.min(step, 4)} x={18} y={134} w={40} color={colors.orange} />
    </G>
  );
}

export const drivingVisuals = {
  pedals: Pedals,
  startEngine: StartEngine,
  bitePoint: BitePoint,
  stall: Stall,
  revLaunch: RevLaunch,
  shiftGate: ShiftGate,
  rideClutch: RideClutch,
  hillRollback: HillRollback,
  hillStart: HillStart,
  hillStall: HillStall,
};
