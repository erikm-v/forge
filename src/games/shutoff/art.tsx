import type { ReactNode } from 'react';
import { Circle, Ellipse, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import type { Pt } from '../shared/scene';
import {
  BREAKER_LABELS,
  BREAKERS,
  CU,
  CU_X,
  CURB_LID,
  FLOOR_BASE,
  FLOOR_MAIN,
  FLOOR_UP,
  GROUND_Y,
  LEVER_L,
  STOPS,
  TOILET,
  VBW,
  WALL_L,
  WALL_R,
  breakerHandle,
  floodLevel,
  leverAngle,
  supplyOn,
  type Sim,
  type Valve,
} from './sim';

export const OUT = '#0C1014';
const BRASS = '#C9A24A';
const PIPE = '#B87333';
const WATER = '#3A9EE8';
const ROOM = '#3C4754';
const WALL = '#1E252D';

export function Txt({ x, y, text, size = 12, color = colors.text, anchor = 'middle' }: { x: number; y: number; text: string; size?: number; color?: string; anchor?: 'start' | 'middle' | 'end' }) {
  return (
    <SvgText x={x} y={y} fontSize={size} fontFamily={fonts.heavy} fontWeight="800" fill={color} textAnchor={anchor}>
      {text}
    </SvgText>
  );
}

function Pipe({ d, w = 6, color = PIPE }: { d: string; w?: number; color?: string }) {
  return (
    <G>
      <Path d={d} stroke={OUT} strokeWidth={w + 3} fill="none" strokeLinejoin="round" strokeLinecap="round" />
      <Path d={d} stroke={color} strokeWidth={w} fill="none" strokeLinejoin="round" strokeLinecap="round" />
    </G>
  );
}

/** animated flow dashes along a pipe; speed 0 = still water */
function Flow({ d, t, speed, color = '#BFE6FF' }: { d: string; t: number; speed: number; color?: string }) {
  if (speed < 0.03) return null;
  return <Path d={d} stroke={color} strokeWidth={2} strokeDasharray="5 9" strokeDashoffset={-t * 40 * speed} fill="none" opacity={0.4 + speed * 0.5} />;
}

export function Person({ x, y, kid, lift, t }: { x: number; y: number; kid?: boolean; lift?: boolean; t: number }) {
  const s = kid ? 0.78 : 1;
  const bob = lift ? Math.sin(t * 12) * 1.5 : 0;
  return (
    <G transform={`translate(${x} ${y + bob}) scale(${s})`}>
      {lift && <Ellipse cx={0} cy={4} rx={12} ry={3} fill="#000" opacity={0.3} />}
      <Rect x={-8} y={-22} width={16} height={22} rx={6} fill={kid ? colors.gold : colors.blue} stroke={OUT} strokeWidth={2.5} />
      <Circle cx={0} cy={-31} r={8} fill="#F2D2B0" stroke={OUT} strokeWidth={2.5} />
      <Path d="M-3,-32 h0.1 M3,-32 h0.1" stroke={OUT} strokeWidth={2.4} strokeLinecap="round" />
      <Path d="M-3,-27 q3,-2 6,0" stroke={OUT} strokeWidth={1.6} fill="none" />
    </G>
  );
}

/** wheel handle seen face-on, rotated by `rot` radians */
function Wheel({ x, y, r, rot, color = colors.red, rust = 0 }: { x: number; y: number; r: number; rot: number; color?: string; rust?: number }) {
  const spokes = [0, 1, 2, 3, 4];
  return (
    <G>
      <Circle cx={x} cy={y} r={r} fill="none" stroke={OUT} strokeWidth={r * 0.28 + 3} />
      <Circle cx={x} cy={y} r={r} fill="none" stroke={color} strokeWidth={r * 0.28} />
      {spokes.map((k) => {
        const a = rot + (k * Math.PI * 2) / 5;
        return <Line key={k} x1={x} y1={y} x2={x + Math.cos(a) * r} y2={y + Math.sin(a) * r} stroke={OUT} strokeWidth={r * 0.16 + 3} strokeLinecap="round" />;
      })}
      {spokes.map((k) => {
        const a = rot + (k * Math.PI * 2) / 5;
        return <Line key={`s${k}`} x1={x} y1={y} x2={x + Math.cos(a) * r} y2={y + Math.sin(a) * r} stroke={color} strokeWidth={r * 0.16} strokeLinecap="round" />;
      })}
      {rust > 0 && [0.4, 1.9, 3.6, 5.1].map((a, i) => <Circle key={i} cx={x + Math.cos(a + rot) * r} cy={y + Math.sin(a + rot) * r} r={r * 0.14} fill="#8A4A22" opacity={rust} />)}
      <Circle cx={x} cy={y} r={r * 0.22} fill={BRASS} stroke={OUT} strokeWidth={2.5} />
      <Circle cx={x + Math.cos(rot) * r * 0.1} cy={y + Math.sin(rot) * r * 0.1} r={r * 0.06} fill={OUT} />
    </G>
  );
}

function Oval({ x, y, rot, r = 26, color = colors.steel }: { x: number; y: number; rot: number; r?: number; color?: string }) {
  return (
    <G transform={`rotate(${(rot * 180) / Math.PI} ${x} ${y})`}>
      <Ellipse cx={x} cy={y} rx={r} ry={r * 0.5} fill={color} stroke={OUT} strokeWidth={3} />
      <Ellipse cx={x} cy={y} rx={r * 0.6} ry={r * 0.22} fill="#00000033" />
      <Circle cx={x} cy={y} r={r * 0.18} fill={BRASS} stroke={OUT} strokeWidth={2} />
    </G>
  );
}

// ------------------------------------------------------------------ house (unmirrored geometry)

/** the cutaway house. Draw inside a G that mirrors when needed; text goes in HouseLabels. */
export function House({ s, t }: { s: Sim; t: number }) {
  const flood = floodLevel(s);
  const v = s.valves;
  const flowing = supplyOn(s);
  const waterY = FLOOR_BASE - flood * 120;
  const dark = !!s.v?.dark;
  const lit = !dark && !(s.inc === 'outlet' && s.brMain > 0.5);
  const roomFill = lit ? ROOM : '#232A33';
  return (
    <G>
      {/* soil + yard */}
      <Rect x={-800} y={GROUND_Y} width={VBW + 1600} height={900} fill="#3A2E24" />
      <Rect x={-800} y={GROUND_Y + 170} width={VBW + 1600} height={900} fill="#2F251D" />
      <Rect x={-800} y={GROUND_Y - 6} width={800 + WALL_L} height={8} fill="#4E7A2E" />
      <Rect x={WALL_R} y={GROUND_Y - 6} width={800} height={8} fill="#4E7A2E" />
      {/* tree in the yard */}
      <Rect x={-6} y={300} width={8} height={88} fill="#5A3A22" stroke={OUT} strokeWidth={2} />
      <Circle cx={-2} cy={292} r={26} fill="#3E6B2A" stroke={OUT} strokeWidth={2.5} />
      {/* street main -> curb stop -> house */}
      <Pipe d={`M-800,560 L30,560 L60,560 L60,500 L${WALL_L + 4},500`} w={7} />
      <Flow d={`M-800,560 L30,560 L60,560 L60,500 L${WALL_L + 4},500`} t={t} speed={flowing ? 1 : 0} />
      <Rect x={22} y={396} width={16} height={158} fill="#55606B" stroke={OUT} strokeWidth={2} opacity={0.75} />
      <Rect x={22} y={548} width={16} height={16} rx={3} fill={BRASS} stroke={OUT} strokeWidth={2} />
      <Line x1={30} y1={556} x2={v.curb.done ? 30 : 36} y2={v.curb.done ? 562 : 556} stroke={OUT} strokeWidth={3} />
      <Rect x={10} y={386} width={40} height={9} rx={2} fill="#8A949E" stroke={OUT} strokeWidth={2} />

      {/* house shell */}
      <Path d={`M${WALL_L - 18},124 L230,40 L${WALL_R + 18},124 Z`} fill="#6A3E2E" stroke={OUT} strokeWidth={3} strokeLinejoin="round" />
      <Rect x={WALL_L} y={120} width={WALL_R - WALL_L} height={FLOOR_BASE - 120} fill={WALL} stroke={OUT} strokeWidth={3} />
      <Rect x={WALL_L + 5} y={126} width={155} height={FLOOR_UP - 128} fill={roomFill} />
      <Rect x={WALL_L + 165} y={126} width={WALL_R - WALL_L - 170} height={FLOOR_UP - 128} fill={roomFill} />
      <Rect x={WALL_L + 5} y={FLOOR_UP + 6} width={92} height={FLOOR_MAIN - FLOOR_UP - 8} fill={roomFill} />
      <Rect x={WALL_L + 102} y={FLOOR_UP + 6} width={WALL_R - WALL_L - 107} height={FLOOR_MAIN - FLOOR_UP - 8} fill={lit ? '#4A4E48' : '#262A2A'} />
      <Rect x={WALL_L + 5} y={FLOOR_MAIN + 6} width={WALL_R - WALL_L - 10} height={FLOOR_BASE - FLOOR_MAIN - 10} fill={lit ? '#2F3740' : '#1C2228'} />
      {/* bath tiles */}
      {[150, 170, 190, 210].map((y) => (
        <Line key={y} x1={WALL_L + 5} y1={y} x2={WALL_L + 160} y2={y} stroke="#00000022" strokeWidth={1} />
      ))}
      {/* front door to the yard */}
      <Rect x={WALL_L - 4} y={318} width={9} height={FLOOR_MAIN - 318} fill="#8A5A32" stroke={OUT} strokeWidth={2} />
      <Circle cx={WALL_L + 3} cy={356} r={2} fill={BRASS} />
      {/* windows */}
      <Rect x={290} y={150} width={44} height={34} rx={3} fill={dark ? '#141A22' : '#7FB6DA'} stroke={OUT} strokeWidth={2.5} />
      <Line x1={312} y1={150} x2={312} y2={184} stroke={OUT} strokeWidth={2} />

      {/* risers to the fixtures */}
      <Pipe d={`M150,405 L150,${FLOOR_MAIN + 2}`} w={4} />
      <Pipe d={`M150,${FLOOR_MAIN} L150,380 L240,380`} w={3} />
      <Pipe d={`M150,${FLOOR_UP + 4} L150,${FLOOR_MAIN}`} w={3} />
      <Pipe d={`M150,${FLOOR_UP + 2} L150,248 L90,248 M150,248 L190,248`} w={3} />

      {/* ---------- bath ---------- */}
      <Rect x={84} y={194} width={18} height={34} rx={3} fill="#E9EEF2" stroke={OUT} strokeWidth={2.5} />
      <Path d={`M98,230 Q98,248 116,246 L126,246 Q132,232 124,230 Z`} fill="#E9EEF2" stroke={OUT} strokeWidth={2.5} />
      <Path d={`M108,250 L106,${FLOOR_UP} L120,${FLOOR_UP} L118,250 Z`} fill="#D6DCE2" stroke={OUT} strokeWidth={2} />
      {s.inc === 'toilet' && (
        <G>
          <Path d={`M100,${238 - Math.min(1, s.bowl) * 8} L128,${238 - Math.min(1, s.bowl) * 8}`} stroke={WATER} strokeWidth={3} />
          {s.bowl > 1 && [0, 1, 2].map((k) => {
            const ph = (t * 1.6 + k / 3) % 1;
            return <Circle key={k} cx={127 + ph * 6} cy={232 + ph * 18} r={2} fill={WATER} opacity={1 - ph} />;
          })}
          {s.dmg > 0.02 && <Ellipse cx={128} cy={FLOOR_UP - 1} rx={10 + s.dmg * 40} ry={2.5} fill={WATER} opacity={0.7} />}
        </G>
      )}
      <Circle cx={90} cy={244} r={3} fill={colors.steel} stroke={OUT} strokeWidth={1.5} />
      {/* bath vanity */}
      <Rect x={170} y={226} width={38} height={FLOOR_UP - 226} fill="#7A5A3A" stroke={OUT} strokeWidth={2.5} />
      <Rect x={166} y={220} width={46} height={7} rx={2} fill="#E9EEF2" stroke={OUT} strokeWidth={2} />
      <Path d="M186,220 l0,-9 l9,0" stroke={colors.steel} strokeWidth={3} fill="none" strokeLinecap="round" />
      <Rect x={174} y={160} width={30} height={38} rx={4} fill="#9CC4DE" stroke={OUT} strokeWidth={2} opacity={lit ? 1 : 0.4} />

      {/* ---------- bedroom ---------- */}
      <Rect x={326} y={228} width={60} height={20} rx={4} fill="#6E5A9E" stroke={OUT} strokeWidth={2.5} />
      <Rect x={372} y={214} width={14} height={34} rx={3} fill="#7A5A3A" stroke={OUT} strokeWidth={2} />
      <Rect x={330} y={222} width={18} height={9} rx={4} fill="#E9EEF2" stroke={OUT} strokeWidth={2} />

      {/* ---------- living / entry ---------- */}
      <Rect x={86} y={360} width={56} height={24} rx={6} fill="#7A4A3A" stroke={OUT} strokeWidth={2.5} />
      <Rect x={146} y={312} width={8} height={12} rx={2} fill="#E9EEF2" stroke={OUT} strokeWidth={1.5} />
      <Rect x={180} y={312} width={8} height={12} rx={2} fill="#E9EEF2" stroke={OUT} strokeWidth={1.5} />

      {/* ---------- kitchen ---------- */}
      <Rect x={198} y={352} width={WALL_R - 203} height={FLOOR_MAIN - 352} fill="#6A4A30" stroke={OUT} strokeWidth={2.5} />
      <Rect x={196} y={346} width={WALL_R - 199} height={8} fill="#B8C2CC" stroke={OUT} strokeWidth={2} />
      <Rect x={214} y={346} width={30} height={6} fill="#5D6B78" stroke={OUT} strokeWidth={1.5} />
      <Path d="M228,346 l0,-12 l10,0" stroke={colors.steel} strokeWidth={3} fill="none" strokeLinecap="round" />
      <Line x1={228} y1={356} x2={228} y2={386} stroke={OUT} strokeWidth={1.5} />
      {/* stove */}
      <Rect x={300} y={346} width={44} height={FLOOR_MAIN - 346} fill="#D9DEE3" stroke={OUT} strokeWidth={2.5} />
      <Rect x={306} y={362} width={32} height={20} rx={2} fill="#2A2F35" stroke={OUT} strokeWidth={1.5} />
      {[308, 318, 328, 338].map((x) => (
        <Circle key={x} cx={x - 1} cy={353} r={2.6} fill={OUT} />
      ))}
      {/* phone on the counter */}
      <Rect x={264} y={334} width={12} height={12} rx={2} fill="#2A2F35" stroke={OUT} strokeWidth={1.5} />
      <Rect x={266} y={336} width={8} height={6} fill="#7FB6DA" />
      {/* outlet */}
      <Rect x={366} y={322} width={12} height={16} rx={2} fill="#E9EEF2" stroke={OUT} strokeWidth={1.5} />
      <Path d="M370,327 v3 M374,327 v3 M372,333 v2" stroke={OUT} strokeWidth={1.4} />
      {s.inc === 'outlet' && <Rect x={186} y={364} width={20} height={20} rx={3} fill="#8A949E" stroke={OUT} strokeWidth={2} />}
      {s.inc === 'outlet' && <Ellipse cx={196} cy={366} rx={9} ry={2.5} fill={WATER} />}
      {s.inc === 'sink' && (
        <G>
          {[0, 1, 2, 3].map((k) => {
            const ph = (t * 2.4 + k / 4) % 1;
            return <Circle key={k} cx={236 + Math.sin(k * 2) * 6} cy={366 + ph * 20} r={2} fill={WATER} opacity={flowing && !v.sinkCold.done ? 1 - ph * 0.6 : 0} />;
          })}
          {s.dmg > 0.02 && <Ellipse cx={240} cy={FLOOR_MAIN - 1} rx={10 + s.dmg * 50} ry={2.5} fill={WATER} opacity={0.7} />}
        </G>
      )}

      {/* ---------- basement ---------- */}
      <Pipe d={`M${WALL_L},500 L150,500 L150,405 L380,405`} w={6} />
      <Flow d={`M${WALL_L},500 L150,500 L150,405 L380,405`} t={t} speed={flowing ? 1 : s.inc === 'burst' && !v.faucet.done ? 0.2 : 0} />
      <Pipe d="M206,405 L206,428" w={4} />
      <Pipe d="M292,405 L292,446" w={4} />
      {/* meter */}
      <Circle cx={96} cy={500} r={11} fill="#3A4552" stroke={OUT} strokeWidth={2.5} />
      <Circle cx={96} cy={500} r={6} fill="#E9EEF2" />
      <Line x1={96} y1={500} x2={96 + Math.cos(t * (flowing ? 6 : 0)) * 5} y2={500 + Math.sin(t * (flowing ? 6 : 0)) * 5} stroke={colors.red} strokeWidth={1.5} />
      {/* main valve */}
      <Rect x={120} y={493} width={16} height={14} rx={3} fill={BRASS} stroke={OUT} strokeWidth={2} />
      {v.main.kind === 'wheel' ? (
        <G>
          <Line x1={128} y1={493} x2={128} y2={482} stroke={OUT} strokeWidth={3} />
          <Ellipse cx={128} cy={480} rx={11} ry={4} fill={s.snapped ? '#6A3A2A' : colors.red} stroke={OUT} strokeWidth={2} />
        </G>
      ) : (
        <Line x1={128} y1={490} x2={v.main.done ? 128 : 148} y2={v.main.done ? 470 : 490} stroke={colors.red} strokeWidth={5} strokeLinecap="round" />
      )}
      {s.snapped && supplyOn(s) && [0, 1, 2].map((k) => {
        const ph = (t * 3 + k / 3) % 1;
        return <Circle key={k} cx={128 + (k - 1) * ph * 10} cy={480 - ph * 16} r={2} fill={WATER} opacity={1 - ph} />;
      })}
      {/* water heater */}
      <Rect x={188} y={428} width={50} height={FLOOR_BASE - 432} rx={10} fill="#D9DEE3" stroke={OUT} strokeWidth={2.5} />
      <Rect x={210} y={414} width={6} height={16} fill="#8A949E" stroke={OUT} strokeWidth={1.5} />
      <Circle cx={206} cy={420} r={6} fill={v.heaterValve.done ? '#7A2A2A' : colors.red} stroke={OUT} strokeWidth={2} />
      <Rect x={212} y={500} width={20} height={16} rx={2} fill="#2A2F35" stroke={OUT} strokeWidth={1.5} />
      <Circle cx={222} cy={508} r={4} fill={v.heaterGas.done ? colors.textMute : colors.red} stroke={OUT} strokeWidth={1} />
      <Pipe d="M232,508 L250,508 L250,536" w={3} color="#C9B030" />
      {s.inc === 'heater' && supplyOn(s) && !v.heaterValve.done && [0, 1, 2].map((k) => {
        const ph = (t * 1.5 + k / 3) % 1;
        return <Circle key={k} cx={196 + k * 14} cy={FLOOR_BASE - 8 + ph * 6} r={2} fill={WATER} opacity={1 - ph} />;
      })}
      {s.inc === 'heater' && !v.heaterGas.done && <Path d={`M206,${FLOOR_BASE - 4} q3,-6 6,0 q3,-6 6,0`} stroke={colors.orange} strokeWidth={2} fill="none" opacity={0.6 + 0.4 * Math.sin(t * 9)} />}
      {/* laundry tub */}
      <Path d="M270,460 L316,460 L312,494 L274,494 Z" fill="#D9DEE3" stroke={OUT} strokeWidth={2.5} />
      <Path d={`M276,494 L272,${FLOOR_BASE - 2} M310,494 L314,${FLOOR_BASE - 2}`} stroke={OUT} strokeWidth={3} />
      <Path d="M292,446 L292,452 L302,452 L302,458" stroke={colors.steel} strokeWidth={4} fill="none" strokeLinecap="round" />
      <Rect x={285} y={444} width={14} height={6} rx={2} fill={colors.steel} stroke={OUT} strokeWidth={1.5} transform={`rotate(${-v.faucet.amt * 90} 292 447)`} />
      {v.faucet.amt > 0.3 && <Line x1={302} y1={460} x2={302} y2={488} stroke={WATER} strokeWidth={3} opacity={s.inc === 'burst' && !supplyOn(s) ? Math.min(1, s.spray * 5 + 0.2) : 0.8} />}
      {/* panel */}
      <Rect x={350} y={426} width={30} height={52} rx={3} fill="#8A949E" stroke={OUT} strokeWidth={2.5} />
      <Line x1={356} y1={438} x2={374} y2={438} stroke={OUT} strokeWidth={1.5} />
      <Line x1={356} y1={450} x2={374} y2={450} stroke={OUT} strokeWidth={1.5} />
      <Line x1={356} y1={462} x2={374} y2={462} stroke={OUT} strokeWidth={1.5} />
      {/* basement outlet */}
      <Rect x={328} y={500} width={10} height={14} rx={2} fill="#E9EEF2" stroke={OUT} strokeWidth={1.5} />

      {/* flood water */}
      {flood > 0.01 && (
        <G>
          <Rect x={WALL_L + 4} y={waterY} width={WALL_R - WALL_L - 8} height={FLOOR_BASE - waterY - 3} fill={WATER} opacity={0.42} />
          <Path d={`M${WALL_L + 4},${waterY} ${Array.from({ length: 16 }, (_, i) => `q10,${(i + Math.floor(t * 4)) % 2 ? 3 : -3} 20,0`).join(' ')}`} stroke="#9ED4F5" strokeWidth={2} fill="none" opacity={0.7} />
        </G>
      )}
      {s.inc === 'flood' && kitchenSpark(t) && (
        <G>
          <Path d="M333,498 l-6,-8 l5,1 l-3,-9" stroke={colors.gold} strokeWidth={2.5} fill="none" strokeLinecap="round" />
          <Path d="M335,498 l6,-7 l-5,0 l4,-8" stroke="#FFFFFF" strokeWidth={2} fill="none" strokeLinecap="round" />
        </G>
      )}
      {/* burst spray */}
      {s.inc === 'burst' && s.spray > 0.02 && <Spray x={172} y={405} k={s.spray} t={t} />}
      {/* outlet smoke */}
      {s.inc === 'outlet' && (
        <G>
          {[0, 1, 2, 3].map((k) => {
            const ph = (t * 0.6 + k / 4) % 1;
            const live = s.resolved ? Math.max(0, 1 - s.resolveT) : 1;
            return <Circle key={k} cx={372 - ph * 22 + Math.sin(ph * 8 + k) * 5} cy={326 - ph * 60} r={4 + ph * 12} fill="#9AA3AC" opacity={(1 - ph) * 0.6 * live * (0.4 + s.dmg)} />;
          })}
          {!s.resolved && kitchenSpark(t) && <Path d="M372,330 l-7,-4 l5,-2 l-6,-6" stroke={colors.gold} strokeWidth={2.5} fill="none" strokeLinecap="round" />}
        </G>
      )}
      {/* gas smell */}
      {s.inc === 'gas' && !s.resolved && (
        <G>
          {[0, 1, 2, 3, 4, 5].map((k) => {
            const ph = (t * 0.25 + k / 6) % 1;
            const spread = 30 + s.dmg * 140 + ph * 40;
            const x = 322 + Math.cos(k * 1.7) * spread * 0.9;
            const y = 330 - ph * 50 + Math.sin(k * 2.3) * spread * 0.25;
            return <Path key={k} d={`M${x - 12},${y} q6,-6 12,0 t12,0`} stroke="#9BD35A" strokeWidth={3} fill="none" opacity={(1 - ph) * 0.7} strokeLinecap="round" />;
          })}
        </G>
      )}
    </G>
  );
}

const kitchenSpark = (t: number) => Math.sin(t * 17) > 0.6 || Math.sin(t * 5.3) > 0.92;

function Spray({ x, y, k, t }: { x: number; y: number; k: number; t: number }) {
  return (
    <G>
      {Array.from({ length: 14 }, (_, i) => {
        const ph = (t * 2.2 + i / 14) % 1;
        const a = -0.3 + (i % 7) * 0.5 + Math.sin(i * 3.1) * 0.2;
        const sp = 70 * k;
        const px = x + Math.cos(a) * sp * ph;
        const py = y + Math.sin(a) * sp * ph * 0.6 + ph * ph * 90 * k;
        return <Circle key={i} cx={px} cy={py} r={2.2} fill={WATER} opacity={(1 - ph) * Math.min(1, k * 1.5)} />;
      })}
      <Circle cx={x} cy={y} r={4} fill="#9ED4F5" stroke={OUT} strokeWidth={1.5} />
    </G>
  );
}

/** text labels for the house, placed with mirrored x */
export function HouseLabels({ s, X }: { s: Sim; X: (x: number) => number }) {
  if (s.v?.dark) return null;
  return (
    <G>
      <Txt x={X(150)} y={142} text="BATH" size={11} color={colors.textDim} />
      <Txt x={X(312)} y={206} text="BEDROOM" size={11} color={colors.textDim} />
      <Txt x={X(120)} y={276} text="LIVING" size={11} color={colors.textDim} />
      <Txt x={X(290)} y={276} text="KITCHEN" size={11} color={colors.textDim} />
      <Txt x={X(250)} y={FLOOR_MAIN + 42} text="BASEMENT" size={11} color={colors.textDim} />
      <Txt x={X(30)} y={GROUND_Y + 22} text="METER" size={10} color={colors.textDim} />
      <Txt x={X(30)} y={GROUND_Y + 34} text="BOX" size={10} color={colors.textDim} />
      <Txt x={X(4)} y={586} text="FROM STREET" size={10} color={colors.textDim} anchor={s.v?.mirror ? 'end' : 'start'} />
    </G>
  );
}

// ------------------------------------------------------------------ close-ups (screen space)

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <G>
      <Rect x={-800} y={-800} width={VBW + 1600} height={2400} fill="#05070A" opacity={0.6} />
      <Rect x={CU.x} y={CU.y} width={CU.w} height={CU.h} rx={22} fill="#1B2229" stroke={OUT} strokeWidth={4} />
      <Rect x={CU.x + 4} y={CU.y + 4} width={CU.w - 8} height={CU.h - 8} rx={19} fill="none" stroke="#2E3944" strokeWidth={2} />
      <Txt x={CU.x + 22} y={CU.y + 36} text={title} size={17} anchor="start" />
      <Circle cx={CU_X.x} cy={CU_X.y} r={17} fill="#2E3944" stroke={OUT} strokeWidth={2.5} />
      <Path d={`M${CU_X.x - 6},${CU_X.y - 6} L${CU_X.x + 6},${CU_X.y + 6} M${CU_X.x + 6},${CU_X.y - 6} L${CU_X.x - 6},${CU_X.y + 6}`} stroke={colors.text} strokeWidth={3} strokeLinecap="round" />
      {children}
    </G>
  );
}

