import type { ComponentType } from 'react';
import { Circle, G, Line, Path, Rect } from 'react-native-svg';
import { colors } from '@/src/theme';
import { AMBER, BLUE_I, DashSymbol, GREEN_I, RED } from '@/src/games/dash/art';
import { Arrow, Check, Cross, DARK, Dial, Lbl, MiniCar, OUT, ST, STEEL, SpinArrow, Steps, Txt, type VP, clamp, eseg, phaseOf, seg } from './kit';

const UNLIT = '#2B333B';
const RUB = '#2A2F35';
const blinkOn = (t: number, hz = 2.6) => Math.floor(t * hz) % 2 === 0;

/* ================================================================== cc-1 */

/* TORQUE: thread by hand, snug in a star, lower, then torque wrench to spec. */
function CcTorqueSpec({ t }: VP) {
  const T = t % 9;
  const step = phaseOf(T, [2.2, 4.4, 6.6, 9]);
  const click = step === 3 && T > 7.6 && T < 8.2;
  const order = [0, 2, 4, 1, 3];
  const k = step === 1 ? Math.floor(seg(T, 2.2, 4.2) * 5) : step >= 2 ? 5 : 0;
  return (
    <G>
      <Circle cx={60} cy={80} r={46} fill={DARK} {...ST} />
      <Circle cx={60} cy={80} r={25} fill={STEEL} {...ST} />
      {[0, 1, 2, 3, 4].map((i) => {
        const a = ((i * 72 - 90) * Math.PI) / 180;
        const n = order.indexOf(i);
        const on = n < k;
        return (
          <G key={i}>
            <Circle cx={60 + Math.cos(a) * 15} cy={80 + Math.sin(a) * 15} r={4.5} fill={on ? colors.gold : OUT} stroke={OUT} strokeWidth={1.5} />
            {step === 1 && on && <Txt x={60 + Math.cos(a) * 34} y={83 + Math.sin(a) * 34} text={String(n + 1)} size={9} color={colors.gold} />}
          </G>
        );
      })}
      {step === 0 && <SpinArrow cx={60} cy={65} r={10} from={-150} sweep={200} color={colors.green} />}
      {step === 2 && <Arrow x1={60} y1={18} x2={60} y2={34} color={colors.blue} />}
      {step === 3 && (
        <G transform={`rotate(${-20 + eseg(T, 6.6, 7.6) * 20} 60 65)`}>
          <Path d="M60 65 L150 50" stroke={OUT} strokeWidth={8} strokeLinecap="round" />
          <Path d="M60 65 L150 50" stroke={STEEL} strokeWidth={4.5} strokeLinecap="round" />
          <Rect x={118} y={48} width={18} height={9} rx={2} fill={colors.gold} stroke={OUT} strokeWidth={1.2} transform="rotate(-9 127 52)" />
        </G>
      )}
      {click && <Lbl x={150} y={34} text="CLICK" color={colors.gold} size={9} />}
      <Lbl x={150} y={92} text={['thread by hand', 'snug in a star', 'lower to ground', 'torque to spec'][step]} color={colors.gold} size={8} />
      <Lbl x={150} y={112} text="often 80-100 ft-lb" size={7} />
      <Lbl x={150} y={130} text="re-check after ~50 mi" size={7} />
      <Steps labels={['Hand', 'Star', 'Lower', 'Torque']} active={step} x={4} y={4} w={44} color={colors.blue} />
    </G>
  );
}

/* DONUT SPARE: 60 psi, 50 mph max, short distance. */
function CcDonutSpare({ t }: VP) {
  const T = t % 7;
  const v = (eseg(T, 0.4, 2) * 60) / 80;
  return (
    <G>
      <Circle cx={52} cy={80} r={40} fill={RUB} {...ST} />
      <Circle cx={52} cy={80} r={26} fill="#E8E2D6" {...ST} />
      <Circle cx={52} cy={80} r={7} fill={STEEL} stroke={OUT} strokeWidth={1.5} />
      <Lbl x={52} y={28} text="TEMPORARY SPARE" color={colors.gold} size={7} />
      <Dial cx={146} cy={50} r={26} v={v} bands={[{ a: 0.7, b: 0.8, color: colors.green }]} value={`${Math.round(v * 80)}`} label="PSI" ticks={8} />
      <Rect x={112} y={96} width={70} height={30} rx={6} fill="#F2EEE8" {...ST} strokeWidth={2} />
      <Txt x={147} y={109} text="MAX" size={7} color={OUT} />
      <Txt x={147} y={121} text="50 MPH" size={9} color={OUT} />
      <Lbl x={52} y={136} text="often 60 psi" size={7.5} />
      <Lbl x={147} y={142} text="~50-70 miles, fix the flat" size={6.5} />
    </G>
  );
}

/* ================================================================== cc-2 */

