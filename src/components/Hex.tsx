import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

export const HEX_RATIO = Math.sqrt(3) / 2;

/** Flat-topped hexagon of width `w` with rounded corners of radius `r`, offset by (x, y). */
export function hexPath(w: number, r: number, x = 0, y = 0) {
  const h = w * HEX_RATIO;
  const v: [number, number][] = [
    [w * 0.25, 0],
    [w * 0.75, 0],
    [w, h / 2],
    [w * 0.75, h],
    [w * 0.25, h],
    [0, h / 2],
  ];
  const side = w / 2;
  const t = Math.min(0.45, r / side);
  const lerp = (a: [number, number], b: [number, number], k: number) => [a[0] + (b[0] - a[0]) * k + x, a[1] + (b[1] - a[1]) * k + y].map((n) => n.toFixed(2)).join(' ');
  let d = '';
  v.forEach((p, i) => {
    const prev = v[(i + 5) % 6];
    const next = v[(i + 1) % 6];
    d += `${i === 0 ? 'M' : 'L'}${lerp(p, prev, t)} Q${(p[0] + x).toFixed(2)} ${(p[1] + y).toFixed(2)} ${lerp(p, next, t)} `;
  });
  return `${d}Z`;
}

type BlockProps = {
  width: number;
  face: string;
  shadow: string;
  depth?: number;
  pressed?: boolean;
  shine?: boolean;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/** Chunky 3D hex tile: coloured face sitting on a darker lip that it sinks into when pressed. */
export function HexBlock({ width, face, shadow, depth = 8, pressed = false, shine = true, children, style }: BlockProps) {
  const h = width * HEX_RATIO;
  const r = width * 0.11;
  const top = pressed ? depth : 0;
  return (
    <View style={[{ width, height: h + depth }, style]}>
      <Svg width={width} height={h + depth} style={{ position: 'absolute', left: 0, top: 0 }}>
        <Path d={hexPath(width, r, 0, depth)} fill={shadow} />
        <Path d={hexPath(width, r, 0, top)} fill={face} />
        {shine && <Path d={hexPath(width * 0.62, r * 0.5, width * 0.19, top + h * 0.09)} fill="rgba(255,255,255,0.16)" transform={`translate(0 ${top + h * 0.09}) scale(1 0.32) translate(0 ${-(top + h * 0.09)})`} />}
      </Svg>
      <View style={{ position: 'absolute', left: 0, right: 0, top, height: h, alignItems: 'center', justifyContent: 'center' }}>{children}</View>
    </View>
  );
}