function PipeRun({ y, t, speed, x0 = CU.x + 14, x1 = CU.x + CU.w - 14 }: { y: number; t: number; speed: number; x0?: number; x1?: number }) {
  return (
    <G>
      <Rect x={x0} y={y - 16} width={x1 - x0} height={32} fill={PIPE} stroke={OUT} strokeWidth={3} />
      <Rect x={x0} y={y - 12} width={x1 - x0} height={6} fill="#D9955A" />
      <Flow d={`M${x0},${y} L${x1},${y}`} t={t} speed={speed} />
      {speed > 0.03 && <Path d={`M${x1 - 30},${y - 7} l12,7 l-12,7`} stroke="#E9F6FF" strokeWidth={3} fill="none" opacity={0.6} />}
    </G>
  );
}

function Lever({ c, vl, color = colors.red }: { c: Pt; vl: Valve; color?: string }) {
  const a = leverAngle(vl);
  const tip = { x: c.x + Math.cos(a) * LEVER_L, y: c.y + Math.sin(a) * LEVER_L };
  return (
    <G>
      <Line x1={c.x} y1={c.y} x2={tip.x} y2={tip.y} stroke={OUT} strokeWidth={22} strokeLinecap="round" />
      <Line x1={c.x} y1={c.y} x2={tip.x} y2={tip.y} stroke={color} strokeWidth={16} strokeLinecap="round" />
      <Circle cx={c.x} cy={c.y} r={14} fill={BRASS} stroke={OUT} strokeWidth={3} />
      <Circle cx={c.x} cy={c.y} r={4} fill={OUT} />
    </G>
  );
}