/* POP THE HOOD: lever inside, safety latch at the nose, prop rod in its slot. */
function CcHoodPop({ t }: VP) {
  const T = t % 9;
  const step = phaseOf(T, [2.5, 5, 7, 9]);
  const lift = step >= 2 ? eseg(T, 5, 6.5) : step === 1 ? 0.06 : 0;
  const rod = step >= 3 ? eseg(T, 7, 8) : 0;
  return (
    <G>
      {step === 0 ? (
        <G>
          <Rect x={20} y={40} width={110} height={70} rx={10} fill="#2E3944" {...ST} />
          <Txt x={75} y={58} text="driver footwell" size={7} color={colors.textDim} />
          <G transform={`rotate(${-eseg(T, 0.6, 1.6) * 25} 60 90)`}>
            <Rect x={56} y={80} width={34} height={12} rx={4} fill={colors.gold} {...ST} strokeWidth={1.8} />
          </G>
          <Arrow x1={110} y1={86} x2={140} y2={86} color={colors.gold} />
          <Lbl x={160} y={60} text="1 PULL LEVER" color={colors.gold} size={8} />
          <Lbl x={160} y={110} text="hood pops up" size={7} />
        </G>
      ) : (
        <G>
          <Rect x={10} y={110} width={180} height={18} fill="#3A444E" />
          <Path d={`M30 110 L170 110`} stroke={OUT} strokeWidth={2} />
          <G transform={`rotate(${-lift * 42} 170 104)`}>
            <Path d="M24 104 L172 104 L172 98 L28 96 Z" fill={colors.blue} {...ST} />
          </G>
          {step === 1 && (
            <G>
              <Path d={`M40 108 l${eseg(T, 2.8, 3.8) * 14} 0`} stroke={colors.gold} strokeWidth={4} strokeLinecap="round" />
              <Lbl x={60} y={70} text="2 SLIDE SAFETY LATCH" color={colors.gold} size={8} />
              <Lbl x={60} y={84} text="under the hood's nose" size={6.5} />
            </G>
          )}
          {step >= 2 && <Lbl x={70} y={22} text={step === 2 ? '3 LIFT' : '4 PROP ROD IN SLOT'} color={colors.gold} size={8} />}
          {step >= 3 && (
            <G>
              <Path d={`M120 108 L${120 - 4 + rod * -26} ${108 - rod * 50}`} stroke={OUT} strokeWidth={5} strokeLinecap="round" />
              <Path d={`M120 108 L${120 - 4 + rod * -26} ${108 - rod * 50}`} stroke={STEEL} strokeWidth={2.5} strokeLinecap="round" />
              {rod > 0.95 && <Check x={78} y={54} r={7} />}
            </G>
          )}
        </G>
      )}
      <Steps labels={['Lever', 'Latch', 'Lift', 'Prop']} active={step} x={6} y={4} w={44} color={colors.blue} />
    </G>
  );
}

/* TOP UP OIL: a little at a time into the filler, wait, re-check. Never past MAX. */
function CcOilTopUp({ t }: VP) {
  const T = t % 9;
  const step = phaseOf(T, [3, 5, 9]);
  const lvl = step === 0 ? -0.35 + eseg(T, 0.8, 2.8) * 0.4 : step === 1 ? 0.05 : 0.05 + eseg(T, 5.6, 7.2) * 0.55;
  const pour = step === 0 || (step === 2 && T > 5.4 && T < 7.2);
  const x = (v: number) => 30 + (v + 0.5) * 70;
  return (
    <G>
      {/* filler cap with oil can */}
      <Rect x={18} y={20} width={60} height={46} rx={8} fill="#2E3944" {...ST} />
      <Circle cx={48} cy={43} r={15} fill={colors.gold} {...ST} strokeWidth={2} />
      <DashSymbol id="oil" x={48} y={43} s={0.8} color={OUT} />
      <G transform={`rotate(${pour ? -50 : -10} 110 30)`}>
        <Rect x={96} y={14} width={24} height={34} rx={4} fill="#2E6FB8" {...ST} strokeWidth={2} />
        <Rect x={102} y={8} width={10} height={7} fill={colors.gold} stroke={OUT} strokeWidth={1.2} />
      </G>
      {pour && <Path d="M78 40 q-12 0 -22 4" stroke="#C9922A" strokeWidth={3} fill="none" />}
      {/* dipstick read */}
      <Rect x={20} y={100} width={160} height={8} rx={4} fill={STEEL} {...ST} strokeWidth={2} />
      <Rect x={22} y={101.5} width={Math.max(0, x(lvl) - 22)} height={5} rx={2.5} fill="#C9922A" />
      <Path d={`M${x(0)} 94 v20 M${x(1)} 94 v20`} stroke={OUT} strokeWidth={2} />
      <Txt x={x(0)} y={90} text="MIN" size={7} color={colors.textDim} />
      <Txt x={x(1)} y={90} text="MAX" size={7} color={colors.textDim} />
      <Lbl x={100} y={130} text={['pour a little', 'wait 1-2 min', 'recheck, stop at MAX'][step]} color={colors.gold} size={8} />
      <Lbl x={152} y={74} text="MIN→MAX ≈ 1 qt" size={7} />
      <Cross x={x(1.25)} y={120} r={6} on={step === 2} />
      <Txt x={x(1.25)} y={145} text="overfill" size={6.5} color={colors.red} />
    </G>
  );
}

/* ================================================================== cc-3 */

/* CHARGE & CRANK: donor runs a few minutes, crank in short bursts, clicking = bad contact. */
function CcJumpCrank({ t }: VP) {
  const T = t % 10;
  const step = phaseOf(T, [3.5, 7, 10]);
  const charge = step === 0 ? eseg(T, 0.3, 3.3) : 1;
  return (
    <G>
      <Rect x={14} y={30} width={60} height={42} rx={4} fill="#3C4A57" {...ST} />
      <Rect x={20} y={56} width={48 * charge} height={8} rx={3} fill={colors.green} />
      <Txt x={44} y={48} text="DEAD" size={7} />
      <Rect x={126} y={30} width={60} height={42} rx={4} fill={colors.blue} {...ST} />
      <Txt x={156} y={48} text="DONOR" size={7} />
      <Path d="M74 40 Q100 20 126 40" stroke={colors.red} strokeWidth={3} fill="none" />
      <Path d="M74 62 Q100 82 126 62" stroke="#4A4F55" strokeWidth={3} fill="none" />
      {step === 0 && (
        <G>
          {[0, 1, 2].map((i) => {
            const k = (t * 1.2 + i / 3) % 1;
            return <Circle key={i} cx={190 - k * 4} cy={80 - k * 16} r={2 + k * 3} fill={`rgba(160,170,180,${0.6 - k * 0.6})`} />;
          })}
          <Lbl x={100} y={100} text="donor runs 3-5 min" color={colors.gold} size={8} />
        </G>
      )}
      {step === 1 && (
        <G>
          <Rect x={70} y={92} width={60} height={12} rx={6} fill="#1B2229" stroke="#3C4A57" strokeWidth={1.5} />
          <Rect x={72} y={94} width={56 * Math.min(1, seg(T, 3.6, 5.6) / 0.8)} height={8} rx={4} fill={seg(T, 3.6, 5.6) > 0.8 ? colors.red : colors.gold} />
          <Lbl x={100} y={118} text="crank ≤ 5-10 s, rest, retry" color={colors.gold} size={7.5} />
        </G>
      )}
      {step === 2 && (
        <G>
          <Lbl x={100} y={98} text="click-click, no crank?" color={colors.red} size={8} />
          <Path d={`M74 40 l${Math.sin(t * 20) * 2} -4`} stroke={colors.gold} strokeWidth={3} />
          <Lbl x={100} y={118} text="wiggle clamps to bite" size={7.5} />
        </G>
      )}
      <Steps labels={['Charge', 'Crank', 'Clicks']} active={step} x={20} y={4} w={52} color={colors.blue} />
      <Lbl x={100} y={140} text="then remove 4-3-2-1" size={7} />
    </G>
  );
}

