import type { ComponentType } from 'react';
import { Circle, Ellipse, G, Line, Path, Rect } from 'react-native-svg';
import { colors } from '@/src/theme';
import { Arrow, Check, Cross, Lbl, OUT, ST, Steps, Thermo, Txt, WOOD, clamp, eseg, lerp, lerpColor, phaseOf, seg, type VP } from './kit';

/* First Aid B: choking & CPR (fa-4), sprains, breaks, heat & cold (fa-5). 200 x 150, driven by t. */

const SKIN = '#E2AE88';
const SKIN_D = '#B98260';
const SHIRT = '#3A7BC8';
const PANTS = '#3A4048';
const HAIR = '#3B2A20';

/** standing person seen from the side, facing right; feet at (x, y). Upper body leans around the hips. */
function SidePerson({ x, y, lean = 0, sk = SKIN, shirt = SHIRT, s = 1, arms = 'throat', mouth = 0, belly = false }: { x: number; y: number; lean?: number; sk?: string; shirt?: string; s?: number; arms?: 'throat' | 'down'; mouth?: number; belly?: boolean }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${s})`}>
      <Path d="M-4 -48 L-5 0 M5 -48 L6 0" stroke={OUT} strokeWidth={9} strokeLinecap="round" />
      <Path d="M-4 -48 L-5 0 M5 -48 L6 0" stroke={PANTS} strokeWidth={6} strokeLinecap="round" />
      <G transform={`rotate(${lean} 0 -48)`}>
        <Path d={belly ? 'M-10 -46 L-11 -84 Q-10 -94 0 -95 Q12 -94 13 -84 Q14 -74 20 -66 Q24 -56 14 -46 Z' : 'M-10 -46 L-11 -84 Q-10 -94 0 -95 Q12 -94 13 -84 L12 -46 Z'} fill={shirt} {...ST} strokeWidth={2} />
        <Circle cx={4} cy={-106} r={11} fill={sk} {...ST} strokeWidth={2} />
        <Path d="M-7 -108 Q-6 -119 6 -118 Q13 -117 14 -111 Q6 -113 0 -108 Z" fill={HAIR} />
        <Ellipse cx={13} cy={-102} rx={2} ry={1 + mouth} fill="#5A2A2A" />
        {arms === 'throat' ? (
          <Path d="M0 -88 L12 -74 L11 -96" stroke={OUT} strokeWidth={7} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        ) : (
          <Path d="M0 -88 L4 -66 L8 -52" stroke={OUT} strokeWidth={7} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        )}
        {arms === 'throat' ? (
          <Path d="M0 -88 L12 -74 L11 -96" stroke={sk} strokeWidth={4.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        ) : (
          <Path d="M0 -88 L4 -66 L8 -52" stroke={sk} strokeWidth={4.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        )}
      </G>
    </G>
  );
}

/** patient lying face up, top-down, head up; centre of chest at (x, y) */
function TopBody({ x, y, s = 1, shirtOff = true, sk = SKIN }: { x: number; y: number; s?: number; shirtOff?: boolean; sk?: string }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${s})`}>
      <Path d="M-26 -36 L-34 18 M26 -36 L34 18" stroke={OUT} strokeWidth={11} strokeLinecap="round" />
      <Path d="M-26 -36 L-34 18 M26 -36 L34 18" stroke={sk} strokeWidth={8} strokeLinecap="round" />
      <Path d="M-27 -40 Q-28 0 -20 30 L20 30 Q28 0 27 -40 Q14 -46 0 -46 Q-14 -46 -27 -40 Z" fill={shirtOff ? sk : SHIRT} {...ST} strokeWidth={2} />
      {shirtOff && <Circle cx={-11} cy={-14} r={1.6} fill="#B0705A" />}
      {shirtOff && <Circle cx={11} cy={-14} r={1.6} fill="#B0705A" />}
      <Rect x={-5} y={-56} width={10} height={12} fill={sk} />
      <Circle cx={0} cy={-64} r={12} fill={sk} {...ST} strokeWidth={2} />
      <Path d="M-12 -66 Q-12 -78 0 -77 Q12 -78 12 -66 Q0 -70 -12 -66 Z" fill={HAIR} />
    </G>
  );
}

function Hand({ x, y, r = 6, sk = '#C0855E' }: { x: number; y: number; r?: number; sk?: string }) {
  return <Ellipse cx={x} cy={y} rx={r} ry={r * 1.15} fill={sk} stroke={OUT} strokeWidth={1.8} />;
}

/* ---------------- fa-4 ---------------- */

/** coughing (let them) vs silent with hands at throat (act) */
export function Fa4ChokeSign({ t }: VP) {
  const T = t % 6;
  const left = T < 3;
  const puff = (t * 1.6) % 1;
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill="#1B2229" />
      <Rect x={4} y={22} width={92} height={104} rx={10} fill={left ? 'rgba(123,198,45,0.15)' : 'transparent'} stroke={left ? colors.green : '#2E3944'} strokeWidth={2} />
      <Rect x={104} y={22} width={92} height={104} rx={10} fill={!left ? 'rgba(240,82,79,0.15)' : 'transparent'} stroke={!left ? colors.red : '#2E3944'} strokeWidth={2} />
      <SidePerson x={42} y={120} s={0.82} arms="down" mouth={2 + Math.abs(Math.sin(t * 10)) * 2} lean={8} />
      {[0, 1, 2].map((i) => {
        const k = (puff + i / 3) % 1;
        return <Circle key={i} cx={58 + k * 26} cy={36 + i * 4 - k * 4} r={2 + k * 4} fill="#DDE6EE" opacity={1 - k} />;
      })}
      <SidePerson x={142} y={120} s={0.82} arms="throat" sk={lerpColor(SKIN, '#9AA6D0', 0.5)} />
      <Txt x={170} y={52} text="!" size={16} color={colors.red} />
      <Lbl x={50} y={14} text="COUGHING HARD" color={colors.green} size={7.5} />
      <Lbl x={150} y={14} text="SILENT, CAN'T BREATHE" color={colors.red} size={7.5} />
      <Lbl x={50} y={138} text="let them cough" color={colors.green} size={7.5} />
      <Lbl x={150} y={138} text="act now" color={colors.red} size={7.5} />
    </G>
  );
}

