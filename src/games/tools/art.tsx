import { Circle, G, Line, Path, Polygon, Rect, Text as SvgText } from 'react-native-svg';
import { fonts } from '@/src/theme';
import { LONG_SD, MM_PX, STUBBY_SD, WRENCH_LABEL, WRENCH_MM, isScrewdriver, type ToolId } from './sim';

export const OUT = '#0C1014';
const STEEL = '#B8C2CC';
const STEEL_HI = '#DCE3EA';
const STEEL_DK = '#7D8995';
const GOLD = '#FFC93C';

const SD_COLOR: Partial<Record<ToolId, string>> = { ph1: '#5FAE3A', ph2: '#D9443A', ph2s: '#D9443A', flat: '#F2C230', t25: '#3A8EE0' };
const SD_LABEL: Partial<Record<ToolId, string>> = { ph1: 'PH1', ph2: 'PH2', ph2s: 'PH2', flat: 'FLAT', t25: 'T25' };

/** Star (Torx) outline centred at 0,0. */
export function starPath(r: number, rot = 0) {
  const pts: string[] = [];
  for (let i = 0; i < 12; i++) {
    const a = rot + (i * Math.PI) / 6;
    const rr = i % 2 === 0 ? r : r * 0.62;
    pts.push(`${(Math.cos(a) * rr).toFixed(2)},${(Math.sin(a) * rr).toFixed(2)}`);
  }
  return `M${pts.join(' L')} Z`;
}
export function hexPoints(r: number, rot = 0) {
  const pts: string[] = [];
  for (let i = 0; i < 6; i++) {
    const a = rot + (i * Math.PI) / 3;
    pts.push(`${(Math.cos(a) * r).toFixed(2)},${(Math.sin(a) * r).toFixed(2)}`);
  }
  return pts.join(' ');
}

function Screwdriver({ id, labels }: { id: ToolId; labels: boolean }) {
  const stubby = id === 'ph2s';
  const L = stubby ? STUBBY_SD : LONG_SD;
  const hw = stubby ? 11 : 8;
  const hh = stubby ? 28 : 40;
  const sw = id === 'ph1' ? 2 : 2.6;
  const col = SD_COLOR[id] ?? '#888';
  return (
    <G>
      <Rect x={-sw} y={-L} width={sw * 2} height={L - 5} fill={STEEL} stroke={OUT} strokeWidth={1.6} />
      {id === 'flat' ? (
        <Polygon points={`${-sw},-6 ${sw},-6 4.5,0 -4.5,0`} fill={STEEL_HI} stroke={OUT} strokeWidth={1.6} strokeLinejoin="round" />
      ) : id === 't25' ? (
        <G>
          <Rect x={-3.2} y={-6} width={6.4} height={6} fill={STEEL_HI} stroke={OUT} strokeWidth={1.6} />
          <Line x1={-1.1} y1={-5} x2={-1.1} y2={0} stroke={OUT} strokeWidth={1} />
          <Line x1={1.1} y1={-5} x2={1.1} y2={0} stroke={OUT} strokeWidth={1} />
        </G>
      ) : (
        <G>
          <Polygon points={`${-sw},-6 ${sw},-6 ${id === 'ph1' ? 0.5 : 0.9},0 ${id === 'ph1' ? -0.5 : -0.9},0`} fill={STEEL_HI} stroke={OUT} strokeWidth={1.6} strokeLinejoin="round" />
          <Line x1={0} y1={-6} x2={0} y2={-1} stroke={OUT} strokeWidth={1} />
        </G>
      )}
      <Rect x={-hw} y={-L - hh} width={hw * 2} height={hh} rx={hw * 0.7} fill={col} stroke={OUT} strokeWidth={2.4} />
      <Rect x={-hw + 3} y={-L - hh + 5} width={3} height={hh - 10} rx={1.5} fill="#FFFFFF" opacity={0.35} />
      {[0, 1, 2].map((k) => (
        <Line key={k} x1={-hw + 2} y1={-L - 6 - k * 4} x2={hw - 2} y2={-L - 6 - k * 4} stroke={OUT} strokeWidth={1} opacity={0.5} />
      ))}
      {labels && (
        <SvgText x={0} y={-L - hh / 2} fontSize={stubby ? 9 : 10} fontFamily={fonts.black} fill={OUT} textAnchor="middle" transform={stubby ? undefined : `rotate(-90 0 ${-L - hh / 2 + 3})`}>
          {SD_LABEL[id]}
        </SvgText>
      )}
    </G>
  );
}