/* NO-GO: cracked, leaking, bulging or frozen battery: never jump it. */
function CcJumpNoGo({ t }: VP) {
  const T = t % 8;
  const i = phaseOf(T, [2, 4, 6, 8]);
  const labels = ['CRACKED CASE', 'LEAKING ACID', 'BULGING SIDES', 'FROZEN SOLID'];
  return (
    <G>
      <Rect x={50} y={40} width={i === 2 ? 104 : 100} height={62} rx={i === 2 ? 14 : 5} fill="#3C4A57" {...ST} />
      <Rect x={62} y={32} width={14} height={8} fill={colors.red} stroke={OUT} strokeWidth={1.5} />
      <Rect x={126} y={32} width={14} height={8} fill={OUT} stroke={OUT} strokeWidth={1.5} />
      {i === 0 && <Path d="M90 40 l8 18 l-6 10 l10 16 l-4 18" stroke={OUT} strokeWidth={2.5} fill="none" />}
      {i === 1 && [0, 1, 2].map((k) => <Circle key={k} cx={80 + k * 22} cy={106 + ((t * 18 + k * 7) % 20)} r={3} fill="#D8E86A" />)}
      {i === 3 && <Path d="M56 50 l10 6 m6 -6 l8 8 m40 -8 l8 6 m-70 30 l10 -6 m50 6 l10 -8" stroke="#BFE3FF" strokeWidth={2.5} />}
      <Cross x={160} y={36} r={10} />
      <Lbl x={100} y={18} text={labels[i]} color={colors.red} size={9} />
      <Lbl x={100} y={126} text="do not jump: it can burst" color={colors.gold} size={8} />
      <Lbl x={100} y={142} text="call a tow, replace it" size={7} />
    </G>
  );
}

/* ================================================================== cc-4 */

/* COLORS: red stop, amber soon, green/blue info. */
function CcDashColors({ t }: VP) {
  const T = t % 6;
  const hi = phaseOf(T, [2, 4, 6]);
  const col = [
    { x: 36, label: 'RED', sub: 'stop safely', c: RED },
    { x: 100, label: 'AMBER', sub: 'book a check', c: AMBER },
    { x: 164, label: 'GREEN/BLUE', sub: 'just info', c: GREEN_I },
  ];
  return (
    <G>
      <Rect x={6} y={24} width={188} height={70} rx={14} fill="#06080A" stroke="#2E3944" strokeWidth={2} />
      <DashSymbol id="oil" x={24} y={58} s={1.1} color={hi === 0 ? RED : UNLIT} />
      <DashSymbol id="temp" x={50} y={58} s={1.1} color={hi === 0 ? RED : UNLIT} />
      <DashSymbol id="cel" x={88} y={58} s={1.1} color={hi === 1 ? AMBER : UNLIT} />
      <DashSymbol id="tpms" x={114} y={58} s={1.1} color={hi === 1 ? AMBER : UNLIT} />
      <DashSymbol id="low" x={152} y={58} s={1.1} color={hi === 2 ? GREEN_I : UNLIT} />
      <DashSymbol id="high" x={178} y={58} s={1.1} color={hi === 2 ? BLUE_I : UNLIT} />
      {col.map((c, i) => (
        <G key={c.label} opacity={i === hi ? 1 : 0.45}>
          <Lbl x={c.x} y={110} text={c.label} color={c.c} size={8} />
          <Lbl x={c.x} y={128} text={c.sub} size={7} />
        </G>
      ))}
      <Lbl x={100} y={12} text="COLOR = URGENCY" color={colors.text} size={8} />
    </G>
  );
}

/* RED: the never-ignore four. */
function CcRedLights({ t }: VP) {
  const T = t % 8;
  const hi = phaseOf(T, [2, 4, 6, 8]);
  const items = [
    { id: 'oil' as const, a: 'OIL PRESSURE', b: 'engine off now' },
    { id: 'temp' as const, a: 'OVERHEATING', b: 'stop, let it cool' },
    { id: 'batt' as const, a: 'NOT CHARGING', b: 'cut electrics, shop' },
    { id: 'brake' as const, a: 'BRAKE (!)', b: 'park brake? else stop' },
  ];
  return (
    <G>
      {items.map((it, i) => {
        const x = 8 + (i % 2) * 96;
        const y = 10 + Math.floor(i / 2) * 68;
        const on = i === hi;
        return (
          <G key={it.id}>
            <Rect x={x} y={y} width={88} height={60} rx={10} fill="#06080A" stroke={on ? RED : '#2E3944'} strokeWidth={2} />
            <DashSymbol id={it.id} x={x + 44} y={y + 20} s={1.2} color={on ? RED : '#5A2A28'} />
            <Txt x={x + 44} y={y + 44} text={it.a} size={7.5} color={on ? colors.text : colors.textDim} />
            <Txt x={x + 44} y={y + 55} text={it.b} size={6.5} color={on ? colors.gold : colors.textMute} />
          </G>
        );
      })}
    </G>
  );
}

