import { useRef } from 'react';
import Svg, { Defs, G, Line, Path, RadialGradient, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import { useGameLoop } from '../shared/scene';
import { OUT } from './art';

/** Brief-card loop: probe the edge (reads hot) then the thick centre (the real number). */
export function ProbeDemo({ width = 300, height = 180, done = false }: { width?: number; height?: number; done?: boolean }) {
  const t0 = useRef(0);
  useGameLoop((dt) => {
    t0.current += dt;
  }, true);
  const c = done ? 5 : t0.current % 6;
  // tip path: edge (x 228) -> centre (x 112)
  const k = Math.max(0, Math.min(1, (c - 2) / 1.2));
  const e = k * k * (3 - 2 * k);
  const tipX = 228 - 116 * e;
  const tipY = 108 - 4 * e + (c < 0.8 ? (0.8 - c) * 60 : 0);
  const reading = c < 1.2 ? 21 : c < 2 ? 21 + (79 - 21) * ((c - 1.2) / 0.8) : c < 3.4 ? 79 - (79 - 66) * e : 66 + Math.min(1, c - 3.4) * 0;
  const r = Math.round(reading);
  const top = tipY - 70;
  return (
    <Svg width={width} height={height} viewBox="0 0 300 180">
      <Rect x={0} y={0} width={300} height={180} fill="#1B232B" />
      <Defs>
        <RadialGradient id="pd" cx={112} cy={112} rx={150} ry={40} gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#F0B6AE" />
          <Stop offset="0.55" stopColor="#F4E1D4" />
          <Stop offset="1" stopColor="#ECDABF" />
        </RadialGradient>
      </Defs>
      <Path d="M30 140 L32 116 L44 98 L68 90 L104 88 L150 94 L200 106 L240 116 L268 126 L270 140 Z" fill="url(#pd)" stroke={OUT} strokeWidth={2.5} />
      <Line x1={20} y1={142} x2={280} y2={142} stroke="#9AA6B1" strokeWidth={4} strokeDasharray="12 5" />
      <Line x1={tipX} y1={tipY} x2={tipX} y2={top} stroke={OUT} strokeWidth={5} />
      <Line x1={tipX} y1={tipY} x2={tipX} y2={top} stroke="#D7DEE5" strokeWidth={2.4} />
      <Rect x={tipX - 13} y={top - 40} width={26} height={40} rx={8} fill={colors.orange} stroke={OUT} strokeWidth={2} />
      <Rect x={10} y={10} width={104} height={44} rx={10} fill="#C9E3B8" stroke={OUT} strokeWidth={2.5} />
      <SvgText x={62} y={42} fontSize={26} fontFamily={fonts.brand} fill={OUT} textAnchor="middle">
        {`${r}°C`}
      </SvgText>
      <G>
        {c > 1.6 && c < 2.6 && (
          <SvgText x={290} y={34} fontSize={13} fontFamily={fonts.heavy} fill={colors.red} textAnchor="end">
            Thin edge: lies hot
          </SvgText>
        )}
        {(c >= 3.3 || done) && (
          <SvgText x={290} y={34} fontSize={13} fontFamily={fonts.heavy} fill={colors.green} textAnchor="end">
            Thick centre: the real one
          </SvgText>
        )}
      </G>
      <SvgText x={150} y={170} fontSize={12} fontFamily={fonts.heavy} fill="#FFFFFF" textAnchor="middle">
        The coldest spot decides if it is safe
      </SvgText>
    </Svg>
  );
}
