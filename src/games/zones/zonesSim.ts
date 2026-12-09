/**
 * Two-zone grill setup sim. All logic runs in canonical coordinates (hot side on the LEFT);
 * the hot-right variant is mirrored at the input / render boundary only.
 *
 * Coals live in bins along the charcoal grate (a stack per bin), so a pile is always a
 * clean, deterministic shape: no physics, nothing creeps while idle. The rake pushes whole
 * stacks (or just the layers its blade is low enough to hit) into the bin ahead of it, and a
 * one-shot "angle of repose" pass levels any stack that gets too steep.
 */
import type { SfxName } from '@/src/audio/sfx';
import { clamp, RotaryTracker, type Pt } from '../shared/scene';
import type { FoodId, Zone, ZonesVariant } from './variants';

export const VBW = 360;
export const VBH = 600;
export const CX = 180;
/** bowl rim / lid seat */
export const SEAT_Y = 292;
/** cooking grate bar (top) */
export const GRATE_Y = 284;
/** lid rim when it hangs on the hook */
export const HOOK_Y = 150;
export const LID_RY = 108;
export const GROUND_Y = 572;

export const CHIM_W = 54;
export const CHIM_H = 84;
export const BLOCK = { x0: 4, x1: 88, y0: 214, y1: 254 };
export const CHIM_REST: Pt = { x: 46, y: 214 };

export const BLADE_H = 24;
export const RAKE_DIR: Pt = { x: 0.38, y: -0.925 };
export const RAKE_LEN = 168;
export const RAKE_HOOK: Pt = { x: 258, y: 236 };
export const BRUSH_HOOK: Pt = { x: 250, y: 214 };
export const BRUSH_W = 44;
export const GRATE_HANG_Y = 122;
export const PAN_W = 62;
export const PAN_H = 20;
export const PAN_REST: Pt = { x: 46, y: 214 };
export const TRAY_Y = 548;

export type Stage = 'dump' | 'rake' | 'grate' | 'lid' | 'preheat' | 'brush' | 'load' | 'light' | 'won';
export const CHAR_STAGES: Stage[] = ['dump', 'rake', 'grate', 'lid', 'preheat', 'brush', 'load'];
export const GAS_STAGES: Stage[] = ['light', 'preheat', 'brush', 'load'];

export type Ev =
  | { type: 'sfx'; name: SfxName; vol: number }
  | { type: 'mistake'; text: string }
  | { type: 'info'; text: string }
  | { type: 'good'; text: string }
  | { type: 'advance'; stage: Stage }
  | { type: 'fail'; text: string };

export type Geo = {
  R: number;
  ry: number;
  floorY: number;
  half: number;
  binX0: number;
  nb: number;
  bw: number;
  r: number;
  lh: number;
  gx0: number;
  gx1: number;
  /** last hot bin + 1, first cool bin */
  hotEnd: number;
  coolStart: number;
  coals: number;
  ventX0: number;
  ventX1: number;
  ventY: number;
  maxLayers: number;
};

export function makeGeo(v?: ZonesVariant): Geo {
  const small = !!v?.small;
  const R = small ? 126 : 160;
  const ry = small ? 104 : 124;
  const floorY = SEAT_Y + ry * 0.72;
  const half = R * Math.sqrt(1 - 0.72 * 0.72);
  const nb = small ? 10 : 14;
  const bw = (2 * half) / nb;
  const r = bw / 2;
  const three = !!v?.three;
  const hotEnd = three ? Math.round(nb * 0.36) : nb / 2;
  const coolStart = three ? Math.round(nb * 0.72) : nb / 2;
  return {
    R,
    ry,
    floorY,
    half,
    binX0: CX - half,
    nb,
    bw,
    r,
    lh: r * 1.5,
    gx0: CX - R + 14,
    gx1: CX + R - 14,
    hotEnd,
    coolStart,
    coals: v?.lowSlow ? 16 : small ? 18 : 28,
    ventX0: CX - 32,
    ventX1: CX + 32,
    ventY: SEAT_Y + ry + 14,
    maxLayers: 5,
  };
}

export const binC = (g: Geo, i: number) => g.binX0 + (i + 0.5) * g.bw;
/** zone boundaries along x (grate + floor): [hot|med, med|cool] */
export const zoneX = (g: Geo): [number, number] => [g.binX0 + g.hotEnd * g.bw, g.binX0 + g.coolStart * g.bw];
export function zoneAt(g: Geo, x: number): Zone {
  const [a, b] = zoneX(g);
  if (x < a) return 'hot';
  if (x >= b) return 'cool';
  return 'med';
}
export const binZone = (g: Geo, i: number): Zone => (i < g.hotEnd ? 'hot' : i >= g.coolStart ? 'cool' : 'med');

/** interior half-width of the bowl at height y */
export function bowlHW(g: Geo, y: number) {
  const k = (y - SEAT_Y) / g.ry;
  if (k <= 0) return g.R;
  if (k >= 1) return 0;
  return g.R * Math.sqrt(1 - k * k);
}
function inBowlSolid(g: Geo, p: Pt, pad = 6) {
  if (p.y < SEAT_Y - 4) return false;
  const dx = (p.x - CX) / (g.R + pad);
  const dy = (p.y - SEAT_Y) / (g.ry + pad);
  return dx * dx + dy * dy < 1;
}

export type Coal = { id: number; st: 'chim' | 'fall' | 'bed' | 'spill'; x: number; y: number; sx: number; sy: number; ft: number; dur: number; jx: number; ph: number };

export type FoodInfo = { label: string; w: number };
export const FOOD_INFO: Record<FoodId, FoodInfo> = {
  burger: { label: 'BURGER', w: 50 },
  thinSteak: { label: 'THIN STEAK', w: 62 },
  thickSteak: { label: 'THICK STEAK', w: 62 },
  chicken: { label: 'CHICKEN', w: 58 },
  sausage: { label: 'SAUSAGES', w: 58 },
  veg: { label: 'VEG', w: 60 },
  brisket: { label: 'BRISKET', w: 72 },
  ribs: { label: 'RIBS', w: 70 },
  roast: { label: 'ROAST', w: 62 },
};
const WRONG: Record<Zone, string> = {
  hot: 'Thin & fast: sear it on the hot side',
  med: 'That one wants the medium zone',
  cool: 'Thick & slow: cool side, lid down',
};

export type Item = { id: FoodId; zone: Zone; x: number; y: number; st: 'tray' | 'held' | 'glide' | 'placed'; home: Pt; dest: Pt | null; slot: number; scale: number };
export type Slot = { zone: Zone; x: number; taken: boolean };

