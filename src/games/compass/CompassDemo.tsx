import { useRef } from 'react';
import Svg, { G, Rect } from 'react-native-svg';
import { useGameLoop } from '../shared/scene';
import { BaseplateCompass } from './CompassArt';
import { Panorama } from './art';
import { landmarksFor } from './compassSim';
import { Lbl } from '@/src/components/lesson/visuals/kit';

/** Brief-card loop: aim the travel arrow at the tower, turn the bezel until red is in the shed, read 062. */
export function CompassDemo({ width = 300, height = 190, done = false }: { width?: number; height?: number; done?: boolean }) {
  const t0 = useRef(0);
  useGameLoop((dt) => {
    t0.current += dt;
  }, true);
  const t = done ? 6 : t0.current % 7;
  const lms = landmarksFor(0);
  const aim = Math.min(1, t / 1.6);
  const heading = 20 + (62 - 20) * (aim * aim * (3 - 2 * aim));
  const turn = Math.max(0, Math.min(1, (t - 2) / 2));
  const bezel = 300 + (62 + 360 - 300) * (turn * turn * (3 - 2 * turn));
  const needle = -heading + Math.sin(t * 6) * Math.max(0, 1.6 - t) * 6;
  const inShed = t > 4.1;
  return (
    <Svg width={width} height={height} viewBox="0 0 300 190">
      <G transform="translate(0 -40)">
        <Panorama heading={heading} landmarks={lms} w={300} h={150} t={t} target="tower" />
      </G>
      <Rect x={0} y={110} width={300} height={80} fill="#2A3326" />
      <BaseplateCompass x={150} y={150} R={34} bezel={bezel} needle={needle} labels />
      <Lbl x={150} y={182} text={t < 2 ? '1 AIM THE TRAVEL ARROW' : !inShed ? '2 TURN THE BEZEL' : '3 RED IN THE SHED: 062°'} size={10} />
    </Svg>
  );
}
