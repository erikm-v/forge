import type { ComponentType, ReactNode } from 'react';
import { Circle, G, Path, Rect } from 'react-native-svg';
import { colors } from '@/src/theme';
import { Arrow, Check, Cross, DARK, Lbl, MiniCar, OUT, type P, Pedal, ST, STEEL, SpinArrow, Steps, Thermo, Txt, type VP, WOOD, WOOD_DARK, clamp, eseg, lerp, seg } from './kit';

/* ================================================================ driving */

const MAX_RPM = 7000;
/** rpm per mph in each gear of the in-game learner car (5-speed, 4.1 final, 0.3 m wheel). */
const RPM_PER_MPH = [0, 204, 120, 80.5, 60, 47.8];

/** Tacho matching the game: 0-7 x1000, red from 6000. Optional coloured bands and a blue target tick. */
function Tach({ cx, cy, r, rpm, bands = [], target, value }: { cx: number; cy: number; r: number; rpm: number; bands?: { a: number; b: number; color: string }[]; target?: number | null; value?: string }) {
  const ang = (v: number) => ((-210 + 240 * clamp(v / MAX_RPM)) * Math.PI) / 180;
  const pt = (v: number, rr: number): P => [cx + Math.cos(ang(v)) * rr, cy + Math.sin(ang(v)) * rr];
  const arc = (a: number, b: number, rr: number) => {
    const p = pt(a, rr);
    const q = pt(b, rr);
    const large = ((b - a) / MAX_RPM) * 240 > 180 ? 1 : 0;
    return `M${p[0].toFixed(1)} ${p[1].toFixed(1)} A${rr} ${rr} 0 ${large} 1 ${q[0].toFixed(1)} ${q[1].toFixed(1)}`;
  };
  const n = pt(rpm, r * 0.8);
  const tg = target ? [pt(target, r * 0.6), pt(target, r * 1.04)] : null;
  return (
    <G>
      <Circle cx={cx} cy={cy} r={r} fill="#10151A" {...ST} />
      <Path d={arc(6000, 7000, r * 0.86)} stroke={colors.red} strokeWidth={r * 0.13} fill="none" />
      {bands.map((b, i) => (
        <Path key={i} d={arc(b.a, b.b, r * 0.86)} stroke={b.color} strokeWidth={r * 0.13} fill="none" />
      ))}
      {Array.from({ length: 8 }, (_, i) => {
        const p = pt(i * 1000, r * 0.66);
        return <Txt key={i} x={p[0]} y={p[1] + r * 0.07} text={`${i}`} size={Math.max(5.5, r * 0.18)} color={i >= 6 ? colors.red : colors.textDim} />;
      })}
      {tg && <Path d={`M${tg[0][0]} ${tg[0][1]} L${tg[1][0]} ${tg[1][1]}`} stroke={colors.blue} strokeWidth={3.2} strokeLinecap="round" />}
      <Path d={`M${cx} ${cy} L${n[0]} ${n[1]}`} stroke={colors.orange} strokeWidth={2.6} strokeLinecap="round" />
      <Circle cx={cx} cy={cy} r={r * 0.1} fill={STEEL} stroke={OUT} strokeWidth={1.5} />
      {value ? <Txt x={cx} y={cy + r * 0.5} text={value} size={Math.max(6, r * 0.22)} /> : null}
    </G>
  );
}

/* md-2: where to shift up. Eco, normal and brisk bands, needle sawtooths through the gears. */
function MdShiftBands({ t }: VP) {
  const modes = [
    { name: 'ECO', at: 2300, color: colors.blue, text: 'eco: 2,000-2,500' },
    { name: 'NORMAL', at: 3000, color: colors.green, text: 'normal: 2,500-3,500' },
    { name: 'BRISK', at: 4200, color: colors.gold, text: 'brisk: 3,500-4,500+' },
  ];
  const T = t % 12;
  const m = modes[Math.floor(T / 4)];
  const lt = T % 4;
  // four gear pulls per 4 s: climb to shift point, drop by the ratio step
  const k = (lt % 1) / 1;
  const gear = Math.min(5, 1 + Math.floor(lt));
  const drop = m.at * (gear === 1 ? 0.45 : 0.68);
  const rpm = lerp(drop, m.at, eseg(k, 0, 0.85));
  return (
    <G>
      <Tach
        cx={62}
        cy={70}
        r={50}
        rpm={rpm}
        bands={[
          { a: 2000, b: 2500, color: colors.blue },
          { a: 2500, b: 3500, color: colors.green },
          { a: 3500, b: 4500, color: colors.gold },
        ]}
        value={`${gear}`}
      />
      <Lbl x={62} y={10} text="x1000 RPM" size={6.5} color={colors.textDim} />
      {modes.map((mm, i) => (
        <G key={mm.name}>
          <Rect x={122} y={28 + i * 26} width={72} height={20} rx={10} fill={mm === m ? mm.color : '#1B2229'} stroke={OUT} strokeWidth={1.5} />
          <Txt x={158} y={41 + i * 26} text={mm.text} size={6} color={mm === m ? OUT : colors.textDim} />
        </G>
      ))}
      <Lbl x={158} y={118} text={`${m.name}: SHIFT ~${m.at.toLocaleString('en-US')}`} color={m.color} size={7} />
      <Lbl x={100} y={142} text="below ~1,500 in a high gear = lugging" size={6.5} color={colors.textDim} />
    </G>
  );
}

function Slope({ g = 0.2 }: { g?: number }) {
  return <Path d={`M0 ${100 - 0} L200 ${100 + 200 * g} L200 150 L0 150 Z`} fill="#2E3944" />;
}

/* md-4: engine braking. Neutral + brakes cooks the brakes; a low gear shares the work. */
function MdEngineBrake({ t }: VP) {
  const T = t % 10;
  const inGear = T >= 5;
  const lt = T % 5;
  const g = 0.22;
  const x = lerp(10, 130, lt / 5);
  const y = 100 + x * g + 32 * g;
  const heat = inGear ? 0.25 + lt * 0.03 : clamp(0.25 + lt * 0.17);
  const rot = (Math.atan(g) * 180) / Math.PI;
  return (
    <G>
      <Slope g={g} />
      <MiniCar x={x} y={y} s={0.7} rot={rot} wheelRot={lt * 400} />
      {inGear && <Arrow x1={x + 4} y1={y - 26} x2={x - 18} y2={y - 31} color={colors.green} w={2.5} />}
      <Thermo x={180} y={22} h={60} v={heat} color={heat > 0.75 ? colors.red : heat > 0.5 ? colors.gold : colors.green} />
      <Txt x={180} y={14} text="BRAKES" size={6} color={colors.textDim} />
      {heat > 0.85 && <Lbl x={152} y={100} text="FADE!" color={colors.red} size={7} />}
      <Lbl x={70} y={12} text={inGear ? '3RD GEAR, OFF THE GAS' : 'NEUTRAL, BRAKES ONLY'} color={inGear ? colors.green : colors.red} size={7.5} />
      <Lbl x={70} y={28} text={inGear ? 'engine drag + light brakes' : 'brakes do all the work'} size={6.5} color={colors.textDim} />
      {inGear ? <Check x={150} y={52} r={9} on={lt > 2.5} /> : <Cross x={150} y={52} r={9} on={lt > 3.2} />}
    </G>
  );
}