function Wrench({ id, labels, lever }: { id: ToolId; labels: boolean; lever?: 'tighten' | 'loosen' }) {
  const mm = WRENCH_MM[id] ?? 13;
  if (id === 'ratchet') {
    const ri = mm * MM_PX + 1;
    const ro = 28;
    const loosen = lever === 'loosen';
    return (
      <G>
        <Rect x={-7} y={-128} width={14} height={104} rx={6} fill={STEEL} stroke={OUT} strokeWidth={2.4} />
        <Rect x={-8} y={-128} width={16} height={44} rx={7} fill="#2B2F36" stroke={OUT} strokeWidth={2.4} />
        <Circle r={ro} fill={STEEL} stroke={OUT} strokeWidth={2.6} />
        <Circle r={ri + 3} fill={STEEL_DK} stroke={OUT} strokeWidth={1.6} />
        <Polygon points={hexPoints(ri, Math.PI / 6)} fill="#1A1F25" stroke={OUT} strokeWidth={1.6} />
        {/* direction lever */}
        <G transform={`translate(0,-40) rotate(${loosen ? -28 : 28})`}>
          <Rect x={-4} y={-12} width={8} height={18} rx={4} fill={loosen ? '#7BC62D' : '#F0524F'} stroke={OUT} strokeWidth={2} />
        </G>
        {lever && (
          <Path
            d={loosen ? `M${ro + 6},6 A${ro + 6},${ro + 6} 0 0 0 6,${-ro - 6}` : `M${-ro - 6},6 A${ro + 6},${ro + 6} 0 0 1 -6,${-ro - 6}`}
            stroke={loosen ? '#7BC62D' : '#F0524F'}
            strokeWidth={3}
            fill="none"
            strokeLinecap="round"
            opacity={0.9}
          />
        )}
        {lever && (
          <Polygon
            points={loosen ? `0,${-ro - 6} 9,${-ro - 12} 9,${-ro}` : `0,${-ro - 6} -9,${-ro - 12} -9,${-ro}`}
            fill={loosen ? '#7BC62D' : '#F0524F'}
            stroke={OUT}
            strokeWidth={1}
          />
        )}
        {labels && (
          <SvgText x={0} y={-62} fontSize={11} fontFamily={fonts.black} fill={OUT} textAnchor="middle" transform="rotate(-90 0 -66)">
            {WRENCH_LABEL[id]}
          </SvgText>
        )}
      </G>
    );
  }
  const ri = mm * MM_PX;
  const ro = ri + 7;
  return (
    <G>
      <Path d={`M-6,${-ro + 3} L-5,-118 L5,-118 L6,${-ro + 3} Z`} fill={STEEL} stroke={OUT} strokeWidth={2.4} strokeLinejoin="round" />
      {/* open end */}
      <Path d="M-13,-124 A13,13 0 1 1 13,-124 L7,-130 L-7,-130 Z" fill={STEEL} stroke={OUT} strokeWidth={2.4} strokeLinejoin="round" transform="rotate(180 0 -124)" />
      <Path d={`M${ro},0 A${ro},${ro} 0 1 0 ${-ro},0 A${ro},${ro} 0 1 0 ${ro},0 Z M${hexPoints(ri, Math.PI / 6).split(' ').join(' L')} Z`} fill={STEEL} fillRule="evenodd" stroke={OUT} strokeWidth={2.2} />
      <Line x1={-2} y1={-ro - 4} x2={-2} y2={-112} stroke={STEEL_HI} strokeWidth={2} />
      {labels && (
        <SvgText x={0} y={-62} fontSize={11} fontFamily={fonts.black} fill={OUT} textAnchor="middle" transform="rotate(-90 0 -66)">
          {WRENCH_LABEL[id]}
        </SvgText>
      )}
    </G>
  );
}

