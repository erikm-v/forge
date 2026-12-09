import { Circle, G, Path, Rect } from 'react-native-svg';
import { colors } from '@/src/theme';
import {
  Arrow,
  Check,
  Cross,
  DARK,
  Dial,
  Flame,
  Ground,
  Lbl,
  MiniCar,
  OUT,
  type P,
  ST,
  STEEL,
  SpinArrow,
  Steps,
  Txt,
  type VP,
  eseg,
  phaseOf,
  seg,
  trimPts,
  spline,
  toD,
} from './kit';

function WheelFace({ cx, cy, r, rot = 0, lugHi = -1, labels }: { cx: number; cy: number; r: number; rot?: number; lugHi?: number; labels?: (string | null)[] }) {
  const lugs = [0, 1, 2, 3, 4].map((i) => {
    const a = ((i * 72 - 90 + rot) * Math.PI) / 180;
    return [cx + Math.cos(a) * r * 0.36, cy + Math.sin(a) * r * 0.36] as P;
  });
  return (
    <G>
      <Circle cx={cx} cy={cy} r={r} fill={DARK} {...ST} />
      <Circle cx={cx} cy={cy} r={r * 0.68} fill="#3A424B" {...ST} />
      <Circle cx={cx} cy={cy} r={r * 0.52} fill={STEEL} {...ST} />
      <Circle cx={cx} cy={cy} r={r * 0.14} fill="#8A99A8" stroke={OUT} strokeWidth={1.5} />
      {lugs.map((p, i) => (
        <G key={i}>
          <Circle cx={p[0]} cy={p[1]} r={r * 0.085} fill={i === lugHi ? colors.gold : OUT} stroke={OUT} strokeWidth={1.5} />
          {labels?.[i] ? (
            <G>
              <Circle cx={cx + (p[0] - cx) * 1.95} cy={cy + (p[1] - cy) * 1.95} r={7} fill={colors.gold} {...ST} strokeWidth={1.5} />
              <Txt x={cx + (p[0] - cx) * 1.95} y={cy + (p[1] - cy) * 1.95 + 3} text={labels[i]!} color={OUT} size={8} />
            </G>
          ) : null}
        </G>
      ))}
    </G>
  );
}

/* CRACK LUGS: chock diagonal, lefty-loosey half a turn with the tire on the ground. */
export function CrackLugs({ t }: VP) {
  const T = t % 4;
  const turn = eseg(T, 0.6, 2.2) * (1 - eseg(T, 3.4, 4));
  const ang = -turn * 45;
  const lug: P = [62, 56];
  return (
    <G>
      <Ground y={128} />
      <WheelFace cx={62} cy={82} r={46} />
      <G transform={`rotate(${ang} ${lug[0]} ${lug[1]})`}>
        <Path d={`M${lug[0]} ${lug[1]} L${lug[0] + 56} ${lug[1] - 4}`} stroke={OUT} strokeWidth={9} strokeLinecap="round" />
        <Path d={`M${lug[0]} ${lug[1]} L${lug[0] + 56} ${lug[1] - 4}`} stroke={STEEL} strokeWidth={5} strokeLinecap="round" />
        <Circle cx={lug[0]} cy={lug[1]} r={7} fill={STEEL} {...ST} />
      </G>
      <SpinArrow cx={lug[0]} cy={lug[1]} r={22} from={-30} sweep={-110} color={colors.gold} />
      <Lbl x={62} y={10} text="LEFTY-LOOSEY" color={colors.gold} size={8} />
      <Lbl x={62} y={140} text="tire still on ground" size={7} />
      {/* top-down inset: chock opposite the flat */}
      <Rect x={134} y={34} width={52} height={88} rx={12} fill={colors.blue} {...ST} />
      <Rect x={142} y={50} width={36} height={20} rx={4} fill="#9ED4F5" stroke={OUT} strokeWidth={1.5} />
      {[
        [130, 48, true],
        [182, 48, false],
        [130, 98, false],
        [182, 98, false],
      ].map(([x, y, flat], i) => (
        <Rect key={i} x={(x as number) - 5} y={y as number} width={10} height={18} rx={3} fill={flat ? colors.red : DARK} stroke={OUT} strokeWidth={1.5} />
      ))}
      {T > 0.3 && <Path d="M186 120 l10 0 l-10 -8 Z" fill={colors.gold} stroke={OUT} strokeWidth={1.5} />}
      <Lbl x={160} y={20} text="FRONT" size={6.5} />
      <Lbl x={160} y={136} text="chock diagonal" color={colors.gold} size={6.5} />
    </G>
  );
}