/* md-4: which gear for which speed, with the revs each gear gives. */
function MdGearSpeeds({ t }: VP) {
  const ranges: [number, number][] = [
    [0, 10],
    [10, 25],
    [20, 35],
    [30, 50],
    [45, 70],
  ];
  const T = t % 10;
  const mph = Math.round(lerp(5, 68, eseg(T, 0.3, 8.5)));
  const sx = (v: number) => 30 + (v / 70) * 160;
  return (
    <G>
      <Lbl x={100} y={10} text={`${mph} MPH`} color={colors.gold} size={8} />
      {ranges.map(([a, b], i) => {
        const on = mph >= a && mph <= b;
        const rpm = Math.round((RPM_PER_MPH[i + 1] * mph) / 100) * 100;
        const y = 24 + i * 21;
        return (
          <G key={i}>
            <Txt x={14} y={y + 10} text={`${i + 1}`} size={9} color={on ? colors.green : colors.textDim} />
            <Rect x={sx(a)} y={y} width={sx(b) - sx(a)} height={14} rx={7} fill={on ? colors.green : '#2E3944'} stroke={OUT} strokeWidth={1.5} />
            <Txt x={(sx(a) + sx(b)) / 2} y={y + 10} text={i === 4 ? '45+' : `${a}-${b}`} size={6.5} color={on ? OUT : colors.textDim} />
            {on && <Lbl x={Math.min(176, sx(b) + 2)} y={y + 7} text={`${rpm}`} anchor={sx(b) > 150 ? 'end' : 'start'} size={6} color={rpm < 1500 ? colors.red : rpm > 3500 ? colors.gold : colors.green} />}
          </G>
        );
      })}
      <Path d={`M${sx(mph)} 20 V128`} stroke={colors.gold} strokeWidth={2} strokeDasharray="3 2" />
      <Lbl x={100} y={140} text="aim to cruise ~1,800-3,000 rpm" size={6.5} />
    </G>
  );
}

/* md-4: same road speed, lower gear = higher revs. The gap is what the blip fills. */
function MdRevGap({ t }: VP) {
  const T = t % 8;
  const lurch = T > 4.5 && T < 5.6;
  const eng = T < 2 ? 2400 : T < 4.5 ? lerp(2400, 1500, eseg(T, 2, 4.5)) : T < 5.6 ? lerp(1500, 3600, eseg(T, 4.5, 5)) : 3600;
  const shake = lurch ? Math.sin(t * 40) * 3 : 0;
  return (
    <G>
      <Tach cx={50} cy={58} r={36} rpm={2400} value="3rd" />
      <Tach cx={150} cy={58} r={36} rpm={3600} value="2nd" />
      <Lbl x={50} y={12} text="30 MPH IN 3RD" size={6.5} />
      <Lbl x={150} y={12} text="30 MPH IN 2ND" size={6.5} />
      <Arrow x1={88} y1={58} x2={112} y2={58} color={colors.blue} w={2.5} />
      <Lbl x={100} y={78} text="+1,200" color={colors.blue} size={6.5} />
      <G transform={`translate(${shake} 0)`}>
        <Path d="M0 138 H200" stroke="#2E3944" strokeWidth={4} />
        <MiniCar x={64} y={137} s={0.55} rot={lurch ? -4 : 0} />
      </G>
      <Lbl x={150} y={118} text={`no blip: engine ${Math.round(eng / 100) * 100}`} size={6.5} color={lurch ? colors.red : colors.textDim} />
      {lurch && <Lbl x={140} y={136} text="LURCH!" color={colors.red} size={8} />}
    </G>
  );
}

/* md-4: the four-step rev-matched downshift, with the blue target tick like the game. */
function MdRevMatch({ t }: VP) {
  const T = t % 9;
  const step = T < 1.5 ? 0 : T < 3 ? 1 : T < 5 ? 2 : 3;
  const clutch = step === 3 ? 1 - eseg(T, 5.4, 6.6) : eseg(T, 0.4, 1);
  const gas = step === 2 ? eseg(T, 3.1, 3.4) * (1 - eseg(T, 4.6, 5)) * 0.5 + (T > 4.6 && T < 5 ? 0.15 : 0) : 0;
  let rpm = 2400;
  if (T >= 0.8 && T < 3.1) rpm = lerp(2400, 1900, eseg(T, 0.8, 3.1));
  else if (T >= 3.1 && T < 3.8) rpm = lerp(1900, 3600, eseg(T, 3.1, 3.8));
  else if (T >= 3.8) rpm = 3600 + Math.sin(t * 6) * 40;
  const target = step >= 1 ? 3600 : null;
  const smooth = T > 6.6;
  return (
    <G>
      <Tach cx={58} cy={62} r={44} rpm={rpm} target={target} value={step >= 1 ? '2' : '3'} />
      {target && <Lbl x={58} y={10} text="BLUE = TARGET 3,600" color={colors.blue} size={6.5} />}
      <Pedal x={124} y={14} press={clutch} color={colors.orange} label="CLUTCH" />
      <Pedal x={166} y={14} press={gas} color={colors.green} label="GAS" />
      <Steps labels={['CLUTCH', '2ND', 'BLIP', 'UP']} active={step} x={6} y={118} w={44} />
      {smooth && <Lbl x={145} y={104} text="SMOOTH" color={colors.green} size={8} />}
    </G>
  );
}

/* md-4: braking to a stop. Brake in gear, clutch down before ~1,000 rpm, skip gears freely. */
function MdStopClutch({ t }: VP) {
  const T = t % 8;
  const k = eseg(T, 0.5, 6);
  const mph = Math.round(lerp(40, 0, k));
  const clutchAt = 1000 / RPM_PER_MPH[4];
  const clutchDown = mph <= clutchAt;
  const rpm = clutchDown ? 850 : Math.max(850, RPM_PER_MPH[4] * mph);
  const x = 10 + 120 * (1 - Math.pow(1 - k, 2));
  return (
    <G>
      <Tach cx={44} cy={46} r={34} rpm={rpm} value={clutchDown ? 'N' : '4'} />
      <Pedal x={112} y={8} press={clutchDown ? 1 : 0} color={colors.orange} label="CLUTCH" />
      <Pedal x={152} y={8} press={T > 0.5 && T < 6.5 ? 0.6 : 0} color={colors.red} label="BRAKE" />
      <Lbl x={44} y={96} text={`${mph} MPH`} size={7} color={colors.gold} />
      <Path d="M0 138 H200" stroke="#2E3944" strokeWidth={4} />
      <MiniCar x={x} y={137} s={0.5} />
      <Lbl x={150} y={96} text={clutchDown ? 'CLUTCH DOWN' : 'BRAKE IN GEAR'} color={clutchDown ? colors.orange : colors.green} size={7} />
      <Lbl x={150} y={112} text="before revs hit ~1,000" size={6} color={colors.textDim} />
    </G>
  );
}