/** 5 back blows (leaning forward) then 5 abdominal thrusts, in and up */
export function Fa4BlowsThrusts({ t }: VP) {
  const T = t % 8;
  const blows = T < 4;
  const local = blows ? T : T - 4;
  const n = Math.min(5, Math.floor(local / 0.7) + 1);
  const hit = 1 - ((local % 0.7) / 0.7);
  const lean = blows ? 30 : 8;
  const hipX = 86;
  const hipY = 84;
  const rot = (px: number, py: number) => {
    const a = (lean * Math.PI) / 180;
    const dx = px;
    const dy = py;
    return [hipX + dx * Math.cos(a) - dy * Math.sin(a), hipY + dx * Math.sin(a) + dy * Math.cos(a)];
  };
  const [bx, by] = rot(-12, -36);
  const [fx, fy] = rot(15, -10);
  return (
    <G>
      <Rect x={0} y={130} width={200} height={20} fill="#2E3944" />
      <SidePerson x={hipX} y={132} lean={lean} s={1} arms="throat" sk={lerpColor(SKIN, '#9AA6D0', 0.3)} />
      {/* navel + rib line guides */}
      <G opacity={blows ? 0.25 : 0.9}>
        <Circle cx={rot(13, -6)[0]} cy={rot(13, -6)[1]} r={1.6} fill={OUT} />
      </G>
      {blows ? (
        <G>
          <Hand x={bx - 6 - hit * 6} y={by} r={6} />
          {hit > 0.6 && <Path d={`M${bx - 16} ${by - 8} l-6 -4 M${bx - 18} ${by} l-8 0 M${bx - 16} ${by + 8} l-6 4`} stroke={colors.gold} strokeWidth={2} strokeLinecap="round" />}
          <Lbl x={bx - 22} y={by - 22} text="between shoulder blades" size={7} />
        </G>
      ) : (
        <G>
          <Path d={`M40 ${fy + 14} Q60 ${fy + 16} ${fx - 4 - hit * 3} ${fy + 2 - hit * 3}`} stroke={OUT} strokeWidth={7} fill="none" strokeLinecap="round" />
          <Path d={`M40 ${fy + 14} Q60 ${fy + 16} ${fx - 4 - hit * 3} ${fy + 2 - hit * 3}`} stroke="#C0855E" strokeWidth={4.5} fill="none" strokeLinecap="round" />
          <Circle cx={fx - hit * 3} cy={fy - hit * 3} r={5} fill="#C0855E" stroke={OUT} strokeWidth={1.8} />
          <Path d={`M${fx + 14} ${fy + 14} q-12 -2 -12 -20`} stroke={colors.gold} strokeWidth={2.4} fill="none" />
          <Path d={`M${fx + 2} ${fy - 6} l-3 5 l6 0 Z`} fill={colors.gold} />
          <Lbl x={fx + 40} y={fy + 14} text="fist above navel" size={7} />
          <Lbl x={fx + 40} y={fy - 4} text="in and UP" color={colors.gold} size={7} />
        </G>
      )}
      <Rect x={130} y={18} width={64} height={52} rx={8} fill="#1B2229" stroke="#2E3944" strokeWidth={1.5} />
      <Txt x={162} y={38} text={`${n} / 5`} size={14} color={colors.gold} />
      <Txt x={162} y={52} text={blows ? 'back blows' : 'abd. thrusts'} size={7.5} color={colors.textDim} />
      <Txt x={162} y={63} text="repeat until out" size={6.5} color={colors.textMute} />
      <Lbl x={100} y={10} text={blows ? '1. LEAN FORWARD, 5 BLOWS' : '2. 5 ABDOMINAL THRUSTS'} color={colors.orange} size={8} />
    </G>
  );
}

function BabySide({ faceDown, sq = 0 }: { faceDown: boolean; sq?: number }) {
  return (
    <G>
      <Path d="M-38 -6 L-50 -10" stroke={OUT} strokeWidth={7} strokeLinecap="round" />
      <Path d="M-38 -6 L-50 -10" stroke="#F2EEE8" strokeWidth={4.5} strokeLinecap="round" />
      <Ellipse cx={-14} cy={-8 + sq / 2} rx={26} ry={10 - sq / 2} fill="#F2EEE8" {...ST} strokeWidth={2} />
      <Circle cx={20} cy={-8} r={11} fill={SKIN} {...ST} strokeWidth={2} />
      {faceDown ? <Path d="M10 -12 Q20 -22 30 -12" stroke="#8A6A4A" strokeWidth={3} fill="none" /> : <Ellipse cx={27} cy={-6} rx={2} ry={1.5} fill="#5A2A2A" />}
    </G>
  );
}

/** infant: face down on the forearm, head low, 5 back slaps; flip; 5 chest thrusts */
export function Fa4InfantChoke({ t }: VP) {
  const T = t % 8;
  const slaps = T < 4;
  const local = slaps ? T : T - 4;
  const n = Math.min(5, Math.floor(local / 0.7) + 1);
  const k = 1 - ((local % 0.7) / 0.7);
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill="#1B2229" />
      <Path d="M10 128 L150 128" stroke={OUT} strokeWidth={22} strokeLinecap="round" />
      <Path d="M10 128 L150 128" stroke="#3A4F6A" strokeWidth={18} strokeLinecap="round" />
      <G transform="translate(40 96) rotate(18)">
        <Path d="M-14 6 L110 6" stroke={OUT} strokeWidth={14} strokeLinecap="round" />
        <Path d="M-14 6 L110 6" stroke={SKIN_D} strokeWidth={10} strokeLinecap="round" />
        <G transform="translate(56 0)">
          <BabySide faceDown={slaps} sq={slaps ? 0 : k * 4} />
          {slaps ? <Hand x={-4} y={-22 - k * 8} r={6} /> : (
            <G>
              <Ellipse cx={-6} cy={-20 + k * 3} rx={3} ry={4.5} fill="#C0855E" stroke={OUT} strokeWidth={1.5} />
              <Ellipse cx={0} cy={-20 + k * 3} rx={3} ry={4.5} fill="#C0855E" stroke={OUT} strokeWidth={1.5} />
            </G>
          )}
        </G>
      </G>
      <Arrow x1={160} y1={86} x2={160} y2={114} color={colors.blue} w={2} />
      <Lbl x={160} y={74} text="head low" color={colors.blue} size={7} />
      <Lbl x={100} y={12} text={slaps ? '5 BACK SLAPS, FACE DOWN' : '5 CHEST THRUSTS, FACE UP'} color={colors.orange} size={8} />
      <Txt x={36} y={44} text={`${n} / 5`} size={14} color={colors.gold} />
      <Lbl x={100} y={142} text={slaps ? 'support the jaw, not the throat' : 'about 4 cm, below the nipple line'} size={7} />
      <G transform="translate(176 32)">
        <Cross x={0} y={0} r={7} />
      </G>
      <Txt x={176} y={50} text="no belly" size={6.5} color={colors.red} />
      <Txt x={176} y={58} text="thrusts" size={6.5} color={colors.red} />
    </G>
  );
}