/* JACK + STAR: lift at the jack point, then tighten 1-3-5-2-4. */
export function JackStar({ t }: VP) {
  const T = t % 11;
  const step = T < 4 ? 0 : 1;
  if (step === 0) {
    const lift = eseg(T, 0.8, 2.8);
    const y = 126 - lift * 10;
    const jh = 144 - y;
    return (
      <G>
        <Ground y={128} />
        <MiniCar x={8} y={y} s={2} color={colors.blue} />
        {/* scissor jack under the pinch weld */}
        <Rect x={78} y={124} width={24} height={4} fill={STEEL} stroke={OUT} strokeWidth={1.5} />
        <Path d={`M90 ${128 - jh} L80 ${128 - jh / 2} L90 124 L100 ${128 - jh / 2} Z`} fill="none" stroke={OUT} strokeWidth={4} />
        <Path d={`M90 ${128 - jh} L80 ${128 - jh / 2} L90 124 L100 ${128 - jh / 2} Z`} fill="none" stroke={colors.gold} strokeWidth={2} />
        <Lbl x={56} y={22} text="JACK POINT ONLY" color={colors.gold} size={8} />
        <Arrow x1={64} y1={30} x2={88} y2={104 - lift * 10} color={colors.gold} w={2} />
        {lift > 0.9 && <Lbl x={150} y={140} text="spare-height clear" size={7} />}
        <Steps labels={['Jack', 'Star']} active={0} x={128} y={8} w={32} color={colors.blue} />
      </G>
    );
  }
  const order = [0, 2, 4, 1, 3];
  const k = seg(T, 4.5, 9.5) * 5;
  const done = Math.floor(k);
  const labels: (string | null)[] = [null, null, null, null, null];
  for (let i = 0; i < Math.min(5, done + 1); i++) labels[order[i]] = String(i + 1);
  const pos = (i: number): P => {
    const a = ((i * 72 - 90) * Math.PI) / 180;
    return [80 + Math.cos(a) * 17.3, 78 + Math.sin(a) * 17.3];
  };
  const starPts: P[] = order.slice(0, Math.min(5, done + 1)).map(pos);
  return (
    <G>
      <WheelFace cx={80} cy={78} r={48} lugHi={order[Math.min(4, done)]} labels={labels} />
      {starPts.length > 1 && <Path d={toD(starPts)} stroke={colors.gold} strokeWidth={2} fill="none" strokeDasharray="3 2" />}
      <Lbl x={160} y={60} text="STAR PATTERN" color={colors.gold} size={8} />
      <Lbl x={160} y={80} text="1 · 3 · 5 · 2 · 4" size={8} />
      <Lbl x={160} y={104} text="snug, lower, torque" size={6.5} />
      <Steps labels={['Jack', 'Star']} active={1} x={128} y={8} w={32} color={colors.blue} />
    </G>
  );
}

