/**
 * Probe: pure heat-conduction sim for the "Temps & Thermometers" game. No React.
 *
 * Each cut is a 2D cross-section on a grid (mm). Heat flows in from the grate (below) and the
 * lid-down air (above / sides), conducts inward (meat ~0.13 mm²/s, bone faster, fat slower),
 * and the surface is capped near 100°C by evaporation. After the pull the outside keeps pushing
 * heat inward while the piece rests: that is carryover, and it falls out of the physics.
 *
 * USDA safe minimum internal temperatures (US guidance):
 *   poultry 74°C / 165°F · ground meat 71°C / 160°F · whole cuts of beef, pork, lamb 63°C / 145°F
 *   plus a 3-minute rest · fish 63°C / 145°F. Medium-rare steak (54-57°C after rest) is a quality
 *   choice below the USDA number for whole cuts.
 */

export const VBW = 400;
export const VBH = 620;
export const GRATE_Y = 440;
export const ROOM = 21;
export const PROBE_SHAFT = 124;
export const PROBE_HANDLE = 50;
export const HOLSTER = { x: 352, y: 238 };
export const GLASS = { x: 130, y: 250, w: 140, h: 180 };
export const WATER_TOP = GLASS.y + 34;

export type Pt = { x: number; y: number };
export type Kind = 'poultry' | 'ground' | 'whole' | 'fish' | 'steak';
export type Palette = 'beef' | 'pork' | 'chicken' | 'fish' | 'patty';
export type CutId = 'breast' | 'patty' | 'chop' | 'thinchop' | 'steak' | 'thigh' | 'whole' | 'salmon' | 'sausage' | 'lamb';
type Poly = [number, number][];

export type CutDef = {
  id: CutId;
  name: string;
  kind: Kind;
  palette: Palette;
  w: number;
  h: number;
  outline: Poly;
  bones?: Poly[];
  fat?: Poly[];
  cavity?: Poly[];
  /** game seconds per real second, so the last few degrees take ~6 s to climb */
  pace: number;
  /** grate-side air °C and coupling (W/m²K-ish), lid air °C and coupling */
  bot: [number, number];
  top: [number, number];
};

export type Goal = {
  /** USDA minimum read at the coldest spot before pulling (null = quality-only) */
  safe: number | null;
  /** rested core range that scores full marks */
  ideal: [number, number];
  /** still acceptable (fewer points); outside this = fail for quality-only goals */
  ok?: [number, number];
  /** required rest in game seconds before serving */
  rest: number;
  label: string;
};

const circle = (cx: number, cy: number, rx: number, ry: number, n = 20): Poly =>
  Array.from({ length: n }, (_, i) => [cx + Math.cos((i / n) * Math.PI * 2) * rx, cy + Math.sin((i / n) * Math.PI * 2) * ry]);

const DIRECT: Pick<CutDef, 'bot' | 'top'> = { bot: [230, 70], top: [190, 22] };
const INDIRECT: Pick<CutDef, 'bot' | 'top'> = { bot: [175, 20], top: [175, 20] };