/** tap & shout, look for normal breathing (gasping isn't), 911 on speaker + AED */
export function Fa4CheckCall({ t }: VP) {
  const T = t % 9;
  const step = phaseOf(T, [3, 6, 9]);
  const tap = Math.abs(Math.sin(t * 9)) * 3;
  const gasp = step === 1 && (T % 1.5) < 0.3;
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill="#2E3640" />
      <TopBody x={74} y={92} s={1} shirtOff={false} />
      {step === 0 && (
        <G>
          <Hand x={50 + tap} y={52} r={6} />
          <Hand x={98 - tap} y={52} r={6} />
          <Lbl x={74} y={18} text={'"ARE YOU OK?"'} color={colors.gold} size={8} />
        </G>
      )}
      {step === 1 && (
        <G>
          <Ellipse cx={74} cy={90} rx={30 + (gasp ? 3 : 0)} ry={22} fill="none" stroke={colors.gold} strokeWidth={1.5} strokeDasharray="3 3" />
          <Lbl x={74} y={18} text="WATCH THE CHEST 10 s" color={colors.gold} size={8} />
          {gasp && <Txt x={110} y={36} text="*gasp*" size={8} color={colors.red} />}
          <Lbl x={150} y={74} text="gasping is NOT" color={colors.red} size={7} />
          <Lbl x={150} y={86} text="breathing" color={colors.red} size={7} />
        </G>
      )}
      {step === 2 && (
        <G>
          <Rect x={136} y={44} width={30} height={50} rx={6} fill="#1B2229" {...ST} strokeWidth={2} />
          <Rect x={140} y={50} width={22} height={34} rx={2} fill={colors.green} />
          <Txt x={151} y={71} text="911" size={9} color={OUT} />
          {[0, 1].map((i) => <Path key={i} d={`M${170 + i * 6} 58 q5 8 0 16`} stroke={colors.green} strokeWidth={2} fill="none" />)}
          <Rect x={136} y={102} width={44} height={30} rx={5} fill="#F2B233" {...ST} strokeWidth={2} />
          <Txt x={158} y={121} text="AED" size={9} color={OUT} />
          <Lbl x={74} y={18} text="911 ON SPEAKER, GET AED" color={colors.gold} size={8} />
        </G>
      )}
      <Steps labels={['Tap', 'Look', 'Call']} active={step} x={44} y={130} w={36} color={colors.orange} />
    </G>
  );
}

/** hands on lower half of breastbone; side cross-section with depth ruler and rate */
export function Fa4Compress({ t }: VP) {
  const beat = (t * 110) / 60;
  const ph = beat % 1;
  const dep = ph < 0.5 ? Math.sin((ph / 0.5) * Math.PI) : 0;
  const n = (Math.floor(beat) % 30) + 1;
  const px = 9; // px per cm
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill="#1B2229" />
      {/* top view: where */}
      <TopBody x={44} y={84} s={0.9} />
      <Path d="M40 52 L48 52 L49 78 L44 84 L39 78 Z" fill="#FFFFFF" opacity={0.25} stroke="#FFFFFF" strokeWidth={1} strokeDasharray="2 2" />
      <Ellipse cx={44} cy={74} rx={8} ry={7} fill="#C0855E" stroke={OUT} strokeWidth={1.8} opacity={0.95} />
      <Lbl x={42} y={138} text="lower breastbone" size={7} />
      {/* side view: how deep */}
      <G>
        <Rect x={98} y={96} width={70} height={30} rx={6} fill="#5A6A7A" />
        <Path d={`M100 ${74 + dep * 5.5 * px * 0.5} Q133 ${68 + dep * 5.5 * px} 166 ${74 + dep * 5.5 * px * 0.5} L166 96 L100 96 Z`} fill={SKIN} {...ST} strokeWidth={2} />
        <Rect x={124} y={44 + dep * 5.5 * px} width={18} height={24} rx={4} fill="#C0855E" stroke={OUT} strokeWidth={1.8} />
        <Path d={`M133 ${44 + dep * 5.5 * px} L133 22`} stroke={OUT} strokeWidth={6} strokeLinecap="round" />
        <Path d={`M133 ${44 + dep * 5.5 * px} L133 22`} stroke={SHIRT} strokeWidth={3.5} strokeLinecap="round" />
        {/* ruler */}
        <Rect x={176} y={68} width={10} height={6 * px} fill="#2A333C" stroke="#5D6B78" strokeWidth={1} />
        <Rect x={176} y={68 + 5 * px} width={10} height={1 * px} fill={colors.green} />
        <Path d={`M172 ${68 + dep * 5.5 * px} l4 0`} stroke={colors.gold} strokeWidth={3} />
        <Txt x={181} y={64} text="0" size={6.5} color={colors.textDim} />
        <Txt x={194} y={68 + 5.5 * px + 3} text="5-6" size={6.5} color={colors.green} anchor="end" />
        {ph > 0.55 && <Arrow x1={152} y1={70} x2={152} y2={52} color={colors.blue} w={1.6} />}
        {ph > 0.55 && <Txt x={160} y={46} text="recoil" size={6.5} color={colors.blue} />}
      </G>
      <Lbl x={134} y={12} text={`${n}/30  ·  100-120 /min`} color={colors.gold} size={8} />
      <Lbl x={142} y={138} text="5-6 cm (2-2.4 in)" color={colors.green} size={7} />
    </G>
  );
}