/* PRESSURE: gauge reads the door-sticker number, not the sidewall max. */
export function TirePressure({ t }: VP) {
  const T = t % 7;
  const v = (eseg(T, 0.4, 2.4) * 35) / 60;
  const psi = Math.round(v * 60);
  return (
    <G>
      {/* tire sidewall + rim, valve stem */}
      <Circle cx={-10} cy={110} r={80} fill={DARK} {...ST} />
      <Circle cx={-10} cy={110} r={54} fill={STEEL} {...ST} />
      <G transform="translate(36 66) rotate(45)">
        <Txt x={0} y={0} text="MAX 51 PSI" size={7} color={colors.textDim} />
      </G>
      <Rect x={40} y={84} width={7} height={12} rx={2} fill={OUT} transform="rotate(-20 43 90)" />
      <Dial cx={110} cy={56} r={28} v={v} bands={[{ a: 0.55, b: 0.62, color: colors.green }]} value={`${psi}`} label="PSI" ticks={6} />
      <Path d="M96 78 Q70 96 47 88" stroke={OUT} strokeWidth={5} fill="none" strokeLinecap="round" />
      {/* door sticker */}
      <Rect x={146} y={18} width={48} height={40} rx={5} fill="#F2EEE8" {...ST} strokeWidth={2} />
      <Txt x={170} y={32} text="DOOR" size={7} color={OUT} />
      <Txt x={170} y={48} text="35 PSI" size={9} color={OUT} />
      <Check x={190} y={18} r={7} on={T > 2.6} />
      <Cross x={58} y={52} r={7} on={T > 3.2} />
      <Lbl x={170} y={86} text="MEASURE COLD" color={colors.blue} size={7} />
      <Lbl x={150} y={124} text="check spare too" size={7} />
    </G>
  );
}

/* DIPSTICK: pull, wipe, dip, read between MIN and MAX; colour check. */
export function Dipstick({ t }: VP) {
  const T = t % 10;
  const step = phaseOf(T, [1.5, 3, 4.5, 6.5, 10]);
  const film = step === 0 ? 1 : step === 1 ? 1 - eseg(T, 1.6, 2.8) : step === 2 ? 0 : step >= 3 ? eseg(T, 4.5, 5) * 0.62 : 0;
  const slide = step === 2 ? Math.sin(seg(T, 3, 4.5) * Math.PI) * 60 : 0;
  const colorIdx = step === 4 ? phaseOf(T, [7.6, 8.8, 10]) : 0;
  const oilColors = ['#C9922A', '#3A2A1A', '#D8C8A8'];
  const sx = 20 - slide;
  return (
    <G>
      <Rect x={sx} y={70} width={160} height={8} rx={4} fill={STEEL} {...ST} strokeWidth={2} />
      <Circle cx={sx + 164} cy={74} r={9} fill={colors.gold} {...ST} strokeWidth={2} />
      {film > 0 && <Rect x={sx + 2} y={71.5} width={110 * film} height={5} rx={2.5} fill={oilColors[colorIdx]} />}
      <Path d={`M${sx + 44} 64 v20 M${sx + 82} 64 v20`} stroke={OUT} strokeWidth={2} />
      <Txt x={sx + 44} y={60} text="MIN" size={7} color={colors.textDim} />
      <Txt x={sx + 82} y={60} text="MAX" size={7} color={colors.textDim} />
      {step === 1 && <Rect x={sx + 2 + 110 * film - 8} y={62} width={16} height={24} rx={4} fill="#F2EEE8" {...ST} strokeWidth={1.5} />}
      {step === 3 && <Check x={sx + 63} y={100} r={9} on={T > 5.2} />}
      {step === 4 && (
        <G>
          {colorIdx < 2 ? <Check x={100} y={110} r={9} /> : <Cross x={100} y={110} r={9} />}
          <Lbl x={100} y={132} text={['AMBER = FRESH', 'DARK = NORMAL', 'MILKY = GET IT CHECKED'][colorIdx]} color={colorIdx < 2 ? colors.green : colors.red} size={8} />
        </G>
      )}
      <Steps labels={['Pull', 'Wipe', 'Dip', 'Read', 'Look']} active={step} x={6} y={10} w={35} color={colors.blue} />
      <Lbl x={100} y={40} text="engine off · level ground" size={6.5} />
    </G>
  );
}

