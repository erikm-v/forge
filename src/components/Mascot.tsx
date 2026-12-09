import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

type Mood = 'happy' | 'stoked' | 'worried';

type Props = {
  size?: number;
  mood?: Mood;
};

const OUT = '#0C1014';

/** "Gus", the Forge foreman. Beanie, beard, work shirt. */
export function Mascot({ size = 120, mood = 'happy' }: Props) {
  const mouth =
    mood === 'worried'
      ? 'M52 86 q8 -6 16 0'
      : mood === 'stoked'
        ? 'M48 80 q12 14 24 0 z'
        : 'M50 82 q10 8 20 0';

  return (
    <Svg width={size} height={size} viewBox="0 0 120 120">
      <Ellipse cx={60} cy={114} rx={34} ry={5} fill="rgba(0,0,0,0.35)" />
      {/* shoulders / work shirt */}
      <Path d="M18 118 q4 -26 42 -28 q38 2 42 28 z" fill="#3A6E9E" stroke={OUT} strokeWidth={3} />
      <Path d="M48 92 l12 14 l12 -14" fill="#2B5478" stroke={OUT} strokeWidth={3} strokeLinejoin="round" />
      {/* head */}
      <Ellipse cx={60} cy={60} rx={30} ry={32} fill="#E8B48A" stroke={OUT} strokeWidth={3} />
      {/* ears */}
      <Ellipse cx={30} cy={62} rx={5} ry={7} fill="#E8B48A" stroke={OUT} strokeWidth={3} />
      <Ellipse cx={90} cy={62} rx={5} ry={7} fill="#E8B48A" stroke={OUT} strokeWidth={3} />
      {/* beard */}
      <Path
        d="M31 62 q2 34 29 36 q27 -2 29 -36 q-6 10 -14 10 q-8 -6 -15 -6 q-7 0 -15 6 q-8 0 -14 -10z"
        fill="#7A4A26"
        stroke={OUT}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <Path d={mouth} fill={mood === 'stoked' ? '#5A1A12' : 'none'} stroke={OUT} strokeWidth={3} strokeLinecap="round" />
      {/* nose */}
      <Ellipse cx={60} cy={66} rx={6} ry={5} fill="#D9966A" stroke={OUT} strokeWidth={2.5} />
      {/* eyes */}
      <G>
        {mood === 'stoked' ? (
          <>
            <Path d="M42 54 q5 -6 10 0" stroke={OUT} strokeWidth={3.5} fill="none" strokeLinecap="round" />
            <Path d="M68 54 q5 -6 10 0" stroke={OUT} strokeWidth={3.5} fill="none" strokeLinecap="round" />
          </>
        ) : (
          <>
            <Circle cx={47} cy={54} r={4} fill={OUT} />
            <Circle cx={73} cy={54} r={4} fill={OUT} />
            <Circle cx={48.4} cy={52.6} r={1.3} fill="#FFFFFF" />
            <Circle cx={74.4} cy={52.6} r={1.3} fill="#FFFFFF" />
          </>
        )}
        <Path
          d={mood === 'worried' ? 'M40 44 l12 3 M80 44 l-12 3' : 'M40 46 l12 -2 M80 46 l-12 -2'}
          stroke={OUT}
          strokeWidth={4}
          strokeLinecap="round"
        />
      </G>
      {/* beanie */}
      <Path d="M28 44 q2 -30 32 -30 q30 0 32 30 z" fill="#FF7A1A" stroke={OUT} strokeWidth={3} strokeLinejoin="round" />
      <Rect x={25} y={38} width={70} height={12} rx={5} fill="#C2510A" stroke={OUT} strokeWidth={3} />
      <Path d="M36 40 v8 M46 40 v8 M56 40 v8 M66 40 v8 M76 40 v8 M86 40 v8" stroke="rgba(0,0,0,0.25)" strokeWidth={2} />
      <Rect x={52} y={24} width={16} height={9} rx={2} fill="#F2EEE8" stroke={OUT} strokeWidth={2} />
    </Svg>
  );
}