/** head tilt + chin lift opens the airway; 2 breaths ~1 s, chest rises */
export function Fa4Breaths({ t }: VP) {
  const T = t % 7;
  const tilt = eseg(T, 0.6, 1.6) * 28;
  const open = tilt > 18;
  const br = T > 2.2 && T < 3.2 ? seg(T, 2.2, 3.2) : T > 3.8 && T < 4.8 ? seg(T, 3.8, 4.8) : 0;
  const rise = br > 0 ? Math.sin(br * Math.PI) : 0;
  const nb = T < 3.5 ? 1 : 2;
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill="#1B2229" />
      <Line x1={6} y1={116} x2={194} y2={116} stroke="#3C4A57" strokeWidth={2} />
      {/* body lying, side view */}
      <Path d={`M74 108 Q110 ${96 - rise * 8} 150 104 L190 106 L190 116 L74 116 Z`} fill={SHIRT} {...ST} strokeWidth={2} />
      <G transform={`rotate(${-tilt} 60 100)`}>
        <Circle cx={52} cy={92} r={18} fill={SKIN} {...ST} strokeWidth={2} />
        <Path d="M38 88 Q36 72 52 74" stroke={HAIR} strokeWidth={5} fill="none" />
        <Path d="M66 80 l8 -2 l-4 6" fill={SKIN} stroke={OUT} strokeWidth={1.6} />
        <Path d="M68 94 Q78 98 72 108" fill={SKIN} stroke={OUT} strokeWidth={2} />
        <Ellipse cx={62 + (open ? 3 : 0)} cy={open ? 92 : 98} rx={6} ry={3.5} fill={open ? '#D46A6A' : colors.red} stroke={OUT} strokeWidth={1} />
      </G>
      <Path d="M66 108 L96 110" stroke={open ? '#9ED4F5' : '#5D6B78'} strokeWidth={4} strokeLinecap="round" />
      {/* rescuer hands: forehead + chin */}
      <Hand x={44 - tilt * 0.2} y={72 + tilt * 0.1} r={5} />
      <Hand x={74} y={110 - tilt * 0.3} r={4} />
      {rise > 0.05 && [0, 1, 2].map((i) => <Circle key={i} cx={80 + i * 10} cy={80 - rise * 6} r={2 + rise * 2} fill="#9ED4F5" opacity={rise} />)}
      <Lbl x={100} y={12} text={open ? `BREATH ${nb} OF 2: 1 SECOND` : 'HEAD TILT, CHIN LIFT'} color={colors.orange} size={8} />
      <Lbl x={130} y={70} text={rise > 0.2 ? 'chest rises' : open ? 'airway open' : 'tongue blocks'} color={open ? colors.green : colors.red} size={7.5} />
      <Lbl x={100} y={136} text="30 pushes : 2 breaths · pause < 10 s" size={7.5} />
    </G>
  );
}

/** AED: on, bare chest, pads, plug, clear for analysis and shock, push again */
export function Fa4Aed({ t }: VP) {
  const T = t % 10;
  const step = phaseOf(T, [1.5, 3.5, 5, 7.5, 10]);
  const p1 = eseg(T, 1.6, 2.4);
  const p2 = eseg(T, 2.6, 3.4);
  const shock = T > 6.6 && T < 7.1;
  const resume = step === 4;
  const beat = resume ? Math.abs(Math.sin(t * 6)) : 0;
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill={shock ? '#3A3A20' : '#2E3640'} />
      <TopBody x={70} y={84} s={1} shirtOff={step > 0} />
      {/* AED */}
      <Rect x={140} y={86} width={52} height={48} rx={8} fill="#F2B233" {...ST} strokeWidth={2} />
      <Circle cx={152} cy={98} r={6} fill={step >= 1 ? colors.green : '#4A5560'} stroke={OUT} strokeWidth={1.5} />
      <Circle cx={180} cy={98} r={7} fill={step === 3 ? (Math.floor(t * 4) % 2 ? '#FFE066' : colors.orange) : '#7A4A20'} stroke={OUT} strokeWidth={1.5} />
      <Rect x={146} y={110} width={40} height={18} rx={3} fill="#2A2F35" />
      {/* pads: patient's upper right (screen left), patient's left side */}
      {p1 > 0 && (
        <G transform={`translate(${lerp(150, 58, p1)} ${lerp(118, 62, p1)})`}>
          <Rect x={-7} y={-9} width={14} height={18} rx={3} fill="#F4F4F0" stroke={OUT} strokeWidth={1.5} />
        </G>
      )}
      {p2 > 0 && (
        <G transform={`translate(${lerp(176, 94, p2)} ${lerp(118, 90, p2)}) rotate(-20)`}>
          <Rect x={-7} y={-9} width={14} height={18} rx={3} fill="#F4F4F0" stroke={OUT} strokeWidth={1.5} />
        </G>
      )}
      {step >= 2 && (
        <G>
          <Path d="M58 70 Q100 110 150 124" stroke="#1B2229" strokeWidth={2} fill="none" />
          <Path d="M94 98 Q120 120 150 126" stroke="#1B2229" strokeWidth={2} fill="none" />
        </G>
      )}
      {step === 3 && (
        <G>
          <Lbl x={70} y={142} text="EVERYONE CLEAR!" color={colors.red} size={8} />
          <Path d="M24 40 l8 -8 M24 32 l8 8" stroke={colors.red} strokeWidth={2} />
        </G>
      )}
      {shock && <Path d="M70 70 l-8 12 l8 0 l-6 12" stroke="#FFE066" strokeWidth={3} fill="none" />}
      {resume && <Ellipse cx={70} cy={80} rx={7} ry={6 - beat} fill="#C0855E" stroke={OUT} strokeWidth={1.8} />}
      <Lbl x={100} y={12} text={['TURN IT ON', 'BARE, DRY CHEST + PADS', 'PLUG IN', 'ANALYZING: HANDS OFF', 'SHOCK, THEN PUSH AGAIN'][step]} color={colors.orange} size={8} />
      {step >= 1 && step < 3 && <Lbl x={30} y={50} text="upper right" size={6.5} />}
      {step >= 1 && step < 3 && <Lbl x={118} y={66} text="left side" size={6.5} />}
    </G>
  );
}