type Mover = { x: number; y: number; path: Pt[]; speed: number };
export type Held =
  | null
  | { k: 'chimBody'; off: Pt }
  | { k: 'chimHandle'; tr: RotaryTracker }
  | { k: 'rake'; off: Pt }
  | { k: 'grate'; off: Pt }
  | { k: 'vent'; off: number }
  | { k: 'lid'; off: number }
  | { k: 'topVent' }
  | { k: 'brush'; off: Pt; acc: number }
  | { k: 'pan'; off: Pt }
  | { k: 'item'; i: number; off: Pt }
  | { k: 'knob'; i: number; tr: RotaryTracker };

export type Sim = {
  v?: ZonesVariant;
  g: Geo;
  gas: boolean;
  stages: Stage[];
  stage: Stage;
  t: number;
  mistakes: number;
  held: Held;
  coals: Coal[];
  bins: number[][];
  chim: Mover & { ang: number; left: number; pour: number; dropT: number; on: boolean };
  spillT: number;
  rake: Mover & { on: boolean; inside: boolean; pushSfx: number };
  grate: Mover & { on: boolean; seated: boolean };
  vent: number;
  ventSfx: number;
  pan: Mover & { on: boolean; placed: boolean };
  lidY: number;
  lidDest: number | null;
  lidOn: boolean;
  /** top vent angle on the dome (rad, PI/2 = top, 0 = right) */
  theta: number;
  ventWarned: boolean;
  T: number;
  /** grate steel temperature: soaks up heat under the lid, cools slowly */
  grateT: number;
  lidMin: number;
  peekChecked: boolean;
  brush: Mover & { on: boolean };
  dirt: number[];
  dirtX: number[];
  items: Item[];
  slots: Slot[];
  trayOff: number;
  knobs: number[];
  /** short-lived spark/flame bursts per burner */
  ignite: number[];
};

const BRUSH_SPOTS = 6;

export function freshSim(v?: ZonesVariant): Sim {
  const g = makeGeo(v);
  const gas = !!v?.gas;
  const coals: Coal[] = Array.from({ length: gas ? 0 : g.coals }, (_, i) => ({
    id: i,
    st: 'chim',
    x: 0,
    y: 0,
    sx: 0,
    sy: 0,
    ft: 0,
    dur: 0.4,
    jx: ((i * 37) % 7) / 7 - 0.5,
    ph: (i * 1.618) % (Math.PI * 2),
  }));
  const foods = v?.foods ?? ([
    ['burger', 'hot'],
    ['thickSteak', 'cool'],
    ['thinSteak', 'hot'],
    ['chicken', 'cool'],
  ] as [FoodId, Zone][]);
  const slots = makeSlots(g, foods.map((f) => f[1]));
  const nItems = foods.length;
  const items: Item[] = foods.map(([id, zone], i) => {
    const hx = 40 + ((VBW - 80) * (i + 0.5)) / nItems;
    const home = { x: hx, y: TRAY_Y };
    const sameZone = slots.filter((s) => s.zone === zone).length;
    const room = zoneWidth(g, zone) / Math.max(1, sameZone);
    return { id, zone, x: hx, y: TRAY_Y + 90, st: 'tray', home, dest: null, slot: -1, scale: Math.min(1, Math.min(room - 6, (VBW - 60) / nItems - 8) / FOOD_INFO[id].w) };
  });
  const dirtX = Array.from({ length: BRUSH_SPOTS }, (_, i) => g.gx0 + 22 + ((g.gx1 - g.gx0 - 44) * i) / (BRUSH_SPOTS - 1));
  return {
    v,
    g,
    gas,
    stages: gas ? GAS_STAGES : CHAR_STAGES,
    stage: gas ? 'light' : 'dump',
    t: 0,
    mistakes: 0,
    held: null,
    coals,
    bins: Array.from({ length: g.nb }, () => []),
    chim: { x: CHIM_REST.x, y: CHIM_REST.y, path: [], speed: 900, ang: 0, left: gas ? 0 : g.coals, pour: 0, dropT: 0, on: !gas },
    spillT: -1,
    rake: { x: 440, y: RAKE_HOOK.y, path: [], speed: 900, on: false, inside: false, pushSfx: 0 },
    grate: { x: CX, y: gas ? GRATE_Y : -60, path: [], speed: 900, on: gas, seated: gas },
    vent: 0,
    ventSfx: 0,
    pan: { x: -80, y: PAN_REST.y, path: [], speed: 900, on: false, placed: false },
    lidY: gas ? SEAT_Y : -140,
    lidDest: null,
    lidOn: gas,
    theta: Math.PI * 0.74,
    ventWarned: false,
    T: v?.ambient ?? 20,
    grateT: v?.ambient ?? 20,
    lidMin: 0,
    peekChecked: false,
    brush: { x: 440, y: BRUSH_HOOK.y, path: [], speed: 900, on: false },
    dirt: dirtX.map(() => 1),
    dirtX,
    items,
    slots,
    trayOff: 120,
    knobs: [0, 0, 0, 0],
    ignite: [0, 0, 0, 0],
  };
}

function zoneRange(g: Geo, z: Zone): [number, number] {
  const [a, b] = zoneX(g);
  if (z === 'hot') return [g.gx0 + 4, a - 4];
  if (z === 'cool') return [b + 4, g.gx1 - 4];
  return [a + 4, b - 4];
}
const zoneWidth = (g: Geo, z: Zone) => {
  const [a, b] = zoneRange(g, z);
  return Math.max(0, b - a);
};
function makeSlots(g: Geo, zones: Zone[]): Slot[] {
  const out: Slot[] = [];
  (['hot', 'med', 'cool'] as Zone[]).forEach((z) => {
    const n = zones.filter((q) => q === z).length;
    const [a, b] = zoneRange(g, z);
    for (let i = 0; i < n; i++) out.push({ zone: z, x: a + ((b - a) * (i + 0.5)) / n, taken: false });
  });
  return out;
}

// ---------- geometry helpers used by render + hit tests ----------

