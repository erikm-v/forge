import { useRef } from 'react';
import Svg, { Circle, G, Rect, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import { useGameLoop } from '../shared/scene';

const OUT = '#0C1014';

/** Brief-card loop: a breaker sits tripped in the middle, goes fully OFF, then ON; the room lights up. */
export function BreakerDemo({ width = 300, height = 190, done = false }: { width?: number; height?: number; done?: boolean }) {
  const t0 = useRef(0);
  useGameLoop((dt) => {
    t0.current += dt;
  }, true);
  const t = t0.current;
  const c = done ? 5 : t % 5.5;
  // pos: 0.5 tripped -> 0 off -> 1 on
  const pos = c < 1.2 ? 0.5 : c < 2 ? 0.5 - (c - 1.2) / 0.8 * 0.5 : c < 2.6 ? 0 : c < 3.2 ? (c - 2.6) / 0.6 : 1;
  const lit = pos >= 1;
  const hx = 70 + pos * 60;
  const label = c < 1.2 ? 'TRIPPED: MIDDLE' : c < 2.6 ? 'FULLY OFF' : 'THEN ON';
  return (
    <Svg width={width} height={height} viewBox="0 0 300 190">
      <Rect x={0} y={0} width={300} height={190} fill="#1B232B" />
      <Rect x={20} y={40} width={160} height={70} rx={8} fill="#2A2F35" stroke={OUT} strokeWidth={3} />
      <Rect x={50} y={60} width={100} height={30} rx={5} fill="#14181C" stroke={OUT} strokeWidth={2} />
      <Rect x={hx - 18} y={64} width={36} height={22} rx={4} fill={lit ? '#E9EEF2' : '#9AA3AC'} stroke={OUT} strokeWidth={2} />
      <SvgText x={70} y={34} fontSize={11} fontFamily={fonts.heavy} fill={colors.textDim} textAnchor="middle">OFF</SvgText>
      <SvgText x={130} y={34} fontSize={11} fontFamily={fonts.heavy} fill={colors.textDim} textAnchor="middle">ON</SvgText>
      <SvgText x={100} y={130} fontSize={13} fontFamily={fonts.heavy} fill={colors.gold} textAnchor="middle">{label}</SvgText>
      {/* room */}
      <Rect x={200} y={40} width={84} height={70} rx={4} fill={lit ? '#56503F' : '#1F252B'} stroke={OUT} strokeWidth={3} />
      <G>
        {lit && <Circle cx={242} cy={62} r={22} fill={colors.gold} opacity={0.25} />}
        <Circle cx={242} cy={62} r={7} fill={lit ? colors.gold : '#3A3A3A'} stroke={OUT} strokeWidth={1.5} />
      </G>
      <SvgText x={150} y={162} fontSize={12} fontFamily={fonts.heavy} fill="#FFFFFF" textAnchor="middle">15 A × 120 V = 1800 W max</SvgText>
      <SvgText x={150} y={180} fontSize={11} fontFamily={fonts.heavy} fill={colors.textDim} textAnchor="middle">Trips again? Too much load, or a short</SvgText>
    </Svg>
  );
}
