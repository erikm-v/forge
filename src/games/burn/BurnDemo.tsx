import { useRef } from 'react';
import Svg, { Circle, Ellipse, G, Path, Rect, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import { useGameLoop } from '../shared/scene';
import { OUT, mix } from './art';

/** Brief-card loop: hot burn under the tap, clock runs to 20:00, ice and butter crossed out, cling film laid on. */
export function BurnDemo({ width = 300, height = 190, done = false }: { width?: number; height?: number; done?: boolean }) {
  const t0 = useRef(0);
  useGameLoop((dt) => {
    t0.current += dt;
  }, true);
  const t = t0.current;
  const c = done ? 5.5 : t % 6;
  const cool = Math.min(1, Math.max(0, (c - 0.6) / 3));
  const water = c > 0.6 && c < 3.6;
  const film = c > 4;
  const min = Math.floor(cool * 20);
  return (
    <Svg width={width} height={height} viewBox="0 0 300 190">
      <Rect x={0} y={0} width={300} height={190} fill="#1B232B" />
      <Rect x={112} y={0} width={16} height={34} fill="#C9D2DA" stroke={OUT} strokeWidth={2} />
      <Path d="M112,34 Q112,52 120,58 Q128,52 128,34 Z" fill="#C9D2DA" stroke={OUT} strokeWidth={2} />
      {water && <Rect x={115} y={58} width={10} height={40} fill="#8FD0FF" opacity={0.85} />}
      <Path d="M-10,96 Q120,90 250,98 L250,130 Q120,138 -10,132 Z" fill="#E2AE88" stroke={OUT} strokeWidth={2.5} />
      <Ellipse cx={120} cy={114} rx={42} ry={13} fill={mix('#E58A7A', '#E83A30', 1 - cool)} stroke="#A83A30" strokeWidth={1.5} />
      {film && <Rect x={70} y={96} width={100} height={36} rx={8} fill="#DDEFFF" opacity={0.5} stroke="#9ED4F5" strokeWidth={2} />}
      <Circle cx={250} cy={40} r={26} fill="#151B21" stroke={OUT} strokeWidth={2.5} />
      <SvgText x={250} y={46} fontSize={15} fontFamily={fonts.brand} fill={colors.text} textAnchor="middle">
        {`${min}:00`}
      </SvgText>
      <G transform="translate(40 34)">
        <Rect x={-12} y={-10} width={22} height={20} rx={3} fill="#DDF3FF" stroke={OUT} strokeWidth={2} />
        <Path d="M-16,-14 L16,14 M16,-14 L-16,14" stroke={colors.red} strokeWidth={3.5} strokeLinecap="round" />
      </G>
      <G transform="translate(76 34)">
        <Rect x={-14} y={-6} width={28} height={12} rx={2} fill="#F7E07A" stroke={OUT} strokeWidth={2} />
        <Path d="M-16,-14 L16,14 M16,-14 L-16,14" stroke={colors.red} strokeWidth={3.5} strokeLinecap="round" />
      </G>
      <SvgText x={150} y={172} fontSize={13} fontFamily={fonts.heavy} fill="#FFFFFF" textAnchor="middle">
        {c < 4 ? 'Cool running water, 20 minutes' : 'Then cling film, laid on loosely'}
      </SvgText>
    </Svg>
  );
}
