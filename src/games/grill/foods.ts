import type { FoodKind, GrillVariant, ItemGoal } from './variants';

/** Cook model for one kind of food. The base game is exactly FOODS.steak. */
export type Food = {
  kind: FoodKind;
  name: string;
  /** 2 = flip (top/bottom); 4 = roll a quarter turn per flick */
  faces: 2 | 4;
  faceNames: string[];
  /** hit ellipse (viewBox units, before variant scale); oy = centre offset below the item origin */
  hit: { rx: number; ry: number; oy: number };
  grateX: [number, number];
  grateY: [number, number];
  /** crust per second at full heat (scaled by heat^1.6) */
  crustRate: number;
  /** golden band per face */
  opt: [number, number][];
  /** core °C/s = base + heat * heat-factor; null = no core to manage (veg) */
  core: { start: number; base: number; heat: number } | null;
  /** carryover = a + b * average heat */
  carry: [number, number];
  /** rested core goal and the pull window printed for the player */
  goal: ItemGoal;
  /** rested below this = fail */
  raw: number;
  /** raw fail is a food-safety fail */
  unsafe?: boolean;
  /** live core above this ends the cook */
  overcook: number;
  flareMul: number;
};

const O: [number, number] = [0.55, 0.85];

export const FOODS: Record<FoodKind, Food> = {
  steak: {
    kind: 'steak',
    name: 'steak',
    faces: 2,
    faceNames: ['A', 'B'],
    hit: { rx: 56, ry: 36, oy: 6 },
    grateX: [80, 320],
    grateY: [150, 222],
    crustRate: 0.05,
    opt: [O, O],
    core: { start: 18, base: 0.3, heat: 0.6 },
    carry: [2.5, 2],
    goal: { label: '', target: [54.5, 58], pull: [52, 54] },
    raw: 46,
    overcook: 68,
    flareMul: 1,
  },
  thick: {
    kind: 'thick',
    name: 'steak',
    faces: 2,
    faceNames: ['A', 'B'],
    hit: { rx: 56, ry: 42, oy: 12 },
    grateX: [80, 320],
    grateY: [150, 214],
    crustRate: 0.05,
    opt: [O, O],
    core: { start: 25, base: 0.24, heat: 0.48 },
    carry: [2, 1.5],
    goal: { label: '', target: [54.5, 58], pull: [52, 54] },
    raw: 46,
    overcook: 68,
    flareMul: 1,
  },
  patty: {
    kind: 'patty',
    name: 'patty',
    faces: 2,
    faceNames: ['A', 'B'],
    hit: { rx: 34, ry: 26, oy: 4 },
    grateX: [60, 340],
    grateY: [140, 232],
    crustRate: 0.07,
    opt: [O, O],
    core: { start: 12, base: 0.5, heat: 2.0 },
    carry: [1, 1],
    goal: { label: '', target: [70, 86], pull: [69, 82] },
    raw: 70,
    unsafe: true,
    overcook: 95,
    flareMul: 0,
  },
  thigh: {
    kind: 'thigh',
    name: 'thigh',
    faces: 2,
    faceNames: ['SKIN', 'MEAT'],
    hit: { rx: 48, ry: 32, oy: 6 },
    grateX: [70, 330],
    grateY: [146, 226],
    crustRate: 0.045,
    opt: [O, O],
    core: { start: 15, base: 0.5, heat: 0.9 },
    carry: [1.5, 1],
    goal: { label: '', target: [74, 86], pull: [73, 84] },
    raw: 74,
    unsafe: true,
    overcook: 96,
    flareMul: 2.2,
  },
  sausage: {
    kind: 'sausage',
    name: 'sausage',
    faces: 4,
    faceNames: ['1', '2', '3', '4'],
    hit: { rx: 42, ry: 17, oy: 2 },
    grateX: [60, 340],
    grateY: [132, 240],
    crustRate: 0.08,
    opt: [O, O, O, O],
    core: { start: 12, base: 0.48, heat: 0.96 },
    carry: [1, 1],
    goal: { label: '', target: [71, 84], pull: [70, 82] },
    raw: 70,
    unsafe: true,
    overcook: 92,
    flareMul: 0.7,
  },
  corn: {
    kind: 'corn',
    name: 'cob',
    faces: 4,
    faceNames: ['1', '2', '3', '4'],
    hit: { rx: 48, ry: 16, oy: 2 },
    grateX: [62, 338],
    grateY: [132, 240],
    crustRate: 0.065,
    opt: [
      [0.45, 0.9],
      [0.45, 0.9],
      [0.45, 0.9],
      [0.45, 0.9],
    ],
    core: null,
    carry: [0, 0],
    goal: { label: '', target: [0, 999], pull: [0, 999] },
    raw: -99,
    overcook: 999,
    flareMul: 0,
  },
  fish: {
    kind: 'fish',
    name: 'fillet',
    faces: 2,
    faceNames: ['SKIN', 'FLESH'],
    hit: { rx: 62, ry: 28, oy: 6 },
    grateX: [80, 320],
    grateY: [148, 226],
    crustRate: 0.06,
    opt: [
      [0.6, 0.95],
      [0.2, 0.55],
    ],
    core: { start: 14, base: 0.36, heat: 0.72 },
    carry: [1.5, 1.5],
    goal: { label: '', target: [48.5, 56], pull: [47, 50] },
    raw: 42,
    overcook: 64,
    flareMul: 0.3,
  },
};

/** Crust a fish face needs before it lets go of the bars: [oiled, dry]. */
export const RELEASE: [number, number][] = [
  [0.45, 0.95],
  [0.25, 0.6],
];

/** Per-item state. The base game uses exactly one of these. */
export type Item = {
  where: 'board' | 'grate' | 'plated';
  grilled: boolean;
  sx: number;
  sy: number;
  /** index of the face touching the grate */
  down: number;
  crust: number[];
  soot: number[];
  core: number;
  heatEma: number;
  directTime: number;
  flip: number;
  flips: number;
  /** seconds spent on the grate */
  grateT: number;
  /** surface dryness 0..1 (thick steak) */
  dry: number;
  presses: number;
  pressLate: boolean;
  torn: number;
  /** bitmask of faces that have let go of the bars (fish) */
  freed: number;
  /** heat soak (sausage casing pressure) */
  pEma: number;
  split: boolean;
  read: number | null;
  platedAt: number;
  goal: ItemGoal;
};

export function newItem(f: Food, goal: ItemGoal, x: number, y: number): Item {
  return {
    where: 'board',
    grilled: false,
    sx: x,
    sy: y,
    down: 0,
    crust: Array.from({ length: f.faces }, () => 0),
    soot: Array.from({ length: f.faces }, () => 0),
    core: f.core ? f.core.start : 20,
    heatEma: 0,
    directTime: 0,
    flip: -1,
    flips: 0,
    grateT: 0,
    dry: 0,
    presses: 0,
    pressLate: false,
    torn: 0,
    freed: 0,
    pEma: 0,
    split: false,
    read: null,
    platedAt: 0,
    goal,
  };
}

export function foodFor(v: GrillVariant | undefined): Food {
  const f = FOODS[v?.food ?? 'steak'];
  return v?.greaseFire ? { ...f, flareMul: 1.1 } : f;
}

export function goalFor(v: GrillVariant | undefined, f: Food, i: number): ItemGoal {
  return v?.goals?.[i] ?? v?.goals?.[0] ?? f.goal;
}