/* AMBER: check soon. */
function CcAmberLights({ t }: VP) {
  const T = t % 10;
  const hi = phaseOf(T, [2, 4, 6, 8, 10]);
  const items = [
    { id: 'cel' as const, b: 'scan soon', c: AMBER },
    { id: 'abs' as const, b: 'no anti-lock', c: AMBER },
    { id: 'tpms' as const, b: 'tire low', c: AMBER },
    { id: 'fuel' as const, b: 'fill up', c: AMBER },
    { id: 'airbag' as const, b: 'may not fire', c: RED },
  ];
  return (
    <G>
      {items.map((it, i) => {
        const x = 6 + (i % 3) * 64;
        const y = 8 + Math.floor(i / 3) * 62;
        const on = i === hi;
        return (
          <G key={it.id} transform={i >= 3 ? 'translate(32 0)' : undefined}>
            <Rect x={x} y={y} width={58} height={54} rx={10} fill="#06080A" stroke={on ? it.c : '#2E3944'} strokeWidth={2} />
            <DashSymbol id={it.id} x={x + 29} y={y + 20} s={1.1} color={on ? it.c : '#4A3A1A'} />
            <Txt x={x + 29} y={y + 46} text={it.b} size={6.8} color={on ? colors.gold : colors.textMute} />
          </G>
        );
      })}
      <Lbl x={100} y={138} text={hi === 4 ? 'airbag: drivable, fix soon' : hi === 2 ? 'pulling or thumping? stop now' : 'carry on, book a check'} color={colors.text} size={7} />
    </G>
  );
}

/* FLASHING CEL: steady = book it, flashing = misfire, catalytic converter cooks. */
function CcFlashCel({ t }: VP) {
  const on = blinkOn(t, 3);
  const heat = clamp((t % 6) / 5);
  return (
    <G>
      <Rect x={8} y={20} width={84} height={64} rx={12} fill="#06080A" stroke="#2E3944" strokeWidth={2} />
      <DashSymbol id="cel" x={50} y={46} s={1.5} color={AMBER} />
      <Txt x={50} y={76} text="STEADY" size={8} color={colors.textDim} />
      <Rect x={108} y={20} width={84} height={64} rx={12} fill="#06080A" stroke={on ? AMBER : '#2E3944'} strokeWidth={2} />
      <DashSymbol id="cel" x={150} y={46} s={1.5} color={on ? AMBER : UNLIT} />
      <Txt x={150} y={76} text="FLASHING" size={8} color={AMBER} />
      <Lbl x={50} y={98} text="book a scan" size={7.5} />
      <Lbl x={150} y={98} text="ease off, pull over" color={colors.red} size={7.5} />
      {/* catalytic converter heating up */}
      <Rect x={118} y={112} width={64} height={18} rx={9} fill={`rgb(${Math.round(80 + heat * 175)},${Math.round(80 - heat * 40)},40)`} {...ST} strokeWidth={2} />
      <Path d="M100 121 h18 M182 121 h12" stroke={OUT} strokeWidth={4} />
      <Txt x={150} y={144} text="unburnt fuel cooks the cat" size={6.5} color={colors.textDim} />
      <Txt x={50} y={124} text="severe misfire =" size={7} color={colors.textDim} />
      <Txt x={50} y={136} text="flashing" size={7} color={colors.textDim} />
    </G>
  );
}

/* PULL OVER: signal, shoulder, stop, hazards, engine off. */
function CcPullOver({ t }: VP) {
  const T = t % 10;
  const step = phaseOf(T, [1.6, 3.8, 5.8, 7.6, 10]);
  const lane = eseg(T, 1.6, 3.6);
  const y = step <= 2 ? 120 - (T * 14) % 20 : 0;
  void y;
  const cx = 78 + lane * 62;
  const carY = 92 - Math.min(1, T / 5.8) * 30;
  const blink = blinkOn(t, 3);
  const scroll = step >= 3 ? 0 : (t * 70) % 30;
  return (
    <G>
      <Rect x={30} y={18} width={120} height={132} fill="#3A4046" />
      <Rect x={124} y={18} width={52} height={132} fill="#50565C" />
      <Line x1={124} y1={18} x2={124} y2={150} stroke="#EEF1F3" strokeWidth={2} />
      {[0, 1, 2, 3, 4, 5].map((k) => (
        <Rect key={k} x={68} y={18 + k * 30 - 30 + scroll} width={3} height={14} fill="#F2C230" />
      ))}
      <G transform={`translate(${cx} ${carY})`}>
        <Rect x={-11} y={-19} width={22} height={38} rx={6} fill={colors.blue} {...ST} strokeWidth={2} />
        <Rect x={-8} y={-12} width={16} height={8} rx={2} fill="#9ED4F5" />
        {((step >= 1 && step <= 2 && blink) || (step >= 3 && blink)) && (
          <G>
            <Circle cx={10} cy={-17} r={3.5} fill={AMBER} />
            <Circle cx={10} cy={17} r={3.5} fill={AMBER} />
            {step >= 3 && <Circle cx={-10} cy={-17} r={3.5} fill={AMBER} />}
            {step >= 3 && <Circle cx={-10} cy={17} r={3.5} fill={AMBER} />}
          </G>
        )}
      </G>
      {step === 4 && <Lbl x={150} y={60} text="ENGINE OFF" color={colors.green} size={8} />}
      <Lbl x={100} y={142} text={['signal right', 'ease onto shoulder', 'brake to a stop', 'hazards on', 'engine off (oil, temp)'][step]} color={colors.gold} size={8} />
      <Steps labels={['Sig', 'Over', 'Stop', 'Haz', 'Off']} active={step} x={2} y={2} w={36} color={colors.blue} />
    </G>
  );
}

