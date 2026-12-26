import { useRef } from 'react';
import Svg, { Circle, G, Path, Polygon, Rect, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import { useGameLoop } from '../shared/scene';
import { OUT } from '../caulk/jointArt';
import { AlarmIcon } from './alarmArt';

/** Brief-card loops. door: a sagging door rubs at the top latch corner; the top hinge screw turns and the
 *  door swings level. bulb: switch off, glow fades, LED goes in. alarm: hold TEST, it beeps. */
export function DoorDemo({ mode = 'door', done = false }: { mode?: 'door' | 'bulb' | 'alarm'; done?: boolean }) {
  const t0 = useRef(0);
  useGameLoop((dt) => {
    t0.current += dt;
  }, true);
  const t = t0.current;
  if (mode === 'bulb') {
    const c = done ? 5.9 : t % 6;
    const off = c > 1;
    const heat = off ? Math.max(0, 1 - (c - 1) / 2) : 1;
    const lit = c > 4.6;
    return (
      <Svg width={300} height={190} viewBox="0 0 300 190">
        <Rect x={0} y={0} width={300} height={190} fill={lit || !off ? '#EAE4D8' : '#8A857A'} />
        <Rect x={130} y={0} width={40} height={40} fill="#3A3F45" stroke={OUT} strokeWidth={2} />
        <SvgText x={150} y={56} fontSize={12} fontFamily={fonts.heavy} fill={colors.red} textAnchor="middle">
          MAX 60W
        </SvgText>
        <Circle cx={150} cy={95} r={28} fill={lit ? '#FFE082' : heat > 0.3 ? `rgba(255,170,110,${0.4 + heat * 0.5})` : '#F4F4F0'} stroke={OUT} strokeWidth={2.5} />
        <Rect x={40} y={70} width={30} height={50} rx={5} fill="#F4F1EA" stroke={OUT} strokeWidth={2} />
        <Rect x={49} y={off && !lit ? 96 : 76} width={12} height={16} rx={3} fill="#E8E2D6" stroke={OUT} strokeWidth={2} />
        <SvgText x={150} y={160} fontSize={13} fontFamily={fonts.heavy} fill={OUT} textAnchor="middle">
          {!off ? 'Switch off first' : heat > 0.3 ? 'Let it cool' : lit ? 'LED: 9 W for 60 W of light' : 'Read MAX. Swap it'}
        </SvgText>
      </Svg>
    );
  }
  if (mode === 'alarm') {
    const c = done ? 3.9 : t % 4;
    const hold = Math.min(1, Math.max(0, (c - 0.6) / 1.4));
    const beep = c > 2 && c < 3.6;
    return (
      <Svg width={300} height={190} viewBox="0 0 300 190">
        <Rect x={0} y={0} width={300} height={190} fill="#EAE4D8" />
        <AlarmIcon x={150} y={82} r={52} flash={beep ? 1 : 0} />
        <Circle cx={150} cy={82} r={18} fill={beep ? colors.green : '#E05A4F'} stroke={OUT} strokeWidth={2} />
        {hold > 0 && hold < 1 && <Circle cx={150} cy={82} r={24} fill="none" stroke={colors.gold} strokeWidth={5} strokeDasharray={`${hold * 150} 200`} />}
        <SvgText x={150} y={168} fontSize={13} fontFamily={fonts.heavy} fill={OUT} textAnchor="middle">
          {beep ? 'Loud = working. Test monthly' : 'Press and hold TEST'}
        </SvgText>
      </Svg>
    );
  }
  const c = done ? 5.9 : t % 6;
  const fix = Math.min(1, Math.max(0, (c - 2) / 2.2));
  const a = (2.6 * (1 - fix) * Math.PI) / 180;
  const piv = { x: 96, y: 160 };
  const rot = (x: number, y: number) => {
    const dx = x - piv.x;
    const dy = y - piv.y;
    return `${piv.x + dx * Math.cos(a) - dy * Math.sin(a)},${piv.y + dx * Math.sin(a) + dy * Math.cos(a)}`;
  };
  const pts = [rot(96, 18), rot(196, 18), rot(196, 176), rot(96, 176)].join(' ');
  return (
    <Svg width={300} height={190} viewBox="0 0 300 190">
      <Rect x={0} y={0} width={300} height={190} fill="#D8CFC0" />
      <Rect x={74} y={0} width={144} height={186} fill="#F2EEE6" stroke={OUT} strokeWidth={2} />
      <Rect x={90} y={12} width={112} height={174} fill="#2A2320" />
      <Polygon points={pts} fill="#C98B4E" stroke={OUT} strokeWidth={2.5} />
      {[30, 150].map((y) => (
        <Rect key={y} x={86} y={y - 10} width={8} height={20} fill="#D9A93A" stroke={OUT} strokeWidth={1.5} />
      ))}
      {fix < 0.6 && <Circle cx={200} cy={16} r={9} fill="none" stroke={colors.red} strokeWidth={3} />}
      <G transform={`translate(250 70) rotate(${fix * 720})`}>
        <Circle cx={0} cy={0} r={18} fill="#B8C2CC" stroke={OUT} strokeWidth={2.5} />
        <Path d="M-10 0 H10 M0 -10 V10" stroke={OUT} strokeWidth={3} />
      </G>
      <SvgText x={250} y={110} fontSize={12} fontFamily={fonts.heavy} fill={OUT} textAnchor="middle">
        top hinge
      </SvgText>
      <Rect x={0} y={160} width={74} height={30} fill="#D8CFC0" />
      <SvgText x={8} y={180} fontSize={12} fontFamily={fonts.heavy} fill={OUT}>
        {fix < 0.6 ? 'Rubs here' : 'Even gaps'}
      </SvgText>
    </Svg>
  );
}