/* md-5: creeping in a queue, then neutral + foot brake for the long wait. */
function MdTrafficQueue({ t }: VP) {
  const T = t % 10;
  const wait = T > 6;
  const lead = 98 + eseg(T, 0.5, 2.5) * 22 + eseg(T, 4, 5.5) * 14;
  const me = 20 + eseg(T, 1, 3) * 20 + eseg(T, 4.4, 6) * 14;
  const braking = (T > 2.5 && T < 4) || T > 5.5;
  return (
    <G>
      <Path d="M0 112 H200" stroke="#2E3944" strokeWidth={30} />
      <Path d="M0 112 H200" stroke={colors.textMute} strokeWidth={1.5} strokeDasharray="8 8" />
      <MiniCar x={lead + 66} y={122} s={0.55} color={colors.blue} />
      <MiniCar x={lead} y={122} s={0.55} color={STEEL} />
      {braking && <Rect x={lead - 1} y={108} width={4} height={4} fill={colors.red} />}
      <MiniCar x={me} y={122} s={0.55} />
      <Path d={`M${me + 38} 100 H${lead - 2}`} stroke={colors.green} strokeWidth={2} />
      <Lbl x={(me + 38 + lead) / 2} y={92} text="GAP" color={colors.green} size={6} />
      <Lbl x={100} y={14} text={wait ? 'LONG WAIT: NEUTRAL + FOOT BRAKE' : 'CREEP IN 1ST, KEEP A GAP'} color={wait ? colors.blue : colors.green} size={7} />
      <Lbl x={100} y={32} text="never hold a hill on the clutch" size={6.5} color={colors.textDim} />
      <Lbl x={100} y={60} text={braking ? 'BRAKE LIGHTS: CLUTCH DOWN + BRAKE' : 'ROLLING: 1ST, LIGHT GAS'} color={braking ? colors.red : colors.green} size={6.5} />
    </G>
  );
}

/* md-5: towing. More revs at the bite, and a much longer stopping distance. */
function MdTowing({ t }: VP) {
  const T = t % 8;
  const rpm = lerp(850, 2300, eseg(T, 0.3, 1.4)) + Math.sin(t * 7) * 30;
  const go = eseg(T, 2.5, 7);
  return (
    <G>
      <Tach cx={36} cy={40} r={30} rpm={rpm} bands={[{ a: 2000, b: 2500, color: colors.green }]} />
      <Lbl x={36} y={82} text="2,000-2,500" color={colors.green} size={6.5} />
      <Path d="M70 98 L200 70 L200 104 L70 104 Z" fill="#2E3944" />
      <G transform={`translate(${go * 40} ${-go * 40 * 0.215}) rotate(-12 100 92)`}>
        <Rect x={70} y={78} width={34} height={14} rx={3} fill={STEEL} {...ST} strokeWidth={2} />
        <Circle cx={87} cy={94} r={5} fill={DARK} {...ST} strokeWidth={1.5} />
        <Path d="M104 88 H112" stroke={OUT} strokeWidth={2.5} />
        <MiniCar x={112} y={99} s={0.45} />
      </G>
      <Txt x={6} y={118} text="STOPPING" size={6} color={colors.textDim} anchor="start" />
      <Rect x={50} y={112} width={60} height={7} rx={3.5} fill={colors.green} />
      <Txt x={114} y={118} text="car" size={6} color={colors.textDim} anchor="start" />
      <Rect x={50} y={124} width={60 + 60 * eseg(T, 1, 3)} height={7} rx={3.5} fill={colors.red} />
      <Txt x={50 + 60 + 60 * eseg(T, 1, 3) + 4} y={130} text="towing" size={6} color={colors.textDim} anchor="start" />
      <Lbl x={140} y={14} text="MORE REVS, SLOWER CLUTCH" size={6.5} color={colors.gold} />
      <Lbl x={140} y={30} text="downshift earlier on hills" size={6} color={colors.textDim} />
    </G>
  );
}

/* md-5: ice. 1st with big revs spins the wheels; 2nd with a whisper of gas rolls away. */
function MdIceStart({ t }: VP) {
  const T = t % 9;
  const good = T > 4.5;
  const lt = T % 4.5;
  const x = good ? 40 + eseg(lt, 0.8, 4.2) * 70 : 40 + eseg(lt, 0.8, 4) * 6;
  const spin = good ? lt * 300 : lt * 1600;
  return (
    <G>
      <Rect x={0} y={112} width={200} height={38} fill="#5E7487" />
      <Path d="M10 118 H70 M90 126 H170 M30 134 H120" stroke="#9FC3DD" strokeWidth={2} opacity={0.6} />
      <MiniCar x={x} y={114} s={0.8} wheelRot={spin} />
      {!good && lt > 0.8 && [0, 1, 2, 3].map((i) => {
        const k = (t * 1.5 + i / 4) % 1;
        return <Circle key={i} cx={x + 8 - k * 26} cy={108 - k * 18} r={3 + k * 8} fill="#C9D2DA" opacity={0.6 * (1 - k)} />;
      })}
      <Tach cx={164} cy={40} r={28} rpm={good ? 1200 : 3500} value={good ? '2' : '1'} />
      <Lbl x={70} y={14} text={good ? '2ND GEAR, BARELY ANY GAS' : '1ST GEAR, BIG REVS'} color={good ? colors.green : colors.red} size={7} />
      <Lbl x={70} y={32} text={good ? 'less torque = tyres grip' : 'wheelspin, no grip'} size={6.5} color={colors.textDim} />
      {good ? <Check x={30} y={60} r={9} on={lt > 2} /> : <Cross x={30} y={60} r={9} on={lt > 1.5} />}
    </G>
  );
}

