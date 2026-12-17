import { Circle, G, Line, Path, Rect } from 'react-native-svg';
import { colors } from '@/src/theme';
import { OUT, T } from '../caulk/jointArt';
import { BULB, BULB_TURNS, CLOCK, DOME, SWITCH, bstage, candPos, type BulbSim, type Cand } from './bulbSim';

const ST = { stroke: OUT, strokeWidth: 2.5, strokeLinejoin: 'round' as const };

function BulbShape({ x, y, c, glow = 0, heat = 0, rot = 0 }: { x: number; y: number; c?: Cand; glow?: number; heat?: number; rot?: number }) {
  const led = c ? c.led : false;
  const small = c?.base === 'E12';
  const r = small ? 16 : 26;
  const baseW = small ? 10 : 18;
  const glass = glow > 0.05 ? `rgba(255,224,130,${0.5 + glow * 0.5})` : heat > 0.3 ? `rgba(255,${Math.round(200 - heat * 60)},120,0.85)` : led ? '#F4F4F0' : 'rgba(230,240,248,0.9)';
  return (
    <G>
      {glow > 0.05 && <Circle cx={x} cy={y + 8} r={60 * glow} fill="rgba(255,220,120,0.25)" />}
      <Rect x={x - baseW / 2} y={y - r - 22} width={baseW} height={22} fill="#C9D2DA" {...ST} strokeWidth={2} />
      <G transform={`rotate(${(rot * 180) / Math.PI} ${x} ${y - r - 11})`}>
        {[0, 1, 2].map((k) => (
          <Line key={k} x1={x - baseW / 2} y1={y - r - 18 + k * 6} x2={x + baseW / 2} y2={y - r - 15 + k * 6} stroke="#8A99A8" strokeWidth={1.5} />
        ))}
      </G>
      <Path d={`M${x - baseW / 2} ${y - r} Q${x - r * 1.1} ${y - r * 0.2} ${x - r} ${y + r * 0.2} A${r} ${r} 0 0 0 ${x + r} ${y + r * 0.2} Q${x + r * 1.1} ${y - r * 0.2} ${x + baseW / 2} ${y - r} Z`} fill={glass} {...ST} />
      {!led && <Path d={`M${x - 6} ${y - r + 4} L${x - 4} ${y} L${x} ${y - 4} L${x + 4} ${y} L${x + 6} ${y - r + 4}`} stroke="#6B5A3A" strokeWidth={1.2} fill="none" />}
      {led && <Rect x={x - r * 0.8} y={y - r + 2} width={r * 1.6} height={8} fill="#E8E2D6" opacity={0.6} />}
    </G>
  );
}

