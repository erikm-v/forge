import { Circle, ClipPath, Defs, Ellipse, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import type { Pt } from '../shared/scene';
import {
  AUGER_C,
  CRANK_R,
  DOUBLE,
  INCH,
  RACK_Y,
  SINK,
  TANK,
  TOILET,
  TOOL_NAME,
  TRAP,
  TUB,
  VBW,
  clipY,
  drainPt,
  floatY,
  leaks,
  plungerTop,
  rackPos,
  slackText,
  waterY,
  type Sim,
  type ToolId,
} from './sim';

export const OUT = '#0C1014';
const WATER = '#3A9EE8';
const PORC = '#E9EEF2';
const CHROME = '#B8C2CC';
const RUBBER = '#C8312E';
const PIPE = '#D9DEE3';
const GUNK = '#6A4A2A';

export function Txt({ x, y, text, size = 11, color = colors.text, anchor = 'middle' }: { x: number; y: number; text: string; size?: number; color?: string; anchor?: 'start' | 'middle' | 'end' }) {
  return (
    <SvgText x={x} y={y} fontSize={size} fontFamily={fonts.heavy} fontWeight="800" fill={color} textAnchor={anchor}>
      {text}
    </SvgText>
  );
}

function PipeP({ d, w = 18, color = PIPE }: { d: string; w?: number; color?: string }) {
  return (
    <G>
      <Path d={d} stroke={OUT} strokeWidth={w + 4} fill="none" strokeLinejoin="round" strokeLinecap="round" />
      <Path d={d} stroke={color} strokeWidth={w} fill="none" strokeLinejoin="round" strokeLinecap="round" />
    </G>
  );
}

/** water inside a basin outline */
function Water({ id, outline, y, bottom, tint }: { id: string; outline: string; y: number; bottom: number; tint?: string }) {
  return (
    <G>
      <Defs>
        <ClipPath id={id}>
          <Path d={outline} />
        </ClipPath>
      </Defs>
      <G clipPath={`url(#${id})`}>
        <Rect x={-50} y={y} width={VBW + 100} height={Math.max(0, bottom - y + 40)} fill={tint ?? WATER} opacity={0.62} />
        <Rect x={-50} y={y} width={VBW + 100} height={3} fill="#BFE6FF" opacity={0.8} />
      </G>
    </G>
  );
}

function Clog({ x, y, k, t }: { x: number; y: number; k: number; t: number }) {
  if (k <= 0.02) return null;
  return (
    <G>
      <Ellipse cx={x} cy={y} rx={10 + k * 8} ry={6 + k * 5} fill={GUNK} stroke={OUT} strokeWidth={2} />
      <Path d={`M${x - 8},${y - 2} q4,${-3 + Math.sin(t)} 8,0 t8,0`} stroke="#3A2A1A" strokeWidth={2} fill="none" />
    </G>
  );
}

function Bubbles({ x, y, k, t }: { x: number; y: number; k: number; t: number }) {
  if (k <= 0) return null;
  return (
    <G>
      {[0, 1, 2, 3, 4].map((i) => {
        const ph = (t * 1.8 + i / 5) % 1;
        return <Circle key={i} cx={x + Math.sin(i * 2 + t * 3) * 14} cy={y - ph * 50} r={3 + (i % 2)} fill="none" stroke="#E9F6FF" strokeWidth={1.5} opacity={k * (1 - ph)} />;
      })}
    </G>
  );
}

// ------------------------------------------------------------------ plunger / auger on the drain

function PlungerArt({ s }: { s: Sim }) {
  const P = s.plunger;
  if (!P) return null;
  const d = drainPt(s);
  const top = plungerTop(s);
  const sq = Math.max(0, P.stroke);
  const lift = Math.min(0, P.stroke) * -26;
  const h = 32 * (1 - 0.45 * sq);
  const w = 36 + sq * 8;
  const base = d.y - lift;
  return (
    <G>
      {P.tool === 'flange' && <Rect x={d.x - 12} y={base - 4} width={24} height={16} rx={6} fill="#A8231F" stroke={OUT} strokeWidth={2} />}
      <Path d={`M${d.x - w},${base} Q${d.x - w},${base - h} ${d.x},${base - h - 4} Q${d.x + w},${base - h} ${d.x + w},${base} Z`} fill={RUBBER} stroke={OUT} strokeWidth={2.5} />
      {P.air >= 1 && <Ellipse cx={d.x} cy={base - h * 0.45} rx={w * 0.55} ry={h * 0.3} fill="#FFFFFF" opacity={0.35} />}
      <Rect x={d.x - 6} y={top.y} width={12} height={base - h - top.y} rx={4} fill="#B9783E" stroke={OUT} strokeWidth={2.5} />
      <Rect x={d.x - 3} y={top.y + 4} width={3} height={base - h - top.y - 8} fill="#D9A06A" />
    </G>
  );
}

function AugerArt({ s, t, path }: { s: Sim; t: number; path: Pt[] }) {
  const A = s.auger;
  if (!A) return null;
  const c = AUGER_C[s.scene === 'toilet' ? 'toilet' : 'sink'];
  const d = drainPt(s, 0);
  // cable runs from the drain along `path` to the depth reached
  const n = Math.max(1, Math.round(A.depth * (path.length - 1)));
  const pts = [d, ...path.slice(0, n + 1)];
  const dd = `M${pts.map((p) => `${p.x},${p.y}`).join(' L')}`;
  const ca = A.ang;
  const hx = c.x + Math.cos(ca) * CRANK_R;
  const hy = c.y + Math.sin(ca) * CRANK_R;
  return (
    <G>
      {A.tool === 'closet' ? (
        <G>
          <Path d={`M${c.x},${c.y} L${d.x},${d.y - 40} Q${d.x},${d.y} ${d.x - 14},${d.y}`} stroke={OUT} strokeWidth={12} fill="none" />
          <Path d={`M${c.x},${c.y} L${d.x},${d.y - 40} Q${d.x},${d.y} ${d.x - 14},${d.y}`} stroke="#8A949E" strokeWidth={8} fill="none" />
          <Rect x={d.x - 22} y={d.y - 8} width={14} height={14} rx={5} fill="#2A2F35" stroke={OUT} strokeWidth={2} />
        </G>
      ) : (
        <Line x1={c.x} y1={c.y} x2={d.x} y2={d.y} stroke="#5D6B78" strokeWidth={4} />
      )}
      <Path d={dd} stroke={OUT} strokeWidth={6} fill="none" strokeLinejoin="round" />
      <Path d={dd} stroke="#C9CFD6" strokeWidth={3} strokeDasharray="3 2" strokeDashoffset={-t * 10} fill="none" strokeLinejoin="round" />
      {A.depth >= 1 && <Circle cx={pts[pts.length - 1].x} cy={pts[pts.length - 1].y} r={5} fill="#C9CFD6" stroke={OUT} strokeWidth={2} />}
      {A.tool === 'auger' && <Circle cx={c.x} cy={c.y} r={30} fill="#D9A92E" stroke={OUT} strokeWidth={3} />}
      <Circle cx={c.x} cy={c.y} r={CRANK_R} fill="none" stroke="#FFFFFF" strokeWidth={2} strokeDasharray="4 6" opacity={0.35} />
      <Line x1={c.x} y1={c.y} x2={hx} y2={hy} stroke={OUT} strokeWidth={9} strokeLinecap="round" />
      <Line x1={c.x} y1={c.y} x2={hx} y2={hy} stroke="#5D6B78" strokeWidth={5} strokeLinecap="round" />
      <Circle cx={hx} cy={hy} r={9} fill={RUBBER} stroke={OUT} strokeWidth={2.5} />
      <Circle cx={c.x} cy={c.y} r={6} fill={CHROME} stroke={OUT} strokeWidth={2} />
    </G>
  );
}

function Drops({ s }: { s: Sim }) {
  return (
    <G>
      {s.drops.map((d, i) => (
        <Circle key={i} cx={d.x} cy={d.y} r={3} fill={WATER} opacity={Math.min(1, d.life * 2)} />
      ))}
    </G>
  );
}

function Rag({ x, y }: { x: number; y: number }) {
  return (
    <G>
      <Path d={`M${x - 16},${y - 6} q8,-10 18,-4 q12,-6 14,6 q2,12 -12,12 q-14,4 -20,-14 Z`} fill="#5FA8D8" stroke={OUT} strokeWidth={2} />
      <Path d={`M${x - 8},${y - 2} l14,4`} stroke="#3A78A8" strokeWidth={2} />
    </G>
  );
}

function Faucet({ x, y, on, spout, t, waterTo }: { x: number; y: number; on: boolean; spout: Pt; t: number; waterTo: number }) {
  return (
    <G>
      <Path d={`M${spout.x + 40},${spout.y - 30} L${spout.x},${spout.y - 30} Q${spout.x - 12},${spout.y - 30} ${spout.x - 12},${spout.y - 16} L${spout.x - 12},${spout.y}`} stroke={OUT} strokeWidth={16} fill="none" />
      <Path d={`M${spout.x + 40},${spout.y - 30} L${spout.x},${spout.y - 30} Q${spout.x - 12},${spout.y - 30} ${spout.x - 12},${spout.y - 16} L${spout.x - 12},${spout.y}`} stroke={CHROME} strokeWidth={11} fill="none" />
      {on && <Rect x={spout.x - 16} y={spout.y} width={8} height={Math.max(0, waterTo - spout.y)} fill={WATER} opacity={0.8} />}
      <Circle cx={x} cy={y} r={20} fill={on ? colors.blue : '#3C4A57'} stroke={OUT} strokeWidth={2.5} />
      <Rect x={x - 4} y={y - 15} width={8} height={30} rx={3} fill={CHROME} stroke={OUT} strokeWidth={2} transform={`rotate(${on ? 60 : 0} ${x} ${y})`} />
      <Txt x={x} y={y + 34} text={on ? 'TAP ON' : 'TAP'} size={10} color={colors.textDim} />
      {on && <Circle cx={spout.x - 12} cy={waterTo - 2} r={6 + Math.sin(t * 20) * 1.5} fill="#BFE6FF" opacity={0.5} />}
    </G>
  );
}

// ------------------------------------------------------------------ scenes

const SINK_IN = `M${SINK.x0},${SINK.rim} L${SINK.x0 + 30},${SINK.bottom} L${SINK.x1 - 30},${SINK.bottom} L${SINK.x1},${SINK.rim} Z`;
export const SINK_CABLE: Pt[] = [
  { x: 200, y: 330 },
  { x: 200, y: 370 },
  { x: 200, y: 410 },
  { x: 214, y: 440 },
  { x: 244, y: 446 },
];

export function SinkScene({ s, t }: { s: Sim; t: number }) {
  const wy = waterY(s);
  return (
    <G>
      <Rect x={-800} y={-800} width={2000} height={960} fill="#2A3440" />
      <Rect x={-800} y={172} width={2000} height={900} fill="#4A3624" />
      <Rect x={30} y={186} width={340} height={340} fill="#3A2A1C" stroke={OUT} strokeWidth={3} />
      {/* drain pipes under the counter */}
      <PipeP d={`M200,${SINK.bottom} L200,410 Q200,446 241,446 Q282,446 282,410 L282,392 L380,392`} />
      <Path d={`M${SINK.ovf.x},${SINK.ovf.y} L${SINK.ovf.x - 4},${SINK.bottom + 10} Q${SINK.ovf.x},${SINK.bottom + 40} 192,330`} stroke="#9AA3AC" strokeWidth={6} strokeDasharray="6 5" fill="none" />
      <Clog x={241} y={440} k={1 - s.clog} t={t} />
      {/* counter + basin */}
      <Rect x={20} y={160} width={360} height={14} rx={3} fill="#C9C2B4" stroke={OUT} strokeWidth={3} />
      <Path d={SINK_IN} fill={PORC} stroke={OUT} strokeWidth={3} />
      <Water id="sinkW" outline={SINK_IN} y={wy} bottom={SINK.bottom} />
      <Ellipse cx={SINK.drain.x} cy={SINK.drain.y - 1} rx={14} ry={4} fill="#5D6B78" stroke={OUT} strokeWidth={2} />
      <Ellipse cx={SINK.ovf.x} cy={SINK.ovf.y} rx={9} ry={5} fill="#2A2F35" stroke={OUT} strokeWidth={1.5} />
      {s.rag === 0 && <Rag x={SINK.ovf.x} y={SINK.ovf.y} />}
      <Txt x={SINK.ovf.x - 26} y={SINK.ovf.y - 14} text="OVERFLOW" size={10} color={colors.textDim} anchor="start" />
      <Faucet x={SINK.faucet.x} y={SINK.faucet.y} on={s.faucet} spout={{ x: 252, y: 156 }} t={t} waterTo={wy} />
      {s.cleared && s.water > 0.02 && <Path d={`M${SINK.drain.x - 20},${wy + 6} q20,14 40,0`} stroke="#FFFFFF" strokeWidth={2} fill="none" opacity={0.6} />}
      <Bubbles x={SINK.drain.x} y={wy} k={s.bubbles} t={t} />
      <AugerArt s={s} t={t} path={SINK_CABLE} />
      <PlungerArt s={s} />
      <Drops s={s} />
    </G>
  );
}

const DB = (x0: number, x1: number) => `M${x0},${DOUBLE.rim} L${x0 + 15},${DOUBLE.bottom} L${x1 - 15},${DOUBLE.bottom} L${x1},${DOUBLE.rim} Z`;
const DL = DB(40, 190);
const DR = DB(210, 360);

export function DoubleScene({ s, t }: { s: Sim; t: number }) {
  const wy = waterY(s);
  return (
    <G>
      <Rect x={-800} y={-800} width={2000} height={960} fill="#2E3A33" />
      <Rect x={-800} y={172} width={2000} height={900} fill="#4A3624" />
      <Rect x={24} y={186} width={352} height={340} fill="#3A2A1C" stroke={OUT} strokeWidth={3} />
      <PipeP d={`M115,${DOUBLE.bottom} L115,360 Q115,380 140,380 L260,380 Q285,380 285,360 L285,${DOUBLE.bottom}`} />
      <PipeP d="M200,380 L200,440 Q200,476 236,476 Q272,476 272,440 L272,424 L380,424" />
      <Clog x={236} y={470} k={1 - s.clog} t={t} />
      <Rect x={14} y={160} width={372} height={14} rx={3} fill="#9AA3AC" stroke={OUT} strokeWidth={3} />
      <Path d={DL} fill={CHROME} stroke={OUT} strokeWidth={3} />
      <Path d={DR} fill={CHROME} stroke={OUT} strokeWidth={3} />
      <Water id="dbl" outline={DL} y={wy} bottom={DOUBLE.bottom} />
      <Water id="dbr" outline={DR} y={wy} bottom={DOUBLE.bottom} />
      {DOUBLE.drains.map((d, i) => (
        <G key={i}>
          <Ellipse cx={d.x} cy={d.y - 1} rx={16} ry={4} fill="#5D6B78" stroke={OUT} strokeWidth={2} />
          {s.rag === 10 + i && <Rag x={d.x} y={d.y - 6} />}
        </G>
      ))}
      <Faucet x={DOUBLE.faucet.x + 120} y={DOUBLE.faucet.y} on={s.faucet} spout={{ x: 140, y: 150 }} t={t} waterTo={wy} />
      <Bubbles x={drainPt(s).x} y={wy} k={s.bubbles} t={t} />
      <PlungerArt s={s} />
      <Drops s={s} />
    </G>
  );
}

const BOWL_IN = `M156,${TOILET.rim} L352,${TOILET.rim} Q356,330 296,380 L276,394 L248,394 Q170,372 156,${TOILET.rim} Z`;
export const TOILET_CABLE: Pt[] = [
  { x: 280, y: 410 },
  { x: 300, y: 430 },
  { x: 318, y: 412 },
  { x: 330, y: 440 },
  { x: 330, y: 470 },
];

export function ToiletScene({ s, t }: { s: Sim; t: number }) {
  const T = TOILET.tank;
  const wy = waterY(s);
  const over = s.water > 1;
  return (
    <G>
      <Rect x={-800} y={-800} width={2000} height={1320} fill="#33404C" />
      <Rect x={-800} y={520} width={2000} height={900} fill="#5A646E" />
      {/* trapway behind the bowl */}
      <PipeP d={`M262,394 Q262,420 290,430 Q318,436 318,410 Q318,394 330,404 L330,520`} w={22} color="#D6DCE2" />
      {s.job === 'auger' && s.clog < 1 && <Rect x={306} y={402} width={16} height={12} rx={3} fill={colors.gold} stroke={OUT} strokeWidth={2} />}
      {s.job !== 'auger' && <Clog x={300} y={430} k={1 - s.clog} t={t} />}
      {/* bowl + pedestal */}
      <Path d="M236,394 L222,520 L318,520 L300,394 Z" fill="#D6DCE2" stroke={OUT} strokeWidth={3} />
      <Path d={BOWL_IN} fill={PORC} stroke={OUT} strokeWidth={3} />
      <Water id="bowlW" outline={BOWL_IN} y={wy} bottom={394} />
      <Rect x={148} y={TOILET.rim - 8} width={214} height={10} rx={5} fill="#F6F8FA" stroke={OUT} strokeWidth={2.5} />
      {over && [0, 1, 2, 3].map((k) => {
        const ph = (t * 1.3 + k / 4) % 1;
        return <Circle key={k} cx={362 + ph * 10} cy={TOILET.rim + ph * 240} r={4} fill={WATER} opacity={1 - ph * 0.5} />;
      })}
      {over && <Ellipse cx={330} cy={522} rx={40 + (s.water - 1) * 300} ry={5} fill={WATER} opacity={0.75} />}
      {/* tank */}
      <Rect x={T.x} y={T.y} width={T.w} height={T.h} rx={8} fill={s.lidOff ? '#DDE3E8' : PORC} stroke={OUT} strokeWidth={3} />
      {s.lidOff && (
        <G>
          <Rect x={T.x + 6} y={T.y + T.h - 6 - (T.h - 20) * s.tank} width={T.w - 12} height={(T.h - 20) * s.tank} fill={WATER} opacity={0.55} />
          <Rect x={128} y={T.y + 20} width={10} height={T.h - 30} fill={CHROME} stroke={OUT} strokeWidth={1.5} />
          <Rect x={54} y={T.y + 18} width={8} height={T.h - 24} fill="#5D6B78" stroke={OUT} strokeWidth={1.5} />
          <Rect x={48} y={T.y + 40} width={20} height={18} rx={4} fill="#2A2F35" stroke={OUT} strokeWidth={1.5} />
          <G transform={s.flapperOpen ? `rotate(-55 98 ${TOILET.flapper.y + 4})` : undefined}>
            <Ellipse cx={TOILET.flapper.x} cy={TOILET.flapper.y} rx={18} ry={7} fill={RUBBER} stroke={OUT} strokeWidth={2} />
          </G>
          {s.flapperOpen && <Circle cx={TOILET.flapper.x} cy={TOILET.flapper.y} r={24} fill="none" stroke="#FFFFFF" strokeWidth={2} strokeDasharray="4 4" opacity={0.6 + 0.4 * Math.sin(t * 6)} />}
          <Txt x={TOILET.flapper.x} y={T.y + T.h + 16} text="FLAPPER" size={10} color={colors.textDim} />
        </G>
      )}
      {/* flush handle */}
      <Rect x={TOILET.flush.x - 16} y={TOILET.flush.y - 5} width={28} height={10} rx={4} fill={CHROME} stroke={OUT} strokeWidth={2} transform={s.flushT > 0 ? `rotate(25 ${TOILET.flush.x - 12} ${TOILET.flush.y})` : undefined} />
      {/* lid */}
      {!s.lidOff && <Rect x={T.x - 6 + s.lid.x} y={T.y - 12 + s.lid.y} width={T.w + 12} height={14} rx={5} fill="#F6F8FA" stroke={OUT} strokeWidth={2.5} />}
      {/* supply + stop valve */}
      <Path d={`M${TOILET.stop.x},${TOILET.stop.y} L${TOILET.stop.x + 14},${TOILET.stop.y} L${TOILET.stop.x + 14},${T.y + T.h}`} stroke={CHROME} strokeWidth={6} fill="none" strokeDasharray="3 2" />
      <Rect x={-40} y={TOILET.stop.y - 7} width={TOILET.stop.x + 40} height={14} fill="#B87333" stroke={OUT} strokeWidth={2} />
      <G transform={`rotate(${s.stop * 720} ${TOILET.stop.x} ${TOILET.stop.y})`}>
        <Ellipse cx={TOILET.stop.x} cy={TOILET.stop.y} rx={20} ry={10} fill={colors.steel} stroke={OUT} strokeWidth={2.5} />
      </G>
      <Circle cx={TOILET.stop.x} cy={TOILET.stop.y} r={4} fill="#C9A24A" stroke={OUT} strokeWidth={1.5} />
      <Txt x={TOILET.stop.x + 4} y={TOILET.stop.y + 30} text="STOP VALVE" size={10} color={colors.textDim} />
      <Bubbles x={TOILET.outlet.x} y={wy} k={s.bubbles} t={t} />
      <AugerArt s={s} t={t} path={TOILET_CABLE} />
      <PlungerArt s={s} />
      <Drops s={s} />
    </G>
  );
}

export function TankScene({ s, t }: { s: Sim; t: number }) {
  const bottom = TANK.y + TANK.h - 8;
  const wy = Math.min(bottom, TANK.ovfTop + s.level * INCH);
  const dyeTint = s.dyeIn ? '#3AB06A' : WATER;
  const running = s.setLevel <= 0 && s.stop < 0.95 && s.flushT <= 0;
  const fillOn = (s.filling || running) && s.stop < 0.95;
  const fy = floatY(s);
  const open = s.flapperOpen;
  const chainTop = { x: TANK.arm.x, y: TANK.arm.y + 6 };
  const chainBot = { x: TANK.seat.x, y: TANK.seat.y - 12 - (open ? 30 : 0) };
  const sag = s.flapper === 'none' ? 0 : Math.min(30, s.slack * 12);
  const cy = clipY(s);
  return (
    <G>
      <Rect x={-800} y={-800} width={2000} height={1360} fill="#33404C" />
      <Rect x={-800} y={560} width={2000} height={900} fill="#5A646E" />
      {/* tank shell */}
      <Rect x={TANK.x} y={TANK.y} width={TANK.w} height={TANK.h} rx={10} fill="#C9D1D8" stroke={OUT} strokeWidth={4} />
      <Rect x={TANK.x + 8} y={TANK.y + 8} width={TANK.w - 16} height={TANK.h - 16} rx={6} fill="#AEB8C2" />
      <Rect x={TANK.x + 8} y={wy} width={TANK.w - 16} height={Math.max(0, bottom - wy)} fill={dyeTint} opacity={0.55} />
      <Rect x={TANK.x + 8} y={wy} width={TANK.w - 16} height={3} fill="#BFE6FF" opacity={0.8} />
      {/* water line mark */}
      <Line x1={150} y1={TANK.ovfTop + INCH} x2={210} y2={TANK.ovfTop + INCH} stroke={OUT} strokeWidth={2} strokeDasharray="6 3" />
      <Txt x={152} y={TANK.ovfTop + INCH - 6} text="WATER LINE" size={10} color={OUT} anchor="start" />
      {/* overflow tube */}
      <Rect x={TANK.ovfX - 8} y={TANK.ovfTop} width={16} height={bottom - TANK.ovfTop - 6} fill="#E9EEF2" stroke={OUT} strokeWidth={2.5} />
      <Ellipse cx={TANK.ovfX} cy={TANK.ovfTop} rx={8} ry={3} fill="#2A2F35" />
      <Txt x={TANK.ovfX} y={TANK.ovfTop - 26} text="OVERFLOW" size={10} color={OUT} />
      <Txt x={TANK.ovfX} y={TANK.ovfTop - 14} text="TUBE" size={10} color={OUT} />
      {running && [0, 1, 2].map((k) => {
        const ph = (t * 2.5 + k / 3) % 1;
        return <Circle key={k} cx={TANK.ovfX - 4 + ph * 4} cy={TANK.ovfTop + ph * 40} r={2.5} fill={WATER} opacity={1 - ph} />;
      })}
      {/* fill valve + float */}
      <Rect x={TANK.fillX - 6} y={150} width={12} height={bottom - 150} fill="#5D6B78" stroke={OUT} strokeWidth={2} />
      <Rect x={TANK.fillX - 12} y={140} width={24} height={14} rx={4} fill="#2A2F35" stroke={OUT} strokeWidth={2} />
      <Path d={`M${TANK.fillX + 12},146 Q${TANK.ovfX},130 ${TANK.ovfX},${TANK.ovfTop - 2}`} stroke={OUT} strokeWidth={4} fill="none" />
      <Rect x={TANK.fillX - 16} y={fy} width={32} height={28} rx={6} fill="#3A3F45" stroke={OUT} strokeWidth={2.5} />
      <Path d={`M${TANK.fillX + 22},${fy + 4} l6,-6 l6,6 M${TANK.fillX + 22},${fy + 24} l6,6 l6,-6`} stroke="#FFFFFF" strokeWidth={2} fill="none" opacity={0.7} />
      <Txt x={TANK.fillX} y={bottom + 24} text="FILL VALVE" size={10} color={colors.textDim} />
      {fillOn && <Path d={`M${TANK.fillX - 16},132 q-6,-6 0,-12 M${TANK.fillX},128 q-6,-6 0,-12 M${TANK.fillX + 16},132 q-6,-6 0,-12`} stroke="#E9F6FF" strokeWidth={2} fill="none" opacity={0.5 + 0.5 * Math.sin(t * 12)} />}
      {/* flush lever arm + handle */}
      <Line x1={TANK.flush.x} y1={TANK.flush.y} x2={TANK.arm.x + 10} y2={TANK.arm.y} stroke={OUT} strokeWidth={7} strokeLinecap="round" />
      <Line x1={TANK.flush.x} y1={TANK.flush.y} x2={TANK.arm.x + 10} y2={TANK.arm.y} stroke={CHROME} strokeWidth={4} strokeLinecap="round" />
      <Rect x={TANK.flush.x - 20} y={TANK.flush.y - 8} width={30} height={16} rx={5} fill={CHROME} stroke={OUT} strokeWidth={2.5} />
      <Txt x={TANK.flush.x - 5} y={TANK.flush.y - 14} text="FLUSH" size={10} color={colors.textDim} />
      {/* chain */}
      {s.flapper !== 'none' && (
        <G>
          <Path d={`M${chainTop.x},${chainTop.y} Q${chainTop.x + sag},${(chainTop.y + chainBot.y) / 2 + sag * 2} ${chainBot.x},${chainBot.y}`} stroke="#8A949E" strokeWidth={3} strokeDasharray="4 3" fill="none" />
          <Circle cx={TANK.arm.x + 18} cy={cy} r={9} fill={colors.gold} stroke={OUT} strokeWidth={2} />
          <Path d={`M${TANK.arm.x + 30},${cy - 4} l5,-5 l5,5 M${TANK.arm.x + 30},${cy + 4} l5,5 l5,-5`} stroke="#FFFFFF" strokeWidth={2} fill="none" opacity={0.7} />
          {s.flapper === 'new' && <Txt x={TANK.arm.x + 30} y={cy + 24} text={`slack ${slackText(s.slack)}`} size={10} color={OUT} />}
        </G>
      )}
      {/* flapper + seat */}
      <Rect x={TANK.seat.x - 24} y={TANK.seat.y} width={48} height={8} rx={2} fill="#2A2F35" stroke={OUT} strokeWidth={1.5} />
      {s.flapper !== 'none' && (
        <G transform={open ? `rotate(-60 ${TANK.seat.x - 22} ${TANK.seat.y})` : undefined}>
          <Path d={`M${TANK.seat.x - 22},${TANK.seat.y} Q${TANK.seat.x},${TANK.seat.y - 22} ${TANK.seat.x + 22},${TANK.seat.y} Z`} fill={s.flapper === 'worn' ? '#6A3A30' : RUBBER} stroke={OUT} strokeWidth={2.5} />
        </G>
      )}
      {leaks(s) && s.tank > 0.05 && !open && [0, 1].map((k) => {
        const ph = (t * 1.5 + k / 2) % 1;
        return <Circle key={k} cx={TANK.seat.x + 18} cy={TANK.seat.y + 6 + ph * 18} r={2} fill={dyeTint} opacity={1 - ph} />;
      })}
      <Txt x={TANK.seat.x + 30} y={TANK.seat.y - 18} text="FLAPPER" size={10} color={OUT} anchor="start" />
      {/* supply + stop */}
      <Path d={`M${TANK.stop.x},${TANK.stop.y} L${TANK.fillX},${TANK.stop.y} L${TANK.fillX},${bottom + 8}`} stroke={CHROME} strokeWidth={6} fill="none" strokeDasharray="3 2" />
      <Rect x={-40} y={TANK.stop.y - 7} width={TANK.stop.x + 40} height={14} fill="#B87333" stroke={OUT} strokeWidth={2} />
      <G transform={`rotate(${s.stop * 720} ${TANK.stop.x} ${TANK.stop.y})`}>
        <Ellipse cx={TANK.stop.x} cy={TANK.stop.y} rx={20} ry={10} fill={colors.steel} stroke={OUT} strokeWidth={2.5} />
      </G>
      <Circle cx={TANK.stop.x} cy={TANK.stop.y} r={4} fill="#C9A24A" stroke={OUT} strokeWidth={1.5} />
      <Txt x={TANK.stop.x} y={TANK.stop.y + 30} text="STOP VALVE" size={10} color={colors.textDim} />
      {/* the bowl, to read the dye test */}
      <Path d={`M${TANK.bowl.x - 40},${TANK.bowl.y - 24} L${TANK.bowl.x + 40},${TANK.bowl.y - 24} Q${TANK.bowl.x + 36},${TANK.bowl.y + 20} ${TANK.bowl.x},${TANK.bowl.y + 26} Q${TANK.bowl.x - 36},${TANK.bowl.y + 20} ${TANK.bowl.x - 40},${TANK.bowl.y - 24} Z`} fill={PORC} stroke={OUT} strokeWidth={3} />
      <Ellipse cx={TANK.bowl.x} cy={TANK.bowl.y + 4} rx={26} ry={10} fill={s.dye > 0.05 ? '#3AB06A' : WATER} opacity={0.4 + s.dye * 0.5} />
      <Txt x={TANK.bowl.x} y={TANK.bowl.y - 32} text="BOWL" size={10} color={colors.textDim} />
    </G>
  );
}

const TUB_IN = `M${TUB.x0 + 10},${TUB.rim} L${TUB.x1 - 10},${TUB.rim} Q${TUB.x1 - 6},${TUB.bottom} ${TUB.x1 - 50},${TUB.bottom} L${TUB.x0 + 50},${TUB.bottom} Q${TUB.x0 + 6},${TUB.bottom} ${TUB.x0 + 10},${TUB.rim} Z`;

export function TubScene({ s, t }: { s: Sim; t: number }) {
  const wy = waterY(s);
  const z = s.zip;
  return (
    <G>
      <Rect x={-800} y={-800} width={2000} height={1180} fill="#3C4A57" />
      {[60, 100, 140, 180].map((y) => (
        <Line key={y} x1={-800} y1={y} x2={1200} y2={y} stroke="#33404C" strokeWidth={2} />
      ))}
      <Rect x={-800} y={380} width={2000} height={900} fill="#4A3F36" />
      <PipeP d={`M${TUB.drain.x},${TUB.drain.y} L${TUB.drain.x},450 Q${TUB.drain.x},480 ${TUB.drain.x + 40},480 L400,480`} />
      <PipeP d={`M${TUB.ovf.x},${TUB.ovf.y} L${TUB.ovf.x + 20},${TUB.ovf.y} L${TUB.ovf.x + 20},420 L${TUB.drain.x + 4},420`} w={12} />
      {Array.from({ length: s.hair }, (_, i) => (
        <Path key={i} d={`M${TUB.drain.x - 10},${384 + i * 14} q5,-8 10,0 t10,0 M${TUB.drain.x - 8},${390 + i * 14} q6,6 14,-2`} stroke={GUNK} strokeWidth={3} fill="none" />
      ))}
      <Path d={`M${TUB.x0},${TUB.rim - 6} L${TUB.x1},${TUB.rim - 6} L${TUB.x1 - 6},${TUB.bottom + 18} L${TUB.x0 + 6},${TUB.bottom + 18} Z`} fill="#F6F8FA" stroke={OUT} strokeWidth={3} />
      <Path d={TUB_IN} fill="#DDE3E8" stroke={OUT} strokeWidth={2} />
      <Water id="tubW" outline={TUB_IN} y={wy} bottom={TUB.bottom} />
      <Circle cx={TUB.ovf.x} cy={TUB.ovf.y} r={12} fill={CHROME} stroke={OUT} strokeWidth={2} />
      <Ellipse cx={TUB.drain.x} cy={TUB.drain.y - 2} rx={16} ry={4} fill="#5D6B78" stroke={OUT} strokeWidth={2} />
      {s.stopperIn && (
        <G>
          <Ellipse cx={TUB.drain.x} cy={TUB.drain.y - 8} rx={17} ry={7} fill={CHROME} stroke={OUT} strokeWidth={2.5} />
          <Txt x={TUB.drain.x} y={TUB.drain.y - 22} text="STOPPER" size={10} color={colors.textDim} />
        </G>
      )}
      {s.clumps.map((c, i) => (
        <Path key={i} d={`M${c.x - 12},${c.y} q6,-10 12,0 t12,0 q-6,8 -24,0`} fill={GUNK} stroke={OUT} strokeWidth={1.5} />
      ))}
      {z && (
        <G>
          {(() => {
            const bot = TUB.drain.y + z.depth * 70;
            const top = bot - 170;
            return (
              <G>
                <Rect x={TUB.drain.x - 4} y={top} width={8} height={bot - top} fill="#2A2F35" stroke={OUT} strokeWidth={1.5} />
                {Array.from({ length: 10 }, (_, i) => (
                  <Path key={i} d={`M${TUB.drain.x - 4},${top + 30 + i * 14} l-5,-4 M${TUB.drain.x + 4},${top + 30 + i * 14} l5,-4`} stroke="#2A2F35" strokeWidth={2} />
                ))}
                <Rect x={TUB.drain.x - 12} y={top - 16} width={24} height={18} rx={6} fill={colors.orange} stroke={OUT} strokeWidth={2} />
                {z.reached && s.hair > 0 && <Path d={`M${TUB.drain.x - 10},${bot - 10} q5,-8 10,0 t10,0`} stroke={GUNK} strokeWidth={4} fill="none" />}
              </G>
            );
          })()}
        </G>
      )}
      {s.cleared && s.water > 0.02 && <Path d={`M${TUB.drain.x - 20},${wy + 6} q20,14 40,0`} stroke="#FFFFFF" strokeWidth={2} fill="none" opacity={0.6} />}
      <Bubbles x={TUB.drain.x} y={wy} k={s.bubbles} t={t} />
      <Drops s={s} />
    </G>
  );
}

function Nut({ x, y, k, label }: { x: number; y: number; k: number; label: string }) {
  const pts = Array.from({ length: 6 }, (_, i) => {
    const a = (i * Math.PI) / 3 - k * Math.PI * 3;
    return `${x + Math.cos(a) * 20},${y + Math.sin(a) * 20}`;
  }).join(' L');
  return (
    <G>
      <Path d={`M${pts} Z`} fill="#F2EEE8" stroke={OUT} strokeWidth={2.5} />
      <Circle cx={x} cy={y} r={9} fill="#D9DEE3" stroke={OUT} strokeWidth={1.5} />
      <Txt x={x + 26} y={y - 18} text={label} size={10} color={colors.textDim} anchor="start" />
    </G>
  );
}

export function TrapScene({ s, t }: { s: Sim; t: number }) {
  const off = s.trapOff;
  const bwy = waterY(s);
  return (
    <G>
      <Rect x={-800} y={-800} width={2000} height={2000} fill="#3A2A1C" />
      <Rect x={20} y={30} width={360} height={530} fill="#2E2116" stroke={OUT} strokeWidth={3} />
      {/* basin bottom */}
      <Path d={`M60,40 L340,40 Q330,150 220,150 L180,150 Q70,150 60,40 Z`} fill={PORC} stroke={OUT} strokeWidth={3} />
      <Defs>
        <ClipPath id="trapBasin">
          <Path d="M60,40 L340,40 Q330,150 220,150 L180,150 Q70,150 60,40 Z" />
        </ClipPath>
      </Defs>
      {s.water > 0.01 && (
        <G clipPath="url(#trapBasin)">
          <Rect x={40} y={bwy} width={320} height={200} fill={WATER} opacity={0.62} />
        </G>
      )}
      <Circle cx={TRAP.faucet.x} cy={TRAP.faucet.y} r={20} fill={s.faucet ? colors.blue : '#3C4A57'} stroke={OUT} strokeWidth={2.5} />
      <Txt x={TRAP.faucet.x} y={TRAP.faucet.y + 4} text="TAP" size={11} />
      {/* tailpiece */}
      <PipeP d="M200,150 L200,292" color={CHROME} />
      {/* trap arm into the wall */}
      <PipeP d={`M${TRAP.nutB.x + 10},${TRAP.nutB.y} L380,${TRAP.nutB.y}`} />
      {/* bucket */}
      {s.bucket && (
        <G>
          <Path d={`M${TRAP.bucket.x - 70},${TRAP.bucket.y - 50} L${TRAP.bucket.x + 70},${TRAP.bucket.y - 50} L${TRAP.bucket.x + 58},${TRAP.bucket.y + 54} L${TRAP.bucket.x - 58},${TRAP.bucket.y + 54} Z`} fill="#D9A92E" stroke={OUT} strokeWidth={3} />
          {s.trapIn === 'bucket' && <Rect x={TRAP.bucket.x - 62} y={TRAP.bucket.y + 10} width={124} height={40} fill="#7A6A4A" opacity={0.85} />}
        </G>
      )}
      {/* the J-bend */}
      <G transform={`translate(0 ${off})`}>
        <PipeP d={`M200,300 L200,400 Q200,440 241,440 Q282,440 282,400 L282,${TRAP.nutB.y + 8}`} />
        {s.gunk > 0 && s.trapIn === 'on' && <Clog x={241} y={434} k={0.9} t={t} />}
      </G>
      <Nut x={TRAP.nutA.x} y={TRAP.nutA.y + (s.trapIn === 'bucket' ? off : 0)} k={s.nuts[0]} label="SLIP NUT" />
      <Nut x={TRAP.nutB.x} y={TRAP.nutB.y + (s.trapIn === 'bucket' ? off : 0)} k={s.nuts[1]} label="SLIP NUT" />
      {s.gunkPos && s.gunk > 0 && (
        <G>
          <Clog x={s.gunkPos.x} y={s.gunkPos.y} k={0.8} t={t} />
          {s.gunk === 1 && <Circle cx={s.gunkPos.x + 4} cy={s.gunkPos.y - 2} r={6} fill="none" stroke={colors.gold} strokeWidth={3} />}
        </G>
      )}
      {s.faucet && s.trapIn !== 'bucket' && <Rect x={196} y={150} width={8} height={140} fill={WATER} opacity={0.5} />}
      <Drops s={s} />
    </G>
  );
}

// ------------------------------------------------------------------ tools

export function ToolIcon({ id, x, y, s = 1 }: { id: ToolId; x: number; y: number; s?: number }) {
  let body;
  switch (id) {
    case 'cup':
    case 'flange':
      body = (
        <G>
          <Rect x={-4} y={-30} width={8} height={30} rx={3} fill="#B9783E" stroke={OUT} strokeWidth={2} />
          <Path d="M-18,14 Q-18,-2 0,-4 Q18,-2 18,14 Z" fill={RUBBER} stroke={OUT} strokeWidth={2.5} />
          {id === 'flange' && <Rect x={-7} y={13} width={14} height={9} rx={4} fill="#A8231F" stroke={OUT} strokeWidth={2} />}
        </G>
      );
      break;
    case 'rag':
      body = <Rag x={0} y={0} />;
      break;
    case 'auger':
      body = (
        <G>
          <Circle cx={0} cy={-4} r={15} fill="#D9A92E" stroke={OUT} strokeWidth={2.5} />
          <Path d="M0,11 q8,8 0,14" stroke="#C9CFD6" strokeWidth={3} fill="none" />
          <Line x1={0} y1={-4} x2={14} y2={-18} stroke={OUT} strokeWidth={4} strokeLinecap="round" />
        </G>
      );
      break;
    case 'closet':
      body = (
        <G>
          <Path d="M0,-28 L0,12 Q0,22 -10,22" stroke={OUT} strokeWidth={8} fill="none" />
          <Path d="M0,-28 L0,12 Q0,22 -10,22" stroke="#8A949E" strokeWidth={5} fill="none" />
          <Line x1={-10} y1={-26} x2={10} y2={-30} stroke={RUBBER} strokeWidth={5} strokeLinecap="round" />
        </G>
      );
      break;
    case 'zip':
      body = (
        <G>
          <Rect x={-3} y={-24} width={6} height={44} fill="#2A2F35" />
          {[-14, -6, 2, 10].map((yy) => (
            <Path key={yy} d={`M-3,${yy} l-5,-4 M3,${yy} l5,-4`} stroke="#2A2F35" strokeWidth={2} />
          ))}
          <Rect x={-8} y={-30} width={16} height={10} rx={4} fill={colors.orange} stroke={OUT} strokeWidth={2} />
        </G>
      );
      break;
    case 'bucket':
      body = <Path d="M-18,-14 L18,-14 L14,16 L-14,16 Z" fill="#D9A92E" stroke={OUT} strokeWidth={2.5} />;
      break;
    case 'chem':
      body = (
        <G>
          <Rect x={-12} y={-14} width={24} height={30} rx={4} fill="#E8C83A" stroke={OUT} strokeWidth={2.5} />
          <Rect x={-6} y={-22} width={12} height={8} fill="#2A2F35" stroke={OUT} strokeWidth={2} />
          <Path d="M0,-6 L7,7 L-7,7 Z" fill="#2A2F35" />
        </G>
      );
      break;
    case 'dye':
      body = (
        <G>
          <Rect x={-8} y={-10} width={16} height={24} rx={4} fill="#3AB06A" stroke={OUT} strokeWidth={2.5} />
          <Path d="M-4,-10 L0,-22 L4,-10 Z" fill="#E9EEF2" stroke={OUT} strokeWidth={2} />
        </G>
      );
      break;
    case 'flapperNew':
      body = (
        <G>
          <Path d="M-18,6 Q0,-16 18,6 Z" fill={RUBBER} stroke={OUT} strokeWidth={2.5} />
          <Path d="M0,-6 v-14" stroke="#8A949E" strokeWidth={3} strokeDasharray="3 2" />
        </G>
      );
      break;
  }
  return <G transform={`translate(${x} ${y}) scale(${s})`}>{body}</G>;
}

export function Rack({ s, held }: { s: Sim; held: ToolId | null }) {
  return (
    <G>
      <Rect x={-800} y={RACK_Y - 44} width={2000} height={200} fill="#1B2229" />
      <Rect x={-800} y={RACK_Y - 46} width={2000} height={4} fill="#2E3944" />
      {s.rack.map((id) => {
        const p = rackPos(s, id);
        return (
          <G key={id} opacity={held === id ? 0.3 : 1}>
            <Rect x={p.x - 32} y={p.y - 38} width={64} height={60} rx={10} fill="#232C35" stroke="#2E3944" strokeWidth={2} />
            <ToolIcon id={id} x={p.x} y={p.y - 6} />
            {TOOL_NAME[id].split(' ').map((w, k) => (
              <Txt key={k} x={p.x} y={p.y + 34 + k * 11} text={w} size={10} color={colors.textDim} />
            ))}
          </G>
        );
      })}
    </G>
  );
}
