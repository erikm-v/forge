import { memo } from 'react';
import { Circle, Defs, Ellipse, G, Line, Mask, Path, RadialGradient, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import type { Pt } from '../shared/scene';
import {
  BOULDERS,
  CLEARING,
  CREEK,
  DEADFALL,
  ITEMS,
  MAP_H,
  RIDGE_Y,
  SLOT_Y,
  START,
  TRACK,
  TRAIL,
  TRAILHEAD,
  TRAY_Y,
  VBW,
  darkness,
  distToPath,
  fmtClock,
  inClearing,
  searchR,
  slotX,
  sunUp,
  trayOpen,
  type ItemId,
  type Sim,
} from './lostSim';

export const OUT = '#0C1014';
const BIG = 900;
const smooth = (pts: Pt[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join(' ');

function Pill({ x, y, text, color = colors.text, size = 14, anchor = 'start', bg = 'rgba(12,16,20,0.88)' }: { x: number; y: number; text: string; color?: string; size?: number; anchor?: 'start' | 'middle' | 'end'; bg?: string }) {
  const w = text.length * size * 0.6 + 14;
  const h = size + 9;
  const x0 = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
  return (
    <G>
      <Rect x={x0} y={y - h / 2} width={w} height={h} rx={h / 2} fill={bg} stroke={OUT} strokeWidth={1.5} />
      <SvgText x={x0 + w / 2} y={y + size * 0.36} fontSize={size} fontFamily={fonts.heavy} fontWeight="800" fill={color} textAnchor="middle">
        {text}
      </SvgText>
    </G>
  );
}

/* deterministic forest: canopies everywhere except the clearing, creek and trail corridors */
const TREES: { x: number; y: number; r: number; c: number }[] = (() => {
  const out: { x: number; y: number; r: number; c: number }[] = [];
  let seed = 7;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let y = 8; y < MAP_H; y += 22) {
    for (let x = 6 + ((y / 22) % 2) * 11; x < VBW; x += 22) {
      const p = { x: x + (rnd() - 0.5) * 10, y: y + (rnd() - 0.5) * 10 };
      if (inClearing(p, 8)) continue;
      if (p.y > 330 && distToPath(p, CREEK) < 16) continue;
      if (distToPath(p, TRAIL) < 12) continue;
      if (p.y < RIDGE_Y - 10 && rnd() < 0.6) continue;
      if (BOULDERS.some((b) => Math.hypot(b.x - p.x, b.y - p.y) < 16)) continue;
      out.push({ x: p.x, y: p.y, r: 10 + rnd() * 5, c: Math.floor(rnd() * 3) });
    }
  }
  return out;
})();
const TREE_FILL = ['#24492A', '#2C5530', '#1F4026'];

export const Terrain = memo(function Terrain() {
  return (
    <G>
      <Rect x={-BIG} y={-BIG} width={VBW + BIG * 2} height={BIG + MAP_H} fill="#3D5A33" />
      {/* contour hints: ridge to the north, drainage cutting south */}
      {[0, 1, 2, 3].map((i) => (
        <Path key={`ct${i}`} d={`M-20 ${30 + i * 26} Q120 ${12 + i * 30} 220 ${36 + i * 24} T420 ${24 + i * 28}`} stroke="#6A5A3A" strokeWidth={1.2} fill="none" opacity={0.6} />
      ))}
      {[0, 1, 2].map((i) => (
        <Path key={`cd${i}`} d={`M${196 - i * 16} ${330 + i * 8} Q${214 - i * 22} ${400} ${150 - i * 20} ${470 - i * 6} M${272 + i * 14} ${330 + i * 8} Q${284 + i * 16} ${410} ${210 + i * 10} ${482}`} stroke="#6A5A3A" strokeWidth={1.2} fill="none" opacity={0.55} />
      ))}
      {/* ridge rock */}
      <Path d={`M-40 -40 L440 -40 L440 ${RIDGE_Y - 18} Q300 ${RIDGE_Y + 4} 200 ${RIDGE_Y - 10} Q100 ${RIDGE_Y - 22} -40 ${RIDGE_Y} Z`} fill="#6B6A60" opacity={0.85} />
      {/* clearing */}
      <Ellipse cx={CLEARING.x} cy={CLEARING.y} rx={CLEARING.rx + 6} ry={CLEARING.ry + 6} fill="#7E9A4C" />
      <Ellipse cx={CLEARING.x + 6} cy={CLEARING.y + 4} rx={CLEARING.rx - 14} ry={CLEARING.ry - 12} fill="#8CA857" />
      {/* drainage + creek */}
      <Path d={smooth(CREEK)} stroke="#2A3A26" strokeWidth={44} fill="none" strokeLinecap="round" opacity={0.6} />
      <Path d={smooth(CREEK)} stroke="#3B7DB5" strokeWidth={5} fill="none" strokeLinecap="round" />
      {/* trail */}
      <Path d={smooth(TRAIL)} stroke="#B49468" strokeWidth={6} fill="none" strokeDasharray="10 6" strokeLinecap="round" />
      <Rect x={TRAILHEAD.x - 16} y={TRAILHEAD.y - 12} width={32} height={20} rx={3} fill="#8A5A2B" stroke={OUT} strokeWidth={2} />
      {TREES.map((t, i) => (
        <G key={i}>
          <Circle cx={t.x + 3} cy={t.y + 4} r={t.r} fill="#1A2A18" opacity={0.6} />
          <Circle cx={t.x} cy={t.y} r={t.r} fill={TREE_FILL[t.c]} stroke="#12221A" strokeWidth={1.5} />
          <Circle cx={t.x - t.r * 0.3} cy={t.y - t.r * 0.3} r={t.r * 0.45} fill="#3A6B3A" opacity={0.8} />
        </G>
      ))}
      {BOULDERS.map((b, i) => (
        <G key={`b${i}`}>
          <Ellipse cx={b.x + 3} cy={b.y + 4} rx={15} ry={12} fill="#1A2A18" opacity={0.6} />
          <Ellipse cx={b.x} cy={b.y} rx={15} ry={12} fill="#8C8F92" stroke={OUT} strokeWidth={2.5} />
          <Ellipse cx={b.x - 4} cy={b.y - 4} rx={6} ry={4} fill="#B4B7BA" />
        </G>
      ))}
      {DEADFALL.map((d, i) => (
        <G key={`d${i}`}>
          {[-14, 0, 14].map((a, k) => (
            <Line key={k} x1={d.x - 16} y1={d.y + a * 0.3 - 4 + k * 4} x2={d.x + 16} y2={d.y - a * 0.3 - 4 + k * 4} stroke="#6B4524" strokeWidth={5} strokeLinecap="round" />
          ))}
        </G>
      ))}
    </G>
  );
});

export function Hiker({ p, t, panic, sit }: { p: Pt; t: number; panic: number; sit: boolean }) {
  const shake = panic > 0.1 ? Math.sin(t * 40) * 2 * panic : 0;
  return (
    <G transform={`translate(${p.x + shake} ${p.y})`}>
      <Ellipse cx={2} cy={5} rx={12} ry={8} fill="#111" opacity={0.4} />
      <Circle cx={0} cy={0} r={sit ? 12 : 10} fill={colors.orange} stroke={OUT} strokeWidth={2.5} />
      <Rect x={-7} y={2} width={14} height={8} rx={3} fill="#3A5A8A" stroke={OUT} strokeWidth={1.5} />
      <Circle cx={0} cy={-2} r={5.5} fill="#F2D2B0" stroke={OUT} strokeWidth={1.5} />
    </G>
  );
}

function FireLay({ p, lit, t, smoke }: { p: Pt; lit: boolean; t: number; smoke: boolean }) {
  return (
    <G>
      <Circle cx={p.x} cy={p.y} r={10} fill="#4A3A2A" stroke="#2A2018" strokeWidth={2} />
      {[0, 60, 120].map((a) => {
        const r = (a * Math.PI) / 180;
        return <Line key={a} x1={p.x - Math.cos(r) * 9} y1={p.y - Math.sin(r) * 9} x2={p.x + Math.cos(r) * 9} y2={p.y + Math.sin(r) * 9} stroke="#7A5230" strokeWidth={3} strokeLinecap="round" />;
      })}
      {lit && (
        <G>
          <Circle cx={p.x} cy={p.y} r={7 + Math.sin(t * 14) * 1.5} fill={colors.orange} />
          <Circle cx={p.x} cy={p.y} r={3.5} fill={colors.gold} />
          {smoke &&
            [0, 1, 2, 3].map((k) => {
              const ph = (t * 0.6 + k / 4) % 1;
              return <Circle key={k} cx={p.x + ph * 26 + Math.sin(t + k) * 3} cy={p.y - ph * 40} r={6 + ph * 12} fill="#E8ECEF" opacity={(1 - ph) * 0.6} />;
            })}
        </G>
      )}
    </G>
  );
}

export function Chopper({ x, y, t, spotted }: { x: number; y: number; t: number; spotted: boolean }) {
  const a = t * 30;
  return (
    <G>
      <Ellipse cx={x + 22} cy={y + 30} rx={22} ry={9} fill="#000" opacity={0.25} />
      <G transform={`translate(${x} ${y})`}>
        <Rect x={10} y={-3} width={34} height={6} rx={3} fill="#C9302C" stroke={OUT} strokeWidth={2} />
        <Ellipse cx={0} cy={0} rx={16} ry={10} fill="#D8DEE4" stroke={OUT} strokeWidth={2.5} />
        <Ellipse cx={-7} cy={0} rx={6} ry={6} fill="#6FB6E8" stroke={OUT} strokeWidth={1.5} />
        <G transform={`rotate(${a % 360})`}>
          <Line x1={-30} y1={0} x2={30} y2={0} stroke="#1B2229" strokeWidth={3} strokeLinecap="round" />
          <Line x1={0} y1={-30} x2={0} y2={30} stroke="#1B2229" strokeWidth={3} strokeLinecap="round" />
        </G>
        <Circle cx={0} cy={0} r={3} fill={OUT} />
      </G>
      {spotted && <Circle cx={x} cy={y} r={34} fill="none" stroke={colors.green} strokeWidth={3} />}
    </G>
  );
}

function ItemIcon({ id, x, y, s = 1 }: { id: ItemId; x: number; y: number; s?: number }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${s})`}>
      {id === 'jacket' && (
        <Path d="M-14 -12 L-6 -15 L0 -10 L6 -15 L14 -12 L18 6 L11 6 L11 14 L-11 14 L-11 6 L-18 6 Z" fill="#FF6A00" stroke={OUT} strokeWidth={2} strokeLinejoin="round" />
      )}
      {id === 'logs' && (
        <G>
          <Line x1={-15} y1={10} x2={15} y2={-10} stroke="#7A5230" strokeWidth={7} strokeLinecap="round" />
          <Line x1={-15} y1={-10} x2={15} y2={10} stroke="#93653C" strokeWidth={7} strokeLinecap="round" />
        </G>
      )}
      {id === 'fire' && (
        <G>
          <Path d="M0 -15 Q12 -2 6 10 Q0 14 -6 10 Q-12 -2 0 -15 Z" fill={colors.orange} stroke={OUT} strokeWidth={2} />
          <Path d="M0 -4 Q5 3 2 9 L-2 9 Q-5 3 0 -4 Z" fill={colors.gold} />
          <Line x1={-12} y1={13} x2={12} y2={13} stroke="#7A5230" strokeWidth={4} strokeLinecap="round" />
        </G>
      )}
      {id === 'whistle' && (
        <G>
          <Rect x={-14} y={-6} width={20} height={12} rx={6} fill={colors.gold} stroke={OUT} strokeWidth={2} />
          <Rect x={4} y={-6} width={10} height={6} rx={2} fill={colors.gold} stroke={OUT} strokeWidth={2} />
          <Circle cx={-6} cy={0} r={2.5} fill={OUT} />
        </G>
      )}
      {id === 'mirror' && (
        <G>
          <Rect x={-12} y={-12} width={24} height={24} rx={4} fill="#9FD3F2" stroke={OUT} strokeWidth={2} />
          <Circle cx={0} cy={0} r={3} fill={OUT} />
          <Path d="M-8 -8 L-2 -8 M-8 -8 L-8 -2" stroke="#FFFFFF" strokeWidth={2} />
        </G>
      )}
      {id === 'phone' && (
        <G>
          <Rect x={-9} y={-15} width={18} height={30} rx={4} fill="#22282E" stroke={OUT} strokeWidth={2} />
          <Rect x={-6} y={-11} width={12} height={20} rx={1} fill="#4AA3E0" />
        </G>
      )}
    </G>
  );
}

const ITEM_LABEL: Record<ItemId, string> = { jacket: 'Jacket', logs: 'Logs', fire: 'Fire', whistle: 'Whistle', mirror: 'Mirror', phone: 'Phone' };

export function LostScene({ s, pulse }: { s: Sim; pulse: number }) {
  const t = s.t;
  const h = s.held;
  const dark = darkness(s);
  const sightNow = s.sight * (1 - dark * 0.45);
  const lit = s.fires.filter((f) => f.lit);
  const chips: [string, boolean][] = s.stage === 'signal' && s.guides ? s.tasks.map((k) => [{ clearing: 'Get to the clearing', jacket: 'Bright jacket out', sign: s.v?.needX ? 'Ground X' : 'Ground V or X', fires: '3 signal fires', phone: 'Text 911 + airplane' }[k], s.done[k]] as [string, boolean]) : [];
  const flash = h?.kind === 'mirror' ? h.p : null;
  return (
    <G>
      <Defs>
        <Mask id="fogMask" x={-BIG} y={-BIG} width={VBW + BIG * 2} height={MAP_H + BIG * 2} maskUnits="userSpaceOnUse">
          <Rect x={-BIG} y={-BIG} width={VBW + BIG * 2} height={MAP_H + BIG * 2} fill="#FFFFFF" />
          {s.reveal.map((r, i) => (
            <Circle key={i} cx={r.x} cy={r.y} r={r.r} fill="#6A6A6A" />
          ))}
          <Circle cx={s.me.x} cy={s.me.y} r={sightNow * 1.15} fill="#3A3A3A" />
          <Circle cx={s.me.x} cy={s.me.y} r={sightNow} fill="#000000" />
          {lit.map((f, i) => (
            <Circle key={`fl${i}`} cx={f.p.x} cy={f.p.y} r={40} fill="#000000" />
          ))}
        </Mask>
        <RadialGradient id="flashGlow" cx="0.5" cy="0.5" r="0.5">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity={1} />
          <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Terrain />
      {/* bootprints back to the trail */}
      {s.noPlan &&
        TRACK.slice(0, -1).map((a, i) => {
          const b = TRACK[i + 1];
          const n = Math.floor(Math.hypot(b.x - a.x, b.y - a.y) / 12);
          return Array.from({ length: n }, (_, k) => {
            const x = a.x + ((b.x - a.x) * k) / n;
            const y = a.y + ((b.y - a.y) * k) / n + (k % 2 ? 3 : -3);
            return <Ellipse key={`${i}-${k}`} cx={x} cy={y} rx={2.6} ry={1.6} fill="#2A1E12" opacity={0.85} />;
          });
        })}
      {/* search area (guides) */}
      {!s.noPlan && s.guides && s.stage !== 'stop' && s.stage !== 'think' && (
        <Circle cx={START.x} cy={START.y} r={searchR} fill="none" stroke="#FFFFFF" strokeWidth={1.5} strokeDasharray="4 8" opacity={0.25} />
      )}
      {s.jacket && (
        <G>
          <ItemIcon id="jacket" x={s.jacket.x} y={s.jacket.y} s={1.1} />
        </G>
      )}
      {s.logs.map(([a, b], i) => (
        <G key={`lg${i}`}>
          <Line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={OUT} strokeWidth={9} strokeLinecap="round" />
          <Line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#93653C" strokeWidth={6} strokeLinecap="round" />
        </G>
      ))}
      {h?.kind === 'log' && <Line x1={h.a.x} y1={h.a.y} x2={h.b.x} y2={h.b.y} stroke="#C9A06A" strokeWidth={6} strokeLinecap="round" strokeDasharray="8 5" />}
      {s.fires.map((f, i) => (
        <FireLay key={`f${i}`} p={f.p} lit={f.lit} t={t + i} smoke={sunUp(s)} />
      ))}
      {s.site && (
        <G>
          {Array.from({ length: s.branches }, (_, i) => (
            <Line key={i} x1={s.site!.x - 18 + i * 4} y1={s.site!.y + 10} x2={s.site!.x + 2 + i * 6} y2={s.site!.y - 14} stroke="#6B4524" strokeWidth={5} strokeLinecap="round" />
          ))}
          {s.branches >= 3 && <Path d={`M${s.site.x - 20} ${s.site.y + 12} L${s.site.x + 4} ${s.site.y - 16} L${s.site.x + 20} ${s.site.y + 12} Z`} fill="#3A5A2A" stroke={OUT} strokeWidth={2} opacity={0.9} />}
        </G>
      )}
      {/* look cone */}
      {s.stage === 'observe' && s.lookAng !== null && (
        <Path
          d={`M${s.me.x} ${s.me.y} L${s.me.x + Math.sin(s.lookAng - 0.35) * 150} ${s.me.y - Math.cos(s.lookAng - 0.35) * 150} L${s.me.x + Math.sin(s.lookAng + 0.35) * 150} ${s.me.y - Math.cos(s.lookAng + 0.35) * 150} Z`}
          fill="#FFF6C8"
          opacity={0.22}
        />
      )}
      {s.searchers && (
        <G>
          {[0, 1].map((k) => (
            <G key={k}>
              <Circle cx={s.searchers!.p.x + k * 16} cy={s.searchers!.p.y + k * 10} r={9} fill="#FF3B30" stroke={OUT} strokeWidth={2} />
              <Circle cx={s.searchers!.p.x + k * 16} cy={s.searchers!.p.y + k * 10} r={4} fill="#F2D2B0" />
            </G>
          ))}
        </G>
      )}
      {/* fog of war */}
      <Rect x={-BIG} y={-BIG} width={VBW + BIG * 2} height={MAP_H + BIG} fill="#0B1013" mask="url(#fogMask)" opacity={0.94} />
      {dark > 0 && <Rect x={-BIG} y={-BIG} width={VBW + BIG * 2} height={MAP_H + BIG} fill="#050A1A" opacity={dark * 0.45} />}
      {!!s.v?.wind &&
        [0, 1, 2, 3, 4, 5].map((k) => {
          const ph = (t * 0.9 + k / 6) % 1;
          const x = -40 + ((k * 83) % 380) + ph * 160;
          const y = 40 + ((k * 131) % 380) + ph * 120;
          return <Path key={`w${k}`} d={`M${x} ${y} q20 6 40 22`} stroke="#E9EEF2" strokeWidth={2.5} fill="none" strokeLinecap="round" opacity={(1 - Math.abs(ph - 0.5) * 2) * 0.7} />;
        })}
      <Hiker p={s.me} t={t} panic={s.stage === 'stop' ? s.panic : 0} sit={s.stage === 'stop' || s.stage === 'think'} />
      {s.stage === 'stop' && (
        <G>
          <Circle cx={s.me.x} cy={s.me.y} r={24} fill="none" stroke="#3C4A57" strokeWidth={5} />
          <Path
            d={(() => {
              const k = Math.min(0.999, s.breathe);
              const a = k * Math.PI * 2;
              return `M${s.me.x} ${s.me.y - 24} A24 24 0 ${k > 0.5 ? 1 : 0} 1 ${s.me.x + Math.sin(a) * 24} ${s.me.y - Math.cos(a) * 24}`;
            })()}
            stroke={colors.green}
            strokeWidth={5}
            fill="none"
            strokeLinecap="round"
          />
          {s.guides && <Circle cx={s.me.x} cy={s.me.y} r={34 + pulse * 6} fill="none" stroke="#FFFFFF" strokeWidth={2} strokeDasharray="5 5" opacity={0.6} />}
        </G>
      )}
      {/* whistle rings */}
      {h?.kind === 'whistle' &&
        [0, 1, 2].map((k) => {
          const ph = ((t - h.t0) * 1.6 + k / 3) % 1;
          return <Circle key={k} cx={s.me.x} cy={s.me.y} r={14 + ph * 70} fill="none" stroke={colors.gold} strokeWidth={3} opacity={1 - ph} />;
        })}
      {/* searchers calling from the trail */}
      {s.stage === 'rescue' && s.calls > 0 && !s.searchers && t - s.callT < 1.8 && (
        <G>
          {[0, 1].map((k) => {
            const ph = ((t - s.callT) * 0.8 + k * 0.4) % 1;
            return <Path key={k} d={`M${384 - ph * 60} ${s.me.y - 30 - ph * 20} q-${16 + ph * 20} ${30 + ph * 20} 0 ${60 + ph * 40}`} stroke="#FFFFFF" strokeWidth={3} fill="none" opacity={1 - ph} />;
          })}
          <Pill x={392} y={s.me.y - 46} text={'"HELLO?"'} anchor="end" color={colors.gold} />
        </G>
      )}
      {s.chopper && <Chopper x={s.chopper.x} y={s.chopper.y} t={t} spotted={s.chopper.spotted} />}
      {flash && (
        <G>
          <Line x1={s.me.x} y1={s.me.y} x2={flash.x} y2={flash.y} stroke="#FFFFFF" strokeWidth={2} opacity={0.45} />
          <Circle cx={flash.x} cy={flash.y} r={22} fill="url(#flashGlow)" />
          <Circle cx={flash.x} cy={flash.y} r={5} fill="#FFFFFF" />
        </G>
      )}
      {h?.kind === 'branch' && <Line x1={h.p.x - 16} y1={h.p.y + 6} x2={h.p.x + 16} y2={h.p.y - 6} stroke="#6B4524" strokeWidth={6} strokeLinecap="round" />}
      {h?.kind === 'item' && <ItemIcon id={h.id} x={h.p.x} y={h.p.y - 10} s={1.2} />}
      {/* trip plan note */}
      {s.stage === 'think' && !s.planRead && (
        <G>
          <Rect x={60} y={150} width={280} height={180} rx={10} fill="#F4ECD8" stroke={OUT} strokeWidth={3} transform="rotate(-2 200 240)" />
          <SvgText x={200} y={186} fontSize={18} fontFamily={fonts.black} fill="#3A2A18" textAnchor="middle">
            {s.noPlan ? 'TRIP PLAN: none' : 'TRIP PLAN (left with Sam)'}
          </SvgText>
          {(s.noPlan
            ? ['You told nobody your route.', 'Nobody will raise the alarm.', 'You left the trail ~15 min ago,', 'walking west from it.']
            : ['Route: Ridge Loop trail', 'Back by: 6:00 pm', 'Late? Sam calls 911', 'You: left the trail ~15 min ago']
          ).map((l, i) => (
            <SvgText key={i} x={84} y={220 + i * 24} fontSize={15} fontFamily={fonts.bold} fill="#3A2A18">
              {l}
            </SvgText>
          ))}
          <Pill x={200} y={316} text="Tap to read on" anchor="middle" color={colors.gold} />
        </G>
      )}
      {/* HUD */}
      <Pill x={10} y={20} text={`${fmtClock(s.min)} · dark ${fmtClock(s.darkMin)}`} color={s.darkMin - s.min < 25 ? colors.red : colors.text} />
      {chips.map(([label, ok], i) => (
        <G key={label}>
          <Pill x={10} y={48 + i * 25} text={`    ${label}`} color={ok ? colors.green : colors.textDim} size={13} />
          <Circle cx={23} cy={48 + i * 25} r={5} fill={ok ? colors.green : 'none'} stroke={ok ? colors.green : colors.textDim} strokeWidth={2} />
        </G>
      ))}
      {s.stage === 'shelter' && s.guides && DEADFALL.map((d, i) => <Circle key={`dp${i}`} cx={d.x} cy={d.y} r={24 + pulse * 4} fill="none" stroke="#FFFFFF" strokeWidth={2} strokeDasharray="4 4" opacity={0.6} />)}
      {/* pack tray */}
      <Rect x={-BIG} y={TRAY_Y} width={VBW + BIG * 2} height={BIG} fill="#1B2229" />
      <Line x1={-BIG} y1={TRAY_Y} x2={VBW + BIG} y2={TRAY_Y} stroke="#3C4A57" strokeWidth={2} />
      {ITEMS.map((id, i) => {
        const on = trayOpen(s);
        const active = (id === 'logs' && s.logMode) || (id === 'phone' && s.phoneOpen) || (h?.kind === 'whistle' && id === 'whistle');
        const usable = on && !(id === 'mirror' && !sunUp(s));
        return (
          <G key={id} opacity={usable ? 1 : 0.35}>
            <Rect x={slotX(i) - 30} y={TRAY_Y + 5} width={60} height={60} rx={12} fill={active ? '#2E4A2A' : '#232C35'} stroke={active ? colors.green : '#3C4A57'} strokeWidth={2} />
            <ItemIcon id={id} x={slotX(i)} y={SLOT_Y - 4} s={0.9} />
            <SvgText x={slotX(i)} y={TRAY_Y + 58} fontSize={14} fontFamily={fonts.heavy} fill={colors.text} textAnchor="middle">
              {ITEM_LABEL[id]}
            </SvgText>
            {id === 'phone' && (
              <SvgText x={slotX(i) + 22} y={TRAY_Y + 18} fontSize={11} fontFamily={fonts.heavy} fill={s.battery < 10 ? colors.red : colors.textDim} textAnchor="end">
                {`${Math.ceil(s.battery)}%`}
              </SvgText>
            )}
          </G>
        );
      })}
    </G>
  );
}
