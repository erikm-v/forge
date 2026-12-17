import { Circle, Ellipse, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import type { Pt } from '../shared/scene';
import { ANKLE_X, BODY, COL, ELEV, LIMB_Y, PHONE, SHADE, TRAY_Y, TUB, tensionLabel, type ItemId, type LimbGeo } from './splintSim';

export const OUT = '#0C1014';
const SKIN = '#E2AE88';
const SKIN_D = '#B98260';
const WOOD = '#B9783E';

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

const LABEL: Record<ItemId, string> = {
  pad: 'Padding',
  short: 'Short splint',
  long: 'Long splint',
  cravat: 'Cravats',
  sling: 'Sling',
  dressing: 'Sterile pad',
  phone: 'Phone',
  ice: 'Ice pack',
  cloth: 'Thin cloth',
  wrap: 'Elastic wrap',
  binder: 'Wide band',
  water: 'Sports drink',
  beer: 'Cold beer',
  salt: 'Salt tablets',
  wetcloth: 'Wet cloth',
  icepack: 'Ice packs',
  spray: 'Water spray',
  fan: 'Fan',
  foam: 'Foam pad',
  bag: 'Sleeping bag',
  hat: 'Wool hat',
  heatpack: 'Heat packs',
  cocoa: 'Warm cocoa',
  flask: 'Whiskey',
};

export function ItemIcon({ id, x, y, n, wrapped, held, fanOn, label = true }: { id: ItemId; x: number; y: number; n?: number; wrapped?: boolean; held?: boolean; fanOn?: boolean; label?: boolean }) {
  const st = { stroke: OUT, strokeWidth: 2.5 };
  let art = null;
  switch (id) {
    case 'pad':
      art = (
        <G>
          <Rect x={-26} y={-12} width={52} height={24} rx={12} fill="#E8E0D0" {...st} />
          <Path d="M-14 -12 v24 M0 -12 v24 M14 -12 v24" stroke="#B8B0A0" strokeWidth={2} />
        </G>
      );
      break;
    case 'short':
      art = <Rect x={-24} y={-8} width={48} height={16} rx={3} fill={WOOD} {...st} />;
      break;
    case 'long':
      art = <Rect x={-32} y={-7} width={64} height={14} rx={3} fill={WOOD} {...st} transform="rotate(-20)" />;
      break;
    case 'cravat':
      art = (
        <G>
          <Path d="M-24 -14 L24 -14 L0 16 Z" fill="#F2EEE8" {...st} />
          <Path d="M-14 -14 L0 4 L14 -14" stroke="#C8C2B8" strokeWidth={2} fill="none" />
        </G>
      );
      break;
    case 'sling':
      art = <Path d="M-26 -16 L26 -16 L0 18 Z" fill="#3A7BC8" {...st} />;
      break;
    case 'dressing':
      art = (
        <G>
          <Rect x={-18} y={-18} width={36} height={36} rx={4} fill="#FFFFFF" {...st} />
          <Path d="M0 -9 v18 M-9 0 h18" stroke={colors.red} strokeWidth={4} />
        </G>
      );
      break;
    case 'ice':
      art = (
        <G>
          <Rect x={-22} y={-14} width={44} height={28} rx={8} fill={wrapped ? '#F2EEE8' : '#9ED4F5'} {...st} />
          {!wrapped && <Path d="M-10 -4 l6 6 M4 -6 l6 6" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" />}
          {wrapped && <Path d="M-22 -2 L22 -2" stroke="#C8C2B8" strokeWidth={2} />}
        </G>
      );
      break;
    case 'cloth':
      art = <Rect x={-24} y={-14} width={48} height={28} rx={4} fill="#F2EEE8" {...st} />;
      break;
    case 'wrap':
      art = (
        <G>
          <Ellipse cx={0} cy={0} rx={20} ry={16} fill="#D8B48C" {...st} />
          <Ellipse cx={0} cy={0} rx={7} ry={6} fill="#A88460" stroke={OUT} strokeWidth={2} />
        </G>
      );
      break;
    case 'binder':
      art = <Rect x={-28} y={-10} width={56} height={20} rx={4} fill="#5A6A7A" {...st} />;
      break;
    case 'water':
      art = (
        <G>
          <Rect x={-10} y={-18} width={20} height={36} rx={6} fill="#4AB0E8" {...st} />
          <Rect x={-6} y={-24} width={12} height={8} rx={2} fill="#F2EEE8" stroke={OUT} strokeWidth={2} />
          <Rect x={-10} y={-4} width={20} height={10} fill="#FFC93C" />
        </G>
      );
      break;
    case 'beer':
      art = (
        <G>
          <Rect x={-10} y={-14} width={20} height={32} rx={4} fill="#C88A2A" {...st} />
          <Path d="M-6 -14 L-6 -24 L6 -24 L6 -14" fill="#5A3A1A" stroke={OUT} strokeWidth={2} />
        </G>
      );
      break;
    case 'salt':
      art = (
        <G>
          <Rect x={-12} y={-16} width={24} height={32} rx={6} fill="#F2EEE8" {...st} />
          <T x={0} y={5} text="NaCl" size={11} color={OUT} />
        </G>
      );
      break;
    case 'wetcloth':
      art = (
        <G>
          <Rect x={-22} y={-12} width={44} height={24} rx={4} fill="#7AC0E8" {...st} />
          <Path d="M-12 14 l0 6 M2 14 l0 8 M14 14 l0 5" stroke="#5AA6D6" strokeWidth={3} strokeLinecap="round" />
        </G>
      );
      break;
    case 'icepack':
      art = (
        <G>
          <Rect x={-18} y={-12} width={36} height={24} rx={7} fill="#9ED4F5" {...st} />
          <Path d="M-8 -2 l6 6" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" />
        </G>
      );
      break;
    case 'spray':
      art = (
        <G>
          <Rect x={-10} y={-8} width={20} height={28} rx={5} fill="#3A9EE8" {...st} />
          <Path d="M-6 -8 L-6 -18 L10 -18 L10 -12 L4 -12 L4 -8" fill="#F2EEE8" stroke={OUT} strokeWidth={2} />
        </G>
      );
      break;
    case 'fan':
      art = (
        <G>
          <Circle cx={0} cy={0} r={20} fill={fanOn ? colors.green : '#5D6B78'} {...st} />
          {[0, 120, 240].map((a) => (
            <Ellipse key={a} cx={0} cy={-9} rx={5} ry={9} fill="#F2EEE8" stroke={OUT} strokeWidth={1.5} transform={`rotate(${a})`} />
          ))}
        </G>
      );
      break;
    case 'foam':
      art = (
        <G>
          <Rect x={-28} y={-10} width={56} height={20} rx={4} fill="#3A9E6A" {...st} />
          <Path d="M-18 -10 v20 M-6 -10 v20 M6 -10 v20 M18 -10 v20" stroke="#2A7A50" strokeWidth={2} />
        </G>
      );
      break;
    case 'bag':
      art = <Rect x={-28} y={-14} width={56} height={28} rx={12} fill="#C86A2A" {...st} />;
      break;
    case 'hat':
      art = (
        <G>
          <Path d="M-18 8 Q-18 -16 0 -16 Q18 -16 18 8 Z" fill="#8A3A3A" {...st} />
          <Circle cx={0} cy={-18} r={5} fill="#F2EEE8" stroke={OUT} strokeWidth={2} />
        </G>
      );
      break;
    case 'heatpack':
      art = (
        <G>
          <Rect x={-18} y={-12} width={36} height={24} rx={6} fill="#F0524F" {...st} />
          <Path d="M-6 6 q-4 -6 0 -10 q4 -4 0 -8 M6 6 q-4 -6 0 -10" stroke="#FFC93C" strokeWidth={2} fill="none" />
        </G>
      );
      break;
    case 'cocoa':
      art = (
        <G>
          <Rect x={-12} y={-12} width={24} height={28} rx={4} fill="#8A5A3A" {...st} />
          <Path d="M12 -4 q8 0 8 6 q0 6 -8 6" stroke={OUT} strokeWidth={3} fill="none" />
          <Path d="M-4 -16 q-3 -4 0 -8 M4 -16 q-3 -4 0 -8" stroke="#DDE6EE" strokeWidth={2} fill="none" />
        </G>
      );
      break;
    case 'flask':
      art = (
        <G>
          <Rect x={-14} y={-14} width={28} height={30} rx={6} fill="#B8C2CC" {...st} />
          <Rect x={-5} y={-20} width={10} height={7} fill="#5D6B78" stroke={OUT} strokeWidth={2} />
        </G>
      );
      break;
    default:
      art = null;
  }
  return (
    <G transform={`translate(${x} ${y}) scale(${held ? 1.12 : 1})`}>
      {art}
      {label && !held && <T x={0} y={40} text={LABEL[id]} size={11} color={colors.textDim} />}
      {!!n && n > 1 && !held && (
        <G>
          <Circle cx={22} cy={-16} r={10} fill={colors.gold} stroke={OUT} strokeWidth={2} />
          <T x={22} y={-12} text={`${n}`} size={11} color={OUT} />
        </G>
      )}
    </G>
  );
}

export function TrayBg() {
  return (
    <G>
      <Rect x={-800} y={TRAY_Y - 46} width={2000} height={900} fill="#1B2229" />
      <Line x1={-800} y1={TRAY_Y - 46} x2={1200} y2={TRAY_Y - 46} stroke="#2E3944" strokeWidth={3} />
    </G>
  );
}

export function PhoneIcon({ called, pulse, active }: { called: boolean; pulse: number; active: boolean }) {
  const { x, y } = PHONE;
  return (
    <G>
      {active && <Circle cx={x} cy={y} r={30 + pulse * 5} fill="none" stroke={colors.gold} strokeWidth={3} opacity={0.4 + pulse * 0.5} />}
      <Rect x={x - 14} y={y - 24} width={28} height={48} rx={6} fill="#1B2229" stroke={OUT} strokeWidth={2.5} />
      <Rect x={x - 10} y={y - 18} width={20} height={32} rx={2} fill={called ? colors.green : '#3A9EE8'} />
      <T x={x} y={y + 4} text="911" size={11} color={OUT} />
    </G>
  );
}

/* ================= LIMB (top-down) ================= */

export type LimbArtProps = {
  g: LimbGeo;
  leg: boolean;
  pale: number;
  swell: number;
  open: boolean;
  covered: boolean;
  ankleSprain: boolean;
  nailWhite: number;
  t: number;
};

export function LimbBg({ leg }: { leg: boolean }) {
  return (
    <G>
      <Rect x={-800} y={-800} width={2000} height={2000} fill={leg ? '#3E5A34' : '#4A3A2C'} />
      {leg
        ? Array.from({ length: 40 }, (_, i) => <Path key={i} d={`M${(i * 53) % 420 - 10} ${70 + ((i * 97) % 420)} l3 -8 l3 8`} stroke="#4E6E42" strokeWidth={2} fill="none" />)
        : Array.from({ length: 12 }, (_, i) => <Line key={i} x1={-800} y1={60 + i * 40} x2={1200} y2={60 + i * 40} stroke="#3E3024" strokeWidth={3} />)}
    </G>
  );
}

export function Limb({ g, leg, pale, swell, open, covered, ankleSprain, nailWhite, t }: LimbArtProps) {
  const y = LIMB_Y;
  const sk = mix(SKIN, '#C8D0DC', pale);
  const w = g.w;
  const sw = swell * 6;
  return (
    <G>
      {leg ? (
        <G>
          {/* thigh + shin */}
          <Path d={`M-60 ${y} L${g.prox} ${y}`} stroke={OUT} strokeWidth={w + 18} strokeLinecap="round" />
          <Path d={`M-60 ${y} L${g.prox} ${y}`} stroke="#3A4F6A" strokeWidth={w + 12} strokeLinecap="round" />
          <Path d={`M${g.prox - 10} ${y} L${g.dist} ${y}`} stroke={OUT} strokeWidth={w + 6 + sw} strokeLinecap="round" />
          <Path d={`M${g.prox - 10} ${y} L${g.dist} ${y}`} stroke={SKIN} strokeWidth={w + sw} strokeLinecap="round" />
          <Path d={`M-60 ${y} L${g.prox - 30} ${y}`} stroke="#3A4F6A" strokeWidth={w + 12} />
          {/* kneecap + ankle bones */}
          <Ellipse cx={g.prox} cy={y} rx={16} ry={14} fill={SKIN_D} opacity={0.6} />
          {/* foot, toes up */}
          <Path d={`M${g.dist - 8} ${y - 26} Q${g.dist + 40} ${y - 40} ${g.dist + 58} ${y - 18} L${g.dist + 60} ${y + 22} Q${g.dist + 40} ${y + 40} ${g.dist - 8} ${y + 26} Z`} fill={sk} stroke={OUT} strokeWidth={3} />
          {[-14, -2, 9, 18].map((dy, i) => (
            <Ellipse key={i} cx={g.dist + 60} cy={y + dy - 2} rx={6 - i * 0.6} ry={5 - i * 0.4} fill={sk} stroke={OUT} strokeWidth={2} />
          ))}
          <Ellipse cx={g.nail.x + 2} cy={g.nail.y + 4} rx={4} ry={3.4} fill={nailWhite > 0 ? mix('#E8A8A0', '#FFFFFF', nailWhite) : mix('#E8A8A0', '#D0D8E0', pale)} stroke={OUT} strokeWidth={1} />
          {ankleSprain && (
            <G>
              <Ellipse cx={ANKLE_X - 4} cy={y} rx={24 + swell * 6} ry={34 + swell * 6} fill="#8A5A9A" opacity={0.35} />
              <Ellipse cx={ANKLE_X - 4} cy={y + 10} rx={14} ry={14} fill="#6A4A8A" opacity={0.3} />
            </G>
          )}
        </G>
      ) : (
        <G>
          {/* upper arm runs up to the shoulder, out of frame */}
          <Path d={`M${g.prox} ${y} L30 120`} stroke={OUT} strokeWidth={w + 12} strokeLinecap="round" />
          <Path d={`M${g.prox} ${y} L30 120`} stroke="#3A7BC8" strokeWidth={w + 6} strokeLinecap="round" />
          <Path d={`M${g.prox} ${y} L${g.dist} ${y}`} stroke={OUT} strokeWidth={w + 6 + sw} strokeLinecap="round" />
          <Path d={`M${g.prox} ${y} L${g.dist} ${y}`} stroke={SKIN} strokeWidth={w + sw} strokeLinecap="round" />
          <Ellipse cx={g.prox} cy={y + 4} rx={12} ry={14} fill={SKIN_D} opacity={0.5} />
          {/* hand, palm down, fingers curled a little */}
          <Path d={`M${g.dist - 6} ${y - 24} Q${g.dist + 40} ${y - 30} ${g.dist + 62} ${y - 20} L${g.dist + 76} ${y + 6} Q${g.dist + 60} ${y + 28} ${g.dist - 6} ${y + 24} Z`} fill={sk} stroke={OUT} strokeWidth={3} />
          {[-16, -5, 6, 16].map((dy, i) => (
            <Path key={i} d={`M${g.dist + 58} ${y + dy} l${14 - i} 0`} stroke={OUT} strokeWidth={10} strokeLinecap="round" />
          ))}
          {[-16, -5, 6, 16].map((dy, i) => (
            <Path key={`f${i}`} d={`M${g.dist + 58} ${y + dy} l${14 - i} 0`} stroke={sk} strokeWidth={6.5} strokeLinecap="round" />
          ))}
          <Path d={`M${g.dist + 20} ${y - 26} q14 -12 26 -6`} stroke={OUT} strokeWidth={10} strokeLinecap="round" fill="none" />
          <Path d={`M${g.dist + 20} ${y - 26} q14 -12 26 -6`} stroke={sk} strokeWidth={6.5} strokeLinecap="round" fill="none" />
          <Ellipse cx={g.nail.x} cy={g.nail.y + 2} rx={3.6} ry={3} fill={nailWhite > 0 ? mix('#E8A8A0', '#FFFFFF', nailWhite) : mix('#E8A8A0', '#D0D8E0', pale)} stroke={OUT} strokeWidth={1} />
        </G>
      )}
      {/* the injury */}
      {!ankleSprain && (
        <G>
          <Ellipse cx={g.brk} cy={y} rx={26 + swell * 4} ry={w / 2 + 2 + swell * 3} fill="#8A5A9A" opacity={0.38} />
          <Path d={`M${g.brk - 6} ${y - w / 2 + 6} l6 10 l-4 8 l6 10`} stroke="#6A3A5A" strokeWidth={2} fill="none" opacity={0.6} />
          {open && !covered && (
            <G>
              <Ellipse cx={g.brk} cy={y - 8} rx={12} ry={7} fill="#B0202A" stroke={OUT} strokeWidth={2} />
              <Path d={`M${g.brk - 4} ${y - 8} l8 -10 l4 3 l-6 9`} fill="#F2EEE8" stroke={OUT} strokeWidth={1.5} />
              <Circle cx={g.brk + 8} cy={y + 4 + ((t * 10) % 8)} r={2.2} fill="#B0202A" />
            </G>
          )}
          {open && covered && <Rect x={g.brk - 22} y={y - 22} width={44} height={36} rx={4} fill="#FFFFFF" stroke={OUT} strokeWidth={2.5} />}
        </G>
      )}
    </G>
  );
}

export function PadUnder({ g }: { g: LimbGeo }) {
  return <Rect x={g.dist - 26} y={LIMB_Y - g.w / 2 - 6} width={64} height={g.w + 12} rx={10} fill="#E8E0D0" stroke={OUT} strokeWidth={2} opacity={0.9} />;
}

export function Board({ x0, x1, g, active }: { x0: number; x1: number; g: LimbGeo; active: boolean }) {
  const y = LIMB_Y + g.w / 2 + 4;
  return (
    <G>
      <Rect x={x0} y={y} width={x1 - x0} height={16} rx={3} fill={WOOD} stroke={active ? colors.gold : OUT} strokeWidth={active ? 3 : 2.5} />
      <Line x1={x0 + 6} y1={y + 8} x2={x1 - 6} y2={y + 8} stroke="#9A6430" strokeWidth={1.5} />
    </G>
  );
}

export function Tie({ x, g, tension, holding }: { x: number; g: LimbGeo; tension: number; holding: boolean }) {
  const lbl = tensionLabel(tension);
  const col = lbl === 'LOOSE' ? '#C8C2B8' : lbl === 'SNUG' ? '#F2EEE8' : '#F2B8A8';
  const top = LIMB_Y - g.w / 2 - 6 + tension * 3;
  const bot = LIMB_Y + g.w / 2 + 22 - tension * 3;
  return (
    <G>
      <Rect x={x - 9} y={top} width={18} height={bot - top} rx={4} fill={col} stroke={OUT} strokeWidth={2.5} />
      <Circle cx={x} cy={top - 4} r={7} fill={col} stroke={OUT} strokeWidth={2} />
      {holding && <TensionMeter x={x} y={top - 50} k={tension} />}
    </G>
  );
}

export function TensionMeter({ x, y, k }: { x: number; y: number; k: number }) {
  const w = 120;
  const x0 = Math.max(4, Math.min(396 - w, x - w / 2));
  return (
    <G>
      <Rect x={x0 - 6} y={y - 22} width={w + 12} height={40} rx={8} fill="rgba(12,16,20,0.9)" />
      <Rect x={x0} y={y} width={w * 0.4} height={10} fill="#5D6B78" />
      <Rect x={x0 + w * 0.4} y={y} width={w * 0.38} height={10} fill={colors.green} />
      <Rect x={x0 + w * 0.78} y={y} width={w * 0.22} height={10} fill={colors.red} />
      <Path d={`M${x0 + w * Math.min(1, k)} ${y - 2} l-5 -7 l10 0 Z`} fill={colors.gold} stroke={OUT} strokeWidth={1.5} />
      <T x={x0 + w / 2} y={y - 10} text={tensionLabel(k)} size={12} color={k > 0.78 ? colors.red : k >= 0.4 ? colors.green : colors.textDim} />
    </G>
  );
}

export function SlingArt({ g }: { g: LimbGeo }) {
  return (
    <G>
      <Path d={`M${g.prox - 20} ${LIMB_Y - 40} L${g.dist + 30} ${LIMB_Y - 34} L${g.dist + 20} ${LIMB_Y + 40} L${g.prox - 10} ${LIMB_Y + 44} Z`} fill="#3A7BC8" opacity={0.78} stroke={OUT} strokeWidth={2.5} />
      <Path d={`M${g.prox - 20} ${LIMB_Y - 40} L20 90 M${g.dist + 30} ${LIMB_Y - 34} L120 90`} stroke="#3A7BC8" strokeWidth={10} />
    </G>
  );
}

export function WrapArt({ k }: { k: number }) {
  if (k <= 0) return null;
  const x1 = 352;
  const x0 = x1 - (x1 - 230) * k;
  const stripes = [];
  for (let x = x1 - 8; x > x0; x -= 14) stripes.push(<Path key={x} d={`M${x} ${LIMB_Y - 34} l-12 68`} stroke="#B8946C" strokeWidth={3} />);
  return (
    <G>
      <Rect x={x0} y={LIMB_Y - 34} width={x1 - x0} height={68} rx={14} fill="#D8B48C" stroke={OUT} strokeWidth={2.5} opacity={0.95} />
      {stripes}
    </G>
  );
}

export function CsmCard({ checks, refill, refillDur }: { checks: { c: number; s: number; m: number }; refill: number; refillDur: number }) {
  const x = 250;
  const y = 64;
  const rows: [string, number][] = [
    ['Circulation', checks.c],
    ['Sensation', checks.s],
    ['Movement', checks.m],
  ];
  return (
    <G>
      <Rect x={x} y={y} width={142} height={96} rx={12} fill="rgba(12,16,20,0.86)" stroke="#2E3944" strokeWidth={2} />
      {rows.map(([n, v], i) => (
        <G key={n}>
          <Circle cx={x + 16} cy={y + 20 + i * 24} r={8} fill={v === 1 ? colors.green : v === -1 ? colors.red : '#2A333C'} stroke={OUT} strokeWidth={1.5} />
          <T x={x + 30} y={y + 25 + i * 24} text={n} size={12} anchor="start" color={v === 0 ? colors.textDim : colors.text} />
        </G>
      ))}
      {refill >= 0 && (
        <T
          x={x + 71}
          y={y + 90}
          text={refill < refillDur ? `refill ${refill.toFixed(1)} s...` : `refill ${refillDur.toFixed(1)} s ${refillDur < 2 ? 'OK' : 'SLOW'}`}
          size={11}
          color={refill >= refillDur ? (refillDur < 2 ? colors.green : colors.red) : colors.gold}
        />
      )}
    </G>
  );
}

export function CsmTargets({ g, pulse }: { g: { nail: Pt; skin: Pt; tip: Pt }; pulse: number }) {
  return (
    <G opacity={0.55 + pulse * 0.35}>
      {[g.nail, g.skin, g.tip].map((p, i) => (
        <Circle key={i} cx={p.x} cy={p.y} r={i === 1 ? 14 : 11} fill="none" stroke={colors.gold} strokeWidth={2} strokeDasharray="4 3" />
      ))}
    </G>
  );
}

export function IceOn({ min }: { min: number }) {
  return (
    <G>
      <Rect x={ANKLE_X - 30} y={LIMB_Y - 24} width={52} height={48} rx={10} fill="#F2EEE8" stroke={OUT} strokeWidth={2.5} />
      <Rect x={ANKLE_X - 22} y={LIMB_Y - 16} width={36} height={32} rx={8} fill="#BFE4F8" opacity={0.6} />
      <Rect x={ANKLE_X - 46} y={LIMB_Y - 74} width={84} height={30} rx={10} fill="rgba(12,16,20,0.88)" />
      <T x={ANKLE_X - 4} y={LIMB_Y - 54} text={`ICE ${Math.floor(min)} min`} size={14} color={min > 20 ? colors.red : min >= 10 ? colors.green : colors.gold} />
    </G>
  );
}

export function ElevInset({ footH }: { footH: number }) {
  const { x, y, w, h, heartY, footX } = ELEV;
  const fy = heartY + 20 - footH;
  const hipX = 210;
  const hipY = heartY + 20;
  return (
    <G>
      <Rect x={x} y={y} width={w} height={h} rx={12} fill="rgba(12,16,20,0.9)" stroke="#2E3944" strokeWidth={2} />
      <T x={x + 12} y={y + 18} text="SIDE VIEW" size={11} color={colors.textDim} anchor="start" />
      {/* lying person */}
      <Circle cx={x + 40} cy={heartY + 8} r={14} fill={SKIN} stroke={OUT} strokeWidth={2.5} />
      <Path d={`M${x + 54} ${heartY + 12} L${hipX} ${hipY}`} stroke={OUT} strokeWidth={26} strokeLinecap="round" />
      <Path d={`M${x + 54} ${heartY + 12} L${hipX} ${hipY}`} stroke="#3A7BC8" strokeWidth={21} strokeLinecap="round" />
      <Path d={`M${hipX} ${hipY} L${footX - 10} ${fy}`} stroke={OUT} strokeWidth={20} strokeLinecap="round" />
      <Path d={`M${hipX} ${hipY} L${footX - 10} ${fy}`} stroke="#3A4F6A" strokeWidth={15} strokeLinecap="round" />
      <Path d={`M${footX - 14} ${fy - 4} l18 -12`} stroke={OUT} strokeWidth={14} strokeLinecap="round" />
      <Path d={`M${footX - 14} ${fy - 4} l18 -12`} stroke={SKIN} strokeWidth={9} strokeLinecap="round" />
      {/* pillows */}
      {footH > 8 &&
        Array.from({ length: Math.min(4, Math.floor(footH / 18) + 1) }, (_, i) => (
          <Rect key={i} x={footX - 40} y={heartY + 34 - i * 18} width={56} height={17} rx={8} fill="#C8C2B8" stroke={OUT} strokeWidth={2} />
        ))}
      <Line x1={x + 10} y1={heartY + 8} x2={x + w - 10} y2={heartY + 8} stroke={colors.red} strokeWidth={2} strokeDasharray="6 4" />
      <T x={x + 120} y={heartY + 2} text="heart level" size={11} color={colors.red} />
      <Circle cx={footX} cy={fy} r={18} fill="none" stroke={colors.gold} strokeWidth={2.5} strokeDasharray="5 4" />
    </G>
  );
}

/* ================= COLLARBONE (front view) ================= */

export function CollarScene({ hand, slung, bound, pale }: { hand: Pt; slung: boolean; bound: boolean; pale: number }) {
  const sk = mix(SKIN, '#C8D0DC', pale);
  const e = COL.elbow;
  return (
    <G>
      <Rect x={-800} y={-800} width={2000} height={2000} fill="#3A4A3A" />
      <Rect x={-800} y={470} width={2000} height={900} fill="#5A5A50" />
      {/* torso */}
      <Path d="M110 250 Q120 230 160 222 L240 222 Q280 230 290 250 L300 470 L100 470 Z" fill="#E0603A" stroke={OUT} strokeWidth={3} />
      <Rect x={186} y={186} width={28} height={40} fill={SKIN} stroke={OUT} strokeWidth={3} />
      <Circle cx={200} cy={150} r={40} fill={SKIN} stroke={OUT} strokeWidth={3} />
      <Path d="M160 140 Q160 104 200 104 Q240 104 240 140 Q220 124 200 126 Q178 124 160 140 Z" fill="#3B2A20" stroke={OUT} strokeWidth={2.5} />
      <Circle cx={186} cy={150} r={3.5} fill={OUT} />
      <Circle cx={214} cy={150} r={3.5} fill={OUT} />
      <Path d="M190 172 q10 -6 20 0" stroke={OUT} strokeWidth={2.5} fill="none" />
      {/* injured collarbone: his left = screen right */}
      <Path d="M214 230 Q240 222 268 232" stroke="#6A3A5A" strokeWidth={4} fill="none" />
      <Ellipse cx={244} cy={230} rx={22} ry={10} fill="#8A5A9A" opacity={0.45} />
      <Path d="M236 224 l6 8 l-4 6" stroke="#5A2A4A" strokeWidth={2} fill="none" />
      {/* good arm hanging */}
      <Path d="M114 252 L96 360 L100 450" stroke={OUT} strokeWidth={32} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M114 252 L96 360 L100 450" stroke="#E0603A" strokeWidth={26} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {/* injured arm: upper arm down, forearm across the chest */}
      <Path d={`M282 254 L${e.x} ${e.y}`} stroke={OUT} strokeWidth={32} strokeLinecap="round" />
      <Path d={`M282 254 L${e.x} ${e.y}`} stroke="#E0603A" strokeWidth={26} strokeLinecap="round" />
      <Path d={`M${e.x} ${e.y} L${hand.x + 14} ${hand.y}`} stroke={OUT} strokeWidth={30} strokeLinecap="round" />
      <Path d={`M${e.x} ${e.y} L${hand.x + 14} ${hand.y}`} stroke={sk} strokeWidth={24} strokeLinecap="round" />
      <Ellipse cx={hand.x} cy={hand.y} rx={20} ry={15} fill={sk} stroke={OUT} strokeWidth={2.5} />
      <Ellipse cx={hand.x - 18} cy={hand.y - 10} rx={3.5} ry={3} fill={mix('#E8A8A0', '#D0D8E0', pale)} stroke={OUT} strokeWidth={1} />
      {slung && (
        <G>
          <Path d={`M${hand.x - 30} ${hand.y - 20} L${e.x + 24} ${e.y - 14} L${e.x + 10} ${e.y + 30} L${hand.x - 20} ${hand.y + 26} Z`} fill="#3A7BC8" opacity={0.82} stroke={OUT} strokeWidth={2.5} />
          <Path d={`M${hand.x - 28} ${hand.y - 18} L160 226 M${e.x + 22} ${e.y - 14} L246 226`} stroke="#3A7BC8" strokeWidth={10} />
          <Circle cx={162} cy={224} r={7} fill="#3A7BC8" stroke={OUT} strokeWidth={2} />
        </G>
      )}
      {bound && <Rect x={92} y={COL.binder.y - 20} width={220} height={36} rx={6} fill="#5A6A7A" opacity={0.9} stroke={OUT} strokeWidth={2.5} />}
    </G>
  );
}

/* ================= ENVIRONMENT (Part B) ================= */

export function EnvOutside({ env, t }: { env: string; t: number }) {
  if (env === 'hypo') {
    return (
      <G>
        <Rect x={-800} y={-800} width={2000} height={1270} fill="#2A3440" />
        <Rect x={-800} y={470} width={2000} height={900} fill="#3A4630" />
        {/* tent */}
        <Path d={`M${SHADE.x0 + 10} 460 L100 260 L${SHADE.x1} 460 Z`} fill="#C86A2A" stroke={OUT} strokeWidth={3} />
        <Path d="M100 260 L80 460 L120 460 Z" fill="#5A2A10" />
        <T x={100} y={250} text="TENT" size={13} color={colors.textDim} />
        {/* rain */}
        {Array.from({ length: 40 }, (_, i) => {
          const x = (i * 47) % 420;
          const y = (t * 380 + i * 71) % 520 + 40;
          return <Line key={i} x1={x} y1={y} x2={x - 6} y2={y + 16} stroke="#8EB4D4" strokeWidth={2} opacity={0.6} />;
        })}
      </G>
    );
  }
  const stroke = env === 'stroke';
  return (
    <G>
      <Rect x={-800} y={-800} width={2000} height={1270} fill={stroke ? '#9ED4F5' : '#F2C98A'} />
      <Rect x={-800} y={470} width={2000} height={900} fill={stroke ? '#5A5A60' : '#B8945A'} />
      <Circle cx={330} cy={110} r={34} fill="#FFE066" stroke={OUT} strokeWidth={3} />
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2 + t * 0.4;
        return <Line key={i} x1={330 + Math.cos(a) * 44} y1={110 + Math.sin(a) * 44} x2={330 + Math.cos(a) * 58} y2={110 + Math.sin(a) * 58} stroke="#FFC93C" strokeWidth={4} strokeLinecap="round" />;
      })}
      {/* shade */}
      {stroke ? (
        <G>
          <Rect x={SHADE.x0 - 40} y={SHADE.y0} width={SHADE.x1 + 40} height={SHADE.y1 - SHADE.y0 + 10} fill="rgba(20,30,40,0.4)" />
          <Path d={`M${SHADE.x0 - 40} ${SHADE.y0} L${SHADE.x1 / 2} ${SHADE.y0 - 60} L${SHADE.x1 + 10} ${SHADE.y0} Z`} fill="#F2EEE8" stroke={OUT} strokeWidth={3} />
          <T x={SHADE.x1 / 2} y={SHADE.y0 - 14} text="MEDICAL" size={13} color={colors.red} />
          <Rect x={200} y={170} width={200} height={26} fill="#3A7BC8" stroke={OUT} strokeWidth={2} />
          <T x={300} y={189} text="FINISH" size={15} color="#FFFFFF" />
        </G>
      ) : (
        <G>
          <Ellipse cx={100} cy={460} rx={110} ry={30} fill="rgba(20,30,20,0.45)" />
          <Rect x={86} y={250} width={26} height={210} fill="#6A4A2A" stroke={OUT} strokeWidth={3} />
          <Circle cx={100} cy={220} r={90} fill="#4A7A3A" stroke={OUT} strokeWidth={3} />
          <Rect x={SHADE.x0} y={SHADE.y0 + 40} width={SHADE.x1} height={SHADE.y1 - SHADE.y0 - 30} fill="rgba(20,30,20,0.3)" />
        </G>
      )}
      {/* heat shimmer */}
      {[0, 1, 2].map((i) => (
        <Path key={i} d={`M${220 + i * 50} ${470 - ((t * 30 + i * 20) % 40)} q6 -6 0 -12 q-6 -6 0 -12`} stroke="rgba(255,255,255,0.5)" strokeWidth={2} fill="none" />
      ))}
    </G>
  );
}