export const CUTS: Record<CutId, CutDef> = {
  breast: {
    id: 'breast',
    pace: 24,
    name: 'Chicken breast',
    kind: 'poultry',
    palette: 'chicken',
    w: 150,
    h: 28,
    outline: [[0, 28.0], [2, 16.5], [8, 7.4], [20, 2.5], [38, 0.0], [62, 1.6], [90, 7.4], [118, 14.0], [138, 18.9], [150, 23.9], [150, 28.0]],
    ...DIRECT,
  },
  patty: {
    id: 'patty',
    pace: 12,
    name: 'Burger patty',
    kind: 'ground',
    palette: 'patty',
    w: 110,
    h: 20,
    outline: [[0, 20], [0, 7], [4, 3], [20, 1], [55, 0], [90, 1], [106, 3], [110, 7], [110, 20]],
    ...DIRECT,
  },
  chop: {
    id: 'chop',
    pace: 17,
    name: 'Bone-in pork chop',
    kind: 'whole',
    palette: 'pork',
    w: 130,
    h: 28,
    outline: [[0, 28], [0, 4], [4, 0], [124, 0], [130, 4], [130, 28]],
    bones: [[[7, 3], [20, 3], [21, 25], [7, 25]]],
    fat: [[[116, 0], [126, 0], [130, 4], [130, 28], [118, 28], [114, 14]]],
    ...DIRECT,
  },
  thinchop: {
    id: 'thinchop',
    pace: 7,
    name: 'Thin pork chop',
    kind: 'whole',
    palette: 'pork',
    w: 120,
    h: 13,
    outline: [[0, 13], [0, 3], [3, 0], [116, 0], [120, 3], [120, 13]],
    fat: [[[108, 0], [117, 0], [120, 3], [120, 13], [109, 13]]],
    ...DIRECT,
  },
  steak: {
    id: 'steak',
    pace: 30,
    name: 'Thick ribeye',
    kind: 'steak',
    palette: 'beef',
    w: 140,
    h: 45,
    outline: [[0, 45], [0, 6], [6, 0], [134, 0], [140, 6], [140, 45]],
    fat: [[[0, 6], [6, 0], [16, 0], [12, 22], [14, 45], [0, 45]], circle(84, 20, 8, 5, 12)],
    ...DIRECT,
  },
  thigh: {
    id: 'thigh',
    pace: 36,
    name: 'Bone-in thigh',
    kind: 'poultry',
    palette: 'chicken',
    w: 100,
    h: 40,
    outline: [[0, 40], [2, 22], [12, 8], [30, 1], [52, 0], [74, 2], [90, 10], [98, 24], [100, 40]],
    bones: [circle(48, 24, 22, 5.5, 18)],
    fat: [[[2, 22], [12, 8], [30, 1], [52, 0], [74, 2], [90, 10], [98, 24], [95, 25], [87, 13], [72, 5], [52, 3.5], [31, 4.5], [15, 11], [6, 23]]],
    ...DIRECT,
  },
  whole: {
    id: 'whole',
    pace: 66,
    name: 'Whole chicken',
    kind: 'poultry',
    palette: 'chicken',
    w: 200,
    h: 120,
    outline: [[0, 120], [2, 86], [14, 56], [36, 30], [64, 10], [100, 0], [136, 10], [164, 30], [186, 56], [198, 86], [200, 120]],
    bones: [[[98, 2], [102, 2], [103, 34], [97, 34]], circle(26, 98, 9, 7, 14), circle(174, 98, 9, 7, 14)],
    cavity: [circle(100, 80, 46, 26, 22)],
    fat: [[[2, 86], [14, 56], [36, 30], [64, 10], [100, 0], [136, 10], [164, 30], [186, 56], [198, 86], [194, 87], [182, 58], [160, 33], [134, 13], [100, 3.5], [66, 13], [40, 33], [18, 58], [6, 87]]],
    ...INDIRECT,
  },
  salmon: {
    id: 'salmon',
    pace: 16,
    name: 'Salmon fillet',
    kind: 'fish',
    palette: 'fish',
    w: 130,
    h: 30,
    outline: [[0, 30], [0, 12], [8, 4], [30, 0], [70, 3], [108, 13], [130, 23], [130, 30]],
    fat: [[[0, 27.5], [130, 27.5], [130, 30], [0, 30]]],
    bot: [200, 45],
    top: [180, 18],
  },
  sausage: {
    id: 'sausage',
    pace: 9,
    name: 'Pork sausage',
    kind: 'ground',
    palette: 'pork',
    w: 30,
    h: 30,
    outline: circle(15, 15, 15, 15, 24),
    ...DIRECT,
  },
  lamb: {
    id: 'lamb',
    pace: 20,
    name: 'Lamb chop',
    kind: 'whole',
    palette: 'beef',
    w: 100,
    h: 32,
    outline: [[0, 32], [0, 5], [5, 0], [95, 0], [100, 5], [100, 32]],
    bones: [[[78, 3], [90, 3], [90, 29], [78, 29]]],
    fat: [[[0, 5], [5, 0], [12, 0], [9, 32], [0, 32]]],
    ...DIRECT,
  },
};