/** chimney: pivot = top-left lip; rotating by ang (CCW on screen) lifts the handle side */
export function chimPivot(s: Sim): Pt {
  return { x: s.chim.x - CHIM_W / 2, y: s.chim.y - CHIM_H };
}
export function chimLocal(s: Sim, lx: number, ly: number): Pt {
  // lx, ly relative to the pivot in the upright frame
  const p = chimPivot(s);
  const a = s.chim.ang;
  return { x: p.x + lx * Math.cos(a) + ly * Math.sin(a), y: p.y - lx * Math.sin(a) + ly * Math.cos(a) };
}
export const chimHandle = (s: Sim) => chimLocal(s, CHIM_W + 16, CHIM_H * 0.42);
function chimToLocal(s: Sim, q: Pt): Pt {
  const p = chimPivot(s);
  const a = s.chim.ang;
  const dx = q.x - p.x;
  const dy = q.y - p.y;
  return { x: dx * Math.cos(a) - dy * Math.sin(a), y: dx * Math.sin(a) + dy * Math.cos(a) };
}
export const rakeTop = (s: Sim): Pt => ({ x: s.rake.x + RAKE_DIR.x * RAKE_LEN, y: s.rake.y - BLADE_H + RAKE_DIR.y * RAKE_LEN });
export const rakeGrip = (s: Sim): Pt => ({ x: s.rake.x + RAKE_DIR.x * 110, y: s.rake.y - BLADE_H + RAKE_DIR.y * 110 });
export const brushGrip = (s: Sim): Pt => ({ x: s.brush.x + 30 + 0.42 * 70, y: s.brush.y - 14 - 0.9 * 70 });
export const ventKnob = (s: Sim): Pt => ({ x: s.g.ventX0 + (s.g.ventX1 - s.g.ventX0) * s.vent, y: s.g.ventY });
export const topVentPt = (s: Sim): Pt => ({ x: CX + s.g.R * 0.98 * Math.cos(s.theta), y: s.lidY - LID_RY * 0.98 * Math.sin(s.theta) });
export const lidGrab = (s: Sim): Pt => ({ x: CX - 58, y: s.lidY - 18 });
export const burnerX = (s: Sim, i: number) => CX - s.g.R + 22 + ((2 * s.g.R - 44) * (i + 0.5)) / 4;
export const knobPt = (s: Sim, i: number): Pt => ({ x: CX - 120 + i * 80, y: SEAT_Y + 136 });
export const gasHot = (i: number) => i < 2;
export const knobLevel = (a: number) => (a < 25 ? 0 : 0.3 + (0.7 * (a - 25)) / 245);
export const ventOverCool = (s: Sim) => Math.cos(s.theta) > 0.3;
export const ventOverHot = (s: Sim) => Math.cos(s.theta) < -0.05;
export const band = (s: Sim): [number, number] => s.v?.band ?? [200, 230];
export const preheatNeed = (s: Sim) => s.v?.preheatMin ?? 10;
export const panSlot = (s: Sim): Pt => {
  const [, b] = zoneX(s.g);
  return { x: (b + s.g.binX0 + s.g.nb * s.g.bw) / 2, y: s.g.floorY };
};

export function coalTarget(s: Sim, c: Coal): Pt {
  const g = s.g;
  for (let i = 0; i < g.nb; i++) {
    const L = s.bins[i].indexOf(c.id);
    if (L >= 0) {
      const off = (L % 2 === 0 ? -0.16 : 0.16) * g.bw + c.jx * 2;
      return { x: binC(g, i) + off, y: g.floorY - g.r - L * g.lh };
    }
  }
  return { x: c.x, y: c.y };
}
export function binOf(s: Sim, id: number) {
  for (let i = 0; i < s.g.nb; i++) if (s.bins[i].includes(id)) return i;
  return -1;
}
export const coalsInBowl = (s: Sim) => s.bins.reduce((a, b) => a + b.length, 0);

// ---------- zone goal ----------
export function zonesGood(s: Sim) {
  const g = s.g;
  if (coalsInBowl(s) === 0) return false;
  for (let i = g.coolStart; i < g.nb; i++) if (s.bins[i].length) return false;
  if (!s.v?.three) return true;
  for (let i = g.hotEnd; i < g.coolStart; i++) if (s.bins[i].length < 1 || s.bins[i].length > 3) return false;
  return true;
}
/** per-zone counts for the HUD */
export function zoneCounts(s: Sim) {
  const g = s.g;
  let hot = 0;
  let med = 0;
  let cool = 0;
  s.bins.forEach((b, i) => {
    const z = binZone(g, i);
    if (z === 'hot') hot += b.length;
    else if (z === 'med') med += b.length;
    else cool += b.length;
  });
  return { hot, med, cool };
}

// ---------- heat ----------
export function airflow(s: Sim) {
  return 0.1 + 0.9 * s.vent;
}
function windMul(s: Sim) {
  const w = s.v?.wind ?? 0;
  if (!w) return 1;
  return 1 + w * (0.14 + 0.05 * Math.sin(s.t * 0.8) + 0.025 * Math.sin(s.t * 2.1 + 1));
}
export function fireLevel(s: Sim) {
  if (s.gas) return s.knobs.reduce((a, k) => a + knobLevel(k), 0) / 2;
  const frac = coalsInBowl(s) / s.g.coals;
  const fuel = s.v?.lowSlow ? 0.58 : 1;
  return frac * fuel * airflow(s);
}
function teq(s: Sim) {
  const amb = s.v?.ambient ?? 20;
  const G = (s.gas ? 280 : 300) * (s.v?.heatMul ?? 1);
  const on = amb + G * fireLevel(s) * windMul(s);
  if (s.lidOn) return on;
  return amb + (on - amb) * 0.28;
}
export const lidSeated = (s: Sim) => s.lidOn && s.lidY >= SEAT_Y - 0.5;

// ---------- movers ----------
function glide(m: Mover, dt: number) {
  let budget = dt;
  while (m.path.length && budget > 0) {
    const p = m.path[0];
    const d = Math.hypot(p.x - m.x, p.y - m.y);
    const last = m.path.length === 1;
    const v = last ? Math.max(70, Math.min(m.speed, d * 9)) : m.speed;
    const step = v * budget;
    if (step >= d || d < 0.3) {
      m.x = p.x;
      m.y = p.y;
      m.path.shift();
      budget -= d / v;
    } else {
      m.x += ((p.x - m.x) / d) * step;
      m.y += ((p.y - m.y) / d) * step;
      budget = 0;
    }
  }
}

/** Move toward a target in small steps; `ok` rejects a step (axis-separated so it slides along walls). */
function slide(m: { x: number; y: number }, target: Pt, ok: (p: Pt) => boolean, onStep?: (from: Pt, to: Pt) => void) {
  const d = Math.hypot(target.x - m.x, target.y - m.y);
  const n = Math.min(160, Math.max(1, Math.ceil(d / 3)));
  const sx = (target.x - m.x) / n;
  const sy = (target.y - m.y) / n;
  for (let k = 0; k < n; k++) {
    const from = { x: m.x, y: m.y };
    const both = { x: m.x + sx, y: m.y + sy };
    if (ok(both)) {
      m.x = both.x;
      m.y = both.y;
    } else if (ok({ x: m.x + sx, y: m.y })) m.x += sx;
    else if (ok({ x: m.x, y: m.y + sy })) m.y += sy;
    else break;
    onStep?.(from, { x: m.x, y: m.y });
  }
}