function Hammer() {
  return (
    <G>
      <Rect x={8} y={-26} width={92} height={12} rx={5} fill="#8A5A34" stroke={OUT} strokeWidth={2.4} />
      <Rect x={62} y={-27} width={38} height={14} rx={6} fill="#2B2F36" stroke={OUT} strokeWidth={2.4} />
      <Path d="M-8,-42 Q-16,-48 -24,-46 Q-16,-40 -10,-34 Z" fill={STEEL_DK} stroke={OUT} strokeWidth={2} strokeLinejoin="round" />
      <Rect x={-10} y={-44} width={20} height={40} rx={3} fill={STEEL_DK} stroke={OUT} strokeWidth={2.4} />
      <Rect x={-12} y={-6} width={24} height={6} rx={2} fill={STEEL} stroke={OUT} strokeWidth={2.2} />
      <Rect x={-6} y={-40} width={3} height={30} rx={1.5} fill="#FFFFFF" opacity={0.3} />
    </G>
  );
}

function Knife() {
  return (
    <G>
      <Polygon points="-5,-16 5,-16 1,0 -3,-6" fill={STEEL_HI} stroke={OUT} strokeWidth={1.8} strokeLinejoin="round" />
      <Path d="M-8,-16 L-8,-66 Q-8,-72 -2,-72 L4,-72 Q8,-72 8,-66 L8,-16 Z" fill={GOLD} stroke={OUT} strokeWidth={2.4} strokeLinejoin="round" />
      <Rect x={-3} y={-56} width={6} height={22} rx={3} fill="#2B2F36" />
    </G>
  );
}

function Pliers() {
  return (
    <G>
      <Path d="M-2,-34 L-12,-98 L-5,-99 L3,-36 Z" fill="#D9443A" stroke={OUT} strokeWidth={2.2} strokeLinejoin="round" />
      <Path d="M2,-34 L12,-98 L5,-99 L-3,-36 Z" fill="#D9443A" stroke={OUT} strokeWidth={2.2} strokeLinejoin="round" />
      <Path d="M-5,-36 L-2,0 L0,0 L4,-36 Z" fill={STEEL} stroke={OUT} strokeWidth={2} strokeLinejoin="round" />
      <Circle cx={0} cy={-34} r={5} fill={STEEL_DK} stroke={OUT} strokeWidth={2} />
    </G>
  );
}

function Tape() {
  return (
    <G>
      <Rect x={-20} y={-20} width={40} height={40} rx={10} fill={GOLD} stroke={OUT} strokeWidth={2.6} />
      <Circle r={9} fill="#2B2F36" stroke={OUT} strokeWidth={2} />
      <Rect x={10} y={14} width={14} height={6} rx={1} fill="#F2E6A0" stroke={OUT} strokeWidth={1.6} />
      <Rect x={20} y={12} width={3} height={11} fill={STEEL_DK} stroke={OUT} strokeWidth={1.2} />
    </G>
  );
}