export const GOALS: Record<Kind | 'mr' | 'med', Goal> = {
  poultry: { safe: 74, ideal: [74, 80], rest: 0, label: 'SAFE 74°C' },
  ground: { safe: 71, ideal: [71, 76], rest: 0, label: 'SAFE 71°C' },
  whole: { safe: 63, ideal: [63, 68], rest: 180, label: '63°C + 3 MIN REST' },
  fish: { safe: 63, ideal: [63, 68], rest: 0, label: 'SAFE 63°C' },
  steak: { safe: null, ideal: [54, 57], ok: [52, 60], rest: 240, label: 'MED-RARE 54-57°C' },
  mr: { safe: null, ideal: [54, 57], ok: [52, 60], rest: 240, label: 'MED-RARE 54-57°C' },
  med: { safe: null, ideal: [57, 63], ok: [55, 65], rest: 240, label: 'MEDIUM 57-63°C' },
};

export const cToF = (c: number) => (c * 9) / 5 + 32;
export const fmtT = (c: number, unit: 'C' | 'F') => (unit === 'F' ? `${Math.round(cToF(c))}°F` : `${Math.round(c)}°C`);
export const fmtBoth = (c: number, unit: 'C' | 'F') => (unit === 'F' ? `${Math.round(cToF(c))}°F (${Math.round(c)}°C)` : `${Math.round(c)}°C (${Math.round(cToF(c))}°F)`);

// ------------------------------------------------------------------ grid
export const CELL_MEAT = 1;
export const CELL_BONE = 2;
export const CELL_FAT = 3;
export const CELL_CAV = 4;

const ALPHA = [0, 0.15, 0.34, 0.09, 0];
/** evaporation keeps wet meat from running much past this */
export let CAP = 90;
export const setCap = (c: number) => (CAP = c);

function inPoly(x: number, y: number, poly: Poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay] = poly[i];
    const [bx, by] = poly[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
  }
  return inside;
}

export type Grid = {
  nx: number;
  ny: number;
  dx: number;
  type: Uint8Array;
  T: Float32Array;
  N: Float32Array;
  /** per cell: number of open faces looking down (grate) / up-or-sideways (air) */
  envB: Uint8Array;
  envA: Uint8Array;
};

export function makeGrid(cut: CutDef, start: number): Grid {
  const nx = Math.max(12, Math.min(46, Math.round(cut.w / 3.3)));
  const dx = cut.w / nx;
  const ny = Math.max(4, Math.round(cut.h / dx));
  const dy = cut.h / ny;
  const type = new Uint8Array(nx * ny);
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const x = (i + 0.5) * dx;
      const y = (j + 0.5) * dy;
      if (!inPoly(x, y, cut.outline)) continue;
      let t = CELL_MEAT;
      if (cut.cavity?.some((p) => inPoly(x, y, p))) t = CELL_CAV;
      else if (cut.bones?.some((p) => inPoly(x, y, p))) t = CELL_BONE;
      else if (cut.fat?.some((p) => inPoly(x, y, p))) t = CELL_FAT;
      type[j * nx + i] = t;
    }
  const envB = new Uint8Array(nx * ny);
  const envA = new Uint8Array(nx * ny);
  const solid = (i: number, j: number) => i >= 0 && j >= 0 && i < nx && j < ny && type[j * nx + i] !== 0 && type[j * nx + i] !== CELL_CAV;
  const cav = (i: number, j: number) => i >= 0 && j >= 0 && i < nx && j < ny && type[j * nx + i] === CELL_CAV;
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const k = j * nx + i;
      if (!type[k] || type[k] === CELL_CAV) continue;
      // an open cavity counts as hot air (weaker than the grate)
      if (!solid(i, j + 1)) {
        if (cav(i, j + 1)) envA[k]++;
        else envB[k]++;
      }
      if (!solid(i, j - 1)) envA[k]++;
      if (!solid(i - 1, j)) envA[k]++;
      if (!solid(i + 1, j)) envA[k]++;
    }
  const T = new Float32Array(nx * ny).fill(start);
  return { nx, ny, dx, type, T, N: new Float32Array(nx * ny), envB, envA };
}