function chimOk(s: Sim, p: Pt) {
  const g = s.g;
  if (p.x < CHIM_W / 2 + 2 || p.x > VBW - CHIM_W / 2 - 2 || p.y < CHIM_H + 4 || p.y > GROUND_Y) return false;
  const pts = [
    { x: p.x - CHIM_W / 2, y: p.y },
    { x: p.x + CHIM_W / 2, y: p.y },
    { x: p.x, y: p.y },
    { x: p.x - CHIM_W / 2, y: p.y - CHIM_H / 2 },
    { x: p.x + CHIM_W / 2, y: p.y - CHIM_H / 2 },
  ];
  for (const q of pts) {
    if (inBowlSolid(g, q, 4)) return false;
    if (q.x > BLOCK.x0 && q.x < BLOCK.x1 && q.y > BLOCK.y0 + 0.5 && q.y < BLOCK.y1 + 60) return false;
  }
  return true;
}

// ---------- coal stacks ----------
function lminAt(g: Geo, y: number) {
  return Math.max(0, Math.floor((g.floorY - 2 * g.r - y) / g.lh) + 1);
}
function stackTop(g: Geo, n: number) {
  return n > 0 ? g.floorY - 2 * g.r - (n - 1) * g.lh : g.floorY;
}
function binUnder(g: Geo, x: number) {
  const i = Math.floor((x - g.binX0) / g.bw);
  return i >= 0 && i < g.nb ? i : -1;
}

/** move coals the blade passes (horizontal sweep from xa to xb with bottom at y) */
function sweep(s: Sim, xa: number, xb: number, y: number) {
  const g = s.g;
  if (Math.abs(xb - xa) < 1e-6) return 0;
  const lmin = lminAt(g, y);
  let moved = 0;
  if (xb < xa) {
    let k = Math.floor((xb - g.r - g.binX0) / g.bw - 0.5 + 1e-6);
    k = clamp(k, 0, g.nb - 1);
    for (let i = g.nb - 1; i >= 0; i--) {
      const c = binC(g, i);
      if (!(c + g.r > xb && c < xa) || i <= k) continue;
      const b = s.bins[i];
      if (b.length <= lmin) continue;
      const take = b.splice(lmin);
      s.bins[k].push(...take);
      moved += take.length;
    }
  } else {
    let k = Math.ceil((xb + g.r - g.binX0) / g.bw - 0.5 - 1e-6);
    k = clamp(k, 0, g.nb - 1);
    for (let i = 0; i < g.nb; i++) {
      const c = binC(g, i);
      if (!(c - g.r < xb && c > xa) || i >= k) continue;
      const b = s.bins[i];
      if (b.length <= lmin) continue;
      const take = b.splice(lmin);
      s.bins[k].push(...take);
      moved += take.length;
    }
  }
  return moved;
}

function relaxBlocked(s: Sim, i: number, j: number, walls: boolean) {
  if (walls && binZone(s.g, i) !== binZone(s.g, j)) return true;
  if (!s.rake.inside) return false;
  const g = s.g;
  const lo = Math.min(binC(g, i), binC(g, j)) - g.r + 0.5;
  const hi = Math.max(binC(g, i), binC(g, j)) + g.r - 0.5;
  return s.rake.x > lo && s.rake.x < hi;
}
/** level stacks steeper than the angle of repose; `walls` keeps coals inside their zone */
export function relax(s: Sim, walls = false) {
  const g = s.g;
  let moves = 0;
  for (let it = 0; it < 400; it++) {
    let moved = false;
    for (let i = 0; i < g.nb; i++) {
      const n = s.bins[i].length;
      if (n < 2) continue;
      let best = -1;
      let bestN = 1e9;
      for (const j of [i - 1, i + 1]) {
        if (j < 0 || j >= g.nb || relaxBlocked(s, i, j, walls)) continue;
        const m = s.bins[j].length;
        const need = n - m >= 3 || (n > g.maxLayers && m < g.maxLayers);
        if (need && m < bestN) {
          best = j;
          bestN = m;
        }
      }
      if (best >= 0) {
        s.bins[best].push(s.bins[i].pop() as number);
        moved = true;
        moves++;
      }
    }
    if (!moved) break;
  }
  return moves;
}

function rakeOk(s: Sim, p: Pt) {
  if (p.x < 6 || p.x > VBW - 6 || p.y < BLADE_H + 4 || p.y > GROUND_Y) return false;
  return true;
}

/** blade outside the bowl: the shell is solid, the open top is not */
function outBlocked(s: Sim, p: Pt) {
  const g = s.g;
  if (p.y < SEAT_Y && Math.abs(p.x - CX) < g.R - 2 * g.r) return false;
  return inBowlSolid(g, p, 8);
}

/** one constrained rake step (blade bottom-centre) */
function rakeStep(s: Sim, target: Pt, ev: Ev[]) {
  const g = s.g;
  const R = s.rake;
  const d = Math.hypot(target.x - R.x, target.y - R.y);
  const n = Math.min(200, Math.max(1, Math.ceil(d / 2.5)));
  const sx = (target.x - R.x) / n;
  const sy = (target.y - R.y) / n;
  let pushed = 0;
  for (let k = 0; k < n; k++) {
    let nx = R.x + sx;
    let ny = R.y + sy;
    if (!rakeOk(s, { x: nx, y: ny })) break;
    if (!R.inside) {
      if (R.y < SEAT_Y && ny >= SEAT_Y && Math.abs(nx - CX) < bowlHW(g, SEAT_Y + 1) - 2 * g.r) {
        R.inside = true;
      } else if (outBlocked(s, { x: nx, y: ny })) {
        // slide along the outside of the bowl
        if (!outBlocked(s, { x: nx, y: R.y })) ny = R.y;
        else if (!outBlocked(s, { x: R.x, y: ny })) nx = R.x;
        else break;
        R.x = nx;
        R.y = ny;
        continue;
      } else {
        R.x = nx;
        R.y = ny;
        continue;
      }
    }
    // inside the bowl
    if (ny < SEAT_Y) {
      R.inside = false;
      R.x = nx;
      R.y = ny;
      continue;
    }
    ny = Math.min(ny, g.floorY);
    // vertical first: can't press down into a stack
    const u = binUnder(g, R.x);
    if (u >= 0 && ny > R.y) ny = Math.min(ny, Math.max(R.y, stackTop(g, s.bins[u].length)));
    const hw = bowlHW(g, ny) - 2 * g.r;
    nx = clamp(nx, CX - hw, CX + hw);
    R.y = ny;
    pushed += sweep(s, R.x, nx, R.y);
    R.x = nx;
    relax(s);
  }
  if (pushed > 0) {
    if (R.pushSfx <= 0) {
      ev.push({ type: 'sfx', name: 'tap', vol: 0.22 });
      R.pushSfx = 0.07;
    }
  }
}