/* COOLANT: check the reservoir cold; never open a hot cap. */
export function Coolant({ t }: VP) {
  const T = t % 8;
  const hot = T > 4;
  const v = hot ? 0.15 + eseg(T, 4, 5) * 0.75 : 0.15;
  const wob = Math.sin(t * 3) * 1.5;
  return (
    <G>
      {/* reservoir */}
      <Rect x={20} y={34} width={64} height={84} rx={10} fill="rgba(200,220,235,0.18)" {...ST} />
      <Rect x={23} y={70 + wob} width={58} height={45 - wob} rx={7} fill="#E85A9A" opacity={0.85} />
      <Path d="M18 58 h10 M18 92 h10" stroke={OUT} strokeWidth={2} />
      <Txt x={34} y={56} text="MAX" size={6} color={colors.textDim} anchor="start" />
      <Txt x={34} y={100} text="MIN" size={6} color={colors.textDim} anchor="start" />
      <Rect x={40} y={24} width={24} height={10} rx={3} fill={DARK} {...ST} strokeWidth={2} />
      <Dial cx={146} cy={58} r={28} v={v} bands={[{ a: 0.75, b: 1, color: colors.red }]} label="ENGINE" ticks={4} />
      <Txt x={124} y={86} text="C" size={7} color={colors.blue} />
      <Txt x={168} y={86} text="H" size={7} color={colors.red} />
      {hot ? (
        <G>
          {[0, 1, 2].map((i) => {
            const k = (t * 0.9 + i / 3) % 1;
            return <Path key={i} d={`M${46 + i * 6} ${22 - k * 18} q-4 -4 0 -8`} stroke={`rgba(230,235,240,${1 - k})`} strokeWidth={2.5} fill="none" />;
          })}
          <Cross x={74} y={26} r={9} />
          <Lbl x={100} y={136} text="HOT CAP = NEVER OPEN" color={colors.red} size={8} />
        </G>
      ) : (
        <G>
          <Check x={74} y={26} r={9} on={T > 1} />
          <Lbl x={100} y={136} text="CHECK WHEN COLD" color={colors.blue} size={8} />
        </G>
      )}
    </G>
  );
}

/* BRAKE & WASHER: brake level falls as pads wear; washer just gets topped up. */
export function BrakeFluid({ t }: VP) {
  const T = t % 8;
  const wear = eseg(T, 0.5, 5);
  const level = 1 - wear * 0.6;
  const low = level < 0.55;
  const wash = T < 4 ? 1 - eseg(T, 0, 3.5) * 0.8 : 0.2 + eseg(T, 4.5, 6) * 0.8;
  return (
    <G>
      {/* brake reservoir */}
      <Rect x={14} y={30} width={50} height={60} rx={8} fill="rgba(200,220,235,0.18)" {...ST} />
      <Rect x={17} y={33 + (1 - level) * 54} width={44} height={54 * level} rx={5} fill="#D8B44A" />
      <Path d="M12 40 h8" stroke={OUT} strokeWidth={2} />
      <Txt x={22} y={43} text="MAX" size={6} color={colors.textDim} anchor="start" />
      {/* pad on rotor */}
      <Circle cx={39} cy={118} r={16} fill={STEEL} {...ST} strokeWidth={2} />
      <Rect x={58} y={106} width={4 + (1 - wear) * 10} height={24} rx={2} fill="#8A5A3A" {...ST} strokeWidth={1.5} />
      <Lbl x={39} y={18} text="BRAKE" color={colors.gold} size={8} />
      {low && <Lbl x={39} y={100} text="get it checked" color={colors.red} size={6.5} />}
      <Lbl x={92} y={140} text="pads wear → level drops" size={6.5} />
      {/* washer jug */}
      <Path d="M120 40 L176 40 L180 120 L116 120 Z" fill="rgba(200,220,235,0.18)" {...ST} />
      <Rect x={120} y={42 + (1 - wash) * 74} width={58} height={74 * wash} fill={colors.blue} opacity={0.8} />
      <Lbl x={148} y={18} text="WASHER" color={colors.blue} size={8} />
      {T > 4.5 && T < 6.2 && <Path d="M150 4 v30" stroke={colors.blue} strokeWidth={4} strokeDasharray="4 3" />}
      <Lbl x={148} y={132} text="top up anytime" size={6.5} />
    </G>
  );
}