/** advance heat flow by `dt` game seconds. env: [tempBelow, hBelow, tempAir, hAir] */
export function stepGrid(g: Grid, dt: number, env: [number, number, number, number]) {
  const { nx, ny, dx, type, T, N, envB, envA } = g;
  const maxSub = (0.2 * dx * dx) / 0.3;
  const n = Math.max(1, Math.ceil(dt / maxSub));
  const h = dt / n;
  const r = h / (dx * dx);
  // W/m²K over rho*c (3.6e6 J/m³K) gives m/s; ×1000 → mm/s
  const cb = (env[1] / 3.6e6) * 1000 * (h / dx);
  const ca = (env[3] / 3.6e6) * 1000 * (h / dx);
  for (let s = 0; s < n; s++) {
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const k = j * nx + i;
        const ty = type[k];
        if (!ty || ty === CELL_CAV) {
          N[k] = T[k];
          continue;
        }
        const a = ALPHA[ty];
        const tk = T[k];
        let d = 0;
        if (i > 0) {
          const t2 = type[k - 1];
          if (t2 && t2 !== CELL_CAV) d += ((a + ALPHA[t2]) / 2) * (T[k - 1] - tk);
        }
        if (i < nx - 1) {
          const t2 = type[k + 1];
          if (t2 && t2 !== CELL_CAV) d += ((a + ALPHA[t2]) / 2) * (T[k + 1] - tk);
        }
        if (j > 0) {
          const t2 = type[k - nx];
          if (t2 && t2 !== CELL_CAV) d += ((a + ALPHA[t2]) / 2) * (T[k - nx] - tk);
        }
        if (j < ny - 1) {
          const t2 = type[k + nx];
          if (t2 && t2 !== CELL_CAV) d += ((a + ALPHA[t2]) / 2) * (T[k + nx] - tk);
        }
        let v = tk + d * r + envB[k] * cb * (env[0] - tk) + envA[k] * ca * (env[2] - tk);
        if (v > CAP) v = CAP - (v - CAP) * 0.1;
        N[k] = v;
      }
    T.set(N);
  }
}

/** coldest edible cell (meat only: not bone, fat or cavity) */
export function coldest(g: Grid) {
  let best = 1e9;
  let idx = -1;
  for (let k = 0; k < g.type.length; k++) if (g.type[k] === CELL_MEAT && g.T[k] < best) {
    best = g.T[k];
    idx = k;
  }
  return { t: best, idx };
}

// ------------------------------------------------------------------ game state
export type ItemSpec = { cut: CutId; goal?: keyof typeof GOALS };
export type ItemSpecFull = ItemSpec & {
  /** start this many °C below the pull number (already on the grill a while); default 18 */
  lead?: number;
};
export type RoundSpec = { kind: 'cal' } | { kind: 'cook'; items: ItemSpecFull[]; speed?: number; restSpeed?: number };

export type Item = {
  cut: CutDef;
  goal: Goal;
  g: Grid;
  x0: number;
  y0: number;
  sc: number;
  state: 'cook' | 'rest' | 'served';
  /** game seconds on the heat */
  cookT: number;
  restT: number;
  coreIdx: number;
  pullCore: number;
  peak: number;
  /** real-time seconds since the last steady reading inside this item */
  sinceProbe: number;
  lastRead: { t: number; spot: Spot } | null;
  score: number;
  lift: number;
};

export type Spot = 'meat' | 'bone' | 'fat' | 'cavity' | 'air' | 'grate' | 'water' | 'room';

export type Ev =
  | { type: 'mistake'; text: string }
  | { type: 'fail'; text: string }
  | { type: 'info'; text: string }
  | { type: 'good'; text: string }
  | { type: 'sfx'; name: 'tap' | 'pickup' | 'drop' | 'correct' | 'beep' | 'step' | 'clunk'; vol?: number }
  | { type: 'round'; i: number }
  | { type: 'won' };

export type SimOpts = {
  rounds: RoundSpec[];
  offset: number;
  unit: 'C' | 'F';
  blind: boolean;
  maxMistakes?: number;
};

