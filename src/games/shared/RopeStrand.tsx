import { Circle, G, Path } from 'react-native-svg';
import { curveSeg, evenRope } from './rope';
import type { Pt } from './scene';

type Props = {
  /** rope centreline, start to end (any spacing) */
  pts: Pt[];
  /** depth per point: higher draws on top (crossings). Omit for a flat rope. */
  z?: number[];
  width?: number;
  color?: string;
  hi?: string;
  outline?: string;
};

/**
 * Draws a rope as one continuous smooth strand. Depth pieces share tangents with the whole
 * rope, outlines are butt-ended at joins and fills overlap them, so there are never seams
 * or dark lines across the rope however it moves.
 */
export function RopeStrand({ pts: raw, z: zRaw, width = 7, color = '#E8C07A', hi = '#F7E0B0', outline = '#0C1014' }: Props) {
  if (raw.length < 2) return null;
  const { pts, z } = evenRope(raw, zRaw ?? raw.map(() => 0));
  const N = pts.length;
  const runs: { z: number; from: number; to: number }[] = [];
  let start = 0;
  for (let i = 1; i <= N; i++) {
    if (i === N || z[i] !== z[start]) {
      runs.push({ z: z[start], from: Math.max(0, start - 1), to: Math.min(N - 1, i) });
      start = i;
    }
  }
  runs.sort((p, q) => p.z - q.z);
  const ow = width + 5;
  return (
    <G>
      {runs.map((run, k) => {
        const ends = run.from === 0 && run.to === N - 1;
        const line = curveSeg(pts, run.from, run.to);
        const body = curveSeg(pts, Math.max(0, run.from - 1), Math.min(N - 1, run.to + 1));
        return (
          <G key={k}>
            <Path d={line} stroke={outline} strokeWidth={ow} fill="none" strokeLinecap={ends ? 'round' : 'butt'} strokeLinejoin="round" />
            {run.from === 0 && !ends && <Circle cx={pts[0].x} cy={pts[0].y} r={ow / 2} fill={outline} />}
            {run.to === N - 1 && !ends && <Circle cx={pts[N - 1].x} cy={pts[N - 1].y} r={ow / 2} fill={outline} />}
            <Path d={body} stroke={color} strokeWidth={width} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <Path d={body} stroke={hi} strokeWidth={Math.max(1.5, width * 0.28)} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={0.55} transform="translate(-1,-1)" />
          </G>
        );
      })}
    </G>
  );
}