export function SittingPatient({ p, env, gear, t, held }: { p: Pt; env: string; gear: string[]; t: number; held: boolean }) {
  const shiver = env === 'hypo' ? Math.sin(t * 40) * 1.5 : 0;
  const hot = env === 'stroke' || env === 'strokePacks';
  const sk = hot ? '#E8907A' : env === 'hypo' ? '#C8C8D8' : '#E8C0A8';
  const shirt = gear.includes('vest') ? '#F2E040' : gear.includes('jacket') ? '#2A5A8A' : gear.includes('bib') ? '#F2EEE8' : gear.includes('shirt') ? '#7A8A9A' : '#C8C2B8';
  return (
    <G transform={`translate(${p.x + shiver} ${p.y}) scale(${held ? 1.04 : 1})`}>
      <Ellipse cx={0} cy={86} rx={56} ry={10} fill="rgba(0,0,0,0.25)" />
      {/* legs (sitting, knees up) */}
      <Path d="M-10 40 L30 20 L40 80" stroke={OUT} strokeWidth={26} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M-10 40 L30 20 L40 80" stroke="#3A4F6A" strokeWidth={20} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {/* torso */}
      <Path d="M-26 44 L-22 -40 Q0 -54 22 -40 L18 44 Z" fill={shirt} stroke={OUT} strokeWidth={3} />
      {gear.includes('vest') && <Path d="M-22 -10 L18 -10 M-22 10 L18 10" stroke="#C0C0C0" strokeWidth={5} />}
      {gear.includes('bib') && (
        <G>
          <Rect x={-14} y={-20} width={28} height={20} fill="#FFFFFF" stroke={OUT} strokeWidth={2} />
          <T x={0} y={-5} text="214" size={11} color={OUT} />
        </G>
      )}
      <Circle cx={0} cy={-74} r={26} fill={sk} stroke={OUT} strokeWidth={3} />
      <Path d="M-8 -78 l4 0 M6 -78 l4 0" stroke={OUT} strokeWidth={2.5} strokeLinecap="round" />
      <Path d={hot ? 'M-6 -62 q6 4 12 0' : 'M-6 -60 q6 -4 12 0'} stroke={OUT} strokeWidth={2.5} fill="none" />
      {gear.includes('hardhat') && <Path d="M-30 -84 Q-28 -116 4 -116 Q30 -114 32 -84 Z" fill="#F2B233" stroke={OUT} strokeWidth={3} />}
      {env === 'heatEx' && [0, 1].map((i) => <Path key={i} d={`M${-20 + i * 36} ${-70 + ((t * 20 + i * 8) % 20)} q2 4 0 6`} stroke="#9ED4F5" strokeWidth={3} fill="none" />)}
      {hot && <T x={30} y={-104} text="?!" size={20} color={colors.red} />}
      {/* arms */}
      <Path d="M-20 -30 L-30 20 L-6 30" stroke={OUT} strokeWidth={20} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M-20 -30 L-30 20 L-6 30" stroke={sk} strokeWidth={14} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </G>
  );
}