/** adult / child / infant: same rate, different hands and depth */
export function Fa4KidsCpr({ t }: VP) {
  const beat = (t * 110) / 60;
  const ph = beat % 1;
  const dep = ph < 0.5 ? Math.sin((ph / 0.5) * Math.PI) : 0;
  const cols = [
    { x: 34, label: 'ADULT', hands: 'two hands', cm: 5.5, d: '5-6 cm', s: 0.62 },
    { x: 100, label: 'CHILD', hands: '1 or 2 hands', cm: 5, d: 'about 5 cm', s: 0.5 },
    { x: 166, label: 'INFANT', hands: 'two thumbs', cm: 4, d: 'about 4 cm', s: 0.38 },
  ];
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill="#1B2229" />
      {cols.map((c, i) => (
        <G key={c.label}>
          <TopBody x={c.x} y={70} s={c.s} />
          {i < 2 ? (
            <Ellipse cx={c.x} cy={70 - 8 * c.s + dep * 2} rx={9 * c.s + 2} ry={8 * c.s + 2} fill="#C0855E" stroke={OUT} strokeWidth={1.5} />
          ) : (
            <G>
              <Ellipse cx={c.x - 3} cy={64 + dep} rx={2.4} ry={3.4} fill="#C0855E" stroke={OUT} strokeWidth={1.2} />
              <Ellipse cx={c.x + 3} cy={64 + dep} rx={2.4} ry={3.4} fill="#C0855E" stroke={OUT} strokeWidth={1.2} />
            </G>
          )}
          <Rect x={c.x - 4} y={98} width={8} height={6 * 4} fill="#2A333C" stroke="#5D6B78" strokeWidth={1} />
          <Rect x={c.x - 4} y={98} width={8} height={dep * c.cm * 4} fill={colors.gold} />
          <Lbl x={c.x} y={12} text={c.label} color={colors.orange} size={8} />
          <Txt x={c.x} y={134} text={c.d} size={7.5} color={colors.green} />
          <Txt x={c.x} y={144} text={c.hands} size={6.5} color={colors.textDim} />
        </G>
      ))}
      <Lbl x={100} y={28} text="all: 100-120 a minute, 1/3 chest depth" size={7} />
    </G>
  );
}

/* ---------------- fa-5 ---------------- */

function ArmTop({ x0, x1, y, sk = SKIN, nail = '#E8A8A0' }: { x0: number; x1: number; y: number; sk?: string; nail?: string }) {
  return (
    <G>
      <Path d={`M${x0} ${y} L${x1} ${y}`} stroke={OUT} strokeWidth={17} strokeLinecap="round" />
      <Path d={`M${x0} ${y} L${x1} ${y}`} stroke={SKIN} strokeWidth={13} strokeLinecap="round" />
      <Path d={`M${x1 - 2} ${y - 9} Q${x1 + 18} ${y - 12} ${x1 + 26} ${y - 6} L${x1 + 30} ${y + 4} Q${x1 + 20} ${y + 12} ${x1 - 2} ${y + 9} Z`} fill={sk} stroke={OUT} strokeWidth={2} />
      <Ellipse cx={x1 + 28} cy={y - 3} rx={2.6} ry={2.2} fill={nail} stroke={OUT} strokeWidth={0.8} />
    </G>
  );
}

/** circulation, sensation, movement: nail press and refill timer */
export function Fa5Csm({ t }: VP) {
  const T = t % 8;
  const bad = T >= 4;
  const local = T % 4;
  const press = local > 0.5 && local < 1.4;
  const dur = bad ? 3.4 : 1.1;
  const since = local - 1.4;
  const white = press ? 1 : since > 0 ? clamp(1 - since / dur) : 0;
  const nail = lerpColor(bad ? '#C8C0D0' : '#E8A8A0', '#FFFFFF', white);
  const sk = bad ? '#D0C8D0' : SKIN;
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill="#1B2229" />
      <ArmTop x0={10} x1={110} y={84} sk={sk} nail={nail} />
      {bad && (
        <G>
          <Rect x={40} y={70} width={12} height={28} rx={3} fill="#F2B8A8" stroke={OUT} strokeWidth={1.5} />
          <Lbl x={46} y={110} text="tie too tight" color={colors.red} size={7} />
        </G>
      )}
      <G transform={`translate(${138} ${81 - (press ? 0 : 10)})`}>
        <Path d="M0 0 L0 -22" stroke={OUT} strokeWidth={10} strokeLinecap="round" />
        <Path d="M0 0 L0 -22" stroke="#C0855E" strokeWidth={7} strokeLinecap="round" />
      </G>
      <Rect x={150} y={30} width={46} height={46} rx={8} fill="#232C35" />
      <Txt x={173} y={50} text={since > 0 ? `${Math.min(since, dur).toFixed(1)}s` : press ? 'press' : '...'} size={11} color={since >= dur ? (bad ? colors.red : colors.green) : colors.gold} />
      <Txt x={173} y={66} text="refill" size={7} color={colors.textDim} />
      {since >= dur && (bad ? <Cross x={173} y={92} r={8} /> : <Check x={173} y={92} r={8} />)}
      <Lbl x={100} y={12} text={bad ? 'SLOW, PALE, NUMB: LOOSEN' : 'PINK IN UNDER 2 s = GOOD'} color={bad ? colors.red : colors.green} size={8} />
      <Steps labels={['Circ', 'Sense', 'Move']} active={Math.floor(t % 3)} x={30} y={128} w={44} color={colors.blue} />
    </G>
  );
}

/** a short splint makes a hinge; a long one locks the joint above and below */
export function Fa5Joints({ t }: VP) {
  const T = t % 7;
  const longOne = T > 3.5;
  const wob = !longOne ? Math.sin(t * 6) * 8 : 0;
  const slide = longOne ? eseg(T, 3.5, 4.4) : eseg(T, 0.2, 1);
  const x0 = longOne ? lerp(-60, 30, slide) : lerp(-40, 70, slide);
  const w = longOne ? 140 : 62;
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill="#1B2229" />
      {/* upper arm + elbow, forearm with break, wrist + hand */}
      <G transform={`rotate(${wob * 0.3} 100 80)`}>
        <ArmTop x0={40} x1={150} y={80} />
      </G>
      <Path d="M40 80 L10 30" stroke={OUT} strokeWidth={17} strokeLinecap="round" />
      <Path d="M40 80 L10 30" stroke={SHIRT} strokeWidth={13} strokeLinecap="round" />
      <Ellipse cx={95} cy={80} rx={12} ry={9} fill="#8A5A9A" opacity={0.5} />
      <Path d="M93 72 l3 6 l-2 4 l3 6" stroke="#6A3A5A" strokeWidth={1.5} fill="none" />
      <Rect x={x0} y={92} width={w} height={9} rx={2} fill={WOOD} stroke={OUT} strokeWidth={1.8} />
      <Lbl x={40} y={118} text="elbow" size={7} />
      <Lbl x={150} y={118} text="wrist" size={7} />
      <Lbl x={95} y={58} text="break" color={colors.red} size={7} />
      {T > 1.2 && T < 3.5 && <Cross x={176} y={38} r={9} />}
      {T > 4.6 && <Check x={176} y={38} r={9} />}
      <Lbl x={100} y={12} text={longOne ? 'LOCK THE JOINT ABOVE AND BELOW' : 'TOO SHORT: STILL A HINGE'} color={longOne ? colors.green : colors.red} size={8} />
      <Lbl x={100} y={138} text="support as found, pad, don't straighten" size={7} />
    </G>
  );
}

