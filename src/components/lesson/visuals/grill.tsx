import { Circle, G, Path, Rect } from 'react-native-svg';
import { colors } from '@/src/theme';
import {
  Arrow,
  Check,
  Cross,
  Dial,
  GrillBody,
  Lbl,
  OUT,
  ST,
  STEEL,
  Steak,
  Steps,
  Thermo,
  type VP,
  WOOD,
  clamp,
  eseg,
  lerp,
  lerpColor,
  phaseOf,
  seg,
} from './kit';

/* TWO-ZONE: sear over direct heat, slide to indirect to finish. */
export function TwoZone({ t }: VP) {
  const T = t % 7;
  const move = eseg(T, 3, 4);
  const sear = seg(T, 0.3, 3);
  const x = lerp(64, 136, move) - eseg(T, 6.4, 7) * 72;
  return (
    <G>
      <GrillBody t={t} />
      <Path d="M100 50 V128" stroke={colors.textMute} strokeWidth={1.5} strokeDasharray="3 3" />
      <Steak x={x} y={81} sear={sear} />
      {T > 4 && T < 6.4 && [0, 1, 2].map((i) => {
        const k = (t * 0.7 + i / 3) % 1;
        return <Path key={i} d={`M${120 + i * 16} ${118 - k * 10} q-10 -20 0 -40`} stroke={`rgba(255,201,60,${0.7 - k * 0.6})`} strokeWidth={2} fill="none" />;
      })}
      {T > 3 && T < 4.2 && <Arrow x1={78} y1={64} x2={122} y2={64} color={colors.gold} />}
      <Lbl x={62} y={20} text="DIRECT" color={colors.orange} size={9} />
      <Lbl x={62} y={36} text="sear" size={7} />
      <Lbl x={138} y={20} text="INDIRECT" color={colors.blue} size={9} />
      <Lbl x={138} y={36} text="finish" size={7} />
    </G>
  );
}

/* LID: down = oven (heat circulates), up = broiler (heat escapes). */
export function LidOven({ t }: VP) {
  const T = t % 8;
  const open = eseg(T, 0, 0.6) * (1 - eseg(T, 3.6, 4.2)) + eseg(T, 7.4, 8);
  const closed = 1 - open;
  const ang = open * 55;
  return (
    <G>
      <GrillBody t={t} zones={false} />
      <Steak x={100} y={81} sear={0.4} w={50} h={16} />
      <G transform={`rotate(${ang} 172 88)`}>
        <Path d="M28 88 Q30 34 100 32 Q170 34 172 88 Z" fill="#3C4A57" {...ST} />
        <Path d="M90 32 h20 v-6 h-20 Z" fill={OUT} />
        <Circle cx={60} cy={60} r={3} fill={OUT} />
      </G>
      {closed > 0.9 &&
        [0, 1, 2, 3, 4, 5].map((i) => {
          const a = t * 2 + (i / 6) * Math.PI * 2;
          const cx = 100 + Math.cos(a) * 52;
          const cy = 72 + Math.sin(a) * 14;
          return <Circle key={i} cx={cx} cy={cy} r={3} fill={colors.orange} opacity={0.85} />;
        })}
      {open > 0.9 &&
        [0, 1, 2].map((i) => {
          const k = (t * 0.8 + i / 3) % 1;
          return <Path key={i} d={`M${70 + i * 30} ${70 - k * 50} q-6 -8 0 -16`} stroke={`rgba(255,122,26,${1 - k})`} strokeWidth={3} fill="none" strokeLinecap="round" />;
        })}
      <Lbl x={100} y={12} text={closed > 0.5 ? 'LID DOWN = OVEN' : 'LID UP = BROILER'} color={closed > 0.5 ? colors.orange : colors.gold} size={9} />
      <Lbl x={100} y={142} text={closed > 0.5 ? 'thick cuts' : 'thin, fast sears'} size={7} />
    </G>
  );
}