/* md-5: eco driving. Upshift ~2,000-2,500, then coast in gear on fuel cut. */
function MdEcoShift({ t }: VP) {
  const T = t % 10;
  const coast = T > 6;
  const lt = Math.min(T, 6);
  const gear = Math.min(5, 1 + Math.floor(lt / 1.2));
  const k = (lt % 1.2) / 1.2;
  const rpm = coast ? lerp(2100, 1700, eseg(T, 6, 10)) : lerp(1500, 2300, eseg(k, 0, 0.85));
  const flow = coast ? 0 : 0.35 + k * 0.3;
  return (
    <G>
      <Tach cx={56} cy={62} r={44} rpm={rpm} bands={[{ a: 2000, b: 2500, color: colors.blue }]} value={`${gear}`} />
      <Rect x={130} y={36} width={56} height={14} rx={7} fill="#1B2229" stroke={OUT} strokeWidth={1.5} />
      <Rect x={132} y={38} width={52 * flow} height={10} rx={5} fill={flow > 0 ? colors.gold : colors.green} />
      <Txt x={158} y={30} text="FUEL FLOW" size={6} color={colors.textDim} />
      <Lbl x={158} y={64} text={coast ? 'IN GEAR, OFF GAS: 0' : 'SHORT-SHIFT ~2,300'} color={coast ? colors.green : colors.blue} size={6.5} />
      <Lbl x={158} y={82} text="neutral = idle fuel" size={6} color={colors.textDim} />
      <Path d="M0 138 H200" stroke="#2E3944" strokeWidth={4} />
      <MiniCar x={20 + (T / 10) * 120} y={137} s={0.5} color={colors.green} wheelRot={t * 300} />
    </G>
  );
}

/* ================================================================== tools */

function Board({ x, y, w, h, color = WOOD }: { x: number; y: number; w: number; h: number; color?: string }) {
  return (
    <G>
      <Rect x={x} y={y} width={w} height={h} fill={color} {...ST} strokeWidth={2} />
      <Path d={`M${x + 6} ${y + h * 0.35} H${x + w - 10} M${x + 14} ${y + h * 0.7} H${x + w - 4}`} stroke={WOOD_DARK} strokeWidth={1} opacity={0.6} />
    </G>
  );
}

function Hex({ cx, cy, r, rot = 0, fill = STEEL }: { cx: number; cy: number; r: number; rot?: number; fill?: string }) {
  const pts = Array.from({ length: 6 }, (_, i) => {
    const a = ((rot + i * 60) * Math.PI) / 180;
    return `${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`;
  }).join(' ');
  return <Path d={`M${pts.split(' ').join(' L')} Z`} fill={fill} {...ST} strokeWidth={2} />;
}

/* td-1: wrench must fit exactly; righty tighty, lefty loosey. */
function TdWrenchFit({ t }: VP) {
  const T = t % 9;
  const phase = T < 3 ? 0 : T < 6 ? 1 : 2;
  const lt = T % 3;
  const turn = phase === 2 ? -eseg(lt, 0.4, 2.4) * 60 : 0;
  const slip = phase === 0 && lt > 1 ? Math.sin(lt * 14) * 8 : 0;
  const jaw = phase === 0 ? 15 : 11.8;
  const head = `M${80 - jaw} 84 L${80 - jaw} 68 Q80 50 ${80 + jaw} 68 L${80 + jaw} 84`;
  return (
    <G>
      <Rect x={20} y={100} width={120} height={20} fill="#5D6B78" {...ST} strokeWidth={2} />
      <G transform={`rotate(${turn} 80 74)`}>
        <Hex cx={80} cy={74} r={13} rot={30} />
        <Circle cx={80} cy={74} r={5} fill={DARK} />
      </G>
      <G transform={`rotate(${turn + slip} 80 74)`}>
        <Rect x={75} y={22} width={10} height={34} rx={4} fill={STEEL} {...ST} strokeWidth={1.5} />
        <Path d={head} stroke={OUT} strokeWidth={7} fill="none" strokeLinejoin="round" />
        <Path d={head} stroke={STEEL} strokeWidth={3.5} fill="none" strokeLinejoin="round" />
      </G>
      {phase === 2 && <SpinArrow cx={80} cy={74} r={30} from={-30} sweep={-110} color={colors.green} />}
      {phase === 0 && <Cross x={160} y={50} r={10} on={lt > 1} />}
      {phase === 1 && <Check x={160} y={50} r={10} on={lt > 0.6} />}
      <Lbl x={100} y={12} text={phase === 0 ? 'TOO BIG: ROUNDS THE CORNERS' : phase === 1 ? 'EXACT SIZE: SNUG FIT' : 'ANTICLOCKWISE = LOOSEN'} color={phase === 0 ? colors.red : colors.green} size={7} />
      <Lbl x={100} y={138} text={phase === 2 ? 'righty tighty, lefty loosey' : '13 mm is not 1/2" (12.7 mm)'} size={6.5} color={colors.textDim} />
    </G>
  );
}

/* td-1: centre the level bubble; tap a nail to start it, then full swings to flush. */
function TdNailLevel({ t }: VP) {
  const T = t % 8;
  const tilt = lerp(-6, 0, eseg(T, 0.5, 3));
  const bubble = 48 + tilt * 4;
  const taps = T < 4.2 ? 0 : Math.floor((T - 4.2) / 0.45);
  const sink = clamp(taps < 2 ? taps * 0.12 : 0.24 + (taps - 1) * 0.28);
  const swing = T > 4.2 ? Math.abs(Math.sin(((T - 4.2) / 0.45) * Math.PI)) : 0;
  const big = taps >= 2;
  return (
    <G>
      <G transform={`rotate(${tilt} 50 76)`}>
        <Rect x={6} y={78} width={88} height={10} fill={WOOD} {...ST} strokeWidth={2} />
        <Rect x={10} y={62} width={80} height={14} rx={3} fill={colors.gold} {...ST} strokeWidth={2} />
        <Rect x={38} y={65} width={24} height={8} rx={4} fill="#CDEB9A" stroke={OUT} strokeWidth={1.2} />
        <Path d="M45 65 V73 M55 65 V73" stroke={OUT} strokeWidth={1} />
        <Circle cx={bubble + 2} cy={69} r={3} fill="#FFFFFF" stroke={OUT} strokeWidth={0.8} />
      </G>
      <Lbl x={50} y={40} text={Math.abs(tilt) < 0.4 ? 'BUBBLE CENTRED' : 'LIFT THE LOW END'} color={Math.abs(tilt) < 0.4 ? colors.green : colors.gold} size={6.5} />
      <Board x={118} y={104} w={74} h={24} />
      <Rect x={153} y={104 - 26 + sink * 26} width={4} height={26} fill={STEEL} stroke={OUT} strokeWidth={1.2} />
      <Rect x={149} y={102 - 26 + sink * 26} width={12} height={3} rx={1} fill={STEEL} stroke={OUT} strokeWidth={1.2} />
      <G transform={`rotate(${-swing * (big ? 50 : 18)} 190 ${74 + sink * 26})`}>
        <Rect x={158} y={70 + sink * 26} width={34} height={6} rx={2} fill={WOOD_DARK} {...ST} strokeWidth={1.5} />
        <Rect x={146} y={64 + sink * 26} width={14} height={16} rx={2} fill={STEEL} {...ST} strokeWidth={1.5} />
      </G>
      <Lbl x={155} y={40} text={big ? 'THEN FULL SWINGS' : 'TAP TO START'} color={colors.gold} size={6.5} />
      <Lbl x={100} y={142} text="level for shelves, plumb for posts" size={6.5} color={colors.textDim} />
    </G>
  );
}