// ---------- input ----------
const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
function segDist(p: Pt, a: Pt, b: Pt) {
  const vx = b.x - a.x;
  const vy = b.y - a.y;
  const t = clamp(((p.x - a.x) * vx + (p.y - a.y) * vy) / (vx * vx + vy * vy || 1), 0, 1);
  return Math.hypot(p.x - (a.x + vx * t), p.y - (a.y + vy * t));
}
function inLid(s: Sim, p: Pt) {
  if (s.lidY < -40) return false;
  const dx = (p.x - CX) / (s.g.R + 6);
  const dy = (p.y - s.lidY) / (LID_RY + 8);
  return p.y <= s.lidY + 10 && dx * dx + dy * dy < 1;
}
const moving = (m: Mover) => m.path.length > 0;

export type DownResult = 'ok' | 'none' | { info: string };

export function grab(s: Sim, p: Pt): DownResult {
  const st = s.stage;
  const g = s.g;
  if (st === 'won') return 'none';
  // ---- gas knobs
  if (s.gas && (st === 'light' || st === 'preheat')) {
    for (let i = 0; i < 4; i++) {
      if (dist(p, knobPt(s, i)) < 30) {
        const tr = new RotaryTracker();
        tr.start(p, knobPt(s, i));
        s.held = { k: 'knob', i, tr };
        return 'ok';
      }
    }
  }
  // ---- top vent (before lid: it sits on the lid)
  if (!s.gas && st === 'lid' && s.lidY > -40 && dist(p, topVentPt(s)) < 24) {
    s.held = { k: 'topVent' };
    return 'ok';
  }
  // ---- bottom vent lever
  if (!s.gas && (st === 'grate' || st === 'lid' || st === 'preheat') && dist(p, ventKnob(s)) < 26) {
    s.held = { k: 'vent', off: p.x - ventKnob(s).x };
    return 'ok';
  }
  // ---- chimney
  if (st === 'dump' && s.chim.on && !moving(s.chim)) {
    if (dist(p, chimHandle(s)) < 24) {
      const tr = new RotaryTracker();
      tr.start(p, chimPivot(s));
      s.held = { k: 'chimHandle', tr };
      return 'ok';
    }
    const l = chimToLocal(s, p);
    if (l.x > -10 && l.x < CHIM_W + 10 && l.y > -10 && l.y < CHIM_H + 10) {
      if (s.chim.ang > 0.15) {
        const tr = new RotaryTracker();
        tr.start(p, chimPivot(s));
        s.held = { k: 'chimHandle', tr };
      } else s.held = { k: 'chimBody', off: { x: p.x - s.chim.x, y: p.y - s.chim.y } };
      return 'ok';
    }
  }
  // ---- rake
  if (st === 'rake' && s.rake.on && !moving(s.rake)) {
    const a = { x: s.rake.x, y: s.rake.y - BLADE_H / 2 };
    if (segDist(p, { x: s.rake.x, y: s.rake.y - BLADE_H }, rakeTop(s)) < 20 || dist(p, a) < 20) {
      s.held = { k: 'rake', off: { x: p.x - s.rake.x, y: p.y - s.rake.y } };
      return 'ok';
    }
  }
  // ---- water pan
  if (st === 'grate' && s.pan.on && !s.pan.placed && !moving(s.pan)) {
    if (Math.abs(p.x - s.pan.x) < PAN_W / 2 + 12 && p.y > s.pan.y - PAN_H - 14 && p.y < s.pan.y + 12) {
      s.held = { k: 'pan', off: { x: p.x - s.pan.x, y: p.y - s.pan.y } };
      return 'ok';
    }
  }
  // ---- grate
  if (st === 'grate' && s.grate.on && !moving(s.grate) && !s.grate.seated) {
    if (Math.abs(p.y - s.grate.y) < 22 && Math.abs(p.x - s.grate.x) < g.R) {
      s.held = { k: 'grate', off: { x: p.x - s.grate.x, y: p.y - s.grate.y } };
      return 'ok';
    }
  }
  // ---- brush
  if (st === 'brush' && s.brush.on && !moving(s.brush)) {
    const head = { x: s.brush.x, y: s.brush.y - 8 };
    if (dist(p, head) < 30 || segDist(p, { x: s.brush.x + 16, y: s.brush.y - 14 }, brushGrip(s)) < 18) {
      s.held = { k: 'brush', off: { x: p.x - s.brush.x, y: p.y - s.brush.y }, acc: 0 };
      return 'ok';
    }
  }
  // ---- food
  if (st === 'load') {
    for (let i = s.items.length - 1; i >= 0; i--) {
      const it = s.items[i];
      if (it.st !== 'tray') continue;
      const w = (FOOD_INFO[it.id].w * it.scale) / 2 + 10;
      if (Math.abs(p.x - it.x) < w && Math.abs(p.y - it.y) < 28) {
        it.st = 'held';
        s.held = { k: 'item', i, off: { x: p.x - it.x, y: p.y - it.y } };
        return 'ok';
      }
    }
  }
  // ---- lid
  if (s.lidY > -40 && s.lidDest === null && inLid(s, p)) {
    if (st === 'grate' || st === 'dump' || st === 'rake') return 'none';
    if (st === 'brush') return { info: 'Brush the grate first' };
    if (st === 'load' && s.items.some((it) => it.st !== 'placed')) return { info: 'Load the food first' };
    s.held = { k: 'lid', off: p.y - s.lidY };
    s.peekChecked = false;
    return 'ok';
  }
  return 'none';
}