/* PREHEAT: grate heats, water drop dances and vanishes, brush cleans. */
export function Preheat({ t }: VP) {
  const T = t % 8;
  const heat = eseg(T, 0, 3.5);
  const dropOn = T > 3.6 && T < 5.4;
  const dk = seg(T, 3.6, 5.4);
  const brush = T > 5.6 && T < 7.6;
  const bx = 50 + ((Math.sin((T - 5.6) * 6) + 1) / 2) * 90;
  return (
    <G>
      <GrillBody t={t} zones={false} heat={heat} />
      <Path d="M26 88 H174" stroke={lerpColor('#B8C2CC', '#FF7A1A', heat)} strokeWidth={2.2} strokeDasharray="6 3" />
      {dropOn && (
        <G>
          <Circle cx={100 + Math.sin(dk * 30) * 6} cy={dk < 0.25 ? lerp(40, 83, dk * 4) : 83 - Math.abs(Math.sin(dk * 28)) * 6} r={4 * (1 - clamp((dk - 0.6) * 2.5))} fill={colors.blue} stroke={OUT} strokeWidth={1.2} />
          {dk > 0.5 && <Path d={`M100 ${76 - (dk - 0.5) * 40} q-4 -6 0 -12`} stroke="rgba(220,230,240,0.7)" strokeWidth={2.5} fill="none" />}
        </G>
      )}
      {brush && (
        <G transform={`translate(${bx} 0)`}>
          <Path d="M0 80 L30 40" stroke={OUT} strokeWidth={6} strokeLinecap="round" />
          <Path d="M0 80 L30 40" stroke={WOOD} strokeWidth={3} strokeLinecap="round" />
          <Rect x={-12} y={78} width={24} height={8} rx={2} fill={STEEL} {...ST} strokeWidth={1.5} />
        </G>
      )}
      <Thermo x={180} y={22} h={50} v={0.15 + heat * 0.8} />
      <Lbl x={70} y={16} text={T < 3.6 ? 'PREHEAT 10+ MIN' : T < 5.6 ? 'DROP DANCES = HOT' : 'BRUSH IT CLEAN'} color={colors.orange} size={8} />
    </G>
  );
}

/* DONENESS: probe in the centre, temp climbs through colour bands. */
const BANDS = [
  { a: 0.3, b: 0.42, color: '#D2463F', name: 'RARE', c: 49 },
  { a: 0.42, b: 0.55, color: '#E46A5C', name: 'MED-RARE', c: 54 },
  { a: 0.55, b: 0.66, color: '#E79A84', name: 'MEDIUM', c: 60 },
  { a: 0.66, b: 0.85, color: '#9C7A63', name: 'WELL', c: 70 },
];
export function Doneness({ t }: VP) {
  const T = t % 7;
  const v = 0.05 + eseg(T, 0.2, 5.5) * 0.8;
  const temp = Math.round(36 + v * 38.5);
  const band = BANDS.find((b) => v >= b.a && v < b.b);
  const inside = band ? band.color : v < 0.3 ? '#B23A3A' : '#8A6A55';
  return (
    <G>
      {/* steak cross-section */}
      <Rect x={14} y={60} width={96} height={46} rx={18} fill="#6E3A22" {...ST} />
      <Rect x={22} y={67} width={80} height={32} rx={13} fill={inside} />
      <Path d="M20 64 Q62 56 104 64" stroke="#F2E2C8" strokeWidth={3} fill="none" strokeLinecap="round" />
      {/* probe */}
      <Path d="M62 83 L62 30" stroke={OUT} strokeWidth={5} strokeLinecap="round" />
      <Path d="M62 83 L62 30" stroke={STEEL} strokeWidth={2.5} strokeLinecap="round" />
      <Rect x={50} y={14} width={24} height={18} rx={4} fill={colors.orange} {...ST} strokeWidth={2} />
      <Lbl x={62} y={23} text={`${temp}°`} bg="transparent" color={OUT} size={8} />
      <Lbl x={62} y={120} text="probe the centre" size={7} />
      <Dial cx={156} cy={68} r={36} v={v} bands={BANDS} />
      <Lbl x={156} y={124} text={band ? band.name : v < 0.3 ? 'RAW' : 'WELL+'} color={band ? band.color : colors.textDim} size={9} />
      {band?.name === 'MED-RARE' && <Lbl x={156} y={140} text="52-57°C" color={colors.gold} size={7} />}
    </G>
  );
}

