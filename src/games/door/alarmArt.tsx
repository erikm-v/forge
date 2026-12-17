import { Circle, G, Line, Path, Polygon, Rect } from 'react-native-svg';
import { colors } from '@/src/theme';
import { OUT, T } from '../caulk/jointArt';
import { BAT_SLOT, BIN_BAT, BIN_CO, BIN_NEW, BIN_SMOKE, ROOMS, UNIT_R, YEAR, type AlarmSim } from './alarmSim';

const ST = { stroke: OUT, strokeWidth: 2.5, strokeLinejoin: 'round' as const };

export function AlarmIcon({ x, y, r = 14, co = false, flash = 0 }: { x: number; y: number; r?: number; co?: boolean; flash?: number }) {
  return (
    <G>
      {flash > 0 && <Circle cx={x} cy={y} r={r + 10 + flash * 10} fill="none" stroke={colors.red} strokeWidth={3} opacity={Math.min(1, flash)} />}
      <Circle cx={x} cy={y} r={r} fill={co ? '#E8F0F8' : '#F4F4F0'} {...ST} strokeWidth={2} />
      <Circle cx={x} cy={y} r={r * 0.45} fill="none" stroke="#B8C2CC" strokeWidth={1.5} />
      {co ? <T x={x} y={y + 4} text="CO" size={Math.max(11, r * 0.6)} color={colors.blue} /> : <Circle cx={x + r * 0.55} cy={y - r * 0.4} r={2} fill={colors.red} />}
    </G>
  );
}

function House({ s }: { s: AlarmSim }) {
  return (
    <G>
      <Rect x={-400} y={-400} width={1200} height={760} fill="#9ED4F5" />
      <Rect x={-400} y={250} width={1200} height={110} fill="#6B5A44" />
      <Polygon points="10,50 200,2 390,50" fill="#8A4A32" {...ST} />
      {ROOMS.map((r) => (
        <G key={r.id}>
          <Rect x={r.x0} y={r.y0} width={r.x1 - r.x0} height={r.y1 - r.y0} fill={r.level === 0 ? '#CFC6B6' : r.id.startsWith('br') ? '#E8E0F0' : '#F2EEE6'} {...ST} strokeWidth={2} />
          <T x={(r.x0 + r.x1) / 2} y={r.y1 - 8} text={r.name} size={11} color="#4A5560" />
        </G>
      ))}
      {/* furniture cues */}
      <Rect x={34} y={100} width={56} height={22} rx={4} fill="#A98BF5" stroke={OUT} strokeWidth={1.5} />
      <Rect x={300} y={100} width={56} height={22} rx={4} fill="#A98BF5" stroke={OUT} strokeWidth={1.5} />
      <Path d="M150 146 L150 120 L170 120 L170 100 L190 100 L190 80 L210 80" stroke="#8A6844" strokeWidth={3} fill="none" />
      <Rect x={30} y={206} width={44} height={30} fill="#3A3F45" stroke={OUT} strokeWidth={1.5} />
      {[40, 62].map((x) => (
        <Circle key={x} cx={x} cy={204} r={5} fill="#5D6B78" />
      ))}
      <T x={52} y={198} text="stove" size={11} color="#4A5560" />
      <Rect x={220} y={212} width={90} height={26} rx={6} fill="#6E8BFF" stroke={OUT} strokeWidth={1.5} />
      <Rect x={322} y={270} width={44} height={60} fill="#7A8590" stroke={OUT} strokeWidth={1.5} />
      <T x={344} y={264} text="furnace" size={11} color="#F2EEE6" />
      {s.placed.map((p, i) => (
        <AlarmIcon key={i} x={p.x} y={p.y} r={10} co={p.kind === 'co'} />
      ))}
      {/* 10 ft from the stove */}
      <Path d="M30 160 H150" stroke={colors.red} strokeWidth={1.5} strokeDasharray="4 3" opacity={0.6} />
      <T x={92} y={174} text="10 ft" size={11} color={colors.red} />
    </G>
  );
}