/* OVERHEAT: needle climbs, A/C off + heater full hot, stop, never open the cap. */
function CcOverheat({ t }: VP) {
  const T = t % 10;
  const step = phaseOf(T, [3, 6, 10]);
  const v = step === 0 ? 0.45 + eseg(T, 0, 3) * 0.45 : step === 1 ? 0.9 - eseg(T, 3.5, 6) * 0.1 : 0.8 - eseg(T, 6, 10) * 0.3;
  return (
    <G>
      <Dial cx={44} cy={56} r={30} v={v} bands={[{ a: 0.82, b: 1, color: colors.red }]} label="TEMP" ticks={4} />
      <Txt x={22} y={86} text="C" size={7} color={colors.blue} />
      <Txt x={66} y={86} text="H" size={7} color={colors.red} />
      <DashSymbol id="temp" x={44} y={118} s={1} color={v > 0.82 ? RED : UNLIT} />
      {step >= 1 && (
        <G>
          <Rect x={92} y={24} width={44} height={24} rx={6} fill="#1E252C" stroke="#3A4652" strokeWidth={2} />
          <Txt x={114} y={40} text="A/C" size={9} color={colors.textDim} />
          <Cross x={136} y={24} r={6} />
          <Rect x={146} y={24} width={48} height={24} rx={6} fill="#4A2E2E" stroke={colors.red} strokeWidth={2} />
          <Txt x={170} y={40} text="HEAT MAX" size={7.5} color="#FF9A8A" />
          <Check x={194} y={24} r={6} />
          <Lbl x={143} y={64} text="heater pulls heat out" size={7} />
        </G>
      )}
      {step >= 2 && (
        <G>
          <Rect x={104} y={84} width={30} height={34} rx={6} fill="rgba(200,220,235,0.18)" {...ST} strokeWidth={2} />
          <Rect x={110} y={76} width={18} height={8} rx={2} fill={DARK} stroke={OUT} strokeWidth={1.5} />
          {[0, 1].map((i) => {
            const k = (t * 0.9 + i / 2) % 1;
            return <Path key={i} d={`M${116 + i * 6} ${74 - k * 14} q-3 -3 0 -6`} stroke={`rgba(230,235,240,${1 - k})`} strokeWidth={2} fill="none" />;
          })}
          <Cross x={136} y={80} r={7} />
          <Lbl x={160} y={104} text="never open hot" color={colors.red} size={7} />
          <Lbl x={140} y={134} text="engine off · wait 30+ min" color={colors.gold} size={7} />
        </G>
      )}
      <Steps labels={['Climb', 'Heat', 'Stop']} active={step} x={84} y={2} w={36} color={colors.red} />
    </G>
  );
}

/* BEAMS: low beams dusk/rain/fog, high beams on empty roads, dip for oncoming. */
function CcBeams({ t }: VP) {
  const T = t % 10;
  const step = phaseOf(T, [3.4, 7, 10]);
  const onc = step === 1 ? 200 - eseg(T, 3.4, 6.6) * 70 : 260;
  const dipped = step === 1 && onc < 175;
  const high = step === 0 || (step === 1 && !dipped);
  const fog = step === 2;
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill="#070B12" />
      <Rect x={0} y={96} width={200} height={54} fill="#1A1D20" />
      <Path d={`M38 88 L${high ? 196 : 112} ${high ? 70 : 92} L${high ? 196 : 112} ${high ? 104 : 104} Z`} fill="#FFF3C4" opacity={fog && high ? 0.6 : 0.28} />
      <MiniCar x={6} y={104} s={0.6} color={colors.blue} />
      {step === 1 && (
        <G transform={`translate(${onc} 104) scale(-1 1)`}>
          <MiniCar x={0} y={0} s={0.6} color="#6B7885" />
          <Circle cx={39} cy={-13} r={2.5} fill="#FFFBEA" />
        </G>
      )}
      {fog && <Rect x={0} y={20} width={200} height={110} fill="#D8DEE3" opacity={0.55} />}
      <DashSymbol id={high ? 'high' : 'low'} x={22} y={22} s={1.1} color={high ? BLUE_I : GREEN_I} />
      <Lbl x={118} y={18} text={step === 0 ? 'EMPTY DARK ROAD: HIGH' : step === 1 ? (dipped ? 'DIPPED IN TIME' : 'CAR AHEAD: DIP') : 'FOG: LOW BEAMS ONLY'} color={step === 2 ? colors.red : colors.gold} size={7.5} />
      <Lbl x={100} y={124} text={step === 2 ? 'high beams bounce back' : 'dip within 500 ft oncoming'} size={7} />
      <Lbl x={100} y={140} text={step === 2 ? 'low beams from dusk, rain, fog' : '300 ft when following'} size={7} />
      {fog && <Cross x={22} y={46} r={6} />}
    </G>
  );
}