/* CARRYOVER: off the heat at 52, keeps rising while it rests. */
export function Carryover({ t }: VP) {
  const T = t % 8;
  const rest = eseg(T, 1, 6);
  const temp = Math.round(lerp(52, 56, rest));
  const sweep = (t * 0.6) % 1;
  return (
    <G>
      <Rect x={20} y={96} width={110} height={16} rx={4} fill={WOOD} {...ST} />
      <Steak x={75} y={86} w={70} h={20} sear={0.9} />
      {[0, 1].map((i) => {
        const k = (sweep + i * 0.5) % 1;
        const inset = k * 26;
        return <Rect key={i} x={40 + inset} y={76 + inset * 0.3} width={70 - inset * 2} height={20 - inset * 0.6} rx={8} fill="none" stroke={`rgba(255,122,26,${1 - k})`} strokeWidth={2} />;
      })}
      <Thermo x={160} y={34} h={70} v={0.4 + rest * 0.35} />
      <Lbl x={160} y={22} text={`${temp}°C`} color={colors.orange} size={9} />
      <Lbl x={75} y={20} text={T < 1 ? 'OFF THE HEAT' : 'RESTING 5-10 MIN'} color={colors.gold} size={9} />
      <Lbl x={75} y={40} text="heat moves inward" size={7} />
      {rest > 0.95 && <Lbl x={160} y={132} text="+4° carryover" color={colors.green} size={7} />}
    </G>
  );
}

/* FLIP: stuck before the crust sets, releases cleanly after. */
export function FlipRelease({ t }: VP) {
  const T = t % 8;
  const early = T < 3.6;
  const lt = early ? seg(T, 0.8, 2.6) : seg(T, 4.6, 6.2);
  const lift = early ? Math.sin(lt * Math.PI) * 6 : eseg(T, 4.6, 5.6) * 30 * (1 - eseg(T, 6.6, 7.4));
  const flip = early ? 0 : eseg(T, 5.4, 6.4) * 180;
  const sear = early ? 0.25 : 0.95;
  return (
    <G>
      <GrillBody t={t} zones={false} />
      <G transform={`rotate(${flip} 100 ${81 - lift})`}>
        <Steak x={100} y={81 - lift} w={56} h={16} sear={sear} />
      </G>
      {early && lift > 1 && [0, 1, 2].map((i) => <Path key={i} d={`M${82 + i * 18} ${89 - lift} L${82 + i * 18} 88`} stroke="#C9564A" strokeWidth={2.5} />)}
      {/* tongs */}
      <G transform={`translate(0 ${-lift})`}>
        <Path d="M128 80 L180 46 M128 84 L180 50" stroke={OUT} strokeWidth={5} strokeLinecap="round" />
        <Path d="M128 80 L180 46 M128 84 L180 50" stroke={STEEL} strokeWidth={2.5} strokeLinecap="round" />
      </G>
      {early ? <Cross x={40} y={40} r={10} on={T > 1.4} /> : <Check x={40} y={40} r={10} on={T > 5.2} />}
      <Lbl x={100} y={16} text={early ? 'STICKS = NOT READY' : 'RELEASES = FLIP'} color={early ? colors.red : colors.green} size={9} />
      <Lbl x={100} y={142} text="one or two flips" size={7} />
    </G>
  );
}

/* FLARE CAUSE: fat drips onto coals and ignites. */
export function FlareCause({ t }: VP) {
  const T = t % 5;
  const flare = clamp(Math.sin(seg(T, 1, 4.6) * Math.PI) * 1.4);
  return (
    <G>
      <GrillBody t={t} zones={false} flare={flare} />
      <Steak x={84} y={81} w={64} h={18} sear={0.4} />
      {[0, 1, 2].map((i) => {
        const k = (t * 1.3 + i / 3) % 1;
        return <Path key={i} d={`M${68 + i * 16} ${92 + k * 20} q-2.5 4 0 6 q2.5 -2 0 -6`} fill={colors.gold} stroke={OUT} strokeWidth={1} opacity={1 - k * 0.5} />;
      })}
      <Lbl x={150} y={50} text="FAT DRIPS" color={colors.gold} size={8} />
      <Arrow x1={150} y1={58} x2={124} y2={96} color={colors.gold} w={2} />
      <Lbl x={100} y={14} text={flare > 0.5 ? 'FUEL HITS FIRE = FLARE' : 'FAT IS THE FUEL'} color={flare > 0.5 ? colors.red : colors.text} size={9} />
    </G>
  );
}