export type Sim = {
  o: SimOpts;
  round: number;
  t: number;
  rt: number;
  items: Item[];
  speed: number;
  restSpeed: number;
  probe: Pt & { held: boolean; dx: number; dy: number };
  lastTip: Pt;
  /** true temperature at the tip, and what the display shows (with lag and calibration error) */
  tipT: number;
  shown: number;
  steady: number;
  spot: Spot;
  hoverItem: number;
  calAdj: number;
  calDone: boolean;
  calSeen: boolean;
  mistakes: number;
  scores: number[];
  ev: Ev[];
  between: number;
  done: boolean;
};

export function freshSim(o: SimOpts): Sim {
  const s: Sim = {
    o,
    round: 0,
    t: 0,
    rt: 0,
    items: [],
    speed: 20,
    restSpeed: 30,
    probe: { x: HOLSTER.x, y: HOLSTER.y, held: false, dx: 0, dy: 0 },
    lastTip: { x: HOLSTER.x, y: HOLSTER.y },
    tipT: ROOM,
    shown: ROOM + o.offset,
    steady: 0,
    spot: 'room',
    hoverItem: -1,
    calAdj: 0,
    calDone: false,
    calSeen: false,
    mistakes: 0,
    scores: [],
    ev: [],
    between: 0,
    done: false,
  };
  setupRound(s, 0);
  return s;
}

export function curRound(s: Sim): RoundSpec {
  return s.o.rounds[Math.min(s.round, s.o.rounds.length - 1)];
}

function setupRound(s: Sim, i: number) {
  s.round = i;
  s.t = 0;
  s.items = [];
  s.calSeen = false;
  s.probe.x = HOLSTER.x;
  s.probe.y = HOLSTER.y;
  s.probe.held = false;
  s.steady = 0;
  s.spot = 'room';
  s.shown = displayOf(s, ROOM);
  const r = s.o.rounds[i];
  if (!r || r.kind === 'cal') return;
  const cuts = r.items.map((it) => CUTS[it.cut]);
  const gap = 18;
  const avail = 360 - gap * (cuts.length - 1);
  const totalW = cuts.reduce((a, c) => a + c.w, 0);
  const sc = Math.min(avail / totalW, 186 / Math.max(...cuts.map((c) => c.h)), 4.2);
  let x = 200 - (totalW * sc + gap * (cuts.length - 1)) / 2;
  s.items = r.items.map((spec, k) => {
    const cut = cuts[k];
    const g = makeGrid(cut, 4);
    const goal = GOALS[spec.goal ?? cut.kind];
    const pull = goal.safe ?? goal.ideal[0] - 4;
    const startAt = pull - (spec.lead ?? 18);
    let pre = 0;
    while (coldest(g).t < startAt && pre < 4 * 3600) {
      stepGrid(g, 10, [cut.bot[0], cut.bot[1], cut.top[0], cut.top[1]]);
      pre += 10;
    }
    const it: Item = {
      cut,
      goal,
      g,
      cookT: pre,
      x0: x,
      y0: GRATE_Y - cut.h * sc,
      sc,
      state: 'cook',
      restT: 0,
      coreIdx: -1,
      pullCore: 0,
      peak: 0,
      sinceProbe: 99,
      lastRead: null,
      score: 0,
      lift: 0,
    };
    x += cut.w * sc + gap;
    return it;
  });
  s.speed = r.speed ?? Math.min(...cuts.map((c) => c.pace));
  s.restSpeed = r.restSpeed ?? 40;
}

