import { useRef } from 'react';
import Svg, { ClipPath, Defs, G, Rect } from 'react-native-svg';
import { useGameLoop } from '../shared/scene';
import { GRANITE } from '../topo/map/presets';
import { buildMap } from '../topo/map/terrain';
import { MapPin, TopoMapArt } from '../topo/map/MapArt';
import { BaseplateCompass } from '../compass/CompassArt';
import { Lbl } from '@/src/components/lesson/visuals/kit';

/** Brief-card loop: lay the edge from A to B, turn the bezel until the orienting lines run up the grid, read the bearing. */
export function BearingDemo({ width = 300, height = 190, done = false }: { width?: number; height?: number; done?: boolean }) {
  const t0 = useRef(0);
  useGameLoop((dt) => {
    t0.current += dt;
  }, true);
  const m = buildMap(GRANITE);
  const t = done ? 6.5 : t0.current % 7;
  const A = { x: 120, y: 205 };
  const B = { x: 205, y: 140 };
  const brg = (Math.atan2(B.x - A.x, -(B.y - A.y)) * 180) / Math.PI; // ~53
  const R = 22;
  const HW = R * 1.18;
  const k1 = Math.min(1, t / 2);
  const e1 = k1 * k1 * (3 - 2 * k1);
  const rot = brg * e1;
  const a = (rot * Math.PI) / 180;
  const goal = { x: A.x + Math.cos(a) * HW + Math.sin(a) * 29, y: A.y + Math.sin(a) * HW - Math.cos(a) * 29 };
  const start = { x: 230, y: 215 };
  const cx = start.x + (goal.x - start.x) * e1;
  const cy = start.y + (goal.y - start.y) * e1;
  const k2 = Math.max(0, Math.min(1, (t - 2.4) / 2));
  const bezel = brg * (k2 * k2 * (3 - 2 * k2));
  const label = t < 2.2 ? '1 EDGE FROM A TO B' : t < 4.6 ? '2 ORIENTING LINES TO MAP NORTH' : `3 READ ${String(Math.round(brg)).padStart(3, '0')}°, ADJUST DECLINATION`;
  return (
    <Svg width={width} height={height} viewBox="50 90 250 158">
      <Defs>
        <ClipPath id="bdclip">
          <Rect x={50} y={90} width={250} height={158} />
        </ClipPath>
      </Defs>
      <G clipPath="url(#bdclip)">
        <TopoMapArt m={m} contourLabels={false} />
        <MapPin x={A.x} y={A.y} label="A" />
        <MapPin x={B.x} y={B.y} label="B" />
        <BaseplateCompass x={cx} y={cy} R={R} rot={rot} bezel={bezel} needle={-30} showNeedle={false} labels={false} plateAlpha={0.6} />
        <Lbl x={175} y={238} text={label} size={9.5} />
      </G>
    </Svg>
  );
}
