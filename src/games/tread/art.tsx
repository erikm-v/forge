import { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import type { WheelId, WheelSpec } from './variants';
import { noise, BAND, CALIPER, DIAL, GROOVES, GROOVE_W, RIM, SLOTS, VALVE, WPOS, type Chip, type Sim, type ToolId, type WheelState } from './treadSim';

export const OUT = '#0C1014';
const RUB = '#2A2F35';
const RUB_WORN = '#5E656D';
const STEEL = '#B8C2CC';

const mix = (a: string, b: string, k: number) => {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const kk = Math.max(0, Math.min(1, k));
  const ch = (sh: number) => Math.round(((pa >> sh) & 255) + (((pb >> sh) & 255) - ((pa >> sh) & 255)) * kk);
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
};

export function T({ x, y, text, size = 11, color = colors.text, anchor = 'middle', family = fonts.heavy }: { x: number; y: number; text: string; size?: number; color?: string; anchor?: 'start' | 'middle' | 'end'; family?: string }) {
  return (
    <SvgText x={x} y={y} fontSize={size} fontFamily={family} fill={color} textAnchor={anchor}>
      {text}
    </SvgText>
  );
}

/* ------------------------------------------------------------------ tread face */
/** Looking straight at the tread. Blocks between grooves are shaded by how worn they are. */
export function TreadFace({ spec, directional, scroll = 0 }: { spec: WheelSpec; directional?: boolean; scroll?: number }) {
  const B = BAND;
  const g = spec.g;
  // depth of each rib (shoulder, two centre ribs, shoulder) from the neighbouring grooves
  const ribX = [B.x, GROOVES[0] + GROOVE_W / 2, GROOVES[1] + GROOVE_W / 2, GROOVES[2] + GROOVE_W / 2, GROOVES[3] + GROOVE_W / 2];
  const ribEnd = [GROOVES[0] - GROOVE_W / 2, GROOVES[1] - GROOVE_W / 2, GROOVES[2] - GROOVE_W / 2, GROOVES[3] - GROOVE_W / 2, B.x + B.w];
  const ribD = [g[0], (g[0] + g[1]) / 2, (g[1] + g[2]) / 2, (g[2] + g[3]) / 2, g[3]];
  const rows = 9;
  const rh = B.h / rows;
  return (
    <G>
      <Rect x={B.x - 6} y={B.y - 6} width={B.w + 12} height={B.h + 12} rx={22} fill={OUT} />
      {ribX.map((x0, i) => {
        const worn = 1 - Math.min(1, ribD[i] / 10);
        const fill = mix(RUB, RUB_WORN, worn * 1.1);
        const w = ribEnd[i] - x0;
        return (
          <G key={i}>
            <Rect x={x0} y={B.y} width={w} height={B.h} rx={i === 0 || i === 4 ? 16 : 3} fill={fill} />
            {/* sipes / block cuts fade as the rib wears */}
            {Array.from({ length: rows }, (_, r) => {
              const y = B.y + ((r * rh + scroll) % B.h);
              if (directional) {
                const left = i < 2.5;
                return <Path key={r} d={left ? `M${x0},${y + 10} L${x0 + w},${y}` : `M${x0},${y} L${x0 + w},${y + 10}`} stroke={OUT} strokeWidth={2.4} opacity={0.75 - worn * 0.6} />;
              }
              return <Line key={r} x1={x0 + 2} y1={y} x2={x0 + w - 2} y2={y + (i % 2 ? 6 : -6)} stroke={OUT} strokeWidth={2} opacity={0.7 - worn * 0.65} />;
            })}
          </G>
        );
      })}
      {/* grooves: darker = deeper */}
      {GROOVES.map((x, k) => (
        <G key={k}>
          <Rect x={x - GROOVE_W / 2} y={B.y} width={GROOVE_W} height={B.h} fill={mix('#0A0C0E', '#2A2F35', 1 - g[k] / 10)} />
          {/* tread-wear bars: raised bridges at the bottom of the groove, flush with the tread at 2/32" */}
          {[0.2, 0.55, 0.88].map((f) => (
            <Rect key={f} x={x - GROOVE_W / 2} y={B.y + B.h * f} width={GROOVE_W} height={6} fill={g[k] <= 2 ? mix(RUB, RUB_WORN, 0.9) : '#3A4048'} opacity={g[k] <= 4 ? 1 : 0.35} />
          ))}
        </G>
      ))}
      {spec.cause === 'cup' &&
        [0.12, 0.38, 0.64, 0.88].map((f, i) => (
          <G key={`cup${i}`}>
            <Path d={`M${B.x + 4},${B.y + B.h * f} q${(GROOVES[0] - B.x) / 2},${16} ${GROOVES[0] - B.x - 10},0`} fill={RUB_WORN} opacity={0.9} />
            <Path d={`M${GROOVES[3] + 10},${B.y + B.h * (f + 0.06)} q${(B.x + B.w - GROOVES[3]) / 2},${16} ${B.x + B.w - GROOVES[3] - 14},0`} fill={RUB_WORN} opacity={0.9} />
          </G>
        ))}
      {directional &&
        [0.3, 0.75].map((f) => (
          <Path key={f} d={`M${B.x + B.w / 2 - 14},${B.y + B.h * f + 10} l14,-14 l14,14`} stroke={colors.gold} strokeWidth={4} fill="none" strokeLinecap="round" />
        ))}
      <T x={B.x + 8} y={B.y - 12} text="OUTER" size={11} color={colors.textDim} anchor="start" />
      <T x={B.x + B.w / 2} y={B.y - 12} text="CENTER" size={11} color={colors.textDim} />
      <T x={B.x + B.w - 8} y={B.y - 12} text="INNER" size={11} color={colors.textDim} anchor="end" />
    </G>
  );
}

/** Sidewall strip with the max-pressure print and the valve stem. */
export function Sidewall({ psiMax = 51 }: { psiMax?: number }) {
  return (
    <G>
      <Rect x={300} y={404} width={92} height={74} rx={10} fill="#22272D" stroke={OUT} strokeWidth={2} />
      <T x={332} y={432} text={`MAX PRESS`} size={10.5} color="#8E99A4" />
      <T x={332} y={446} text={`${psiMax} PSI`} size={10.5} color="#8E99A4" />
      <Rect x={VALVE.x - 4} y={VALVE.y - 4} width={8} height={22} rx={2} fill="#14181C" stroke={OUT} strokeWidth={1.5} />
      <Rect x={VALVE.x - 3} y={VALVE.y - 8} width={6} height={6} rx={1} fill={STEEL} />
    </G>
  );
}

/* ------------------------------------------------------------------ tools */
export function ToolArt({ id, x, y, seated, active }: { id: ToolId; x: number; y: number; seated?: boolean; active?: boolean }) {
  const ring = active ? <Circle cx={x} cy={y} r={30} fill="none" stroke={colors.gold} strokeWidth={2.5} strokeDasharray="6 5" /> : null;
  if (id === 'gauge')
    return (
      <G>
        {ring}
        <G transform={`translate(${x} ${y})`}>
          <Rect x={-26} y={-6} width={52} height={8} rx={2} fill={STEEL} stroke={OUT} strokeWidth={1.8} />
          <Rect x={-6} y={-46} width={12} height={42} rx={4} fill="#E8C33A" stroke={OUT} strokeWidth={2} />
          <Rect x={-2} y={-62} width={4} height={18} fill={seated ? '#FFFFFF' : '#DDE3E8'} stroke={OUT} strokeWidth={1.2} />
          <Rect x={-1} y={2} width={2} height={seated ? 4 : 10} fill={STEEL} stroke={OUT} strokeWidth={0.8} />
          {!seated && <T x={0} y={26} text="GAUGE" size={10.5} color={colors.textDim} />}
        </G>
      </G>
    );
  if (id === 'penny' || id === 'quarter') {
    const r = id === 'penny' ? 15 : 18;
    return (
      <G>
        {ring}
        <Circle cx={x} cy={y} r={r} fill={id === 'penny' ? '#C2703A' : '#C9CED3'} stroke={OUT} strokeWidth={2} />
        <Circle cx={x} cy={y + 2} r={r * 0.45} fill={id === 'penny' ? '#9A5428' : '#9AA2AA'} />
        {!seated && <T x={x} y={y + r + 13} text={id === 'penny' ? 'PENNY' : 'QUARTER'} size={10.5} color={colors.textDim} />}
      </G>
    );
  }
  return (
    <G>
      {ring}
      <G transform={`translate(${x} ${y})`}>
        <Rect x={-10} y={-20} width={20} height={30} rx={6} fill="#30363D" stroke={OUT} strokeWidth={2} />
        <Rect x={-5} y={10} width={10} height={10} rx={2} fill={STEEL} stroke={OUT} strokeWidth={1.5} />
        <Path d="M0,-20 q0,-14 20,-16" stroke="#1E2328" strokeWidth={5} fill="none" strokeLinecap="round" />
        {!seated && <T x={0} y={36} text="INFLATOR" size={10.5} color={colors.textDim} />}
      </G>
    </G>
  );
}

/** Magnified read-out of a tread depth gauge sitting in a groove. */
export function GaugeInset({ depth, anim, groove }: { depth: number; anim: number; groove: number }) {
  const x0 = 26;
  const u = 12.4;
  const shown = depth * Math.min(1, anim * 1.4);
  return (
    <G>
      <Rect x={10} y={124} width={282} height={84} rx={12} fill="#0B1117" stroke={colors.gold} strokeWidth={2} />
      <T x={20} y={142} text={`GAUGE · ${['OUTER', 'CENTER', 'CENTER', 'INNER'][groove]} GROOVE`} size={11} color={colors.gold} anchor="start" />
      <T x={282} y={142} text={'32nds of an inch'} size={10.5} color={colors.textDim} anchor="end" />
      {/* scale */}
      <Rect x={x0 - 4} y={150} width={u * 20 + 8} height={26} rx={4} fill="#E8C33A" />
      {Array.from({ length: 21 }, (_, i) => (
        <Line key={i} x1={x0 + i * u} y1={150} x2={x0 + i * u} y2={i % 2 ? 158 : 164} stroke={OUT} strokeWidth={i % 2 ? 1.2 : 1.8} />
      ))}
      {Array.from({ length: 11 }, (_, i) => (
        <T key={i} x={x0 + i * 2 * u} y={175} text={String(i * 2)} size={10.5} color={OUT} />
      ))}
      {/* barrel edge = reading */}
      <Rect x={x0 + shown * u - 1.5} y={146} width={3} height={36} fill={colors.red} />
      <Path d={`M${x0 + shown * u - 6},${190} l6,-8 l6,8 Z`} fill={colors.red} />
      <T x={x0 + 10 * u} y={203} text="Read where the red edge sits" size={10.5} color={colors.textDim} />
    </G>
  );
}

/** Magnified coin in a groove, head down. Rubber covers it up to the tread depth. */
export function CoinInset({ coin, depth, groove }: { coin: 'penny' | 'quarter'; depth: number; groove: number }) {
  const cx = 110;
  const r = coin === 'penny' ? 54 : 62;
  const edge = 204;
  const cy = edge - r;
  const px = 7.5; // 1/32" in px
  const headTop = edge - (coin === 'penny' ? 2 : 4) * px;
  const rubberTop = edge - depth * px;
  return (
    <G>
      <Rect x={10} y={110} width={282} height={98} rx={12} fill="#0B1117" stroke={colors.gold} strokeWidth={2} />
      <G>
        <Circle cx={cx} cy={cy} r={r} fill={coin === 'penny' ? '#C2703A' : '#C9CED3'} stroke={OUT} strokeWidth={2} />
        {/* the head, upside down: crown nearest the inserted edge */}
        <Path
          d={`M${cx - 14},${headTop - 34} Q${cx - 18},${headTop - 6} ${cx},${headTop} Q${cx + 17},${headTop - 4} ${cx + 15},${headTop - 30} Q${cx + 6},${headTop - 40} ${cx - 14},${headTop - 34} Z`}
          fill={coin === 'penny' ? '#8E4A20' : '#8A929A'}
          stroke={OUT}
          strokeWidth={1.2}
        />
        <Line x1={cx - 30} y1={headTop} x2={cx + 30} y2={headTop} stroke="#FFFFFF" strokeWidth={1} strokeDasharray="3 3" opacity={0.7} />
        {/* tread blocks either side cover the coin up to the depth */}
        <Rect x={10} y={rubberTop} width={282} height={edge - rubberTop + 4} fill="#1E2328" opacity={0.96} />
        <Line x1={10} y1={rubberTop} x2={292} y2={rubberTop} stroke="#6A727A" strokeWidth={2} />
      </G>
      <T x={196} y={130} text={coin === 'penny' ? 'PENNY · head down' : 'QUARTER · head down'} size={11} color={colors.gold} anchor="start" />
      <T x={196} y={148} text={['outer groove', 'center groove', 'center groove', 'inner groove'][groove]} size={10.5} color={colors.textDim} anchor="start" />
      <T x={196} y={168} text={coin === 'penny' ? 'Crown = 2/32"' : 'Crown = 4/32"'} size={10.5} color={colors.textDim} anchor="start" />
      <T x={196} y={186} text={rubberTop < headTop ? 'Crown hidden' : 'Whole head shows'} size={11} color={rubberTop < headTop ? colors.green : colors.red} anchor="start" />
    </G>
  );
}

/** Inflator gauge dial (0-60 psi) with + / − hold buttons. */
export function PressureDial({ psi, up, dn, airing }: { psi: number; up: { x: number; y: number; w: number; h: number }; dn: { x: number; y: number; w: number; h: number }; airing: number }) {
  const D = DIAL;
  const ang = (v: number) => ((-220 + (260 * v) / 60) * Math.PI) / 180;
  const n = { x: D.x + Math.cos(ang(psi)) * (D.r - 8), y: D.y + Math.sin(ang(psi)) * (D.r - 8) };
  return (
    <G>
      <Circle cx={D.x} cy={D.y} r={D.r + 4} fill="#1B2229" stroke={OUT} strokeWidth={2.5} />
      <Circle cx={D.x} cy={D.y} r={D.r} fill="#F2EEE8" />
      {Array.from({ length: 61 }, (_, i) => {
        if (i % 1 !== 0) return null;
        const a = ang(i);
        const long = i % 10 === 0;
        const mid = i % 5 === 0;
        const r1 = D.r - 2;
        const r2 = D.r - (long ? 10 : mid ? 7 : 4);
        return <Line key={i} x1={D.x + Math.cos(a) * r1} y1={D.y + Math.sin(a) * r1} x2={D.x + Math.cos(a) * r2} y2={D.y + Math.sin(a) * r2} stroke={OUT} strokeWidth={long ? 1.8 : 0.8} />;
      })}
      {[0, 20, 40, 60].map((v) => (
        <T key={v} x={D.x + Math.cos(ang(v)) * (D.r - 19)} y={D.y + Math.sin(ang(v)) * (D.r - 19) + 4} text={String(v)} size={10.5} color={OUT} />
      ))}
      <Line x1={D.x} y1={D.y} x2={n.x} y2={n.y} stroke={colors.red} strokeWidth={2.6} strokeLinecap="round" />
      <Circle cx={D.x} cy={D.y} r={3.5} fill={OUT} />
      <T x={D.x} y={D.y + 22} text="PSI" size={10.5} color={OUT} />
      <Rect x={up.x} y={up.y} width={up.w} height={up.h} rx={8} fill={airing > 0 ? '#2E4A2E' : '#1E252C'} stroke={colors.green} strokeWidth={2} />
      <T x={up.x + up.w / 2} y={up.y + 20} text="+ AIR" size={12} />
      <Rect x={dn.x} y={dn.y} width={dn.w} height={dn.h} rx={8} fill={airing < 0 ? '#4A2E2E' : '#1E252C'} stroke={colors.red} strokeWidth={2} />
      <T x={dn.x + dn.w / 2} y={dn.y + 20} text="− AIR" size={12} />
    </G>
  );
}

/* ------------------------------------------------------------------ overview + sticker */
export function Overview({ s, pulse }: { s: Sim; pulse: number }) {
  const car = s.car;
  const n = s.listen > 0 ? s.listen : 0;
  return (
    <G>
      <Rect x={112} y={10} width={76} height={106} rx={22} fill={colors.blue} stroke={OUT} strokeWidth={2.5} />
      <Rect x={120} y={30} width={60} height={22} rx={6} fill="#9ED4F5" stroke={OUT} strokeWidth={1.5} />
      <T x={150} y={80} text={car.drive} size={13} color={OUT} family={fonts.brand} />
      <T x={150} y={104} text="▲ FRONT" size={10} color={OUT} />
      {(['FL', 'FR', 'RL', 'RR'] as WheelId[]).map((id) => {
        const p = WPOS[id];
        const ws = s.w[id];
        const sel = s.sel === id && s.stage !== 'rotate';
        const fin = s.stage === 'brakes' ? !!ws.pad : !!ws.tread;
        const wide = car.sizes && id[0] === 'R';
        return (
          <G key={id}>
            {sel && <Rect x={p.x - 18} y={p.y - 24} width={36} height={48} rx={10} fill="none" stroke={colors.gold} strokeWidth={2.5} opacity={0.6 + pulse * 0.4} />}
            <Rect x={p.x - (wide ? 11 : 9)} y={p.y - 17} width={wide ? 22 : 18} height={34} rx={5} fill={fin ? '#3C4A3A' : '#1E2328'} stroke={OUT} strokeWidth={2} />
            <T x={p.x + (id[1] === 'L' ? -30 : 30)} y={p.y + 4} text={id} size={11} color={sel ? colors.gold : colors.textDim} />
            {fin && <Circle cx={p.x} cy={p.y} r={6} fill={colors.green} stroke={OUT} strokeWidth={1.5} />}
          </G>
        );
      })}
      {/* road-test noise bubble */}
      {n > 0 &&
        (() => {
          const nz = noise(s);
          if (nz.kind === 'none') return <T x={150} y={128} text="quiet stops" size={11} color={colors.green} />;
          const y = nz.axle === 'F' ? 32 : 92;
          const word = nz.kind === 'grind' ? 'GRRRIND' : nz.kind === 'squeal' ? 'SQUEEE' : n > 1.6 ? 'scrrr…' : '(gone)';
          const col = nz.kind === 'grind' ? colors.red : nz.kind === 'squeal' ? colors.gold : '#9AA6B2';
          return (
            <G opacity={Math.min(1, n * 2)}>
              <Rect x={4} y={y - 14} width={70} height={24} rx={12} fill={col} stroke={OUT} strokeWidth={2} />
              <T x={39} y={y + 3} text={word} size={11} color={OUT} />
            </G>
          );
        })()}
      {/* door-jamb sticker */}
      <Rect x={248} y={8} width={144} height={60} rx={8} fill="#F2EEE8" stroke={OUT} strokeWidth={2} />
      <T x={320} y={23} text="DOOR STICKER · COLD" size={10} color={OUT} />
      <T x={320} y={42} text={`FRONT ${car.sticker.front} PSI`} size={12} color={OUT} />
      <T x={320} y={60} text={`REAR ${car.sticker.rear} PSI`} size={12} color={OUT} />
    </G>
  );
}

export function TestButton({ s, x, y, w, h }: { s: Sim; x: number; y: number; w: number; h: number }) {
  return (
    <G>
      <Rect x={x} y={y} width={w} height={h} rx={10} fill={s.listen > 0 ? '#2E3A46' : '#1E252C'} stroke={s.listened ? '#46525E' : colors.gold} strokeWidth={2} />
      <T x={x + w / 2} y={y + h / 2 + 4} text={s.listen > 0 ? 'LISTENING…' : '▶ ROAD TEST'} size={12} />
    </G>
  );
}

/* ------------------------------------------------------------------ brake view */
export function BrakeView({ w, dark }: { w: WheelState; dark: boolean }) {
  const R = RIM;
  const a0 = w.rimA;
  const sp = w.spec;
  void dark;
  return (
    <G>
      {/* tire, then rotor + caliper seen through the rim windows */}
      <Circle cx={R.x} cy={R.y} r={R.r + 22} fill={RUB} stroke={OUT} strokeWidth={3} />
      <Circle cx={R.x} cy={R.y} r={R.r} fill="#14181C" />
      <Circle cx={R.x} cy={R.y} r={R.r * 0.8} fill={sp.scored ? '#8E979F' : '#A9B3BC'} stroke={OUT} strokeWidth={2} />
      {sp.scored && [0.5, 0.58, 0.66, 0.73].map((k) => <Circle key={k} cx={R.x} cy={R.y} r={R.r * k} fill="none" stroke="#5E666E" strokeWidth={1.6} />)}
      <Circle cx={R.x} cy={R.y} r={R.r * 0.3} fill="#6E7881" stroke={OUT} strokeWidth={2} />
      <Rect x={CALIPER.x - 16} y={CALIPER.y - 36} width={34} height={72} rx={10} fill="#C8302C" stroke={OUT} strokeWidth={2.5} />
      <Rect x={CALIPER.x - 22} y={CALIPER.y - 30} width={6} height={60} rx={2} fill="#3A3026" />
      <Rect x={CALIPER.x - 22 - Math.max(1, sp.pad * 1.4)} y={CALIPER.y - 30} width={Math.max(1, sp.pad * 1.4)} height={60} rx={1} fill="#7A5A3A" />
      {/* rim face with five spokes: drawn as the face with five window cut-outs */}
      <G transform={`rotate(${a0} ${R.x} ${R.y})`}>
        <Path
          fillRule="evenodd"
          d={[
            `M${R.x - R.r},${R.y} A${R.r},${R.r} 0 1 0 ${R.x + R.r},${R.y} A${R.r},${R.r} 0 1 0 ${R.x - R.r},${R.y} Z`,
            ...Array.from({ length: 5 }, (_, i) => {
              const c = ((i * 72 + 36) * Math.PI) / 180;
              const span = (22 * Math.PI) / 180;
              const r1 = R.r * 0.36;
              const r2 = R.r * 0.9;
              const p = (rr: number, a: number) => `${R.x + Math.cos(a) * rr},${R.y + Math.sin(a) * rr}`;
              return `M${p(r1, c - span * 0.6)} L${p(r2, c - span)} A${r2},${r2} 0 0 1 ${p(r2, c + span)} L${p(r1, c + span * 0.6)} Z`;
            }),
          ].join(' ')}
          fill="#C9D1D8"
          stroke={OUT}
          strokeWidth={2.5}
        />
        <Circle cx={R.x} cy={R.y} r={R.r * 0.22} fill="#9AA4AE" stroke={OUT} strokeWidth={2} />
        {[0, 1, 2, 3, 4].map((i) => {
          const a = ((i * 72) * Math.PI) / 180;
          return <Circle key={i} cx={R.x + Math.cos(a) * R.r * 0.14} cy={R.y + Math.sin(a) * R.r * 0.14} r={4} fill="#5E666E" stroke={OUT} strokeWidth={1.2} />;
        })}
      </G>
      <T x={R.x - 30} y={140} text="drag around the wheel to spin it" size={11} color={colors.textDim} />
    </G>
  );
}

/** Magnified pad: backing plate, friction material, a mm ruler. */
export function PadInset({ spec }: { spec: WheelSpec }) {
  const x = 282;
  const y = 130;
  const u = 7.2;
  const plate = x + 12;
  const fr = plate + 10;
  const fw = spec.pad * u;
  return (
    <G>
      <Rect x={x - 6} y={y - 6} width={118} height={170} rx={12} fill="#0B1117" stroke={colors.gold} strokeWidth={2} />
      <T x={x + 53} y={y + 10} text="PAD · mm" size={11} color={colors.gold} />
      {/* rotor face */}
      <Rect x={fr + fw + 1} y={y + 22} width={100 - (fr + fw + 1 - x)} height={86} fill={spec.scored ? '#8E979F' : '#B8C2CC'} />
      {spec.scored && [0, 1, 2, 3, 4, 5].map((k) => <Line key={k} x1={fr + fw + 2} y1={y + 30 + k * 13} x2={x + 104} y2={y + 30 + k * 13} stroke="#5E666E" strokeWidth={1.6} />)}
      <Rect x={plate} y={y + 22} width={10} height={86} fill="#5E666E" stroke={OUT} strokeWidth={1.5} />
      {fw > 0 && <Rect x={fr} y={y + 28} width={fw} height={74} fill="#8A6440" stroke={OUT} strokeWidth={1.2} />}
      {spec.pad <= 3 && spec.pad > 1 && <Path d={`M${fr},${y + 104} l${3 * u},0 l2,-5`} stroke="#DDE3E8" strokeWidth={1.6} fill="none" />}
      {/* ruler from the backing plate */}
      <Rect x={fr} y={y + 114} width={12 * u + 4} height={22} fill="#E8C33A" />
      {Array.from({ length: 13 }, (_, i) => (
        <Line key={i} x1={fr + i * u} y1={y + 114} x2={fr + i * u} y2={y + (i % 2 ? 120 : 124)} stroke={OUT} strokeWidth={i % 2 ? 1 : 1.5} />
      ))}
      {[0, 4, 8, 12].map((v) => (
        <T key={v} x={fr + v * u} y={y + 134} text={String(v)} size={10.5} color={OUT} />
      ))}
      <T x={x + 53} y={y + 156} text={spec.pad <= 1 ? 'metal on metal' : 'friction only'} size={10.5} color={spec.pad <= 1 ? colors.red : colors.textDim} />
    </G>
  );
}

/* ------------------------------------------------------------------ rotation view */
export function RotateView({ s, heldSlot, hx, hy }: { s: Sim; heldSlot: WheelId | null; hx: number; hy: number }) {
  const car = s.car;
  const tok = (orig: WheelId, x: number, y: number, lifted: boolean) => {
    const wide = car.sizes && orig[0] === 'R';
    const w = wide ? 50 : 40;
    return (
      <G key={`t${orig}`}>
        <Rect x={x - w / 2 + (lifted ? 4 : 0)} y={y - 46 + (lifted ? 6 : 0)} width={w} height={92} rx={12} fill="#000" opacity={lifted ? 0.35 : 0} />
        <Rect x={x - w / 2} y={y - 46} width={w} height={92} rx={12} fill={RUB} stroke={lifted ? colors.gold : OUT} strokeWidth={lifted ? 3 : 2.5} />
        {[0, 1, 2, 3, 4, 5].map((k) => (
          <Line key={k} x1={x - w / 2 + 4} y1={y - 38 + k * 15} x2={x + w / 2 - 4} y2={y - 34 + k * 15} stroke="#14181C" strokeWidth={2.5} />
        ))}
        <Rect x={x - 17} y={y - 11} width={34} height={22} rx={6} fill="#F2EEE8" stroke={OUT} strokeWidth={1.5} />
        <T x={x} y={y + 5} text={orig} size={12} color={OUT} />
        {car.directional && <Path d={`M${x - 9},${y - 22} l9,-10 l9,10`} stroke={colors.gold} strokeWidth={3.5} fill="none" strokeLinecap="round" />}
        {car.sizes && <T x={x} y={y + 32} text={wide ? car.sizes.rear : car.sizes.front} size={10.5} color="#F2EEE8" />}
      </G>
    );
  };
  return (
    <G>
      <Rect x={136} y={140} width={120} height={350} rx={40} fill={colors.blue} stroke={OUT} strokeWidth={3} />
      <Rect x={150} y={196} width={92} height={48} rx={10} fill="#9ED4F5" stroke={OUT} strokeWidth={2} />
      <Rect x={150} y={400} width={92} height={36} rx={10} fill="#9ED4F5" stroke={OUT} strokeWidth={2} />
      <T x={196} y={170} text="▲ FRONT" size={11} color={OUT} />
      <T x={196} y={330} text={car.drive} size={16} color={OUT} family={fonts.brand} />
      {(['FL', 'FR', 'RL', 'RR'] as WheelId[]).map((slot) => (
        <G key={slot}>
          <Rect x={SLOTS[slot].x - 30} y={SLOTS[slot].y - 54} width={60} height={108} rx={14} fill="none" stroke="#46525E" strokeWidth={2} strokeDasharray="6 5" />
          <T x={SLOTS[slot].x} y={SLOTS[slot].y + 72} text={`${slot} spot`} size={10.5} color={colors.textDim} />
        </G>
      ))}
      {/* arrows: where each tire came from */}
      {(['FL', 'FR', 'RL', 'RR'] as WheelId[]).map((slot) => {
        const orig = s.slots[slot];
        if (orig === slot) return null;
        const a = SLOTS[orig];
        const b = SLOTS[slot];
        const ang = Math.atan2(b.y - a.y, b.x - a.x);
        const ex = b.x - Math.cos(ang) * 30;
        const ey = b.y - Math.sin(ang) * 30;
        return (
          <G key={`a${slot}`} opacity={0.85}>
            <Line x1={a.x + Math.cos(ang) * 26} y1={a.y + Math.sin(ang) * 26} x2={ex} y2={ey} stroke={colors.gold} strokeWidth={3} strokeDasharray="7 5" />
            <Path d={`M${ex},${ey} l${-Math.cos(ang - 0.5) * 12},${-Math.sin(ang - 0.5) * 12} M${ex},${ey} l${-Math.cos(ang + 0.5) * 12},${-Math.sin(ang + 0.5) * 12}`} stroke={colors.gold} strokeWidth={3} strokeLinecap="round" />
          </G>
        );
      })}
      {(['FL', 'FR', 'RL', 'RR'] as WheelId[]).map((slot) => (slot === heldSlot ? null : tok(s.slots[slot], SLOTS[slot].x, SLOTS[slot].y, false)))}
      {heldSlot && tok(s.slots[heldSlot], hx, hy, true)}
    </G>
  );
}

/* ------------------------------------------------------------------ chips */
export function ChipArt({ c, x, y, lifted, dim }: { c: Chip; x?: number; y?: number; lifted?: boolean; dim?: boolean }) {
  const cx = x ?? c.x;
  const cy = y ?? c.y;
  return (
    <G opacity={dim ? 0.35 : 1}>
      {lifted && <Rect x={cx + 3} y={cy + 6} width={c.w} height={c.h} rx={10} fill="#000" opacity={0.35} />}
      <Rect x={cx} y={cy} width={c.w} height={c.h} rx={10} fill={c.color} stroke={OUT} strokeWidth={2.5} />
      <Circle cx={cx + 12} cy={cy + c.h / 2} r={4} fill={OUT} />
      <T x={cx + c.w / 2 + 6} y={cy + c.h / 2 + 4.5} text={c.label} size={12} color={OUT} />
    </G>
  );
}

/** Tags already placed on the current tire. */
export function PlacedTags({ labels }: { labels: { text: string; color: string }[] }) {
  return (
    <G>
      {labels.map((l, i) => (
        <G key={l.text} transform={`translate(${BAND.x + BAND.w / 2} ${BAND.y + 40 + i * 34}) rotate(${i % 2 ? 4 : -4})`}>
          <Rect x={-66} y={-14} width={132} height={28} rx={8} fill={l.color} stroke={OUT} strokeWidth={2.5} />
          <T x={0} y={5} text={l.text} size={12} color={OUT} />
        </G>
      ))}
    </G>
  );
}