/** where the tip is, and the true temperature there */
export function sampleTip(s: Sim, p: Pt): { t: number; spot: Spot; item: number } {
  const r = curRound(s);
  if (r.kind === 'cal') {
    const inGlass = p.x > GLASS.x + 8 && p.x < GLASS.x + GLASS.w - 8 && p.y > WATER_TOP && p.y < GLASS.y + GLASS.h - 8;
    return inGlass ? { t: 0, spot: 'water', item: -1 } : { t: ROOM, spot: 'room', item: -1 };
  }
  for (let n = 0; n < s.items.length; n++) {
    const it = s.items[n];
    const lx = (p.x - it.x0) / it.sc;
    const ly = (p.y - (it.y0 - it.lift)) / it.sc;
    if (lx < 0 || ly < 0 || lx > it.cut.w || ly > it.cut.h) continue;
    const g = it.g;
    const fi = lx / g.dx - 0.5;
    const fj = (ly / it.cut.h) * g.ny - 0.5;
    const i0 = Math.max(0, Math.min(g.nx - 1, Math.round(fi)));
    const j0 = Math.max(0, Math.min(g.ny - 1, Math.round(fj)));
    const ty = g.type[j0 * g.nx + i0];
    if (!ty) continue;
    if (ty === CELL_CAV) return { t: it.state === 'cook' ? it.cut.top[0] : ROOM + 10, spot: 'cavity', item: n };
    // bilinear over the solid neighbours
    let sum = 0;
    let wsum = 0;
    const ia = Math.floor(fi);
    const ja = Math.floor(fj);
    for (let dj = 0; dj <= 1; dj++)
      for (let di = 0; di <= 1; di++) {
        const ii = ia + di;
        const jj = ja + dj;
        if (ii < 0 || jj < 0 || ii >= g.nx || jj >= g.ny) continue;
        const k = jj * g.nx + ii;
        if (!g.type[k] || g.type[k] === CELL_CAV) continue;
        const w = (1 - Math.abs(fi - ii)) * (1 - Math.abs(fj - jj));
        if (w <= 0) continue;
        sum += g.T[k] * w;
        wsum += w;
      }
    const t = wsum > 0 ? sum / wsum : g.T[j0 * g.nx + i0];
    const spot: Spot = ty === CELL_BONE ? 'bone' : ty === CELL_FAT ? 'fat' : ty === CELL_CAV ? 'cavity' : 'meat';
    return { t, spot, item: n };
  }
  if (p.y > GRATE_Y - 2 && p.y < GRATE_Y + 50 && p.x > 10 && p.x < 390) return { t: 260, spot: 'grate', item: -1 };
  if (p.y > 150 && p.y < GRATE_Y && p.x > 6 && p.x < 394) {
    const rest = s.items.some((it) => it.state !== 'cook');
    return { t: rest && s.items.every((it) => it.state !== 'cook') ? ROOM + 8 : 190, spot: 'air', item: -1 };
  }
  return { t: ROOM, spot: 'room', item: -1 };
}

export function probeHit(s: Sim, p: Pt) {
  const { x, y } = s.probe;
  return Math.abs(p.x - x) < 22 && p.y < y + 4 && p.y > y - PROBE_SHAFT - PROBE_HANDLE - 10;
}

export function grabProbe(s: Sim, p: Pt) {
  if (!probeHit(s, p)) return false;
  s.probe.held = true;
  s.probe.dx = s.probe.x - p.x;
  s.probe.dy = s.probe.y - p.y;
  s.ev.push({ type: 'sfx', name: 'pickup', vol: 0.6 });
  return true;
}

export function dragProbe(s: Sim, p: Pt) {
  if (!s.probe.held) return;
  s.probe.x = Math.max(8, Math.min(VBW - 8, p.x + s.probe.dx));
  s.probe.y = Math.max(PROBE_SHAFT + PROBE_HANDLE + 6, Math.min(GRATE_Y + 30, p.y + s.probe.dy));
}

export function dropProbe(s: Sim) {
  if (!s.probe.held) return;
  s.probe.held = false;
  s.ev.push({ type: 'sfx', name: 'drop', vol: 0.5 });
}

/** what the display reads for a true temperature */
export function displayOf(s: Sim, t: number) {
  return t + s.o.offset - s.calAdj;
}

// ------------------------------------------------------------------ actions
export function nudgeCal(s: Sim, d: number) {
  if (s.calDone) return;
  s.calAdj = Math.round((s.calAdj + d) * 10) / 10;
  s.ev.push({ type: 'sfx', name: 'tap', vol: 0.6 });
}