export function drag(s: Sim, p: Pt, ev: Ev[]) {
  const h = s.held;
  if (!h) return;
  const g = s.g;
  switch (h.k) {
    case 'chimBody': {
      slide(s.chim, { x: p.x - h.off.x, y: p.y - h.off.y }, (q) => chimOk(s, q));
      break;
    }
    case 'chimHandle': {
      const d = h.tr.move(p, chimPivot(s), 18);
      const before = s.chim.ang;
      s.chim.ang = clamp(s.chim.ang - d, 0, 2.3);
      if (before < 0.9 && s.chim.ang >= 0.9 && s.chim.left > 0) ev.push({ type: 'sfx', name: 'whoosh', vol: 0.45 });
      break;
    }
    case 'rake':
      rakeStep(s, { x: p.x - h.off.x, y: p.y - h.off.y }, ev);
      break;
    case 'grate': {
      const tx = clamp(p.x - h.off.x, 60, VBW - 60);
      const ty = clamp(p.y - h.off.y, 30, GRATE_Y);
      s.grate.x = tx;
      s.grate.y = ty;
      break;
    }
    case 'vent': {
      const before = s.vent;
      s.vent = clamp((p.x - h.off - g.ventX0) / (g.ventX1 - g.ventX0), 0, 1);
      s.ventSfx += Math.abs(s.vent - before);
      if (s.ventSfx > 0.12) {
        s.ventSfx = 0;
        ev.push({ type: 'sfx', name: 'ratchet', vol: 0.3 });
      }
      break;
    }
    case 'lid': {
      const before = s.lidY;
      s.lidY = clamp(p.y - h.off, HOOK_Y, SEAT_Y);
      if (s.lidOn && s.lidY < SEAT_Y - 6) s.lidOn = false;
      if (before >= SEAT_Y - 14 && s.lidY < SEAT_Y - 14) {
        ev.push({ type: 'sfx', name: 'creak', vol: 0.4 });
        onLidLift(s, ev);
      }
      break;
    }
    case 'topVent': {
      const a = Math.atan2(-(p.y - s.lidY) / LID_RY, (p.x - CX) / g.R);
      const before = s.theta;
      s.theta = clamp(a, 0.32, Math.PI - 0.32);
      if (Math.abs(s.theta - before) > 0.002 && Math.floor(s.theta * 8) !== Math.floor(before * 8)) ev.push({ type: 'sfx', name: 'tap', vol: 0.2 });
      break;
    }
    case 'brush': {
      const before = { x: s.brush.x, y: s.brush.y };
      const tx = clamp(p.x - h.off.x, BRUSH_W / 2 + 2, VBW - BRUSH_W / 2 - 2);
      const ty = clamp(p.y - h.off.y, 30, GRATE_Y - 2);
      s.brush.x = tx;
      s.brush.y = ty;
      if (s.brush.y >= GRATE_Y - 6 && before.y >= GRATE_Y - 6) {
        const dx = Math.abs(s.brush.x - before.x);
        if (dx > 0) {
          for (let i = 0; i < s.dirt.length; i++) {
            if (Math.abs(s.dirtX[i] - s.brush.x) < BRUSH_W / 2 + 6) {
              const hot = zoneAt(g, s.dirtX[i]) !== 'cool' && s.grateT > 150;
              s.dirt[i] = Math.max(0, s.dirt[i] - (dx / 70) * (hot ? 1.2 : 0.8));
            }
          }
          h.acc += dx;
          if (h.acc > 16) {
            h.acc = 0;
            ev.push({ type: 'sfx', name: 'ratchet', vol: 0.18 });
          }
        }
      }
      break;
    }
    case 'pan':
      s.pan.x = clamp(p.x - h.off.x, PAN_W / 2, VBW - PAN_W / 2);
      s.pan.y = clamp(p.y - h.off.y, 40, GROUND_Y);
      break;
    case 'item': {
      const it = s.items[h.i];
      it.x = clamp(p.x - h.off.x, 20, VBW - 20);
      it.y = clamp(p.y - h.off.y, 40, VBH - 20);
      break;
    }
    case 'knob': {
      const i = h.i;
      const d = h.tr.move(p, knobPt(s, i), 4);
      const before = s.knobs[i];
      s.knobs[i] = clamp(s.knobs[i] + (d * 180) / Math.PI, 0, 270);
      const a = s.knobs[i];
      if (Math.floor(a / 20) !== Math.floor(before / 20)) ev.push({ type: 'sfx', name: 'tap', vol: 0.18 });
      if (before < 25 && a >= 25) {
        if (!lidUp(s)) {
          ev.push({ type: 'fail', text: 'Lit with the lid shut: gas pooled and went WHOOMP' });
          s.ignite[i] = 1.4;
          return;
        }
        s.ignite[i] = 1;
        ev.push({ type: 'sfx', name: 'spark', vol: 0.6 });
        ev.push({ type: 'sfx', name: 'flare', vol: 0.35 });
        if (!gasHot(i)) ev.push({ type: 'mistake', text: 'Cool side stays OFF' });
      }
      if (before >= 25 && a < 25) ev.push({ type: 'sfx', name: 'clunk', vol: 0.3 });
      break;
    }
  }
}

const lidUp = (s: Sim) => s.lidY < SEAT_Y - 60;

function preheatReady(s: Sim): string | null {
  const [lo, hi] = band(s);
  if (s.lidMin < preheatNeed(s) - 0.001) return `Too soon: lid down ${preheatNeed(s)} min. Every peek loses heat`;
  if (s.T < lo) return `Not hot yet: get it to ${lo}-${hi}°`;
  if (s.T > hi) return `Too hot: trim it to ${lo}-${hi}° first`;
  return null;
}

function onLidLift(s: Sim, ev: Ev[]) {
  if (s.stage !== 'preheat' || s.peekChecked) return;
  s.peekChecked = true;
  const why = preheatReady(s);
  if (why) {
    ev.push({ type: 'mistake', text: why });
    return;
  }
  setStage(s, 'brush', ev);
}