/* td-2: the sliding hook. Out when hooked, in when pushed: it moves its own thickness. */
function TdTapeHook({ t }: VP) {
  const T = t % 8;
  const push = T > 4;
  const lt = T % 4;
  const hookX = push ? 40 : 40;
  const slide = push ? -eseg(lt, 0.5, 1.2) * 4 : eseg(lt, 0.5, 1.2) * 4;
  return (
    <G>
      {push ? <Rect x={20} y={40} width={16} height={70} fill="#5D6B78" {...ST} strokeWidth={2} /> : <Board x={14} y={84} w={30} h={26} />}
      <Rect x={hookX + 4 + slide} y={70} width={140} height={10} fill={colors.gold} {...ST} strokeWidth={1.5} />
      {Array.from({ length: 14 }, (_, i) => (
        <Path key={i} d={`M${hookX + 14 + slide + i * 10} 70 v${i % 5 === 0 ? 6 : 3}`} stroke={OUT} strokeWidth={1} />
      ))}
      <Rect x={hookX + slide} y={push ? 64 : 64} width={4} height={push ? 22 : 30} fill={STEEL} {...ST} strokeWidth={1.2} />
      <Rect x={150} y={56} width={40} height={38} rx={8} fill={colors.gold} {...ST} />
      <Arrow x1={push ? 120 : 90} y1={46} x2={push ? 90 : 120} y2={46} color={push ? colors.blue : colors.green} w={2.5} />
      <Lbl x={100} y={14} text={push ? 'PUSHED: HOOK SLIDES IN' : 'HOOKED: HOOK SLIDES OUT'} color={push ? colors.blue : colors.green} size={7} />
      <Lbl x={100} y={124} text="play = hook thickness" size={7} color={colors.gold} />
      <Lbl x={100} y={140} text="loose rivets are correct, not broken" size={6.5} color={colors.textDim} />
    </G>
  );
}

/* td-2: V on the number, square a line through it, X the waste, saw beside the line. */
function TdSquareLine({ t }: VP) {
  const T = t % 10;
  const step = T < 2 ? 0 : T < 4.5 ? 1 : T < 6.5 ? 2 : 3;
  const sq = eseg(T, 2, 3);
  const line = eseg(T, 3.2, 4.4);
  const xk = eseg(T, 4.8, 6.2);
  const saw = eseg(T, 6.8, 9.2);
  const L = 120;
  return (
    <G>
      <Board x={10} y={56} w={180} h={44} />
      <Path d={`M${L - 5} 50 L${L} 58 L${L + 5} 50`} stroke={OUT} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {sq > 0 && (
        <G transform={`translate(${lerp(40, 0, sq)} 0)`}>
          <Path d={`M${L - 34} 100 L${L} 100 L${L} 54 Z`} fill={colors.blue} opacity={0.85} {...ST} strokeWidth={1.5} />
          <Rect x={L - 34} y={100} width={36} height={6} fill={colors.blue} {...ST} strokeWidth={1.5} />
        </G>
      )}
      {line > 0 && <Path d={`M${L} 58 V${58 + 42 * line}`} stroke={OUT} strokeWidth={1.6} />}
      {xk > 0 && <Path d={`M${L + 22} 68 l${16 * xk} ${20 * xk} M${L + 38} 68 l${-16 * xk} ${20 * xk}`} stroke={OUT} strokeWidth={2} strokeLinecap="round" />}
      {saw > 0 && (
        <G>
          <Rect x={L + 1} y={56} width={3} height={44 * saw} fill="#1B2229" />
          <Path d={`M${L + 2.5} ${40 + 44 * saw} L${L + 2.5} ${10 + 44 * saw}`} stroke={STEEL} strokeWidth={4} />
        </G>
      )}
      <Lbl x={60} y={40} text="KEEPER" size={6.5} color={colors.green} />
      <Lbl x={160} y={40} text="WASTE" size={6.5} color={colors.red} />
      <Steps labels={['V', 'SQUARE', 'X', 'SAW']} active={step} x={10} y={122} w={42} />
    </G>
  );
}

/* td-3: countersink. Pilot, then cone it so the flat head sits flush without splitting oak. */
function TdCountersink({ t }: VP) {
  const T = t % 9;
  const bad = T < 4.5;
  const lt = T % 4.5;
  const drive = eseg(lt, 0.6, 3);
  const headY = 66 + drive * 24;
  return (
    <G>
      <Board x={10} y={84} w={84} h={40} color="#B07A48" />
      <Board x={106} y={84} w={84} h={40} color="#B07A48" />
      {/* left: no countersink, head proud and a split */}
      <Rect x={50} y={84} width={4} height={30} fill={WOOD_DARK} />
      <Path d={`M48 ${Math.min(headY, 80) + 4} L52 ${Math.min(headY, 80) + 40} L56 ${Math.min(headY, 80) + 4} Z`} fill={STEEL} stroke={OUT} strokeWidth={1.2} />
      <Path d={`M42 ${Math.min(headY, 80)} H62 L56 ${Math.min(headY, 80) + 6} H48 Z`} fill={STEEL} {...ST} strokeWidth={1.4} />
      {bad && lt > 2.4 && <Path d="M52 84 l-6 12 l4 8 l-5 14" stroke={OUT} strokeWidth={1.6} fill="none" />}
      {/* right: cone cut, head flush */}
      <Path d="M138 84 L162 84 L154 92 L146 92 Z" fill={WOOD_DARK} />
      <Rect x={148} y={92} width={4} height={24} fill={WOOD_DARK} />
      <Path d={`M146 ${Math.min(headY, 84) + 6} L150 ${Math.min(headY, 84) + 40} L154 ${Math.min(headY, 84) + 6} Z`} fill={STEEL} stroke={OUT} strokeWidth={1.2} />
      <Path d={`M140 ${Math.min(headY, 84)} H160 L154 ${Math.min(headY, 84) + 8} H146 Z`} fill={STEEL} {...ST} strokeWidth={1.4} />
      <Lbl x={52} y={20} text="NO COUNTERSINK" color={colors.red} size={6.5} />
      <Lbl x={150} y={20} text="PILOT + COUNTERSINK" color={colors.green} size={6.5} />
      <Cross x={52} y={44} r={9} on={lt > 2.4} />
      <Check x={150} y={44} r={9} on={lt > 2.4} />
      <Lbl x={52} y={140} text="proud head, split" size={6} color={colors.textDim} />
      <Lbl x={150} y={140} text="flush, no split" size={6} color={colors.textDim} />
    </G>
  );
}