/* WIPERS: speed matches the rain; wipers on = lights on; hazards are for stopped cars. */
function CcWipers({ t }: VP) {
  const T = t % 9;
  const lvl = phaseOf(T, [3, 6, 9]);
  const per = [3, 1.2, 0.7][lvl];
  const local = (t % per) / per;
  const sweep = lvl === 0 ? Math.min(1, ((t % per) / 1) * 1) : local;
  const a = -8 - 140 * Math.sin(Math.PI * Math.min(1, sweep));
  const drops = [8, 18, 34][lvl];
  return (
    <G>
      <Path d="M14 20 Q100 4 186 20 L176 112 Q100 120 24 112 Z" fill="#33414E" {...ST} />
      {Array.from({ length: drops }, (_, i) => {
        const x = 30 + ((i * 47) % 140);
        const y = 22 + ((i * 29 + t * 90) % 86);
        return <Line key={i} x1={x} y1={y} x2={x - 2} y2={y + 7} stroke="#BFD6EA" strokeWidth={1.4} opacity={0.75} />;
      })}
      {[46, 112].map((px) => (
        <G key={px} transform={`rotate(${a} ${px} 110)`}>
          <Line x1={px} y1={110} x2={px + 74} y2={110} stroke={OUT} strokeWidth={4} strokeLinecap="round" />
        </G>
      ))}
      <Lbl x={100} y={130} text={['DRIZZLE → INT', 'RAIN → LO', 'DOWNPOUR → HI, SLOW DOWN'][lvl]} color={colors.gold} size={8} />
      <G>
        <DashSymbol id="low" x={170} y={140} s={0.7} color={GREEN_I} />
        <Txt x={92} y={144} text="wipers on = lights on" size={7} color={colors.textDim} />
      </G>
      <Lbl x={100} y={12} text="hazards: only when stopped" size={6.5} color={colors.text} />
    </G>
  );
}

/* ================================================================== cc-5 */

/* TREAD GAUGE: pin to the groove floor, read 32nds. */
function CcTreadGauge({ t }: VP) {
  const T = t % 9;
  const step = phaseOf(T, [3, 6, 9]);
  const depth = [10, 4, 2][step];
  const u = 4.2;
  const top = 50;
  const dip = eseg(T % 3, 0.3, 1.2);
  const col = [colors.green, colors.gold, colors.red][step];
  return (
    <G>
      {/* cross-section: blocks and grooves */}
      {[0, 1, 2].map((i) => (
        <Rect key={i} x={14 + i * 46} y={top} width={34} height={60} fill={RUB} {...ST} strokeWidth={2} />
      ))}
      <Rect x={10} y={top + depth * u} width={140} height={60 - depth * u} fill={RUB} />
      <Rect x={10} y={top + 10 * u + 4} width={140} height={18} fill="#4A3A2A" />
      <Txt x={80} y={top + 10 * u + 16} text="tire casing" size={6.5} color={colors.textDim} />
      {/* gauge in the middle groove */}
      <G transform={`translate(${14 + 34 + 6} ${top - 2})`}>
        <Rect x={-14} y={-4} width={28} height={5} rx={1.5} fill={STEEL} stroke={OUT} strokeWidth={1.4} />
        <Rect x={-4} y={-34} width={8} height={30} rx={2} fill="#E8C33A" stroke={OUT} strokeWidth={1.5} />
        <Rect x={-1} y={0} width={2} height={depth * u * dip} fill={STEEL} stroke={OUT} strokeWidth={0.8} />
      </G>
      <Lbl x={170} y={46} text={`${depth}/32"`} color={col} size={11} />
      <Lbl x={170} y={66} text={['new tire', 'replace soon', 'legal minimum'][step]} color={col} size={7.5} />
      <Lbl x={100} y={132} text="measure outer, center, inner" size={7} />
      <Lbl x={100} y={146} text="lowest groove decides" size={7} color={colors.gold} />
      <Lbl x={80} y={14} text="TREAD DEPTH GAUGE" color={colors.text} size={8} />
    </G>
  );
}

/* PENNY & QUARTER: head down; whole head visible = too shallow. */
function CcPennyTest({ t }: VP) {
  const T = t % 8;
  const step = phaseOf(T, [4, 8]);
  const coin = step === 0 ? 'penny' : 'quarter';
  const crown = step === 0 ? 2 : 4;
  const u = 6;
  const depth = (T % 4) < 2 ? crown + 3 : crown - 0.2;
  const edge = 120;
  const r = step === 0 ? 40 : 46;
  const headTop = edge - crown * u;
  const rub = edge - depth * u;
  const visible = rub >= headTop;
  return (
    <G>
      <Circle cx={66} cy={edge - r} r={r} fill={coin === 'penny' ? '#C2703A' : '#C9CED3'} {...ST} />
      <Path d={`M54 ${headTop - 26} Q50 ${headTop - 4} 66 ${headTop} Q82 ${headTop - 3} 80 ${headTop - 24} Q72 ${headTop - 32} 54 ${headTop - 26} Z`} fill={coin === 'penny' ? '#8E4A20' : '#8A929A'} stroke={OUT} strokeWidth={1.2} />
      <Rect x={10} y={rub} width={112} height={edge - rub + 10} fill={RUB} opacity={0.95} />
      <Line x1={10} y1={rub} x2={122} y2={rub} stroke="#6A727A" strokeWidth={2} />
      <Lbl x={160} y={20} text={coin === 'penny' ? 'PENNY' : 'QUARTER'} color={colors.gold} size={9} />
      <Lbl x={160} y={38} text="head down" size={7} />
      <Lbl x={160} y={66} text={visible ? 'whole head shows' : 'crown hidden'} color={visible ? colors.red : colors.green} size={7.5} />
      <Lbl x={160} y={84} text={visible ? (step === 0 ? '≤ 2/32": illegal' : '< 4/32": replace') : 'enough tread'} color={visible ? colors.red : colors.green} size={7.5} />
      <Lbl x={100} y={142} text="flush wear bars = 2/32 too" size={7} />
    </G>
  );
}

