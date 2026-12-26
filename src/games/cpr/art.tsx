import { Circle, Ellipse, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import type { Pt } from '../shared/scene';
import { CHEST, ELBOW, FLOOR, HIP, INF, INF_K, STAND, UI } from './cprSim';

export const OUT = '#0C1014';
export const SKIN = '#E2AE88';
export const SKIN_D = '#B98260';
export const SHIRT = '#3A7BC8';
export const SHIRT_D = '#285A96';
const PANTS = '#3A4048';
const HAIR = '#3B2A20';

function hex(c: string) {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function mix(a: string, b: string, t: number) {
  const k = Math.max(0, Math.min(1, t));
  const A = hex(a);
  const B = hex(b);
  return `#${A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join('')}`;
}

export function T({ x, y, text, size = 13, color = colors.text, anchor = 'middle' }: { x: number; y: number; text: string; size?: number; color?: string; anchor?: 'start' | 'middle' | 'end' }) {
  return (
    <SvgText x={x} y={y} fontSize={size} fontFamily={fonts.heavy} fontWeight="800" fill={color} textAnchor={anchor}>
      {text}
    </SvgText>
  );
}

/* ================= FLOOR (top-down) ================= */

export function FloorBg({ kind }: { kind: 'gym' | 'tile' | 'pool' | 'home' }) {
  const base = kind === 'gym' ? '#3A3027' : kind === 'pool' ? '#3F6E80' : kind === 'home' ? '#4A3A2C' : '#2E3640';
  const line = kind === 'gym' ? '#2E261F' : kind === 'pool' ? '#36606F' : kind === 'home' ? '#3E3024' : '#262D35';
  return (
    <G>
      <Rect x={-800} y={-800} width={2000} height={2240} fill={base} />
      {kind === 'tile' || kind === 'pool'
        ? Array.from({ length: 14 }, (_, i) => <Line key={`v${i}`} x1={i * 40 - 60} y1={-800} x2={i * 40 - 60} y2={1440} stroke={line} strokeWidth={3} />)
        : null}
      {Array.from({ length: 22 }, (_, i) => (
        <Line key={`h${i}`} x1={-800} y1={i * 40 - 120} x2={1200} y2={i * 40 - 120} stroke={line} strokeWidth={kind === 'gym' || kind === 'home' ? 4 : 3} />
      ))}
    </G>
  );
}

export type BodyProps = {
  scale: number;
  infant?: boolean;
  shirt: number;
  wet: number;
  rise: number;
  depth: number;
  tilt: number;
  guides: boolean;
  pale?: number;
  shirtColor?: string;
};

/** patient lying face up, head at the top. Drawn in adult body-local coordinates, scaled about the chest. */
export function FloorBody({ scale, infant, shirt, wet, rise, depth, tilt, guides, pale = 0.4, shirtColor = SHIRT }: BodyProps) {
  const sk = mix(SKIN, '#9FA9B8', pale);
  const sx = 1 + rise * 0.05;
  const dip = Math.min(1, depth / 6);
  const torso = 'M126 206 Q120 300 150 420 L250 420 Q280 300 274 206 Q240 188 200 190 Q160 188 126 206 Z';
  const shirtBottom = 196 + 230 * shirt;
  const headR = infant ? 46 : 36;
  return (
    <G transform={`translate(${CHEST.x} ${CHEST.y}) scale(${scale}) translate(${-CHEST.x} ${-CHEST.y})`}>
      {/* legs */}
      {[160, 202].map((x) => (
        <Rect key={x} x={x} y={404} width={38} height={infant ? 150 : 320} rx={16} fill={PANTS} stroke={OUT} strokeWidth={3} />
      ))}
      {/* arms */}
      {[
        'M130 214 L104 320 L112 432',
        'M270 214 L296 320 L288 432',
      ].map((d, i) => (
        <G key={i}>
          <Path d={d} stroke={OUT} strokeWidth={30} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <Path d={d} stroke={sk} strokeWidth={24} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </G>
      ))}
      {shirt > 0.5 && (
        <G>
          <Path d="M130 214 L118 262" stroke={OUT} strokeWidth={32} strokeLinecap="round" />
          <Path d="M270 214 L282 262" stroke={OUT} strokeWidth={32} strokeLinecap="round" />
          <Path d="M130 214 L118 262" stroke={shirtColor} strokeWidth={27} strokeLinecap="round" />
          <Path d="M270 214 L282 262" stroke={shirtColor} strokeWidth={27} strokeLinecap="round" />
        </G>
      )}
      {/* neck + torso */}
      <Rect x={184} y={168} width={32} height={36} fill={sk} stroke={OUT} strokeWidth={3} />
      <G transform={`translate(200 0) scale(${sx} 1) translate(-200 0)`}>
        <Path d={torso} fill={sk} stroke={OUT} strokeWidth={3} />
        {/* bare chest landmarks */}
        <Path d="M148 214 Q172 206 194 214 M206 214 Q228 206 252 214" stroke={SKIN_D} strokeWidth={2.5} fill="none" />
        {[172, 228].map((x) => (
          <Circle key={x} cx={x} cy={FLOOR.nipY} r={4} fill="#B0705A" />
        ))}
        <Ellipse cx={FLOOR.navel.x} cy={FLOOR.navel.y} rx={4} ry={5} fill={SKIN_D} />
        {/* compression dimple */}
        {dip > 0.02 && <Ellipse cx={CHEST.x} cy={CHEST.y} rx={30 + dip * 18} ry={24 + dip * 14} fill={SKIN_D} opacity={dip * 0.5} />}
        {/* wet chest */}
        {wet > 0 &&
          Array.from({ length: 14 }, (_, i) => (
            <Ellipse key={i} cx={148 + ((i * 37) % 104)} cy={226 + ((i * 53) % 170)} rx={4} ry={6} fill="#9ED4F5" opacity={wet * 0.85} stroke="#5AA6D6" strokeWidth={1} />
          ))}
        {/* shirt (rolls up from the bottom when removed) */}
        {shirt > 0.02 && (
          <G>
            <Path d={`M126 206 Q122 ${Math.min(300, shirtBottom)} ${shirtBottom > 300 ? 150 : 128} ${shirtBottom} L${shirtBottom > 300 ? 250 : 272} ${shirtBottom} Q278 ${Math.min(300, shirtBottom)} 274 206 Q240 188 200 190 Q160 188 126 206 Z`} fill={shirtColor} stroke={OUT} strokeWidth={3} />
            <Path d="M180 192 Q200 214 220 192" fill={sk} stroke={OUT} strokeWidth={2.5} />
            {shirt < 0.98 && <Rect x={124} y={shirtBottom - 8} width={152} height={12} rx={6} fill={SHIRT_D} stroke={OUT} strokeWidth={2.5} />}
          </G>
        )}
        {/* anatomy guide: the breastbone, faint */}
        {guides && (
          <Path
            d={`M192 ${FLOOR.notch.y} L208 ${FLOOR.notch.y} L210 ${FLOOR.xiphoid.y - 14} L200 ${FLOOR.xiphoid.y} L190 ${FLOOR.xiphoid.y - 14} Z`}
            fill="#FFFFFF"
            opacity={0.14}
            stroke="#FFFFFF"
            strokeWidth={1.5}
            strokeDasharray="4 4"
          />
        )}
      </G>
      {/* head */}
      <G>
        <Circle cx={FLOOR.head.x} cy={FLOOR.head.y - (infant ? 6 : 0)} r={headR} fill={sk} stroke={OUT} strokeWidth={3} />
        <Path
          d={`M${200 - headR} ${FLOOR.head.y - 6} Q${200 - headR} ${FLOOR.head.y - headR - 8} 200 ${FLOOR.head.y - headR - 4} Q${200 + headR} ${FLOOR.head.y - headR - 8} ${200 + headR} ${FLOOR.head.y - 6} Q200 ${FLOOR.head.y - headR + 8} ${200 - headR} ${FLOOR.head.y - 6} Z`}
          fill={infant ? '#8A6A4A' : HAIR}
          stroke={OUT}
          strokeWidth={2.5}
        />
        <Path d="M184 138 q6 4 12 0 M204 138 q6 4 12 0" stroke={OUT} strokeWidth={2.5} fill="none" strokeLinecap="round" />
        <Path d={`M200 ${144 - tilt * 0.08} l-4 8 l8 0`} stroke={SKIN_D} strokeWidth={2.5} fill="none" strokeLinejoin="round" />
        <Ellipse cx={FLOOR.mouth.x} cy={FLOOR.mouth.y + (infant ? -2 : 0) - tilt * 0.06} rx={8} ry={3 + tilt * 0.06} fill="#5A2A2A" stroke={OUT} strokeWidth={2} />
      </G>
    </G>
  );
}

/** rescuer's hands (adult/child) or two thumbs (infant), seen from above. `depth` cm shrinks them a little. */
export function HandsTop({ x, y, depth, infant, child, ghost }: { x: number; y: number; depth: number; infant?: boolean; child?: boolean; ghost?: boolean }) {
  const k = 1 - Math.min(0.14, depth * 0.022);
  const op = ghost ? 0.9 : 1;
  if (infant) {
    return (
      <G transform={`translate(${x} ${y}) scale(${k})`} opacity={op}>
        <Path d="M-46 22 Q-40 -10 -14 -6 L-6 6 Q-18 26 -46 30 Z" fill={SKIN} stroke={OUT} strokeWidth={2.5} />
        <Path d="M46 22 Q40 -10 14 -6 L6 6 Q18 26 46 30 Z" fill={SKIN} stroke={OUT} strokeWidth={2.5} />
        <Ellipse cx={-7} cy={-2} rx={7} ry={11} fill={mix(SKIN, '#FFFFFF', 0.15)} stroke={OUT} strokeWidth={2.5} />
        <Ellipse cx={7} cy={-2} rx={7} ry={11} fill={mix(SKIN, '#FFFFFF', 0.15)} stroke={OUT} strokeWidth={2.5} />
      </G>
    );
  }
  return (
    <G transform={`translate(${x} ${y}) scale(${k})`} opacity={op}>
      <Ellipse cx={4} cy={6} rx={28} ry={32} fill="rgba(0,0,0,0.25)" />
      {/* bottom hand */}
      <Path d="M-22 18 Q-26 -14 -14 -30 L14 -30 Q26 -14 22 18 Q0 30 -22 18 Z" fill={mix(SKIN, '#000000', 0.08)} stroke={OUT} strokeWidth={2.5} />
      {!child && (
        <G>
          {/* top hand, fingers interlaced */}
          <Path d="M-20 14 Q-24 -10 -12 -24 L12 -24 Q24 -10 20 14 Q0 24 -20 14 Z" fill={SKIN} stroke={OUT} strokeWidth={2.5} />
          {[-12, -4, 4, 12].map((fx) => (
            <Path key={fx} d={`M${fx} -24 l0 -12`} stroke={OUT} strokeWidth={7} strokeLinecap="round" />
          ))}
          {[-12, -4, 4, 12].map((fx) => (
            <Path key={`s${fx}`} d={`M${fx} -24 l0 -12`} stroke={SKIN} strokeWidth={4.5} strokeLinecap="round" />
          ))}
        </G>
      )}
      <Path d="M-14 26 L-14 40 M14 26 L14 40" stroke={OUT} strokeWidth={14} strokeLinecap="round" />
      <Path d="M-14 26 L-14 40 M14 26 L14 40" stroke={SHIRT_D} strokeWidth={10} strokeLinecap="round" />
    </G>
  );
}

export function DepthGauge({ depth, band, ok, last, blind }: { depth: number; band: [number, number]; ok: [number, number]; last: number; blind: boolean }) {
  const x = 10;
  const y0 = 222;
  const per = 22;
  const yy = (cm: number) => y0 + cm * per;
  return (
    <G>
      <Rect x={x} y={196} width={62} height={216} rx={12} fill="rgba(12,16,20,0.82)" stroke="#2E3944" strokeWidth={2} />
      <T x={x + 31} y={213} text="DEPTH" size={11} color={colors.textDim} />
      {!blind && (
        <G>
          <Rect x={x + 8} y={yy(ok[0])} width={20} height={(ok[1] - ok[0]) * per} fill={colors.green} opacity={0.25} />
          <Rect x={x + 8} y={yy(band[0])} width={20} height={(band[1] - band[0]) * per} fill={colors.green} opacity={0.85} />
        </G>
      )}
      <Rect x={x + 8} y={y0} width={20} height={8 * per} fill="none" stroke="#5D6B78" strokeWidth={1.5} />
      {[0, 2, 4, 6, 8].map((cm) => (
        <G key={cm}>
          <Line x1={x + 28} y1={yy(cm)} x2={x + 34} y2={yy(cm)} stroke="#9AA6B2" strokeWidth={1.5} />
          <T x={x + 48} y={yy(cm) + 4} text={`${cm}`} size={11} color="#9AA6B2" />
        </G>
      ))}
      {!blind && (
        <G>
          <Path d={`M${x + 4} ${yy(depth)} l-6 -6 l0 12 Z`} fill={colors.gold} stroke={OUT} strokeWidth={1.5} />
          <Rect x={x + 6} y={yy(depth) - 2} width={24} height={4} fill={colors.gold} />
          {last > 0 && <Line x1={x + 6} y1={yy(last)} x2={x + 30} y2={yy(last)} stroke="#FFFFFF" strokeWidth={2} strokeDasharray="3 2" />}
        </G>
      )}
      <T x={x + 31} y={404} text={blind ? '? cm' : `${(depth > 0.3 ? depth : last).toFixed(1)}`} size={13} color={colors.text} />
    </G>
  );
}

export function RatePanel({ rate, count, target, blind, grade }: { rate: number | null; count: number; target: number; blind: boolean; grade: string | null }) {
  const x = 8;
  const y = 64;
  const w = 124;
  const bx = (r: number) => x + 10 + ((Math.max(70, Math.min(150, r)) - 70) / 80) * (w - 20);
  const ok = rate !== null && rate >= 100 && rate <= 120;
  const col = rate === null ? colors.textDim : ok ? colors.green : colors.orange;
  const gtxt: Record<string, string> = { good: 'GOOD', shallow: 'SHALLOW', deep: 'TOO DEEP', slow: 'TOO SLOW', fast: 'TOO FAST', lean: 'LEANING' };
  return (
    <G>
      <Rect x={x} y={y} width={w} height={116} rx={12} fill="rgba(12,16,20,0.82)" stroke="#2E3944" strokeWidth={2} />
      <T x={x + 10} y={y + 18} text="RATE /min" size={11} color={colors.textDim} anchor="start" />
      <T x={x + w / 2} y={y + 50} text={blind ? '?' : rate === null ? '--' : `${Math.round(rate)}`} size={28} color={blind ? colors.textDim : col} />
      {!blind && (
        <G>
          <Rect x={x + 10} y={y + 60} width={w - 20} height={10} rx={5} fill="#2A333C" />
          <Rect x={bx(100)} y={y + 60} width={bx(120) - bx(100)} height={10} fill={colors.green} />
          {rate !== null && <Path d={`M${bx(rate)} ${y + 56} l-5 -7 l10 0 Z`} fill={col} stroke={OUT} strokeWidth={1.5} />}
          <T x={bx(100)} y={y + 84} text="100" size={11} color="#9AA6B2" />
          <T x={bx(120)} y={y + 84} text="120" size={11} color="#9AA6B2" />
        </G>
      )}
      <T x={x + w / 2} y={y + 106} text={`${count} / ${target}${!blind && grade ? '  ' + gtxt[grade] : ''}`} size={12} color={grade === 'good' || blind ? colors.text : colors.orange} />
    </G>
  );
}

/** side profile of the head in a corner panel: tilt opens the airway, shows anything in the mouth */
export function AirwayInset({ tilt, range, obj, rise, holding, infant }: { tilt: number; range: [number, number]; obj: boolean; rise: number; holding: number; infant: boolean }) {
  const { x, y, w, h } = UI.inset;
  const open = tilt >= range[0];
  const over = infant && tilt > range[1] + 8;
  const cx = x + 44;
  const cy = y + 66;
  return (
    <G>
      <Rect x={x} y={y} width={w} height={h} rx={12} fill="rgba(12,16,20,0.9)" stroke={over ? colors.red : open ? colors.green : '#2E3944'} strokeWidth={2.5} />
      <T x={x + w / 2} y={y + 16} text={over ? 'TOO FAR' : open ? 'AIRWAY OPEN' : 'AIRWAY'} size={11} color={over ? colors.red : open ? colors.green : colors.textDim} />
      {/* floor line */}
      <Line x1={x + 6} y1={y + h - 14} x2={x + w - 6} y2={y + h - 14} stroke="#3C4A57" strokeWidth={2} />
      <G transform={`rotate(${-tilt} ${cx} ${cy + 18})`}>
        {/* head lying face up, chin to the right */}
        <Circle cx={cx} cy={cy} r={24} fill={SKIN} stroke={OUT} strokeWidth={2.5} />
        <Path d={`M${cx - 24} ${cy} Q${cx - 26} ${cy - 22} ${cx - 4} ${cy - 25}`} stroke={HAIR} strokeWidth={6} fill="none" />
        <Path d={`M${cx + 16} ${cy - 18} l10 -2 l-6 8`} fill={SKIN} stroke={OUT} strokeWidth={2} />
        <Path d={`M${cx + 20} ${cy + 2} Q${cx + 34} ${cy + 8} ${cx + 26} ${cy + 20}`} fill={SKIN} stroke={OUT} strokeWidth={2.5} />
        {/* tongue */}
        <Ellipse cx={cx + 12 + (open ? 4 : 0)} cy={cy + (open ? 2 : 10)} rx={9} ry={5} fill={open ? '#D46A6A' : colors.red} stroke={OUT} strokeWidth={1.5} />
      </G>
      {/* windpipe */}
      <Path d={`M${cx + 12} ${cy + 22} L${cx + 40} ${cy + 26} L${x + w - 8} ${cy + 26}`} stroke={open ? '#9ED4F5' : '#5D6B78'} strokeWidth={6} fill="none" strokeLinecap="round" />
      {!open && <Path d={`M${cx + 16} ${cy + 14} l10 10 M${cx + 26} ${cy + 14} l-10 10`} stroke={colors.red} strokeWidth={3} strokeLinecap="round" />}
      {open && obj && (
        <G>
          <Ellipse cx={x + 74} cy={y + 70} rx={9} ry={7} fill="#8A5A30" stroke={OUT} strokeWidth={2} />
          <Circle cx={x + 74} cy={y + 70} r={16} fill="none" stroke={colors.gold} strokeWidth={2} strokeDasharray="4 3" />
        </G>
      )}
      {rise > 0.05 && [0, 1, 2].map((i) => <Circle key={i} cx={x + 82 + i * 9} cy={y + 92 - rise * 8} r={2.5 + rise * 2} fill="#9ED4F5" opacity={rise} />)}
      {holding >= 0 && (
        <G>
          <Rect x={x + 8} y={y + h - 10} width={w - 16} height={6} rx={3} fill="#2A333C" />
          <Rect x={x + 8 + (w - 16) * (infant ? 0.16 : 0.22)} y={y + h - 10} width={(w - 16) * (infant ? 0.5 : 0.58)} height={6} fill={colors.green} opacity={0.6} />
          <Rect x={x + 8} y={y + h - 10} width={Math.min(1, holding / 2.2) * (w - 16)} height={6} rx={3} fill={colors.gold} />
        </G>
      )}
    </G>
  );
}

export function AedBox({ here, on, charge, shockReady, flash, prompt, padsOut, plugged }: { here: number; on: boolean; charge: number; shockReady: boolean; flash: number; prompt: string; padsOut: boolean[]; plugged: boolean }) {
  const { x, y, w, h } = UI.aed;
  const dy = (1 - here) * 220;
  const blink = shockReady && Math.floor(flash * 4) % 2 === 0;
  return (
    <G transform={`translate(0 ${dy})`}>
      {prompt ? (
        <G>
          <Rect x={150} y={y - 40} width={244} height={30} rx={10} fill="#F2EEE8" stroke={OUT} strokeWidth={2.5} />
          <Path d={`M${x + 40} ${y - 10} l8 10 l6 -10 Z`} fill="#F2EEE8" stroke={OUT} strokeWidth={2} />
          <T x={272} y={y - 20} text={prompt} size={12} color={OUT} />
        </G>
      ) : null}
      <Rect x={x} y={y} width={w} height={h} rx={14} fill="#F2B233" stroke={OUT} strokeWidth={3} />
      <Rect x={x + 8} y={y + 44} width={w - 16} height={66} rx={8} fill="#2A2F35" stroke={OUT} strokeWidth={2} />
      <Circle cx={UI.aedPower.x} cy={UI.aedPower.y} r={14} fill={on ? colors.green : '#4A5560'} stroke={OUT} strokeWidth={2.5} />
      <Path d={`M${UI.aedPower.x} ${UI.aedPower.y - 7} l0 6 M${UI.aedPower.x - 6} ${UI.aedPower.y - 4} a8 8 0 1 0 12 0`} stroke="#FFFFFF" strokeWidth={2} fill="none" strokeLinecap="round" />
      <Circle cx={UI.aedShock.x} cy={UI.aedShock.y} r={16} fill={blink ? '#FFE066' : shockReady ? colors.orange : '#7A4A20'} stroke={OUT} strokeWidth={2.5} />
      <Path d={`M${UI.aedShock.x + 2} ${UI.aedShock.y - 9} l-7 10 l6 0 l-3 9 l8 -11 l-6 0 Z`} fill={OUT} />
      {charge > 0 && charge < 1 && <Rect x={x + 54} y={y + 32} width={32 * charge} height={4} fill={colors.orange} />}
      {/* pad tray */}
      {UI.padHome.map((p, i) =>
        padsOut[i] ? null : <Pad key={i} x={p.x} y={p.y} i={i} />,
      )}
      <Circle cx={UI.aedSocket.x} cy={UI.aedSocket.y} r={7} fill={plugged ? colors.green : OUT} stroke="#5D6B78" strokeWidth={2} />
    </G>
  );
}

/** AED pad with the placement picture printed on it */
export function Pad({ x, y, i, onBody }: { x: number; y: number; i: number; onBody?: boolean }) {
  return (
    <G transform={`translate(${x} ${y}) rotate(${onBody && i === 1 ? -20 : 0})`}>
      <Rect x={-18} y={-22} width={36} height={44} rx={7} fill="#F4F4F0" stroke={OUT} strokeWidth={2.5} />
      <Path d="M-8 -14 Q0 -18 8 -14 L10 10 L-10 10 Z" fill="none" stroke="#7A8590" strokeWidth={1.5} />
      <Rect x={i === 0 ? -8 : 2} y={i === 0 ? -12 : -2} width={7} height={8} fill={colors.orange} />
      <Path d="M2 14 l-4 4 l3 0 l-2 4" stroke={colors.red} strokeWidth={1.5} fill="none" />
    </G>
  );
}

export function Phone({ called, pulse, active }: { called: boolean; pulse: number; active: boolean }) {
  const { x, y } = UI.phone;
  return (
    <G>
      {active && <Circle cx={x} cy={y} r={36 + pulse * 6} fill="none" stroke={colors.gold} strokeWidth={3} opacity={0.4 + pulse * 0.5} />}
      <Rect x={x - 18} y={y - 30} width={36} height={60} rx={8} fill="#1B2229" stroke={OUT} strokeWidth={3} />
      <Rect x={x - 13} y={y - 22} width={26} height={40} rx={3} fill={called ? colors.green : '#3A9EE8'} />
      <T x={x} y={y + 4} text="911" size={12} color={OUT} />
      {called && [0, 1].map((i) => <Path key={i} d={`M${x + 24 + i * 7} ${y - 10} q6 10 0 20`} stroke={colors.green} strokeWidth={2.5} fill="none" />)}
    </G>
  );
}

export function Towel({ x, y }: Pt) {
  return (
    <G transform={`translate(${x} ${y})`}>
      <Rect x={-30} y={-18} width={60} height={36} rx={6} fill="#5AA6D6" stroke={OUT} strokeWidth={2.5} />
      <Path d="M-30 -8 L30 -8 M-30 8 L30 8" stroke="#F2EEE8" strokeWidth={3} />
    </G>
  );
}

export function SwapButton({ clock, swapped, pulse }: { clock: number; swapped: boolean; pulse: number }) {
  const { x, y, r } = UI.swap;
  const due = !swapped && clock >= 120;
  const m = Math.floor(clock / 60);
  const sec = Math.floor(clock % 60);
  return (
    <G>
      {due && <Circle cx={x} cy={y} r={r + 5 + pulse * 5} fill="none" stroke={colors.gold} strokeWidth={3} opacity={0.5 + pulse * 0.4} />}
      <Circle cx={x} cy={y} r={r} fill={swapped ? '#2E3944' : due ? colors.gold : '#232C35'} stroke={OUT} strokeWidth={3} />
      <T x={x} y={y - 4} text={swapped ? 'SWAPPED' : 'SWAP'} size={12} color={due ? OUT : colors.text} />
      <T x={x} y={y + 14} text={`${m}:${sec.toString().padStart(2, '0')}`} size={13} color={due ? OUT : colors.textDim} />
    </G>
  );
}

export function BystanderHand({ k }: { k: number }) {
  if (k <= 0) return null;
  const { x, y } = UI.bystander;
  return (
    <G>
      <Path d={`M${x + 140} ${y + 30} L${x + 14} ${y + 4}`} stroke={OUT} strokeWidth={30} strokeLinecap="round" />
      <Path d={`M${x + 140} ${y + 30} L${x + 14} ${y + 4}`} stroke="#8A5A3A" strokeWidth={24} strokeLinecap="round" />
      <Path d={`M${x + 140} ${y + 30} L${x + 60} ${y + 14}`} stroke="#C86A2A" strokeWidth={26} strokeLinecap="round" />
      <Ellipse cx={x} cy={y} rx={18} ry={14} fill="#8A5A3A" stroke={OUT} strokeWidth={2.5} />
      <Circle cx={x} cy={y} r={34} fill="none" stroke={colors.red} strokeWidth={3} strokeDasharray="6 4" />
    </G>
  );
}

/* ================= STANDING (side view, choking) ================= */

export type StandProps = {
  lean: number;
  lowerK: number;
  coughing: boolean;
  t: number;
  blue: number;
  pregnant: boolean;
  fist: Pt | null;
  heldFist: Pt | null;
  hit: { k: number; at: Pt; fist: boolean };
  objFly: number;
  cleared: boolean;
  guides: boolean;
};

export function StandScene({ lean, lowerK, coughing, t, blue, pregnant, fist, heldFist, hit, objFly, cleared, guides }: StandProps) {
  const sk = mix(SKIN, '#8E9CC8', blue);
  const sag = lowerK;
  const bodyRot = lean + sag * 0;
  const drop = sag * 150;
  const kneeBend = sag * 40;
  const mouthOpen = coughing ? 4 + Math.abs(Math.sin(t * 10)) * 5 : cleared ? 3 : 6;
  return (
    <G>
      {/* restaurant backdrop */}
      <Rect x={-800} y={-800} width={2000} height={1400} fill="#2A2330" />
      <Rect x={-800} y={600} width={2000} height={900} fill="#4A3A2C" />
      {Array.from({ length: 8 }, (_, i) => (
        <Line key={i} x1={-800} y1={612 + i * 30} x2={1200} y2={612 + i * 30} stroke="#3E3024" strokeWidth={3} />
      ))}
      <Rect x={300} y={440} width={140} height={14} rx={4} fill="#7A4A22" stroke={OUT} strokeWidth={3} />
      <Rect x={316} y={454} width={10} height={146} fill="#5A3A1A" stroke={OUT} strokeWidth={2} />
      <Ellipse cx={346} cy={436} rx={26} ry={6} fill="#F2EEE8" stroke={OUT} strokeWidth={2} />
      <Path d="M340 430 q6 -6 12 0" stroke="#8A4A32" strokeWidth={5} fill="none" />
      <G transform={`translate(0 ${drop})`}>
        {/* legs */}
        <Path d={`M190 384 L${186 + kneeBend} 490 L188 ${600 - drop * 0.9}`} stroke={OUT} strokeWidth={34} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <Path d={`M190 384 L${186 + kneeBend} 490 L188 ${600 - drop * 0.9}`} stroke={PANTS} strokeWidth={28} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <Path d={`M214 384 L${216 + kneeBend} 490 L214 ${600 - drop * 0.9}`} stroke={OUT} strokeWidth={34} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <Path d={`M214 384 L${216 + kneeBend} 490 L214 ${600 - drop * 0.9}`} stroke="#454C55" strokeWidth={28} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <Rect x={196} y={590 - drop * 0.9} width={40} height={14} rx={6} fill="#1B2229" stroke={OUT} strokeWidth={2.5} />
        <G transform={`rotate(${bodyRot} ${HIP.x} ${HIP.y})`}>
          {/* back arm */}
          <Path d="M200 246 L220 296 L232 216" stroke={OUT} strokeWidth={24} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <Path d="M200 246 L220 296 L232 216" stroke={mix(sk, '#000000', 0.15)} strokeWidth={18} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          {/* torso */}
          <Path
            d={pregnant ? 'M170 392 L166 300 Q164 246 188 232 L214 228 Q240 236 244 270 Q250 300 268 322 Q290 350 270 380 L250 392 Z' : 'M170 392 L166 300 Q164 246 188 232 L214 228 Q240 236 244 270 L248 392 Z'}
            fill={SHIRT}
            stroke={OUT}
            strokeWidth={3}
          />
          <Rect x={166} y={380} width={84} height={16} rx={4} fill="#2A2F35" stroke={OUT} strokeWidth={2.5} />
          {guides && (
            <G opacity={0.5}>
              {/* shoulder blade */}
              <Path d={`M172 248 L196 252 L180 290 Z`} fill="none" stroke="#FFFFFF" strokeWidth={2} strokeDasharray="4 3" />
              {/* bottom of rib cage + breastbone */}
              <Path d="M244 306 Q214 322 178 318" fill="none" stroke="#FFFFFF" strokeWidth={2} strokeDasharray="4 3" />
              <Path d="M242 246 L242 306" stroke="#FFFFFF" strokeWidth={2} strokeDasharray="4 3" />
            </G>
          )}
          {!pregnant && <Ellipse cx={STAND.navel.x + 1} cy={STAND.navel.y} rx={3} ry={4} fill={SHIRT_D} stroke={OUT} strokeWidth={1.5} />}
          {/* neck + head */}
          <Rect x={194} y={194} width={22} height={40} fill={sk} stroke={OUT} strokeWidth={3} />
          <Circle cx={STAND.head.x} cy={STAND.head.y} r={30} fill={sk} stroke={OUT} strokeWidth={3} />
          <Path d="M186 168 Q184 136 214 138 Q236 140 240 156 Q220 150 206 160 Q196 170 186 168 Z" fill={HAIR} stroke={OUT} strokeWidth={2.5} />
          {pregnant && <Path d="M188 160 Q170 180 176 214 Q186 220 192 206 Q190 186 196 168 Z" fill={HAIR} stroke={OUT} strokeWidth={2.5} />}
          <Path d="M242 168 l8 8 l-8 2" fill={sk} stroke={OUT} strokeWidth={2.5} />
          <Circle cx={230} cy={162} r={3} fill={OUT} />
          {!cleared && <Path d="M224 154 l10 -2" stroke={OUT} strokeWidth={2.5} strokeLinecap="round" />}
          <Ellipse cx={STAND.mouth.x - 2} cy={STAND.mouth.y + 4} rx={5} ry={mouthOpen / 2 + 1} fill="#5A2A2A" stroke={OUT} strokeWidth={2} />
          {/* front arm: hands at the throat */}
          {!cleared && sag < 0.3 ? (
            <G>
              <Path d="M196 250 L238 292 L232 204" stroke={OUT} strokeWidth={24} fill="none" strokeLinecap="round" strokeLinejoin="round" />
              <Path d="M196 250 L238 292 L232 204" stroke={sk} strokeWidth={18} fill="none" strokeLinecap="round" strokeLinejoin="round" />
              <Path d="M196 250 L224 270" stroke={SHIRT} strokeWidth={20} strokeLinecap="round" />
            </G>
          ) : (
            <G>
              <Path d="M196 250 L214 320 L222 370" stroke={OUT} strokeWidth={24} fill="none" strokeLinecap="round" strokeLinejoin="round" />
              <Path d="M196 250 L214 320 L222 370" stroke={sk} strokeWidth={18} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </G>
          )}
          {coughing && [0, 1, 2].map((i) => {
            const ph = (t * 1.8 + i / 3) % 1;
            return <Circle key={i} cx={252 + ph * 40} cy={180 - ph * 10 + i * 4} r={3 + ph * 6} fill="#DDE6EE" opacity={(1 - ph) * 0.7} />;
          })}
          {!coughing && !cleared && sag < 0.3 && <T x={268} y={140} text="!" size={22} color={colors.red} />}
        </G>
      </G>
      {/* rescuer's fist (arm wraps from behind) */}
      {(fist || heldFist) && (
        <G>
          {(() => {
            const f = heldFist ?? fist!;
            const push = hit.fist ? hit.k * 8 : 0;
            return (
              <G>
                <Path d={`M100 ${f.y + 30} Q150 ${f.y + 40} ${f.x - 10 - push} ${f.y + 4 - push}`} stroke={OUT} strokeWidth={26} fill="none" strokeLinecap="round" />
                <Path d={`M100 ${f.y + 30} Q150 ${f.y + 40} ${f.x - 10 - push} ${f.y + 4 - push}`} stroke="#C0855E" strokeWidth={20} fill="none" strokeLinecap="round" />
                <Circle cx={f.x - push} cy={f.y - push} r={14} fill="#C0855E" stroke={OUT} strokeWidth={2.5} />
                <Path d={`M${f.x - 6 - push} ${f.y - 8 - push} l0 14 M${f.x - push} ${f.y - 10 - push} l0 16 M${f.x + 6 - push} ${f.y - 8 - push} l0 14`} stroke={OUT} strokeWidth={1.5} />
              </G>
            );
          })()}
        </G>
      )}
      {/* back blow */}
      {hit.k > 0 && !hit.fist && (
        <G opacity={hit.k}>
          <Ellipse cx={hit.at.x - 6} cy={hit.at.y} rx={14} ry={18} fill="#C0855E" stroke={OUT} strokeWidth={2.5} />
          {[0, 1, 2].map((i) => (
            <Path key={i} d={`M${hit.at.x - 26 - i * 4} ${hit.at.y - 18 + i * 18} l-12 ${-6 + i * 6}`} stroke={colors.gold} strokeWidth={3} strokeLinecap="round" />
          ))}
        </G>
      )}
      {objFly > 0 && (
        <Ellipse cx={STAND.mouth.x + 10 + objFly * 110} cy={STAND.mouth.y - 20 * Math.sin(objFly * 3) + objFly * objFly * 260} rx={8} ry={6} fill="#8A5A30" stroke={OUT} strokeWidth={2} />
      )}
    </G>
  );
}

/* ================= INFANT ON FOREARM ================= */

export function InfantBg() {
  return (
    <G>
      <Rect x={-800} y={-800} width={2000} height={2240} fill="#2F3A44" />
      <Rect x={-800} y={540} width={2000} height={900} fill="#4A3A2C" />
      {/* sofa */}
      <Rect x={-60} y={420} width={520} height={130} rx={20} fill="#5A4A6A" stroke={OUT} strokeWidth={3} />
    </G>
  );
}

export function Baby({ faceDown, depth, blue, mouthObj, cry }: { faceDown: boolean; depth: number; blue: number; mouthObj: boolean; cry: boolean }) {
  const sk = mix(SKIN, '#8E9CC8', blue);
  const sq = Math.min(1, depth / 4.5) * 6;
  return (
    <G>
      {/* legs */}
      <Path d="M70 -22 L36 -30 L28 -18" stroke={OUT} strokeWidth={16} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M70 -22 L36 -30 L28 -18" stroke="#F2EEE8" strokeWidth={11} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {/* body (onesie) */}
      <Ellipse cx={122} cy={-26 + sq / 2} rx={56} ry={22 - sq / 2} fill="#F2EEE8" stroke={OUT} strokeWidth={3} />
      {faceDown ? (
        <G>
          <Path d="M146 -44 l10 0 M140 -40 l8 6" stroke="#B8C2CC" strokeWidth={2} />
          <Path d="M150 -10 L172 6" stroke={OUT} strokeWidth={12} strokeLinecap="round" />
          <Path d="M150 -10 L172 6" stroke={sk} strokeWidth={8} strokeLinecap="round" />
        </G>
      ) : (
        <G>
          <Circle cx={142} cy={-44} r={2.5} fill="#C08070" />
          <Path d="M150 -40 L170 -56" stroke={OUT} strokeWidth={12} strokeLinecap="round" />
          <Path d="M150 -40 L170 -56" stroke={sk} strokeWidth={8} strokeLinecap="round" />
        </G>
      )}
      {/* head */}
      <Circle cx={INF.head.x} cy={INF.head.y} r={24} fill={sk} stroke={OUT} strokeWidth={3} />
      {faceDown ? (
        <Path d={`M${INF.head.x - 22} ${INF.head.y - 6} Q${INF.head.x} ${INF.head.y - 30} ${INF.head.x + 20} ${INF.head.y - 10}`} stroke="#8A6A4A" strokeWidth={5} fill="none" />
      ) : (
        <G>
          <Path d={`M${INF.head.x + 2} ${INF.head.y - 14} q5 3 10 0`} stroke={OUT} strokeWidth={2} fill="none" />
          <Ellipse cx={INF.mouth.x} cy={INF.mouth.y} rx={cry ? 6 : 4} ry={cry ? 5 : 3} fill="#5A2A2A" stroke={OUT} strokeWidth={1.5} />
        </G>
      )}
      {mouthObj && (
        <G>
          <Circle cx={INF.mouth.x + 4} cy={INF.mouth.y + (faceDown ? 10 : -2)} r={6} fill={colors.red} stroke={OUT} strokeWidth={2} />
          <Circle cx={INF.mouth.x + 4} cy={INF.mouth.y + (faceDown ? 10 : -2)} r={18} fill="none" stroke={colors.gold} strokeWidth={2} strokeDasharray="4 3" />
        </G>
      )}
    </G>
  );
}

/** the rescuer's forearm (pivot at the elbow) with the baby lying on it */
export function InfantArm({ angle, babyOn, faceDown, depth, blue, mouthObj, cry, guides, fingers }: { angle: number; babyOn: boolean; faceDown: boolean; depth: number; blue: number; mouthObj: boolean; cry: boolean; guides: boolean; fingers: boolean }) {
  return (
    <G>
      {/* thigh the forearm rests on */}
      <Path d="M20 470 L330 470" stroke={OUT} strokeWidth={70} strokeLinecap="round" />
      <Path d="M20 470 L330 470" stroke="#3A4F6A" strokeWidth={64} strokeLinecap="round" />
      <G transform={`translate(${ELBOW.x} ${ELBOW.y}) rotate(${angle}) scale(${INF_K})`}>
        <Path d="M-40 6 L230 6" stroke={OUT} strokeWidth={34} strokeLinecap="round" />
        <Path d="M-40 6 L230 6" stroke={SKIN_D} strokeWidth={28} strokeLinecap="round" />
        <Path d="M-40 6 L60 6" stroke="#6A5A8A" strokeWidth={30} strokeLinecap="round" />
        {babyOn && <Baby faceDown={faceDown} depth={depth} blue={blue} mouthObj={mouthObj} cry={cry} />}
        {/* hand cupping the jaw */}
        <Path d="M220 8 Q236 -4 232 -18" stroke={OUT} strokeWidth={18} strokeLinecap="round" fill="none" />
        <Path d="M220 8 Q236 -4 232 -18" stroke={SKIN_D} strokeWidth={13} strokeLinecap="round" fill="none" />
        {guides && babyOn && faceDown && <Path d={`M${INF.blades.x - 14} ${INF.blades.y - 10} l14 2 l-8 14 Z`} fill="none" stroke="#7A8590" strokeWidth={1.5} strokeDasharray="3 2" />}
        {guides && babyOn && !faceDown && <Line x1={INF.chest.x - 20} y1={-48} x2={INF.chest.x + 20} y2={-48} stroke="#7A8590" strokeWidth={1.5} strokeDasharray="3 2" />}
        {fingers && !faceDown && babyOn && (
          <G transform={`translate(${INF.chest.x} ${INF.chest.y - 20 + Math.min(1, depth / 4.5) * 6})`}>
            <Ellipse cx={-5} cy={0} rx={6} ry={9} fill={SKIN} stroke={OUT} strokeWidth={2} />
            <Ellipse cx={6} cy={0} rx={6} ry={9} fill={SKIN} stroke={OUT} strokeWidth={2} />
          </G>
        )}
      </G>
    </G>
  );
}

/** the baby held face up before being turned onto the forearm */
export function CradledBaby({ x, y, blue }: { x: number; y: number; blue: number }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${INF_K}) translate(-122 26)`}>
      <Baby faceDown={false} depth={0} blue={blue} mouthObj={false} cry={false} />
      <T x={196} y={-70} text="silent" size={12} color={colors.red} />
    </G>
  );
}