export function LevelArt({ bubble = 0, plumbBubble, ok }: { bubble?: number; plumbBubble?: number; ok?: boolean }) {
  const vial = ok ? '#B6F07A' : '#D8F25A';
  return (
    <G>
      <Rect x={-75} y={-9} width={150} height={18} rx={3} fill="#E0E5EA" stroke={OUT} strokeWidth={2.4} />
      <Rect x={-75} y={-9} width={150} height={5} rx={2} fill="#3A9EE8" opacity={0.9} />
      {/* main vial */}
      <Rect x={-18} y={-5} width={36} height={10} rx={5} fill={vial} stroke={OUT} strokeWidth={1.6} />
      <Line x1={-6} y1={-5} x2={-6} y2={5} stroke={OUT} strokeWidth={1.2} />
      <Line x1={6} y1={-5} x2={6} y2={5} stroke={OUT} strokeWidth={1.2} />
      <Circle cx={plumbBubble === undefined ? bubble * 0.6 : 13} cy={0} r={3.6} fill="#FFFFFF" stroke={OUT} strokeWidth={1} />
      {/* plumb vial (across the bar) */}
      <Rect x={-56} y={-8} width={10} height={16} rx={5} fill={vial} stroke={OUT} strokeWidth={1.6} />
      <Line x1={-56} y1={-3} x2={-46} y2={-3} stroke={OUT} strokeWidth={1} />
      <Line x1={-56} y1={3} x2={-46} y2={3} stroke={OUT} strokeWidth={1} />
      <Circle cx={-51} cy={plumbBubble === undefined ? -4 : Math.max(-4.5, Math.min(4.5, plumbBubble * 0.25))} r={2.6} fill="#FFFFFF" stroke={OUT} strokeWidth={0.8} />
    </G>
  );
}

/** Drill / driver / impact, origin = bit tip. */
function PowerTool({ id, labels, spin, t, tape, tapeTol }: { id: ToolId; labels: boolean; spin: number; t: number; tape?: number; tapeTol?: number }) {
  const bit = id === 'drill' ? 64 : 22;
  const chuckTop = -bit - 18;
  const collar = id === 'driver' ? 8 : 0;
  const bodyTop = chuckTop - collar - 46;
  const body = id === 'impact' ? '#2E9BB8' : GOLD;
  const phase = spin > 0 ? (t * 90) % 9 : 0;
  const flutes = [];
  if (id === 'drill') for (let y = -bit + 12 + phase; y < -8; y += 9) flutes.push(<Line key={y} x1={-3} y1={y} x2={3} y2={y + 5} stroke={OUT} strokeWidth={1.4} />);
  return (
    <G>
      {spin > 0.1 &&
        [0, 1, 2].map((k) => (
          <Path key={k} d={`M${-26 - k * 6},${chuckTop + 4 + k * 6} q-6,4 0,8`} stroke="#FFFFFF" strokeWidth={2.5} fill="none" opacity={0.3 + 0.6 * Math.abs(Math.sin(t * 20 + k))} />
        ))}
      {id === 'drill' ? (
        <G>
          <Rect x={-3} y={-bit} width={6} height={bit - 6} fill="#C9D2DA" stroke={OUT} strokeWidth={1.8} />
          {flutes}
          <Polygon points="-3,-6 3,-6 0,0" fill="#C9D2DA" stroke={OUT} strokeWidth={1.6} />
          {typeof tape === 'number' && (
            <G>
              <Rect x={-6} y={-tape - (tapeTol ?? 5)} width={12} height={(tapeTol ?? 5) * 2} fill="#3A9EE8" stroke={OUT} strokeWidth={1.4} />
              <Line x1={-6} y1={-tape} x2={6} y2={-tape} stroke="#FFFFFF" strokeWidth={1.4} />
            </G>
          )}
        </G>
      ) : (
        <G>
          <Rect x={-3} y={-bit} width={6} height={bit - 7} fill="#9AA8B6" stroke={OUT} strokeWidth={1.8} />
          <Polygon points="-3,-7 3,-7 1.2,0 -1.2,0" fill="#C9D2DA" stroke={OUT} strokeWidth={1.6} />
          {spin > 0 && <Line x1={-3} y1={-bit + ((t * 260) % (bit - 8))} x2={3} y2={-bit + ((t * 260 + 4) % (bit - 8))} stroke={OUT} strokeWidth={1.4} />}
        </G>
      )}
      {id === 'impact' ? (
        <Rect x={-8} y={chuckTop + 4} width={16} height={14} rx={2} fill="#1A1F25" stroke={OUT} strokeWidth={2.4} />
      ) : (
        <Rect x={-11} y={chuckTop} width={22} height={18} rx={3} fill="#2B2F36" stroke={OUT} strokeWidth={2.4} />
      )}
      {id === 'driver' && (
        <G>
          <Rect x={-14} y={chuckTop - collar} width={28} height={collar} rx={2} fill="#3A3F48" stroke={OUT} strokeWidth={2} />
          {[-9, -4.5, 0, 4.5, 9].map((dx) => (
            <Line key={dx} x1={dx} y1={chuckTop - collar + 2} x2={dx} y2={chuckTop - 2} stroke="#FFFFFF" strokeWidth={1} opacity={0.7} />
          ))}
        </G>
      )}
      <Path
        d={`M-22,${chuckTop - collar} L-22,${bodyTop + 10} Q-22,${bodyTop} -12,${bodyTop} L46,${bodyTop} Q56,${bodyTop} 56,${bodyTop + 10} L56,${bodyTop + 30} L22,${bodyTop + 30} L22,${chuckTop - collar} Z`}
        fill={body}
        stroke={OUT}
        strokeWidth={2.8}
        strokeLinejoin="round"
      />
      <Rect x={22} y={bodyTop + 30} width={22} height={34} rx={4} fill="#2B2F36" stroke={OUT} strokeWidth={2.6} />
      <Rect x={14} y={bodyTop + 64} width={40} height={16} rx={3} fill="#2B2F36" stroke={OUT} strokeWidth={2.6} />
      <Rect x={15} y={bodyTop + 34} width={8} height={13} rx={2} fill={spin > 0.05 ? '#F0524F' : '#7A2A28'} stroke={OUT} strokeWidth={2} />
      <Rect x={-14} y={bodyTop + 6} width={30} height={5} rx={2.5} fill="#FFFFFF" opacity={0.45} />
      {labels && (
        <SvgText x={20} y={bodyTop + 24} fontSize={9} fontFamily={fonts.black} fill={OUT} textAnchor="middle">
          {id === 'drill' ? 'DRILL' : id === 'driver' ? 'DRIVER' : 'IMPACT'}
        </SvgText>
      )}
    </G>
  );
}

