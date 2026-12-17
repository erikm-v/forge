import { Circle, Ellipse, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import {
  ARM_Y,
  DECIDE_HOME,
  DECIDE_MED,
  DECOY_MARK,
  ENTRY,
  EXIT,
  FACE,
  MAN_FEET_Y,
  PALM_RX,
  PALM_RY,
  PLUG,
  SHADE_X,
  TRAY_Y,
  VBW,
  armW,
  burnRadii,
  coolClock,
  tapPt,
  type ItemId,
  type KitItem,
  type Sim,
  type Strip,
} from './burnSim';

export const OUT = '#0C1014';
const SKIN = '#E2AE88';

export function Pill({ x, y, text, color = colors.text, bg = 'rgba(12,16,20,0.85)', size = 13 }: { x: number; y: number; text: string; color?: string; bg?: string; size?: number }) {
  const w = text.length * size * 0.62 + 14;
  const h = size + 9;
  return (
    <G>
      <Rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={h / 2} fill={bg} />
      <SvgText x={x} y={y + size * 0.36} fontSize={size} fontFamily={fonts.heavy} fontWeight="800" fill={color} textAnchor="middle">
        {text}
      </SvgText>
    </G>
  );
}

export function Ring({ x, y, r, pulse, color = '#FFFFFF' }: { x: number; y: number; r: number; pulse: number; color?: string }) {
  return <Circle cx={x} cy={y} r={r + pulse * 4} fill="none" stroke={color} strokeWidth={2.5} strokeDasharray="6 5" opacity={0.55 + pulse * 0.35} />;
}

export function FlameShape({ x, y, k, t, seed = 0 }: { x: number; y: number; k: number; t: number; seed?: number }) {
  if (k <= 0.02) return null;
  const f = 1 + Math.sin(t * 13 + seed) * 0.1 + Math.sin(t * 7 + seed * 2) * 0.07;
  const h = 46 * k * f;
  const w = 16 * k;
  const lean = Math.sin(t * 5 + seed) * 5 * k;
  return (
    <G>
      <Path d={`M${x - w},${y} Q${x - w * 1.2},${y - h * 0.5} ${x + lean},${y - h} Q${x + w * 1.2},${y - h * 0.5} ${x + w},${y} Z`} fill={colors.orange} stroke={OUT} strokeWidth={2} />
      <Path d={`M${x - w * 0.5},${y} Q${x - w * 0.6},${y - h * 0.35} ${x + lean * 0.6},${y - h * 0.62} Q${x + w * 0.6},${y - h * 0.35} ${x + w * 0.5},${y} Z`} fill={colors.gold} />
    </G>
  );
}

// ---------- arm view ----------

function armPath(s: Sim) {
  const part = s.cfg.part;
  const y = ARM_Y;
  if (part === 'hand') {
    return `M-40,${y - 40} L150,${y - 44} Q230,${y - 54} 300,${y - 46} L392,${y - 34} Q404,${y - 22} 392,${y - 10} L330,${y - 6} L396,${y + 4} Q406,${y + 16} 394,${y + 26} L320,${y + 34} Q240,${y + 50} 150,${y + 44} L-40,${y + 40} Z`;
  }
  const w0 = armW(s, 0) / 2;
  const w1 = armW(s, 320) / 2;
  if (part === 'calf') {
    return `M-40,${y - w0} Q160,${y - w0 - 8} 320,${y - w1} L320,${y + w1} Q160,${y + w0 + 10} -40,${y + w0} Z`;
  }
  return `M-40,${y - w0} Q160,${y - w0 - 4} 330,${y - w1} L330,${y + w1} Q160,${y + w0 + 4} -40,${y + w0} Z`;
}

function Hand({ s }: { s: Sim }) {
  const y = ARM_Y;
  if (s.cfg.part === 'calf') {
    return (
      <G>
        <Path d={`M316,${y - 40} L370,${y - 44} Q420,${y - 40} 430,${y + 10} L430,${y + 46} L316,${y + 46} Z`} fill="#2A2018" stroke={OUT} strokeWidth={3} />
        <Rect x={290} y={y - 46} width={40} height={92} rx={8} fill="#E9EEF2" stroke={OUT} strokeWidth={2.5} />
      </G>
    );
  }
  if (s.cfg.part === 'hand') return null;
  const sc = s.cfg.child ? 0.75 : 1;
  return (
    <G transform={`translate(330 ${y}) scale(${sc})`}>
      <Path d="M-4,-30 Q40,-34 58,-22 L92,-18 Q100,-12 92,-6 L60,-4 L96,2 Q104,8 96,14 L60,16 L88,22 Q94,28 86,32 L52,30 Q20,36 -4,30 Z" fill={SKIN} stroke={OUT} strokeWidth={3} strokeLinejoin="round" />
      <Path d="M20,-30 Q30,-50 48,-48 Q54,-44 44,-34" fill={SKIN} stroke={OUT} strokeWidth={3} />
    </G>
  );
}

export function ArmView({ s, pulse }: { s: Sim; pulse: number }) {
  const c = s.cfg;
  const t = s.t;
  const { rx, ry } = burnRadii(s);
  const bx = c.burnX;
  const heat = s.heat;
  const tp = tapPt(s);
  const sun = c.source === 'sun';
  const burnCol = c.depth === 'superficial' ? mix('#E58A7A', '#F2604E', heat) : mix('#D0605A', '#E83A30', heat);
  const armTop = ARM_Y - armW(s, bx) / 2;
  return (
    <G>
      {/* wall + sink */}
      <Rect x={-800} y={-800} width={VBW + 1600} height={2000} fill="#3A434C" />
      <Rect x={-800} y={180} width={VBW + 1600} height={310} fill="#8E99A3" />
      <Rect x={20} y={200} width={360} height={270} rx={30} fill="#B8C2CC" stroke={OUT} strokeWidth={3} />
      <Ellipse cx={bx} cy={440} rx={14} ry={6} fill="#5A646E" stroke={OUT} strokeWidth={2} />
      {/* faucet */}
      <Rect x={bx - 12} y={-40} width={24} height={108} fill="#C9D2DA" stroke={OUT} strokeWidth={3} />
      <Path d={`M${bx - 12},68 Q${bx - 12},120 ${bx},150 L${bx + 12},150 Q${bx + 12},120 ${bx + 12},68 Z`} fill="#C9D2DA" stroke={OUT} strokeWidth={3} />
      <G transform={`rotate(${s.water ? -28 : 0} ${bx + 8} ${tp.y + 6})`}>
        <Rect x={bx + 4} y={tp.y} width={66} height={14} rx={7} fill="#3A9EE8" stroke={OUT} strokeWidth={2.5} />
      </G>
      <Pill x={bx + 100} y={tp.y + 6} text="COOL TAP" size={12} />
      {s.step === 'cool' && !s.water && <Ring x={tp.x + 12} y={tp.y + 6} r={40} pulse={pulse} color={colors.blue} />}
      {/* arm */}
      <Path d={armPath(s)} fill={SKIN} stroke={OUT} strokeWidth={3} strokeLinejoin="round" />
      <Hand s={s} />
      {sun && <Path d={armPath(s)} fill="#F0604E" opacity={0.25 + heat * 0.35} />}
      {/* burn */}
      {!sun && (
        <G>
          <Ellipse cx={bx} cy={ARM_Y} rx={rx} ry={ry} fill={burnCol} stroke="#A83A30" strokeWidth={2} />
          {c.depth === 'full' && (
            <G>
              <Ellipse cx={bx - rx * 0.15} cy={ARM_Y} rx={rx * 0.5} ry={ry * 0.6} fill="#EDE3D2" stroke="#6A4A3A" strokeWidth={2} />
              <Ellipse cx={bx + rx * 0.35} cy={ARM_Y + 4} rx={rx * 0.22} ry={ry * 0.35} fill="#3A2A22" />
            </G>
          )}
          {c.depth !== 'superficial' &&
            [
              [-0.5, -0.3, 0.16],
              [0.3, 0.25, 0.2],
              [0.6, -0.35, 0.12],
            ].map(([dx, dy, r], i) => <Ellipse key={i} cx={bx + rx * dx} cy={ARM_Y + ry * dy} rx={rx * r + 3} ry={ry * r + 3} fill="#F6E6D8" stroke="#C9A08A" strokeWidth={1.5} opacity={0.9} />)}
          {c.source === 'electrical' && <Circle cx={bx} cy={ARM_Y} r={8} fill="#3A2A22" />}
        </G>
      )}
      {s.powder > 0.01 &&
        Array.from({ length: 26 }, (_, i) => {
          const a = i * 2.39;
          const r = Math.sqrt((i + 0.5) / 26);
          return <Circle key={i} cx={bx + Math.cos(a) * r * (rx + 14)} cy={ARM_Y + Math.sin(a) * r * (ry + 10)} r={5} fill="#F4F1EA" opacity={s.powder} />;
        })}
      {/* clothing, jewelry */}
      {s.strips.map((sp, i) => (sp.off ? null : <StripArt key={i} s={s} sp={sp} />))}
      {/* cling film */}
      {s.film > 0 && <Rect x={bx - rx - 16} y={ARM_Y - ry - 12} width={rx * 2 + 32} height={ry * 2 + 24} rx={10} fill="#DDEFFF" opacity={0.45} stroke="#9ED4F5" strokeWidth={2} />}
      {s.filmStrip && <Rect x={s.filmStrip.x0} y={ARM_Y - ry - 12} width={Math.max(4, s.filmStrip.x1 - s.filmStrip.x0)} height={ry * 2 + 24} fill="#DDEFFF" opacity={0.4} />}
      {/* water */}
      {s.splash > 0 && (
        <G opacity={s.splash}>
          <Rect x={bx - 8} y={150} width={16} height={armTop - 150} fill="#8FD0FF" opacity={0.85} />
          {[0, 1, 2, 3, 4, 5].map((k) => {
            const ph = (t * 3 + k / 6) % 1;
            const dir = k % 2 ? 1 : -1;
            return <Circle key={k} cx={bx + dir * (10 + ph * 50)} cy={armTop - 4 + ph * ph * 60} r={3.5} fill="#8FD0FF" opacity={1 - ph} />;
          })}
          <Path d={`M${bx - rx},${ARM_Y + armW(s, bx) / 2 + 2} Q${bx},${ARM_Y + armW(s, bx) / 2 + 12} ${bx + rx},${ARM_Y + armW(s, bx) / 2 + 2}`} stroke="#8FD0FF" strokeWidth={4} fill="none" strokeDasharray="8 6" strokeDashoffset={-t * 40} />
        </G>
      )}
      {c.child && <Blanket on={s.blanket} />}
    </G>
  );
}

function Blanket({ on }: { on: boolean }) {
  if (!on) return null;
  return (
    <G>
      <Path d={`M-60,${ARM_Y - 70} L120,${ARM_Y - 60} Q140,${ARM_Y} 120,${ARM_Y + 70} L-60,${ARM_Y + 80} Z`} fill="#4A7AB0" stroke={OUT} strokeWidth={3} />
      <Path d={`M-40,${ARM_Y - 40} L110,${ARM_Y - 34} M-40,${ARM_Y} L118,${ARM_Y} M-40,${ARM_Y + 40} L110,${ARM_Y + 40}`} stroke="#6A9AD0" strokeWidth={4} />
    </G>
  );
}

function StripArt({ s, sp }: { s: Sim; sp: Strip }) {
  const w = armW(s, sp.home.x);
  switch (sp.id) {
    case 'watch':
      return (
        <G>
          <Rect x={sp.x - 9} y={sp.y - w / 2 - 3} width={18} height={w + 6} rx={4} fill="#3A3F45" stroke={OUT} strokeWidth={2.5} />
          <Circle cx={sp.x} cy={sp.y - w / 2 + 4} r={11} fill="#E9EEF2" stroke={OUT} strokeWidth={2.5} />
          <Pill x={sp.x} y={sp.y - w / 2 - 26} text="WATCH" size={12} />
        </G>
      );
    case 'ring':
      return (
        <G>
          <Rect x={sp.x - 5} y={sp.y - 12} width={10} height={24} rx={3} fill={colors.gold} stroke={OUT} strokeWidth={2} />
          <Pill x={sp.x} y={sp.y + 30} text="RING" size={12} />
        </G>
      );
    case 'glove':
      return (
        <G>
          <Path d={`M${sp.x - 50},${sp.y - 32} L${sp.x + 40},${sp.y - 30} Q${sp.x + 64},${sp.y} ${sp.x + 40},${sp.y + 30} L${sp.x - 50},${sp.y + 32} Z`} fill="#6A9A3A" stroke={OUT} strokeWidth={3} />
          {Array.from({ length: 8 }, (_, i) => <Circle key={i} cx={sp.x - 40 + i * 11} cy={sp.y - 14 + (i % 3) * 12} r={4} fill="#F4F1EA" />)}
          <Pill x={sp.x} y={sp.y + 48} text="GLOVE" size={12} />
        </G>
      );
    case 'sleeve': {
      const scald = s.cfg.source === 'scald';
      const x0 = scald ? sp.x - 70 : sp.x - 130;
      const x1 = scald ? sp.x + 70 : sp.x + 46;
      return (
        <G>
          <Path d={`M${x0},${sp.y - w / 2 - 6} L${x1},${sp.y - w / 2 - 4} L${x1 - 8},${sp.y + w / 2 + 4} L${x0},${sp.y + w / 2 + 6} Z`} fill={scald ? '#E0B23C' : '#6A5A4A'} stroke={OUT} strokeWidth={3} opacity={0.97} />
          {scald && <Path d={`M${x0 + 20},${sp.y - 6} q20,10 40,0 q20,-10 40,0`} stroke="#B08A2A" strokeWidth={3} fill="none" />}
          {!scald && <Path d={`M${x1},${sp.y - w / 2 - 4} l-10,12 l8,10 l-10,14 l8,12`} stroke="#2A1A12" strokeWidth={4} fill="none" />}
          <Pill x={Math.max(66, (x0 + x1) / 2)} y={sp.y - w / 2 - 22} text={scald ? 'WET SHIRT' : 'LOOSE SLEEVE'} size={12} />
        </G>
      );
    }
    case 'stuck':
      return (
        <G>
          <Path d={`M${sp.x - 16},${sp.y - 10} L${sp.x + 10},${sp.y - 14} L${sp.x + 18},${sp.y + 6} L${sp.x - 6},${sp.y + 14} Z`} fill="#3A2A22" stroke={OUT} strokeWidth={2} />
          <Pill x={sp.x} y={sp.y + 32} text="STUCK" size={12} color={colors.gold} />
        </G>
      );
  }
}

export function HeatPanel({ s }: { s: Sim }) {
  const c = s.cfg;
  const k = Math.min(1, s.coolS / (c.coolMin * 60));
  const y = 506;
  return (
    <G>
      <SvgText x={24} y={y - 8} fontSize={12} fontFamily={fonts.heavy} fill={colors.textDim}>
        SKIN HEAT
      </SvgText>
      <Rect x={24} y={y} width={150} height={14} rx={7} fill="#1B2229" stroke={OUT} strokeWidth={2} />
      <Rect x={26} y={y + 2} width={146 * s.heat} height={10} rx={5} fill={mix('#3A9EE8', '#F0524F', s.heat)} />
      <Rect x={214} y={y - 22} width={164} height={40} rx={12} fill="#1B2229" stroke={k >= 1 ? colors.green : OUT} strokeWidth={3} />
      <Rect x={218} y={y + 10} width={156 * k} height={5} rx={2.5} fill={k >= 1 ? colors.green : colors.blue} />
      <SvgText x={296} y={y + 4} fontSize={17} fontFamily={fonts.brand} fill={colors.text} textAnchor="middle">
        {`${coolClock(s)} / ${c.coolMin}:00`}
      </SvgText>
    </G>
  );
}

export function FaceBadge({ s }: { s: Sim }) {
  const x = FACE.x;
  const y = FACE.y;
  const r = s.cfg.child ? 24 : 28;
  const hurt = s.heat > 0.5 && s.cfg.depth !== 'full';
  return (
    <G>
      <Circle cx={x} cy={y} r={r} fill={SKIN} stroke={OUT} strokeWidth={3} />
      <Path d={`M${x - r + 2},${y - 6} Q${x - r + 6},${y - r - 4} ${x},${y - r} Q${x + r - 6},${y - r - 4} ${x + r - 2},${y - 6} Q${x},${y - r * 0.6} ${x - r + 2},${y - 6} Z`} fill={s.cfg.child ? '#C9A060' : '#4A3222'} stroke={OUT} strokeWidth={2} />
      <Path d={hurt ? `M${x - 11},${y} l6,-3 M${x + 11},${y} l-6,-3` : `M${x - 11},${y} h6 M${x + 5},${y} h6`} stroke={OUT} strokeWidth={2.5} strokeLinecap="round" />
      <Path d={hurt ? `M${x - 8},${y + 13} q8,-7 16,0` : `M${x - 7},${y + 12} q7,4 14,0`} stroke={OUT} strokeWidth={2.5} fill="none" strokeLinecap="round" />
    </G>
  );
}

export function PalmTemplate({ s, pulse, active }: { s: Sim; pulse: number; active: boolean }) {
  const { x, y } = s.palm;
  return (
    <G>
      {active && <Ring x={x} y={y} r={54} pulse={pulse} />}
      <G opacity={0.8}>
        <Ellipse cx={x} cy={y + 8} rx={PALM_RX * 0.8} ry={PALM_RY * 0.62} fill="#FFFFFF" fillOpacity={0.25} stroke="#FFFFFF" strokeWidth={3} strokeDasharray="6 4" />
        {[-18, -6, 6, 18].map((dx, i) => (
          <Rect key={i} x={x + dx - 5} y={y - PALM_RY + 2 - (i === 1 || i === 2 ? 6 : 0)} width={10} height={30} rx={5} fill="#FFFFFF" fillOpacity={0.25} stroke="#FFFFFF" strokeWidth={2.5} />
        ))}
      </G>
      <Pill x={x} y={y + PALM_RY + 16} text="HIS PALM = 1%" size={12} />
    </G>
  );
}

export function DecideButtons({ pulse }: { pulse: number }) {
  return (
    <G>
      <Rect x={DECIDE_HOME.x - 88} y={DECIDE_HOME.y - 24} width={176} height={48} rx={24} fill="#2E5A2A" stroke={OUT} strokeWidth={3} />
      <SvgText x={DECIDE_HOME.x} y={DECIDE_HOME.y + 6} fontSize={15} fontFamily={fonts.heavy} fontWeight="800" fill="#FFFFFF" textAnchor="middle">
        TREAT AT HOME
      </SvgText>
      <Rect x={DECIDE_MED.x - 88} y={DECIDE_MED.y - 24} width={176} height={48} rx={24} fill="#8A2A2A" stroke={OUT} strokeWidth={3 + pulse} />
      <SvgText x={DECIDE_MED.x} y={DECIDE_MED.y + 6} fontSize={15} fontFamily={fonts.heavy} fontWeight="800" fill="#FFFFFF" textAnchor="middle">
        MEDICAL HELP
      </SvgText>
    </G>
  );
}

const ITEM_LABEL: Record<ItemId, string> = {
  ice: 'ICE',
  butter: 'BUTTER',
  paste: 'TOOTHPASTE',
  film: 'CLING FILM',
  cotton: 'COTTON',
  blanket: 'BLANKET',
  brush: 'BRUSH',
  aloe: 'ALOE GEL',
  bottle: 'WATER',
  palm: 'PALM',
};

export function ItemIcon({ id, x, y, s = 1 }: { id: ItemId; x: number; y: number; s?: number }) {
  let b;
  switch (id) {
    case 'ice':
      b = (
        <G>
          <Rect x={-16} y={-14} width={18} height={18} rx={3} fill="#DDF3FF" stroke={OUT} strokeWidth={2} transform="rotate(-10)" />
          <Rect x={0} y={-6} width={18} height={18} rx={3} fill="#C9EBFF" stroke={OUT} strokeWidth={2} transform="rotate(12)" />
        </G>
      );
      break;
    case 'butter':
      b = (
        <G>
          <Rect x={-20} y={-6} width={40} height={16} rx={3} fill="#E9EEF2" stroke={OUT} strokeWidth={2} />
          <Rect x={-14} y={-16} width={28} height={12} rx={2} fill="#F7E07A" stroke={OUT} strokeWidth={2} />
        </G>
      );
      break;
    case 'paste':
      b = (
        <G>
          <Path d="M-22,-8 L14,-10 L22,-4 L22,4 L14,10 L-22,8 Z" fill="#E9EEF2" stroke={OUT} strokeWidth={2} />
          <Path d="M-14,0 h24" stroke={colors.blue} strokeWidth={4} />
        </G>
      );
      break;
    case 'film':
      b = (
        <G>
          <Rect x={-24} y={-10} width={48} height={20} rx={10} fill="#DDEFFF" stroke={OUT} strokeWidth={2} />
          <Path d="M-16,-10 v20 M16,-10 v20" stroke="#9ED4F5" strokeWidth={2} />
        </G>
      );
      break;
    case 'cotton':
      b = (
        <G>
          {[-10, 0, 10].map((dx, i) => (
            <Circle key={i} cx={dx} cy={i === 1 ? -6 : 2} r={10} fill="#FFFFFF" stroke={OUT} strokeWidth={2} />
          ))}
        </G>
      );
      break;
    case 'blanket':
      b = <Rect x={-22} y={-14} width={44} height={28} rx={5} fill="#4A7AB0" stroke={OUT} strokeWidth={2.5} />;
      break;
    case 'brush':
      b = (
        <G>
          <Rect x={-24} y={-6} width={30} height={12} rx={4} fill="#9A6A3A" stroke={OUT} strokeWidth={2} />
          <Rect x={6} y={-10} width={18} height={20} rx={2} fill="#E0B23C" stroke={OUT} strokeWidth={2} />
        </G>
      );
      break;
    case 'aloe':
      b = (
        <G>
          <Rect x={-10} y={-16} width={20} height={32} rx={5} fill="#7BC62D" stroke={OUT} strokeWidth={2.5} />
          <Rect x={-6} y={-22} width={12} height={8} rx={2} fill="#E9EEF2" stroke={OUT} strokeWidth={2} />
        </G>
      );
      break;
    case 'bottle':
      b = (
        <G>
          <Rect x={-10} y={-16} width={20} height={34} rx={6} fill="#8FD0FF" stroke={OUT} strokeWidth={2.5} />
          <Rect x={-5} y={-22} width={10} height={8} rx={2} fill="#3A9EE8" stroke={OUT} strokeWidth={2} />
        </G>
      );
      break;
    default:
      b = null;
  }
  return <G transform={`translate(${x} ${y}) scale(${s})`}>{b}</G>;
}

export function KitTray({ items, held }: { items: KitItem[]; held: ItemId | null }) {
  return (
    <G>
      <Rect x={-800} y={TRAY_Y - 46} width={VBW + 1600} height={600} fill="#1B2229" />
      <Line x1={-800} y1={TRAY_Y - 46} x2={VBW + 800} y2={TRAY_Y - 46} stroke="#2E3944" strokeWidth={3} />
      {items.map((it) => (
        <G key={it.id} opacity={it.used ? 0.25 : 1}>
          <Rect x={it.home.x - 29} y={it.home.y - 30} width={58} height={54} rx={10} fill="#232C35" stroke="#2E3944" strokeWidth={2} />
          <SvgText x={it.home.x} y={it.home.y + 40} fontSize={10.5} fontFamily={fonts.heavy} fill={colors.textDim} textAnchor="middle">
            {ITEM_LABEL[it.id]}
          </SvgText>
        </G>
      ))}
      {items.map((it) => (it.used ? null : <ItemIcon key={`i${it.id}`} id={it.id} x={it.x} y={it.y - 3} s={held === it.id ? 1.25 : 1} />))}
    </G>
  );
}

// ---------- person views ----------

function Floor({ color = '#4A4F55', wall = '#30363D' }: { color?: string; wall?: string }) {
  return (
    <G>
      <Rect x={-800} y={-800} width={VBW + 1600} height={800 + MAN_FEET_Y} fill={wall} />
      <Rect x={-800} y={MAN_FEET_Y} width={VBW + 1600} height={800} fill={color} />
    </G>
  );
}

/** standing (down 0) to lying (down 1) man, side view, with flames */
export function BurningMan({ s, pulse }: { s: Sim; pulse: number }) {
  const t = s.t;
  const d = Math.min(1, s.down);
  const x = s.manX;
  const ang = d * 90;
  const roll = s.down >= 1 ? Math.sin((x - 200) * 0.06) * 12 : 0;
  return (
    <G>
      <Floor />
      <Rect x={250} y={380} width={140} height={140} fill="#6A5A4A" stroke={OUT} strokeWidth={3} />
      <Rect x={280} y={350} width={60} height={30} rx={4} fill="#5A6168" stroke={OUT} strokeWidth={2.5} />
      <G transform={`translate(${x} ${MAN_FEET_Y - 4}) rotate(${-ang + roll} 0 -10)`}>
        <Path d="M-14,0 L-10,-110 L12,-110 L16,0 Z" fill="#3A4350" stroke={OUT} strokeWidth={3} />
        <Rect x={-22} y={-200} width={44} height={96} rx={14} fill="#4C7FB8" stroke={OUT} strokeWidth={3} />
        <Circle cx={0} cy={-226} r={24} fill={SKIN} stroke={OUT} strokeWidth={3} />
        <Path d="M-24,-230 Q-20,-254 0,-252 Q20,-254 24,-230 Q0,-240 -24,-230 Z" fill="#4A3222" stroke={OUT} strokeWidth={2} />
        {d >= 1 ? (
          <Path d="M10,-196 L28,-226 L18,-240" stroke={SKIN} strokeWidth={13} strokeLinecap="round" fill="none" />
        ) : (
          <Path d="M14,-192 L26,-150 L32,-112" stroke="#4C7FB8" strokeWidth={14} strokeLinecap="round" fill="none" />
        )}
        <FlameShape x={18} y={-130} k={s.fire} t={t} seed={1} />
        <FlameShape x={4} y={-160} k={s.fire * 0.8} t={t} seed={2.4} />
        <FlameShape x={-10} y={-120} k={s.fire * 0.6} t={t} seed={4} />
      </G>
      {d < 1 && (
        <G>
          <Ring x={x} y={360} r={60} pulse={pulse} color={colors.orange} />
          <Path d={`M${x + 80},300 l0,90 m-12,-12 l12,12 l12,-12`} stroke="#FFFFFF" strokeWidth={4} fill="none" opacity={0.6 + pulse * 0.3} strokeLinecap="round" strokeLinejoin="round" />
          <Pill x={x + 80} y={286} text="DROP" size={13} />
        </G>
      )}
      {d >= 1 && s.fire > 0 && (
        <G>
          <Path d={`M120,580 l-30,0 m10,-10 l-10,10 l10,10 M280,580 l30,0 m-10,-10 l10,10 l-10,10`} stroke="#FFFFFF" strokeWidth={4} fill="none" opacity={0.6 + pulse * 0.3} strokeLinecap="round" strokeLinejoin="round" />
          <Pill x={200} y={580} text="SWIPE TO ROLL" size={13} />
        </G>
      )}
    </G>
  );
}

/** electrical casualty lying on the floor, gripping a drill on a frayed cord */
export function ShockedMan({ s, pulse }: { s: Sim; pulse: number }) {
  const t = s.t;
  const live = !s.powerOff;
  return (
    <G>
      <Floor color="#5B5F63" />
      <Rect x={PLUG.x - 20} y={PLUG.y - 26} width={40} height={52} rx={6} fill="#E9EEF2" stroke={OUT} strokeWidth={2.5} />
      <Rect x={PLUG.x - 9} y={live ? PLUG.y - 6 : PLUG.y + 40} width={18} height={20} rx={3} fill="#2A2F35" stroke={OUT} strokeWidth={2} />
      <Pill x={PLUG.x} y={PLUG.y - 42} text="PLUG" size={12} />
      {live && s.step === 'power' && <Ring x={PLUG.x} y={PLUG.y} r={34} pulse={pulse} />}
      <Path d={`M${PLUG.x},${live ? PLUG.y + 10 : PLUG.y + 56} C${PLUG.x + 10},420 220,560 300,470`} stroke={OUT} strokeWidth={7} fill="none" />
      <Path d={`M${PLUG.x},${live ? PLUG.y + 10 : PLUG.y + 56} C${PLUG.x + 10},420 220,560 300,470`} stroke="#E0A43A" strokeWidth={4} fill="none" />
      {live && (
        <G>
          {[0, 1, 2, 3].map((k) => {
            const ph = (t * 3 + k * 0.25) % 1;
            return <Path key={k} d={`M${170 + k * 3},${508} l${Math.cos(k * 1.7) * 14 * ph},${-10 - ph * 14}`} stroke="#FFE27A" strokeWidth={3} strokeLinecap="round" opacity={1 - ph} />;
          })}
        </G>
      )}
      {/* lying man: feet left, head right */}
      <Path d={`M80,${MAN_FEET_Y - 14} L190,${MAN_FEET_Y - 22} L190,${MAN_FEET_Y - 2} L80,${MAN_FEET_Y - 2} Z`} fill="#3A4350" stroke={OUT} strokeWidth={3} />
      <Ellipse cx={EXIT.x - 8} cy={EXIT.y + 10} rx={16} ry={10} fill="#2A2018" stroke={OUT} strokeWidth={2.5} />
      <Rect x={186} y={MAN_FEET_Y - 52} width={110} height={50} rx={16} fill="#4C7FB8" stroke={OUT} strokeWidth={3} />
      <Circle cx={324} cy={MAN_FEET_Y - 28} r={24} fill={SKIN} stroke={OUT} strokeWidth={3} />
      <Path d={`M270,${MAN_FEET_Y - 52} L${ENTRY.x},${ENTRY.y}`} stroke={SKIN} strokeWidth={13} strokeLinecap="round" />
      <Rect x={ENTRY.x - 14} y={ENTRY.y + 4} width={34} height={18} rx={5} fill="#E0A43A" stroke={OUT} strokeWidth={2.5} />
      {s.step === 'find' && (
        <G>
          <Circle cx={ENTRY.x} cy={ENTRY.y} r={6} fill="#3A2A22" />
          <Circle cx={EXIT.x} cy={EXIT.y} r={6} fill="#3A2A22" />
          <Circle cx={DECOY_MARK.x} cy={DECOY_MARK.y} r={5} fill="#5A4A3A" opacity={0.7} />
          {s.found[0] && <Pill x={ENTRY.x} y={ENTRY.y - 30} text="ENTRY" color={OUT} bg={colors.gold} size={12} />}
          {s.found[1] && <Pill x={EXIT.x} y={EXIT.y - 30} text="EXIT" color={OUT} bg={colors.gold} size={12} />}
        </G>
      )}
    </G>
  );
}

/** sunburned fisherman on a dock: drag him under the canopy */
export function SunScene({ s, pulse }: { s: Sim; pulse: number }) {
  const t = s.t;
  const x = s.shadeX;
  const inShade = x < SHADE_X + 40;
  return (
    <G>
      <Rect x={-800} y={-800} width={VBW + 1600} height={800 + 380} fill="#7EC4F0" />
      <Rect x={-800} y={380} width={VBW + 1600} height={800} fill="#2E6E9E" />
      <Rect x={-800} y={470} width={VBW + 1600} height={800} fill="#9A7A54" />
      {[0, 1, 2, 3, 4].map((k) => (
        <Line key={k} x1={-800} y1={490 + k * 26} x2={VBW + 800} y2={490 + k * 26} stroke="#7A5A3A" strokeWidth={3} />
      ))}
      <Circle cx={340} cy={70} r={34} fill="#FFD84A" stroke={OUT} strokeWidth={3} />
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2 + t * 0.3;
        return <Line key={i} x1={340 + Math.cos(a) * 44} y1={70 + Math.sin(a) * 44} x2={340 + Math.cos(a) * 58} y2={70 + Math.sin(a) * 58} stroke="#FFD84A" strokeWidth={4} strokeLinecap="round" />;
      })}
      {/* canopy */}
      <Path d="M-40,240 L190,260 L170,290 L-40,280 Z" fill="#C24A3A" stroke={OUT} strokeWidth={3} />
      <Rect x={150} y={280} width={10} height={210} fill="#7A5634" stroke={OUT} strokeWidth={2} />
      <Path d="M-40,290 L170,296 L120,500 L-40,500 Z" fill="#000000" opacity={0.25} />
      <Pill x={70} y={226} text="SHADE" size={12} />
      {/* man sitting */}
      <G transform={`translate(${x} 470)`}>
        <Path d="M-30,0 L-30,-30 L30,-30 L44,0 Z" fill="#3A4350" stroke={OUT} strokeWidth={3} />
        <Rect x={-26} y={-110} width={48} height={84} rx={16} fill={mix(SKIN, '#F0604E', inShade ? 0.4 : 0.7)} stroke={OUT} strokeWidth={3} />
        <Circle cx={0} cy={-134} r={24} fill={mix(SKIN, '#F0604E', 0.45)} stroke={OUT} strokeWidth={3} />
        <Path d="M-26,-140 L26,-140 L18,-158 L-18,-158 Z" fill="#E0B23C" stroke={OUT} strokeWidth={2.5} />
      </G>
      {!inShade && (
        <G>
          <Ring x={x} y={410} r={60} pulse={pulse} color={colors.orange} />
          <Path d={`M${x - 80},420 l-40,0 m12,-12 l-12,12 l12,12`} stroke="#FFFFFF" strokeWidth={4} fill="none" opacity={0.6 + pulse * 0.3} strokeLinecap="round" strokeLinejoin="round" />
        </G>
      )}
    </G>
  );
}

export function mix(a: string, b: string, k: number) {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (sh: number) => Math.round(((pa >> sh) & 255) + ((((pb >> sh) & 255) - ((pa >> sh) & 255)) * Math.max(0, Math.min(1, k))));
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
}