function PlaceBin({ s }: { s: AlarmSim }) {
  return (
    <G>
      <Rect x={-400} y={366} width={1200} height={400} fill="#1E252C" />
      <Line x1={-400} y1={366} x2={800} y2={366} stroke={OUT} strokeWidth={4} />
      <T x={200} y={392} text="Drag alarms into the house" size={12} color={colors.textDim} />
      {[
        { p: BIN_SMOKE, co: false, n: s.smokeLeft, l: 'Smoke alarms' },
        { p: BIN_CO, co: true, n: s.coLeft, l: 'CO alarms' },
      ].map((b) => (
        <G key={b.l} opacity={b.n > 0 ? 1 : 0.35}>
          <Rect x={b.p.x - 70} y={b.p.y - 36} width={140} height={100} rx={14} fill="#252E37" stroke="#36424E" strokeWidth={2} />
          <AlarmIcon x={b.p.x} y={b.p.y} r={22} co={b.co} />
          <T x={b.p.x} y={b.p.y + 42} text={`${b.l} x${b.n}`} size={12} color={colors.text} />
        </G>
      ))}
      <T x={200} y={540} text="Smoke: each bedroom, outside sleeping areas, every level" size={11} color={colors.textDim} />
      <T x={200} y={560} text="CO: outside sleeping areas and every level" size={11} color={colors.textDim} />
      {s.drag && (s.drag.kind === 'smoke' || s.drag.kind === 'co') && <AlarmIcon x={s.drag.x} y={s.drag.y} r={12} co={s.drag.kind === 'co'} />}
    </G>
  );
}

function Battery({ x, y, old }: { x: number; y: number; old?: boolean }) {
  return (
    <G>
      <Rect x={x - 14} y={y - 20} width={28} height={40} rx={4} fill={old ? '#7A8590' : '#3A3F45'} {...ST} strokeWidth={2} />
      <Rect x={x - 14} y={y - 4} width={28} height={12} fill={old ? '#A0A8B0' : colors.gold} />
      <T x={x} y={y + 6} text="9V" size={11} color={OUT} />
      <Rect x={x - 9} y={y - 27} width={7} height={7} fill="#C9D2DA" stroke={OUT} strokeWidth={1} />
      <Rect x={x + 2} y={y - 27} width={7} height={7} fill="#C9D2DA" stroke={OUT} strokeWidth={1} />
    </G>
  );
}