export function release(s: Sim, ev: Ev[]) {
  const h = s.held;
  if (!h) return;
  s.held = null;
  const g = s.g;
  switch (h.k) {
    case 'chimBody':
    case 'chimHandle':
      ev.push({ type: 'sfx', name: 'drop', vol: 0.25 });
      if (s.chim.left === 0) {
        // empty: set it aside
        s.chim.path = [{ x: s.chim.x, y: Math.min(s.chim.y, SEAT_Y - 30) }, { x: -80, y: Math.min(s.chim.y, SEAT_Y - 30) }];
      } else if (h.k === 'chimBody' && s.chim.x > BLOCK.x0 + 8 && s.chim.x < BLOCK.x1 - 8 && s.chim.y <= CHIM_REST.y && s.chim.y > CHIM_REST.y - 36) {
        // close to the block: set it back down
        s.chim.path = [{ x: CHIM_REST.x, y: Math.min(s.chim.y, CHIM_REST.y - 4) }, CHIM_REST];
      }
      break;
    case 'rake':
      ev.push({ type: 'sfx', name: 'drop', vol: 0.2 });
      if (!s.rake.inside && s.stage === 'rake') s.rake.path = [{ x: s.rake.x, y: Math.min(s.rake.y, SEAT_Y - 40) }, { ...RAKE_HOOK }];
      break;
    case 'grate': {
      if (Math.abs(s.grate.x - CX) < 34 && GRATE_Y - s.grate.y < 40) {
        if (s.v?.lowSlow && !s.pan.placed) {
          ev.push({ type: 'info', text: 'Water pan goes in first' });
          s.grate.path = [{ x: CX, y: GRATE_HANG_Y }];
        } else s.grate.path = [{ x: CX, y: GRATE_Y }];
      } else s.grate.path = [{ x: CX, y: GRATE_HANG_Y }];
      break;
    }
    case 'pan': {
      const slot = panSlot(s);
      const inBowl = Math.abs(s.pan.x - CX) < g.R - 10 && s.pan.y > SEAT_Y - 70 && s.pan.y < g.floorY + 30;
      if (inBowl) {
        const z = zoneAt(g, s.pan.x);
        if (z === 'cool') {
          s.pan.path = [{ x: s.pan.x, y: Math.min(s.pan.y, SEAT_Y - 10) }, { x: slot.x, y: SEAT_Y - 10 }, slot];
          s.pan.placed = true;
        } else {
          ev.push({ type: 'mistake', text: 'Pan goes on the cool side, not on the coals' });
          s.pan.path = [{ x: s.pan.x, y: SEAT_Y - 40 }, PAN_REST];
        }
      } else s.pan.path = [PAN_REST];
      break;
    }
    case 'lid':
      if (SEAT_Y - s.lidY < 34) s.lidDest = SEAT_Y;
      else s.lidDest = HOOK_Y;
      break;
    case 'item': {
      const it = s.items[h.i];
      const onGrate = it.x > g.gx0 - 10 && it.x < g.gx1 + 10 && it.y > GRATE_Y - 110 && it.y < GRATE_Y + 40;
      if (!onGrate) {
        it.st = 'glide';
        it.dest = { ...it.home };
        break;
      }
      const z = zoneAt(g, it.x);
      if (z !== it.zone) {
        ev.push({ type: 'mistake', text: WRONG[it.zone] });
        it.st = 'glide';
        it.dest = { ...it.home };
        break;
      }
      let best = -1;
      let bd = 1e9;
      s.slots.forEach((sl, i) => {
        if (sl.zone !== z || sl.taken) return;
        const d = Math.abs(sl.x - it.x);
        if (d < bd) {
          bd = d;
          best = i;
        }
      });
      if (best < 0) {
        it.st = 'glide';
        it.dest = { ...it.home };
        break;
      }
      s.slots[best].taken = true;
      it.slot = best;
      it.st = 'glide';
      it.dest = { x: s.slots[best].x, y: GRATE_Y - 12 * it.scale };
      ev.push({ type: 'sfx', name: z === 'hot' ? 'sizzle' : 'drop', vol: z === 'hot' ? 0.55 : 0.3 });
      break;
    }
    case 'brush':
    case 'knob':
    case 'vent':
    case 'topVent':
      break;
  }
}

function setStage(s: Sim, st: Stage, ev: Ev[]) {
  s.stage = st;
  ev.push({ type: 'advance', stage: st });
  if (st === 'rake') {
    s.rake.on = true;
    s.rake.path = [{ ...RAKE_HOOK }];
  } else if (st === 'grate') {
    s.rake.path = s.rake.inside ? [{ x: s.rake.x, y: SEAT_Y - 50 }, { x: 440, y: 200 }] : [{ x: 440, y: s.rake.y }];
    s.rake.inside = false;
    // the blade is gone: let the banked pile settle, each zone on its own
    relax(s, true);
    s.grate.on = true;
    s.grate.path = [{ x: CX, y: GRATE_HANG_Y }];
    if (s.v?.lowSlow) {
      s.pan.on = true;
      s.pan.path = [PAN_REST];
    }
  } else if (st === 'lid') {
    s.lidDest = HOOK_Y;
  } else if (st === 'preheat') {
    s.lidMin = 0;
  } else if (st === 'brush') {
    s.brush.on = true;
    s.brush.path = [{ ...BRUSH_HOOK }];
  } else if (st === 'load') {
    s.brush.path = [{ x: s.brush.x, y: Math.min(s.brush.y, GRATE_Y - 60) }, { x: 440, y: 160 }];
    s.items.forEach((it) => {
      it.st = 'glide';
      it.dest = { ...it.home };
    });
  }
}

