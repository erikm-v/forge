import { useRef } from 'react';
import Svg, { Circle, Ellipse, G, Path, Rect, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import { useGameLoop } from '../shared/scene';
import { OUT } from './art';

/** Brief-card loop: spurting arm, band slides to 2-3 in above, windlass turns, bleeding stops, time written. */
export function TourniquetDemo({ width = 300, height = 190, done = false }: { width?: number; height?: number; done?: boolean }) {
  const t0 = useRef(0);
  useGameLoop((dt) => {
    t0.current += dt;
  }, true);
  const t = t0.current;
  const c = done ? 6 : t % 6.5;
  const slide = Math.min(1, Math.max(0, (c - 0.8) / 1));
  const bx = 300 - (300 - 166) * slide;
  const turn = Math.min(1, Math.max(0, (c - 2.2) / 1.6));
  const flow = c < 2.2 ? 1 : Math.max(0, 1 - turn * 1.15);
  const wx = 214;
  return (
    <Svg width={width} height={height} viewBox="0 0 300 190">
      <Rect x={0} y={0} width={300} height={190} fill="#1B232B" />
      <Rect x={-10} y={50} width={40} height={90} rx={12} fill="#4C7FB8" stroke={OUT} strokeWidth={2.5} />
      <Path d="M20,74 L300,82 L300,116 L20,122 Z" fill="#E2AE88" stroke={OUT} strokeWidth={2.5} />
      <Path d="M128,78 q6,20 0,40" stroke="#B9805C" strokeWidth={2.5} fill="none" />
      <SvgText x={128} y={68} fontSize={11} fontFamily={fonts.heavy} fill={colors.textDim} textAnchor="middle">
        ELBOW
      </SvgText>
      <Ellipse cx={wx} cy={99} rx={12} ry={6} fill="#7E0A1E" stroke={OUT} strokeWidth={1.5} />
      {flow > 0.02 &&
        [0, 1, 2, 3].map((k) => {
          const ph = (t * 1.3 + k / 4) % 1;
          const a = 40 * flow * (0.6 + 0.4 * Math.max(0, Math.sin(t * 8)));
          return <Circle key={k} cx={wx + ph * a} cy={95 - Math.sin(ph * Math.PI) * a * 0.8} r={3.5 - ph * 1.5} fill="#C8102E" />;
        })}
      <G>
        <Rect x={bx - 9} y={70} width={18} height={56} rx={4} fill="#22262B" stroke={OUT} strokeWidth={2} />
        <G transform={`rotate(${turn * 540} ${bx} 64)`}>
          <Rect x={bx - 22} y={60} width={44} height={8} rx={4} fill="#5A6168" stroke={OUT} strokeWidth={2} />
        </G>
      </G>
      {slide >= 1 && (
        <G>
          <Path d={`M${bx},138 L${wx},138`} stroke="#FFFFFF" strokeWidth={2} />
          <Path d={`M${bx},132 v12 M${wx},132 v12`} stroke="#FFFFFF" strokeWidth={2} />
          <SvgText x={(bx + wx) / 2} y={156} fontSize={12} fontFamily={fonts.heavy} fill="#FFFFFF" textAnchor="middle">
            2-3 in
          </SvgText>
        </G>
      )}
      {c > 4.2 && (
        <G>
          <Rect x={bx + 14} y={22} width={64} height={22} rx={4} fill="#F2EEE8" stroke={OUT} strokeWidth={2} />
          <SvgText x={bx + 46} y={38} fontSize={12} fontFamily={fonts.heavy} fill={colors.red} textAnchor="middle">
            TQ 2:14
          </SvgText>
        </G>
      )}
      <SvgText x={150} y={180} fontSize={13} fontFamily={fonts.heavy} fill="#FFFFFF" textAnchor="middle">
        {c < 2.2 ? 'Bright red and pumping = life-threatening' : c < 4.2 ? 'Twist until the bleeding STOPS' : 'Lock it, write the time, never loosen'}
      </SvgText>
    </Svg>
  );
}