/* td-4: kerf. Blade beside the line on the waste side keeps the keeper at size. */
function TdKerf({ t }: VP) {
  const T = t % 9;
  const wrong = T > 4.5;
  const lt = T % 4.5;
  const L = 110;
  const kerf = 8;
  const bx = wrong ? L - kerf / 2 : L;
  const cut = eseg(lt, 0.5, 2.5);
  const apart = eseg(lt, 2.8, 3.6) * 10;
  const keep = wrong ? 'SHORT BY HALF A KERF' : 'KEEPER STAYS 600';
  return (
    <G>
      <Board x={10} y={60} w={bx - 10} h={36} />
      <G transform={`translate(${apart} 0)`}>
        <Board x={bx + kerf} y={60} w={190 - bx - kerf} h={36} color="#9C6A3A" />
        <Path d={`M${L + 30} 68 l14 20 M${L + 44} 68 l-14 20`} stroke={OUT} strokeWidth={2} strokeLinecap="round" />
      </G>
      {cut < 1 && <Rect x={bx} y={60} width={kerf} height={36 * (1 - cut)} fill={WOOD} opacity={0.9} />}
      <Path d={`M${L} 54 V102`} stroke={colors.blue} strokeWidth={1.6} strokeDasharray="3 2" />
      <Lbl x={L} y={46} text="LINE" color={colors.blue} size={6} />
      <Path d={`M10 112 H${wrong ? L - kerf / 2 : L}`} stroke={wrong ? colors.red : colors.green} strokeWidth={2} />
      <Lbl x={60} y={112} text={keep} color={wrong ? colors.red : colors.green} size={6.5} />
      <Lbl x={100} y={14} text={wrong ? 'BLADE ON THE LINE' : 'BLADE ON THE WASTE SIDE'} color={wrong ? colors.red : colors.green} size={7.5} />
      <Lbl x={100} y={30} text="kerf = the slot the blade removes" size={6.5} color={colors.textDim} />
      {wrong ? <Cross x={176} y={128} r={9} on={lt > 3} /> : <Check x={176} y={128} r={9} on={lt > 3} />}
    </G>
  );
}

/* td-4: several pieces from one board: add a kerf between marks. */
function TdKerfPieces({ t }: VP) {
  const T = t % 8;
  const s = (mm: number) => 10 + mm * 0.21;
  const show1 = eseg(T, 0.5, 1.5);
  const show2 = eseg(T, 2, 3);
  const show3 = eseg(T, 3.5, 4.5);
  return (
    <G>
      <Board x={10} y={56} w={180} h={30} />
      <Rect x={s(400)} y={56} width={s(403) - s(400) + 1} height={30} fill="#1B2229" opacity={show2} />
      <Rect x={s(803)} y={56} width={2} height={30} fill="#1B2229" opacity={show3} />
      <G opacity={show1}>
        <Path d={`M${s(400) - 4} 50 L${s(400)} 56 L${s(400) + 4} 50`} stroke={OUT} strokeWidth={1.8} fill="none" />
        <Lbl x={s(400)} y={40} text="400" size={6.5} />
        <Lbl x={s(200)} y={100} text="piece 1: 400" size={6.5} color={colors.green} />
      </G>
      <G opacity={show2}>
        <Lbl x={s(401)} y={114} text="+3 kerf" size={6.5} color={colors.red} />
      </G>
      <G opacity={show3}>
        <Path d={`M${s(803) - 4} 50 L${s(803)} 56 L${s(803) + 4} 50`} stroke={OUT} strokeWidth={1.8} fill="none" />
        <Lbl x={s(803)} y={40} text="803" size={6.5} color={colors.gold} />
        <Lbl x={s(603)} y={100} text="piece 2: 400" size={6.5} color={colors.green} />
      </G>
      <Lbl x={100} y={14} text="400 + 3 + 400 = 803" color={colors.gold} size={8} />
      <Lbl x={100} y={136} text="each cut eats one kerf of wood" size={6.5} color={colors.textDim} />
    </G>
  );
}

/* td-4: starting a handsaw: knuckle guide, a few short pull strokes, then long full strokes. */
function TdHandsaw({ t }: VP) {
  const T = t % 8;
  const start = T < 3.5;
  const amp = start ? 6 : 30;
  const freq = start ? 3 : 1.6;
  const stroke = Math.sin(t * freq * Math.PI) * amp;
  const depth = start ? eseg(T, 0, 3.5) * 3 : 3 + eseg(T, 3.5, 8) * 22;
  const a = -40;
  const rad = (a * Math.PI) / 180;
  const dx = Math.cos(rad);
  const dy = Math.sin(rad);
  const tip: P = [104 + dx * stroke, 82 + depth - dy * -stroke * 0];
  return (
    <G>
      <Board x={20} y={82} w={160} h={36} />
      <Path d="M104 76 V124" stroke={colors.blue} strokeWidth={1.4} strokeDasharray="3 2" />
      <Rect x={102} y={82} width={4} height={depth} fill="#1B2229" />
      <G transform={`translate(${tip[0] - 104} ${depth}) rotate(${a} 104 82)`}>
        <Path d="M30 82 L150 82 L150 70 L40 74 Z" fill={STEEL} {...ST} strokeWidth={1.6} />
        <Path d="M32 82 l4 3 l4 -3 l4 3 l4 -3 l4 3 l4 -3 l4 3 l4 -3 l4 3 l4 -3 l4 3 l4 -3 l4 3 l4 -3" stroke={OUT} strokeWidth={1} fill="none" />
        <Rect x={150} y={64} width={26} height={22} rx={6} fill={colors.orange} {...ST} strokeWidth={2} />
      </G>
      {start && <Circle cx={96} cy={78} r={6} fill="#E7B58E" {...ST} strokeWidth={1.5} />}
      <Lbl x={100} y={14} text={start ? 'KNUCKLE GUIDE, SHORT BACK STROKES' : 'LONG, RELAXED FULL STROKES'} color={colors.gold} size={6.5} />
      <Lbl x={100} y={30} text={start ? 'cut a small notch first' : 'let the teeth do the work'} size={6.5} color={colors.textDim} />
      <Lbl x={100} y={140} text="~45° for crosscuts" size={6.5} color={colors.textDim} />
    </G>
  );
}

