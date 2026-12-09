import { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import { OUT } from './art';
import type { DrillMaterial } from './variants';

export type ToolId = 'scanner' | 'oil' | 'tape' | 'battery';
export type PanelId = 'hammer' | 'clutch' | 'battery' | 'heat' | 'timer';

/** top-right widget box */
export const PANEL = { x: 302, y: 6, w: 92, h: 82 };
/** top-left tool tray */
export const TRAY = { x: 44, y: 8, w: 56, h: 82 };

const label = (x: number, y: number, text: string, fill = '#9AA6B2', size = 10) => (
  <SvgText x={x} y={y} fontSize={size} fontFamily={fonts.brand} fill={fill} textAnchor="middle">
    {text}
  </SvgText>
);

export function Panel({
  kind,
  hammer,
  clutch,
  battery,
  heat,
  blued,
  time,
  t,
}: {
  kind: PanelId;
  hammer: boolean;
  clutch: number;
  battery: number;
  heat: number;
  blued: boolean;
  time: number;
  t: number;
}) {
  const { x, y, w, h } = PANEL;
  const cx = x + w / 2;
  let body = null;
  if (kind === 'hammer') {
    body = (
      <G>
        {label(cx, y + 16, 'TAP: MODE')}
        {[false, true].map((on) => {
          const bx = on ? x + 48 : x + 6;
          const sel = hammer === on;
          const col = on ? colors.orange : colors.steel;
          return (
            <G key={String(on)}>
              <Rect x={bx} y={y + 24} width={38} height={50} rx={8} fill={sel ? col : '#0C1014'} stroke={sel ? '#FFFFFF' : '#2E3944'} strokeWidth={2} />
              {on ? (
                <G>
                  <Rect x={bx + 9} y={y + 32} width={20} height={9} rx={2} fill={sel ? OUT : '#4A515B'} />
                  <Rect x={bx + 17} y={y + 41} width={4} height={16} fill={sel ? OUT : '#4A515B'} />
                </G>
              ) : (
                <G>
                  <Rect x={bx + 16} y={y + 30} width={6} height={22} fill={sel ? OUT : '#4A515B'} />
                  <Path d={`M${bx + 16},${y + 52} L${bx + 22},${y + 52} L${bx + 19},${y + 58} Z`} fill={sel ? OUT : '#4A515B'} />
                </G>
              )}
              {label(bx + 19, y + 70, on ? 'HAMMER' : 'DRILL', sel ? OUT : '#6B7885', 8)}
            </G>
          );
        })}
      </G>
    );
  } else if (kind === 'clutch') {
    body = (
      <G>
        {label(cx, y + 16, 'CLUTCH')}
        <Circle cx={cx} cy={y + 50} r={22} fill="#2B2F36" stroke={colors.gold} strokeWidth={3} />
        {Array.from({ length: 12 }, (_, k) => {
          const a = ((k + 0.5) / 12) * Math.PI * 2 - Math.PI / 2;
          return <Line key={k} x1={cx + Math.cos(a) * 17} y1={y + 50 + Math.sin(a) * 17} x2={cx + Math.cos(a) * 21} y2={y + 50 + Math.sin(a) * 21} stroke={k < clutch ? colors.gold : '#4A515B'} strokeWidth={2} />;
        })}
        <SvgText x={cx} y={y + 57} fontSize={19} fontFamily={fonts.brand} fill="#FFFFFF" textAnchor="middle">
          {clutch}
        </SvgText>
        {[-1, 1].map((d) => (
          <G key={d}>
            <Circle cx={d < 0 ? x + 12 : x + w - 12} cy={y + 50} r={11} fill={colors.surfaceHi} stroke={OUT} strokeWidth={2} />
            {label(d < 0 ? x + 12 : x + w - 12, y + 55, d < 0 ? '−' : '+', '#FFFFFF', 15)}
          </G>
        ))}
      </G>
    );
  } else if (kind === 'battery') {
    const low = battery < 0.2;
    const col = battery > 0.5 ? colors.green : battery > 0.2 ? colors.gold : colors.red;
    const flash = low && Math.sin(t * 10) > 0;
    body = (
      <G>
        {label(cx, y + 16, 'BATTERY')}
        <Rect x={x + 10} y={y + 28} width={66} height={30} rx={5} fill="#0C1014" stroke={flash ? colors.red : '#9AA6B2'} strokeWidth={2.5} />
        <Rect x={x + 76} y={y + 36} width={6} height={14} rx={2} fill="#9AA6B2" />
        <Rect x={x + 13} y={y + 31} width={Math.max(0, 60 * battery)} height={24} rx={3} fill={col} />
        {label(cx, y + 74, battery <= 0 ? 'DEAD' : `${Math.round(battery * 100)}%`, low ? colors.red : '#FFFFFF', 12)}
      </G>
    );
  } else if (kind === 'heat') {
    const col = blued ? colors.blue : heat > 0.7 ? colors.red : heat > 0.4 ? colors.orange : colors.green;
    body = (
      <G>
        {label(cx, y + 16, 'BIT HEAT')}
        <Rect x={x + 10} y={y + 28} width={72} height={18} rx={9} fill="#0C1014" stroke="#9AA6B2" strokeWidth={2} />
        <Rect x={x + 13} y={y + 31} width={Math.max(0, 66 * Math.min(1, heat))} height={12} rx={6} fill={col} />
        <Line x1={x + 13 + 66 * 0.7} y1={y + 26} x2={x + 13 + 66 * 0.7} y2={y + 48} stroke={colors.red} strokeWidth={2} />
        {label(cx, y + 68, blued ? 'BURNT' : heat > 0.7 ? 'HOT!' : 'OK', blued || heat > 0.7 ? colors.red : '#FFFFFF', 13)}
      </G>
    );
  } else {
    const low = time < 10;
    body = (
      <G>
        {label(cx, y + 16, 'TIME')}
        <SvgText x={cx} y={y + 60} fontSize={30} fontFamily={fonts.brand} fill={low ? colors.red : '#FFFFFF'} textAnchor="middle">
          {Math.max(0, Math.ceil(time))}
        </SvgText>
      </G>
    );
  }
  return (
    <G>
      <Rect x={x} y={y} width={w} height={h} rx={12} fill="#161C22" stroke={OUT} strokeWidth={3} />
      {body}
    </G>
  );
}

/** A tool drawn centred on x,y. */
export function ToolArt({ id, x, y, lit }: { id: ToolId; x: number; y: number; lit?: 'good' | 'bad' | null }) {
  if (id === 'scanner') {
    const led = lit === 'bad' ? colors.red : lit === 'good' ? colors.green : '#3A2A22';
    return (
      <G>
        <Rect x={x - 17} y={y - 24} width={34} height={48} rx={9} fill={colors.gold} stroke={OUT} strokeWidth={2.5} />
        <Rect x={x - 11} y={y - 17} width={22} height={14} rx={3} fill="#1B2229" />
        <Circle cx={x} cy={y + 10} r={6} fill={led} stroke={OUT} strokeWidth={2} />
        {lit && <Circle cx={x} cy={y + 10} r={11} fill="none" stroke={led} strokeWidth={2} opacity={0.7} />}
        <Line x1={x - 17} y1={y + 24} x2={x + 17} y2={y + 24} stroke={colors.red} strokeWidth={2} />
      </G>
    );
  }
  if (id === 'oil') {
    return (
      <G>
        <Path d={`M${x + 6},${y - 10} L${x + 20},${y - 26}`} stroke={OUT} strokeWidth={5} />
        <Path d={`M${x + 6},${y - 10} L${x + 20},${y - 26}`} stroke="#9AA6B2" strokeWidth={2.5} />
        <Rect x={x - 15} y={y - 12} width={28} height={34} rx={6} fill="#3B7A3A" stroke={OUT} strokeWidth={2.5} />
        <Rect x={x - 11} y={y - 2} width={20} height={10} rx={2} fill={colors.gold} />
        {label(x - 1, y + 6, 'OIL', OUT, 8)}
      </G>
    );
  }
  if (id === 'tape') {
    return (
      <G>
        <Circle cx={x} cy={y} r={17} fill="#E9D7A4" stroke={OUT} strokeWidth={2.5} />
        <Circle cx={x} cy={y} r={8} fill="#161C22" stroke={OUT} strokeWidth={2} />
        <Rect x={x + 10} y={y + 12} width={12} height={8} fill="#E9D7A4" stroke={OUT} strokeWidth={1.5} />
      </G>
    );
  }
  return (
    <G>
      <Rect x={x - 20} y={y - 14} width={40} height={28} rx={4} fill="#2B2F36" stroke={OUT} strokeWidth={2.5} />
      <Rect x={x - 15} y={y - 6} width={30} height={7} rx={2} fill={colors.green} />
      <Rect x={x - 8} y={y - 20} width={16} height={6} rx={2} fill="#4A515B" stroke={OUT} strokeWidth={1.5} />
      {label(x, y + 11, 'FULL', colors.green, 7)}
    </G>
  );
}

export function Tray({ tool, glow, has }: { tool: ToolId; glow: boolean; has: boolean }) {
  const { x, y, w, h } = TRAY;
  return (
    <G>
      <Rect x={x} y={y} width={w} height={h} rx={10} fill="#161C22" stroke={glow ? colors.gold : '#2E3944'} strokeWidth={2.5} />
      {has && <ToolArt id={tool} x={x + w / 2} y={y + h / 2} />}
    </G>
  );
}

/** Plastic wall plug, top at `top`. */
export function PlugArt({ x, top, len = 36 }: { x: number; top: number; len?: number }) {
  return (
    <G>
      <Path d={`M${x - 6},${top} L${x + 6},${top} L${x + 4},${top + len} L${x - 4},${top + len} Z`} fill="#E9C93A" stroke={OUT} strokeWidth={1.8} />
      {[8, 16, 24].map((k) => (
        <Line key={k} x1={x - 5} y1={top + k} x2={x + 5} y2={top + k} stroke="#B8961A" strokeWidth={1.5} />
      ))}
      <Rect x={x - 8} y={top - 2} width={16} height={4} rx={1.5} fill="#E9C93A" stroke={OUT} strokeWidth={1.5} />
    </G>
  );
}

export const DUST: Record<DrillMaterial, string> = {
  pine: '#F0C88A',
  oak: '#C79565',
  brick: '#D7735A',
  steel: '#D8DEE4',
  tile: '#FFFFFF',
  drywall: '#F4F0E8',
  deck: '#F0C88A',
};

/** The work surface below the plate (cross-section), x 0..336. */
export function Board({
  material,
  top,
  bot,
  stud,
  pipe,
  tileCrack,
}: {
  material: DrillMaterial;
  top: number;
  bot: number;
  /** x of the stud centre if it's revealed */
  stud?: number;
  /** x of the pipe centre if it's revealed */
  pipe?: number;
  tileCrack?: number[];
}) {
  const W = 336;
  const h = bot - top;
  const frame = <Rect x={0} y={top} width={W} height={h} fill="none" stroke={OUT} strokeWidth={3} />;
  const grain = (fill: string, line: string) => (
    <G>
      <Rect x={0} y={top} width={W} height={h} fill={fill} />
      {[16, 32, 50, 68, 82].map((dy, k) => (
        <Path key={dy} d={`M0,${top + dy} Q60,${top + dy - 6 + k} 120,${top + dy} T240,${top + dy} T336,${top + dy + 2}`} stroke={line} strokeWidth={2.5} fill="none" />
      ))}
    </G>
  );
  let body = null;
  if (material === 'pine') body = grain('#D79A55', '#B87A3A');
  else if (material === 'oak') body = grain('#9C6436', '#6E4222');
  else if (material === 'deck')
    body = (
      <G>
        {grain('#B9834E', '#946232')}
        <Rect x={0} y={top + 44} width={W} height={6} fill="#3A2E22" />
      </G>
    );
  else if (material === 'brick') {
    const rows = [];
    for (let r = 0; r * 24 < h; r++) {
      for (let c = -1; c * 56 < W; c++) {
        const bx = c * 56 + (r % 2 ? 28 : 0);
        rows.push(<Rect key={`${r}-${c}`} x={bx + 2} y={top + r * 24 + 2} width={52} height={Math.min(20, h - r * 24 - 2)} fill={(r + c) % 3 ? '#B5523B' : '#A4462F'} />);
      }
    }
    body = (
      <G>
        <Rect x={0} y={top} width={W} height={h} fill="#CFC4B0" />
        {rows}
      </G>
    );
  } else if (material === 'steel') {
    body = (
      <G>
        <Rect x={0} y={top} width={W} height={h} fill="#7D8995" />
        {Array.from({ length: 14 }, (_, k) => (
          <Line key={k} x1={k * 26} y1={bot} x2={k * 26 + 30} y2={top} stroke="#6C7884" strokeWidth={2} />
        ))}
        <Rect x={0} y={top} width={W} height={5} fill="#A3AEB9" />
      </G>
    );
  } else if (material === 'tile') {
    body = (
      <G>
        <Rect x={0} y={top} width={W} height={h} fill="#8E8A84" />
        <Rect x={0} y={top} width={W} height={14} fill="#EAF3F6" />
        {[84, 168, 252].map((gx) => (
          <Rect key={gx} x={gx - 1.5} y={top} width={3} height={14} fill="#B9C2C6" />
        ))}
        {(tileCrack ?? []).map((cx) => (
          <Path key={cx} d={`M${cx},${top} l-8,6 l6,3 l-10,5 M${cx},${top} l9,5 l-4,4 l10,5`} stroke={OUT} strokeWidth={2} fill="none" />
        ))}
      </G>
    );
  } else {
    // drywall: gypsum skin over a hollow cavity
    body = (
      <G>
        <Rect x={0} y={top} width={W} height={h} fill="#1E1916" />
        {typeof stud === 'number' && <Rect x={stud - 28} y={top + 16} width={56} height={h - 16} fill="#D79A55" stroke="#B87A3A" strokeWidth={2} />}
        <Rect x={0} y={top} width={W} height={16} fill="#ECE8E0" />
      </G>
    );
  }
  return (
    <G>
      {body}
      {typeof pipe === 'number' && (
        <G>
          <Circle cx={pipe} cy={top + 32} r={11} fill="#C8743A" stroke={OUT} strokeWidth={2.5} />
          <Circle cx={pipe} cy={top + 32} r={6} fill="#3A9EE8" />
        </G>
      )}
      {frame}
    </G>
  );
}
