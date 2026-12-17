import { useRef } from 'react';
import Svg, { G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import { useGameLoop } from '../shared/scene';

const OUT = '#0C1014';

/** Brief-card loop: gauge dips into a groove and reads 3/32, then the FWD forward-cross rotation. */
export function TreadDemo({ width = 300, height = 190, done = false }: { width?: number; height?: number; done?: boolean }) {
  const t0 = useRef(0);
  useGameLoop((dt) => {
    t0.current += dt;
  }, true);
  const t = t0.current;
  const c = done ? 8 : t % 9;
  const gaugeIn = Math.max(0, Math.min(1, (c - 0.4) / 0.8));
  const read = Math.max(0, Math.min(1, (c - 1.2) / 1)) * 3;
  const rot = c > 4.5;
  const k = Math.max(0, Math.min(1, (c - 5) / 1.6));
  const pos = (from: [number, number], to: [number, number]) => [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k];
  const FL: [number, number] = [190, 46];
  const FR: [number, number] = [262, 46];
  const RL: [number, number] = [190, 140];
  const RR: [number, number] = [262, 140];
  return (
    <Svg width={width} height={height} viewBox="0 0 300 190">
      <Rect x={0} y={0} width={300} height={190} fill="#1B232B" />
      {!rot || done ? (
        <G>
          {/* tread with 4 grooves */}
          <Rect x={20} y={40} width={130} height={110} rx={14} fill="#2A2F35" stroke={OUT} strokeWidth={3} />
          {[44, 72, 98, 126].map((x, i) => (
            <Rect key={x} x={x - 5} y={40} width={10} height={110} fill={i === 1 || i === 2 ? '#2A2F35' : '#0A0C0E'} opacity={i === 1 || i === 2 ? 0.55 : 1} />
          ))}
          <G transform={`translate(72 ${40 + gaugeIn * 38})`}>
            <Rect x={-16} y={-4} width={32} height={6} rx={2} fill="#B8C2CC" stroke={OUT} strokeWidth={1.5} />
            <Rect x={-5} y={-34} width={10} height={30} rx={3} fill="#E8C33A" stroke={OUT} strokeWidth={1.5} />
          </G>
          <Rect x={160} y={56} width={128} height={40} rx={8} fill="#0B1117" stroke={colors.gold} strokeWidth={2} />
          <Rect x={168} y={66} width={112} height={14} fill="#E8C33A" />
          {Array.from({ length: 11 }, (_, i) => (
            <Line key={i} x1={170 + i * 10.8} y1={66} x2={170 + i * 10.8} y2={i % 2 ? 71 : 75} stroke={OUT} strokeWidth={1.2} />
          ))}
          <Rect x={170 + read * 10.8 - 1.5} y={62} width={3} height={22} fill={colors.red} />
          <SvgText x={224} y={114} fontSize={14} fontFamily={fonts.brand} fill={read >= 2.9 ? colors.gold : colors.text} textAnchor="middle">
            {read >= 2.9 ? '3/32 · SOON' : 'reading…'}
          </SvgText>
          <SvgText x={224} y={136} fontSize={11} fontFamily={fonts.heavy} fill={colors.textDim} textAnchor="middle">
            2/32 legal · 4/32 replace
          </SvgText>
        </G>
      ) : (
        <G>
          <Rect x={202} y={30} width={48} height={126} rx={16} fill={colors.blue} stroke={OUT} strokeWidth={2.5} />
          <SvgText x={86} y={60} fontSize={16} fontFamily={fonts.brand} fill={colors.text} textAnchor="middle">
            FWD
          </SvgText>
          <SvgText x={86} y={84} fontSize={12} fontFamily={fonts.heavy} fill={colors.textDim} textAnchor="middle">
            fronts straight back
          </SvgText>
          <SvgText x={86} y={102} fontSize={12} fontFamily={fonts.heavy} fill={colors.textDim} textAnchor="middle">
            rears cross forward
          </SvgText>
          {(
            [
              [FL, RL, 'FL'],
              [FR, RR, 'FR'],
              [RL, FR, 'RL'],
              [RR, FL, 'RR'],
            ] as [[number, number], [number, number], string][]
          ).map(([a, b, l]) => {
            const [x, y] = pos(a, b);
            return (
              <G key={l}>
                <Path d={`M${a[0]},${a[1]} L${b[0]},${b[1]}`} stroke={colors.gold} strokeWidth={2} strokeDasharray="4 4" opacity={0.6} />
                <Rect x={x - 12} y={y - 20} width={24} height={40} rx={6} fill="#2A2F35" stroke={OUT} strokeWidth={2} />
                <SvgText x={x} y={y + 4} fontSize={11} fontFamily={fonts.heavy} fill="#F2EEE8" textAnchor="middle">
                  {l}
                </SvgText>
              </G>
            );
          })}
        </G>
      )}
    </Svg>
  );
}
