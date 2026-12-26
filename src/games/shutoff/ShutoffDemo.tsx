import { useRef } from 'react';
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import { useGameLoop } from '../shared/scene';

const OUT = '#0C1014';

/** Brief-card loop: pipe sprays, the wheel turns clockwise, spray stops; lever valve swings across the pipe. */
export function ShutoffDemo({ width = 300, height = 190, done = false }: { width?: number; height?: number; done?: boolean }) {
  const t0 = useRef(0);
  useGameLoop((dt) => {
    t0.current += dt;
  }, true);
  const t = t0.current;
  const c = done ? 5.5 : t % 6;
  const turn = Math.max(0, Math.min(1, (c - 1) / 2.2));
  const lever = Math.max(0, Math.min(1, (c - 3.6) / 0.8));
  const spray = 1 - turn;
  const rot = turn * Math.PI * 6;
  return (
    <Svg width={width} height={height} viewBox="0 0 300 190">
      <Rect x={0} y={0} width={300} height={190} fill="#1B232B" />
      {/* pipe */}
      <Rect x={0} y={112} width={300} height={16} fill="#B87333" stroke={OUT} strokeWidth={2.5} />
      <SvgText x={8} y={146} fontSize={11} fontFamily={fonts.heavy} fill={colors.textDim}>
        FROM STREET
      </SvgText>
      {/* gate valve */}
      <Rect x={62} y={100} width={36} height={40} rx={6} fill="#C9A24A" stroke={OUT} strokeWidth={2.5} />
      <Line x1={80} y1={100} x2={80} y2={72} stroke={OUT} strokeWidth={6} />
      <G>
        <Circle cx={80} cy={58} r={22} fill="none" stroke={OUT} strokeWidth={10} />
        <Circle cx={80} cy={58} r={22} fill="none" stroke={colors.red} strokeWidth={6} />
        {[0, 1, 2, 3, 4].map((k) => {
          const a = rot + (k * Math.PI * 2) / 5;
          return <Line key={k} x1={80} y1={58} x2={80 + Math.cos(a) * 22} y2={58 + Math.sin(a) * 22} stroke={colors.red} strokeWidth={4} />;
        })}
        <Circle cx={80} cy={58} r={5} fill="#C9A24A" stroke={OUT} strokeWidth={2} />
      </G>
      <Path d="M108,40 A30,30 0 0 1 112,78" stroke={colors.gold} strokeWidth={3} fill="none" />
      <Path d="M104,72 l8,6 l3,-9" stroke={colors.gold} strokeWidth={3} fill="none" strokeLinecap="round" />
      <SvgText x={80} y={24} fontSize={11} fontFamily={fonts.heavy} fill={colors.text} textAnchor="middle">
        WHEEL: CLOCKWISE
      </SvgText>
      {/* ball valve */}
      <Rect x={186} y={102} width={36} height={36} rx={6} fill="#C9A24A" stroke={OUT} strokeWidth={2.5} />
      <G transform={`rotate(${-90 + lever * 90} 204 104)`}>
        <Rect x={204} y={98} width={50} height={12} rx={6} fill={colors.red} stroke={OUT} strokeWidth={2.5} transform="rotate(90 204 104)" />
      </G>
      <SvgText x={226} y={24} fontSize={11} fontFamily={fonts.heavy} fill={colors.text} textAnchor="middle">
        LEVER: ACROSS = OFF
      </SvgText>
      {/* spray from a crack */}
      {spray > 0.05 &&
        Array.from({ length: 9 }, (_, i) => {
          const ph = (t * 2 + i / 9) % 1;
          const a = -2.4 + i * 0.25;
          return <Circle key={i} cx={150 + Math.cos(a) * ph * 50} cy={112 + Math.sin(a) * ph * 40 + ph * ph * 60} r={2.4} fill="#3A9EE8" opacity={(1 - ph) * spray} />;
        })}
      <Circle cx={150} cy={112} r={3} fill="#9ED4F5" stroke={OUT} strokeWidth={1.5} />
      <SvgText x={150} y={178} fontSize={12} fontFamily={fonts.heavy} fill="#FFFFFF" textAnchor="middle">
        {done || turn >= 1 ? 'Main closed. Now drain the lowest tap.' : 'Burst? Main shutoff first.'}
      </SvgText>
    </Svg>
  );
}