export function ToolArt({
  id,
  labels = true,
  bubble,
  plumbBubble,
  levelOk,
  spin = 0,
  t = 0,
  lever,
  tape,
  tapeTol,
}: {
  id: ToolId;
  labels?: boolean;
  bubble?: number;
  plumbBubble?: number;
  levelOk?: boolean;
  spin?: number;
  t?: number;
  lever?: 'tighten' | 'loosen';
  tape?: number;
  tapeTol?: number;
}) {
  if (isScrewdriver(id)) return <Screwdriver id={id} labels={labels} />;
  if (WRENCH_MM[id] !== undefined) return <Wrench id={id} labels={labels} lever={lever} />;
  switch (id) {
    case 'hammer':
      return <Hammer />;
    case 'knife':
      return <Knife />;
    case 'pliers':
      return <Pliers />;
    case 'tape':
      return <Tape />;
    case 'level':
      return <LevelArt bubble={bubble} plumbBubble={plumbBubble} ok={levelOk} />;
    default:
      return <PowerTool id={id} labels={labels} spin={spin} t={t} tape={tape} tapeTol={tapeTol} />;
  }
}

/** Phillips / Torx screw head seen from above. */
export function HeadTop({ r, kind, damage, rot = 0 }: { r: number; kind: 'ph2' | 't25'; damage: number; rot?: number }) {
  const deg = (rot * 180) / Math.PI;
  return (
    <G>
      <Circle r={r} fill="#C9D2DA" stroke={OUT} strokeWidth={3} />
      <Circle r={r - 6} fill="none" stroke="#FFFFFF" strokeWidth={2} opacity={0.35} />
      <G transform={`rotate(${deg})`}>
        {kind === 'ph2' ? (
          <G>
            <Path d={`M${-r * 0.55},-6 L${r * 0.55},-6 L${r * 0.55},6 L${-r * 0.55},6 Z`} fill="#2B2F36" stroke={OUT} strokeWidth={2} />
            <Path d={`M-6,${-r * 0.55} L6,${-r * 0.55} L6,${r * 0.55} L-6,${r * 0.55} Z`} fill="#2B2F36" stroke={OUT} strokeWidth={2} />
            <Rect x={-5} y={-5} width={10} height={10} fill="#2B2F36" />
          </G>
        ) : (
          <Path d={starPath(r * 0.45)} fill="#2B2F36" stroke={OUT} strokeWidth={2} />
        )}
        {damage > 0 && (
          <G>
            <Path d={`M${r * 0.2},${-r * 0.5} l8,-6 l4,6`} stroke="#E8F0F8" strokeWidth={2.4} fill="none" />
            <Path d={`M${-r * 0.5},${r * 0.1} l-6,8 l6,4`} stroke="#E8F0F8" strokeWidth={2.4} fill="none" />
          </G>
        )}
      </G>
    </G>
  );
}

