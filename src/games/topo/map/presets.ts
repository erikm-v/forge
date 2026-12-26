import type { MapSpec } from './terrain';

/** Map area in units (1 unit = 10 m, so 3.6 km x 4.0 km). */
export const MAP_W = 360;
export const MAP_H = 400;

const common = { w: MAP_W, h: MAP_H, mPerU: 10, gridEvery: 100 } as const;

/** Base map: two summits joined by a ridge (a saddle between), streams, a lake with an outlet, road and trails. */
export const GRANITE: MapSpec = {
  ...common,
  seed: 11,
  base: 900,
  tilt: [0, -0.55],
  peaks: [
    { x: 250, y: 105, h: 360, r: 52, elong: 1.5, ang: 25 },
    { x: 105, y: 95, h: 270, r: 46, elong: 1.2, ang: -20 },
    { x: 300, y: 260, h: 120, r: 30 },
  ],
  ridges: [{ a: [105, 95], b: [250, 105], h: 120, r: 26 }],
  springs: [
    [175, 150],
    [320, 175],
    [60, 160],
  ],
  lake: { x: 150, y: 285, r: 22, depth: 45, outlet: true },
  road: { y0: 372, y1: 352 },
  trails: [
    { name: 'Summit Trail', from: { road: 0.62 }, to: { peak: 0 }, steep: 18 },
    { name: 'Lake Trail', from: { trail: 0, at: 0.3 }, to: [176, 296], steep: 30 },
  ],
  buildings: [
    [212, 352],
    [222, 349],
    [196, 300],
  ],
  forest: -0.02,
  treeline: 1120,
};

/** Imperial (USGS-style) twin: same land, feet and miles. */
export const GRANITE_FT: MapSpec = { ...GRANITE, imperial: true };

/** Rugged: three summits, a cliff band, steeper relief. */
export const CRAGS: MapSpec = {
  ...common,
  seed: 29,
  base: 1050,
  tilt: [-0.2, -0.5],
  peaks: [
    { x: 230, y: 130, h: 420, r: 48, elong: 1.4, ang: -35 },
    { x: 95, y: 120, h: 330, r: 44 },
    { x: 290, y: 280, h: 200, r: 36, elong: 1.3, ang: 60 },
  ],
  ridges: [
    { a: [95, 120], b: [230, 130], h: 150, r: 22 },
    { a: [230, 130], b: [290, 280], h: 90, r: 22 },
  ],
  springs: [
    [160, 185],
    [60, 200],
    [330, 120],
  ],
  cliff: { a: [175, 60], b: [205, 170], h: 110 },
  lake: { x: 120, y: 300, r: 20, depth: 40, outlet: true },
  road: { y0: 380, y1: 365 },
  trails: [{ name: 'Crag Trail', from: { road: 0.45 }, to: { peak: 0 }, steep: 14 }],
  buildings: [
    [160, 368],
    [170, 366],
  ],
  rugged: 28,
  forest: 0.02,
  treeline: 1300,
};

/** Gentle lake country: low relief, 10 m interval. */
export const LOWLAND: MapSpec = {
  ...common,
  seed: 47,
  base: 300,
  tilt: [0.12, -0.18],
  peaks: [
    { x: 260, y: 90, h: 120, r: 60, elong: 1.6, ang: 10 },
    { x: 90, y: 150, h: 85, r: 50 },
    { x: 260, y: 300, h: 60, r: 40 },
  ],
  ridges: [{ a: [90, 150], b: [260, 90], h: 40, r: 30 }],
  springs: [
    [180, 140],
    [320, 200],
  ],
  lake: { x: 150, y: 280, r: 30, depth: 25, outlet: true },
  road: { y0: 360, y1: 385 },
  trails: [
    { name: 'Hill Trail', from: { road: 0.7 }, to: { peak: 0 }, steep: 40 },
    { name: 'Shore Trail', from: { trail: 0, at: 0.25 }, to: [185, 300], steep: 40 },
  ],
  buildings: [
    [250, 372],
    [262, 374],
  ],
  rugged: 9,
  interval: 10,
  forest: -0.06,
};

/** Long switchback trail up a big mountain. */
export const SWITCHBACK: MapSpec = {
  ...common,
  seed: 63,
  base: 850,
  tilt: [0, -0.7],
  peaks: [
    { x: 190, y: 85, h: 480, r: 60, elong: 1.3, ang: 0 },
    { x: 320, y: 120, h: 300, r: 40 },
  ],
  ridges: [{ a: [190, 85], b: [320, 120], h: 140, r: 24 }],
  springs: [
    [110, 160],
    [270, 190],
  ],
  lake: { x: 80, y: 300, r: 20, depth: 35, outlet: true },
  road: { y0: 385, y1: 370 },
  trails: [
    { name: 'Long Trail', from: { road: 0.45 }, to: { peak: 0 }, steep: 45 },
    { name: 'Tarn Trail', from: { trail: 0, at: 0.2 }, to: [100, 300], steep: 30 },
  ],
  buildings: [[160, 376]],
  forest: -0.04,
  treeline: 1150,
};

export const PRESETS = { GRANITE, GRANITE_FT, CRAGS, LOWLAND, SWITCHBACK };
export type PresetId = keyof typeof PRESETS;
