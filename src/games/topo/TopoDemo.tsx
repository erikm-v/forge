import { useRef } from 'react';
import Svg, { Circle, ClipPath, Defs, G, Path, Rect } from 'react-native-svg';
import { useGameLoop } from '../shared/scene';
import { GRANITE } from './map/presets';
import { buildMap, lineLength, pointAlong, smoothD } from './map/terrain';
import { MAPC, TopoMapArt } from './map/MapArt';
import { Lbl } from '@/src/components/lesson/visuals/kit';

/** Brief-card loop: a real piece of the map; a finger finds the summit, the saddle, then traces a stream downhill. */
export function TopoDemo({ width = 300, height = 190, done = false }: { width?: number; height?: number; done?: boolean }) {
  const t0 = useRef(0);
  useGameLoop((dt) => {
    t0.current += dt;
  }, true);
  const m = buildMap(GRANITE);
  const t = done ? 7.5 : t0.current % 9;
  const crop = { x: 30, y: 40, w: 300, h: 190 };
  const top = m.peaks[0];
  const sad = m.saddle ?? top;
  const st = m.streams.slice().sort((a, b) => lineLength(b) - lineLength(a))[0];
  const L = st ? lineLength(st) : 0;
  let fx = top.x;
  let fy = top.y;
  let label = '';
  let lx = 0;
  let ly = 0;
  if (t < 3) {
    const k = Math.min(1, t / 1);
    fx = 200 + (top.x - 200) * k;
    fy = 220 + (top.y - 220) * k;
    if (t > 1) {
      label = 'SUMMIT: SMALLEST RING';
      lx = top.x;
      ly = top.y - 16;
    }
  } else if (t < 6) {
    const k = Math.min(1, (t - 3) / 1);
    fx = top.x + (sad.x - top.x) * k;
    fy = top.y + (sad.y - top.y) * k;
    if (t > 4) {
      label = 'SADDLE: HOURGLASS';
      lx = sad.x;
      ly = sad.y - 16;
    }
  } else if (st) {
    const k = Math.min(1, (t - 6) / 2.4);
    const p = pointAlong(st, L * (0.05 + 0.6 * k));
    fx = p.x;
    fy = p.y;
    label = 'WATER FLOWS DOWNHILL';
    lx = Math.min(250, Math.max(110, p.x));
    ly = p.y + 22;
  }
  return (
    <Svg width={width} height={height} viewBox={`${crop.x} ${crop.y} ${crop.w} ${crop.h}`}>
      <Defs>
        <ClipPath id="tdclip">
          <Rect x={crop.x} y={crop.y} width={crop.w} height={crop.h} />
        </ClipPath>
      </Defs>
      <G clipPath="url(#tdclip)">
        <TopoMapArt m={m} grid={false} />
        {st && t >= 6 && <Path d={smoothD(st)} stroke="#FFFFFF" strokeWidth={4} fill="none" opacity={0.6} />}
        {st && t >= 6 && <Path d={smoothD(st)} stroke={MAPC.water} strokeWidth={2} fill="none" />}
        {t > 1 && t < 3 && <Circle cx={top.x} cy={top.y} r={10 + Math.sin(t * 6) * 2} fill="none" stroke="#E8402A" strokeWidth={2.5} />}
        {t > 4 && t < 6 && <Circle cx={sad.x} cy={sad.y} r={10 + Math.sin(t * 6) * 2} fill="none" stroke="#E8402A" strokeWidth={2.5} />}
        {/* finger */}
        <G transform={`translate(${fx} ${fy})`}>
          <Path d="M0,0 l-3,10 q-1,6 5,7 l10,0 q5,-1 5,-6 l0,-8 q0,-3 -3,-3 q-2,0 -3,2 l0,-1 q0,-3 -3,-3 q-2,0 -3,2 l-2,-12 q-1,-3 -3,-2 q-2,1 -1,4 Z" fill="#F2D2B0" stroke="#0C1014" strokeWidth={1.6} />
        </G>
        {!!label && <Lbl x={lx} y={ly} text={label} size={10} />}
      </G>
    </Svg>
  );
}