// ---------- tick ----------
export function tick(s: Sim, dt: number, live: boolean): Ev[] {
  const ev: Ev[] = [];
  const g = s.g;
  s.t += dt;
  s.rake.pushSfx = Math.max(0, s.rake.pushSfx - dt);

  // movers
  if (s.held?.k !== 'chimBody' && s.held?.k !== 'chimHandle') glide(s.chim, dt);
  if (s.held?.k !== 'rake') glide(s.rake, dt);
  if (s.held?.k !== 'grate') {
    const was = s.grate.path.length > 0;
    glide(s.grate, dt);
    if (was && !s.grate.path.length && s.grate.y === GRATE_Y && !s.grate.seated) {
      s.grate.seated = true;
      ev.push({ type: 'sfx', name: 'clunk', vol: 0.6 });
    }
  }
  if (s.held?.k !== 'pan') glide(s.pan, dt);
  if (s.held?.k !== 'brush') glide(s.brush, dt);
  // chimney tips back upright when let go
  if (s.held?.k !== 'chimHandle' && s.chim.ang > 0) s.chim.ang = Math.max(0, s.chim.ang - dt * 2.6);

  // lid
  if (s.lidDest !== null && s.held?.k !== 'lid') {
    const d = s.lidDest - s.lidY;
    const v = Math.max(80, Math.abs(d) * 8);
    if (Math.abs(d) <= v * dt) {
      s.lidY = s.lidDest;
      s.lidDest = null;
      if (s.lidY === SEAT_Y) {
        s.lidOn = true;
        ev.push({ type: 'sfx', name: 'clunk', vol: 0.7 });
        onLidSeated(s, ev);
      }
    } else s.lidY += Math.sign(d) * v * dt;
  }

  // tray
  const trayTarget = s.stage === 'load' || s.stage === 'won' ? 0 : 120;
  s.trayOff += (trayTarget - s.trayOff) * Math.min(1, dt * 7);
  if (Math.abs(trayTarget - s.trayOff) < 0.05) s.trayOff = trayTarget;
  s.items.forEach((it) => {
    if (it.st !== 'glide' || !it.dest) return;
    const dx = it.dest.x - it.x;
    const dy = it.dest.y - it.y;
    const d = Math.hypot(dx, dy);
    const v = Math.max(90, d * 9);
    if (d <= v * dt) {
      it.x = it.dest.x;
      it.y = it.dest.y;
      it.dest = null;
      it.st = it.slot >= 0 ? 'placed' : 'tray';
    } else {
      it.x += (dx / d) * v * dt;
      it.y += (dy / d) * v * dt;
    }
  });

  // pour
  if (s.chim.left > 0 && s.chim.ang > 0.9 && live) {
    s.chim.pour += dt * 16 * clamp((s.chim.ang - 0.9) / 0.8, 0.15, 1);
    while (s.chim.pour >= 1 && s.chim.left > 0) {
      s.chim.pour -= 1;
      pourOne(s, ev);
    }
  }
  if (s.spillT >= 0) {
    s.spillT += dt;
    if (s.spillT > 0.45) {
      s.spillT = -2;
      ev.push({ type: 'fail', text: 'Live coals on the deck. Pour over the bowl' });
    }
  }

  // coals
  for (const c of s.coals) {
    if (c.st === 'chim') continue;
    if (c.st === 'spill') {
      c.ft += dt;
      const k = Math.min(1, c.ft / c.dur);
      c.x = c.sx + (c.jx * 30) * k;
      c.y = c.sy + (GROUND_Y - 6 - c.sy) * k * k;
      continue;
    }
    const tg = coalTarget(s, c);
    if (c.st === 'fall') {
      c.ft += dt;
      const k = Math.min(1, c.ft / c.dur);
      c.x = c.sx + (tg.x - c.sx) * k;
      c.y = c.sy + (tg.y - c.sy) * k * k;
      if (k >= 1) {
        c.st = 'bed';
        s.chim.dropT += 1;
        if (s.chim.dropT >= 3) {
          s.chim.dropT = 0;
          ev.push({ type: 'sfx', name: 'drop', vol: 0.2 });
        }
      }
      continue;
    }
    const dx = tg.x - c.x;
    const dy = tg.y - c.y;
    if (Math.abs(dx) + Math.abs(dy) < 0.08) {
      c.x = tg.x;
      c.y = tg.y;
    } else {
      const k = Math.min(1, dt * 16);
      c.x += dx * k;
      c.y += dy * k;
    }
  }

  // heat
  const tau = (s.v?.small ? 2.0 : 3.4) * (s.lidOn ? 1 : 0.55 / (1 + (s.v?.wind ?? 0)) / (s.v?.ambient !== undefined && s.v.ambient < 5 ? 1.5 : 1));
  s.T += (teq(s) - s.T) * Math.min(1, dt / tau);
  if (s.grate.seated) s.grateT += ((s.lidOn ? s.T : Math.min(s.grateT, s.T)) - s.grateT) * Math.min(1, dt / (s.lidOn ? 4 : 60));
  if (s.stage === 'preheat' && lidSeated(s) && live) s.lidMin += dt;
  s.ignite = s.ignite.map((v) => Math.max(0, v - dt * 1.6));

  if (!live) return ev;

  // stage goals
  if (s.stage === 'dump') {
    if (s.chim.left === 0 && s.coals.every((c) => c.st !== 'fall') && s.spillT === -1) {
      const cool = zoneCounts(s).cool;
      if (cool > g.coals * 0.4) ev.push({ type: 'mistake', text: 'Dump it over the hot side, not the middle' });
      setStage(s, 'rake', ev);
    }
  } else if (s.stage === 'rake') {
    if (!s.held && !moving(s.rake) && zonesGood(s)) setStage(s, 'grate', ev);
  } else if (s.stage === 'grate') {
    if (!s.held && s.grate.seated && s.vent >= 0.9 && (!s.v?.lowSlow || (s.pan.placed && !moving(s.pan)))) setStage(s, 'lid', ev);
  } else if (s.stage === 'lid') {
    if (!s.held && lidSeated(s) && ventOverCool(s)) setStage(s, 'preheat', ev);
  } else if (s.stage === 'brush') {
    if (!s.held && s.dirt.every((d) => d < 0.04)) setStage(s, 'load', ev);
  } else if (s.stage === 'light') {
    const hot = [0, 1].every((i) => knobLevel(s.knobs[i]) >= 0.85);
    const coolOff = [2, 3].every((i) => s.knobs[i] < 25);
    if (!s.held && hot && coolOff && lidUp(s)) setStage(s, 'preheat', ev);
  }
  return ev;
}

function onLidSeated(s: Sim, ev: Ev[]) {
  if (s.stage === 'lid' && ventOverHot(s) && !s.ventWarned) {
    s.ventWarned = true;
    ev.push({ type: 'mistake', text: 'Top vent goes over the COOL side' });
  }
  if (s.stage === 'load' && s.items.every((it) => it.st === 'placed')) {
    s.stage = 'won';
    ev.push({ type: 'advance', stage: 'won' });
  }
}

function pourOne(s: Sim, ev: Ev[]) {
  const g = s.g;
  const c = s.coals.find((q) => q.st === 'chim');
  if (!c) return;
  s.chim.left--;
  const L = chimPivot(s);
  c.sx = L.x - 2 + c.jx * 4;
  c.sy = L.y + 4;
  c.x = c.sx;
  c.y = c.sy;
  c.ft = 0;
  const drift = (s.v?.wind ?? 0) * (26 + 14 * Math.sin(s.t * 1.7 + c.id));
  // coals tumble and scatter as they land: the heap always needs raking
  const scatter = Math.sin(c.id * 12.9898) * 43758.5453;
  const u = scatter - Math.floor(scatter);
  const lx = L.x + drift + (u - 0.35) * g.bw * 7;
  if (Math.abs(lx - CX) < g.R - 6 && L.y < SEAT_Y + 4) {
    const b = clamp(Math.floor((lx - g.binX0) / g.bw), 0, g.nb - 1);
    s.bins[b].push(c.id);
    relax(s);
    c.st = 'fall';
    const tg = coalTarget(s, c);
    c.dur = clamp(Math.sqrt((2 * Math.max(20, tg.y - c.sy)) / 1500), 0.15, 0.7);
  } else {
    c.st = 'spill';
    c.sx = lx;
    c.dur = clamp(Math.sqrt((2 * Math.max(20, GROUND_Y - c.sy)) / 1500), 0.2, 0.8);
    if (s.spillT === -1) s.spillT = 0;
    ev.push({ type: 'sfx', name: 'thud', vol: 0.4 });
  }
}