/* WEAR PATTERNS: tread profiles. */
function CcWearPatterns({ t }: VP) {
  const T = t % 12;
  const hi = phaseOf(T, [3, 6, 9, 12]);
  const items = [
    { name: 'CENTER', cause: 'overinflated', prof: (x: number) => 2 + 8 * Math.exp(-((x - 0.5) ** 2) / 0.04) },
    { name: 'BOTH EDGES', cause: 'underinflated', prof: (x: number) => 2 + 8 * (Math.exp(-(x ** 2) / 0.02) + Math.exp(-((x - 1) ** 2) / 0.02)) },
    { name: 'ONE EDGE', cause: 'alignment', prof: (x: number) => 1 + 11 * Math.max(0, 0.7 - x) ** 1.6 },
    { name: 'CUPPING', cause: 'shocks/struts', prof: (x: number) => 2 + 6 * Math.max(0, Math.sin(x * 18)) },
  ];
  return (
    <G>
      {items.map((it, i) => {
        const x0 = 6 + (i % 2) * 98;
        const y0 = 8 + Math.floor(i / 2) * 70;
        const on = i === hi;
        const pts = Array.from({ length: 21 }, (_, k) => {
          const f = k / 20;
          return `${x0 + 8 + f * 74},${y0 + 10 + Math.min(1.7 * it.prof(f), 22)}`;
        });
        return (
          <G key={it.name} opacity={on ? 1 : 0.5}>
            <Rect x={x0} y={y0} width={90} height={62} rx={10} fill="#1B2229" stroke={on ? colors.gold : '#2E3944'} strokeWidth={2} />
            <Path d={`M${x0 + 8},${y0 + 36} L${pts.join(' L')} L${x0 + 82},${y0 + 36} Z`} fill="#4A525B" stroke={OUT} strokeWidth={1.5} />
            <Path d={`M${x0 + 8},${y0 + 10} L${x0 + 82},${y0 + 10}`} stroke={colors.textDim} strokeWidth={1} strokeDasharray="3 3" />
            <Txt x={x0 + 45} y={y0 + 46} text={it.name} size={7.5} color={on ? colors.text : colors.textDim} />
            <Txt x={x0 + 45} y={y0 + 57} text={it.cause} size={7} color={on ? colors.gold : colors.textMute} />
          </G>
        );
      })}
    </G>
  );
}

/* PAD CHECK: look through the spokes at the caliper; replace near 3 mm. */
function CcPadCheck({ t }: VP) {
  const T = t % 8;
  const a = eseg(T, 0, 2) * 54 - 18;
  const pad = T < 5 ? 10 : 3;
  return (
    <G>
      <Circle cx={60} cy={80} r={56} fill={RUB} {...ST} />
      <Circle cx={60} cy={80} r={40} fill="#A9B3BC" {...ST} strokeWidth={2} />
      <Rect x={84} y={64} width={16} height={32} rx={5} fill="#C8302C" stroke={OUT} strokeWidth={1.8} />
      <G transform={`rotate(${a} 60 80)`}>
        {[0, 1, 2, 3, 4].map((i) => (
          <Path key={i} d="M60 80 L104 74 L104 86 Z" fill="#C9D1D8" stroke={OUT} strokeWidth={1.8} transform={`rotate(${i * 72} 60 80)`} />
        ))}
        <Circle cx={60} cy={80} r={11} fill="#9AA4AE" stroke={OUT} strokeWidth={1.8} />
      </G>
      {/* magnifier */}
      <Rect x={118} y={20} width={76} height={92} rx={10} fill="#0B1117" stroke={colors.gold} strokeWidth={2} />
      <Rect x={128} y={34} width={6} height={56} fill="#5E666E" />
      <Rect x={134} y={38} width={pad * 4} height={48} fill="#8A6440" stroke={OUT} strokeWidth={1} />
      <Rect x={134 + pad * 4 + 1} y={34} width={50 - pad * 4} height={56} fill="#B8C2CC" />
      <Lbl x={156} y={102} text={`${pad} mm`} color={pad <= 3 ? colors.red : colors.green} size={9} />
      <Lbl x={156} y={126} text={pad <= 3 ? 'replace now' : 'new ≈ 10-12 mm'} color={pad <= 3 ? colors.red : colors.text} size={7} />
      <Lbl x={60} y={146} text="look through the spokes" size={7} />
    </G>
  );
}

/* NOISES: squeal = wear tab; grind = metal on metal; scrape after rain fades. */
function CcBrakeNoise({ t }: VP) {
  const T = t % 9;
  const hi = phaseOf(T, [3, 6, 9]);
  const rows = [
    { w: 'SQUEEE', a: 'wear tab on rotor', b: 'pads thin: book it', c: colors.gold },
    { w: 'GRRRIND', a: 'metal on metal', b: 'fix now, rotors too', c: colors.red },
    { w: 'scrrr…', a: 'rust after rain', b: 'fades in a few stops', c: '#9AA6B2' },
  ];
  return (
    <G>
      {rows.map((r, i) => {
        const y = 8 + i * 46;
        const on = i === hi;
        return (
          <G key={r.w} opacity={on ? 1 : 0.45}>
            <Rect x={6} y={y} width={188} height={40} rx={10} fill="#1B2229" stroke={on ? r.c : '#2E3944'} strokeWidth={2} />
            <Rect x={12} y={y + 8} width={64} height={24} rx={12} fill={r.c} stroke={OUT} strokeWidth={1.5} />
            <Txt x={44} y={y + 24} text={r.w} size={8.5} color={OUT} />
            {on && [0, 1, 2].map((k) => <Path key={k} d={`M${80 + k * 5} ${y + 12} q4 8 0 16`} stroke={r.c} strokeWidth={1.6} fill="none" opacity={((t * 3 + k) % 3) / 3} />)}
            <Txt x={140} y={y + 17} text={r.a} size={7.5} color={colors.text} />
            <Txt x={140} y={y + 31} text={r.b} size={7} color={on ? r.c : colors.textDim} />
          </G>
        );
      })}
    </G>
  );
}

