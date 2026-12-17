import { useRef } from 'react';
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import { useGameLoop } from '../shared/scene';
import { AMBER, DashSymbol, RED } from './art';

/** Brief-card loop: amber light = carry on; red oil light = signal, shoulder, stop, hazards, engine off. */
export function DashDemo({ width = 300, height = 190, done = false }: { width?: number; height?: number; done?: boolean }) {
  const t0 = useRef(0);
  useGameLoop((dt) => {
    t0.current += dt;
  }, true);
  const t = t0.current;
  const c = done ? 9.5 : t % 10;
  const amber = c > 0.6 && c < 3.6;
  const red = c >= 4;
  const move = Math.max(0, Math.min(1, (c - 5) / 1.6));
  const stopped = c > 7.2;
  const off = c > 8.3;
  const blink = Math.floor(t * 2.6) % 2 === 0;
  const carX = 165 + move * 64;
  const scroll = stopped ? 0 : (t * 90) % 40;
  const label = c < 4 ? (amber ? 'Amber: carry on, book a check' : 'Watch the dash') : c < 7.2 ? 'Red: signal, onto the shoulder' : off ? 'Hazards on, engine off' : 'Stop fully off the lane';
  return (
    <Svg width={width} height={height} viewBox="0 0 300 190">
      <Rect x={0} y={0} width={300} height={190} fill="#1B232B" />
      {/* top-down road */}
      <Rect x={60} y={0} width={180} height={120} fill="#3A4046" />
      <Rect x={200} y={0} width={60} height={120} fill="#50565C" />
      <Line x1={200} y1={0} x2={200} y2={120} stroke="#EEF1F3" strokeWidth={2} />
      {[0, 1, 2, 3].map((k) => (
        <Rect key={k} x={128} y={k * 40 - 40 + scroll} width={4} height={18} fill="#F2C230" />
      ))}
      <G transform={`translate(${carX} 58)`}>
        <Rect x={-14} y={-24} width={28} height={48} rx={7} fill={colors.blue} stroke="#0C1014" strokeWidth={2.5} />
        <Rect x={-10} y={-14} width={20} height={10} rx={2} fill="#9ED4F5" />
        {((c > 4.6 && c < 6.8 && blink) || (off && blink)) && (
          <G>
            <Circle cx={12} cy={-22} r={4} fill={AMBER} />
            <Circle cx={12} cy={22} r={4} fill={AMBER} />
            {off && <Circle cx={-12} cy={-22} r={4} fill={AMBER} />}
            {off && <Circle cx={-12} cy={22} r={4} fill={AMBER} />}
          </G>
        )}
      </G>
      {/* mini cluster */}
      <Rect x={40} y={124} width={220} height={40} rx={12} fill="#06080A" stroke="#2E3944" strokeWidth={2} />
      <DashSymbol id="tpms" x={90} y={144} color={amber ? AMBER : '#2B333B'} />
      <DashSymbol id="oil" x={150} y={144} color={red && !off ? RED : '#2B333B'} />
      <DashSymbol id="temp" x={210} y={144} color="#2B333B" />
      <SvgText x={150} y={182} fontSize={13} fontFamily={fonts.heavy} fill={red ? colors.red : colors.text} textAnchor="middle">
        {done ? 'Red = stop. Amber = soon.' : label}
      </SvgText>
      {off && <Path d="M262,100 l10,10 M272,100 l-10,10" stroke={colors.green} strokeWidth={0} />}
    </Svg>
  );
}
