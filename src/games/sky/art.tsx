import { Circle, Defs, Ellipse, G, Line, Path, RadialGradient, LinearGradient, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import type { Pt } from '../shared/scene';
import {
  HORIZON_Y,
  LINES_N,
  LINES_S,
  RING_R,
  SUN_C,
  VBH,
  VBW,
  dirVec,
  horizonTarget,
  roundSun,
  rulerGeom,
  shadowOffset,
  sunScreenAng,
  tipAt,
  treeAt,
  vecAng,
  type Sim,
} from './skySim';

export const OUT = '#0C1014';
const BIG = 900;

function Pill({ x, y, text, color = colors.text, bg = 'rgba(12,16,20,0.85)', size = 14, anchor = 'middle' }: { x: number; y: number; text: string; color?: string; bg?: string; size?: number; anchor?: 'start' | 'middle' | 'end' }) {
  const w = text.length * size * 0.6 + 14;
  const h = size + 10;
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

export function ArrowHead({ c, ang, len, color, label, w = 6 }: { c: Pt; ang: number; len: number; color: string; label?: string; w?: number }) {
  const d = dirVec(ang);
  const tip = { x: c.x + d.x * len, y: c.y + d.y * len };
  const tail = { x: c.x - d.x * len * 0.7, y: c.y - d.y * len * 0.7 };
  const n = { x: -d.y, y: d.x };
  const hb = { x: tip.x - d.x * 18, y: tip.y - d.y * 18 };
  return (
    <G>
      <Line x1={tail.x} y1={tail.y} x2={hb.x} y2={hb.y} stroke={OUT} strokeWidth={w + 4} strokeLinecap="round" />
      <Line x1={tail.x} y1={tail.y} x2={hb.x} y2={hb.y} stroke={color} strokeWidth={w} strokeLinecap="round" />
      <Path d={`M${tip.x} ${tip.y} L${hb.x + n.x * 11} ${hb.y + n.y * 11} L${hb.x - n.x * 11} ${hb.y - n.y * 11} Z`} fill={color} stroke={OUT} strokeWidth={2.5} strokeLinejoin="round" />
      {label ? (
        <G>
          <Circle cx={tip.x + d.x * 16} cy={tip.y + d.y * 16} r={12} fill={OUT} />
          <SvgText x={tip.x + d.x * 16} y={tip.y + d.y * 16 + 5.5} fontSize={16} fontFamily={fonts.black} fontWeight="900" fill={color} textAnchor="middle">
            {label}
          </SvgText>
        </G>
      ) : null}
    </G>
  );
}

/* ================================================================== SHADOW STICK (top-down) */
const TUFTS: Pt[] = Array.from({ length: 70 }, (_, i) => ({ x: (i * 97.3) % 400, y: (i * 61.7 + (i % 7) * 13) % 560 }));

export function ShadowScene({ s, pulse, heldStone, linePreview }: { s: Sim; pulse: number; heldStone: Pt | null; linePreview: { a: Pt; b: Pt } | null }) {
  const off = shadowOffset(s, s.hour);
  const sd = off ? Math.hypot(off.x, off.y) : 1;
  const sdir = off ? { x: off.x / sd, y: off.y / sd } : { x: 0, y: -1 };
  const tip = tipAt(s, s.hour);
  const sunA = sunScreenAng(s);
  const sv = dirVec(sunA);
  const sunP = { x: 200 + sv.x * 330, y: 280 + sv.y * 330 };
  const h = Math.floor(s.hour);
  const m = Math.round((s.hour - h) * 60);
  const clock = `${h > 12 ? h - 12 : h}:${m.toString().padStart(2, '0')} ${s.hour >= 12 ? 'pm' : 'am'} solar`;
  const showGuide = s.guides && (s.stage === 'mark1' || s.stage === 'mark2') && tip;
  return (
    <G>
      <Defs>
        <RadialGradient id="sunGlow" cx={sunP.x} cy={sunP.y} r={260} gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#FFF3B0" stopOpacity={0.55} />
          <Stop offset="1" stopColor="#FFF3B0" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect x={-BIG} y={-BIG} width={VBW + BIG * 2} height={VBH + BIG * 2} fill="#5C7A36" />
      <Ellipse cx={200} cy={330} rx={190} ry={220} fill="#7B984A" />
      <Ellipse cx={210} cy={380} rx={120} ry={110} fill="#86A352" />
      {TUFTS.map((p, i) => (
        <Path key={i} d={`M${p.x} ${p.y} l-3 -6 M${p.x} ${p.y} l0 -7 M${p.x} ${p.y} l3 -6`} stroke="#4E6A2C" strokeWidth={1.6} strokeLinecap="round" />
      ))}
      {/* tree shadows fall the same way as the stick's */}
      {s.canopies.map((c, i) => (
        <Ellipse key={`sh${i}`} cx={c.x + sdir.x * c.r * 0.55} cy={c.y + sdir.y * c.r * 0.55} rx={c.r * 1.05} ry={c.r * 1.05} fill="#2B3B1C" opacity={0.55} />
      ))}
      {s.canopies.map((c, i) => (
        <G key={`c${i}`}>
          <Circle cx={c.x} cy={c.y} r={c.r} fill="#2F5A26" stroke={OUT} strokeWidth={3} />
          <Circle cx={c.x - c.r * 0.25} cy={c.y - c.r * 0.25} r={c.r * 0.55} fill="#3F7231" />
          <Circle cx={c.x + c.r * 0.3} cy={c.y + c.r * 0.2} r={c.r * 0.35} fill="#376A2C" />
        </G>
      ))}
      <Rect x={-BIG} y={-BIG} width={VBW + BIG * 2} height={VBH + BIG * 2} fill="url(#sunGlow)" />
      {/* the east-west line */}
      {s.lineDone && s.stones.length === 2 && (() => {
        const [a, b] = s.stones;
        const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        const u = { x: (b.x - a.x) / d, y: (b.y - a.y) / d };
        return (
          <G>
            <Line x1={a.x - u.x * 90} y1={a.y - u.y * 90} x2={b.x + u.x * 90} y2={b.y + u.y * 90} stroke="#5A3D1E" strokeWidth={5} strokeLinecap="round" />
            <Line x1={a.x - u.x * 90} y1={a.y - u.y * 90} x2={b.x + u.x * 90} y2={b.y + u.y * 90} stroke="#A8794A" strokeWidth={2} strokeDasharray="6 5" strokeLinecap="round" />
          </G>
        );
      })()}
      {linePreview && <Line x1={linePreview.a.x} y1={linePreview.a.y} x2={linePreview.b.x} y2={linePreview.b.y} stroke="#A8794A" strokeWidth={4} strokeDasharray="6 5" strokeLinecap="round" />}
      {/* stick + shadow */}
      {s.stick && off && (
        <G>
          <Path
            d={`M${s.stick.x - sdir.y * 4} ${s.stick.y + sdir.x * 4} L${s.stick.x + off.x - sdir.y * 1.6} ${s.stick.y + off.y + sdir.x * 1.6} L${s.stick.x + off.x + sdir.y * 1.6} ${s.stick.y + off.y - sdir.x * 1.6} L${s.stick.x + sdir.y * 4} ${s.stick.y - sdir.x * 4} Z`}
            fill="#24301A"
            opacity={0.8}
          />
          <Line x1={s.stick.x} y1={s.stick.y} x2={s.stick.x - sdir.x * 12} y2={s.stick.y - sdir.y * 12} stroke={OUT} strokeWidth={8} strokeLinecap="round" />
          <Line x1={s.stick.x} y1={s.stick.y} x2={s.stick.x - sdir.x * 12} y2={s.stick.y - sdir.y * 12} stroke="#B9783E" strokeWidth={4.5} strokeLinecap="round" />
          <Circle cx={s.stick.x - sdir.x * 12} cy={s.stick.y - sdir.y * 12} r={4} fill="#D8A066" stroke={OUT} strokeWidth={2} />
        </G>
      )}
      {showGuide && tip && <Circle cx={tip.x} cy={tip.y} r={14 + pulse * 4} fill="none" stroke="#FFFFFF" strokeWidth={2} strokeDasharray="4 4" opacity={0.75} />}
      {s.stones.map((st, i) => (
        <G key={i}>
          <Ellipse cx={st.x + 2} cy={st.y + 3} rx={9} ry={7} fill="#1E2A14" opacity={0.6} />
          <Ellipse cx={st.x} cy={st.y} rx={9} ry={7.5} fill="#A9ADB0" stroke={OUT} strokeWidth={2.5} />
          <Ellipse cx={st.x - 2.5} cy={st.y - 2.5} rx={3.5} ry={2.5} fill="#D6D9DB" />
          {s.guides && (s.reveal > 0 || s.stage !== 'arrow') && (
            <SvgText x={st.x} y={st.y + 24} fontSize={13} fontFamily={fonts.heavy} fill="#FFFFFF" textAnchor="middle">
              {s.reveal > 0 && s.shadowDone ? (i === 0 ? 'W' : 'E') : `#${i + 1}`}
            </SvgText>
          )}
        </G>
      ))}
      {heldStone && (
        <G>
          <Ellipse cx={heldStone.x + 4} cy={heldStone.y + 7} rx={10} ry={8} fill="#1E2A14" opacity={0.5} />
          <Ellipse cx={heldStone.x} cy={heldStone.y} rx={10} ry={8.5} fill="#B9BDC0" stroke={OUT} strokeWidth={2.5} />
        </G>
      )}
      {s.stage === 'arrow' || (s.shadowDone && s.reveal > 0) ? (
        <ArrowHead c={s.arrowC} ang={s.arrow} len={64} color={s.shadowDone ? colors.green : colors.red} label="N" />
      ) : null}
      {s.stage === 'place' && s.guides && (
        <Circle cx={210} cy={420} r={26 + pulse * 6} fill="none" stroke="#FFFFFF" strokeWidth={2.5} strokeDasharray="6 6" opacity={0.6} />
      )}
      <Pill x={12} y={24} text={clock} anchor="start" />
      <Circle cx={VBW - 36} cy={36} r={24} fill="rgba(12,16,20,0.85)" stroke={OUT} strokeWidth={1.5} />
      <SvgText x={VBW - 36} y={41} fontSize={11} fontFamily={fonts.heavy} fill={colors.textDim} textAnchor="middle">
        sun
      </SvgText>
      <Circle cx={VBW - 36 + sv.x * 17} cy={36 + sv.y * 17} r={6} fill={colors.gold} stroke={OUT} strokeWidth={1.5} />
    </G>
  );
}

/* ================================================================== NIGHT SKY */
export function SkyScene({ s, pulse }: { s: Sim; pulse: number }) {
  const lines = s.south ? LINES_S : LINES_N;
  const g = rulerGeom(s);
  const showRuler = g && (s.stage === 'extend' || s.rulerSet) && s.ruler > 0;
  const trees: string[] = [];
  for (let x = -480; x <= VBW + 480; x += 12) {
    const h = treeAt(x, s.hill);
    trees.push(`L${x - 6} ${HORIZON_Y - h * 0.35} L${x} ${HORIZON_Y - h} L${x + 6} ${HORIZON_Y - h * 0.35}`);
  }
  const treePath = `M-500 ${HORIZON_Y + 4} ${trees.join(' ')} L${VBW + 500} ${HORIZON_Y + 4} Z`;
  const hx = s.stage === 'horizon' || s.flagSet ? horizonTarget(s) : 0;
  return (
    <G>
      <Defs>
        <LinearGradient id="nightSky" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#050A18" />
          <Stop offset="0.75" stopColor="#0E1A36" />
          <Stop offset="1" stopColor="#1C2C4E" />
        </LinearGradient>
      </Defs>
      <Rect x={-BIG} y={-BIG} width={VBW + BIG * 2} height={BIG + HORIZON_Y} fill="url(#nightSky)" />
      {/* constellation lines (guides) */}
      {s.guides &&
        lines.map(([a, b], i) => {
          const p = s.pos[a];
          const q = s.pos[b];
          if (!s.vis[a] && !s.vis[b]) return null;
          return <Line key={i} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke="#6E8BFF" strokeWidth={1.2} opacity={0.35} />;
        })}
      {/* cassiopeia hint wedge */}
      {s.guides && s.method === 'cas' && s.stage === 'polaris' && (() => {
        const c = s.pos.gamcas;
        const ang = vecAng(s.pos.polaris.x - c.x, s.pos.polaris.y - c.y);
        const a1 = dirVec(ang - 22);
        const a2 = dirVec(ang + 22);
        const L = 230;
        return <Path d={`M${c.x} ${c.y} L${c.x + a1.x * L} ${c.y + a1.y * L} L${c.x + a2.x * L} ${c.y + a2.y * L} Z`} fill="#6E8BFF" opacity={0.08 + pulse * 0.05} />;
      })()}
      {s.stars.map((st) => {
        if (!s.vis[st.id]) return null;
        const p = s.pos[st.id];
        const r = Math.max(0.9, 3.5 - 0.62 * st.mag);
        const sel = s.selected.includes(st.id);
        const tw = st.g === 'bg' ? 0.55 + 0.35 * Math.sin(s.t * 2.3 + p.x) : 1;
        return (
          <G key={st.id}>
            {r > 2 && <Circle cx={p.x} cy={p.y} r={r * 2.4} fill="#BFD4FF" opacity={0.12} />}
            <Circle cx={p.x} cy={p.y} r={r} fill={st.mag < 0.6 ? '#FFF6E0' : '#EAF1FF'} opacity={tw} />
            {sel && <Circle cx={p.x} cy={p.y} r={10} fill="none" stroke={st.id === 'polaris' ? colors.green : colors.gold} strokeWidth={2.2} />}
            {sel && s.guides && <Pill x={p.x} y={p.y - 22} text={st.name} size={12} color={colors.gold} />}
          </G>
        );
      })}
      {/* ruler */}
      {showRuler && g && (
        <G>
          <Line x1={g.base.x} y1={g.base.y} x2={g.base.x + g.u.x * s.ruler} y2={g.base.y + g.u.y * s.ruler} stroke={colors.gold} strokeWidth={2.5} strokeDasharray="7 5" />
          {s.guides &&
            Array.from({ length: Math.floor(s.ruler / g.gap) }, (_, i) => {
              const k = (i + 1) * g.gap;
              const x = g.base.x + g.u.x * k;
              const y = g.base.y + g.u.y * k;
              return (
                <G key={i}>
                  <Circle cx={x} cy={y} r={3} fill={colors.gold} />
                  <SvgText x={x - g.u.y * 14} y={y + g.u.x * 14 + 4} fontSize={12} fontFamily={fonts.heavy} fill={colors.gold} textAnchor="middle">
                    {`${i + 1}`}
                  </SvgText>
                </G>
              );
            })}
          <Circle cx={g.base.x + g.u.x * s.ruler} cy={g.base.y + g.u.y * s.ruler} r={6} fill="none" stroke={colors.gold} strokeWidth={2} />
        </G>
      )}
      {s.poleMark && (
        <G>
          <Circle cx={s.poleMark.x} cy={s.poleMark.y} r={9 + pulse * 3} fill="none" stroke={colors.green} strokeWidth={2.5} />
          <Path d={`M${s.poleMark.x - 6} ${s.poleMark.y} h12 M${s.poleMark.x} ${s.poleMark.y - 6} v12`} stroke={colors.green} strokeWidth={2} />
          {s.guides && <Pill x={s.poleMark.x} y={s.poleMark.y - 24} text="pole" size={12} color={colors.green} />}
        </G>
      )}
      {/* clouds */}
      {s.clouds.map((c, i) => (
        <G key={`cl${i}`} opacity={0.93}>
          <Circle cx={c.x} cy={c.y} r={c.r} fill="#2A3346" />
          <Circle cx={c.x - c.r * 0.6} cy={c.y + c.r * 0.2} r={c.r * 0.7} fill="#2A3346" />
          <Circle cx={c.x + c.r * 0.65} cy={c.y + c.r * 0.15} r={c.r * 0.75} fill="#2A3346" />
          <Circle cx={c.x - c.r * 0.2} cy={c.y - c.r * 0.35} r={c.r * 0.55} fill="#333D52" />
        </G>
      ))}
      {/* plumb line to the horizon after solving */}
      {(s.stage === 'horizon' || s.flagSet) && s.guides && (
        <Line x1={hx} y1={s.south ? s.poleY : s.pos.polaris.y} x2={hx} y2={HORIZON_Y} stroke="#FFFFFF" strokeWidth={1.5} strokeDasharray="3 6" opacity={s.flagSet ? 0.8 : 0.25} />
      )}
      <Path d={treePath} fill="#04070C" />
      <Rect x={-BIG} y={HORIZON_Y + 2} width={VBW + BIG * 2} height={BIG} fill="#0A0F16" />
      <Line x1={-BIG} y1={HORIZON_Y + 2} x2={VBW + BIG} y2={HORIZON_Y + 2} stroke="#1E2A3C" strokeWidth={2} />
      {/* flag */}
      {(s.stage === 'horizon' || s.flagSet) && (
        <G>
          <Line x1={s.flagX} y1={HORIZON_Y + 30} x2={s.flagX} y2={HORIZON_Y - 26} stroke={OUT} strokeWidth={6} strokeLinecap="round" />
          <Line x1={s.flagX} y1={HORIZON_Y + 30} x2={s.flagX} y2={HORIZON_Y - 26} stroke="#C9CED3" strokeWidth={3} strokeLinecap="round" />
          <Path d={`M${s.flagX} ${HORIZON_Y - 26} l24 7 l-24 7 Z`} fill={s.flagSet ? colors.green : colors.red} stroke={OUT} strokeWidth={2} />
          <SvgText x={s.flagX} y={HORIZON_Y + 52} fontSize={16} fontFamily={fonts.black} fill={s.flagSet ? colors.green : colors.text} textAnchor="middle">
            {s.flagSet ? (s.south ? 'SOUTH' : 'NORTH') : '?'}
          </SvgText>
        </G>
      )}
      <Pill x={12} y={24} text={s.south ? `Facing south · ${s.lat}°S` : `Facing north · ${s.lat}°N`} anchor="start" size={13} />
      <Pill x={VBW - 12} y={24} text="sky turning" anchor="end" size={13} color="#9FB4FF" />
    </G>
  );
}

/* ================================================================== SUN ROUND (top-down disc + direction ring) */
const DISC_TREES = Array.from({ length: 14 }, (_, i) => {
  const a = (i / 14) * 360 + (i % 3) * 9;
  const r = 190 + (i % 4) * 12;
  const d = dirVec(a);
  return { x: SUN_C.x + d.x * r, y: SUN_C.y + d.y * r, s: 18 + (i % 3) * 6 };
});

export function SunScene({ s, pulse }: { s: Sim; pulse: number }) {
  const r = s.rounds[Math.min(s.round, s.rounds.length - 1)];
  const sun = roundSun(s, r);
  const sa = sun.az + s.sunR;
  const sv = dirVec(sa);
  const sunP = { x: SUN_C.x + sv.x * (RING_R + 52), y: SUN_C.y + sv.y * (RING_R + 52) };
  const shLen = sun.alt < 3 ? 120 : Math.min(120, 34 / Math.tan((sun.alt * Math.PI) / 180));
  const solved = s.reveal > 0;
  const letters: [string, number, string][] = [
    ['N', 0, colors.red],
    ['E', 90, colors.text],
    ['S', 180, colors.text],
    ['W', 270, colors.text],
  ];
  return (
    <G>
      <Rect x={-BIG} y={-BIG} width={VBW + BIG * 2} height={VBH + BIG * 2} fill="#4F6B30" />
      <Circle cx={SUN_C.x} cy={SUN_C.y} r={RING_R + 30} fill="#7B984A" />
      {DISC_TREES.map((t, i) => (
        <G key={i}>
          <Circle cx={t.x - sv.x * t.s * 0.6} cy={t.y - sv.y * t.s * 0.6} r={t.s} fill="#24301A" opacity={0.5} />
          <Circle cx={t.x} cy={t.y} r={t.s} fill="#2F5A26" stroke={OUT} strokeWidth={2.5} />
          <Circle cx={t.x - t.s * 0.3} cy={t.y - t.s * 0.3} r={t.s * 0.5} fill="#3F7231" />
        </G>
      ))}
      {/* sun on the rim */}
      <Circle cx={sunP.x} cy={sunP.y} r={30 + pulse * 3} fill="#FFE27A" opacity={0.3} />
      <Circle cx={sunP.x} cy={sunP.y} r={18} fill="#FFD23F" stroke={OUT} strokeWidth={3} />
      {Array.from({ length: 8 }, (_, i) => {
        const d = dirVec(i * 45 + s.t * 10);
        return <Line key={i} x1={sunP.x + d.x * 22} y1={sunP.y + d.y * 22} x2={sunP.x + d.x * 30} y2={sunP.y + d.y * 30} stroke="#FFD23F" strokeWidth={3} strokeLinecap="round" />;
      })}
      {/* you + your shadow (away from the sun) */}
      <Line x1={SUN_C.x} y1={SUN_C.y} x2={SUN_C.x - sv.x * shLen} y2={SUN_C.y - sv.y * shLen} stroke="#24301A" strokeWidth={14} strokeLinecap="round" opacity={0.7} />
      {/* direction ring */}
      <G transform={`rotate(${s.ring} ${SUN_C.x} ${SUN_C.y})`}>
        <Circle cx={SUN_C.x} cy={SUN_C.y} r={RING_R} fill="none" stroke={OUT} strokeWidth={16} />
        <Circle cx={SUN_C.x} cy={SUN_C.y} r={RING_R} fill="none" stroke={solved ? colors.green : '#D9DEE3'} strokeWidth={11} />
        {Array.from({ length: 24 }, (_, i) => {
          const d = dirVec(i * 15);
          const r0 = RING_R - (i % 6 === 0 ? 14 : 8);
          return <Line key={i} x1={SUN_C.x + d.x * r0} y1={SUN_C.y + d.y * r0} x2={SUN_C.x + d.x * (RING_R - 4)} y2={SUN_C.y + d.y * (RING_R - 4)} stroke="#D9DEE3" strokeWidth={2} />;
        })}
      </G>
      {letters.map(([l, a, c]) => {
        const d = dirVec(a + s.ring);
        const x = SUN_C.x + d.x * (RING_R - 32);
        const y = SUN_C.y + d.y * (RING_R - 32);
        return (
          <G key={l}>
            <Circle cx={x} cy={y} r={15} fill={OUT} stroke={l === 'N' ? colors.red : '#3C4A57'} strokeWidth={2} />
            <SvgText x={x} y={y + 6} fontSize={17} fontFamily={fonts.black} fontWeight="900" fill={c} textAnchor="middle">
              {l}
            </SvgText>
          </G>
        );
      })}
      {/* hiker */}
      <Circle cx={SUN_C.x} cy={SUN_C.y} r={11} fill={colors.orange} stroke={OUT} strokeWidth={2.5} />
      <Circle cx={SUN_C.x} cy={SUN_C.y} r={5} fill="#F2D2B0" stroke={OUT} strokeWidth={1.5} />
      <Pill x={VBW / 2} y={26} text={r.label} size={15} color={colors.gold} />
      <Pill x={VBW / 2} y={56} text={`Round ${Math.min(s.round + 1, s.rounds.length)}/${s.rounds.length} · sun ${Math.round(Math.max(0, sun.alt))}° up`} size={12} color={colors.textDim} />
      {s.guides && <Pill x={VBW / 2} y={VBH - 22} text="Drag around the ring to spin it" size={12} color={colors.textDim} />}
    </G>
  );
}
