import { useRef } from 'react';
import Svg, { Ellipse, G, Path, Rect, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import { useGameLoop } from '../shared/scene';

const OUT = '#0C1014';

/** Brief-card loop: cup plunger vs flange plunger, then a gentle first push and firm strokes clearing a sink. */
export function PlungerDemo({ width = 300, height = 190, done = false }: { width?: number; height?: number; done?: boolean }) {
  const t0 = useRef(0);
  useGameLoop((dt) => {
    t0.current += dt;
  }, true);
  const t = t0.current;
  const c = done ? 6 : t % 6.5;
  const slow = c < 1.6 ? Math.sin(Math.min(1, c / 1.6) * Math.PI) : 0;
  const fast = c >= 1.6 && c < 4.4 ? Math.abs(Math.sin((c - 1.6) * Math.PI * 2.2)) : 0;
  const sq = Math.max(slow * 0.7, fast);
  const water = c < 4.4 ? 1 : Math.max(0, 1 - (c - 4.4) / 1.2);
  const cupH = 22 * (1 - 0.45 * sq);
  return (
    <Svg width={width} height={height} viewBox="0 0 300 190">
      <Rect x={0} y={0} width={300} height={190} fill="#1B232B" />
      {/* sink */}
      <Path d="M20,70 L44,140 L156,140 L180,70 Z" fill="#E9EEF2" stroke={OUT} strokeWidth={3} />
      <Rect x={27 + (1 - water) * 10} y={140 - 46 * water} width={146 - (1 - water) * 20} height={46 * water} fill="#3A9EE8" opacity={0.6} />
      <Ellipse cx={46} cy={88} rx={7} ry={4} fill="#5FA8D8" stroke={OUT} strokeWidth={1.5} />
      <SvgText x={34} y={64} fontSize={10} fontFamily={fonts.heavy} fill={colors.textDim}>RAG IN OVERFLOW</SvgText>
      <G>
        <Path d={`M74,140 Q74,${140 - cupH} 100,${136 - cupH} Q126,${140 - cupH} 126,140 Z`} fill="#C8312E" stroke={OUT} strokeWidth={2.5} />
        <Rect x={96} y={40 + sq * 18} width={8} height={100 - cupH - sq * 18} rx={3} fill="#B9783E" stroke={OUT} strokeWidth={2} />
      </G>
      <SvgText x={100} y={170} fontSize={11} fontFamily={fonts.heavy} fill={colors.text} textAnchor="middle">
        {c < 1.6 ? 'Gentle first push' : c < 4.4 ? 'Then firm push-pulls' : 'Glug. Clear.'}
      </SvgText>
      {/* plunger types */}
      <G transform="translate(230 70)">
        <Path d="M-20,16 Q-20,-2 0,-4 Q20,-2 20,16 Z" fill="#C8312E" stroke={OUT} strokeWidth={2.5} />
        <Rect x={-3} y={-34} width={6} height={30} fill="#B9783E" stroke={OUT} strokeWidth={2} />
        <SvgText x={0} y={34} fontSize={10} fontFamily={fonts.heavy} fill={colors.text} textAnchor="middle">CUP: SINK</SvgText>
      </G>
      <G transform="translate(230 140)">
        <Path d="M-20,8 Q-20,-10 0,-12 Q20,-10 20,8 Z" fill="#C8312E" stroke={OUT} strokeWidth={2.5} />
        <Rect x={-8} y={7} width={16} height={9} rx={4} fill="#A8231F" stroke={OUT} strokeWidth={2} />
        <SvgText x={0} y={34} fontSize={10} fontFamily={fonts.heavy} fill={colors.text} textAnchor="middle">FLANGE: TOILET</SvgText>
      </G>
    </Svg>
  );
}
