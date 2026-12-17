import { useRef } from 'react';
import Svg, { Circle, Ellipse, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import { useGameLoop } from '../shared/scene';
import { OUT, ToolIcon } from './jointArt';

/** Brief-card loop. joint: gun lays a steady bead along taped joint, finger tools it, tape peels.
 *  faucet: stop valve turns clockwise, the drip stops. */
export function CaulkDemo({ mode = 'joint', done = false }: { mode?: 'joint' | 'faucet'; done?: boolean }) {
  const t0 = useRef(0);
  useGameLoop((dt) => {
    t0.current += dt;
  }, true);
  const t = t0.current;
  if (mode === 'faucet') {
    const c = done ? 5.9 : t % 6;
    const turn = Math.min(1, Math.max(0, (c - 0.8) / 2));
    const drip = turn < 1;
    const k = (c % 1) / 1;
    return (
      <Svg width={300} height={190} viewBox="0 0 300 190">
        <Rect x={0} y={0} width={300} height={190} fill="#D9E3EA" />
        <Rect x={0} y={70} width={300} height={14} fill="#EDE6DA" stroke={OUT} strokeWidth={2} />
        <Rect x={60} y={30} width={40} height={40} rx={6} fill="#C9D2DA" stroke={OUT} strokeWidth={2.5} />
        <Path d="M60 44 C30 40 24 40 24 56" stroke="#C9D2DA" strokeWidth={10} fill="none" strokeLinecap="round" />
        {drip && <Ellipse cx={24} cy={60 + k * 40} rx={3} ry={4.5} fill="#7CC4F5" stroke="#3A7BB5" strokeWidth={1} />}
        <Rect x={0} y={84} width={300} height={106} fill="#3B312B" />
        <Path d="M90 84 C90 120 150 120 150 150" stroke="#B8C2CC" strokeWidth={6} fill="none" />
        <Rect x={142} y={140} width={16} height={40} fill="#8A99A8" stroke={OUT} strokeWidth={2} />
        <G transform={`rotate(${turn * 540} 150 140)`}>
          <Ellipse cx={150} cy={140} rx={24} ry={11} fill="#E05A4F" stroke={OUT} strokeWidth={2.5} />
          <Line x1={164} y1={140} x2={172} y2={140} stroke="#FFFFFF" strokeWidth={2.5} />
        </G>
        <Path d="M190 124 A26 26 0 1 1 186 160" stroke={colors.gold} strokeWidth={3} fill="none" />
        <Path d="M180 156 l6 6 l4 -9" stroke={colors.gold} strokeWidth={3} fill="none" />
        <SvgText x={210} y={120} fontSize={12} fontFamily={fonts.heavy} fill="#FFFFFF">
          clockwise
        </SvgText>
        <SvgText x={150} y={30} fontSize={13} fontFamily={fonts.heavy} fill={OUT}>
          {drip ? 'Water off first' : 'Drip stopped. Now strip it'}
        </SvgText>
      </Svg>
    );
  }
  const c = done ? 7.9 : t % 8;
  const x0 = 30;
  const x1 = 270;
  const jy = 96;
  const gx = c < 4 ? x0 + ((c - 0.3) / 3.4) * (x1 - x0) : x1;
  const beadTo = Math.max(x0, Math.min(x1, gx));
  const tool = c > 4 && c < 6 ? x0 + ((c - 4) / 1.8) * (x1 - x0) : c >= 6 ? x1 : x0;
  const peel = c > 6.2 ? Math.min(1, (c - 6.2) / 1.2) : 0;
  return (
    <Svg width={300} height={190} viewBox="0 0 300 190">
      <Rect x={0} y={0} width={300} height={jy} fill="#DCE7EE" />
      {[0, 1, 2, 3].map((i) => (
        <Line key={i} x1={i * 80 + 20} y1={0} x2={i * 80 + 20} y2={jy} stroke="#B5C4CE" strokeWidth={3} />
      ))}
      <Rect x={0} y={jy} width={300} height={94} fill="#F7F5F0" />
      <Rect x={0} y={jy - 3} width={300} height={6} fill="#3A3F45" />
      {peel < 1 && (
        <G>
          <Rect x={x0 + (x1 - x0) * peel} y={jy - 20} width={(x1 - x0) * (1 - peel)} height={10} fill="#3A7BD5" />
          <Rect x={x0 + (x1 - x0) * peel} y={jy + 10} width={(x1 - x0) * (1 - peel)} height={10} fill="#3A7BD5" />
        </G>
      )}
      <Rect x={x0} y={jy - 7} width={beadTo - x0} height={14} rx={7} fill="#FFFFFF" stroke="#C9D2DA" strokeWidth={1} />
      {c > 4 && <Rect x={x0} y={jy - 6} width={tool - x0} height={12} fill="#FFFFFF" />}
      {c < 4 && c > 0.3 && (
        <G transform={`translate(${gx} ${jy})`}>
          <ToolIcon id="gun" flow={1} />
        </G>
      )}
      {c > 4 && c < 6 && (
        <G transform={`translate(${tool} ${jy + 4})`}>
          <ToolIcon id="finger" wet />
        </G>
      )}
      {done && <Circle cx={262} cy={150} r={14} fill={colors.green} stroke={OUT} strokeWidth={2.5} />}
      {done && <Path d="M255 150 l5 5 l9 -10" stroke={OUT} strokeWidth={3} fill="none" />}
      <SvgText x={16} y={150} fontSize={13} fontFamily={fonts.heavy} fill={OUT}>
        {c < 4 ? 'Steady speed, steady squeeze' : c < 6 ? 'Smooth with a wet finger' : 'Pull tape while wet'}
      </SvgText>
      <SvgText x={16} y={172} fontSize={12} fontFamily={fonts.heavy} fill="#5D6B78">
        Then no water until it cures
      </SvgText>
    </Svg>
  );
}
