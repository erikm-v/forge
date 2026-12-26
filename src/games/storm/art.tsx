import { Circle, Ellipse, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import {
  BOTTLE,
  DIRTY,
  GEAR,
  groundY,
  PUMP,
  RULER,
  SPACING,
  STOVE,
  type GearId,
  type Hiker,
  type Slot,
  type Terrain,
  type Zone,
} from './stormSim';

export const OUT = '#0C1014';

export function Txt({ x, y, s = 12, c = colors.text, a = 'middle', w = '800', children }: { x: number; y: number; s?: number; c?: string; a?: 'start' | 'middle' | 'end'; w?: '700' | '800'; children: string }) {
  return (
    <SvgText x={x} y={y} fontSize={s} fontFamily={w === '800' ? fonts.heavy : fonts.bold} fontWeight={w} fill={c} textAnchor={a}>
      {children}
    </SvgText>
  );
}

export function Chip({ x, y, w, h = 40, label, color, text = OUT, pulse = 0, dim }: { x: number; y: number; w: number; h?: number; label: string; color: string; text?: string; pulse?: number; dim?: boolean }) {
  return (
    <G opacity={dim ? 0.45 : 1}>
      {pulse > 0 && <Rect x={x - w / 2 - 4} y={y - h / 2 - 4} width={w + 8} height={h + 8} rx={(h + 8) / 2} fill="none" stroke={color} strokeWidth={2} opacity={pulse} />}
      <Rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={h / 2} fill={color} stroke={OUT} strokeWidth={2.5} />
      <Txt x={x} y={y + 5} s={14} c={text}>
        {label}
      </Txt>
    </G>
  );
}

// ================================================================== lightning scene
export function Sky({ night, flash, t }: { night: boolean; flash: number; t: number }) {
  const base = night ? '#0B1018' : '#4A5866';
  return (
    <G>
      <Rect x={-800} y={-800} width={2000} height={2000} fill={base} />
      {!night && <Rect x={-800} y={260} width={2000} height={300} fill="#5A6876" opacity={0.6} />}
      {flash > 0 && <Rect x={-800} y={-800} width={2000} height={2000} fill="#EEF3FF" opacity={flash * (night ? 0.75 : 0.55)} />}
      {[0, 1, 2].map((i) => (
        <Ellipse key={i} cx={((t * 6 + i * 150) % 560) - 80} cy={210 + i * 14} rx={60} ry={8} fill="#FFFFFF" opacity={night ? 0.03 : 0.06} />
      ))}
    </G>
  );
}

/** the storm cell: slides in from the left as it closes */
export function StormCloud({ d, t, night }: { d: number; t: number; night: boolean }) {
  const k = Math.max(0, Math.min(1, 1 - (d - 1.5) / 14));
  const cx = -170 + k * 380;
  const c = night ? '#151B24' : '#2B323A';
  return (
    <G>
      {[0, 1, 2, 3, 4].map((i) => (
        <Ellipse key={i} cx={cx + (i - 2) * 70 + Math.sin(t * 0.6 + i) * 4} cy={40 + (i % 2) * 18} rx={90} ry={44} fill={c} opacity={0.95} />
      ))}
      <Rect x={cx - 230} y={40} width={460} height={50} fill={c} />
      {/* rain curtain under the cell */}
      {Array.from({ length: 22 }, (_, i) => {
        const x = cx - 200 + i * 19;
        const ph = (t * 3 + i * 0.37) % 1;
        return <Line key={i} x1={x - 4} y1={95 + ph * 200} x2={x - 10} y2={115 + ph * 200} stroke="#9FB4C8" strokeWidth={1.5} opacity={0.35 * k} />;
      })}
    </G>
  );
}

export function Bolt({ x, y0, y1, seed, life }: { x: number; y0: number; y1: number; seed: number; life: number }) {
  const pts: string[] = [`M${x + Math.sin(seed) * 30} ${y0}`];
  const n = 8;
  for (let i = 1; i <= n; i++) {
    const k = i / n;
    const jx = i === n ? 0 : Math.sin(seed * 7.3 + i * 2.1) * 16;
    pts.push(`L${x + Math.sin(seed) * 30 * (1 - k) + jx} ${y0 + (y1 - y0) * k}`);
  }
  const d = pts.join(' ');
  return (
    <G opacity={Math.min(1, life * 4)}>
      <Path d={d} stroke="#BFD4FF" strokeWidth={9} fill="none" opacity={0.35} strokeLinejoin="round" />
      <Path d={d} stroke="#FFFFFF" strokeWidth={3.5} fill="none" strokeLinejoin="round" />
    </G>
  );
}

function Conifer({ x, y, h, c = '#2F5D3A' }: { x: number; y: number; h: number; c?: string }) {
  const w = h * 0.42;
  return (
    <G>
      <Rect x={x - 2} y={y - h * 0.18} width={4} height={h * 0.2} fill="#5A3A22" />
      <Path d={`M${x} ${y - h} L${x + w} ${y - h * 0.15} L${x - w} ${y - h * 0.15} Z`} fill={c} stroke={OUT} strokeWidth={1.5} strokeLinejoin="round" />
      <Path d={`M${x} ${y - h * 0.75} L${x + w * 1.15} ${y - h * 0.05} L${x - w * 1.15} ${y - h * 0.05} Z`} fill={c} stroke={OUT} strokeWidth={1.5} strokeLinejoin="round" />
    </G>
  );
}

export function TerrainArt({ tr, night, labels, t }: { tr: Terrain; night: boolean; labels: boolean; t: number }) {
  const d = `M${tr.pts.map((p) => `${p[0]} ${p[1]}`).join(' L')} L460 900 L-60 900 Z`;
  const ground = night ? '#1A221C' : '#55704A';
  const rock = night ? '#22262A' : '#7B7F82';
  // label spots; drop a label a line lower if it would collide with the previous one
  const labelPos: { cx: number; y: number }[] = [];
  tr.zones.forEach((z, i) => {
    const cx = Math.max(36, Math.min(384, (Math.max(z.x0, 0) + Math.min(z.x1, 400)) / 2));
    let y = groundY(tr, cx) + 22;
    const prev = labelPos[i - 1];
    if (prev && Math.abs(prev.cx - cx) < 44 && Math.abs(prev.y - y) < 12) y = prev.y + 13;
    labelPos.push({ cx, y });
  });
  return (
    <G>
      <Path d={d} fill={ground} stroke={OUT} strokeWidth={3} strokeLinejoin="round" />
      {/* rock on the high ground */}
      {tr.zones
        .filter((z) => z.kind === 'summit' || z.kind === 'ridge' || z.kind === 'boulders')
        .map((z, i) => {
          const pts: string[] = [];
          for (let x = Math.max(-40, z.x0); x <= Math.min(440, z.x1); x += 6) pts.push(`${x} ${groundY(tr, x)}`);
          return <Path key={`r${i}`} d={`M${pts.join(' L')}`} stroke={rock} strokeWidth={9} fill="none" strokeLinecap="round" />;
        })}
      {tr.zones.map((z, i) => (
        <ZoneArt key={i} z={z} tr={tr} night={night} t={t} />
      ))}
      {labels &&
        tr.zones.map((z, i) => {
          const { cx, y } = labelPos[i];
          const bad = z.kind === 'summit' || z.kind === 'ridge' || z.kind === 'tree' || z.kind === 'water' || z.kind === 'overhang' || z.kind === 'boulders';
          return (
            <Txt key={`l${i}`} x={cx} y={y} s={10} c={bad ? '#FFB4A8' : z.kind === 'forest' || z.kind === 'car' || z.kind === 'basin' ? '#BFF0B0' : '#E8E2C8'}>
              {z.label}
            </Txt>
          );
        })}
    </G>
  );
}

function ZoneArt({ z, tr, night, t }: { z: Zone; tr: Terrain; night: boolean; t: number }) {
  const dim = night ? 0.45 : 1;
  if (z.kind === 'forest') {
    const trees = [];
    for (let x = Math.max(-30, z.x0) + 6, i = 0; x < Math.min(430, z.x1) - 4; x += 13, i++) {
      trees.push(<Conifer key={i} x={x} y={groundY(tr, x) + 2} h={40 + ((i * 37) % 11)} c={night ? '#1C3524' : i % 2 ? '#2F5D3A' : '#3A6B44'} />);
    }
    return <G opacity={dim}>{trees}</G>;
  }
  if (z.kind === 'tree' && tr.tree !== undefined) {
    const x = tr.tree;
    const y = groundY(tr, x);
    return (
      <G opacity={dim}>
        <Rect x={x - 3} y={y - 90} width={6} height={90} fill="#5A3A22" stroke={OUT} strokeWidth={1.5} />
        <Ellipse cx={x} cy={y - 100} rx={22} ry={30} fill={night ? '#1E3A26' : '#3F7A4A'} stroke={OUT} strokeWidth={2} />
      </G>
    );
  }
  if (z.kind === 'overhang' && tr.overhang !== undefined) {
    const x = tr.overhang;
    const y = groundY(tr, x);
    return (
      <G opacity={dim}>
        <Path d={`M${x - 16} ${y + 2} L${x - 18} ${y - 22} Q${x} ${y - 34} ${x + 20} ${y - 22} L${x + 4} ${y - 18} L${x - 6} ${y + 2} Z`} fill="#6A6E72" stroke={OUT} strokeWidth={2} />
        <Path d={`M${x - 12} ${y} L${x - 13} ${y - 16} L${x + 2} ${y - 16} L${x - 4} ${y} Z`} fill="#1A1D20" />
      </G>
    );
  }
  if (z.kind === 'water' && tr.lake) {
    const [a, b] = tr.lake;
    const y = Math.max(groundY(tr, Math.max(a, 0) + 4), groundY(tr, Math.min(b, 400) - 4)) - 6;
    return (
      <G>
        <Rect x={a} y={y} width={b - a} height={40} fill={night ? '#16324A' : '#3D7FB0'} opacity={0.95} />
        {[0, 1, 2].map((i) => (
          <Path key={i} d={`M${a + 10 + ((t * 10 + i * 30) % Math.max(20, b - a - 30))} ${y + 8 + i * 8} q6 -3 12 0`} stroke="#BFE2F7" strokeWidth={1.5} fill="none" opacity={0.6} />
        ))}
      </G>
    );
  }
  if (z.kind === 'car' && tr.car !== undefined) {
    const x = tr.car;
    const y = groundY(tr, x);
    return (
      <G>
        <Path d={`M${x - 30} ${y - 6} L${x - 30} ${y - 20} Q${x - 30} ${y - 24} ${x - 24} ${y - 24} L${x - 16} ${y - 24} L${x - 8} ${y - 36} L${x + 14} ${y - 36} L${x + 22} ${y - 24} Q${x + 30} ${y - 23} ${x + 30} ${y - 16} L${x + 30} ${y - 6} Z`} fill="#C9463D" stroke={OUT} strokeWidth={2} />
        <Path d={`M${x - 6} ${y - 33} L${x + 2} ${y - 33} L${x + 2} ${y - 25} L${x - 12} ${y - 25} Z M${x + 5} ${y - 33} L${x + 12} ${y - 33} L${x + 18} ${y - 25} L${x + 5} ${y - 25} Z`} fill="#9ED4F5" stroke={OUT} strokeWidth={1.2} />
        <Circle cx={x - 18} cy={y - 5} r={6} fill="#2A2F35" stroke={OUT} strokeWidth={1.5} />
        <Circle cx={x + 18} cy={y - 5} r={6} fill="#2A2F35" stroke={OUT} strokeWidth={1.5} />
      </G>
    );
  }
  if (z.kind === 'boulders') {
    return (
      <G opacity={dim}>
        {[0, 1, 2].map((i) => {
          const x = z.x0 + 6 + i * 10;
          return <Ellipse key={i} cx={x} cy={groundY(tr, x) - 6} rx={8} ry={7} fill="#7B7F82" stroke={OUT} strokeWidth={1.5} />;
        })}
      </G>
    );
  }
  return null;
}

export function HikerArt({ h, tr, t, held, ring, bunched }: { h: Hiker; tr: Terrain; t: number; held: boolean; ring: boolean; bunched: boolean }) {
  if (h.inCar) return null;
  const y = groundY(tr, h.x);
  const bob = Math.abs(Math.sin(h.walk * 0.4)) * 2;
  const c = h.crouch;
  return (
    <G>
      {ring && <Ellipse cx={h.x} cy={y} rx={SPACING / 2} ry={5} fill="none" stroke={bunched ? colors.red : '#BFF0B0'} strokeWidth={2} strokeDasharray="4 3" opacity={0.8} />}
      {c ? (
        <G>
          <Rect x={h.x - 11} y={y - 3} width={22} height={4} rx={2} fill="#3A6EA5" stroke={OUT} strokeWidth={1} />
          <Ellipse cx={h.x} cy={y - 12} rx={8} ry={9} fill={h.color} stroke={OUT} strokeWidth={2} />
          <Circle cx={h.x + 3} cy={y - 22} r={5} fill="#F2D2B0" stroke={OUT} strokeWidth={1.8} />
        </G>
      ) : (
        <G>
          <Line x1={h.x - 3} y1={y - 12 - bob} x2={h.x - 4 - Math.sin(h.walk * 0.4) * 3} y2={y} stroke={OUT} strokeWidth={3.5} strokeLinecap="round" />
          <Line x1={h.x + 3} y1={y - 12 - bob} x2={h.x + 4 + Math.sin(h.walk * 0.4) * 3} y2={y} stroke={OUT} strokeWidth={3.5} strokeLinecap="round" />
          <Rect x={h.x - 6} y={y - 30 - bob} width={12} height={19} rx={5} fill={h.color} stroke={OUT} strokeWidth={2} />
          <Rect x={h.x - 11} y={y - 29 - bob} width={6} height={13} rx={2} fill="#5A4A3A" stroke={OUT} strokeWidth={1.5} />
          <Circle cx={h.x + 1} cy={y - 36 - bob} r={5.5} fill="#F2D2B0" stroke={OUT} strokeWidth={1.8} />
        </G>
      )}
      {held && <Circle cx={h.x} cy={y - 18} r={22} fill="none" stroke="#FFFFFF" strokeWidth={2} opacity={0.6 + 0.3 * Math.sin(t * 8)} />}
    </G>
  );
}

export function Ghost({ x, tr }: { x: number; tr: Terrain }) {
  const y = groundY(tr, x);
  return (
    <G opacity={0.75}>
      <Rect x={x - 6} y={y - 30} width={12} height={30} rx={5} fill="none" stroke="#FFFFFF" strokeWidth={2} strokeDasharray="3 3" />
      <Circle cx={x} cy={y - 37} r={5.5} fill="none" stroke="#FFFFFF" strokeWidth={2} strokeDasharray="3 3" />
      <Path d={`M${x} ${y + 4} l-5 7 h10 Z`} fill="#FFFFFF" />
    </G>
  );
}

export function Ruler({ max, unit, marker, active, pulse }: { max: number; unit: string; marker: number; active: boolean; pulse: number }) {
  const { x0, x1, y } = RULER;
  const X = (v: number) => x0 + (v / max) * (x1 - x0);
  const danger = unit === 'mi' ? 6 : 10;
  return (
    <G>
      <Rect x={x0 - 12} y={y - 34} width={x1 - x0 + 24} height={62} rx={12} fill="rgba(12,16,20,0.72)" stroke={active ? colors.gold : '#2E3944'} strokeWidth={active ? 3 : 2} />
      <Txt x={x0} y={y - 18} s={11} c={colors.textDim} a="start">
        {`STORM DISTANCE (${unit})`}
      </Txt>
      <Txt x={x1} y={y - 18} s={11} c={colors.red} a="end">
        {`≤30 s = ≤${danger} ${unit}`}
      </Txt>
      <Rect x={x0} y={y - 4} width={X(danger) - x0} height={8} fill={colors.red} opacity={0.7} />
      <Rect x={X(danger)} y={y - 4} width={x1 - X(danger)} height={8} fill="#3C4A57" />
      {Array.from({ length: max + 1 }, (_, i) => (
        <G key={i}>
          <Line x1={X(i)} y1={y - (i % 2 ? 3 : 6)} x2={X(i)} y2={y + (i % 2 ? 3 : 6)} stroke="#E8EEF2" strokeWidth={1.2} />
          {i % 2 === 0 && (
            <Txt x={X(i)} y={y + 20} s={10} c={colors.textDim}>
              {`${i}`}
            </Txt>
          )}
        </G>
      ))}
      <G>
        <Path d={`M${X(marker)} ${y - 6} l-9 -14 h18 Z`} fill={colors.gold} stroke={OUT} strokeWidth={2} opacity={active ? 1 : 0.7} />
        {active && <Circle cx={X(marker)} cy={y - 14} r={20} fill="none" stroke={colors.gold} strokeWidth={2} opacity={pulse} />}
      </G>
    </G>
  );
}

// ================================================================== water scene
export function CampBg({ elev, night = false }: { elev: number; night?: boolean }) {
  return (
    <G>
      <Rect x={-800} y={-800} width={2000} height={2000} fill={night ? '#0B1018' : '#6E8FA8'} />
      <Path d="M-60 260 L40 170 L110 220 L190 140 L270 210 L340 160 L460 240 L460 300 L-60 300 Z" fill="#8FA3B3" stroke={OUT} strokeWidth={2} />
      <Path d="M150 160 L190 140 L230 170 L205 168 L190 156 L170 170 Z" fill="#F2F5F7" />
      <Rect x={-800} y={290} width={2000} height={1200} fill="#4E6A44" />
      {[20, 60, 340, 380].map((x, i) => (
        <Conifer key={i} x={x} y={300} h={70 + (i % 2) * 14} />
      ))}
      <Rect x={252} y={18} width={140} height={58} rx={10} fill="#5A3A22" stroke={OUT} strokeWidth={2.5} />
      <Txt x={322} y={40} s={12} c="#F2E2C8">
        {`ELEV ${elev.toLocaleString('en-US')} m`}
      </Txt>
      <Txt x={322} y={58} s={11} c="#F2E2C8" w="700">
        {`${Math.round(elev * 3.281).toLocaleString('en-US')} ft`}
      </Txt>
      <Txt x={322} y={72} s={9} c="#E8C9A0" w="700">
        {`boils at ~${Math.round(100 - elev / 300)}°C`}
      </Txt>
    </G>
  );
}

export function SourceArt({ x0, x1, y, kind, t }: { x0: number; x1: number; y: number; kind: 'pond' | 'stream' | 'creek'; t: number }) {
  const fill = kind === 'pond' ? '#5E7A3A' : kind === 'stream' ? '#4A9AD0' : '#9A7A52';
  return (
    <G>
      <Path d={`M${x0} ${y - 20} Q${(x0 + x1) / 2} ${y - 34} ${x1} ${y - 20} L${x1} ${y + 30} L${x0} ${y + 30} Z`} fill={fill} stroke={OUT} strokeWidth={2.5} />
      {kind === 'pond' &&
        [0, 1, 2, 3].map((i) => <Ellipse key={i} cx={x0 + 18 + i * 26} cy={y - 8 + (i % 2) * 10} rx={9} ry={3} fill="#8AA24A" opacity={0.8} />)}
      {kind === 'pond' && <Circle cx={x0 + 70} cy={y + 4} r={2.5} fill="#B9C98A" opacity={(Math.sin(t * 2) + 1) / 2} />}
      {kind !== 'pond' &&
        [0, 1, 2, 3, 4].map((i) => {
          const ph = ((t * 0.6 + i * 0.21) % 1) * (x1 - x0 - 30);
          return <Path key={i} d={`M${x0 + 8 + ph} ${y - 12 + (i % 3) * 12} q8 -4 16 0 t16 0`} stroke={kind === 'stream' ? '#DDF1FF' : '#C9AE84'} strokeWidth={2} fill="none" opacity={0.8} />;
        })}
    </G>
  );
}

export function StoveArt({ lit, t, active }: { lit: boolean; t: number; active: boolean }) {
  const { x, y } = STOVE;
  return (
    <G>
      <Rect x={x - 26} y={y - 4} width={52} height={22} rx={6} fill="#B8C2CC" stroke={OUT} strokeWidth={2.5} />
      <Rect x={x - 34} y={y + 16} width={68} height={12} rx={4} fill="#3C4A57" stroke={OUT} strokeWidth={2} />
      {[-1, 1].map((k) => (
        <Line key={k} x1={x + k * 22} y1={y - 6} x2={x + k * 30} y2={y - 14} stroke={OUT} strokeWidth={3} />
      ))}
      {lit &&
        [-12, -4, 4, 12].map((dx, i) => {
          const f = 1 + Math.sin(t * 14 + i) * 0.2;
          return <Path key={i} d={`M${x + dx - 3} ${y - 4} Q${x + dx} ${y - 4 - 12 * f} ${x + dx + 3} ${y - 4} Z`} fill="#5AB4FF" stroke="#2C6FB0" strokeWidth={1} />;
        })}
      {active && <Rect x={x - 46} y={y - 30} width={92} height={66} rx={14} fill="none" stroke="#FFFFFF" strokeWidth={2} strokeDasharray="6 5" opacity={0.6 + 0.3 * Math.sin(t * 5)} />}
    </G>
  );
}

/** pot with water; bubbles by stage (0 still, 1 tiny bubbles, 2 simmer, 3 rolling) */
export function PotArt({ x, y, full, stage, dirty, t, held }: { x: number; y: number; full: boolean; stage: number; dirty: number; t: number; held: boolean }) {
  const water = dirty > 0.5 ? '#A08058' : dirty > 0.2 ? '#7FA9C0' : '#5AA8E0';
  return (
    <G>
      {held && <Ellipse cx={x} cy={y + 26} rx={34} ry={6} fill="#000" opacity={0.25} />}
      <Path d={`M${x - 30} ${y - 20} L${x - 26} ${y + 20} Q${x} ${y + 26} ${x + 26} ${y + 20} L${x + 30} ${y - 20} Z`} fill="#9AA6B1" stroke={OUT} strokeWidth={2.5} />
      <Line x1={x - 30} y1={y - 20} x2={x - 44} y2={y - 26} stroke={OUT} strokeWidth={4} strokeLinecap="round" />
      {full && <Ellipse cx={x} cy={y - 16} rx={28} ry={6} fill={water} stroke={OUT} strokeWidth={1.5} />}
      {full &&
        stage >= 1 &&
        Array.from({ length: stage === 3 ? 12 : stage === 2 ? 5 : 3 }, (_, i) => {
          const sp = stage === 3 ? 3 : stage === 2 ? 1.4 : 0.6;
          const ph = (t * sp + i * 0.37) % 1;
          const r = stage === 3 ? 3 + (i % 3) : stage === 2 ? 2 : 1.2;
          return <Circle key={i} cx={x - 22 + ((i * 13) % 44)} cy={y - 16 + (stage === 1 ? 2 : -ph * (stage === 3 ? 10 : 4))} r={r} fill="none" stroke="#E8F4FC" strokeWidth={1.4} opacity={1 - ph * 0.6} />;
        })}
      {full &&
        stage >= 2 &&
        [0, 1, 2].map((i) => {
          const ph = (t * 0.8 + i / 3) % 1;
          return <Path key={`s${i}`} d={`M${x - 12 + i * 12} ${y - 26 - ph * 40} q-5 -7 0 -14`} stroke="#E8EEF2" strokeWidth={2.5} fill="none" opacity={(1 - ph) * (stage === 3 ? 0.8 : 0.4)} />;
        })}
    </G>
  );
}

export function FilterKit({ pumpY, pump, step, tab, t, waitT }: { pumpY: number; pump: number; step: string; tab: { x: number; y: number; in: boolean }; t: number; waitT: number }) {
  const hy = PUMP.y + pumpY * PUMP.travel;
  const fill = Math.min(1, pump);
  return (
    <G>
      {/* hoses */}
      <Path d={`M${DIRTY.x + 10} ${DIRTY.y - 10} Q${(DIRTY.x + PUMP.x) / 2} ${DIRTY.y - 60} ${PUMP.x - 12} ${PUMP.y + 70}`} stroke="#3C4A57" strokeWidth={4} fill="none" />
      <Path d={`M${PUMP.x + 12} ${PUMP.y + 70} Q${(BOTTLE.x + PUMP.x) / 2} ${BOTTLE.y - 90} ${BOTTLE.x} ${BOTTLE.y - 52}`} stroke="#4FB3E8" strokeWidth={4} fill="none" />
      {/* pump body */}
      <Rect x={PUMP.x - 14} y={PUMP.y + 40} width={28} height={70} rx={8} fill="#E2683C" stroke={OUT} strokeWidth={2.5} />
      <Line x1={PUMP.x} y1={PUMP.y + 40} x2={PUMP.x} y2={hy} stroke={OUT} strokeWidth={4} />
      <Rect x={PUMP.x - 26} y={hy - 8} width={52} height={14} rx={7} fill={step === 'pump' ? colors.gold : '#9AA6B1'} stroke={OUT} strokeWidth={2.5} />
      {step === 'pump' && <Path d={`M${PUMP.x + 36} ${PUMP.y - 2} v${PUMP.travel + 4} m-6 -8 l6 8 l6 -8`} stroke="#FFFFFF" strokeWidth={2.5} fill="none" opacity={0.5 + 0.4 * Math.sin(t * 5)} />}
      <Txt x={PUMP.x} y={PUMP.y + 128} s={10} c={colors.textDim}>
        FILTER
      </Txt>
      {/* clean bottle */}
      <Rect x={BOTTLE.x - 20} y={BOTTLE.y - 52} width={40} height={74} rx={10} fill="rgba(200,230,250,0.25)" stroke="#CFE6F5" strokeWidth={2.5} />
      <Rect x={BOTTLE.x - 17} y={BOTTLE.y + 19 - 68 * fill} width={34} height={68 * fill} rx={8} fill="#5AA8E0" opacity={0.8} />
      <Rect x={BOTTLE.x - 9} y={BOTTLE.y - 60} width={18} height={9} rx={3} fill="#3C4A57" stroke={OUT} strokeWidth={1.5} />
      {tab.in && step === 'wait' && Array.from({ length: 4 }, (_, i) => <Circle key={i} cx={BOTTLE.x - 10 + i * 7} cy={BOTTLE.y + 10 - ((t * 0.7 + i * 0.25) % 1) * 50} r={1.6} fill="#FFFFFF" opacity={0.7} />)}
      {!tab.in && (
        <G>
          <Rect x={tab.x - 16} y={tab.y - 9} width={32} height={18} rx={4} fill="#F2F5F7" stroke={OUT} strokeWidth={2} />
          <Txt x={tab.x} y={tab.y + 4} s={9} c={OUT}>
            TAB
          </Txt>
        </G>
      )}
      {step === 'wait' && (
        <Txt x={BOTTLE.x} y={BOTTLE.y + 44} s={12} c={waitT >= 1800 ? colors.green : colors.gold}>
          {`${Math.floor(waitT / 60)} / 30 min`}
        </Txt>
      )}
    </G>
  );
}

export function Bandana({ x, y }: { x: number; y: number }) {
  return (
    <G>
      <Path d={`M${x - 22} ${y - 16} L${x + 22} ${y - 18} L${x + 20} ${y + 16} L${x - 20} ${y + 18} Z`} fill="#C4473D" stroke={OUT} strokeWidth={2} />
      {[0, 1, 2].map((i) => (
        <Circle key={i} cx={x - 10 + i * 10} cy={y - 2 + (i % 2) * 6} r={2.2} fill="#F2E2C8" />
      ))}
    </G>
  );
}

// ================================================================== cold scene
export const DOLL = { x: 150, y: 150 };

export function Doll({ worn, wet, warmth, t }: { worn: Partial<Record<Slot, GearId>>; wet: number; warmth: number; t: number }) {
  const { x, y } = DOLL;
  const shiver = warmth < 32 ? Math.sin(t * 40) * 1.6 : 0;
  const layer = (id: GearId | undefined, grow: number, hood?: boolean) => {
    if (!id) return null;
    const g = GEAR[id];
    const w = 52 + grow;
    return (
      <G>
        <Path
          d={`M${x - w / 2} ${y + 62} Q${x - w / 2 - 2} ${y + 46} ${x - 16} ${y + 42} L${x + 16} ${y + 42} Q${x + w / 2 + 2} ${y + 46} ${x + w / 2} ${y + 62} L${x + w / 2 - 2} ${y + 150 + grow * 0.4} L${x - w / 2 + 2} ${y + 150 + grow * 0.4} Z`}
          fill={g.color}
          stroke={OUT}
          strokeWidth={2.5}
        />
        {/* sleeves */}
        <Path d={`M${x - w / 2} ${y + 60} L${x - w / 2 - 16 - grow * 0.3} ${y + 140} L${x - w / 2 - 4 - grow * 0.3} ${y + 144} L${x - w / 2 + 8} ${y + 84} Z`} fill={g.color} stroke={OUT} strokeWidth={2.5} />
        <Path d={`M${x + w / 2} ${y + 60} L${x + w / 2 + 16 + grow * 0.3} ${y + 140} L${x + w / 2 + 4 + grow * 0.3} ${y + 144} L${x + w / 2 - 8} ${y + 84} Z`} fill={g.color} stroke={OUT} strokeWidth={2.5} />
        {hood && <Path d={`M${x - 22} ${y + 44} Q${x - 26} ${y + 6} ${x} ${y + 2} Q${x + 26} ${y + 6} ${x + 22} ${y + 44}`} fill="none" stroke={g.color} strokeWidth={7} />}
        {(id === 'cottonTee' || id === 'cottonHoodie') && wet > 30 && <Path d={`M${x - 14} ${y + 90} q6 10 0 20 M${x + 10} ${y + 100} q6 10 0 20`} stroke="#2A4A6A" strokeWidth={6} opacity={0.35} />}
      </G>
    );
  };
  return (
    <G transform={`translate(${shiver} 0)`}>
      {/* legs */}
      <Rect x={x - 22} y={y + 148} width={18} height={110} rx={6} fill="#3B4654" stroke={OUT} strokeWidth={2.5} />
      <Rect x={x + 4} y={y + 148} width={18} height={110} rx={6} fill="#3B4654" stroke={OUT} strokeWidth={2.5} />
      <Rect x={x - 26} y={y + 250} width={24} height={14} rx={5} fill="#5A3A22" stroke={OUT} strokeWidth={2} />
      <Rect x={x + 2} y={y + 250} width={24} height={14} rx={5} fill="#5A3A22" stroke={OUT} strokeWidth={2} />
      {/* bare torso when nothing on */}
      {!worn.base && <Rect x={x - 26} y={y + 42} width={52} height={108} rx={12} fill="#F2D2B0" stroke={OUT} strokeWidth={2.5} />}
      {layer(worn.base, 0)}
      {layer(worn.mid, worn.mid === 'puffy' ? 18 : 9)}
      {layer(worn.shell, worn.mid === 'puffy' ? 24 : 15, true)}
      {/* head */}
      <Circle cx={x} cy={y + 22} r={20} fill="#F2D2B0" stroke={OUT} strokeWidth={2.5} />
      <Circle cx={x - 7} cy={y + 20} r={2} fill={OUT} />
      <Circle cx={x + 7} cy={y + 20} r={2} fill={OUT} />
      <Path d={warmth < 32 ? `M${x - 6} ${y + 32} q6 -4 12 0` : warmth > 72 ? `M${x - 6} ${y + 30} h12` : `M${x - 6} ${y + 30} q6 5 12 0`} stroke={OUT} strokeWidth={2} fill="none" />
      {warmth > 72 && <Path d={`M${x + 18} ${y + 8} q3 6 0 9`} stroke="#7FC8F0" strokeWidth={3} fill="none" />}
      {worn.hat && <Path d={`M${x - 21} ${y + 16} Q${x} ${y - 14} ${x + 21} ${y + 16} Z`} fill={GEAR[worn.hat].color} stroke={OUT} strokeWidth={2.5} />}
      {worn.hands && (
        <G>
          <Circle cx={x - 46} cy={y + 146} r={8} fill={GEAR[worn.hands].color} stroke={OUT} strokeWidth={2} />
          <Circle cx={x + 46} cy={y + 146} r={8} fill={GEAR[worn.hands].color} stroke={OUT} strokeWidth={2} />
        </G>
      )}
      {!worn.hands && (
        <G>
          <Circle cx={x - 44} cy={y + 146} r={7} fill="#F2D2B0" stroke={OUT} strokeWidth={2} />
          <Circle cx={x + 44} cy={y + 146} r={7} fill="#F2D2B0" stroke={OUT} strokeWidth={2} />
        </G>
      )}
    </G>
  );
}

export function GearIcon({ id, x, y, s = 1 }: { id: GearId; x: number; y: number; s?: number }) {
  const g = GEAR[id];
  if (g.slot === 'hat') return <Path d={`M${x - 14 * s} ${y + 8 * s} Q${x} ${y - 16 * s} ${x + 14 * s} ${y + 8 * s} Z`} fill={g.color} stroke={OUT} strokeWidth={2} />;
  if (g.slot === 'hands')
    return (
      <G>
        <Rect x={x - 14 * s} y={y - 8 * s} width={11 * s} height={16 * s} rx={4} fill={g.color} stroke={OUT} strokeWidth={2} />
        <Rect x={x + 3 * s} y={y - 8 * s} width={11 * s} height={16 * s} rx={4} fill={g.color} stroke={OUT} strokeWidth={2} />
      </G>
    );
  const puff = g.id === 'puffy';
  return (
    <G>
      <Path d={`M${x - 12 * s} ${y - 12 * s} L${x - 22 * s} ${y + 2 * s} L${x - 16 * s} ${y + 6 * s} L${x - 12 * s} ${y} L${x - 12 * s} ${y + 14 * s} L${x + 12 * s} ${y + 14 * s} L${x + 12 * s} ${y} L${x + 16 * s} ${y + 6 * s} L${x + 22 * s} ${y + 2 * s} L${x + 12 * s} ${y - 12 * s} Z`} fill={g.color} stroke={OUT} strokeWidth={2} />
      {puff && [0, 1].map((i) => <Line key={i} x1={x - 12 * s} y1={y + (i * 7 - 2) * s} x2={x + 12 * s} y2={y + (i * 7 - 2) * s} stroke={OUT} strokeWidth={1.2} />)}
      {g.slot === 'shell' && <Path d={`M${x - 6 * s} ${y - 12 * s} Q${x} ${y - 20 * s} ${x + 6 * s} ${y - 12 * s}`} stroke={OUT} strokeWidth={2} fill={g.color} />}
      {(g.id === 'cottonTee' || g.id === 'cottonHoodie') && (
        <Txt x={x} y={y + 8 * s} s={8} c={OUT}>
          COTTON
        </Txt>
      )}
    </G>
  );
}

export function Meter({ x, y, h, v, label, band, color }: { x: number; y: number; h: number; v: number; label: string; band?: [number, number]; color: string }) {
  const fy = y + h - (h * v) / 100;
  return (
    <G>
      <Rect x={x - 11} y={y} width={22} height={h} rx={8} fill="#1B2229" stroke={OUT} strokeWidth={2.5} />
      {band && <Rect x={x - 11} y={y + h - (h * band[1]) / 100} width={22} height={(h * (band[1] - band[0])) / 100} fill={colors.green} opacity={0.25} />}
      <Rect x={x - 7} y={fy} width={14} height={Math.max(0, y + h - fy - 3)} rx={5} fill={color} />
      <Txt x={x} y={y + h + 16} s={10} c={colors.textDim}>
        {label}
      </Txt>
    </G>
  );
}

/** partner showing the umbles (sitting, shivering) */
export function Partner({ t, signs, care }: { t: number; signs: { shiver: boolean; mumble: boolean; fumble: boolean }; care: Partial<Record<string, boolean>> }) {
  const x = 170;
  const y = 330;
  const warm = care.dry && care.bag;
  const sh = warm ? 0 : Math.sin(t * 38) * 2;
  return (
    <G>
      {care.tent && <Path d={`M${x - 120} ${y + 64} L${x} ${y - 140} L${x + 120} ${y + 64} Z`} fill="#3FA56B" opacity={0.35} stroke={OUT} strokeWidth={2.5} />}
      {care.bag && <Rect x={x - 70} y={y + 40} width={140} height={22} rx={10} fill="#3A6EA5" stroke={OUT} strokeWidth={2} />}
      <G transform={`translate(${sh} 0)`}>
        <Path d={`M${x - 40} ${y + 44} Q${x - 46} ${y - 30} ${x} ${y - 38} Q${x + 46} ${y - 30} ${x + 40} ${y + 44} Z`} fill={care.dry ? '#E2683C' : '#8A8F98'} stroke={OUT} strokeWidth={2.5} />
        {!care.dry && <Path d={`M${x - 18} ${y - 6} q6 10 0 20 M${x + 12} ${y + 2} q6 10 0 20`} stroke="#2A4A6A" strokeWidth={6} opacity={0.4} />}
        <Circle cx={x} cy={y - 60} r={22} fill={warm ? '#F2D2B0' : '#D8C2B8'} stroke={OUT} strokeWidth={2.5} />
        <Path d={`M${x - 8} ${y - 50} q8 -4 16 0`} stroke={OUT} strokeWidth={2} fill="none" />
        {/* hands */}
        <Circle cx={x - 28} cy={y + 8} r={9} fill="#D8C2B8" stroke={signs.shiver ? colors.green : OUT} strokeWidth={signs.shiver ? 3.5 : 2} />
        <Circle cx={x + 28} cy={y + 8} r={9} fill="#D8C2B8" stroke={signs.shiver ? colors.green : OUT} strokeWidth={signs.shiver ? 3.5 : 2} />
        {!warm && [0, 1].map((i) => <Path key={i} d={`M${x - 44 + i * 88} ${y} l${i ? 6 : -6} -3 M${x - 44 + i * 88} ${y + 10} l${i ? 6 : -6} 3`} stroke="#FFFFFF" strokeWidth={2} />)}
        {care.drink && <Rect x={x + 18} y={y - 8} width={14} height={18} rx={3} fill="#F2F5F7" stroke={OUT} strokeWidth={2} />}
      </G>
      {/* mumble bubble */}
      {!care.drink && (
        <G>
          <Path d={`M${x + 30} ${y - 100} h120 a12 12 0 0 1 12 12 v26 a12 12 0 0 1 -12 12 h-90 l-14 14 l2 -14 h-18 a12 12 0 0 1 -12 -12 v-26 a12 12 0 0 1 12 -12 Z`} fill="#F2F5F7" stroke={signs.mumble ? colors.green : OUT} strokeWidth={signs.mumble ? 3.5 : 2.5} />
          <Txt x={x + 96} y={y - 78} s={12} c={OUT}>
            {"mmph… m'fine…"}
          </Txt>
        </G>
      )}
      {/* dropped glove and spilled gear */}
      <G>
        <Rect x={x + 70} y={y + 48} width={18} height={12} rx={4} fill="#3A3F46" stroke={signs.fumble ? colors.green : OUT} strokeWidth={signs.fumble ? 3.5 : 2} transform={`rotate(25 ${x + 79} ${y + 54})`} />
        <Rect x={x + 96} y={y + 52} width={16} height={8} rx={3} fill="#F2C94C" stroke={signs.fumble ? colors.green : OUT} strokeWidth={signs.fumble ? 3 : 2} />
      </G>
    </G>
  );
}
export const SIGN_SPOTS = {
  shiver: { x: 170, y: 338, r: 46 },
  mumble: { x: 266, y: 248, r: 54 },
  fumble: { x: 262, y: 386, r: 34 },
};

export function CareIcon({ id, x, y }: { id: string; x: number; y: number }) {
  if (id === 'tent') return <Path d={`M${x - 20} ${y + 12} L${x} ${y - 16} L${x + 20} ${y + 12} Z`} fill="#3FA56B" stroke={OUT} strokeWidth={2} />;
  if (id === 'dry') return <GearIcon id="fleece" x={x} y={y} s={0.8} />;
  if (id === 'bag') return <Rect x={x - 22} y={y - 8} width={44} height={16} rx={7} fill="#3A6EA5" stroke={OUT} strokeWidth={2} />;
  if (id === 'drink')
    return (
      <G>
        <Rect x={x - 9} y={y - 12} width={18} height={24} rx={4} fill="#F2F5F7" stroke={OUT} strokeWidth={2} />
        <Path d={`M${x - 3} ${y - 16} q-3 -5 0 -9 M${x + 3} ${y - 16} q3 -5 0 -9`} stroke="#E8EEF2" strokeWidth={2} fill="none" />
      </G>
    );
  if (id === 'flask') return <Rect x={x - 10} y={y - 14} width={20} height={28} rx={5} fill="#B8C2CC" stroke={OUT} strokeWidth={2} />;
  return <Path d={`M${x - 14} ${y + 10} l10 -20 l6 10 l8 -6`} stroke="#F2C94C" strokeWidth={4} fill="none" strokeLinecap="round" />;
}