/** ties above and below (never on the break), snug, then recheck and loosen */
export function Fa5TieRecheck({ t }: VP) {
  const T = t % 9;
  const step = phaseOf(T, [3, 6, 9]);
  const tight = step === 1 || (step === 2 && T < 6.8);
  const sk = tight && T > 4 ? '#D0C8D0' : SKIN;
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill="#1B2229" />
      <ArmTop x0={30} x1={150} y={76} sk={sk} />
      <Ellipse cx={92} cy={76} rx={12} ry={9} fill="#8A5A9A" opacity={0.5} />
      <Rect x={20} y={88} width={150} height={9} rx={2} fill={WOOD} stroke={OUT} strokeWidth={1.8} />
      {[52, 132].map((x, i) => (
        <Rect key={x} x={x - 5} y={66 + (i === 1 && tight ? 2 : 0)} width={10} height={34 - (i === 1 && tight ? 4 : 0)} rx={2} fill={i === 1 && tight ? '#F2B8A8' : '#F2EEE8'} stroke={OUT} strokeWidth={1.6} />
      ))}
      {step === 0 && (
        <G opacity={0.4 + 0.6 * Math.abs(Math.sin(t * 3))}>
          <Rect x={87} y={66} width={10} height={34} rx={2} fill="#F2EEE8" stroke={colors.red} strokeWidth={1.6} strokeDasharray="2 2" />
          <Cross x={92} y={54} r={7} />
        </G>
      )}
      {step === 0 && <Lbl x={100} y={12} text="TIE ABOVE AND BELOW, NOT ON IT" color={colors.orange} size={8} />}
      {step === 1 && <Lbl x={100} y={12} text="RECHECK: PALE, COLD, TINGLING?" color={colors.red} size={8} />}
      {step === 2 && <Lbl x={100} y={12} text={tight ? 'LOOSEN THAT TIE...' : 'PINK AGAIN: SNUG, NOT TIGHT'} color={tight ? colors.gold : colors.green} size={8} />}
      {step === 2 && !tight && <Check x={180} y={60} r={8} />}
      <Lbl x={100} y={130} text="snug = one finger fits under" size={7.5} />
    </G>
  );
}

/** collarbone / forearm: sling with the wrist a little higher than the elbow, then a binder */
export function Fa5Sling({ t }: VP) {
  const T = t % 7;
  const sling = eseg(T, 0.8, 2);
  const lift = eseg(T, 2.4, 3.4);
  const band = eseg(T, 4, 5);
  const hy = lerp(104, 92, lift);
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill="#1B2229" />
      <Path d="M60 60 Q66 50 84 48 L116 48 Q134 50 140 60 L144 150 L56 150 Z" fill="#E0603A" {...ST} strokeWidth={2} />
      <Circle cx={100} cy={30} r={16} fill={SKIN} {...ST} strokeWidth={2} />
      <Path d="M106 52 Q118 48 130 54" stroke="#6A3A5A" strokeWidth={2.5} fill="none" />
      <Path d="M136 62 L140 102" stroke={OUT} strokeWidth={13} strokeLinecap="round" />
      <Path d="M136 62 L140 102" stroke="#E0603A" strokeWidth={10} strokeLinecap="round" />
      <Path d={`M140 102 L80 ${hy}`} stroke={OUT} strokeWidth={12} strokeLinecap="round" />
      <Path d={`M140 102 L80 ${hy}`} stroke={SKIN} strokeWidth={9} strokeLinecap="round" />
      <Ellipse cx={76} cy={hy} rx={8} ry={6} fill={SKIN} stroke={OUT} strokeWidth={1.6} />
      {sling > 0 && (
        <G opacity={sling}>
          <Path d={`M66 ${hy - 10} L150 96 L144 118 L70 ${hy + 12} Z`} fill="#3A7BC8" opacity={0.85} stroke={OUT} strokeWidth={1.6} />
          <Path d={`M68 ${hy - 10} L86 52 M148 96 L114 52`} stroke="#3A7BC8" strokeWidth={4} />
        </G>
      )}
      {band > 0 && <Rect x={56} y={106} width={88 * band} height={14} rx={3} fill="#5A6A7A" stroke={OUT} strokeWidth={1.6} />}
      {lift > 0.5 && <Lbl x={44} y={hy - 2} text="wrist higher" color={colors.green} size={7} />}
      <Lbl x={100} y={140} text={band > 0.5 ? 'band holds arm to chest' : 'support the arm, never realign'} size={7.5} />
      <Lbl x={160} y={30} text="collarbone" color={colors.red} size={7} />
    </G>
  );
}

