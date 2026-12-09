import { useState, type ReactNode } from 'react';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import { SteakArt } from '../grill/art';
import { useGameLoop } from '../shared/scene';
import type { FoodId } from './variants';

export const OUT = '#0C1014';

/** One raw food, centred on 0,0, bottom edge near y = +12. About FOOD_INFO[id].w wide. */
export function FoodArt({ id, x, y, s = 1, uid }: { id: FoodId; x: number; y: number; s?: number; uid: string }) {
  let body: ReactNode = null;
  switch (id) {
    case 'thinSteak':
    case 'thickSteak': {
      const thick = id === 'thickSteak';
      body = (
        <G transform={`scale(0.56) translate(0 ${thick ? -14 : -4})`}>
          <SteakArt x={0} y={0} up={0} crust={[0.05, 0.05]} soot={[0, 0]} core={18} clipId={uid} badge={false} thick={thick ? 34 : 4} marks={false} />
        </G>
      );
      break;
    }
    case 'burger':
      body = (
        <G>
          <Ellipse cx={0} cy={8} rx={25} ry={7} fill="#8E3A40" stroke={OUT} strokeWidth={2} />
          <Ellipse cx={0} cy={2} rx={25} ry={10} fill="#C25A64" stroke={OUT} strokeWidth={2.2} />
          <Circle cx={-8} cy={0} r={2} fill="#E9A0A6" />
          <Circle cx={6} cy={4} r={1.8} fill="#E9A0A6" />
          <Circle cx={10} cy={-2} r={1.6} fill="#E9A0A6" />
        </G>
      );
      break;
    case 'chicken':
      body = (
        <G>
          <Path d="M-26,4 C-28,-10 -8,-14 6,-8 L20,-4 C26,-8 32,-4 29,1 C33,4 28,9 23,6 L8,8 C-6,14 -24,14 -26,4 Z" fill="#EDC9A8" stroke={OUT} strokeWidth={2.2} strokeLinejoin="round" />
          <Path d="M-16,0 Q-8,-6 2,-3" stroke="#F7E2CC" strokeWidth={3} fill="none" strokeLinecap="round" />
        </G>
      );
      break;
    case 'sausage':
      body = (
        <G>
          {[-6, 6].map((dy) => (
            <G key={dy}>
              <Rect x={-27} y={dy - 5.5} width={54} height={11} rx={5.5} fill="#D98C7A" stroke={OUT} strokeWidth={2} />
              <Line x1={-18} y1={dy - 2} x2={14} y2={dy - 2} stroke="#F0B8A8" strokeWidth={2} strokeLinecap="round" />
            </G>
          ))}
        </G>
      );
      break;
    case 'veg':
      body = (
        <G>
          <Line x1={-30} y1={2} x2={30} y2={2} stroke="#B48A5A" strokeWidth={3} strokeLinecap="round" />
          {[
            [-20, '#E0463C'],
            [-7, '#7BC62D'],
            [6, '#F2D7E4'],
            [19, '#FFC93C'],
          ].map(([vx, c]) => (
            <Rect key={vx as number} x={(vx as number) - 6} y={-6} width={12} height={15} rx={4} fill={c as string} stroke={OUT} strokeWidth={2} />
          ))}
        </G>
      );
      break;
    case 'brisket':
      body = (
        <G>
          <Path d="M-34,10 L-32,-8 C-20,-14 20,-14 34,-6 L34,10 Z" fill="#B54848" stroke={OUT} strokeWidth={2.4} strokeLinejoin="round" />
          <Path d="M-32,-8 C-20,-14 20,-14 34,-6 L34,-1 C20,-8 -20,-8 -32,-3 Z" fill="#F2E6D8" stroke={OUT} strokeWidth={1.6} />
          <Line x1={-24} y1={4} x2={24} y2={4} stroke="#8E3A40" strokeWidth={2} />
        </G>
      );
      break;
    case 'ribs':
      body = (
        <G>
          <Path d="M-34,8 C-34,-6 -20,-10 0,-10 C20,-10 34,-8 34,4 L30,10 L-30,10 Z" fill="#C2505A" stroke={OUT} strokeWidth={2.4} strokeLinejoin="round" />
          {[-22, -11, 0, 11, 22].map((bx) => (
            <Rect key={bx} x={bx - 2.5} y={-12} width={5} height={24} rx={2.5} fill="#F2EEE8" stroke={OUT} strokeWidth={1.5} />
          ))}
        </G>
      );
      break;
    case 'roast':
      body = (
        <G>
          <Ellipse cx={0} cy={0} rx={30} ry={12} fill="#B9505A" stroke={OUT} strokeWidth={2.4} />
          {[-16, -5, 6, 17].map((lx) => (
            <Path key={lx} d={`M${lx},-12 Q${lx + 3},0 ${lx},12`} stroke="#F2EEE8" strokeWidth={2} fill="none" />
          ))}
        </G>
      );
      break;
  }
  return <G transform={`translate(${x} ${y}) scale(${s})`}>{body}</G>;
}

