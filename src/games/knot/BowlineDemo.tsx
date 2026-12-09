import Svg, { G, Path, Rect, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import { useGameLoop } from '../shared/scene';

const OUT = '#0C1014';
const ROPE = '#E8C07A';
const ROPE_HI = '#F7E0B0';

/** Pieces of a bowline in a 300×220 box. `step` = when it appears, `z` = draw order (over/under). */
const PIECES: { d: string; step: number; z: number }[] = [
  { d: 'M150,-5 L150,74', step: 0, z: 0 },
  { d: 'M150,74 C150,104 118,108 117,90 C116,74 140,68 162,86', step: 1, z: 1 },
  { d: 'M162,86 C178,100 182,150 172,178 C160,212 104,214 98,182 C93,152 118,128 134,114', step: 1, z: 0 },
  { d: 'M134,114 C138,104 140,96 141,88', step: 2, z: -1 },
  { d: 'M141,88 C140,72 140,60 141,52', step: 2, z: 2 },
  { d: 'M141,52 C142,38 158,36 160,46', step: 3, z: -2 },
  { d: 'M160,46 C162,60 156,78 153,92', step: 4, z: 2 },
  { d: 'M153,92 C153,104 153,112 153,122', step: 4, z: -1 },
  { d: 'M153,122 C154,134 158,146 158,156', step: 4, z: 0 },
];
const ORDERED = PIECES.map((p, i) => ({ ...p, i })).sort((a, b) => a.z - b.z);
const CAPTIONS = ['', '1 · Make the hole', '2 · Up the hole', '3 · Around the tree', '4 · Back down', '5 · Pull to set'];
const STEP_T = 1.5;
const LOOP_T = 10;
const L = 420;

export function BowlineDemo({ width = 300, height = 220, finished = false }: { width?: number; height?: number; finished?: boolean }) {
  useGameLoop(() => undefined, !finished);
  const t = finished ? 99 : (Date.now() / 1000) % LOOP_T;
  // progress of step i in 0..1
  const prog = (step: number) => (step === 0 ? 1 : Math.max(0, Math.min(1, (t - (step - 1) * STEP_T - 0.4) / (STEP_T * 0.8))));
  const setK = finished ? 1 : Math.max(0, Math.min(1, (t - 4 * STEP_T - 0.4) / 1.0));
  const current = finished ? 5 : Math.min(5, Math.floor((t - 0.4) / STEP_T) + 1);
  const scale = 1 - 0.12 * setK;

  return (
    <Svg width={width} height={height} viewBox="0 0 300 220">
      <Rect x={-20} y={-20} width={340} height={260} fill="#2A1E14" />
      <Rect x={125} y={-10} width={50} height={12} rx={4} fill="#4A3321" stroke={OUT} strokeWidth={2} />
      <G transform={`translate(150,90) scale(${scale}) translate(-150,-90)`}>
        {ORDERED.map((p) => {
          const k = prog(p.step);
          if (k <= 0) return null;
          const dash = { strokeDasharray: `${L} ${L}`, strokeDashoffset: L * (1 - k) };
          return (
            <G key={p.i}>
              <Path d={p.d} stroke={OUT} strokeWidth={13} fill="none" strokeLinecap="round" {...dash} />
              <Path d={p.d} stroke={p.z < 0 ? '#C99F5E' : ROPE} strokeWidth={8} fill="none" strokeLinecap="round" {...dash} />
              {k >= 1 && <Path d={p.d} stroke={ROPE_HI} strokeWidth={2} strokeDasharray="4 6" fill="none" strokeLinecap="round" opacity={0.8} />}
            </G>
          );
        })}
      </G>
      {!finished && current > 0 && (
        <G>
          <Rect x={8} y={190} width={150} height={22} rx={11} fill={colors.green} stroke={OUT} strokeWidth={2} />
          <SvgText x={83} y={205} fontSize={11} fontFamily={fonts.heavy} fill={OUT} textAnchor="middle">
            {CAPTIONS[current]}
          </SvgText>
        </G>
      )}
      <SvgText x={204} y={60} fontSize={10} fontFamily={fonts.heavy} fill="#9AA6B2">
        TREE
      </SvgText>
      <SvgText x={186} y={196} fontSize={10} fontFamily={fonts.heavy} fill="#9AA6B2">
        FIXED LOOP
      </SvgText>
    </Svg>
  );
}
