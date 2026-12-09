import { Circle, G, Path } from 'react-native-svg';
import { curveSeg, evenRope } from '../shared/rope';
import type { Pt } from '../shared/scene';

type Props = {
  pts: Pt[];
  z: number[];
  /** 'back' draws only the runs with z < 0 (behind a pole/stake), 'front' the rest */
  pass: 'back' | 'front';
  width?: number;
  color?: string;
  hi?: string;
  outline?: string;
};

/**
 * Same drawing as shared RopeStrand (one continuous strand, depth runs share tangents, butt
 * outlines at joins), but split into two passes so a pole or stake can be drawn between the
 * parts of the rope that go behind it and the parts in front.
 */
export function LayeredRope({ pts: raw, z: zRaw, pass, width = 8, color = '#E8C07A', hi = '#F7E0B0', outline = '#0C1014' }: Props) {
  if (raw.length < 2) return null;
  const { pts, z } = evenRope(raw, zRaw);
  const N = pts.length;
  const runs: { z: number; from: number; to: number }[] = [];
  let start = 0;
  for (let i = 1; i <= N; i++) {
    if (i === N || z[i] !== z[start]) {
      runs.push({ z: z[start], from: Math.max(0, start - 1), to: Math.min(N - 1, i) });
      start = i;
    }
  }
  const mine = runs.filter((r) => (pass === 'back' ? r.z < 0 : r.z >= 0)).sort((p, q) => p.z - q.z);
  const ow = width + 5;
  const back = pass === 'back';
  return (
    <G>
      {mine.map((run, k) => {
        const ends = run.from === 0 && run.to === N - 1;
        const line = curveSeg(pts, run.from, run.to);
        const body = curveSeg(pts, Math.max(0, run.from - 1), Math.min(N - 1, run.to + 1));
        return (
          <G key={k}>
            <Path d={line} stroke={outline} strokeWidth={ow} fill="none" strokeLinecap={ends ? 'round' : 'butt'} strokeLinejoin="round" />
            {run.from === 0 && !ends && <Circle cx={pts[0].x} cy={pts[0].y} r={ow / 2} fill={outline} />}
            {run.to === N - 1 && !ends && <Circle cx={pts[N - 1].x} cy={pts[N - 1].y} r={ow / 2} fill={outline} />}
            <Path d={body} stroke={color} strokeWidth={width} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            {!back && <Path d={body} stroke={hi} strokeWidth={Math.max(1.5, width * 0.28)} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={0.55} transform="translate(-1,-1)" />}
            {back && <Path d={body} stroke="#000" strokeWidth={width} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={0.25} />}
          </G>
        );
      })}
    </G>
  );
}