/** Glowing coal lump. heat 0..1 */
export function coalFill(heat: number, ph: number, t: number) {
  const k = Math.max(0, Math.min(1, heat * (0.85 + 0.15 * Math.sin(t * 1.3 + ph))));
  if (k < 0.05) return '#3A3D42';
  const r = Math.round(90 + (255 - 90) * k);
  const g = Math.round(40 + (96 - 40) * k);
  const b = Math.round(30 + (20 - 30) * k);
  return `rgb(${r},${g},${b})`;
}

/** Animated brief: cross-section with coals on the hot side and air drawn across to the top vent. */
export function ZonesDemo({ gas = false, three = false, mirror = false, width = 300, height = 190, clipKey = 'a' }: { gas?: boolean; three?: boolean; mirror?: boolean; width?: number; height?: number; clipKey?: string }) {
  const bowl = gas ? 'M30,100 L270,100 L256,168 L44,168 Z' : 'M30,100 A120,72 0 0 0 270,100 Z';
  const [t, setT] = useState(0);
  useGameLoop((_dt, time) => setT(time), true);
  const dash = -((t * 40) % 24);
  const hotW = three ? 70 : 110;
  const coals: [number, number][] = [];
  if (!gas) {
    for (let i = 0; i < 7; i++) for (let l = 0; l < 4 - Math.floor(i / 2); l++) coals.push([62 + i * 15 + (l % 2) * 6, 150 - l * 10]);
    if (three) for (let i = 0; i < 4; i++) coals.push([150 + i * 15, 150]);
  }
  const mx = (x: number) => (mirror ? 300 - x : x);
  return (
    <Svg width={width} height={height} viewBox="0 0 300 190">
      <Rect x={0} y={0} width={300} height={190} fill="#141920" />
      <G transform={mirror ? 'translate(300 0) scale(-1 1)' : undefined}>
        {/* lid */}
        <Path d="M30,100 C30,30 270,30 270,100 Z" fill="#2A2F37" stroke={OUT} strokeWidth={3} />
        {!gas && <Rect x={228} y={52} width={20} height={9} rx={3} fill="#5D6B78" stroke={OUT} strokeWidth={2} />}
        {/* bowl */}
        <Path d={bowl} fill="#22272E" stroke={OUT} strokeWidth={3} />
        <Defs>
          <ClipPath id={`zdClip${clipKey}`}>
            <Path d={bowl} />
          </ClipPath>
        </Defs>
        <Rect x={30} y={100} width={hotW + 20} height={70} fill="#FF7A1A" opacity={0.12 + 0.05 * Math.sin(t * 3)} clipPath={`url(#zdClip${clipKey})`} />
        {gas
          ? [70, 120].map((bx) => (
              <G key={bx}>
                <Rect x={bx - 18} y={152} width={36} height={6} rx={3} fill="#5D6B78" stroke={OUT} strokeWidth={1.5} />
                {[-12, -4, 4, 12].map((fx, i) => (
                  <Path key={fx} d={`M${bx + fx - 3},152 Q${bx + fx},${136 - 3 * Math.sin(t * 9 + i)} ${bx + fx + 3},152 Z`} fill="#4FA3F0" />
                ))}
              </G>
            ))
          : coals.map(([cx, cy], i) => <Circle key={i} cx={cx} cy={cy} r={6} fill={coalFill(0.9, i, t)} stroke={OUT} strokeWidth={1.4} />)}
        <Line x1={40} y1={104} x2={260} y2={104} stroke="#8A99A8" strokeWidth={3} />
        {/* air path: in at the bottom, up through the fire, across, out the top vent over the cool side */}
        {!gas && (
          <Path
            d="M120,182 L110,160 C90,120 100,92 150,80 C200,70 230,70 238,52"
            stroke="#FFFFFF"
            strokeWidth={3}
            strokeDasharray="8 8"
            strokeDashoffset={dash}
            fill="none"
            strokeLinecap="round"
            opacity={0.85}
          />
        )}
      </G>
      <SvgText x={mx(three ? 85 : 105)} y={124} fontSize={14} fontFamily={fonts.heavy} fill="#FFB347" textAnchor="middle">
        HOT
      </SvgText>
      {three && (
        <SvgText x={mx(172)} y={124} fontSize={12} fontFamily={fonts.heavy} fill={colors.gold} textAnchor="middle">
          MED
        </SvgText>
      )}
      <SvgText x={mx(three ? 236 : 210)} y={124} fontSize={14} fontFamily={fonts.heavy} fill="#7FB8E8" textAnchor="middle">
        COOL
      </SvgText>
      {!gas && (
        <SvgText x={mx(238)} y={36} fontSize={10} fontFamily={fonts.bold} fill={colors.textDim} textAnchor="middle">
          top vent
        </SvgText>
      )}
    </Svg>
  );
}