/* td-4: circular saw depth and kickback. Blade just past the board; support so the kerf opens. */
function TdCircDepth({ t }: VP) {
  const T = t % 10;
  const bad = T > 5;
  const lt = T % 5;
  const sag = bad ? eseg(lt, 1.5, 3) * 8 : 0;
  const kick = bad && lt > 3 ? Math.sin((lt - 3) * 20) * 4 * (1 - seg(lt, 3, 4.5)) : 0;
  return (
    <G>
      {/* left inset: depth */}
      <Rect x={8} y={60} width={70} height={18} fill={WOOD} {...ST} strokeWidth={2} />
      <Circle cx={43} cy={64} r={20} fill="none" stroke={STEEL} strokeWidth={3} strokeDasharray="4 2" />
      <Path d="M24 78 V84 M62 78 V84" stroke={colors.green} strokeWidth={1.4} />
      <Path d="M43 78 V84" stroke={colors.green} strokeWidth={4} />
      <Lbl x={43} y={100} text="~1/4 in below" color={colors.green} size={6.5} />
      <Lbl x={43} y={40} text="DEPTH" size={6.5} color={colors.textDim} />
      {/* right: support */}
      <G transform={`translate(${kick} 0)`}>
        <Path d={`M96 ${80} L140 ${80 + sag} L184 ${80}`} stroke={OUT} strokeWidth={14} fill="none" />
        <Path d={`M96 ${80} L140 ${80 + sag} L184 ${80}`} stroke={WOOD} strokeWidth={10} fill="none" />
        <Rect x={130} y={58 + sag} width={20} height={16} rx={3} fill={colors.orange} {...ST} strokeWidth={1.5} />
      </G>
      {bad ? (
        <G>
          <Rect x={92} y={86} width={10} height={30} fill="#5D6B78" {...ST} strokeWidth={1.5} />
          <Rect x={178} y={86} width={10} height={30} fill="#5D6B78" {...ST} strokeWidth={1.5} />
        </G>
      ) : (
        <G>
          <Rect x={100} y={86} width={10} height={30} fill="#5D6B78" {...ST} strokeWidth={1.5} />
          <Rect x={120} y={86} width={10} height={30} fill="#5D6B78" {...ST} strokeWidth={1.5} />
        </G>
      )}
      <Lbl x={140} y={14} text={bad ? 'SUPPORTED AT ENDS: KERF PINCHES' : 'OFFCUT FREE TO FALL'} color={bad ? colors.red : colors.green} size={6.5} />
      {bad && lt > 3 && <Lbl x={140} y={34} text="KICKBACK!" color={colors.red} size={8} />}
      <Lbl x={100} y={138} text="clamp it, glasses on, stand to the side" size={6.5} color={colors.textDim} />
    </G>
  );
}

/* td-4: tearout. A circular saw's teeth exit the top face, so put the good face down. */
function TdTearout({ t }: VP) {
  const T = t % 8;
  const flipped = T > 4;
  return (
    <G>
      <Rect x={20} y={70} width={160} height={16} fill={WOOD} {...ST} strokeWidth={2} />
      <Rect x={20} y={flipped ? 84 : 70} width={160} height={2} fill={colors.green} />
      <Circle cx={100} cy={70} r={30} fill="none" stroke={STEEL} strokeWidth={4} />
      <SpinArrow cx={100} cy={70} r={36} from={200} sweep={-120} color={colors.gold} />
      {!flipped && [0, 1, 2, 3].map((i) => <Path key={i} d={`M${120 + i * 10} 70 l3 -6 l3 4`} stroke={WOOD_DARK} strokeWidth={1.6} fill="none" />)}
      <Lbl x={100} y={14} text={flipped ? 'GOOD FACE DOWN: CLEAN' : 'TEETH EXIT THE TOP: SPLINTERS'} color={flipped ? colors.green : colors.red} size={7} />
      <Lbl x={100} y={104} text={flipped ? 'tear-out lands on the hidden face' : 'good face up = ragged edge'} size={6.5} color={colors.textDim} />
      <Lbl x={100} y={124} text="fine teeth for plywood" size={6.5} color={colors.textDim} />
      <Lbl x={100} y={140} text="tape on the line also helps" size={6.5} color={colors.textDim} />
      {flipped ? <Check x={176} y={40} r={9} /> : <Cross x={176} y={40} r={9} />}
    </G>
  );
}

/* td-5: anchors by load. Plastic for light, threaded or molly for medium, studs or toggles for heavy. */
function TdAnchorLoads({ t }: VP) {
  const T = t % 9;
  const hi = Math.floor(T / 3);
  const cols: { name: string; load: string; color: string; draw: ReactNode }[] = [
    {
      name: 'PLASTIC',
      load: 'light',
      color: colors.green,
      draw: <Path d="M-4 0 L4 0 L3 22 L0 26 L-3 22 Z" fill="#E8E0D0" {...ST} strokeWidth={1.4} />,
    },
    {
      name: 'THREADED / MOLLY',
      load: 'medium',
      color: colors.gold,
      draw: (
        <G>
          <Path d="M-5 0 L5 0 L3 24 L-3 24 Z" fill={STEEL} {...ST} strokeWidth={1.4} />
          <Path d="M-5 6 l10 2 M-5 12 l10 2 M-4 18 l8 2" stroke={OUT} strokeWidth={1} />
        </G>
      ),
    },
    {
      name: 'TOGGLE / STUD',
      load: 'heavy',
      color: colors.red,
      draw: (
        <G>
          <Path d="M0 0 V26" stroke={STEEL} strokeWidth={3} />
          <Path d="M-12 26 L12 26" stroke={STEEL} strokeWidth={5} />
          <Path d="M-12 26 L12 26" stroke={OUT} strokeWidth={1} />
        </G>
      ),
    },
  ];
  return (
    <G>
      <Rect x={0} y={62} width={200} height={10} fill="#E9E4DA" stroke={OUT} strokeWidth={1.5} />
      {cols.map((c, i) => {
        const cx = 36 + i * 64;
        const on = i === hi;
        return (
          <G key={c.name}>
            <G transform={`translate(${cx} 58)`}>{c.draw}</G>
            <Rect x={cx - 10 - i * 3} y={28 - i * 4} width={20 + i * 6} height={20 + i * 4} rx={3} fill={on ? c.color : '#2E3944'} stroke={OUT} strokeWidth={1.5} />
            <Path d={`M${cx} ${48} V58`} stroke={OUT} strokeWidth={1.5} />
            <Lbl x={cx} y={108} text={c.name} size={5.8} color={on ? c.color : colors.textDim} />
            <Lbl x={cx} y={124} text={c.load} size={6.5} color={on ? c.color : colors.textDim} />
          </G>
        );
      })}
      <Lbl x={100} y={12} text="READ THE RATED LOAD ON THE PACK" size={6.5} color={colors.gold} />
      <Lbl x={100} y={142} text="screw into a stud: no anchor needed" size={6.5} color={colors.textDim} />
    </G>
  );
}