/* JUMP SETUP: both cars off, close not touching, 12V both, no flames. */
export function JumpSetup({ t }: VP) {
  const T = t % 8;
  const step = phaseOf(T, [2, 4, 6, 8]);
  return (
    <G>
      <Ground y={112} />
      <MiniCar x={6} y={112} s={1.25} color={colors.blue} />
      <G transform="translate(194 0) scale(-1 1)">
        <MiniCar x={0} y={112} s={1.25} color="#6B7885" />
      </G>
      <Path d="M90 92 h20" stroke={colors.gold} strokeWidth={2} strokeDasharray="3 2" />
      <Lbl x={98} y={54} text="gap" size={6.5} />
      <Lbl x={44} y={30} text="DONOR" color={colors.blue} size={7} />
      <Lbl x={156} y={30} text="DEAD" color={colors.textDim} size={7} />
      {step >= 1 && <Lbl x={44} y={46} text="12V" color={colors.gold} size={8} />}
      {step >= 1 && <Lbl x={156} y={46} text="12V" color={colors.gold} size={8} />}
      <Lbl x={100} y={142} text="BOTH OFF · HANDBRAKES ON" color={colors.green} size={6.5} />
      {step >= 2 && (
        <G>
          <Path d="M14 124 q14 -8 28 0 q14 8 28 0" stroke={colors.red} strokeWidth={3} fill="none" />
          <Check x={80} y={124} r={6} />
        </G>
      )}
      {step >= 3 && (
        <G>
          <Flame x={150} y={130} s={0.4} t={t} />
          <Cross x={166} y={122} r={7} />
        </G>
      )}
      <Steps labels={['Off', '12V', 'Cables', 'Flame']} active={step} x={20} y={4} w={38} color={colors.blue} />
    </G>
  );
}

/* CLAMP ORDER: red dead+, red donor+, black donor-, black bare metal. Reverse to remove. */
const RED_CABLE = spline([[32, 56], [56, 22], [108, 22], [132, 56]], 10);
const BLK_CABLE = spline([[168, 56], [186, 100], [140, 136], [86, 136], [62, 122]], 10);

function Battery({ x, label, dead }: { x: number; label: string; dead?: boolean }) {
  return (
    <G>
      <Rect x={x} y={60} width={60} height={40} rx={4} fill={dead ? '#3C4A57' : colors.blue} {...ST} />
      <Rect x={x + 8} y={54} width={10} height={6} fill={colors.red} stroke={OUT} strokeWidth={1.5} />
      <Rect x={x + 42} y={54} width={10} height={6} fill={OUT} stroke={OUT} strokeWidth={1.5} />
      <Txt x={x + 13} y={76} text="+" size={11} color={colors.red} />
      <Txt x={x + 47} y={76} text="−" size={11} color={colors.text} />
      <Txt x={x + 30} y={93} text={label} size={7} color={colors.text} />
    </G>
  );
}

function Clamp({ p, color, n }: { p: P; color: string; n: number }) {
  return (
    <G>
      <Path d={`M${p[0] - 6} ${p[1] - 2} L${p[0]} ${p[1] - 10} L${p[0] + 6} ${p[1] - 2}`} fill={color} stroke={OUT} strokeWidth={1.8} strokeLinejoin="round" />
      <Circle cx={p[0] + 11} cy={p[1] - 14} r={6.5} fill={colors.gold} {...ST} strokeWidth={1.5} />
      <Txt x={p[0] + 11} y={p[1] - 11} text={String(n)} size={8} color={OUT} />
    </G>
  );
}

