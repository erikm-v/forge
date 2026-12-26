import { useRef } from 'react';
import Svg, { Circle, Ellipse, G, Line, Rect, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import { useGameLoop } from '../shared/scene';
import { Chopper, Hiker, OUT } from './art';

const STOP = ['STOP', 'THINK', 'OBSERVE', 'PLAN'];

/** Brief-card loop: STOP, then a clearing fills with signals and a helicopter spots the flash. */
export function LostDemo({ width = 300, height = 190, done = false }: { width?: number; height?: number; done?: boolean }) {
  const t0 = useRef(0);
  useGameLoop((dt) => {
    t0.current += dt;
  }, true);
  const t = t0.current;
  const c = done ? 9 : t % 10;
  const step = Math.min(3, Math.floor(c / 0.8));
  const showV = c > 3.4;
  const fires = c > 4.4 ? Math.min(3, Math.floor((c - 4.4) / 0.4) + 1) : 0;
  const heliX = 340 - Math.max(0, c - 6) * 90;
  const flash = c > 6.8 && c < 8.6;
  return (
    <Svg width={width} height={height} viewBox="0 0 300 190">
      <Rect x={0} y={0} width={300} height={190} fill="#2C5530" />
      {Array.from({ length: 26 }, (_, i) => (
        <Circle key={i} cx={(i * 47) % 300} cy={(i * 71) % 170} r={11} fill="#24492A" stroke="#12221A" strokeWidth={1.2} />
      ))}
      <Ellipse cx={150} cy={96} rx={92} ry={58} fill="#8CA857" />
      {showV && (
        <G>
          <Line x1={98} y1={70} x2={118} y2={122} stroke="#93653C" strokeWidth={7} strokeLinecap="round" />
          <Line x1={118} y1={122} x2={140} y2={70} stroke="#93653C" strokeWidth={7} strokeLinecap="round" />
        </G>
      )}
      {[
        [178, 70],
        [222, 84],
        [190, 124],
      ]
        .slice(0, fires)
        .map(([x, y], i) => (
          <G key={i}>
            <Circle cx={x} cy={y} r={6 + Math.sin(t * 12 + i) * 1.2} fill={colors.orange} stroke={OUT} strokeWidth={1.5} />
            {[0, 1].map((k) => {
              const ph = (t * 0.6 + k / 2 + i * 0.3) % 1;
              return <Circle key={k} cx={x + ph * 16} cy={y - ph * 30} r={4 + ph * 8} fill="#E8ECEF" opacity={(1 - ph) * 0.6} />;
            })}
          </G>
        ))}
      <Hiker p={{ x: 150, y: 140 }} t={t} panic={c < 1 ? 1 - c : 0} sit={c < 3.2} />
      {c > 6 && heliX > -40 && <Chopper x={heliX} y={40} t={t} spotted={c > 7.6} />}
      {flash && <Line x1={150} y1={140} x2={heliX} y2={40} stroke="#FFFFFF" strokeWidth={2.5} opacity={0.8} />}
      <Rect x={0} y={164} width={300} height={26} fill="rgba(12,16,20,0.75)" />
      {c < 3.2 ? (
        STOP.map((w, i) => (
          <SvgText key={w} x={40 + i * 74} y={182} fontSize={13} fontFamily={fonts.black} fill={i <= step ? colors.gold : '#56616C'} textAnchor="middle">
            {w}
          </SvgText>
        ))
      ) : (
        <SvgText x={150} y={182} fontSize={13} fontFamily={fonts.heavy} fill="#FFFFFF" textAnchor="middle">
          {c < 6 ? 'Open ground: bright, big V, three fires' : 'Flash the aircraft. Stay put'}
        </SvgText>
      )}
    </Svg>
  );
}