/* ROTATION: forward cross, rearward cross, directional, staggered. */
function CcRotation({ t }: VP) {
  const T = t % 16;
  const hi = phaseOf(T, [4, 8, 12, 16]);
  const k = eseg(T % 4, 0.6, 2.4);
  const S = { FL: [70, 36], FR: [130, 36], RL: [70, 112], RR: [130, 112] } as Record<string, [number, number]>;
  const pats: Record<string, string>[] = [
    { FL: 'RL', FR: 'RR', RL: 'FR', RR: 'FL' },
    { FL: 'RR', FR: 'RL', RL: 'FL', RR: 'FR' },
    { FL: 'RL', FR: 'RR', RL: 'FL', RR: 'FR' },
    { FL: 'FR', FR: 'FL', RL: 'RR', RR: 'RL' },
  ];
  const title = ['FWD: FORWARD CROSS', 'RWD / AWD: REARWARD CROSS', 'DIRECTIONAL: FRONT ↔ BACK', 'STAGGERED: SIDE ↔ SIDE'][hi];
  const sub = ['fronts straight back, rears cross up', 'rears straight up, fronts cross back', 'same side only (arrows)', 'different sizes stay on axle'][hi];
  return (
    <G>
      <Rect x={82} y={22} width={36} height={104} rx={12} fill={colors.blue} {...ST} strokeWidth={2} />
      {Object.keys(S).map((from) => {
        const to = pats[hi][from];
        const a = S[from];
        const b = S[to];
        const x = a[0] + (b[0] - a[0]) * k;
        const y = a[1] + (b[1] - a[1]) * k;
        const wide = hi === 3 && from[0] === 'R';
        return (
          <G key={from}>
            <Path d={`M${a[0]} ${a[1]} L${b[0]} ${b[1]}`} stroke={colors.gold} strokeWidth={1.6} strokeDasharray="3 3" opacity={0.7} />
            <Rect x={x - (wide ? 10 : 8)} y={y - 15} width={wide ? 20 : 16} height={30} rx={5} fill={RUB} stroke={OUT} strokeWidth={1.8} />
            {hi === 2 && <Path d={`M${x - 4} ${y - 4} l4 -5 l4 5`} stroke={colors.gold} strokeWidth={1.8} fill="none" />}
            <Txt x={x} y={y + 9} text={from} size={6} color="#F2EEE8" />
          </G>
        );
      })}
      <Lbl x={100} y={8} text={title} color={colors.gold} size={7} />
      <Lbl x={100} y={142} text={sub} size={6.8} />
      <Txt x={100} y={30} text="▲" size={7} color={OUT} />
    </G>
  );
}

/* BELTS & HOSES: look for cracks, glazing, fraying, bulges. Engine off. */
function CcBelts({ t }: VP) {
  const T = t % 8;
  const hi = phaseOf(T, [2.7, 5.4, 8]);
  return (
    <G>
      {[
        [50, 40, 16],
        [110, 34, 14],
        [150, 70, 12],
        [70, 96, 20],
      ].map(([x, y, r], i) => (
        <Circle key={i} cx={x} cy={y} r={r} fill={STEEL} {...ST} strokeWidth={2} />
      ))}
      <Path d="M36 46 Q32 20 52 24 L110 20 Q128 22 158 64 Q164 80 150 82 L88 110 Q60 120 50 100 Z" fill="none" stroke={OUT} strokeWidth={7} strokeLinejoin="round" />
      <Path d="M36 46 Q32 20 52 24 L110 20 Q128 22 158 64 Q164 80 150 82 L88 110 Q60 120 50 100 Z" fill="none" stroke="#2E3338" strokeWidth={4} strokeLinejoin="round" />
      {hi === 0 && <Path d="M74 22 l2 4 M80 21 l2 4 M86 21 l2 4" stroke={colors.red} strokeWidth={1.8} />}
      {hi === 1 && <Path d="M120 46 l10 14" stroke="#E8ECEF" strokeWidth={3} opacity={0.7} />}
      <Path d="M150 116 Q170 112 186 120" stroke={OUT} strokeWidth={9} fill="none" strokeLinecap="round" />
      <Path d="M150 116 Q170 112 186 120" stroke="#3A3F45" strokeWidth={6} fill="none" strokeLinecap="round" />
      {hi === 2 && <Circle cx={168} cy={115} r={7} fill="#3A3F45" stroke={colors.red} strokeWidth={2} />}
      <Lbl x={100} y={138} text={['CRACKED RIBS: REPLACE', 'SHINY GLAZE: SLIPS, SQUEALS', 'SOFT OR BULGING HOSE'][hi]} color={colors.gold} size={7.5} />
      <Lbl x={160} y={14} text="engine off, cool" size={6.5} />
    </G>
  );
}

/** Extra lesson visuals. Key = the `visual` id used on a LessonSlide. */
export const carExtraVisuals: Record<string, ComponentType<VP>> = {
  ccTorqueSpec: CcTorqueSpec,
  ccDonutSpare: CcDonutSpare,
  ccHoodPop: CcHoodPop,
  ccOilTopUp: CcOilTopUp,
  ccJumpCrank: CcJumpCrank,
  ccJumpNoGo: CcJumpNoGo,
  ccDashColors: CcDashColors,
  ccRedLights: CcRedLights,
  ccAmberLights: CcAmberLights,
  ccFlashCel: CcFlashCel,
  ccPullOver: CcPullOver,
  ccOverheat: CcOverheat,
  ccBeams: CcBeams,
  ccWipers: CcWipers,
  ccTreadGauge: CcTreadGauge,
  ccPennyTest: CcPennyTest,
  ccWearPatterns: CcWearPatterns,
  ccPadCheck: CcPadCheck,
  ccBrakeNoise: CcBrakeNoise,
  ccRotation: CcRotation,
  ccBelts: CcBelts,
};