function Cable({ pts, k, color }: { pts: P[]; k: number; color: string }) {
  const part = trimPts(pts, k);
  if (part.length < 2) return null;
  return (
    <G>
      <Path d={toD(part)} stroke={OUT} strokeWidth={6} fill="none" strokeLinecap="round" />
      <Path d={toD(part)} stroke={color} strokeWidth={3} fill="none" strokeLinecap="round" />
    </G>
  );
}

function ClampScene({ t, reverse }: VP & { reverse?: boolean }) {
  const T = t % 9;
  // c = how many clamps are on (0..4), r1/r2 = cable draw progress
  let c: number;
  let red: number;
  let blk: number;
  if (!reverse) {
    c = T < 0.8 ? 0 : T < 2.4 ? 1 : T < 4 ? 2 : T < 5.6 ? 3 : 4;
    red = c >= 1 ? (c >= 2 ? 1 : eseg(T, 0.9, 2.3)) : 0;
    blk = c >= 3 ? (c >= 4 ? 1 : eseg(T, 4.1, 5.5)) : 0;
    if (T > 8.4) {
      c = 0;
      red = 0;
      blk = 0;
    }
  } else {
    c = T < 1.5 ? 4 : T < 3 ? 3 : T < 4.5 ? 2 : T < 6 ? 1 : 0;
    red = c >= 1 ? 1 : 0;
    blk = c >= 3 ? 1 : 0;
  }
  const on = (i: number) => (reverse ? c >= i : c >= i);
  const metal: P = [62, 122];
  const spark = !reverse && c === 4 && T < 6.6;
  return (
    <G>
      <Battery x={4} label="DEAD" dead />
      <Battery x={116} label="DONOR" />
      {/* bare metal bracket on the dead car */}
      <Rect x={50} y={118} width={26} height={10} rx={2} fill={STEEL} {...ST} strokeWidth={1.5} />
      <Txt x={22} y={140} text="bare metal" size={6.5} color={colors.textDim} anchor="start" />
      <Cable pts={RED_CABLE} k={red} color={colors.red} />
      <Cable pts={BLK_CABLE} k={blk} color="#4A4F55" />
      {on(1) && <Clamp p={[32, 56]} color={colors.red} n={1} />}
      {on(2) && <Clamp p={[132, 56]} color={colors.red} n={2} />}
      {on(3) && <Clamp p={[168, 56]} color={OUT} n={3} />}
      {on(4) && <Clamp p={metal} color={OUT} n={4} />}
      {spark && [0, 1, 2, 3].map((i) => <Path key={i} d={`M${metal[0]} ${metal[1]} l${Math.cos(i * 1.6 + t * 9) * 9} ${Math.sin(i * 1.6 + t * 9) * 9}`} stroke={colors.gold} strokeWidth={2} strokeLinecap="round" />)}
      {reverse && [0, 1].map((i) => {
        const k = (t * 0.8 + i / 2) % 1;
        return <Circle key={i} cx={190 - k * 4} cy={110 - k * 20} r={3 + k * 4} fill={`rgba(160,170,180,${0.6 - k * 0.6})`} />;
      })}
      <Lbl x={100} y={8} text={reverse ? 'REMOVE 4 → 3 → 2 → 1' : spark ? 'SPARK AWAY FROM BATTERY' : 'RED +, RED +, BLACK −, METAL'} color={reverse ? colors.gold : spark ? colors.gold : colors.text} size={7.5} />
    </G>
  );
}

export function ClampOrder({ t }: VP) {
  return <ClampScene t={t} />;
}
export function ClampRemove({ t }: VP) {
  return <ClampScene t={t} reverse />;
}

export const carVisuals = {
  crackLugs: CrackLugs,
  jackStar: JackStar,
  tirePressure: TirePressure,
  dipstick: Dipstick,
  coolant: Coolant,
  brakeFluid: BrakeFluid,
  jumpSetup: JumpSetup,
  clampOrder: ClampOrder,
  clampRemove: ClampRemove,
};