/** Rest, Ice (in cloth, 20 min max), Compression (toes toward heart), Elevation (above heart) */
export function Fa5Rice({ t }: VP) {
  const T = t % 12;
  const step = phaseOf(T, [3, 6, 9, 12]);
  const loc = T % 3;
  const min = Math.floor(seg(loc, 0.3, 2.6) * 20);
  const wrapK = seg(loc, 0.3, 2.4);
  const lift = step === 3 ? eseg(loc, 0.3, 1.4) : 0;
  const fy = 96 - lift * 34;
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill="#1B2229" />
      <Line x1={6} y1={112} x2={194} y2={112} stroke="#3C4A57" strokeWidth={2} />
      {/* lying side view */}
      <Circle cx={22} cy={98} r={9} fill={SKIN} {...ST} strokeWidth={1.8} />
      <Path d="M30 102 L96 106" stroke={OUT} strokeWidth={15} strokeLinecap="round" />
      <Path d="M30 102 L96 106" stroke={SHIRT} strokeWidth={11} strokeLinecap="round" />
      <Path d={`M96 106 L156 ${fy + 4}`} stroke={OUT} strokeWidth={12} strokeLinecap="round" />
      <Path d={`M96 106 L156 ${fy + 4}`} stroke={PANTS} strokeWidth={8} strokeLinecap="round" />
      <Path d={`M154 ${fy + 4} L170 ${fy + 2} L172 ${fy - 12}`} stroke={OUT} strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <Path d={`M154 ${fy + 4} L170 ${fy + 2} L172 ${fy - 12}`} stroke={SKIN} strokeWidth={6.5} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <Ellipse cx={162} cy={fy + 4} rx={8} ry={6} fill="#8A5A9A" opacity={0.45} />
      {step === 3 && lift > 0.1 && [0, 1].map((i) => <Rect key={i} x={146} y={100 - i * 12 - (i ? lift * 10 : 0)} width={30} height={11} rx={5} fill="#C8C2B8" stroke={OUT} strokeWidth={1.4} />)}
      {step >= 3 && <Line x1={6} y1={98} x2={194} y2={98} stroke={colors.red} strokeWidth={1.4} strokeDasharray="4 3" />}
      {step === 3 && <Txt x={60} y={92} text="heart level" size={7} color={colors.red} />}
      {step === 1 && (
        <G>
          <Rect x={150} y={fy - 10} width={24} height={20} rx={5} fill="#F2EEE8" stroke={OUT} strokeWidth={1.6} />
          <Lbl x={162} y={fy - 24} text={`${min} min`} color={min >= 20 ? colors.red : colors.gold} size={8} />
          <Lbl x={100} y={40} text="ice wrapped in cloth, 20 min max" size={7.5} />
        </G>
      )}
      {step === 2 && (
        <G>
          <Path d={`M${174 - wrapK * 30} ${fy - 6} L174 ${fy - 6} L174 ${fy + 10} L${174 - wrapK * 30} ${fy + 10} Z`} fill="#D8B48C" stroke={OUT} strokeWidth={1.4} />
          <Arrow x1={176} y1={70} x2={140} y2={70} color={colors.gold} w={2} />
          <Lbl x={100} y={40} text="wrap from toes toward the heart" size={7.5} />
        </G>
      )}
      {step === 0 && <Lbl x={100} y={40} text="stop, sit, don't walk it off" size={7.5} />}
      <Steps labels={['Rest', 'Ice', 'Comp', 'Elev']} active={step} x={20} y={8} w={38} color={colors.blue} />
    </G>
  );
}

function Sun({ x, y, t }: { x: number; y: number; t: number }) {
  return (
    <G>
      <Circle cx={x} cy={y} r={10} fill="#FFE066" stroke={OUT} strokeWidth={1.6} />
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2 + t * 0.5;
        return <Path key={i} d={`M${x + Math.cos(a) * 13} ${y + Math.sin(a) * 13} L${x + Math.cos(a) * 18} ${y + Math.sin(a) * 18}`} stroke="#FFC93C" strokeWidth={2} strokeLinecap="round" />;
      })}
    </G>
  );
}

/** heat exhaustion: sweaty, clammy, dizzy -> shade, gear off, lie down, sip */
export function Fa5HeatEx({ t }: VP) {
  const T = t % 9;
  const step = phaseOf(T, [2.5, 5, 9]);
  const mv = eseg(T, 2.5, 3.6);
  const px = lerp(150, 60, mv);
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill="#F2C98A" />
      <Rect x={0} y={118} width={200} height={32} fill="#B8945A" />
      <Sun x={176} y={22} t={t} />
      <Ellipse cx={56} cy={120} rx={52} ry={8} fill="rgba(20,30,20,0.35)" />
      <Rect x={50} y={60} width={10} height={60} fill="#6A4A2A" stroke={OUT} strokeWidth={1.6} />
      <Circle cx={56} cy={46} r={36} fill="#4A7A3A" stroke={OUT} strokeWidth={1.6} />
      {step < 2 ? (
        <G>
          <SidePerson x={px} y={120} s={0.8} arms="down" shirt={step === 0 ? '#F2E040' : '#C8C2B8'} sk="#E8C0A8" lean={6} />
          {step === 0 && <Path d={`M${px - 10} 26 Q${px + 4} 14 ${px + 16} 26 Z`} fill="#F2B233" stroke={OUT} strokeWidth={1.6} />}
          {[0, 1].map((i) => <Path key={i} d={`M${px + 4 + i * 10} ${36 + ((t * 18 + i * 6) % 12)} q1 3 0 4`} stroke="#5AA6D6" strokeWidth={2} fill="none" />)}
        </G>
      ) : (
        <G>
          <Path d="M28 114 L96 114" stroke={OUT} strokeWidth={12} strokeLinecap="round" />
          <Path d="M28 114 L96 114" stroke="#C8C2B8" strokeWidth={8.5} strokeLinecap="round" />
          <Circle cx={22} cy={110} r={8} fill="#E8C0A8" stroke={OUT} strokeWidth={1.6} />
          <Rect x={30} y={92} width={8} height={14} rx={3} fill="#4AB0E8" stroke={OUT} strokeWidth={1.4} transform="rotate(-40 34 99)" />
          <Rect x={52} y={106} width={18} height={6} rx={2} fill="#7AC0E8" stroke={OUT} strokeWidth={1} />
          <Lbl x={100} y={92} text="small sips, cool cloth" color={OUT} bg="rgba(255,255,255,0.85)" size={7.5} />
        </G>
      )}
      <Lbl x={100} y={10} text={['SWEATY, CLAMMY, DIZZY, SICK', 'SHADE, HAT AND VEST OFF', 'LIE DOWN, SIP WATER'][step]} color={colors.orange} size={8} />
      <Lbl x={140} y={138} text="worse or confused? 911" color={colors.red} size={7} />
    </G>
  );
}