export function NailArt({ x, top, len, bent, bendDir }: { x: number; top: number; len: number; bent: number; bendDir: number }) {
  const b = bent > 0 ? 1 : 0;
  const tipY = top + len;
  const midY = top + len * 0.55;
  return (
    <G>
      <Path
        d={b ? `M${x},${tipY} L${x},${midY} Q${x},${midY - 10} ${x + bendDir * 22},${top + 8}` : `M${x},${tipY} L${x},${top + 3}`}
        stroke={OUT}
        strokeWidth={6}
        fill="none"
        strokeLinecap="round"
      />
      <Path
        d={b ? `M${x},${tipY} L${x},${midY} Q${x},${midY - 10} ${x + bendDir * 22},${top + 8}` : `M${x},${tipY} L${x},${top + 3}`}
        stroke={STEEL}
        strokeWidth={3}
        fill="none"
        strokeLinecap="round"
      />
      {!b && <Rect x={x - 8} y={top} width={16} height={4} rx={1.5} fill={STEEL_HI} stroke={OUT} strokeWidth={1.8} />}
    </G>
  );
}

/** Side-view wood screw, head top at `top`. */
export function ScrewSide({ x, top, len, spin = 0 }: { x: number; top: number; len: number; spin?: number }) {
  const threads = [];
  const ph = (spin * 8) % 6;
  for (let y = top + 10 + ph; y < top + len - 6; y += 6) threads.push(<Line key={y} x1={x - 4.5} y1={y} x2={x + 4.5} y2={y + 3} stroke={OUT} strokeWidth={1.4} />);
  return (
    <G>
      <Rect x={x - 2.5} y={top + 6} width={5} height={len - 12} fill={STEEL} stroke={OUT} strokeWidth={1.6} />
      {threads}
      <Polygon points={`${x - 2.5},${top + len - 6} ${x + 2.5},${top + len - 6} ${x},${top + len}`} fill={STEEL} stroke={OUT} strokeWidth={1.4} />
      <Polygon points={`${x - 10},${top} ${x + 10},${top} ${x + 3},${top + 7} ${x - 3},${top + 7}`} fill={STEEL_HI} stroke={OUT} strokeWidth={1.8} />
    </G>
  );
}

export function WoodBlock({ x, y, w, h, oak }: { x: number; y: number; w: number; h: number; oak?: boolean }) {
  const base = oak ? '#9C6B3C' : '#D9A867';
  const grain = oak ? '#7E5430' : '#BF8C4E';
  return (
    <G>
      <Rect x={x} y={y} width={w} height={h} rx={3} fill={base} stroke={OUT} strokeWidth={3} />
      {[0.3, 0.55, 0.8].map((f) => (
        <Path key={f} d={`M${x + 8},${y + h * f} Q${x + w * 0.3},${y + h * f - 4} ${x + w * 0.55},${y + h * f} T${x + w - 8},${y + h * f}`} stroke={grain} strokeWidth={2} fill="none" />
      ))}
    </G>
  );
}
