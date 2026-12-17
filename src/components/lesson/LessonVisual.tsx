import type { ComponentType } from 'react';
import Svg from 'react-native-svg';
import type { LessonVisualId } from '@/src/modules/types';
import { campVisuals } from './visuals/camp';
import { carVisuals } from './visuals/car';
import { drivingVisuals } from './visuals/driving';
import { grillVisuals } from './visuals/grill';
import { VH, VW, type VP, useClock } from './visuals/kit';
import { knotVisuals } from './visuals/knots';
import { toolVisuals } from './visuals/tools';
import { carExtraVisuals } from './visuals/carExtra';
import { outdoorExtraVisuals } from './visuals/outdoorExtra';
import { firstAidAVisuals } from './visuals/firstAidA';
import { firstAidBVisuals } from './visuals/firstAidB';
import { homeAVisuals } from './visuals/homeA';
import { homeBVisuals } from './visuals/homeB';
import { navAVisuals } from './visuals/navA';
import { navBVisuals } from './visuals/navB';
import { driveToolsVisuals } from './visuals/driveTools';


const VISUALS = {
  ...drivingVisuals,
  ...carVisuals,
  ...toolVisuals,
  ...grillVisuals,
  ...knotVisuals,
  ...campVisuals,
} satisfies Record<LessonVisualId, ComponentType<VP>>;

/** Built-in visuals plus the per-topic extra files (keyed by plain string ids). */
const ALL: Record<string, ComponentType<VP>> = {
  ...VISUALS,
  ...carExtraVisuals,
  ...outdoorExtraVisuals,
  ...firstAidAVisuals,
  ...firstAidBVisuals,
  ...homeAVisuals,
  ...homeBVisuals,
  ...navAVisuals,
  ...navBVisuals,
  ...driveToolsVisuals,
};

export type { LessonVisualId };

export function hasLessonVisual(id: string | undefined): id is string {
  return !!id && id in ALL;
}

type Props = {
  id: string;
  /** Rendered width in px; height follows the 4:3 viewBox. */
  size: number;
};

/** Looping animated diagram for a lesson slide. Remount (key by id) to restart the loop. */
export function LessonVisual({ id, size }: Props) {
  const t = useClock(30);
  const Scene = ALL[id];
  return (
    <Svg width={size} height={(size * VH) / VW} viewBox={`0 0 ${VW} ${VH}`}>
      <Scene t={t} />
    </Svg>
  );
}
