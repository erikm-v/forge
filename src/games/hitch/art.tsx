import { Circle, G, Path, Polygon, Rect } from 'react-native-svg';
import type { Pt } from '../shared/scene';
import { GROUND, VBH, VBW } from './hitchSim';

export const OUT = '#0C1014';
export const T_GROUND = 452;

/** dusk sky, tree line and ground; oversized so letterboxing never shows */
export function Backdrop({ ground = GROUND, sand = false }: { ground?: number; sand?: boolean }) {
  const soil = sand ? '#C9A66B' : '#3A2E22';
  const top = sand ? '#B08E55' : '#4C6B34';
  return (
    <G>
      <Rect x={-600} y={-600} width={VBW + 1200} height={ground + 600} fill="#1B2733" />
      <Rect x={-600} y={ground - 150} width={VBW + 1200} height={150} fill="#1F2E38" />
      {!sand &&
        [-20, 30, 74, 250, 300, 346].map((x, i) => (
          <Polygon key={i} points={`${x},${ground - 120 - (i % 3) * 18} ${x - 26},${ground} ${x + 26},${ground}`} fill="#16232B" />
        ))}
      {sand && <Path d={`M-600,${ground - 40} Q${VBW / 2},${ground - 70} ${VBW + 600},${ground - 36} L${VBW + 600},${ground} L-600,${ground} Z`} fill="#2A4A5E" />}
      <Rect x={-600} y={ground} width={VBW + 1200} height={600} fill={soil} />
      <Rect x={-600} y={ground} width={VBW + 1200} height={8} fill={top} />
      <Path d={`M-600,${ground} H${VBW + 600}`} stroke={OUT} strokeWidth={3} />
      {!sand &&
        [24, 96, 236, 330].map((x) => <Path key={x} d={`M${x},${ground + 2} l4,-12 l3,12 l4,-9 l2,9`} stroke="#5E8A3C" strokeWidth={2.5} fill="none" strokeLinejoin="round" />)}
      {sand && [40, 140, 210, 320].map((x) => <Path key={x} d={`M${x},${ground + 22} q10,-5 20,0`} stroke="#A9884F" strokeWidth={2} fill="none" />)}
    </G>
  );
}

/** corner of the tarp whose ridgeline gets the clove hitch */
export function Tarp({ g }: { g: Pt }) {
  return (
    <G>
      <Path d={`M-700,-200 L${g.x},${g.y} L-700,600 Z`} fill="#3F6B34" stroke={OUT} strokeWidth={3} strokeLinejoin="round" />
      <Path d={`M-300,80 L${g.x - 10},${g.y} M-300,300 L${g.x - 10},${g.y + 2}`} stroke="#2F5226" strokeWidth={3} />
      <Circle cx={g.x} cy={g.y} r={7} fill="none" stroke={OUT} strokeWidth={6} />
      <Circle cx={g.x} cy={g.y} r={7} fill="none" stroke="#B8C2CC" strokeWidth={3} />
    </G>
  );
}

/** the wooden pole / tree trunk */
export function Pole({ cx, pw, tree }: { cx: number; pw: number; tree: boolean }) {
  const top = tree ? -40 : 46;
  const fill = tree ? '#5E4230' : '#9A6A3C';
  const dark = tree ? '#4A3324' : '#7C5330';
  return (
    <G>
      <Rect x={cx - pw} y={top} width={pw * 2} height={GROUND - top + 14} rx={tree ? 6 : 4} fill={fill} stroke={OUT} strokeWidth={3} />
      {tree ? (
        <G>
          {[-0.55, -0.1, 0.4].map((k, i) => (
            <Path key={i} d={`M${cx + pw * k},${top + 10} q${4 - i * 2},120 ${-2 + i},260 t${2},${200}`} stroke={dark} strokeWidth={3} fill="none" />
          ))}
          <Path d={`M${cx - pw - 10},${GROUND + 4} q${pw * 0.6},-20 ${pw + 10},-18 q${pw * 0.5},2 ${pw + 10},18`} fill={fill} stroke={OUT} strokeWidth={3} />
        </G>
      ) : (
        <G>
          <Path d={`M${cx - pw * 0.4},${top + 8} V${GROUND} M${cx + pw * 0.35},${top + 20} V${GROUND - 20}`} stroke={dark} strokeWidth={2.5} />
          <Rect x={cx - pw - 3} y={top - 8} width={pw * 2 + 6} height={12} rx={4} fill="#6B4A2E" stroke={OUT} strokeWidth={3} />
        </G>
      )}
      {/* shading on the right edge */}
      <Rect x={cx + pw * 0.45} y={top + 4} width={pw * 0.45} height={GROUND - top - 2} fill="#000" opacity={0.15} />
    </G>
  );
}