export function lockCal(s: Sim) {
  if (s.calDone) return;
  if (s.spot !== 'water' || s.steady < 0.8) {
    s.mistakes++;
    s.ev.push({ type: 'mistake', text: 'Tip in the ice water first. Let it settle' });
    return;
  }
  const err = s.o.offset - s.calAdj;
  if (Math.abs(err) > 0.55) {
    s.mistakes++;
    s.ev.push({ type: 'mistake', text: `Reads ${err > 0 ? '+' : ''}${err.toFixed(1)}° in ice water. Should be 0°C` });
    return;
  }
  s.calDone = true;
  s.ev.push({ type: 'good', text: 'Calibrated: ice water reads 0°C (32°F)' });
  s.ev.push({ type: 'sfx', name: 'correct' });
  s.scores.push(100);
  nextRound(s);
}

function nextRound(s: Sim) {
  if (s.round + 1 >= s.o.rounds.length) {
    s.done = true;
    s.ev.push({ type: 'won' });
    return;
  }
  s.between = 1.4;
}

function spotWhy(spot: Spot) {
  if (spot === 'bone') return 'The tip was touching bone, which reads falsely.';
  if (spot === 'fat') return 'The tip was in fat, which reads off.';
  if (spot === 'cavity') return 'The tip was in the hollow cavity, not meat.';
  if (spot === 'air' || spot === 'grate') return 'The tip was not even in the meat.';
  return 'The tip was not at the thick centre, the coldest spot.';
}

export function pullItem(s: Sim, n: number) {
  const it = s.items[n];
  if (!it || it.state !== 'cook') return;
  if (s.probe.held) dropProbe(s);
  const c = coldest(it.g);
  it.coreIdx = c.idx;
  it.pullCore = c.t;
  it.peak = c.t;
  it.state = 'rest';
  it.restT = 0;
  s.ev.push({ type: 'sfx', name: 'clunk', vol: 0.7 });
  const name = it.cut.name.toLowerCase();
  if (it.sinceProbe > 4) {
    s.mistakes++;
    s.ev.push({ type: 'mistake', text: 'Pulled without a fresh reading. Probe first' });
  }
  if (it.goal.safe !== null && c.t < it.goal.safe - 1) {
    const read = it.lastRead ? ` ${spotWhy(it.lastRead.spot)}` : ' You never probed it.';
    s.ev.push({ type: 'fail', text: `The ${name} was only ${fmtBoth(c.t, s.o.unit)} at its centre. It needs ${fmtBoth(it.goal.safe, s.o.unit)}.${read}` });
    return;
  }
  if (it.goal.ok && c.t < it.goal.ok[0] - 7) {
    s.ev.push({ type: 'fail', text: `Pulled at ${fmtBoth(c.t, s.o.unit)}: raw in the middle. Even with carryover it will not reach ${it.goal.label.toLowerCase()}.` });
    return;
  }
  if (it.lastRead && it.lastRead.spot !== 'meat') s.ev.push({ type: 'info', text: spotWhy(it.lastRead.spot) });
}

export function serveItem(s: Sim, n: number) {
  const it = s.items[n];
  if (!it || it.state !== 'rest') return;
  if (it.restT < it.goal.rest) {
    s.mistakes++;
    s.ev.push({
      type: 'mistake',
      text: it.goal.safe !== null ? 'Whole cuts need a 3-minute rest (USDA)' : 'Let it rest: carryover finishes the centre',
    });
    return;
  }
  it.state = 'served';
  const f = it.peak;
  const [lo, hi] = it.goal.ideal;
  let score = 100;
  let note = '';
  if (f > hi) {
    score = Math.max(25, 100 - (f - hi) * 9);
    note = f > hi + 4 ? 'overcooked and dry' : 'a little past ideal';
  }
  if (f < lo) {
    score = Math.max(25, 100 - (lo - f) * 18);
    note = 'under the target';
  }
  if (it.goal.ok && (f < it.goal.ok[0] || f > it.goal.ok[1])) {
    s.ev.push({
      type: 'fail',
      text: f < it.goal.ok[0] ? `Rested to only ${fmtBoth(f, s.o.unit)}: rare, not ${it.goal.label.toLowerCase()}.` : `Rested up to ${fmtBoth(f, s.o.unit)}: carryover took it past ${it.goal.label.toLowerCase()}. Pull earlier.`,
    });
    return;
  }
  it.score = score;
  s.scores.push(score);
  s.ev.push({ type: 'sfx', name: 'correct', vol: 0.8 });
  s.ev.push(note ? { type: 'info', text: `Served at ${fmtT(f, s.o.unit)}: ${note}` } : { type: 'good', text: `Perfect: ${fmtT(f, s.o.unit)} after resting` });
  if (s.items.every((x) => x.state === 'served')) nextRound(s);
}