/* FLARE MOVE: flames jump, steak slides to the cool side, lid down. */
export function FlareMove({ t }: VP) {
  const T = t % 8;
  const flare = eseg(T, 0.4, 1) * (1 - eseg(T, 4, 5.5));
  const move = eseg(T, 1.6, 2.6) * (1 - eseg(T, 7.2, 8));
  const lid = eseg(T, 3, 3.6) * (1 - eseg(T, 6.4, 7));
  return (
    <G>
      <GrillBody t={t} flare={flare * 1.3} />
      <Steak x={lerp(64, 136, move)} y={81} sear={0.6} />
      <G transform={`rotate(${(1 - lid) * 75} 172 88)`} opacity={lid > 0.02 ? 1 : 0}>
        <Path d="M28 88 Q30 34 100 32 Q170 34 172 88 Z" fill="#3C4A57" {...ST} />
      </G>
      {T > 1.6 && T < 2.8 && <Arrow x1={76} y1={60} x2={124} y2={60} color={colors.blue} />}
      <Steps labels={['Move', 'Lid', 'Wait']} active={phaseOf(T, [3, 4.4, 8])} x={36} y={132} w={40} color={colors.blue} />
      <Lbl x={100} y={12} text="NEVER WATER ON GREASE" color={colors.red} size={8} />
    </G>
  );
}

/* PREVENTION: trim the fat cap, empty the tray, brush the grate. */
export function GrillClean({ t }: VP) {
  const T = t % 9;
  const step = phaseOf(T, [3, 6, 9]);
  const trim = eseg(T, 0.6, 2);
  const tray = eseg(T, 3.4, 4.6) * (1 - eseg(T, 5.4, 6));
  const bx = 60 + ((Math.sin((T - 6) * 6) + 1) / 2) * 80;
  return (
    <G>
      {step === 0 && (
        <G>
          <Rect x={30} y={86} width={140} height={14} rx={4} fill={WOOD} {...ST} />
          <Rect x={50} y={64} width={90} height={22} rx={9} fill="#C9564A" {...ST} />
          <G transform={`translate(${trim * 20} ${trim * 12}) rotate(${trim * 20} 140 64)`}>
            <Rect x={52} y={60} width={86} height={8} rx={4} fill="#F2E2C8" {...ST} strokeWidth={2} />
          </G>
          <G transform={`translate(${lerp(40, 150, trim)} 0)`}>
            <Path d="M0 56 L-6 30 L4 30 Z" fill={STEEL} {...ST} strokeWidth={2} />
            <Rect x={-6} y={18} width={10} height={12} rx={2} fill={OUT} />
          </G>
          <Lbl x={100} y={124} text="TRIM THICK FAT" color={colors.gold} size={9} />
        </G>
      )}
      {step === 1 && (
        <G>
          <GrillBody t={t} zones={false} heat={0.3} />
          <G transform={`translate(${tray * 50} 0)`}>
            <Rect x={74} y={136} width={52} height={8} rx={2} fill={STEEL} {...ST} strokeWidth={2} />
            <Rect x={78} y={137} width={44} height={4} fill="#5A3A1A" opacity={1 - tray} />
          </G>
          <Lbl x={100} y={20} text="EMPTY THE GREASE TRAY" color={colors.gold} size={9} />
        </G>
      )}
      {step === 2 && (
        <G>
          <GrillBody t={t} zones={false} />
          <G transform={`translate(${bx} 0)`}>
            <Path d="M0 82 L30 44" stroke={OUT} strokeWidth={6} strokeLinecap="round" />
            <Path d="M0 82 L30 44" stroke={WOOD} strokeWidth={3} strokeLinecap="round" />
            <Rect x={-12} y={80} width={24} height={8} rx={2} fill={STEEL} {...ST} strokeWidth={1.5} />
          </G>
          <Lbl x={100} y={20} text="BRUSH AFTER EVERY COOK" color={colors.gold} size={9} />
        </G>
      )}
    </G>
  );
}

export const grillVisuals = {
  twoZone: TwoZone,
  lidOven: LidOven,
  preheat: Preheat,
  doneness: Doneness,
  carryover: Carryover,
  flipRelease: FlipRelease,
  flareCause: FlareCause,
  flareMove: FlareMove,
  grillClean: GrillClean,
};