/** A-frame tent seen end-on; the guy line pulls its peak `f`. `taut` 0..1 smooths the fabric. */
export function Tent({ f, taut, flap }: { f: Pt; taut: number; flap: number }) {
  const slack = Math.max(0, 1 - Math.min(1, taut));
  const bow = slack * 22 + flap;
  const L = { x: f.x - 170, y: T_GROUND };
  const Rf = { x: f.x + 58, y: T_GROUND };
  const mR = { x: (f.x + Rf.x) / 2 - bow * 0.9, y: (f.y + Rf.y) / 2 + bow * 0.3 };
  const mL = { x: (f.x + L.x) / 2 + bow * 0.5, y: (f.y + L.y) / 2 + bow * 0.4 };
  const wr = Math.max(0, 1 - Math.min(1, taut) * 1.12);
  const poleFoot = { x: f.x + 6, y: T_GROUND };
  return (
    <G>
      <Path d={`M${L.x},${L.y} Q${mL.x},${mL.y} ${f.x},${f.y} Q${mR.x},${mR.y} ${Rf.x},${Rf.y} Z`} fill="#D9772B" stroke={OUT} strokeWidth={3} strokeLinejoin="round" />
      <Path d={`M${f.x},${f.y + 12} Q${f.x + 2 - bow * 0.3},${(f.y + T_GROUND) / 2} ${poleFoot.x},${poleFoot.y}`} stroke="#B35F1E" strokeWidth={3} fill="none" />
      <Path d={`M${f.x - 52},${T_GROUND} Q${f.x - 26 + bow * 0.2},${f.y + 150} ${f.x - 4},${f.y + 120} Q${f.x - 2},${f.y + 200} ${f.x - 2},${T_GROUND} Z`} fill="#5A3416" stroke={OUT} strokeWidth={2.5} strokeLinejoin="round" />
      {wr > 0.02 &&
        [0.25, 0.45, 0.65].map((k, i) => (
          <Path
            key={i}
            d={`M${f.x + (Rf.x - f.x) * k * 0.5 - 6},${f.y + (Rf.y - f.y) * k} q${-14 - i * 4},${18 + i * 6} ${-30 - i * 8},${26 + i * 10}`}
            stroke="#A9531A"
            strokeWidth={2.5}
            fill="none"
            opacity={wr}
          />
        ))}
      <Circle cx={f.x} cy={f.y} r={6} fill="#B8C2CC" stroke={OUT} strokeWidth={2.5} />
    </G>
  );
}

/** tent stake driven into the ground at a lean, rope goes round it at `at` */
export function Stake({ at, lean = 0, sand = false }: { at: Pt; lean?: number; sand?: boolean }) {
  const topY = at.y - 34;
  const dx = 0.16 + lean;
  const top = { x: at.x + (at.y - topY) * dx, y: topY };
  const bot = { x: at.x - (T_GROUND + 20 - at.y) * dx, y: T_GROUND + 20 };
  return (
    <G>
      <Path d={`M${top.x},${top.y} L${bot.x},${bot.y}`} stroke={OUT} strokeWidth={12} strokeLinecap="round" />
      <Path d={`M${top.x},${top.y} L${bot.x},${bot.y}`} stroke="#B8C2CC" strokeWidth={7} strokeLinecap="round" />
      <Path d={`M${top.x - 7},${top.y + 2} h14`} stroke={OUT} strokeWidth={6} strokeLinecap="round" />
      <Path d={`M${top.x - 7},${top.y + 2} h14`} stroke="#8A99A8" strokeWidth={3} strokeLinecap="round" />
      <Path d={`M${at.x - 26},${T_GROUND + 1} q26,-10 52,0`} fill={sand ? '#C9A66B' : '#3A2E22'} stroke={OUT} strokeWidth={2.5} />
    </G>
  );
}

/** rain streaks; falling is the only thing that moves on its own */
export function Rain({ t }: { t: number }) {
  return (
    <G pointerEvents="none" opacity={0.55}>
      {Array.from({ length: 34 }, (_, i) => {
        const x = ((i * 53.7) % (VBW + 80)) - 40 + ((t * 70) % 40);
        const y = (((i * 97.3) % VBH) + t * 520) % (VBH + 40) - 20;
        return <Path key={i} d={`M${x},${y} l-6,18`} stroke="#9CC4E4" strokeWidth={2} strokeLinecap="round" />;
      })}
    </G>
  );
}