export function EnvInside({ env }: { env: string }) {
  if (env === 'hypo') {
    return (
      <G>
        <Rect x={-800} y={-800} width={2000} height={2000} fill="#5A3A20" />
        <Path d="M-40 230 L200 120 L440 230 L440 470 L-40 470 Z" fill="#7A4A28" stroke={OUT} strokeWidth={3} />
        <Rect x={-800} y={430} width={2000} height={70} fill="#3A2A1A" />
        <T x={200} y={160} text="INSIDE THE TENT (cold ground)" size={12} color="#E8C8A8" />
      </G>
    );
  }
  return (
    <G>
      <Rect x={-800} y={-800} width={2000} height={2000} fill={env === 'heatEx' ? '#7A8A5A' : '#6A7A8A'} />
      <Rect x={-800} y={-800} width={2000} height={2000} fill="rgba(10,20,10,0.25)" />
      <T x={200} y={160} text={env === 'heatEx' ? 'IN THE SHADE' : 'MEDICAL TENT SHADE'} size={12} color="#E8F0E0" />
    </G>
  );
}

/** lying patient, top-down, head left */
export function LyingPatient({ env, gear, foam, bagged, hatted, packs, wet, inTub, drink, temp, t, fanOn }: { env: string; gear: string[]; foam: boolean; bagged: boolean; hatted: boolean; packs: Pt[]; wet: number; inTub: boolean; drink: boolean; temp: number; t: number; fanOn: boolean }) {
  const hot = env === 'stroke' || env === 'strokePacks';
  const heat = hot ? Math.max(0, Math.min(1, (temp - 101) / 5)) : 0;
  const cold = env === 'hypo' ? Math.max(0, Math.min(1, (96 - temp) / 4)) : 0;
  const sk = mix(mix('#E2AE88', '#E8705A', heat), '#B8C0D8', cold);
  const shiver = env === 'hypo' && temp < 95.5 ? Math.sin(t * 40) * 1.2 : 0;
  const shirtCol = gear.includes('vest') ? '#F2E040' : gear.includes('jacket') ? '#2A5A8A' : gear.includes('shirt') ? '#7A8A9A' : gear.includes('bib') ? '#F2EEE8' : null;
  const tub = env === 'stroke';
  return (
    <G>
      {tub && (
        <G>
          <Rect x={TUB.x} y={TUB.y} width={TUB.w} height={TUB.h} rx={14} fill="#5A6A7A" stroke={OUT} strokeWidth={3} />
          <Rect x={TUB.x + 8} y={TUB.y + 8} width={TUB.w - 16} height={TUB.h - 16} rx={10} fill="#8ED0F0" />
          {[0, 1, 2].map((i) => <Rect key={i} x={TUB.x + 30 + i * 40} y={TUB.y + 16 + (i % 2) * 14} width={14} height={12} rx={2} fill="#F2FBFF" stroke="#8ABCD8" strokeWidth={1.5} />)}
          <T x={TUB.x + TUB.w / 2} y={TUB.y + TUB.h + 16} text="ICE WATER TUB" size={11} color="#E8F0F8" />
        </G>
      )}
      {inTub ? (
        <G>
          <Circle cx={TUB.x + 34} cy={TUB.y + 30} r={20} fill={sk} stroke={OUT} strokeWidth={2.5} />
          <Rect x={TUB.x + 54} y={TUB.y + 16} width={90} height={30} rx={12} fill={sk} opacity={0.5} />
          <Rect x={TUB.x + 8} y={TUB.y + 36} width={TUB.w - 16} height={TUB.h - 44} fill="#8ED0F0" opacity={0.85} />
          <T x={TUB.x + TUB.w / 2} y={TUB.y - 8} text="head above water" size={11} color="#E8F0F8" />
        </G>
      ) : (
        <G transform={`translate(${shiver} 0)`}>
          {foam && <Rect x={30} y={262} width={366} height={116} rx={10} fill="#3A9E6A" stroke={OUT} strokeWidth={2.5} />}
          {/* legs */}
          {[302, 338].map((y) => (
            <G key={y}>
              <Path d={`M250 ${y} L370 ${y}`} stroke={OUT} strokeWidth={30} strokeLinecap="round" />
              <Path d={`M250 ${y} L370 ${y}`} stroke="#3A4F6A" strokeWidth={24} strokeLinecap="round" />
              <Ellipse cx={380} cy={y} rx={10} ry={13} fill={sk} stroke={OUT} strokeWidth={2.5} />
            </G>
          ))}
          {/* arms */}
          {[266, 374].map((y) => (
            <G key={y}>
              <Path d={`M128 ${y < 320 ? 290 : 350} L250 ${y}`} stroke={OUT} strokeWidth={24} strokeLinecap="round" />
              <Path d={`M128 ${y < 320 ? 290 : 350} L250 ${y}`} stroke={sk} strokeWidth={18} strokeLinecap="round" />
            </G>
          ))}
          {/* torso */}
          <Rect x={112} y={278} width={160} height={84} rx={30} fill={shirtCol ?? sk} stroke={OUT} strokeWidth={3} />
          {gear.includes('vest') && <Path d="M150 278 v84 M200 278 v84" stroke="#C0C0C0" strokeWidth={6} />}
          {gear.includes('bib') && <Rect x={160} y={304} width={34} height={28} fill="#FFFFFF" stroke={OUT} strokeWidth={2} />}
          {env === 'hypo' && gear.length > 0 && [0, 1, 2, 3].map((i) => <Ellipse key={i} cx={140 + i * 32} cy={300 + (i % 2) * 30} rx={4} ry={6} fill="#9ED4F5" opacity={0.8} />)}
          {/* head */}
          <Rect x={92} y={308} width={26} height={24} fill={sk} stroke={OUT} strokeWidth={2.5} />
          <Circle cx={BODY.head.x} cy={BODY.head.y} r={26} fill={sk} stroke={OUT} strokeWidth={3} />
          <Path d={`M${BODY.head.x - 26} ${BODY.head.y} Q${BODY.head.x - 26} ${BODY.head.y - 26} ${BODY.head.x - 4} ${BODY.head.y - 26} L${BODY.head.x - 4} ${BODY.head.y + 26} Q${BODY.head.x - 26} ${BODY.head.y + 26} ${BODY.head.x - 26} ${BODY.head.y} Z`} fill="#3B2A20" />
          <Path d={`M${BODY.head.x + 6} ${BODY.head.y - 9} l0 4 M${BODY.head.x + 6} ${BODY.head.y + 5} l0 4`} stroke={OUT} strokeWidth={2.5} strokeLinecap="round" />
          {gear.includes('hardhat') && <Ellipse cx={BODY.head.x - 26} cy={BODY.head.y} rx={14} ry={30} fill="#F2B233" stroke={OUT} strokeWidth={3} />}
          {hatted && <Path d={`M${BODY.head.x - 28} ${BODY.head.y - 24} Q${BODY.head.x - 4} ${BODY.head.y - 30} ${BODY.head.x - 2} ${BODY.head.y} Q${BODY.head.x - 4} ${BODY.head.y + 30} ${BODY.head.x - 28} ${BODY.head.y + 24} Z`} fill="#8A3A3A" stroke={OUT} strokeWidth={2.5} />}
          {bagged && <Rect x={104} y={264} width={290} height={112} rx={40} fill="#C86A2A" opacity={0.92} stroke={OUT} strokeWidth={3} />}
          {wet > 0.05 && <Rect x={110} y={270} width={170} height={100} rx={30} fill="#9ED4F5" opacity={wet * 0.35} />}
          {packs.map((p, i) => (
            <Rect key={i} x={p.x - 14} y={p.y - 10} width={28} height={20} rx={6} fill={env === 'hypo' ? '#F0524F' : '#9ED4F5'} stroke={OUT} strokeWidth={2} />
          ))}
          {drink && (
            <G>
              <Rect x={BODY.mouth.x + 6} y={BODY.mouth.y - 34} width={16} height={30} rx={5} fill="#4AB0E8" stroke={OUT} strokeWidth={2} transform={`rotate(-40 ${BODY.mouth.x + 14} ${BODY.mouth.y - 18})`} />
            </G>
          )}
          {hot && heat > 0.2 && [0, 1, 2].map((i) => <Path key={i} d={`M${150 + i * 40} ${270 - ((t * 24 + i * 9) % 26)} q5 -5 0 -10 q-5 -5 0 -10`} stroke="rgba(255,120,80,0.6)" strokeWidth={2.5} fill="none" />)}
        </G>
      )}
      {fanOn && [0, 1, 2].map((i) => {
        const x = 400 - ((t * 260 + i * 70) % 260);
        return <Path key={`w${i}`} d={`M${x} ${290 + i * 22} q-14 -6 -28 0 t-28 0`} stroke="#F2EEE8" strokeWidth={3} fill="none" opacity={0.7} />;
      })}
    </G>
  );
}

