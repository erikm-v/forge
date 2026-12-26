import { Circle, G, Line, Path, Polygon, Rect, Text as SvgText } from 'react-native-svg';
import { fonts } from '@/src/theme';

const OUT = '#0C1014';

/**
 * A baseplate (orienteering) compass, top-down.
 * - (x, y): centre of the housing. `rot`: baseplate rotation, degrees clockwise (0 = travel arrow up).
 * - `bezel`: degree reading at the index line. `needle`: absolute screen angle of the red end (deg clockwise from up).
 * - `decl`: adjustable-declination offset of the orienting arrow (deg, + east).
 * Everything scales from the housing radius R.
 */
export function BaseplateCompass({
  x,
  y,
  R,
  rot = 0,
  bezel,
  needle,
  decl = 0,
  showNeedle = true,
  night = false,
  highlight,
  plateAlpha = 0.86,
  labels = true,
}: {
  x: number;
  y: number;
  R: number;
  rot?: number;
  bezel: number;
  needle: number;
  decl?: number;
  showNeedle?: boolean;
  night?: boolean;
  /** glow one part (lesson anatomy) */
  highlight?: 'dot' | 'bezel' | 'arrow' | 'lines' | 'needle' | 'index' | 'edge' | null;
  plateAlpha?: number;
  labels?: boolean;
}) {
  const front = R * 2.45;
  const back = R * 1.5;
  const hw = R * 1.18;
  const tickEvery = R >= 60 ? 2 : 10;
  const labelEvery = R >= 90 ? 20 : R >= 60 ? 30 : 90;
  const fs = Math.max(6, R * 0.15);
  const lum = night ? '#B8FF9A' : '#FFFFFF';
  const hl = '#FFD23C';
  const plate = night ? 'rgba(40,60,70,0.85)' : `rgba(214,232,240,${plateAlpha})`;
  return (
    <G>
      {/* baseplate */}
      <G transform={`translate(${x} ${y}) rotate(${rot})`}>
        <Rect x={-hw} y={-front} width={hw * 2} height={front + back} rx={R * 0.22} fill={plate} stroke={OUT} strokeWidth={Math.max(1.2, R * 0.025)} />
        {highlight === 'edge' && <Line x1={-hw} y1={-front + 6} x2={-hw} y2={back - 6} stroke={hl} strokeWidth={R * 0.08} opacity={0.8} />}
        {/* ruler ticks along the left edge */}
        {Array.from({ length: Math.floor((front + back - R * 0.4) / (R * 0.1)) }, (_, i) => {
          const yy = -front + R * 0.2 + i * R * 0.1;
          const L = i % 10 === 0 ? R * 0.16 : i % 5 === 0 ? R * 0.11 : R * 0.06;
          return <Line key={i} x1={-hw} y1={yy} x2={-hw + L} y2={yy} stroke={OUT} strokeWidth={Math.max(0.5, R * 0.01)} opacity={0.7} />;
        })}
        {/* direction-of-travel arrow + centre line */}
        <Line x1={0} y1={-front + R * 0.4} x2={0} y2={-R * 1.02} stroke={OUT} strokeWidth={Math.max(0.8, R * 0.018)} opacity={0.6} />
        <Polygon points={`0,${-front + R * 0.1} ${-R * 0.22},${-front + R * 0.55} ${R * 0.22},${-front + R * 0.55}`} fill={night ? lum : '#E8402A'} stroke={OUT} strokeWidth={Math.max(0.8, R * 0.02)} />
        {highlight === 'dot' && <Circle cx={0} cy={-front + R * 0.38} r={R * 0.38} fill="none" stroke={hl} strokeWidth={R * 0.06} />}
        {/* index line */}
        <Rect x={-R * 0.03} y={-R * 1.2} width={R * 0.06} height={R * 0.2} fill={night ? lum : OUT} />
        {highlight === 'index' && <Circle cx={0} cy={-R * 1.1} r={R * 0.18} fill="none" stroke={hl} strokeWidth={R * 0.05} />}
        {/* housing */}
        <G transform={`rotate(${-bezel})`}>
          <Circle cx={0} cy={0} r={R} fill={night ? '#1A262C' : '#2A3540'} stroke={OUT} strokeWidth={Math.max(1.2, R * 0.03)} />
          <Circle cx={0} cy={0} r={R * 0.8} fill={night ? '#0F1A1E' : '#EAF3F7'} stroke={OUT} strokeWidth={Math.max(0.8, R * 0.015)} />
          {highlight === 'bezel' && <Circle cx={0} cy={0} r={R * 0.9} fill="none" stroke={hl} strokeWidth={R * 0.2} opacity={0.6} />}
          {Array.from({ length: 360 / tickEvery }, (_, i) => {
            const deg = i * tickEvery;
            const a = (deg * Math.PI) / 180;
            const long = deg % 10 === 0;
            const r0 = R * (long ? 0.83 : 0.88);
            return <Line key={i} x1={Math.sin(a) * r0} y1={-Math.cos(a) * r0} x2={Math.sin(a) * R * 0.96} y2={-Math.cos(a) * R * 0.96} stroke={lum} strokeWidth={long ? Math.max(0.7, R * 0.014) : Math.max(0.4, R * 0.008)} />;
          })}
          {labels &&
            Array.from({ length: 360 / labelEvery }, (_, i) => {
              const deg = i * labelEvery;
              const card = deg % 90 === 0;
              const txt = card ? ['N', 'E', 'S', 'W'][deg / 90] : `${deg}`;
              return (
                <G key={i} transform={`rotate(${deg})`}>
                  <SvgText x={0} y={-R * 0.62} fontSize={card ? fs * 1.15 : fs} fontFamily={fonts.black} fontWeight="900" fill={deg === 0 ? '#FF6A55' : lum} textAnchor="middle">
                    {txt}
                  </SvgText>
                </G>
              );
            })}
          {/* orienting lines + arrow (rotate with the bezel, offset by declination) */}
          <G transform={`rotate(${decl})`}>
            {[-0.42, -0.26, 0.26, 0.42].map((k) => (
              <Line key={k} x1={k * R} y1={-R * 0.48} x2={k * R} y2={R * 0.6} stroke={night ? '#5AA0FF' : '#E8402A'} strokeWidth={Math.max(0.6, R * 0.012)} opacity={0.75} />
            ))}
            {highlight === 'lines' && <Rect x={-R * 0.48} y={-R * 0.5} width={R * 0.96} height={R * 1.12} fill="none" stroke={hl} strokeWidth={R * 0.05} />}
            <Path
              d={`M0 ${-R * 0.5} L${-R * 0.14} ${-R * 0.26} L${-R * 0.065} ${-R * 0.26} L${-R * 0.065} ${R * 0.34} L${R * 0.065} ${R * 0.34} L${R * 0.065} ${-R * 0.26} L${R * 0.14} ${-R * 0.26} Z`}
              fill="none"
              stroke={night ? lum : '#E8402A'}
              strokeWidth={Math.max(1, R * 0.03)}
              strokeLinejoin="round"
            />
            {highlight === 'arrow' && <Circle cx={0} cy={-R * 0.08} r={R * 0.46} fill="none" stroke={hl} strokeWidth={R * 0.05} />}
          </G>
        </G>
      </G>
      {/* magnetic needle: absolute screen angle */}
      {showNeedle && (
        <G transform={`translate(${x} ${y}) rotate(${needle})`}>
          {highlight === 'needle' && <Circle cx={0} cy={0} r={R * 0.6} fill="none" stroke={hl} strokeWidth={R * 0.05} />}
          <Polygon points={`0,${-R * 0.58} ${-R * 0.085},0 ${R * 0.085},0`} fill="#E8402A" stroke={OUT} strokeWidth={Math.max(0.6, R * 0.012)} />
          <Polygon points={`0,${R * 0.58} ${-R * 0.085},0 ${R * 0.085},0`} fill={night ? '#B8FF9A' : '#F2F2F2'} stroke={OUT} strokeWidth={Math.max(0.6, R * 0.012)} />
          <Circle cx={0} cy={0} r={R * 0.05} fill="#9AA6B2" stroke={OUT} strokeWidth={Math.max(0.5, R * 0.01)} />
        </G>
      )}
    </G>
  );
}

/** Smallest signed difference a - b in degrees, -180..180. */
export function angDiff(a: number, b: number) {
  return ((((a - b) % 360) + 540) % 360) - 180;
}
export const norm360 = (a: number) => ((a % 360) + 360) % 360;
export const fmtDeg = (a: number) => `${String(Math.round(norm360(a)) % 360).padStart(3, '0')}°`;
