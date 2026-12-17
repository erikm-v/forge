import { useRef } from 'react';
import Svg, { Circle, Ellipse, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import { useGameLoop } from '../shared/scene';
import { OUT } from './art';

const DIPPER: [number, number][] = [
  [0, 0],
  [1, 30],
  [30, 34],
  [34, 8],
  [58, 0],
  [78, -6],
  [100, 4],
];

/** Brief-card loop: shadow stick (two marks, W-E line, north) then Dipper pointers to Polaris. */
export function SkyDemo({ width = 300, height = 190, done = false }: { width?: number; height?: number; done?: boolean }) {
  const t0 = useRef(0);
  useGameLoop((dt) => {
    t0.current += dt;
  }, true);
  const c = done ? 4.6 : t0.current % 10;
  const night = !done && c >= 5;
  if (!night) {
    // shadow stick: tip creeps right (west -> east)
    const k = Math.min(1, Math.max(0, (c - 1.2) / 1.6));
    const stick = { x: 150, y: 150 };
    const tip = { x: 112 + k * 60, y: 62 - k * 4 };
    return (
      <Svg width={width} height={height} viewBox="0 0 300 190">
        <Rect x={0} y={0} width={300} height={190} fill="#7B984A" />
        <Path d={`M${stick.x - 3} ${stick.y} L${tip.x} ${tip.y} L${stick.x + 3} ${stick.y} Z`} fill="#24301A" opacity={0.8} />
        <Circle cx={stick.x} cy={stick.y} r={5} fill="#B9783E" stroke={OUT} strokeWidth={2} />
        {c > 0.6 && <Ellipse cx={112} cy={62} rx={7} ry={6} fill="#A9ADB0" stroke={OUT} strokeWidth={2} />}
        {c > 3 && <Ellipse cx={172} cy={58} rx={7} ry={6} fill="#A9ADB0" stroke={OUT} strokeWidth={2} />}
        {c > 3.4 && <Line x1={70} y1={65} x2={214} y2={55} stroke="#A8794A" strokeWidth={3} strokeDasharray="6 5" />}
        {c > 3.4 && (
          <G>
            <SvgText x={104} y={88} fontSize={14} fontFamily={fonts.black} fill="#FFFFFF" textAnchor="middle">
              W
            </SvgText>
            <SvgText x={180} y={84} fontSize={14} fontFamily={fonts.black} fill="#FFFFFF" textAnchor="middle">
              E
            </SvgText>
          </G>
        )}
        {c > 3.9 && (
          <G>
            <Line x1={142} y1={70} x2={140} y2={24} stroke={OUT} strokeWidth={7} strokeLinecap="round" />
            <Line x1={142} y1={70} x2={140} y2={24} stroke={colors.green} strokeWidth={4} strokeLinecap="round" />
            <Path d="M140 12 L132 28 L148 28 Z" fill={colors.green} stroke={OUT} strokeWidth={2} />
            <SvgText x={160} y={24} fontSize={14} fontFamily={fonts.black} fill={colors.green}>
              N
            </SvgText>
          </G>
        )}
        <Rect x={0} y={164} width={300} height={26} fill="rgba(12,16,20,0.7)" />
        <SvgText x={150} y={182} fontSize={13} fontFamily={fonts.heavy} fill="#FFFFFF" textAnchor="middle">
          {c < 3 ? 'Mark the tip, wait 15 min, mark again' : 'First mark west, second east'}
        </SvgText>
      </Svg>
    );
  }
  const n = c - 5;
  const rot = -n * 6;
  const pole = { x: 220, y: 70 };
  const k = Math.min(1, Math.max(0, (n - 1.5) / 1.8));
  return (
    <Svg width={width} height={height} viewBox="0 0 300 190">
      <Rect x={0} y={0} width={300} height={190} fill="#0B1428" />
      {Array.from({ length: 30 }, (_, i) => (
        <Circle key={i} cx={(i * 83) % 300} cy={(i * 47) % 160} r={0.9} fill="#C9D6F2" opacity={0.6} />
      ))}
      <G transform={`rotate(${rot} ${pole.x} ${pole.y})`}>
        <G transform="translate(70 120) rotate(71.6)">
          {DIPPER.slice(0, -1).map((p, i) => (
            <Line key={i} x1={p[0]} y1={p[1]} x2={DIPPER[i + 1][0]} y2={DIPPER[i + 1][1]} stroke="#6E8BFF" strokeWidth={1} opacity={0.5} />
          ))}
          <Line x1={34} y1={8} x2={0} y2={0} stroke="#6E8BFF" strokeWidth={1} opacity={0.5} />
          {DIPPER.map((p, i) => (
            <Circle key={i} cx={p[0]} cy={p[1]} r={i < 2 ? 3.4 : 2.6} fill={i < 2 ? colors.gold : '#EAF1FF'} />
          ))}
        </G>
      </G>
      {k > 0 && (() => {
        // pointer line from Merak through Dubhe toward Polaris
        const rad = (rot * Math.PI) / 180;
        const rp = (x: number, y: number) => {
          const dx = x - pole.x;
          const dy = y - pole.y;
          return { x: pole.x + dx * Math.cos(rad) - dy * Math.sin(rad), y: pole.y + dx * Math.sin(rad) + dy * Math.cos(rad) };
        };
        const a62 = (71.6 * Math.PI) / 180;
        const loc = (px: number, py: number) => rp(70 + px * Math.cos(a62) - py * Math.sin(a62), 120 + px * Math.sin(a62) + py * Math.cos(a62));
        const dubhe = loc(0, 0);
        const end = { x: dubhe.x + (pole.x - dubhe.x) * k, y: dubhe.y + (pole.y - dubhe.y) * k };
        return <Line x1={dubhe.x} y1={dubhe.y} x2={end.x} y2={end.y} stroke={colors.gold} strokeWidth={2} strokeDasharray="5 4" />;
      })()}
      <Circle cx={pole.x} cy={pole.y} r={3.2} fill="#FFFFFF" />
      {k >= 1 && <Circle cx={pole.x} cy={pole.y} r={9} fill="none" stroke={colors.green} strokeWidth={2} />}
      {k >= 1 && <Line x1={pole.x} y1={pole.y + 12} x2={pole.x} y2={150} stroke="#FFFFFF" strokeDasharray="3 5" strokeWidth={1.5} />}
      <Path d="M0 150 L20 138 L32 150 L50 132 L66 150 L90 140 L110 150 L140 134 L160 150 L190 138 L214 150 L240 132 L262 150 L284 140 L300 150 L300 190 L0 190 Z" fill="#04070C" />
      {k >= 1 && (
        <SvgText x={pole.x} y={160} fontSize={13} fontFamily={fonts.black} fill={colors.green} textAnchor="middle">
          N
        </SvgText>
      )}
      <Rect x={0} y={164} width={300} height={26} fill="rgba(12,16,20,0.7)" />
      <SvgText x={150} y={182} fontSize={13} fontFamily={fonts.heavy} fill="#FFFFFF" textAnchor="middle">
        Pointers x5 to Polaris, drop to the horizon
      </SvgText>
    </Svg>
  );
}