export function TempPanel({ temp, env, lines }: { temp: number; env: string; lines: string[] }) {
  const x = 8;
  const y = 62;
  const c = ((temp - 32) * 5) / 9;
  const lo = env === 'hypo' ? 89 : 97;
  const hi = env === 'hypo' ? 99 : 108;
  const k = Math.max(0, Math.min(1, (temp - lo) / (hi - lo)));
  const danger = env === 'hypo' ? temp < 95 : temp >= 103;
  return (
    <G>
      <Rect x={x} y={y} width={196} height={86} rx={12} fill="rgba(12,16,20,0.86)" stroke="#2E3944" strokeWidth={2} />
      <Rect x={x + 12} y={y + 10} width={12} height={58} rx={6} fill="#2A333C" stroke={OUT} strokeWidth={1.5} />
      <Rect x={x + 15} y={y + 10 + 56 * (1 - k)} width={6} height={56 * k} rx={3} fill={danger ? colors.red : env === 'hypo' ? colors.blue : colors.orange} />
      <Circle cx={x + 18} cy={y + 74} r={7} fill={danger ? colors.red : env === 'hypo' ? colors.blue : colors.orange} stroke={OUT} strokeWidth={1.5} />
      <T x={x + 34} y={y + 26} text={`${temp.toFixed(1)}°F  ${c.toFixed(1)}°C`} size={14} anchor="start" color={danger ? colors.red : colors.text} />
      {lines.slice(0, 3).map((l, i) => (
        <T key={i} x={x + 34} y={y + 44 + i * 15} text={l} size={11} anchor="start" color={colors.textDim} />
      ))}
    </G>
  );
}