export function BulbArt({ s, pulse }: { s: BulbSim; pulse: number }) {
  const st = bstage(s);
  const chosen = s.chosen >= 0 ? s.cands[s.chosen] : undefined;
  const dark = s.on ? (st === 'test' ? 0 : 0.15) : 0.45;
  const bulbY = BULB.y + s.bulbBack * 6;
  return (
    <G>
      {/* room */}
      <Rect x={-400} y={-400} width={1200} height={760} fill="#CFC6B6" />
      <Rect x={-400} y={-400} width={1200} height={510} fill="#EAE4D8" />
      <Line x1={-400} y1={110} x2={800} y2={110} stroke="#BDB3A0" strokeWidth={3} />
      {/* fixture base */}
      <Rect x={130} y={110} width={140} height={14} rx={6} fill="#E8E2D6" {...ST} strokeWidth={2} />
      <Rect x={180} y={124} width={40} height={30} fill="#3A3F45" {...ST} strokeWidth={2} />
      <Rect x={168} y={130} width={64} height={18} rx={4} fill="#F4F1EA" stroke={OUT} strokeWidth={1.5} />
      <T x={200} y={143} text={`MAX ${s.max}W`} size={12} color={colors.red} />
      {/* bulb */}
      {s.bulbIn && <BulbShape x={BULB.x} y={bulbY} c={chosen} glow={st === 'test' ? s.lit : 0} heat={chosen ? 0 : s.heat} rot={s.bulbRot} />}
      {!s.bulbIn && <Circle cx={BULB.x} cy={160} r={9} fill="#2A2320" stroke={OUT} strokeWidth={2} />}
      {!chosen && s.heat > 0.3 && s.bulbIn && (
        <G opacity={s.heat}>
          {[0, 1, 2].map((k) => {
            const ph = (s.t * 0.8 + k / 3) % 1;
            return <Path key={k} d={`M${BULB.x - 30 + k * 30} ${BULB.y + 40 - ph * 20} q5 -6 0 -12 q-5 -6 0 -12`} stroke="rgba(255,120,60,0.7)" strokeWidth={2.5} fill="none" />;
          })}
        </G>
      )}
      {/* glass dome */}
      {s.enclosed && !s.domeOff && (
        <G transform={`rotate(${(s.domeA * 180) / Math.PI} ${DOME.x} ${DOME.y})`}>
          <Path d={`M${DOME.x - 76} 124 A76 116 0 0 0 ${DOME.x + 76} 124 Z`} fill="rgba(240,240,230,0.55)" {...ST} />
          <Circle cx={DOME.x} cy={238} r={6} fill="#C9D2DA" stroke={OUT} strokeWidth={1.5} />
          <Path d={`M${DOME.x - 50} 150 q10 30 30 46`} stroke="#FFFFFF" strokeWidth={3} fill="none" opacity={0.6} />
        </G>
      )}
      {s.enclosed && s.domeOff && (
        <G>
          <Path d={`M300 470 A50 34 0 0 1 400 470 Z`} fill="rgba(240,240,230,0.7)" {...ST} transform="translate(-10 -150)" />
          <T x={340} y={340} text="dome" size={11} color="#5D6B78" />
        </G>
      )}
      {s.turning && <Circle cx={s.turning.what === 'dome' ? DOME.x : BULB.x} cy={s.turning.what === 'dome' ? DOME.y : bulbY} r={60} fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth={5} />}
      {(st === 'unscrew' || st === 'screw') && (
        <G>
          <Rect x={262} y={186} width={110} height={12} rx={6} fill="#2A333C" />
          <Rect x={262} y={186} width={110 * (st === 'unscrew' ? Math.min(1, s.bulbBack / BULB_TURNS) : 1 - Math.min(1, s.bulbBack / BULB_TURNS))} height={12} rx={6} fill={colors.green} />
          <T x={317} y={216} text={st === 'unscrew' ? 'unscrewing' : s.bulbBack <= 0 ? (s.extra > 0.45 ? 'TOO TIGHT' : 'snug') : 'threading in'} size={12} color={s.extra > 0.45 ? colors.red : OUT} />
        </G>
      )}
      {/* wall switch */}
      <Rect x={SWITCH.x - 18} y={SWITCH.y - 30} width={36} height={60} rx={6} fill="#F4F1EA" {...ST} />
      <Rect x={SWITCH.x - 6} y={s.on ? SWITCH.y - 18 : SWITCH.y + 2} width={12} height={16} rx={3} fill="#E8E2D6" {...ST} strokeWidth={2} />
      <T x={SWITCH.x} y={SWITCH.y + 46} text={s.on ? 'ON' : 'OFF'} size={12} color={s.on ? colors.orange : '#4A5560'} />
      {(st === 'switch' || st === 'test') && <Circle cx={SWITCH.x} cy={SWITCH.y} r={40 + pulse * 3} fill="none" stroke={colors.gold} strokeWidth={2.5} strokeDasharray="5 4" />}
      {/* wait clock + heat */}
      <Circle cx={CLOCK.x} cy={CLOCK.y} r={26} fill="#F2EEE8" {...ST} />
      <Path d={`M${CLOCK.x} ${CLOCK.y} V${CLOCK.y - 16} M${CLOCK.x} ${CLOCK.y} L${CLOCK.x + Math.cos(s.minutes) * 12} ${CLOCK.y + Math.sin(s.minutes) * 12}`} stroke={OUT} strokeWidth={2.5} strokeLinecap="round" />
      {st === 'cool' && <Circle cx={CLOCK.x} cy={CLOCK.y} r={34 + pulse * 3} fill="none" stroke={colors.gold} strokeWidth={2.5} strokeDasharray="5 4" />}
      <T x={CLOCK.x} y={CLOCK.y + 42} text="hold to wait" size={11} color="#4A5560" />
      <Rect x={60} y={300} width={110} height={12} rx={6} fill="#2A333C" />
      <Rect x={60} y={300} width={110 * s.heat} height={12} rx={6} fill={s.heat > 0.3 ? colors.red : colors.green} />
      <T x={115} y={330} text={s.heat > 0.3 ? 'bulb: HOT' : 'bulb: cool'} size={12} color={s.heat > 0.3 ? colors.red : '#3A6A2A'} />
      {/* shelf */}
      <Rect x={-400} y={366} width={1200} height={400} fill="#1E252C" />
      <Line x1={-400} y1={366} x2={800} y2={366} stroke={OUT} strokeWidth={4} />
      <T x={200} y={390} text={st === 'choose' ? 'Drag a bulb up to the socket' : 'Bulb shelf'} size={12} color={colors.textDim} />
      {s.cands.map((c, i) => {
        if ((s.drag && s.drag.i === i) || s.chosen === i) return null;
        const p = candPos(i);
        return (
          <G key={i} opacity={st === 'choose' ? 1 : 0.55}>
            <Rect x={p.x - 44} y={p.y - 14} width={88} height={130} rx={12} fill="#252E37" stroke="#36424E" strokeWidth={2} />
            <BulbShape x={p.x} y={p.y + 50} c={c} />
            <T x={p.x} y={p.y + 92} text={c.label} size={13} color={colors.text} />
            <T x={p.x} y={p.y + 108} text={c.sub} size={11} color={colors.textDim} />
          </G>
        );
      })}
      {s.drag && <BulbShape x={s.drag.x} y={s.drag.y + 20} c={s.cands[s.drag.i]} />}
      <Rect x={-400} y={-400} width={1200} height={766} fill="#05070A" opacity={dark * (1 - s.lit)} pointerEvents="none" />
    </G>
  );
}