/** heatstroke: hot + confused -> 911 and cool fast: cold-water tub, or packs at neck, armpits, groin */
export function Fa5Heatstroke({ t }: VP) {
  const T = t % 10;
  const tub = T < 5;
  const local = T % 5;
  const temp = 106 - seg(local, 0.8, 4.4) * 4;
  const k = (temp - 98) / 10;
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill="#1B2229" />
      {tub ? (
        <G>
          <Rect x={30} y={80} width={110} height={44} rx={10} fill="#5A6A7A" stroke={OUT} strokeWidth={2} />
          <Rect x={36} y={86} width={98} height={32} rx={8} fill="#8ED0F0" />
          <Circle cx={48} cy={82} r={10} fill={lerpColor('#E2AE88', '#E8705A', clamp(k))} stroke={OUT} strokeWidth={1.6} />
          {[0, 1, 2].map((i) => <Rect key={i} x={70 + i * 20} y={90 + (i % 2) * 8} width={9} height={8} rx={1.5} fill="#F2FBFF" stroke="#8ABCD8" strokeWidth={1} />)}
          <Lbl x={85} y={136} text="cold-water immersion: fastest" color={colors.blue} size={7.5} />
        </G>
      ) : (
        <G>
          <TopBody x={86} y={86} s={0.95} sk={lerpColor('#E2AE88', '#E8705A', clamp(k))} />
          {[
            [86, 30],
            [62, 52],
            [110, 52],
            [86, 120],
          ].map(([x, y], i) => (
            <Rect key={i} x={x - 8} y={y - 6} width={16} height={12} rx={4} fill="#9ED4F5" stroke={OUT} strokeWidth={1.4} />
          ))}
          <Lbl x={144} y={30} text="neck" size={7} />
          <Lbl x={30} y={52} text="armpits" size={7} />
          <Lbl x={140} y={120} text="groin" size={7} />
          {[0, 1, 2].map((i) => {
            const x = 190 - ((t * 120 + i * 40) % 120);
            return <Path key={i} d={`M${x} ${70 + i * 10} q-6 -3 -12 0 t-12 0`} stroke="#F2EEE8" strokeWidth={1.6} fill="none" />;
          })}
          <Lbl x={86} y={142} text="no tub: ice packs + wet skin + fan" color={colors.blue} size={7.5} />
        </G>
      )}
      <Thermo x={176} y={40} h={64} v={k} color={temp >= 104 ? colors.red : colors.orange} />
      <Txt x={176} y={30} text={`${temp.toFixed(0)}°F`} size={8} color={temp >= 104 ? colors.red : colors.text} />
      <Lbl x={100} y={10} text="HOT + CONFUSED = HEATSTROKE: 911" color={colors.red} size={8} />
      {local > 4 && <Lbl x={140} y={118} text="out at ~102°F" color={colors.green} size={7} />}
    </G>
  );
}

/** hypothermia: shelter, wet clothes off, pad under, bag + hat, warm core; never rub, no alcohol */
export function Fa5Hypo({ t }: VP) {
  const T = t % 10;
  const step = phaseOf(T, [2.5, 5, 7.5, 10]);
  const shiver = step < 3 ? Math.sin(t * 40) * 0.8 : 0;
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill={step === 0 ? '#2A3440' : '#5A3A20'} />
      {step === 0 &&
        Array.from({ length: 16 }, (_, i) => {
          const x = (i * 29) % 200;
          const y = ((t * 120 + i * 41) % 150);
          return <Line key={i} x1={x} y1={y} x2={x - 3} y2={y + 8} stroke="#8EB4D4" strokeWidth={1.4} opacity={0.7} />;
        })}
      <G transform={`translate(${shiver} 0)`}>
        {step >= 2 && <Rect x={20} y={88} width={150} height={30} rx={6} fill="#3A9E6A" stroke={OUT} strokeWidth={1.6} />}
        <Path d="M50 100 L140 100" stroke={OUT} strokeWidth={16} strokeLinecap="round" />
        <Path d="M50 100 L140 100" stroke={step >= 1 ? '#C8C2B8' : '#2A5A8A'} strokeWidth={12} strokeLinecap="round" />
        {step === 0 && [0, 1, 2].map((i) => <Ellipse key={i} cx={70 + i * 24} cy={96} rx={2} ry={3} fill="#9ED4F5" />)}
        <Circle cx={40} cy={98} r={10} fill="#C8C8D8" stroke={OUT} strokeWidth={1.6} />
        {step >= 3 && (
          <G>
            <Rect x={48} y={86} width={110} height={26} rx={12} fill="#C86A2A" opacity={0.92} stroke={OUT} strokeWidth={1.6} />
            <Path d="M30 92 Q38 84 48 90 L48 106 Q38 112 30 104 Z" fill="#8A3A3A" stroke={OUT} strokeWidth={1.4} />
            {[66, 92].map((x) => <Rect key={x} x={x - 7} y={92} width={14} height={10} rx={3} fill="#F0524F" stroke={OUT} strokeWidth={1.2} />)}
          </G>
        )}
      </G>
      <Lbl x={100} y={10} text={['SHIVERING, SLURRED: GET SHELTER', 'STRIP WET CLOTHES', 'INSULATE FROM THE GROUND', 'BAG, HAT, WARM THE CORE'][step]} color={colors.orange} size={8} />
      <G>
        <Cross x={142} y={40} r={8} />
        <Txt x={142} y={58} text="no rubbing" size={6.5} color={colors.red} />
        <Cross x={182} y={40} r={8} />
        <Txt x={182} y={58} text="no alcohol" size={6.5} color={colors.red} />
      </G>
      <Lbl x={100} y={138} text={step === 3 ? 'warm sweet drink only if alert' : 'handle gently'} size={7.5} />
    </G>
  );
}

/** Extra lesson visuals. Key = the `visual` id used on a LessonSlide. */
export const firstAidBVisuals: Record<string, ComponentType<VP>> = {
  fa4ChokeSign: Fa4ChokeSign,
  fa4BlowsThrusts: Fa4BlowsThrusts,
  fa4InfantChoke: Fa4InfantChoke,
  fa4CheckCall: Fa4CheckCall,
  fa4Compress: Fa4Compress,
  fa4Breaths: Fa4Breaths,
  fa4Aed: Fa4Aed,
  fa4KidsCpr: Fa4KidsCpr,
  fa5Csm: Fa5Csm,
  fa5Joints: Fa5Joints,
  fa5TieRecheck: Fa5TieRecheck,
  fa5Sling: Fa5Sling,
  fa5Rice: Fa5Rice,
  fa5HeatEx: Fa5HeatEx,
  fa5Heatstroke: Fa5Heatstroke,
  fa5Hypo: Fa5Hypo,
};