// ------------------------------------------------------------------ tick
export function tickSim(s: Sim, rdt: number) {
  s.rt += rdt;
  if (s.between > 0) {
    s.between -= rdt;
    if (s.between <= 0) {
      setupRound(s, s.round + 1);
      s.ev.push({ type: 'round', i: s.round });
    }
    return;
  }
  const r = curRound(s);
  if (r.kind === 'cook') {
    const gdt = rdt * s.speed;
    s.t += gdt;
    for (const it of s.items) {
      if (it.state === 'cook') {
        stepGrid(it.g, gdt, [it.cut.bot[0], it.cut.bot[1], it.cut.top[0], it.cut.top[1]]);
        it.cookT += gdt;
        const c = coldest(it.g);
        const cap = (it.goal.ok ? it.goal.ok[1] : it.goal.ideal[1]) + 12;
        if (c.t > cap) s.ev.push({ type: 'fail', text: `The ${it.cut.name.toLowerCase()} sat on the heat until its centre hit ${fmtBoth(c.t, s.o.unit)}. Pull by temperature.` });
        it.lift = Math.max(0, it.lift - rdt * 40);
      } else if (it.state === 'rest') {
        const rdtG = rdt * s.restSpeed;
        it.restT += rdtG;
        stepGrid(it.g, rdtG, [ROOM, 50, ROOM, 50]);
        if (it.coreIdx >= 0) it.peak = Math.max(it.peak, it.g.T[it.coreIdx]);
        it.lift = Math.min(10, it.lift + rdt * 40);
      }
      it.sinceProbe += rdt;
    }
  }
  // probe reading
  const tip = sampleTip(s, s.probe);
  s.tipT = tip.t;
  s.hoverItem = tip.item;
  const target = displayOf(s, tip.t);
  s.shown += (target - s.shown) * (1 - Math.exp(-rdt / 0.45));
  const still = Math.hypot(s.probe.x - s.lastTip.x, s.probe.y - s.lastTip.y) < 0.8;
  s.lastTip.x = s.probe.x;
  s.lastTip.y = s.probe.y;
  if (tip.spot !== s.spot) s.steady = 0;
  s.spot = tip.spot;
  // settled = the display has caught up with the tip and the tip is holding still
  if (still && Math.abs(target - s.shown) < 1.2) s.steady += rdt;
  else if (!still) s.steady = Math.min(s.steady, 0.2);
  else s.steady = 0;
  if (r.kind === 'cal' && tip.spot === 'water' && s.steady > 0.8 && !s.calSeen) {
    s.calSeen = true;
    const err = s.o.offset - s.calAdj;
    if (Math.abs(err) > 0.55) s.ev.push({ type: 'info', text: `Ice water should read 0°C. Yours reads ${err > 0 ? '+' : ''}${err.toFixed(1)}°` });
  }
  if (tip.item >= 0 && s.steady > 0.5) {
    const it = s.items[tip.item];
    it.sinceProbe = 0;
    it.lastRead = { t: s.shown, spot: tip.spot };
  }
}

/** true core (coldest meat) of an item, for the result card */
export function coreOf(it: Item) {
  return it.state === 'cook' ? coldest(it.g).t : it.coreIdx >= 0 ? it.g.T[it.coreIdx] : coldest(it.g).t;
}

export function finalScore(s: Sim) {
  const avg = s.scores.length ? s.scores.reduce((a, b) => a + b, 0) / s.scores.length : 0;
  const score = Math.max(0, Math.min(100, Math.round(avg - s.mistakes * 8)));
  const stars = score >= 85 ? 3 : score >= 65 ? 2 : 1;
  return { score, stars };
}