/* td-5: what hides behind drywall: studs 16 in apart, cables above/below boxes, pipes by fixtures. */
function TdHiddenHazards({ t }: VP) {
  const T = t % 8;
  const scan = lerp(14, 186, (Math.sin((T / 8) * Math.PI * 2 - Math.PI / 2) + 1) / 2);
  const studs = [30, 94, 158];
  const near = (x: number) => Math.abs(scan - x) < 8;
  const onStud = studs.some(near);
  const onWire = Math.abs(scan - 62) < 8;
  const onPipe = Math.abs(scan - 126) < 8;
  return (
    <G>
      <Rect x={4} y={20} width={192} height={110} fill="#E9E4DA" stroke={OUT} strokeWidth={2} />
      {studs.map((x) => (
        <Rect key={x} x={x - 4} y={20} width={8} height={110} fill={WOOD} opacity={0.35} />
      ))}
      <Path d="M62 20 V68 M62 86 V130" stroke={colors.red} strokeWidth={2} strokeDasharray="4 3" opacity={0.8} />
      <Rect x={56} y={68} width={12} height={18} rx={2} fill="#FFFFFF" {...ST} strokeWidth={1.5} />
      <Path d="M126 20 V130" stroke={colors.blue} strokeWidth={4} opacity={0.5} />
      <Lbl x={30} y={140} text="stud" size={6} color={WOOD_DARK} bg="rgba(233,228,218,0.9)" />
      <Path d={`M30 32 H94`} stroke={OUT} strokeWidth={1} />
      <Txt x={62} y={30} text={'16" on center'} size={6} color={OUT} />
      <G transform={`translate(${scan} 100)`}>
        <Rect x={-10} y={-8} width={20} height={16} rx={4} fill={onWire || onPipe ? colors.red : onStud ? colors.green : DARK} {...ST} strokeWidth={1.5} />
      </G>
      <Lbl x={100} y={10} text={onWire ? 'CABLE: ABOVE/BELOW BOXES' : onPipe ? 'PIPE: NEAR SINKS, TOILETS' : onStud ? 'STUD EDGE FOUND' : 'SCAN BEFORE YOU DRILL'} color={onWire || onPipe ? colors.red : onStud ? colors.green : colors.gold} size={6.5} />
    </G>
  );
}

/* td-5: patch by hole size: spackle, mesh patch, new drywall piece. */
function TdPatchSizes({ t }: VP) {
  const T = t % 9;
  const hi = Math.floor(T / 3);
  const k = eseg(T % 3, 0.6, 2);
  return (
    <G>
      <Rect x={4} y={24} width={192} height={80} fill="#E9E4DA" stroke={OUT} strokeWidth={2} />
      {/* nail hole */}
      <Circle cx={36} cy={64} r={2.5} fill={DARK} />
      {hi === 0 && <Circle cx={36} cy={64} r={6} fill="#FFFFFF" opacity={k} />}
      {/* medium */}
      <Circle cx={100} cy={64} r={12} fill={DARK} />
      {hi === 1 && (
        <G opacity={k}>
          <Rect x={82} y={46} width={36} height={36} fill="none" stroke={colors.gold} strokeWidth={1.5} />
          <Path d="M86 46 V82 M92 46 V82 M98 46 V82 M104 46 V82 M110 46 V82 M82 52 H118 M82 58 H118 M82 64 H118 M82 70 H118 M82 76 H118" stroke={colors.gold} strokeWidth={0.6} />
        </G>
      )}
      {/* large */}
      <Rect x={146} y={42} width={40} height={44} fill={DARK} />
      {hi === 2 && (
        <G>
          <Rect x={140} y={40} width={6} height={48} fill={WOOD} opacity={k} />
          <Rect x={146} y={42} width={40} height={44} fill="#F5F2EA" opacity={k} stroke={OUT} strokeWidth={1} />
        </G>
      )}
      {['SPACKLE', 'MESH PATCH', 'NEW PIECE'].map((s, i) => (
        <Lbl key={s} x={[36, 100, 166][i]} y={118} text={s} size={6.5} color={i === hi ? colors.green : colors.textDim} />
      ))}
      {['nail/screw hole', 'up to ~4 in', 'bigger'].map((s, i) => (
        <Lbl key={s} x={[36, 100, 166][i]} y={134} text={s} size={6} color={colors.textDim} />
      ))}
      <Lbl x={100} y={12} text="MATCH THE FIX TO THE HOLE" size={7} color={colors.gold} />
    </G>
  );
}

/* td-5: overfill, dry, sand flush, prime, paint. */
function TdPatchSteps({ t }: VP) {
  const T = t % 10;
  const step = Math.min(4, Math.floor(T / 2));
  const k = eseg(T % 2, 0.2, 1.5);
  const bump = step === 0 ? 6 * k : step === 1 ? 6 : step === 2 ? 6 * (1 - k) : 0;
  const wallC = '#C9D8E6';
  const patchC = step >= 4 ? (k > 0.5 ? wallC : '#F5F2EA') : step >= 3 ? lerpGray(k) : '#F5F2EA';
  return (
    <G>
      <Rect x={20} y={70} width={160} height={30} fill={wallC} {...ST} strokeWidth={2} />
      <Path d={`M74 70 Q100 ${70 - bump * 2} 126 70 Z`} fill={patchC} stroke={OUT} strokeWidth={1.4} />
      <Rect x={74} y={70} width={52} height={4} fill={patchC} />
      {step === 2 && <Rect x={84 + Math.sin(t * 12) * 12} y={50 - bump * 2} width={30} height={10} rx={3} fill={colors.gold} {...ST} strokeWidth={1.5} />}
      {step === 1 && <Txt x={100} y={52} text="~ dry fully ~" size={7} color={colors.textDim} />}
      <Steps labels={['FILL', 'DRY', 'SAND', 'PRIME', 'PAINT']} active={step} x={6} y={118} w={35} />
      <Lbl x={100} y={14} text={['SLIGHTLY OVERFILL', 'LET IT DRY', 'SAND FLUSH', 'PRIME THE PATCH', 'THEN PAINT'][step]} color={colors.green} size={7.5} />
      <Lbl x={100} y={32} text="thin coats beat one thick glob" size={6.5} color={colors.textDim} />
    </G>
  );
}

function lerpGray(k: number) {
  const v = Math.round(lerp(245, 230, k));
  return `rgb(${v},${v},${v})`;
}

/** Extra lesson visuals. Key = the `visual` id used on a LessonSlide. */
export const driveToolsVisuals: Record<string, ComponentType<VP>> = {
  mdShiftBands: MdShiftBands,
  mdEngineBrake: MdEngineBrake,
  mdGearSpeeds: MdGearSpeeds,
  mdRevGap: MdRevGap,
  mdRevMatch: MdRevMatch,
  mdStopClutch: MdStopClutch,
  mdTrafficQueue: MdTrafficQueue,
  mdTowing: MdTowing,
  mdIceStart: MdIceStart,
  mdEcoShift: MdEcoShift,
  tdWrenchFit: TdWrenchFit,
  tdNailLevel: TdNailLevel,
  tdTapeHook: TdTapeHook,
  tdSquareLine: TdSquareLine,
  tdCountersink: TdCountersink,
  tdKerf: TdKerf,
  tdKerfPieces: TdKerfPieces,
  tdHandsaw: TdHandsaw,
  tdCircDepth: TdCircDepth,
  tdTearout: TdTearout,
  tdAnchorLoads: TdAnchorLoads,
  tdHiddenHazards: TdHiddenHazards,
  tdPatchSizes: TdPatchSizes,
  tdPatchSteps: TdPatchSteps,
};