export function CloseUp({ s, t }: { s: Sim; t: number }) {
  const v = s.valves;
  const flowing = supplyOn(s);
  const VCx = 200;
  const VCy = 380;
  switch (s.close) {
    case 'main': {
      const vl = v.main;
      const speed = flowing ? 1 - vl.amt * 0.8 : 0;
      return (
        <Card title={vl.kind === 'wheel' ? 'Main shutoff (gate valve)' : 'Main shutoff (ball valve)'}>
          <PipeRun y={VCy + (vl.kind === 'wheel' ? 90 : 0)} t={t} speed={speed} />
          <Txt x={CU.x + 30} y={VCy + (vl.kind === 'wheel' ? 140 : 50)} text="FROM METER" size={11} color={colors.textDim} anchor="start" />
          <Txt x={CU.x + CU.w - 30} y={VCy + (vl.kind === 'wheel' ? 140 : 50)} text="TO HOUSE" size={11} color={colors.textDim} anchor="end" />
          {vl.kind === 'wheel' ? (
            <G>
              <Rect x={VCx - 30} y={VCy + 56} width={60} height={68} rx={10} fill={BRASS} stroke={OUT} strokeWidth={3} />
              <Rect x={VCx - 7} y={VCy} width={14} height={60} fill="#8A949E" stroke={OUT} strokeWidth={2.5} />
              {!s.snapped ? (
                <Wheel x={VCx} y={VCy} r={78} rot={vl.amt * vl.turns * Math.PI * 2} rust={s.v?.seized ? 1 : 0} />
              ) : (
                <G transform={`rotate(24 ${VCx} ${VCy})`}>
                  <Wheel x={VCx + 40} y={VCy + 30} r={60} rot={0.4} color="#6A3A2A" rust={1} />
                </G>
              )}
              {s.snapped && flowing && <Spray x={VCx} y={VCy + 30} k={1} t={t} />}
              <Txt x={VCx} y={CU.y + 70} text={`${(vl.amt * vl.turns).toFixed(1)} turns`} size={13} color={colors.textDim} />
            </G>
          ) : (
            <G>
              <Rect x={VCx - 34} y={VCy - 26} width={68} height={52} rx={10} fill={BRASS} stroke={OUT} strokeWidth={3} />
              <Circle cx={VCx - 10} cy={VCy - 22} r={5} fill="#5D6B78" stroke={OUT} strokeWidth={1.5} />
              <Lever c={{ x: VCx, y: VCy }} vl={vl} />
            </G>
          )}
        </Card>
      );
    }
    case 'heaterValve': {
      const vl = v.heaterValve;
      return (
        <Card title="Water heater: cold inlet">
          <Rect x={CU.x + 40} y={VCy + 120} width={CU.w - 80} height={60} rx={20} fill="#D9DEE3" stroke={OUT} strokeWidth={3} />
          <Txt x={VCx} y={VCy + 160} text="TOP OF TANK" size={11} color="#2A2F35" />
          <PipeRun y={VCy + 80} t={t} speed={flowing && !vl.done ? 1 - vl.amt * 0.8 : 0} x1={VCx + 20} />
          <Rect x={VCx + 6} y={VCy + 80} width={28} height={50} fill={PIPE} stroke={OUT} strokeWidth={3} />
          <Rect x={CU.x + 18} y={VCy + 60} width={46} height={16} rx={4} fill={colors.blue} stroke={OUT} strokeWidth={2} />
          <Txt x={CU.x + 41} y={VCy + 72} text="COLD" size={11} color={OUT} />
          <Rect x={VCx - 26} y={VCy + 56} width={52} height={50} rx={8} fill={BRASS} stroke={OUT} strokeWidth={3} />
          <Rect x={VCx - 6} y={VCy} width={12} height={58} fill="#8A949E" stroke={OUT} strokeWidth={2.5} />
          <Wheel x={VCx} y={VCy} r={64} rot={vl.amt * vl.turns * Math.PI * 2} />
          <Txt x={VCx} y={CU.y + 70} text={`${(vl.amt * vl.turns).toFixed(1)} turns`} size={13} color={colors.textDim} />
        </Card>
      );
    }
    case 'heaterGas': {
      const vl = v.heaterGas;
      const a = leverAngle(vl);
      const lab = (ang: number, text: string, on: boolean) => <Txt x={VCx + Math.cos(ang) * 112} y={VCy + Math.sin(ang) * 112 + 5} text={text} size={14} color={on ? colors.gold : colors.textDim} />;
      return (
        <Card title="Water heater: gas control">
          <Rect x={VCx - 130} y={VCy - 130} width={260} height={260} rx={24} fill="#2A2F35" stroke={OUT} strokeWidth={3} />
          {lab(0, 'ON', vl.amt < 0.25)}
          {lab(Math.PI / 4, 'PILOT', vl.amt >= 0.25 && vl.amt < 0.9)}
          {lab(Math.PI / 2, 'OFF', vl.amt >= 0.9)}
          <Circle cx={VCx} cy={VCy} r={70} fill="#C8312E" stroke={OUT} strokeWidth={4} />
          <Line x1={VCx - Math.cos(a) * 60} y1={VCy - Math.sin(a) * 60} x2={VCx + Math.cos(a) * 60} y2={VCy + Math.sin(a) * 60} stroke="#8A1E1C" strokeWidth={22} strokeLinecap="round" />
          <Path d={`M${VCx + Math.cos(a) * 62},${VCy + Math.sin(a) * 62} l${Math.cos(a + 2.6) * 18},${Math.sin(a + 2.6) * 18} M${VCx + Math.cos(a) * 62},${VCy + Math.sin(a) * 62} l${Math.cos(a - 2.6) * 18},${Math.sin(a - 2.6) * 18}`} stroke="#FFFFFF" strokeWidth={4} strokeLinecap="round" />
          <Txt x={VCx} y={CU.y + CU.h - 30} text="Gas heater: knob to OFF. Electric: its breaker." size={11} color={colors.textDim} />
        </Card>
      );
    }
    case 'curb': {
      const vl = v.curb;
      const lidX = CURB_LID.x + s.lid * 160;
      return (
        <Card title="Meter box: curb stop">
          <Rect x={CU.x + 14} y={CU.y + 56} width={CU.w - 28} height={CU.h - 70} rx={14} fill="#4E7A2E" />
          <Rect x={VCx - 110} y={VCy - 90} width={220} height={180} rx={10} fill="#1A1E22" stroke="#8A949E" strokeWidth={6} />
          <PipeRun y={VCy + 40} t={t} speed={flowing ? 1 - vl.amt * 0.8 : 0} x0={VCx - 104} x1={VCx + 104} />
          <Circle cx={VCx - 64} cy={VCy - 46} r={22} fill="#3A4552" stroke={OUT} strokeWidth={2.5} />
          <Circle cx={VCx - 64} cy={VCy - 46} r={13} fill="#E9EEF2" />
          <Txt x={VCx - 64} y={VCy - 12} text="METER" size={10} color={colors.textDim} />
          <Lever c={{ x: VCx, y: VCy }} vl={vl} color={colors.steel} />
          <Txt x={VCx + 60} y={VCy - 62} text="CURB KEY" size={11} color={colors.textDim} />
          {s.lid < 1 && (
            <G>
              <Rect x={lidX - CURB_LID.w / 2} y={CURB_LID.y - CURB_LID.h / 2} width={CURB_LID.w} height={CURB_LID.h} rx={8} fill="#8A949E" stroke={OUT} strokeWidth={3} />
              <Txt x={lidX} y={CURB_LID.y + 6} text="WATER" size={16} color="#3A4552" />
              <Path d={`M${lidX + 50},${CURB_LID.y + 40} l20,0 m-7,-6 l7,6 l-7,6`} stroke="#3A4552" strokeWidth={3} fill="none" />
            </G>
          )}
        </Card>
      );
    }
    case 'faucet': {
      const vl = v.faucet;
      const c = { x: VCx, y: VCy - 40 };
      const draining = vl.amt > 0.3;
      const strength = s.inc === 'burst' && !flowing ? Math.min(1, s.spray * 4 + 0.15) : flowing ? 1 : 0.2;
      return (
        <Card title="Laundry tub tap (lowest tap)">
          <Path d={`M${VCx - 120},${VCy + 70} L${VCx + 120},${VCy + 70} L${VCx + 100},${VCy + 180} L${VCx - 100},${VCy + 180} Z`} fill="#D9DEE3" stroke={OUT} strokeWidth={3} />
          <Rect x={VCx - 12} y={c.y - 110} width={24} height={110} fill={colors.steel} stroke={OUT} strokeWidth={3} />
          <Path d={`M${VCx},${c.y + 10} L${VCx},${c.y + 40} L${VCx + 50},${c.y + 40} L${VCx + 50},${c.y + 62}`} stroke={OUT} strokeWidth={22} fill="none" strokeLinejoin="round" />
          <Path d={`M${VCx},${c.y + 10} L${VCx},${c.y + 40} L${VCx + 50},${c.y + 40} L${VCx + 50},${c.y + 62}`} stroke={colors.steel} strokeWidth={16} fill="none" strokeLinejoin="round" />
          {draining && <Rect x={VCx + 44} y={c.y + 64} width={12 * strength + 2} height={VCy + 170 - (c.y + 64)} fill={WATER} opacity={0.85} />}
          <G transform={`rotate(${-vl.amt * vl.turns * 360} ${c.x} ${c.y})`}>
            <Rect x={c.x - 56} y={c.y - 10} width={112} height={20} rx={10} fill={colors.steel} stroke={OUT} strokeWidth={3} />
            <Rect x={c.x - 10} y={c.y - 56} width={20} height={112} rx={10} fill={colors.steel} stroke={OUT} strokeWidth={3} />
            <Circle cx={c.x} cy={c.y} r={14} fill="#E9EEF2" stroke={OUT} strokeWidth={3} />
          </G>
        </Card>
      );
    }
    case 'panel': {
      const handle = (which: 'main' | number, a: number, w: number, h: number) => {
        const p = breakerHandle(which, a);
        return (
          <G>
            <Rect x={p.x - w / 2} y={p.y - h / 2} width={w} height={h} rx={4} fill={a > 0.5 ? '#5D6B78' : '#E9EEF2'} stroke={OUT} strokeWidth={2.5} />
          </G>
        );
      };
      return (
        <Card title="Breaker panel">
          <Rect x={CU.x + 40} y={CU.y + 56} width={CU.w - 80} height={CU.h - 74} rx={10} fill="#8A949E" stroke={OUT} strokeWidth={3} />
          <Rect x={CU.x + 56} y={CU.y + 70} width={CU.w - 112} height={CU.h - 102} rx={6} fill="#2A2F35" stroke={OUT} strokeWidth={2} />
          <Rect x={BREAKERS.main.x - 40} y={BREAKERS.main.y - 30} width={80} height={60} rx={6} fill="#14181C" stroke={OUT} strokeWidth={2} />
          {handle('main', s.brMain, 62, 22)}
          <Txt x={BREAKERS.main.x - 70} y={BREAKERS.main.y + 5} text="MAIN" size={13} color={colors.gold} />
          <Txt x={BREAKERS.main.x + 70} y={BREAKERS.main.y - 12} text="ON" size={10} color={colors.textDim} />
          <Txt x={BREAKERS.main.x + 70} y={BREAKERS.main.y + 22} text="OFF" size={10} color={colors.textDim} />
          {BREAKER_LABELS.map((lab, i) => {
            const col = i % 2;
            const row = Math.floor(i / 2);
            const x = BREAKERS.cols[col];
            const y = BREAKERS.rows[row];
            return (
              <G key={lab}>
                <Rect x={x - 22} y={y - 18} width={44} height={36} rx={4} fill="#14181C" stroke={OUT} strokeWidth={1.5} />
                {handle(i, s.br[i], 30, 14)}
                <Txt x={col === 0 ? x - 30 : x + 30} y={y + 4} text={lab} size={10} color={colors.text} anchor={col === 0 ? 'end' : 'start'} />
              </G>
            );
          })}
        </Card>
      );
    }
    case 'toilet': {
      const vl = v.toiletStop;
      const lvl = Math.min(1.1, s.bowl);
      const wy = 420 - lvl * 70;
      return (
        <Card title="Toilet">
          <Rect x={CU.x + 14} y={CU.y + 56} width={36} height={CU.h - 70} fill="#3C4754" />
          <Rect x={CU.x + 14} y={530} width={CU.w - 28} height={CU.h - (530 - CU.y) - 14} fill="#5A646E" />
          {/* tank */}
          <Rect x={64} y={190} width={110} height={110} rx={10} fill="#E9EEF2" stroke={OUT} strokeWidth={3} />
          <Rect x={58} y={180} width={122} height={16} rx={6} fill="#F6F8FA" stroke={OUT} strokeWidth={3} />
          {/* bowl */}
          <Path d={`M130,330 L320,330 Q330,420 250,450 L200,460 Q140,450 130,400 Z`} fill="#E9EEF2" stroke={OUT} strokeWidth={3} />
          <Path d={`M190,460 L180,530 L250,530 L240,456 Z`} fill="#D6DCE2" stroke={OUT} strokeWidth={3} />
          <Path d={`M120,330 L330,330`} stroke={OUT} strokeWidth={8} strokeLinecap="round" />
          <Path d={`M140,${wy} L${310 + (lvl - 0.5) * 10},${wy}`} stroke={WATER} strokeWidth={lvl > 1 ? 10 : 6} strokeLinecap="round" />
          {s.bowl > 1 && [0, 1, 2, 3].map((k) => {
            const ph = (t * 1.4 + k / 4) % 1;
            return <Circle key={k} cx={326 + ph * 14} cy={334 + ph * 190} r={4} fill={WATER} opacity={1 - ph * 0.5} />;
          })}
          {s.bowl > 0.95 && <Ellipse cx={300} cy={530} rx={30 + s.dmg * 60} ry={6} fill={WATER} opacity={0.75} />}
          {/* flush handle */}
          <Rect x={TOILET.flush.x - 16} y={TOILET.flush.y - 6} width={34} height={12} rx={5} fill={colors.steel} stroke={OUT} strokeWidth={2.5} transform={s.flushT > 0 ? `rotate(25 ${TOILET.flush.x - 12} ${TOILET.flush.y})` : undefined} />
          <Txt x={TOILET.flush.x + 4} y={TOILET.flush.y - 14} text="FLUSH" size={10} color={colors.textDim} />
          {/* supply line */}
          <Path d={`M${TOILET.stop.x + 20},${TOILET.stop.y} L112,${TOILET.stop.y} L112,300`} stroke={colors.steel} strokeWidth={8} fill="none" strokeDasharray="3 2" />
          <Rect x={CU.x + 14} y={TOILET.stop.y - 10} width={TOILET.stop.x - CU.x - 14} height={20} fill={PIPE} stroke={OUT} strokeWidth={2} />
          <Oval x={TOILET.stop.x} y={TOILET.stop.y} rot={vl.amt * vl.turns * Math.PI * 2} r={30} />
          <Txt x={TOILET.stop.x + 4} y={TOILET.stop.y + 44} text="STOP VALVE" size={10} color={colors.textDim} />
        </Card>
      );
    }
    case 'kitchenSink':
    case 'bathSink': {
      const kitchen = s.close === 'kitchenSink';
      const hot = kitchen ? v.sinkHot : v.bathHot;
      const cold = kitchen ? v.sinkCold : v.bathCold;
      const leaking = kitchen && s.inc === 'sink' && flowing && !cold.done;
      return (
        <Card title={kitchen ? 'Under the kitchen sink' : 'Under the bathroom sink'}>
          <Rect x={CU.x + 24} y={CU.y + 60} width={CU.w - 48} height={CU.h - 84} rx={6} fill="#4A3624" stroke={OUT} strokeWidth={3} />
          <Rect x={CU.x + 24} y={CU.y + 60} width={CU.w - 48} height={50} fill="#9AA3AC" stroke={OUT} strokeWidth={3} />
          <Path d={`M200,${CU.y + 110} L200,330 Q200,370 230,370 Q260,370 260,340 L260,330 M260,350 L340,350`} stroke="#E9EEF2" strokeWidth={16} fill="none" />
          <Path d={`M${STOPS.hot.x},${STOPS.hot.y} L${STOPS.hot.x},${CU.y + 110}`} stroke={colors.steel} strokeWidth={8} strokeDasharray="3 2" />
          <Path d={`M${STOPS.cold.x},${STOPS.cold.y} L${STOPS.cold.x},${CU.y + 110}`} stroke={colors.steel} strokeWidth={8} strokeDasharray="3 2" />
          <Rect x={STOPS.hot.x - 10} y={STOPS.hot.y} width={20} height={CU.y + CU.h - 24 - STOPS.hot.y} fill={PIPE} stroke={OUT} strokeWidth={2} />
          <Rect x={STOPS.cold.x - 10} y={STOPS.cold.y} width={20} height={CU.y + CU.h - 24 - STOPS.cold.y} fill={PIPE} stroke={OUT} strokeWidth={2} />
          <Oval x={STOPS.hot.x} y={STOPS.hot.y} rot={hot.amt * hot.turns * Math.PI * 2} r={28} color="#D9776F" />
          <Oval x={STOPS.cold.x} y={STOPS.cold.y} rot={cold.amt * cold.turns * Math.PI * 2} r={28} color="#7FB6DA" />
          <Txt x={STOPS.hot.x} y={STOPS.hot.y + 46} text="HOT" size={12} color={colors.red} />
          <Txt x={STOPS.cold.x} y={STOPS.cold.y + 46} text="COLD" size={12} color={colors.blue} />
          {leaking && (
            <G>
              {Array.from({ length: 8 }, (_, i) => {
                const ph = (t * 2.5 + i / 8) % 1;
                const a = -2.6 + (i % 4) * 0.5;
                return <Circle key={i} cx={STOPS.cold.x + Math.cos(a) * ph * 60} cy={330 + Math.sin(a) * ph * 30 + ph * ph * 80} r={3} fill={WATER} opacity={1 - ph} />;
              })}
              <Circle cx={STOPS.cold.x} cy={330} r={5} fill="#9ED4F5" stroke={OUT} strokeWidth={1.5} />
            </G>
          )}
        </Card>
      );
    }
    default:
      return null;
  }
}

export function DmgMeter({ s, x, y, w }: { s: Sim; x: number; y: number; w: number }) {
  const lab = s.inc === 'gas' ? 'GAS' : s.inc === 'outlet' ? 'SMOKE' : 'WATER';
  const col = s.inc === 'gas' ? '#9BD35A' : s.inc === 'outlet' ? '#9AA3AC' : WATER;
  return (
    <G>
      <Rect x={x} y={y} width={w} height={16} rx={8} fill="#14181C" stroke={OUT} strokeWidth={2} />
      <Rect x={x + 2} y={y + 2} width={Math.max(0, (w - 4) * s.dmg)} height={12} rx={6} fill={s.dmg > 0.7 ? colors.red : col} />
      <Txt x={x + w / 2} y={y + 12} text={lab} size={10} color={colors.text} />
    </G>
  );
}

export { FLOOR_UP, FLOOR_MAIN };