function Maintain({ s, pulse }: { s: AlarmSim; pulse: number }) {
  const open = s.open >= 0 ? s.units[s.open] : null;
  return (
    <G>
      <Rect x={-400} y={-400} width={1200} height={760} fill="#EAE4D8" />
      <T x={200} y={40} text="Ceiling: upstairs" size={13} color="#4A5560" />
      {s.units.map((u, i) => {
        const flash = s.beepFlash[i];
        const chirp = u.battery === 'low' && !u.removed && s.chirpFlash > 0;
        const holding = s.hold && s.hold.i === i ? s.hold.t / 1.4 : 0;
        return (
          <G key={i}>
            <Circle cx={u.x} cy={u.y} r={UNIT_R + 6} fill="#D8D0C0" stroke="#B8AE9C" strokeWidth={2} />
            {!u.removed ? (
              <G transform={`rotate(${(u.tw * 180) / Math.PI} ${u.x} ${u.y})`}>
                <AlarmIcon x={u.x} y={u.y} r={UNIT_R} flash={flash} />
                <Circle cx={u.x} cy={u.y} r={16} fill={u.testOk ? colors.green : '#E05A4F'} {...ST} strokeWidth={2} />
                <T x={u.x} y={u.y + 4} text="TEST" size={11} color="#FFFFFF" />
              </G>
            ) : (
              <G>
                <Circle cx={u.x} cy={u.y} r={UNIT_R - 6} fill="#C9C0B0" stroke={OUT} strokeWidth={2} strokeDasharray="6 4" />
                <T x={u.x} y={u.y + 4} text="base" size={11} color="#5D6B78" />
              </G>
            )}
            {holding > 0 && <Circle cx={u.x} cy={u.y} r={22} fill="none" stroke={colors.gold} strokeWidth={5} strokeDasharray={`${holding * 138} 200`} />}
            {chirp && <T x={u.x} y={u.y - UNIT_R - 12} text="chirp!" size={13} color={colors.red} />}
            {flash > 0 && <T x={u.x} y={u.y - UNIT_R - 12} text="BEEP BEEP BEEP" size={12} color={colors.red} />}
            <T x={u.x} y={u.y + UNIT_R + 22} text={u.name} size={12} color="#4A5560" />
            {u.testOk && <T x={u.x} y={u.y + UNIT_R + 38} text="tested" size={11} color="#3A6A2A" />}
            {!u.removed && !u.testOk && <Circle cx={u.x} cy={u.y} r={UNIT_R + 10 + pulse * 2} fill="none" stroke={colors.gold} strokeWidth={1.5} strokeDasharray="4 5" />}
          </G>
        );
      })}
      <T x={200} y={300} text="Hold TEST. Twist the rim to take one down." size={12} color="#4A5560" />
      <Rect x={-400} y={330} width={1200} height={400} fill="#1E252C" />
      <Line x1={-400} y1={330} x2={800} y2={330} stroke={OUT} strokeWidth={4} />
      {open ? (
        <G>
          <Circle cx={140} cy={430} r={86} fill="#F4F4F0" {...ST} />
          <T x={140} y={370} text={`MFD ${open.year}`} size={15} color={open.year < YEAR - 10 ? colors.red : OUT} />
          <T x={140} y={388} text={`${YEAR - open.year} years old`} size={11} color="#5D6B78" />
          <Rect x={BAT_SLOT.x - 24} y={BAT_SLOT.y - 26} width={48} height={60} rx={6} fill="#C9C0B0" stroke={OUT} strokeWidth={2} />
          {open.battery !== 'none' && !(s.drag && s.drag.kind === 'oldbat') && <Battery x={BAT_SLOT.x} y={BAT_SLOT.y + 4} old={open.battery === 'low'} />}
          <T x={140} y={500} text="back of alarm" size={11} color="#5D6B78" />
          <Battery x={BIN_BAT.x} y={BIN_BAT.y} />
          <T x={BIN_BAT.x + 22} y={BIN_BAT.y + 4} text="new 9V" size={11} color={colors.textDim} anchor="start" />
          <AlarmIcon x={BIN_NEW.x} y={BIN_NEW.y} r={22} />
          <T x={BIN_NEW.x + 28} y={BIN_NEW.y - 2} text="new alarm" size={11} color={colors.textDim} anchor="start" />
          <T x={BIN_NEW.x + 28} y={BIN_NEW.y + 12} text="10-yr sealed" size={11} color={colors.textDim} anchor="start" />
        </G>
      ) : (
        <G>
          <T x={200} y={380} text="Test monthly. Chirp = low battery." size={13} color={colors.text} />
          <T x={200} y={404} text="Replace any smoke alarm 10 years after" size={12} color={colors.textDim} />
          <T x={200} y={422} text="the date on the back." size={12} color={colors.textDim} />
          <T x={200} y={460} text={`Today: ${YEAR}`} size={12} color={colors.gold} />
        </G>
      )}
      {s.drag && s.drag.kind === 'oldbat' && <Battery x={s.drag.x} y={s.drag.y} old />}
      {s.drag && s.drag.kind === 'bat' && <Battery x={s.drag.x} y={s.drag.y} />}
      {s.drag && s.drag.kind === 'new' && <AlarmIcon x={s.drag.x} y={s.drag.y} r={UNIT_R} />}
    </G>
  );
}

export function AlarmArt({ s, pulse }: { s: AlarmSim; pulse: number }) {
  if (s.part === 'place') {
    return (
      <G>
        <House s={s} />
        <PlaceBin s={s} />
      </G>
    );
  }
  return <Maintain s={s} pulse={pulse} />;
}
