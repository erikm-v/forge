import { useRef } from 'react';
import Svg, { Ellipse, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import { useGameLoop } from '../shared/scene';
import { FlameArt, OUT } from './art';

/** Brief-card loop: flare under a burger, slide it to the cool side, flame dies. Water is crossed out. */
export function FlareDemo({ width = 300, height = 190, done = false }: { width?: number; height?: number; done?: boolean }) {
  const t0 = useRef(0);
  useGameLoop((dt) => {
    t0.current += dt;
  }, true);
  const t = t0.current;
  const c = done ? 4.2 : t % 5;
  const slide = Math.max(0, Math.min(1, (c - 1.6) / 0.8));
  const e = slide * slide * (3 - 2 * slide);
  const px = 90 + 120 * e;
  const flame = c < 1.6 ? 0.3 + c * 0.5 : Math.max(0, 1.1 - (c - 1.6) * 0.9);
  const hand = c > 1.3 && c < 2.6;
  return (
    <Svg width={width} height={height} viewBox="0 0 300 190">
      <Rect x={0} y={0} width={300} height={190} fill="#1B232B" />
      <Rect x={20} y={40} width={260} height={110} rx={8} fill="#101215" stroke={OUT} strokeWidth={3} />
      <Ellipse cx={85} cy={95} rx={60} ry={44} fill="#FF7A1A" opacity={0.25} />
      {[50, 72, 94, 116, 138].map((y) => (
        <Line key={y} x1={20} y1={y} x2={280} y2={y} stroke="#7A8590" strokeWidth={2.5} />
      ))}
      <Line x1={150} y1={44} x2={150} y2={146} stroke="#FFFFFF" strokeDasharray="5 5" strokeWidth={2} opacity={0.35} />
      <SvgText x={85} y={30} fontSize={12} fontFamily={fonts.heavy} fill={colors.red} textAnchor="middle">
        HOT
      </SvgText>
      <SvgText x={215} y={30} fontSize={12} fontFamily={fonts.heavy} fill={colors.blue} textAnchor="middle">
        COOL
      </SvgText>
      <G>
        <Ellipse cx={px} cy={100} rx={28} ry={17} fill="#5A3020" stroke={OUT} strokeWidth={2.5} />
        <Ellipse cx={px} cy={95} rx={28} ry={17} fill="#8A4A32" stroke={OUT} strokeWidth={2.5} />
      </G>
      {flame > 0.02 && <FlameArt x={90} y={118} k={flame} t={t} seed={1} s={0.9} />}
      {hand && (
        <G transform={`translate(${px + 6} ${104})`}>
          <Path d="M0,0 l0,-16 q0,-4 4,-4 q4,0 4,4 l0,8 l8,0 q6,0 6,6 l0,8 q0,8 -8,8 l-8,0 q-6,0 -6,-6 Z" fill="#F2D2B0" stroke={OUT} strokeWidth={2} />
        </G>
      )}
      {/* water: crossed out */}
      <G transform="translate(262 172)">
        <Rect x={-9} y={-16} width={18} height={24} rx={5} fill="#3A9EE8" stroke={OUT} strokeWidth={2} />
        <Path d="M-16,-18 L16,10 M16,-18 L-16,10" stroke={colors.red} strokeWidth={4} strokeLinecap="round" />
      </G>
      <SvgText x={20} y={176} fontSize={12} fontFamily={fonts.heavy} fill="#FFFFFF">
        {done ? 'Move it. Lid it. Never water.' : c > 2.4 ? 'No fat dripping = no flame' : 'Fat drips, flames spike'}
      </SvgText>
    </Svg>
  );
}
