import { Circle, Defs, Ellipse, G, LinearGradient, Line, Path, Polygon, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { fonts } from '@/src/theme';
import { adiff, type Landmark } from './compassSim';

const OUT = '#0C1014';
export const PX_PER_DEG = 4;
export const HORIZON = 150;

const ridgeH = (b: number, k: number) => {
  const r = (b * Math.PI) / 180;
  return 14 + k * (10 * Math.sin(r * 3 + 1.3) + 7 * Math.sin(r * 7 + 0.4) + 4 * Math.sin(r * 13 + 2.2));
};

/** First-person panorama: skyline, tree line and landmarks at their true bearings around `heading`. */
export function Panorama({ heading, landmarks, w, h, night, whiteout, target, t }: { heading: number; landmarks: Landmark[]; w: number; h: number; night?: boolean; whiteout?: boolean; target?: string; t: number }) {
  const cx = w / 2;
  const xAt = (b: number) => cx + adiff(b, heading) * PX_PER_DEG;
  // skyline paths sampled every 6 px
  const far: string[] = [];
  const near: string[] = [];
  for (let x = -6; x <= w + 6; x += 6) {
    const b = heading + (x - cx) / PX_PER_DEG;
    far.push(`${x},${(HORIZON - 8 - ridgeH(b, 1.3)).toFixed(1)}`);
    const trees = HORIZON - 4 - 6 * Math.abs(Math.sin((b * Math.PI) / 5.5)) - 3 * Math.abs(Math.sin((b * Math.PI) / 2.3));
    near.push(`${x},${trees.toFixed(1)}`);
  }
  const sky0 = night ? '#05080F' : '#8FC8EE';
  const sky1 = night ? '#18203A' : '#D9EEF8';
  const vis = landmarks.filter((l) => Math.abs(adiff(l.brg, heading)) < 60).sort((a, b) => b.far - a.far);
  const tgt = landmarks.find((l) => l.id === target);
  const tOff = tgt ? adiff(tgt.brg, heading) : 0;
  return (
    <G>
      <Defs>
        <LinearGradient id="cpSky" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={sky0} />
          <Stop offset="1" stopColor={sky1} />
        </LinearGradient>
        <LinearGradient id="cpGround" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={night ? '#0E1610' : '#7FA35A'} />
          <Stop offset="1" stopColor={night ? '#070B08' : '#557A38'} />
        </LinearGradient>
      </Defs>
      <Rect x={-200} y={-200} width={w + 400} height={HORIZON + 200} fill="url(#cpSky)" />
      {night && [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => <Circle key={i} cx={(i * 97 + 31 - adiff(heading, 0) * 0.6 + 3600) % (w + 40) - 20} cy={14 + ((i * 53) % 90)} r={1} fill="#FFFFFF" opacity={0.7} />)}
      {/* landmarks behind the skyline (the peak) */}
      {vis.filter((l) => l.id === 'peak').map((l) => <LandmarkArt key={l.id} l={l} x={xAt(l.brg)} night={night} t={t} />)}
      <Polygon points={`-6,${HORIZON} ${far.join(' ')} ${w + 6},${HORIZON}`} fill={night ? '#121A2A' : '#6F8FA8'} />
      <Polygon points={`-6,${HORIZON + 2} ${near.join(' ')} ${w + 6},${HORIZON + 2}`} fill={night ? '#0A120C' : '#2F5A34'} />
      <Rect x={-200} y={HORIZON} width={w + 400} height={h - HORIZON + 200} fill="url(#cpGround)" />
      {vis.filter((l) => l.id !== 'peak').map((l) => <LandmarkArt key={l.id} l={l} x={xAt(l.brg)} night={night} t={t} />)}
      {whiteout && <Rect x={-200} y={-200} width={w + 400} height={h + 400} fill="#E8ECEE" opacity={0.94} />}
      {/* sight line out of the travel arrow */}
      <Line x1={cx} y1={18} x2={cx} y2={h} stroke={night ? '#B8FF9A' : '#FFFFFF'} strokeWidth={1.4} strokeDasharray="5 4" opacity={0.85} />
      <Polygon points={`${cx},12 ${cx - 6},22 ${cx + 6},22`} fill={night ? '#B8FF9A' : '#E8402A'} stroke={OUT} strokeWidth={1.2} />
      {/* where is the target if it is out of view */}
      {tgt && !whiteout && Math.abs(tOff) > 44 && (
        <G>
          <Polygon points={tOff < 0 ? `8,${HORIZON - 40} 20,${HORIZON - 50} 20,${HORIZON - 30}` : `${w - 8},${HORIZON - 40} ${w - 20},${HORIZON - 50} ${w - 20},${HORIZON - 30}`} fill="#FFD23C" stroke={OUT} strokeWidth={1.5} />
          <SvgText x={tOff < 0 ? 24 : w - 24} y={HORIZON - 36} fontSize={11} fontFamily={fonts.heavy} fontWeight="800" fill="#FFFFFF" stroke={OUT} strokeWidth={3} strokeLinejoin="round" textAnchor={tOff < 0 ? 'start' : 'end'}>
            {tgt.name}
          </SvgText>
          <SvgText x={tOff < 0 ? 24 : w - 24} y={HORIZON - 36} fontSize={11} fontFamily={fonts.heavy} fontWeight="800" fill="#FFFFFF" textAnchor={tOff < 0 ? 'start' : 'end'}>
            {tgt.name}
          </SvgText>
        </G>
      )}
    </G>
  );
}

function Label({ x, y, text, night }: { x: number; y: number; text: string; night?: boolean }) {
  return (
    <G>
      <SvgText x={x} y={y} fontSize={10.5} fontFamily={fonts.heavy} fontWeight="800" fill="#FFFFFF" stroke={OUT} strokeWidth={3} strokeLinejoin="round" textAnchor="middle" opacity={night ? 0.8 : 1}>
        {text}
      </SvgText>
      <SvgText x={x} y={y} fontSize={10.5} fontFamily={fonts.heavy} fontWeight="800" fill="#FFFFFF" textAnchor="middle" opacity={night ? 0.8 : 1}>
        {text}
      </SvgText>
    </G>
  );
}

function LandmarkArt({ l, x, night, t }: { l: Landmark; x: number; night?: boolean; t: number }) {
  const H = HORIZON;
  const ink = night ? '#05070A' : OUT;
  const blink = 0.5 + 0.5 * Math.sin(t * 4);
  switch (l.id) {
    case 'peak':
      return (
        <G>
          <Polygon points={`${x - 70},${H - 8} ${x - 8},${H - 92} ${x + 6},${H - 84} ${x + 70},${H - 8}`} fill={night ? '#1A2438' : '#8CA2B8'} />
          {!night && <Polygon points={`${x - 22},${H - 72} ${x - 8},${H - 92} ${x + 6},${H - 84} ${x + 18},${H - 70} ${x + 4},${H - 74} ${x - 8},${H - 66}`} fill="#F4F8FB" />}
          <Label x={x} y={H - 98} text={l.name} night={night} />
        </G>
      );
    case 'tower':
      return (
        <G>
          <Path d={`M${x - 9} ${H - 2} L${x - 4} ${H - 46} M${x + 9} ${H - 2} L${x + 4} ${H - 46} M${x - 7} ${H - 20} L${x + 6} ${H - 34} M${x + 7} ${H - 20} L${x - 6} ${H - 34}`} stroke={night ? '#0B0F14' : '#4A3A2A'} strokeWidth={2} />
          <Rect x={x - 8} y={H - 58} width={16} height={12} fill={night ? '#0B0F14' : '#7A5A3A'} stroke={ink} strokeWidth={1.2} />
          <Path d={`M${x - 10} ${H - 58} L${x} ${H - 66} L${x + 10} ${H - 58} Z`} fill={night ? '#0B0F14' : '#5A3A2A'} />
          {night && <Rect x={x - 5} y={H - 55} width={10} height={6} fill="#FFD27A" opacity={0.9} />}
          <Label x={x} y={H - 72} text={l.name} night={night} />
        </G>
      );
    case 'mast':
      return (
        <G>
          <Path d={`M${x - 5} ${H - 2} L${x} ${H - 80} L${x + 5} ${H - 2} M${x - 4} ${H - 20} L${x + 4} ${H - 28} M${x + 4} ${H - 20} L${x - 4} ${H - 28} M${x - 3} ${H - 44} L${x + 3} ${H - 52} M${x + 3} ${H - 44} L${x - 3} ${H - 52}`} stroke={night ? '#0B0F14' : '#5A6470'} strokeWidth={1.6} fill="none" />
          <Circle cx={x} cy={H - 82} r={3} fill="#FF3A2A" opacity={night ? blink : 0.9} />
          {night && <Circle cx={x} cy={H - 82} r={9} fill="#FF3A2A" opacity={blink * 0.3} />}
          <Label x={x} y={H - 92} text={l.name} night={night} />
        </G>
      );
    case 'barn':
      return (
        <G>
          <Rect x={x - 18} y={H + 2} width={36} height={22} fill={night ? '#0B0F14' : '#B23A2E'} stroke={ink} strokeWidth={1.5} />
          <Path d={`M${x - 21} ${H + 4} L${x} ${H - 12} L${x + 21} ${H + 4} Z`} fill={night ? '#0B0F14' : '#5A2A22'} stroke={ink} strokeWidth={1.5} />
          {!night && <Path d={`M${x - 6} ${H + 24} L${x - 6} ${H + 10} L${x + 6} ${H + 10} L${x + 6} ${H + 24} M${x - 6} ${H + 10} L${x + 6} ${H + 24} M${x + 6} ${H + 10} L${x - 6} ${H + 24}`} stroke="#F2E6D8" strokeWidth={1.4} fill="none" />}
          <Label x={x} y={H - 16} text={l.name} night={night} />
        </G>
      );
    case 'lake':
      return (
        <G>
          <Ellipse cx={x} cy={H + 16} rx={52} ry={8} fill={night ? '#16243A' : '#6FB4E4'} stroke={night ? '#22344A' : '#3D8BCB'} strokeWidth={1.4} />
          <Label x={x} y={H + 38} text={l.name} night={night} />
        </G>
      );
    case 'pine':
      return (
        <G>
          <Rect x={x - 3} y={H + 20} width={6} height={18} fill={night ? '#05070A' : '#5A3A22'} />
          {[0, 1, 2, 3].map((i) => (
            <Polygon key={i} points={`${x},${H - 40 + i * 14} ${x - 14 - i * 5},${H - 14 + i * 14} ${x + 14 + i * 5},${H - 14 + i * 14}`} fill={night ? '#05070A' : '#1F4A2A'} stroke={ink} strokeWidth={1} />
          ))}
          <Label x={x} y={H - 46} text={l.name} night={night} />
        </G>
      );
    case 'cabin':
      return (
        <G>
          <Rect x={x - 15} y={H + 4} width={30} height={16} fill={night ? '#0B0F14' : '#8A5A32'} stroke={ink} strokeWidth={1.4} />
          <Path d={`M${x - 18} ${H + 5} L${x} ${H - 8} L${x + 18} ${H + 5} Z`} fill={night ? '#0B0F14' : '#4A3A30'} stroke={ink} strokeWidth={1.4} />
          <Rect x={x + 7} y={H - 10} width={4} height={9} fill={night ? '#0B0F14' : '#6A5A50'} />
          {night && <Rect x={x - 9} y={H + 9} width={6} height={5} fill="#FFD27A" />}
          <Label x={x} y={H - 14} text={l.name} night={night} />
        </G>
      );
    case 'cairn':
      return (
        <G>
          {[0, 1, 2, 3].map((i) => (
            <Ellipse key={i} cx={x + (i % 2 ? 1.5 : -1.5)} cy={H + 30 - i * 7} rx={10 - i * 2} ry={4} fill={night ? '#0B0F14' : '#9AA0A6'} stroke={ink} strokeWidth={1.2} />
          ))}
          <Label x={x} y={H + 2} text={l.name} night={night} />
        </G>
      );
  }
}

/** Phone / knife lying on the ground beside the compass. */
export function MetalArt({ id, x, y, lift }: { id: 'phone' | 'knife'; x: number; y: number; lift?: boolean }) {
  const s = lift ? 1.08 : 1;
  if (id === 'phone')
    return (
      <G transform={`translate(${x} ${y}) scale(${s}) rotate(-12)`}>
        <Rect x={-13} y={-22} width={26} height={44} rx={5} fill="#1C1F24" stroke={OUT} strokeWidth={2} />
        <Rect x={-10} y={-17} width={20} height={32} rx={2} fill="#3A6EA8" />
        <Circle cx={0} cy={18} r={2} fill="#9AA6B2" />
      </G>
    );
  return (
    <G transform={`translate(${x} ${y}) scale(${s}) rotate(28)`}>
      <Rect x={-4} y={-4} width={22} height={9} rx={4} fill="#7A3A22" stroke={OUT} strokeWidth={1.8} />
      <Path d="M-4 -3 L-26 -1 Q-30 1 -26 4 L-4 4 Z" fill="#C8D0D8" stroke={OUT} strokeWidth={1.8} />
    </G>
  );
}
