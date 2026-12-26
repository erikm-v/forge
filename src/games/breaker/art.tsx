import { Circle, Ellipse, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import {
  BR_COL,
  BR_ROWS,
  CALL_BTN,
  DEV,
  GF_RESET,
  GF_TEST,
  MAIN_BR,
  PANEL,
  POP,
  POP_X,
  ROOMS,
  breakerLabel,
  breakerXY,
  devicePowered,
  mainXY,
  outletLive,
  roomLit,
  type DevKind,
  type RoomId,
  type Sim,
} from './sim';

export const OUT = '#0C1014';

export function Txt({ x, y, text, size = 11, color = colors.text, anchor = 'middle' }: { x: number; y: number; text: string; size?: number; color?: string; anchor?: 'start' | 'middle' | 'end' }) {
  return (
    <SvgText x={x} y={y} fontSize={size} fontFamily={fonts.heavy} fontWeight="800" fill={color} textAnchor={anchor}>
      {text}
    </SvgText>
  );
}

/** small appliance icon centred at (x, y), about 30 x 30 */
export function DevIcon({ kind, x, y, on, t }: { kind: DevKind; x: number; y: number; on: boolean; t: number }) {
  const st = { stroke: OUT, strokeWidth: 2 };
  const glow = on ? 1 : 0;
  let body;
  switch (kind) {
    case 'heater':
      body = (
        <G>
          <Rect x={-13} y={-14} width={26} height={26} rx={4} fill="#D9DEE3" {...st} />
          {[-7, 0, 7].map((dx) => (
            <Rect key={dx} x={dx - 2} y={-10} width={4} height={18} rx={2} fill={on ? '#FF7A1A' : '#5D6B78'} opacity={on ? 0.7 + 0.3 * Math.sin(t * 6 + dx) : 1} />
          ))}
        </G>
      );
      break;
    case 'tv':
      body = (
        <G>
          <Rect x={-15} y={-12} width={30} height={20} rx={2} fill="#1B2229" {...st} />
          <Rect x={-12} y={-9} width={24} height={14} fill={on ? '#5FB0F0' : '#2A333C'} />
          <Path d="M-6,10 h12" {...st} strokeWidth={3} />
        </G>
      );
      break;
    case 'console':
      body = (
        <G>
          <Rect x={-14} y={-6} width={28} height={12} rx={3} fill="#2A2F35" {...st} />
          <Circle cx={8} cy={0} r={2} fill={on ? colors.green : '#555'} />
        </G>
      );
      break;
    case 'lamp':
      body = (
        <G>
          {on && <Circle cx={0} cy={-6} r={14} fill={colors.gold} opacity={0.25} />}
          <Path d="M-8,-2 L-4,-12 L4,-12 L8,-2 Z" fill={on ? colors.gold : '#8A7A4A'} {...st} />
          <Path d="M0,-2 V10 M-6,12 h12" {...st} strokeWidth={2.5} />
        </G>
      );
      break;
    case 'microwave':
    case 'toaster':
      body = (
        <G>
          <Rect x={-15} y={-11} width={30} height={22} rx={3} fill={kind === 'toaster' ? '#9AA3AC' : '#D9DEE3'} {...st} />
          <Rect x={-12} y={-8} width={18} height={16} rx={2} fill={on ? (kind === 'toaster' ? '#FF7A1A' : '#F5E08A') : '#2A333C'} opacity={on ? 0.85 : 1} />
          <Circle cx={10} cy={-3} r={2} fill={OUT} />
          <Circle cx={10} cy={4} r={2} fill={OUT} />
        </G>
      );
      break;
    case 'coffee':
      body = (
        <G>
          <Rect x={-10} y={-13} width={20} height={6} fill="#2A2F35" {...st} />
          <Rect x={-10} y={-7} width={5} height={18} fill="#2A2F35" {...st} />
          <Path d="M-3,0 h11 v9 h-11 Z" fill={on ? '#7A4A22' : '#B8C2CC'} {...st} />
          <Rect x={-12} y={10} width={24} height={3} fill="#2A2F35" />
        </G>
      );
      break;
    case 'slow':
      body = (
        <G>
          <Ellipse cx={0} cy={-6} rx={14} ry={4} fill="#5D6B78" {...st} />
          <Path d="M-14,-6 v12 q14,8 28,0 v-12" fill={on ? '#C8312E' : '#7A3A38'} {...st} />
        </G>
      );
      break;
    case 'hairdryer':
      body = (
        <G>
          <Path d="M-14,-8 h20 a7,7 0 0 1 0,14 h-20 Z" fill={colors.blue} {...st} />
          <Path d="M0,6 l-3,9 h6 Z" fill={colors.blue} {...st} />
          {on && <Path d="M-16,-5 h-6 M-16,0 h-8 M-16,4 h-6" stroke="#CDE8FF" strokeWidth={2} />}
        </G>
      );
      break;
    case 'vac':
      body = (
        <G>
          <Rect x={-11} y={-10} width={22} height={22} rx={6} fill="#D9A92E" {...st} />
          <Rect x={-11} y={-14} width={22} height={6} rx={3} fill="#2A2F35" {...st} />
          <Path d="M11,0 q10,0 10,10" stroke="#2A2F35" strokeWidth={3} fill="none" />
        </G>
      );
      break;
    case 'radio':
      body = (
        <G>
          <Rect x={-13} y={-8} width={26} height={16} rx={3} fill="#7A4A3A" {...st} />
          <Circle cx={-5} cy={0} r={4} fill="#2A2F35" />
          <Path d="M5,-8 l6,-8" {...st} />
        </G>
      );
      break;
    case 'fridge':
      body = (
        <G>
          <Rect x={-10} y={-15} width={20} height={30} rx={3} fill="#E9EEF2" {...st} />
          <Line x1={-10} y1={-3} x2={10} y2={-3} {...st} />
          <Line x1={6} y1={-11} x2={6} y2={-6} {...st} />
        </G>
      );
      break;
    case 'lights':
      body = (
        <G>
          <Path d="M-15,-6 q15,10 30,0" stroke="#2A5A2A" strokeWidth={2} fill="none" />
          {[-12, -4, 4, 12].map((dx, k) => (
            <Ellipse key={dx} cx={dx} cy={-1 + (dx === -4 || dx === 4 ? 3 : 0)} rx={3} ry={5} fill={on ? [colors.red, colors.gold, colors.green, colors.blue][k] : '#4A4A4A'} stroke={OUT} strokeWidth={1.2} />
          ))}
        </G>
      );
      break;
    case 'inflatable':
      body = (
        <G>
          <Circle cx={0} cy={4} r={10} fill={on ? '#F6F8FA' : '#8A949E'} {...st} />
          <Circle cx={0} cy={-10} r={6} fill={on ? '#F6F8FA' : '#8A949E'} {...st} />
          <Path d="M-2,-11 h0.1 M2,-11 h0.1" stroke={OUT} strokeWidth={2} strokeLinecap="round" />
        </G>
      );
      break;
    case 'strip':
      body = (
        <G>
          <Rect x={-16} y={-6} width={32} height={12} rx={4} fill="#E9EEF2" {...st} />
          {[-9, 0, 9].map((dx) => (
            <Rect key={dx} x={dx - 2.5} y={-3} width={5} height={6} rx={1} fill={OUT} />
          ))}
          <Circle cx={14} cy={-9} r={2.5} fill={on ? colors.red : '#555'} />
        </G>
      );
      break;
    case 'charger':
      body = <Rect x={-5} y={-7} width={10} height={14} rx={2} fill="#E9EEF2" {...st} />;
      break;
  }
  return (
    <G transform={`translate(${x} ${y})`}>
      {glow > 0 && kind !== 'lamp' && kind !== 'strip' && kind !== 'charger' && <Circle cx={0} cy={0} r={18} fill={colors.gold} opacity={0.08} />}
      {body}
    </G>
  );
}

export function Plan({ s, t, heldDev }: { s: Sim; t: number; heldDev: number }) {
  return (
    <G>
      <Rect x={4} y={6} width={392} height={322} rx={6} fill="#141A20" />
      {(Object.keys(ROOMS) as RoomId[]).map((id) => {
        const r = ROOMS[id];
        const lit = roomLit(s, id);
        return (
          <G key={id}>
            <Rect x={r.x} y={r.y} width={r.w} height={r.h} fill={r.outside ? (lit ? '#3A5A2E' : '#1E2A1C') : lit ? '#56503F' : '#1F252B'} stroke="#0C1014" strokeWidth={r.outside ? 0 : 5} />
            {lit && <Circle cx={r.light.x} cy={r.light.y} r={20} fill={colors.gold} opacity={0.18} />}
            <Circle cx={r.light.x} cy={r.light.y} r={6} fill={lit ? colors.gold : '#3A3A3A'} stroke={OUT} strokeWidth={1.5} />
            <Txt x={r.x + 8} y={r.y + 17} text={r.name} size={11} color={lit ? '#E9E1CF' : colors.textMute} anchor="start" />
          </G>
        );
      })}
      {/* cords */}
      {s.devices.map((d, i) => {
        if (!d.plug || i === heldDev) return null;
        const to = d.plug.kind === 'outlet' ? s.outlets.find((o) => o.id === (d.plug as { id: string }).id)! : s.devices[d.plug.i];
        return <Path key={`c${i}`} d={`M${d.x},${d.y + 8} Q${(d.x + to.x) / 2},${Math.max(d.y, to.y) + 18} ${to.x},${to.y}`} stroke="#11161B" strokeWidth={3} fill="none" opacity={0.9} />;
      })}
      {/* outlets */}
      {s.outlets.map((o) => (
        <G key={o.id}>
          <Rect x={o.x - 7} y={o.y - 9} width={14} height={18} rx={2} fill={o.scorched ? '#6A4A30' : '#E9EEF2'} stroke={OUT} strokeWidth={2} />
          {o.gfci ? (
            <G>
              <Rect x={o.x - 4} y={o.y - 2} width={3.5} height={4} fill="#2A2F35" />
              <Rect x={o.x + 0.5} y={o.y - 2} width={3.5} height={4} fill={colors.red} />
            </G>
          ) : (
            <Path d={`M${o.x - 2},${o.y - 5} v3 M${o.x + 2},${o.y - 5} v3 M${o.x - 2},${o.y + 2} v3 M${o.x + 2},${o.y + 2} v3`} stroke={OUT} strokeWidth={1.4} />
          )}
          {o.scorched && (
            <G>
              <Ellipse cx={o.x} cy={o.y - 9} rx={9} ry={5} fill="#2A1A10" opacity={0.7} />
              {[0, 1, 2].map((k) => {
                const ph = (t * 0.5 + k / 3) % 1;
                return <Circle key={k} cx={o.x - ph * 14 + Math.sin(ph * 6) * 4} cy={o.y - 12 - ph * 40} r={3 + ph * 8} fill="#9AA3AC" opacity={(1 - ph) * 0.55} />;
              })}
            </G>
          )}
        </G>
      ))}
      {s.devices.map((d, i) => (i === heldDev ? null : <DevLabelled key={`d${i}`} s={s} i={i} t={t} />))}
    </G>
  );
}

export function DevLabelled({ s, i, t, lift }: { s: Sim; i: number; t: number; lift?: boolean }) {
  const d = s.devices[i];
  const on = devicePowered(s, i);
  const info = DEV[d.kind];
  return (
    <G opacity={lift ? 0.95 : 1}>
      {lift && <Ellipse cx={d.x} cy={d.y + 20} rx={16} ry={4} fill="#000" opacity={0.35} />}
      <DevIcon kind={d.kind} x={d.x} y={d.y} on={on} t={t} />
      {d.kind !== 'strip' && d.kind !== 'charger' && (
        <G>
          <Rect x={d.x - 23} y={d.y + 15} width={46} height={14} rx={7} fill="rgba(12,16,20,0.82)" />
          <Txt x={d.x} y={d.y + 26} text={`${info.watts} W`} size={11} color={on ? colors.gold : colors.textDim} />
        </G>
      )}
      {d.need && !on && <Circle cx={d.x + 16} cy={d.y - 14} r={5} fill={colors.red} stroke={OUT} strokeWidth={1.5} />}
    </G>
  );
}

export function PanelArt({ s, t }: { s: Sim; t: number }) {
  return (
    <G>
      <Rect x={PANEL.x} y={PANEL.y} width={PANEL.w} height={PANEL.h} rx={10} fill="#8A949E" stroke={OUT} strokeWidth={3} />
      <Rect x={PANEL.x + 8} y={PANEL.y + 8} width={PANEL.w - 16} height={PANEL.h - 16} rx={6} fill="#2A2F35" />
      <Txt x={PANEL.x + 16} y={PANEL.y + 28} text="BREAKER PANEL" size={12} color={colors.textDim} anchor="start" />
      {/* call a pro */}
      <Rect x={CALL_BTN.x} y={CALL_BTN.y - CALL_BTN.h / 2} width={CALL_BTN.w} height={CALL_BTN.h} rx={10} fill={s.called ? colors.green : '#3C4A57'} stroke={OUT} strokeWidth={2.5} />
      <Rect x={CALL_BTN.x + 8} y={CALL_BTN.y - 10} width={11} height={20} rx={3} fill="#1B2229" stroke={OUT} strokeWidth={1.5} />
      <Txt x={CALL_BTN.x + 52} y={CALL_BTN.y - 2} text="CALL" size={11} />
      <Txt x={CALL_BTN.x + 52} y={CALL_BTN.y + 11} text="PRO" size={11} />
      {/* main */}
      <Rect x={MAIN_BR.x - 46} y={MAIN_BR.y - 16} width={92} height={32} rx={5} fill="#14181C" stroke={OUT} strokeWidth={2} />
      {(() => {
        const m = mainXY(s.main.pos);
        return <Rect x={m.x - 18} y={m.y - 11} width={36} height={22} rx={4} fill={s.main.state === 'on' ? '#E9EEF2' : '#5D6B78'} stroke={OUT} strokeWidth={2} />;
      })()}
      <Txt x={MAIN_BR.x - 54} y={MAIN_BR.y + 4} text="MAIN 200" size={11} color={colors.gold} anchor="end" />
      {/* column headers */}
      <Txt x={BR_COL[0].off} y={BR_ROWS[0] - 24} text="OFF" size={10} color={colors.textMute} />
      <Txt x={BR_COL[0].on} y={BR_ROWS[0] - 24} text="ON" size={10} color={colors.textMute} />
      <Txt x={BR_COL[1].on} y={BR_ROWS[0] - 24} text="ON" size={10} color={colors.textMute} />
      <Txt x={BR_COL[1].off} y={BR_ROWS[0] - 24} text="OFF" size={10} color={colors.textMute} />
      {s.circuits.map((c, i) => {
        const col = i % 2;
        const y = BR_ROWS[Math.floor(i / 2)];
        const h = breakerXY(i, c.pos);
        const x0 = Math.min(BR_COL[col].off, BR_COL[col].on) - 20;
        const x1 = Math.max(BR_COL[col].off, BR_COL[col].on) + 20;
        return (
          <G key={i}>
            <Rect x={x0} y={y - 15} width={x1 - x0} height={30} rx={4} fill="#14181C" stroke={OUT} strokeWidth={1.5} />
            <Rect x={h.x - 16} y={h.y - 11} width={32} height={22} rx={4} fill={c.state === 'on' ? '#E9EEF2' : c.state === 'off' ? '#5D6B78' : '#B8C2CC'} stroke={OUT} strokeWidth={2} />
            <Txt x={h.x} y={h.y + 4} text={`${c.amps}`} size={11} color={OUT} />
            <Txt x={col === 0 ? x0 - 6 : x1 + 6} y={y + 4} text={breakerLabel(s, i)} size={10.5} color={colors.text} anchor={col === 0 ? 'end' : 'start'} />
          </G>
        );
      })}
      {s.sparks.map((sp, k) => (
        <G key={k} opacity={sp.life}>
          {[0, 1, 2, 3, 4, 5].map((j) => {
            const a = j * 1.05 + t * 3;
            const r = (1 - sp.life) * 20 + 4;
            return <Line key={j} x1={sp.x + Math.cos(a) * r * 0.4} y1={sp.y + Math.sin(a) * r * 0.4} x2={sp.x + Math.cos(a) * r} y2={sp.y + Math.sin(a) * r} stroke={colors.gold} strokeWidth={2.5} strokeLinecap="round" />;
          })}
        </G>
      ))}
    </G>
  );
}

/** close-up of the tapped outlet */
export function OutletPop({ s }: { s: Sim }) {
  if (!s.pop) return null;
  const o = s.outlets.find((q) => q.id === s.pop)!;
  const live = outletLive(s, o.id);
  const cx = 200;
  const rec = (y: number) => (
    <G>
      <Rect x={cx - 34} y={y - 22} width={68} height={44} rx={16} fill="#F6F8FA" stroke={OUT} strokeWidth={2} />
      <Rect x={cx - 16} y={y - 11} width={6} height={16} rx={2} fill={OUT} />
      <Rect x={cx + 10} y={y - 11} width={6} height={16} rx={2} fill={OUT} />
      <Path d={`M${cx - 5},${y + 12} a5,5 0 0 1 10,0 v4 h-10 Z`} fill={OUT} />
    </G>
  );
  return (
    <G>
      <Rect x={-800} y={-800} width={2400} height={2400} fill="#05070A" opacity={0.55} />
      <Rect x={POP.x} y={POP.y} width={POP.w} height={POP.h} rx={20} fill="#1B2229" stroke={OUT} strokeWidth={4} />
      <Txt x={POP.x + 18} y={POP.y + 32} text={`${ROOMS[o.room].name} OUTLET`} size={15} anchor="start" />
      <Circle cx={POP_X.x} cy={POP_X.y} r={16} fill="#2E3944" stroke={OUT} strokeWidth={2.5} />
      <Path d={`M${POP_X.x - 6},${POP_X.y - 6} L${POP_X.x + 6},${POP_X.y + 6} M${POP_X.x + 6},${POP_X.y - 6} L${POP_X.x - 6},${POP_X.y + 6}`} stroke={colors.text} strokeWidth={3} strokeLinecap="round" />
      <Rect x={cx - 56} y={POP.y + 46} width={112} height={POP.h - 62} rx={10} fill={o.scorched ? '#B89A7A' : '#E9EEF2'} stroke={OUT} strokeWidth={3} />
      {o.scorched && <Ellipse cx={cx + 10} cy={POP.y + 80} rx={30} ry={18} fill="#3A2412" opacity={0.75} />}
      {rec(POP.y + 84)}
      {o.gfci ? (
        <G>
          <Rect x={GF_TEST.x - 40} y={GF_TEST.y - 14} width={80} height={28} rx={6} fill="#2A2F35" stroke={OUT} strokeWidth={2.5} />
          <Txt x={GF_TEST.x} y={GF_TEST.y + 5} text="TEST" size={13} color="#E9EEF2" />
          <Rect x={GF_RESET.x - 40} y={GF_RESET.y - 14 - (o.tripped ? 3 : 0)} width={80} height={28} rx={6} fill={o.tripped ? '#F6F8FA' : '#D9DEE3'} stroke={OUT} strokeWidth={2.5} />
          <Txt x={GF_RESET.x} y={GF_RESET.y + 5 - (o.tripped ? 3 : 0)} text="RESET" size={13} color={OUT} />
          <Circle cx={cx + 46} cy={GF_TEST.y - 22} r={5} fill={o.tripped || !live ? colors.red : colors.green} stroke={OUT} strokeWidth={1.5} />
        </G>
      ) : (
        <G>
          {o.feed && (
            <G>
              <Rect x={cx - 44} y={GF_TEST.y - 4} width={88} height={34} rx={4} fill="#F5E08A" stroke={OUT} strokeWidth={1.5} />
              <Txt x={cx} y={GF_TEST.y + 10} text="GFCI" size={11} color={OUT} />
              <Txt x={cx} y={GF_TEST.y + 24} text="PROTECTED" size={10} color={OUT} />
            </G>
          )}
        </G>
      )}
      {rec(POP.y + POP.h - 54)}
      <Rect x={POP.x + 16} y={POP.y + POP.h - 40} width={60} height={24} rx={12} fill={live ? colors.green : colors.red} stroke={OUT} strokeWidth={2} />
      <Txt x={POP.x + 46} y={POP.y + POP.h - 24} text={live ? 'LIVE' : 'DEAD'} size={11} color={OUT} />
      <Txt x={POP.x + POP.w - 16} y={POP.y + 56} text={o.gfci ? 'GFCI' : o.feed ? 'Fed by a GFCI' : 'Standard'} size={11} color={colors.textDim} anchor="end" />
    </G>
  );
}
