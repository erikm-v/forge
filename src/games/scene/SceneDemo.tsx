import { useRef } from 'react';
import Svg, { Circle, G, Path, Rect, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import { useGameLoop } from '../shared/scene';
import { AedIcon, HandsIcon, MiniCasualty, OUT, PhoneIcon, TriangleIcon } from './art';

const LETTERS = ['D', 'R', 'S', 'A', 'B', 'C', 'D'];
const WORDS = ['Danger', 'Response', 'Send for help', 'Airway', 'Breathing', 'CPR', 'Defibrillation'];

/** Brief-card loop: steps through DRSABCD with a pictogram for each letter. */
export function SceneDemo({ width = 300, height = 190, done = false }: { width?: number; height?: number; done?: boolean }) {
  const t0 = useRef(0);
  useGameLoop((dt) => {
    t0.current += dt;
  }, true);
  const t = t0.current;
  const step = done ? 6 : Math.floor(t / 1.3) % 7;
  const k = (t % 1.3) / 1.3;
  return (
    <Svg width={width} height={height} viewBox="0 0 300 190">
      <Rect x={0} y={0} width={300} height={190} fill="#1B232B" />
      {LETTERS.map((l, i) => (
        <G key={i}>
          <Rect x={12 + i * 40} y={10} width={34} height={34} rx={9} fill={i === step ? colors.red : i < step ? '#2E3944' : '#151B21'} stroke={OUT} strokeWidth={2.5} />
          <SvgText x={29 + i * 40} y={34} fontSize={20} fontFamily={fonts.brand} fill={i === step ? '#FFFFFF' : colors.textDim} textAnchor="middle">
            {l}
          </SvgText>
        </G>
      ))}
      <Rect x={12} y={54} width={276} height={104} rx={12} fill="#2B3138" stroke={OUT} strokeWidth={2.5} />
      <G>
        {step === 0 && (
          <G>
            <Rect x={12} y={70} width={276} height={36} fill="#2B2F33" />
            <TriangleIcon x={230} y={130} s={0.9} />
            <Path d="M80,88 l-24,0 m8,-8 l-8,8 l8,8" stroke="#FFFFFF" strokeWidth={3} fill="none" opacity={0.6} />
            <MiniCasualty x={130} y={134} />
          </G>
        )}
        {step > 0 && step !== 2 && step !== 6 && <MiniCasualty x={150} y={112} />}
        {step === 1 && (
          <G>
            <Path d={`M${170 + Math.sin(t * 20) * 3},96 l22,-14`} stroke="#F0C8A0" strokeWidth={8} strokeLinecap="round" />
            <SvgText x={210} y={78} fontSize={14} fontFamily={fonts.heavy} fill={colors.gold}>
              Are you OK?
            </SvgText>
          </G>
        )}
        {step === 2 && (
          <G>
            <PhoneIcon x={100} y={96} label="911" done={k > 0.5} />
            <AedIcon x={200} y={96} label="AED" done={k > 0.7} />
          </G>
        )}
        {step === 3 && <Path d={`M108,90 A30,30 0 0 1 ${120 + k * 20},${70 - k * 6}`} stroke={colors.gold} strokeWidth={4} fill="none" strokeLinecap="round" />}
        {step === 4 && (
          <G>
            <Circle cx={150} cy={106} r={26 + Math.sin(t * 3) * 3} fill="none" stroke="#9ED4F5" strokeWidth={3} strokeDasharray="5 5" />
            <SvgText x={210} y={84} fontSize={13} fontFamily={fonts.heavy} fill={colors.text}>
              10 s max
            </SvgText>
          </G>
        )}
        {step === 5 && <HandsIcon x={150} y={104 + Math.abs(Math.sin(t * 5.8)) * 6} s={1.1} />}
        {step === 6 && <AedIcon x={150} y={96} label="SHOCK" done={done} />}
      </G>
      <SvgText x={150} y={178} fontSize={14} fontFamily={fonts.heavy} fill="#FFFFFF" textAnchor="middle">
        {done ? 'Every letter, in order' : `${LETTERS[step]} = ${WORDS[step]}`}
      </SvgText>
    </Svg>
  );
}
