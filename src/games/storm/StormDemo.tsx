import { useRef } from 'react';
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import { useGameLoop } from '../shared/scene';
import { OUT } from './art';

/** Brief-card loop: flash, count to thunder, ÷3 = km, walk the party down off the ridge into the trees. */
export function StormDemo({ width = 300, height = 180, done = false }: { width?: number; height?: number; done?: boolean }) {
  const t0 = useRef(0);
  useGameLoop((dt) => {
    t0.current += dt;
  }, true);
  const c = done ? 6.5 : t0.current % 7;
  const flash = c < 0.25 ? 1 - c * 4 : 0;
  const count = c < 0.3 ? 0 : Math.min(9, Math.floor((c - 0.3) * 4));
  const boom = c >= 2.55 && c < 3.2;
  const walk = Math.max(0, Math.min(1, (c - 3.6) / 2.2));
  const ground = (x: number) => (x < 120 ? 150 : x < 240 ? 150 - (x - 120) * 0.7 : 66 + (x - 240) * 0.1);
  const hx = (i: number) => 250 + i * 12 - walk * (170 + i * 6);
  return (
    <Svg width={width} height={height} viewBox="0 0 300 180">
      <Rect x={0} y={0} width={300} height={180} fill="#3A4652" />
      {flash > 0 && <Rect x={0} y={0} width={300} height={180} fill="#EEF3FF" opacity={flash * 0.6} />}
      <Path d="M0 150 L120 150 L240 66 L300 72 L300 180 L0 180 Z" fill="#55704A" stroke={OUT} strokeWidth={2.5} />
      {[14, 34, 54, 74, 94].map((x) => (
        <Path key={x} d={`M${x} 118 l11 30 h-22 Z`} fill="#2F5D3A" stroke={OUT} strokeWidth={1.5} />
      ))}
      {c < 0.4 && <Path d="M40 0 L52 30 L44 32 L60 70" stroke="#FFFFFF" strokeWidth={3} fill="none" />}
      {[0, 1, 2].map((i) => {
        const x = hx(i);
        const y = ground(x);
        return (
          <G key={i}>
            <Rect x={x - 4} y={y - 20} width={8} height={14} rx={3} fill={['#F28B30', '#4FB3E8', '#9BD15A'][i]} stroke={OUT} strokeWidth={1.5} />
            <Circle cx={x} cy={y - 24} r={4} fill="#F2D2B0" stroke={OUT} strokeWidth={1.5} />
            <Line x1={x} y1={y - 6} x2={x} y2={y} stroke={OUT} strokeWidth={3} />
          </G>
        );
      })}
      <Rect x={150} y={8} width={142} height={40} rx={10} fill="#0E1317" stroke="#2E3944" strokeWidth={2} />
      <SvgText x={221} y={34} fontSize={18} fontFamily={fonts.brand} fill={boom ? colors.red : '#FFFFFF'} textAnchor="middle">
        {boom ? 'BOOM! 9 s' : c < 3.2 ? `⚡ ${count} s…` : '9 s ÷ 3 = 3 km'}
      </SvgText>
      <SvgText x={150} y={172} fontSize={12} fontFamily={fonts.heavy} fill="#FFFFFF" textAnchor="middle">
        {c < 3.6 ? 'Count flash to bang: 3 s per km' : 'Off the ridge, into dense forest, spread out'}
      </SvgText>
    </Svg>
  );
}
