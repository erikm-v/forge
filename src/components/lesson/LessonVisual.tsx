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

const VISUALS = {
  ...drivingVisuals,
  ...carVisuals,
  ...toolVisuals,
  ...grillVisuals,
  ...knotVisuals,
  ...campVisuals,
} satisfies Record<LessonVisualId, ComponentType<VP>>;

export type { LessonVisualId };

export function hasLessonVisual(id: string | undefined): id is LessonVisualId {
  return !!id && id in VISUALS;
}

type Props = {
  id: LessonVisualId;
  /** Rendered width in px; height follows the 4:3 viewBox. */
  size: number;
};

/** Looping animated diagram for a lesson slide. Remount (key by id) to restart the loop. */
export function LessonVisual({ id, size }: Props) {
  const t = useClock(30);
  const Scene = VISUALS[id];
  return (
    <Svg width={size} height={(size * VH) / VW} viewBox={`0 0 ${VW} ${VH}`}>
      <Scene t={t} />
    </Svg>
  );
}
