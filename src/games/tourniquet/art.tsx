import { Circle, Ellipse, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import type { Pt } from '../shared/scene';
import {
  LIMB_Y,
  NECK,
  PX_IN,
  TRAY_Y,
  VBW,
  bleedFactor,
  headRot,
  inchesAbove,
  limbW,
  noseSoft,
  rot,
  strapHandle,
  timeTag,
  tqProblem,
  windlassAt,
  type ItemId,
  type KitItem,
  type Sim,
  type Tq,
} from './tqSim';

export const OUT = '#0C1014';
const SKIN = '#E2AE88';
const SKIN_D = '#B9805C';
const BLOOD = '#C8102E';
const BLOOD_D = '#7E0A1E';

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

function limbPath(s: Sim, x0: number, x1: number, extra = 0) {
  const l = s.cfg.limb;
  const top = (x: number) => LIMB_Y - limbW(l, x) / 2 - extra;
  const bot = (x: number) => LIMB_Y + limbW(l, x) / 2 + extra;
  const xs = [x0, (x0 + x1) / 2, x1];
  return `M${x0},${top(x0)} Q${xs[1]},${top(xs[1]) - 3} ${x1},${top(x1)} L${x1},${bot(x1)} Q${xs[1]},${bot(xs[1]) + 3} ${x0},${bot(x0)} Z`;
}

/** the limb, clothing, wound and everything on it */
export function LimbArt({ s, pulse }: { s: Sim; pulse: number }) {
  const c = s.cfg;
  const l = c.limb;
  const t = s.t;
  const wx = c.wound;
  const wy = LIMB_Y - (c.kind === 'groin' ? 4 : 0);
  const f = bleedFactor(s);
  const arterial = c.kind === 'arterial' || c.kind === 'groin';
  const pool = Math.min(1, s.lost * 1.4);
  const sleeveEnd = s.exposed ? (c.kind === 'minor' || c.kind === 'impaled' ? 150 : wx - 110) : 440 - s.cut;
  const spurt = arterial ? Math.max(0, Math.sin(t * Math.PI * 2 * 1.3)) : 0;
  const cloth = l.leg ? '#3D5A80' : '#7A5A3A';
  return (
    <G>
      {/* blood pool under the limb */}
      {pool > 0.01 && <Ellipse cx={wx + 10} cy={LIMB_Y + limbW(l, wx) / 2 + 14} rx={30 + pool * 120} ry={8 + pool * 26} fill={BLOOD_D} opacity={0.85} />}
      {/* torso edge */}
      <Rect x={-400} y={LIMB_Y - 140} width={420} height={280} rx={30} fill={l.leg ? '#3D5A80' : '#4C7FB8'} stroke={OUT} strokeWidth={3} />
      <Path d={limbPath(s, 10, 470)} fill={SKIN} stroke={OUT} strokeWidth={3} />
      {!l.leg && (
        <G>
          <Ellipse cx={480} cy={LIMB_Y} rx={40} ry={30} fill={SKIN} stroke={OUT} strokeWidth={3} />
          <Path d={`M470,${LIMB_Y - 26} q30,-6 50,8 M478,${LIMB_Y + 26} q26,4 46,-8`} stroke={SKIN_D} strokeWidth={3} fill="none" />
        </G>
      )}
      {/* joint */}
      <Path d={`M${l.joint.x - 6},${LIMB_Y - limbW(l, l.joint.x) / 2 + 8} q10,${limbW(l, l.joint.x) / 2 - 8} 0,${limbW(l, l.joint.x) - 16}`} stroke={SKIN_D} strokeWidth={3} fill="none" />
      {l.leg && <Ellipse cx={l.joint.x} cy={LIMB_Y} rx={22} ry={limbW(l, l.joint.x) / 2 - 10} fill="#EDBD98" opacity={0.7} />}
      {/* clothing */}
      {sleeveEnd > 12 && (
        <G>
          <Path d={limbPath(s, 8, Math.min(470, sleeveEnd), 5)} fill={cloth} stroke={OUT} strokeWidth={3} />
          {!s.exposed && s.cut > 4 && <Path d={`M${440 - s.cut},${LIMB_Y - 2} L470,${LIMB_Y - 2}`} stroke="#1A1A1A" strokeWidth={3} strokeDasharray="6 4" />}
          {!s.exposed && <Ellipse cx={wx} cy={wy} rx={20 + s.lost * 40} ry={14 + s.lost * 16} fill={BLOOD_D} opacity={0.75} />}
        </G>
      )}
      {/* wound */}
      {(s.exposed || sleeveEnd <= wx - 20) && (
        <G>
          {c.kind === 'minor' ? (
            <Path d={`M${wx - 22},${wy - 4} q22,6 44,0`} stroke={BLOOD_D} strokeWidth={5} strokeLinecap="round" fill="none" />
          ) : (
            <Ellipse cx={wx} cy={wy} rx={c.kind === 'groin' ? 22 : 18} ry={9} fill={BLOOD_D} stroke={OUT} strokeWidth={2} />
          )}
          {c.kind === 'groin' && s.pack > 0 && <Ellipse cx={wx} cy={wy} rx={20 * s.pack} ry={8 * s.pack} fill="#F2EEE8" stroke="#C9C2B8" strokeWidth={1.5} />}
          {f > 0.02 && !s.gauze && (
            <G>
              {arterial && s.held?.kind !== 'stack' ? (
                [0, 1, 2, 3, 4].map((k) => {
                  const ph = (t * 1.3 + k / 5) % 1;
                  const amp = (30 + spurt * 40) * f;
                  return <Circle key={k} cx={wx + ph * amp * 1.4} cy={wy - Math.sin(ph * Math.PI) * amp * 0.9} r={4.5 - ph * 2} fill={BLOOD} />;
                })
              ) : (
                <Path d={`M${wx + 4},${wy + 6} q4,${12 + f * 10} -2,${limbW(l, wx) / 2 + 6}`} stroke={BLOOD} strokeWidth={4 + f * 5} strokeLinecap="round" fill="none" />
              )}
            </G>
          )}
        </G>
      )}
      {/* rinse water */}
      {s.held?.kind === 'item' && s.held.id === 'water' && s.step === 'rinse' && (
        <Path d={`M${wx},${LIMB_Y - 110} L${wx},${LIMB_Y}`} stroke="#8FD0FF" strokeWidth={8} opacity={0.7} strokeDasharray="10 6" strokeDashoffset={-t * 60} />
      )}
      {s.rinse > 0 && s.rinse < 1 && <Pill x={wx} y={LIMB_Y + 70} text={`Rinsing ${Math.round(s.rinse * 100)}%`} size={12} />}
      {/* gauze stack */}
      {s.gauze > 0 && (
        <G transform={`translate(0 ${s.pressure * 3})`}>
          {Array.from({ length: Math.min(4, s.gauze) }, (_, k) => (
            <Rect key={k} x={wx - 26 + k * 2} y={wy - 18 - k * 4} width={52} height={32} rx={6} fill={k === Math.min(4, s.gauze) - 1 ? mix('#F4F1EA', BLOOD, s.sat) : mix('#F4F1EA', BLOOD, 0.85)} stroke={OUT} strokeWidth={2} />
          ))}
          {s.sat >= 1 && f > 0.05 && <Path d={`M${wx + 10},${wy + 14} q3,10 -1,${limbW(l, wx) / 2 + 2}`} stroke={BLOOD} strokeWidth={4} fill="none" />}
        </G>
      )}
      {s.held?.kind === 'stack' && (
        <G>
          <Path d={`M${wx - 30},${wy - 60} q0,-30 30,-30 q30,0 30,30 l0,30 l-60,0 Z`} fill="#4F8FD8" stroke={OUT} strokeWidth={3} opacity={0.95} />
          <Rect x={wx + 60} y={wy - 80} width={12} height={70} rx={6} fill="#1B2229" stroke={OUT} strokeWidth={2} />
          <Rect x={wx + 62} y={wy - 12 - 66 * s.pressure} width={8} height={66 * s.pressure} rx={4} fill={colors.green} />
          {(s.step === 'pressure' || c.kind === 'groin') && <Pill x={wx} y={wy - 110} text={`${Math.floor(s.holdT)} min held`} size={13} color={colors.gold} />}
        </G>
      )}
      {/* impaled shard + pads */}
      {c.kind === 'impaled' && (
        <G>
          {s.pads.map((on, i) =>
            on ? <Rect key={i} x={wx + (i ? 12 : -42)} y={LIMB_Y - 22} width={30} height={44} rx={12} fill="#F4F1EA" stroke={OUT} strokeWidth={2.5} /> : null,
          )}
          <Path d={`M${wx - 5},${LIMB_Y} L${wx - 14},${LIMB_Y - 66} L${wx + 4},${LIMB_Y - 70} L${wx + 6},${LIMB_Y} Z`} fill="#B8C2CC" stroke={OUT} strokeWidth={3} strokeLinejoin="round" />
          <Path d={`M${wx - 8},${LIMB_Y - 50} l6,-14`} stroke="#FFFFFF" strokeWidth={2} opacity={0.7} />
          {s.covered && (
            <G>
              <Rect x={wx - 50} y={LIMB_Y - limbW(l, wx) / 2 - 4} width={36} height={limbW(l, wx) + 8} fill="#EDE6D8" stroke={OUT} strokeWidth={2} opacity={0.95} />
              <Rect x={wx + 14} y={LIMB_Y - limbW(l, wx) / 2 - 4} width={36} height={limbW(l, wx) + 8} fill="#EDE6D8" stroke={OUT} strokeWidth={2} opacity={0.95} />
            </G>
          )}
        </G>
      )}
      {c.kind === 'minor' && s.covered && <Rect x={wx - 34} y={LIMB_Y - 20} width={68} height={40} rx={10} fill="#E8C9A0" stroke={OUT} strokeWidth={2.5} />}
      {/* tourniquet placement guide */}
      {s.tqGhost !== null && <Ghost s={s} x={s.tqGhost} />}
      {s.tqs.map((q, i) => (
        <TqArt key={i} s={s} q={q} pulse={pulse} />
      ))}
    </G>
  );
}

function Ghost({ s, x }: { s: Sim; x: number }) {
  const w = limbW(s.cfg.limb, x);
  const bad = tqProblem(s, x);
  const ins = inchesAbove(s, x);
  const wx = s.cfg.wound;
  return (
    <G>
      {/* ruler from the wound toward the heart */}
      <Line x1={wx} y1={LIMB_Y + w / 2 + 40} x2={wx - 5 * PX_IN} y2={LIMB_Y + w / 2 + 40} stroke="#FFFFFF" strokeWidth={2} opacity={0.7} />
      {[0, 1, 2, 3, 4, 5].map((k) => (
        <G key={k}>
          <Line x1={wx - k * PX_IN} y1={LIMB_Y + w / 2 + 34} x2={wx - k * PX_IN} y2={LIMB_Y + w / 2 + 46} stroke="#FFFFFF" strokeWidth={2} opacity={0.7} />
          <SvgText x={wx - k * PX_IN} y={LIMB_Y + w / 2 + 62} fontSize={12} fontFamily={fonts.heavy} fill="#FFFFFF" opacity={0.8} textAnchor="middle">
            {k}
          </SvgText>
        </G>
      ))}
      <SvgText x={wx - 2.5 * PX_IN} y={LIMB_Y + w / 2 + 80} fontSize={12} fontFamily={fonts.heavy} fill={colors.textDim} textAnchor="middle">
        inches above wound
      </SvgText>
      <Rect x={x - 13} y={LIMB_Y - w / 2 - 8} width={26} height={w + 16} rx={5} fill={bad ? colors.red : colors.green} opacity={0.55} stroke={OUT} strokeWidth={2} />
      <Pill x={x} y={LIMB_Y - w / 2 - 26} text={ins > 0 ? `${ins.toFixed(1)} in` : 'below'} size={13} />
    </G>
  );
}

export function TqArt({ s, q, pulse }: { s: Sim; q: Tq; pulse: number }) {
  const l = s.cfg.limb;
  const w = limbW(l, q.x);
  const imp = s.cfg.improvised;
  const band = imp ? '#C9B79A' : '#22262B';
  const squeeze = Math.min(6, (q.tension * 0.4 + q.ang * 0.04) * 6);
  const wl = windlassAt(s, q);
  const sh = strapHandle(s, q);
  const tag = timeTag(s, q);
  const showStick = !imp || s.stickOn;
  return (
    <G>
      <Rect x={q.x - 13} y={LIMB_Y - w / 2 - 6 + squeeze} width={26} height={w + 12 - squeeze * 2} rx={5} fill={band} stroke={OUT} strokeWidth={2.5} />
      {!imp && <Rect x={q.x - 9} y={LIMB_Y - 6} width={18} height={12} rx={2} fill={colors.red} />}
      {/* strap tail */}
      {q.phase === 'placed' ? (
        <G>
          <Path d={`M${q.x},${LIMB_Y + w / 2} L${sh.x},${sh.y}`} stroke={band} strokeWidth={14} />
          <Rect x={sh.x - 16} y={sh.y - 10} width={32} height={24} rx={6} fill={imp ? '#A8957A' : colors.red} stroke={OUT} strokeWidth={2.5} />
          <Ring x={sh.x} y={sh.y + 2} r={22} pulse={pulse} />
          <Path d={`M${sh.x + 30},${sh.y - 10} l0,30 m-8,-8 l8,8 l8,-8`} stroke="#FFFFFF" strokeWidth={3} fill="none" opacity={0.6 + pulse * 0.3} />
        </G>
      ) : (
        <Path d={`M${q.x - 6},${LIMB_Y + w / 2 + 4} q6,14 0,26`} stroke={band} strokeWidth={10} fill="none" />
      )}
      {/* clip (commercial) */}
      {!imp && (
        <G>
          <Path d={`M${wl.x - 34},${wl.y + 8} l0,-14 l8,0`} stroke="#3A3F45" strokeWidth={5} fill="none" />
          <Path d={`M${wl.x + 34},${wl.y + 8} l0,-14 l-8,0`} stroke="#3A3F45" strokeWidth={5} fill="none" />
        </G>
      )}
      {imp && s.stickOn && (
        <Ellipse cx={wl.x} cy={wl.y + 6} rx={10} ry={6} fill="#A8957A" stroke={OUT} strokeWidth={2} />
      )}
      {/* windlass rod */}
      {showStick && q.phase !== 'placed' && (
        <G transform={`rotate(${(q.ang * 180) / Math.PI} ${wl.x} ${wl.y})`}>
          <Rect x={wl.x - 32} y={wl.y - 5} width={64} height={10} rx={5} fill={imp ? '#9A6A3A' : '#5A6168'} stroke={OUT} strokeWidth={2.5} />
          <Circle cx={wl.x + 26} cy={wl.y} r={3} fill="#FFFFFF" opacity={0.6} />
        </G>
      )}
      {q.phase === 'twisting' && s.held?.kind !== 'windlass' && <Ring x={wl.x} y={wl.y} r={36} pulse={pulse} />}
      {q.phase === 'strapped' && s.held?.kind !== 'windlass' && showStick && <Ring x={wl.x} y={wl.y} r={36} pulse={pulse} />}
      {q.phase !== 'placed' && showStick && (
        <Pill x={wl.x - 60} y={wl.y - 18} text={`${(q.ang / (Math.PI * 2)).toFixed(1)} turns`} size={12} />
      )}
      {/* time tag */}
      {q === s.tqs[0] && q.phase === 'locked' && (
        <G>
          <Rect x={tag.x - 34} y={tag.y - 14} width={68} height={28} rx={5} fill="#F2EEE8" stroke={OUT} strokeWidth={2.5} />
          <SvgText x={tag.x} y={tag.y + 5} fontSize={13} fontFamily={fonts.heavy} fill={s.timed ? colors.red : '#6B7885'} textAnchor="middle">
            {s.timed ? `TQ ${s.timed}` : 'TIME: __'}
          </SvgText>
          {!s.timed && s.step === 'time' && <Ring x={tag.x} y={tag.y} r={38} pulse={pulse} />}
        </G>
      )}
    </G>
  );
}

function mix(a: string, b: string, k: number) {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (sh: number) => Math.round(((pa >> sh) & 255) + ((((pb >> sh) & 255) - ((pa >> sh) & 255)) * Math.max(0, Math.min(1, k))));
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
}

const ITEM_LABEL: Record<ItemId, string> = {
  gloves: 'GLOVES',
  shears: 'SHEARS',
  gauze: 'GAUZE',
  tq: 'TOURNIQUET',
  marker: 'MARKER',
  water: 'WATER',
  bandage: 'BANDAGE',
  roll: 'ROLL GAUZE',
  cloth: 'WIDE CLOTH',
  stick: 'STICK',
  cord: 'SHOELACE',
};

export function ItemIcon({ id, x, y, s = 1 }: { id: ItemId; x: number; y: number; s?: number }) {
  let body;
  switch (id) {
    case 'gloves':
      body = <Path d="M-14,16 L-14,-4 L-12,-16 L-8,-16 L-7,-6 L-5,-20 L-1,-20 L0,-6 L2,-19 L6,-19 L6,-5 L9,-14 L13,-13 L12,4 L10,16 Z" fill="#5A9BE0" stroke={OUT} strokeWidth={2.5} strokeLinejoin="round" />;
      break;
    case 'shears':
      body = (
        <G>
          <Path d="M-18,-12 L12,8 M-18,12 L12,-8" stroke="#B8C2CC" strokeWidth={5} strokeLinecap="round" />
          <Circle cx={14} cy={-10} r={7} fill="none" stroke={colors.red} strokeWidth={4} />
          <Circle cx={14} cy={10} r={7} fill="none" stroke={colors.red} strokeWidth={4} />
        </G>
      );
      break;
    case 'gauze':
      body = (
        <G>
          <Rect x={-20} y={-14} width={40} height={28} rx={5} fill="#F4F1EA" stroke={OUT} strokeWidth={2.5} />
          <Path d="M-14,-6 h28 M-14,2 h28" stroke="#C9C2B8" strokeWidth={2} />
        </G>
      );
      break;
    case 'tq':
      body = (
        <G>
          <Ellipse cx={0} cy={0} rx={20} ry={14} fill="none" stroke="#22262B" strokeWidth={8} />
          <Rect x={-14} y={-20} width={28} height={8} rx={4} fill="#5A6168" stroke={OUT} strokeWidth={2} />
          <Rect x={10} y={4} width={12} height={10} rx={2} fill={colors.red} stroke={OUT} strokeWidth={1.5} />
        </G>
      );
      break;
    case 'marker':
      body = (
        <G>
          <Rect x={-22} y={-6} width={36} height={12} rx={5} fill="#22262B" stroke={OUT} strokeWidth={2} transform="rotate(-30)" />
          <Path d="M14,-12 l8,-4 l-3,8 Z" fill={colors.red} stroke={OUT} strokeWidth={1.5} />
        </G>
      );
      break;
    case 'water':
      body = (
        <G>
          <Rect x={-10} y={-16} width={20} height={34} rx={6} fill="#8FD0FF" stroke={OUT} strokeWidth={2.5} />
          <Rect x={-5} y={-22} width={10} height={8} rx={2} fill="#3A9EE8" stroke={OUT} strokeWidth={2} />
        </G>
      );
      break;
    case 'bandage':
      body = (
        <G>
          <Rect x={-22} y={-9} width={44} height={18} rx={9} fill="#E8C9A0" stroke={OUT} strokeWidth={2.5} />
          <Rect x={-8} y={-6} width={16} height={12} rx={3} fill="#F4F1EA" />
        </G>
      );
      break;
    case 'roll':
      body = (
        <G>
          <Rect x={-12} y={-18} width={24} height={36} rx={10} fill="#F4F1EA" stroke={OUT} strokeWidth={2.5} />
          <Path d="M-8,-8 h16 M-8,0 h16 M-8,8 h16" stroke="#C9C2B8" strokeWidth={2} />
        </G>
      );
      break;
    case 'cloth':
      body = <Path d="M-22,-10 L22,-14 L20,12 L-20,14 Z" fill="#C9B79A" stroke={OUT} strokeWidth={2.5} strokeLinejoin="round" />;
      break;
    case 'stick':
      body = <Path d="M-22,10 L22,-10" stroke="#9A6A3A" strokeWidth={8} strokeLinecap="round" />;
      break;
    case 'cord':
      body = <Path d="M-20,8 C-10,-16 0,16 10,-8 S20,4 22,-6" stroke="#E9EEF2" strokeWidth={3} fill="none" />;
      break;
  }
  return <G transform={`translate(${x} ${y}) scale(${s})`}>{body}</G>;
}

export function KitTray({ items, held, activeId, pulse }: { items: KitItem[]; held: ItemId | null; activeId: ItemId | null; pulse: number }) {
  return (
    <G>
      <Rect x={-400} y={TRAY_Y - 48} width={VBW + 800} height={400} fill="#1B2229" />
      <Line x1={-400} y1={TRAY_Y - 48} x2={VBW + 400} y2={TRAY_Y - 48} stroke="#2E3944" strokeWidth={3} />
      {items.map((it) => (
        <G key={it.id} opacity={it.used ? 0.25 : 1}>
          <Rect x={it.home.x - 32} y={it.home.y - 30} width={64} height={54} rx={10} fill="#232C35" stroke="#2E3944" strokeWidth={2} />
          <SvgText x={it.home.x} y={it.home.y + 42} fontSize={11} fontFamily={fonts.heavy} fill={colors.textDim} textAnchor="middle">
            {ITEM_LABEL[it.id]}
          </SvgText>
          {activeId === it.id && !it.used && held !== it.id && <Ring x={it.home.x} y={it.home.y - 3} r={32} pulse={pulse} />}
        </G>
      ))}
      {items.map((it) => (it.used && it.id !== 'gloves' ? null : <ItemIcon key={`i${it.id}`} id={it.id} x={it.x} y={it.y - 3} s={held === it.id ? 1.25 : 1} />))}
    </G>
  );
}

export function BloodMeter({ lost, x = 110, y = 22, w = 270 }: { lost: number; x?: number; y?: number; w?: number }) {
  return (
    <G>
      <SvgText x={x} y={y - 6} fontSize={12} fontFamily={fonts.heavy} fill={colors.textDim}>
        BLOOD LOST
      </SvgText>
      <Rect x={x} y={y} width={w} height={16} rx={8} fill="#1B2229" stroke={OUT} strokeWidth={2} />
      <Rect x={x + 2} y={y + 2} width={Math.max(0, (w - 4) * lost)} height={12} rx={6} fill={lost > 0.66 ? colors.red : lost > 0.33 ? colors.orange : colors.gold} />
      <Line x1={x + w * 0.33} y1={y} x2={x + w * 0.33} y2={y + 16} stroke={OUT} strokeWidth={2} />
      <Line x1={x + w * 0.66} y1={y} x2={x + w * 0.66} y2={y + 16} stroke={OUT} strokeWidth={2} />
      {lost > 0.66 && <SvgText x={x + w} y={y - 6} fontSize={12} fontFamily={fonts.heavy} fill={colors.red} textAnchor="end">SHOCK</SvgText>}
    </G>
  );
}

export function FaceBadge({ lost, pain, x = 50, y = 46 }: { lost: number; pain: number; x?: number; y?: number }) {
  const skin = mix(SKIN, '#C9C2B8', lost);
  return (
    <G>
      <Circle cx={x} cy={y} r={28} fill={skin} stroke={OUT} strokeWidth={3} />
      <Path d={`M${x - 26},${y - 6} Q${x - 22},${y - 32} ${x},${y - 30} Q${x + 22},${y - 32} ${x + 26},${y - 6} Q${x},${y - 18} ${x - 26},${y - 6} Z`} fill="#4A3222" stroke={OUT} strokeWidth={2} />
      <Path d={pain > 0.4 ? `M${x - 12},${y} l6,-3 M${x + 12},${y} l-6,-3` : `M${x - 12},${y} h6 M${x + 6},${y} h6`} stroke={OUT} strokeWidth={2.5} strokeLinecap="round" />
      <Path d={pain > 0.4 ? `M${x - 9},${y + 14} q9,-8 18,0` : `M${x - 7},${y + 13} h14`} stroke={OUT} strokeWidth={2.5} fill="none" strokeLinecap="round" />
      {pain > 0.6 && <Pill x={x + 86} y={y + 4} text="ARGH! TOO TIGHT!" color={OUT} bg={colors.gold} size={12} />}
    </G>
  );
}

// ---------- nosebleed ----------

export function NoseScene({ s, pulse }: { s: Sim; pulse: number }) {
  const r = headRot(s);
  const soft = noseSoft(s);
  const nostril = rot({ x: 262, y: 296 }, NECK, r);
  const pinching = s.held?.kind === 'pinch';
  const t = s.t;
  const back = s.lean < 0;
  return (
    <G>
      <Rect x={-400} y={-400} width={1200} height={1400} fill="#2B3440" />
      <Rect x={-400} y={520} width={1200} height={600} fill="#3A3026" />
      {/* body seated */}
      <Path d={`M60,640 L70,470 Q90,420 ${NECK.x},${NECK.y} Q210,430 240,480 L260,640 Z`} fill="#C24A3A" stroke={OUT} strokeWidth={3} />
      <G transform={`rotate(${r} ${NECK.x} ${NECK.y})`}>
        <Path d={`M${NECK.x - 26},${NECK.y + 10} L${NECK.x - 18},${NECK.y - 70} L${NECK.x + 30},${NECK.y - 70} L${NECK.x + 34},${NECK.y + 10} Z`} fill={SKIN} stroke={OUT} strokeWidth={3} />
        <Circle cx={196} cy={270} r={82} fill={SKIN} stroke={OUT} strokeWidth={3} />
        <Path d="M114,262 Q110,180 190,186 Q250,190 262,230 Q220,214 170,222 Q130,232 128,290 Z" fill="#4A3222" stroke={OUT} strokeWidth={3} />
        <Ellipse cx={170} cy={278} rx={14} ry={20} fill={SKIN_D} stroke={OUT} strokeWidth={2.5} />
        {/* face profile: brow, nose bridge (bone) and soft tip */}
        <Path d="M262,232 Q276,240 270,252 L252,248 Z" fill={SKIN} />
        <Path d="M266,244 L282,286 Q284,298 270,300 L262,298" fill={SKIN} stroke={OUT} strokeWidth={3} strokeLinejoin="round" />
        <Path d="M250,250 L264,252" stroke={SKIN_D} strokeWidth={2.5} />
        <Circle cx={236} cy={250} r={4} fill={OUT} />
        <Path d="M252,320 q8,4 14,0" stroke="#8A3A30" strokeWidth={3} fill="none" />
        <Path d="M262,338 Q268,350 254,356" stroke={OUT} strokeWidth={3} fill="none" />
      </G>
      {/* labels for the nose parts */}
      <Pill x={noseSoftLabel(s).x} y={noseSoftLabel(s).y} text="SOFT PART" size={12} />
      {/* blood */}
      {!s.stopped && !pinching && (
        <G>
          {back ? (
            <Path d={`M${nostril.x - 6},${nostril.y} q-20,20 -50,40`} stroke={colors.red} strokeWidth={5} fill="none" />
          ) : (
            [0, 1, 2].map((k) => {
              const ph = (t * 1.6 + k / 3) % 1;
              return <Circle key={k} cx={nostril.x - 2} cy={nostril.y + ph * 140} r={4} fill={BLOOD} opacity={1 - ph * 0.5} />;
            })
          )}
        </G>
      )}
      {/* hand pinching */}
      {pinching && (
        <G>
          <Path d={`M${soft.x + 70},${soft.y + 120} Q${soft.x + 40},${soft.y + 40} ${soft.x + 4},${soft.y + 4}`} stroke={OUT} strokeWidth={26} strokeLinecap="round" fill="none" />
          <Path d={`M${soft.x + 70},${soft.y + 120} Q${soft.x + 40},${soft.y + 40} ${soft.x + 4},${soft.y + 4}`} stroke="#F0C8A0" strokeWidth={21} strokeLinecap="round" fill="none" />
          <Circle cx={soft.x} cy={soft.y} r={9} fill="#F0C8A0" stroke={OUT} strokeWidth={2.5} />
        </G>
      )}
      {s.step === 'lean' && s.held?.kind !== 'head' && (
        <G>
          <Ring x={200} y={270} r={50} pulse={pulse} />
          <Path d="M300,180 q40,20 50,70 m-14,-6 l14,6 l6,-14" stroke="#FFFFFF" strokeWidth={4} fill="none" opacity={0.6 + pulse * 0.3} strokeLinecap="round" />
        </G>
      )}
      {s.step === 'pinch' && !pinching && <Ring x={soft.x} y={soft.y} r={18} pulse={pulse} />}
      {s.step === 'pinch' && <PinchClock m={s.pinchT} />}
      {/* bowl */}
      <Path d="M210,540 L330,540 L316,580 L224,580 Z" fill="#B8C2CC" stroke={OUT} strokeWidth={3} />
    </G>
  );
}

function noseSoftLabel(s: Sim): Pt {
  const p = noseSoft(s);
  return { x: Math.min(350, p.x + 64), y: p.y - 10 };
}

function PinchClock({ m }: { m: number }) {
  const k = Math.min(1, m / 10);
  const a = -Math.PI / 2 + k * Math.PI * 2;
  return (
    <G>
      <Circle cx={330} cy={80} r={40} fill="#1B2229" stroke={OUT} strokeWidth={3} />
      {k > 0 && k < 1 && <Path d={`M330,44 A36,36 0 ${k > 0.5 ? 1 : 0} 1 ${330 + Math.cos(a) * 36},${80 + Math.sin(a) * 36}`} stroke={colors.green} strokeWidth={7} fill="none" />}
      <SvgText x={330} y={86} fontSize={20} fontFamily={fonts.brand} fill={colors.text} textAnchor="middle">
        {`${Math.floor(m)}m`}
      </SvgText>
      <Pill x={330} y={136} text="HOLD 10 MIN" size={12} />
    </G>
  );
}
