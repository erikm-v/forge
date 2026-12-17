/**
 * Storm: pure sims for the "Water & Weather" game. No React.
 *
 * Three phases, each a small simulation:
 *  - lightning: count flash-to-bang (sound travels ~3 s per km / ~5 s per mile), move the party off
 *    high, exposed ground (summits, ridges, lone trees, water, rock overhangs) to low dense forest or a
 *    hard-topped car, spread out ~15 m / 50 ft, crouch on a pad only as a last resort, and wait 30
 *    minutes after the last thunder (NWS / NOLS backcountry guidance).
 *  - water: pick clear moving water, then a rolling boil for 1 minute (3 minutes above ~2,000 m /
 *    6,500 ft, CDC), or pre-filter + filter + chemical with the full label contact time.
 *  - cold: layer a hiker (wicking base, insulating mid, wind/waterproof shell, no cotton) as weather
 *    and effort change; spot the "umbles" of hypothermia and treat it.
 */

export const VBW = 400;
export const VBH = 620;

export type Pt = { x: number; y: number };
export type PhaseId = 'lightning' | 'water' | 'cold';
export type TerrainId = 'ridge' | 'summit' | 'trailhead' | 'lake';
export type ZoneKind = 'forest' | 'meadow' | 'tree' | 'ridge' | 'summit' | 'water' | 'overhang' | 'car' | 'basin' | 'boulders' | 'beach';

export type Opts = {
  phases: PhaseId[];
  terrain: TerrainId;
  hikers: number;
  units: 'km' | 'mi';
  night: boolean;
  /** storm approach speed multiplier */
  stormMul: number;
  /** thunder comes back after a fake lull */
  lull: boolean;
  water: 'boil' | 'filter';
  /** metres above sea level for the water phase */
  elev: number;
  cold: 'base' | 'rain';
  maxMistakes?: number;
};

export type Ev =
  | { type: 'mistake'; text: string }
  | { type: 'fail'; text: string }
  | { type: 'info'; text: string }
  | { type: 'good'; text: string }
  | { type: 'sfx'; name: 'tap' | 'pickup' | 'drop' | 'correct' | 'thud' | 'whoosh' | 'beep' | 'step' | 'clunk' | 'snap' | 'spark'; vol?: number }
  | { type: 'thunder'; big: boolean }
  | { type: 'phase'; i: number }
  | { type: 'won' };

// ================================================================== LIGHTNING
export type Zone = { x0: number; x1: number; kind: ZoneKind; label: string };
export type Terrain = { pts: [number, number][]; zones: Zone[]; start: number[]; tree?: number; overhang?: number; car?: number; lake?: [number, number] };

export const TERRAINS: Record<TerrainId, Terrain> = {
  ridge: {
    pts: [[-60, 474], [0, 474], [150, 472], [186, 450], [220, 404], [250, 340], [284, 290], [310, 274], [336, 288], [356, 334], [368, 420], [376, 470], [460, 472]],
    zones: [
      { x0: -20, x1: 150, kind: 'forest', label: 'DENSE FOREST' },
      { x0: 150, x1: 186, kind: 'meadow', label: 'MEADOW' },
      { x0: 186, x1: 206, kind: 'tree', label: 'LONE TREE' },
      { x0: 206, x1: 236, kind: 'meadow', label: 'MEADOW' },
      { x0: 236, x1: 254, kind: 'overhang', label: 'OVERHANG' },
      { x0: 254, x1: 290, kind: 'ridge', label: 'RIDGE' },
      { x0: 290, x1: 334, kind: 'summit', label: 'SUMMIT' },
      { x0: 334, x1: 372, kind: 'ridge', label: 'RIDGE' },
      { x0: 372, x1: 420, kind: 'water', label: 'LAKE' },
    ],
    start: [298, 312, 326, 305, 319, 291],
    tree: 196,
    overhang: 245,
    lake: [372, 420],
  },
  summit: {
    pts: [[-60, 452], [0, 452], [130, 450], [166, 434], [206, 380], [250, 312], [290, 272], [310, 266], [334, 282], [370, 330], [400, 360], [460, 366]],
    zones: [
      { x0: -20, x1: 136, kind: 'basin', label: 'LOW BASIN' },
      { x0: 136, x1: 166, kind: 'boulders', label: 'BOULDERS' },
      { x0: 160, x1: 280, kind: 'ridge', label: 'RIDGE' },
      { x0: 280, x1: 336, kind: 'summit', label: 'SUMMIT' },
      { x0: 336, x1: 420, kind: 'ridge', label: 'RIDGE' },
    ],
    start: [298, 310, 322, 304, 316, 292],
  },
  trailhead: {
    pts: [[-60, 474], [0, 474], [150, 472], [186, 450], [220, 404], [250, 340], [284, 290], [310, 274], [336, 288], [356, 334], [368, 420], [376, 470], [460, 472]],
    zones: [
      { x0: -20, x1: 58, kind: 'car', label: 'CAR' },
      { x0: 58, x1: 150, kind: 'forest', label: 'FOREST' },
      { x0: 150, x1: 186, kind: 'meadow', label: 'MEADOW' },
      { x0: 186, x1: 206, kind: 'tree', label: 'LONE TREE' },
      { x0: 206, x1: 254, kind: 'meadow', label: 'MEADOW' },
      { x0: 254, x1: 290, kind: 'ridge', label: 'RIDGE' },
      { x0: 290, x1: 334, kind: 'summit', label: 'SUMMIT' },
      { x0: 334, x1: 372, kind: 'ridge', label: 'RIDGE' },
      { x0: 372, x1: 420, kind: 'water', label: 'LAKE' },
    ],
    start: [298, 312, 326, 305, 319, 291],
    tree: 196,
    car: 30,
    lake: [372, 420],
  },
  lake: {
    pts: [[-60, 480], [0, 480], [96, 478], [140, 470], [200, 462], [240, 456], [300, 452], [460, 450]],
    zones: [
      { x0: -20, x1: 92, kind: 'water', label: 'LAKE' },
      { x0: 92, x1: 140, kind: 'beach', label: 'BEACH' },
      { x0: 140, x1: 184, kind: 'meadow', label: 'MEADOW' },
      { x0: 184, x1: 206, kind: 'tree', label: 'LONE TREE' },
      { x0: 206, x1: 232, kind: 'meadow', label: 'MEADOW' },
      { x0: 232, x1: 420, kind: 'forest', label: 'DENSE FOREST' },
    ],
    start: [104, 118, 132, 110, 126, 98],
    tree: 195,
    lake: [-20, 92],
  },
};

export function groundY(tr: Terrain, x: number) {
  const p = tr.pts;
  for (let i = 0; i < p.length - 1; i++) if (x >= p[i][0] && x <= p[i + 1][0]) {
    const k = (x - p[i][0]) / (p[i + 1][0] - p[i][0]);
    return p[i][1] + (p[i + 1][1] - p[i][1]) * k;
  }
  return p[p.length - 1][1];
}
export const zoneAt = (tr: Terrain, x: number) => tr.zones.find((z) => x >= z.x0 && x < z.x1) ?? tr.zones[tr.zones.length - 1];

export type Hiker = { x: number; tx: number; crouch: boolean; inCar: boolean; color: string; walk: number };
const HIKER_COLORS = ['#F28B30', '#4FB3E8', '#9BD15A', '#E86A8A', '#F2C94C', '#B38BEA'];
/** minimum spacing between hikers, drawn as rings (stands in for ~15 m / 50 ft) */
export const SPACING = 30;
export const X_MIN = 14;
export const X_MAX = 386;
/** sound: ~3 s per km, ~5 s per mile */
export const S_PER_KM = 3;
export const S_PER_MI = 5;
export const RULER = { x0: 34, x1: 366, y: 156 };

export type Flash = { t: number; d: number; heard: boolean; logged: boolean; needLog: boolean; x: number };

export type Lightning = {
  tr: Terrain;
  hikers: Hiker[];
  /** game seconds */
  t: number;
  speed: number;
  flashes: Flash[];
  nextFlash: number;
  /** current count: flash time, delay in game seconds */
  count: { t0: number; delay: number; d: number; done: boolean; shown: number } | null;
  /** waiting for the player to log the distance of this flash */
  logging: Flash | null;
  marker: number;
  markerHeld: boolean;
  lastThunder: number;
  warned30: boolean;
  over: boolean;
  passed: boolean;
  lullUsed: boolean;
  flashFx: number;
  bolt: { x: number; y0: number; y1: number; life: number; seed: number } | null;
  held: number;
  ghost: number;
  shake: number;
  done: boolean;
};

/** storm distance (km) over game time */
export function stormD(o: Opts, t: number) {
  const v = (0.5 * o.stormMul) / 60; // km per game second
  const d0 = 14;
  const tOver = (d0 - 1.5) / v;
  if (t < tOver) return d0 - v * t;
  const hold = 7 * 60;
  if (t < tOver + hold) return 1.5 + Math.abs(Math.sin((t - tOver) / 50)) * 1.2;
  return 1.5 + (t - tOver - hold) * v * 0.8;
}

export function freshLightning(o: Opts): Lightning {
  const tr = TERRAINS[o.terrain];
  const hikers = Array.from({ length: o.hikers }, (_, i) => ({ x: tr.start[i], tx: tr.start[i], crouch: false, inCar: false, color: HIKER_COLORS[i], walk: 0 }));
  return {
    tr,
    hikers,
    t: 0,
    speed: 30,
    flashes: [],
    nextFlash: 4,
    count: null,
    logging: null,
    marker: o.units === 'mi' ? 6 : 10,
    markerHeld: false,
    lastThunder: -1,
    warned30: false,
    over: false,
    passed: false,
    lullUsed: false,
    flashFx: 0,
    bolt: null,
    held: -1,
    ghost: -1,
    shake: 0,
    done: false,
  };
}

export const rulerMax = (o: Opts) => (o.units === 'mi' ? 12 : 20);
export const rulerX = (o: Opts, v: number) => RULER.x0 + (v / rulerMax(o)) * (RULER.x1 - RULER.x0);
export const rulerV = (o: Opts, x: number) => Math.max(0, Math.min(rulerMax(o), ((x - RULER.x0) / (RULER.x1 - RULER.x0)) * rulerMax(o)));
export const distIn = (o: Opts, km: number) => (o.units === 'mi' ? km * 0.621 : km);

function riskOf(L: Lightning, h: Hiker): 'safe' | 'ok' | 'exposed' | 'danger' {
  if (h.inCar) return 'safe';
  const z = zoneAt(L.tr, h.x).kind;
  if (z === 'forest') return 'ok';
  if (z === 'basin') return h.crouch ? 'ok' : 'exposed';
  if (z === 'meadow' || z === 'beach') return h.crouch ? 'exposed' : 'exposed';
  if (z === 'car') return 'exposed';
  return 'danger';
}

const DANGER_WHY: Partial<Record<ZoneKind, string>> = {
  summit: 'Summits are the tallest point around. Lightning finds them first.',
  ridge: 'Ridges stick up into the storm. Get down off them.',
  tree: 'A lone tree draws strikes, and the current jumps to people under it.',
  water: 'Water and open shoreline are some of the worst places in a storm.',
  overhang: 'Shallow overhangs and caves let current arc across the gap through you.',
  boulders: 'Boulder fields and overhangs channel ground current. Keep going down.',
};

export function tickLightning(L: Lightning, o: Opts, rdt: number, ev: Ev[]) {
  L.flashFx = Math.max(0, L.flashFx - rdt * 3);
  L.shake = Math.max(0, L.shake - rdt * 2.5);
  if (L.bolt) {
    L.bolt.life -= rdt;
    if (L.bolt.life <= 0) L.bolt = null;
  }
  if (L.logging) return; // paused until the distance is logged
  // pace: slow-mo while counting, fast once everyone is set (or while waiting it out)
  const settled = L.hikers.every((h) => Math.abs(h.x - h.tx) < 1 && riskOf(L, h) !== 'danger');
  L.speed = L.count && !L.count.done ? 6 : L.passed ? 100 : settled ? 55 : 30;
  const gdt = rdt * L.speed;
  L.t += gdt;
  // walking: ~0.4 vb per game second (a few hundred metres in ~8 minutes)
  for (const h of L.hikers) {
    const dx = h.tx - h.x;
    if (Math.abs(dx) > 0.5) {
      const step = Math.sign(dx) * Math.min(Math.abs(dx), 0.42 * gdt);
      h.x += step;
      h.walk += Math.abs(step);
      h.crouch = false;
      h.inCar = false;
    } else if (L.tr.car !== undefined && zoneAt(L.tr, h.x).kind === 'car' && !h.inCar) {
      h.inCar = true;
      ev.push({ type: 'sfx', name: 'clunk', vol: 0.6 });
    }
  }
  const d = stormD(o, L.t);
  // flash schedule: the storm goes quiet once it is far away (one late rumble after a fake lull)
  if (L.passed && d > 10 && L.nextFlash < 1e9 && !(o.lull && !L.lullUsed)) L.nextFlash = 1e9;
  if (L.passed && o.lull && !L.lullUsed && d > 10) {
    L.nextFlash = Math.max(L.nextFlash, L.lastThunder + 13 * 60);
    if (L.nextFlash > 1e8) L.nextFlash = L.lastThunder + 13 * 60;
  }
  if (L.t >= L.nextFlash && !L.done) {
    const lull = L.passed && o.lull && !L.lullUsed && d > 10;
    if (lull) {
      L.lullUsed = true;
      ev.push({ type: 'info', text: 'Thunder again! The 30 minute clock restarts' });
    }
    const dd = lull ? 8.5 : d;
    const close = dd <= 3;
    const tx = close ? strikeTarget(L) : -40 + Math.random() * 60;
    const needLog = L.flashes.filter((f) => f.needLog).length < 2 && dd > 8 && !L.passed;
    const f: Flash = { t: L.t, d: dd, heard: false, logged: !needLog, needLog, x: tx };
    L.flashes.push(f);
    L.flashFx = close ? 1 : 0.55;
    L.bolt = { x: close ? tx : 20 + Math.random() * 120, y0: 60, y1: close ? groundY(L.tr, tx) - 4 : 330 + Math.random() * 40, life: 0.35, seed: Math.random() * 1000 };
    L.count = { t0: L.t, delay: dd * S_PER_KM, d: dd, done: false, shown: 0 };
    ev.push({ type: 'sfx', name: 'spark', vol: close ? 1 : 0.5 });
    const gap = L.passed ? 200 + Math.random() * 120 : close ? 50 + Math.random() * 30 : 120 + Math.random() * 60;
    L.nextFlash = lull ? 1e9 : L.t + gap;
    if (close) strikeCheck(L, ev);
  }
  // thunder arrives after the sound delay
  if (L.count && !L.count.done) {
    L.count.shown = L.t - L.count.t0;
    if (L.count.shown >= L.count.delay) {
      L.count.done = true;
      L.count.shown = L.count.delay;
      L.lastThunder = L.t;
      L.shake = Math.min(1, 1.4 - L.count.d / 12);
      ev.push({ type: 'thunder', big: L.count.d < 4 });
      const f = L.flashes[L.flashes.length - 1];
      f.heard = true;
      if (f.needLog) {
        L.logging = f;
        L.marker = o.units === 'mi' ? 6 : 10;
      }
    }
  }
  // the 30-second mark: be off the high ground
  if (!L.warned30 && d <= 10) {
    L.warned30 = true;
    const bad = L.hikers.filter((h) => riskOf(L, h) === 'danger');
    if (bad.length) {
      ev.push({ type: 'mistake', text: `Flash-to-bang under 30 s and ${bad.length === 1 ? 'one of you is' : 'you are'} still up high` });
    } else ev.push({ type: 'good', text: 'Under 30 s: party already heading low. Good' });
  }
  if (!L.over && d <= 3) L.over = true;
  if (L.over && !L.passed && d > 6) {
    L.passed = true;
    ev.push({ type: 'info', text: 'Storm moving off. Wait 30 min after the LAST thunder' });
  }
}

function strikeTarget(L: Lightning) {
  // the tallest, most exposed thing gets it: lone tree, summit, or an exposed hiker
  const exposed = L.hikers.find((h) => riskOf(L, h) === 'danger');
  if (exposed) return exposed.x;
  if (L.tr.tree !== undefined && Math.random() < 0.5) return L.tr.tree;
  const sum = L.tr.zones.find((z) => z.kind === 'summit');
  if (sum) return (sum.x0 + sum.x1) / 2;
  return L.tr.tree ?? 300;
}

function strikeCheck(L: Lightning, ev: Ev[]) {
  for (const h of L.hikers) {
    const r = riskOf(L, h);
    if (r === 'danger') {
      const z = zoneAt(L.tr, h.x).kind;
      ev.push({ type: 'fail', text: `Lightning struck near the ${zoneAt(L.tr, h.x).label.toLowerCase()}. ${DANGER_WHY[z] ?? 'Get low, away from tall and exposed things.'}` });
      return;
    }
  }
  const exposedUp = L.hikers.filter((h) => riskOf(L, h) === 'exposed');
  if (exposedUp.length) {
    const z = zoneAt(L.tr, exposedUp[0].x).kind;
    ev.push({
      type: 'mistake',
      text: z === 'basin' ? 'No shelter here: crouch on your pad, feet together' : z === 'car' ? 'Get inside the car' : 'Open ground. Get to the forest, or crouch as a last resort',
    });
    return;
  }
  const free = L.hikers.filter((h) => !h.inCar);
  for (let i = 0; i < free.length; i++)
    for (let j = i + 1; j < free.length; j++)
      if (Math.abs(free[i].x - free[j].x) < SPACING) {
        ev.push({ type: 'mistake', text: 'Bunched up! Spread out ~15 m (50 ft) so one strike cannot hit everyone' });
        return;
      }
}

export function logDistance(L: Lightning, o: Opts, ev: Ev[]) {
  const f = L.logging;
  if (!f) return;
  const truth = distIn(o, f.d);
  const v = L.marker;
  const tol = o.units === 'mi' ? 0.8 : 1.4;
  if (Math.abs(v - truth) <= tol) {
    f.logged = true;
    L.logging = null;
    ev.push({ type: 'good', text: `${Math.round(f.d * S_PER_KM)} s ≈ ${truth.toFixed(truth < 10 ? 1 : 0)} ${o.units}. Logged` });
    ev.push({ type: 'sfx', name: 'correct' });
    if (L.flashes.filter((x) => x.needLog && x.logged).length === 1) ev.push({ type: 'info', text: 'You can hear thunder: you are in range. Head down now' });
    return true;
  }
  ev.push({ type: 'mistake', text: o.units === 'mi' ? 'Seconds ÷ 5 = miles' : 'Seconds ÷ 3 = kilometres' });
  return false;
}

export function hikerAt(L: Lightning, p: Pt) {
  for (let i = L.hikers.length - 1; i >= 0; i--) {
    const h = L.hikers[i];
    if (h.inCar) {
      if (L.tr.car !== undefined && Math.abs(p.x - L.tr.car) < 34 && Math.abs(p.y - (groundY(L.tr, L.tr.car) - 16)) < 26) return i;
      continue;
    }
    const gy = groundY(L.tr, h.x);
    if (Math.abs(p.x - h.x) < 18 && p.y > gy - 44 && p.y < gy + 10) return i;
  }
  return -1;
}

export function resume(L: Lightning, ev: Ev[]) {
  if (L.done) return;
  if (!L.passed) {
    ev.push({ type: 'mistake', text: 'The storm is still on top of you' });
    return;
  }
  const since = (L.t - L.lastThunder) / 60;
  if (since < 30) {
    ev.push({ type: 'mistake', text: `Only ${Math.floor(since)} min since the last thunder. Wait 30` });
    return;
  }
  L.done = true;
  ev.push({ type: 'good', text: '30 minutes quiet. Safe to move on' });
}

// ================================================================== WATER
export type Source = { id: 'pond' | 'stream' | 'creek'; x0: number; x1: number; y: number; label: string; clear: boolean; moving: boolean };
export const STOVE = { x: 200, y: 372 };
export const POT_HOME = { x: 92, y: 300 };
export const DIRTY = { x: 96, y: 392 };
export const PUMP = { x: 200, y: 330, travel: 56 };
export type WaterStep = 'collect' | 'stove' | 'light' | 'boil' | 'off' | 'prefilter' | 'pump' | 'tab' | 'wait' | 'done';

export type Water = {
  step: WaterStep;
  pot: Pt & { full: boolean; dirty: number; held: boolean; onStove: boolean };
  temp: number;
  lit: boolean;
  /** game seconds at a rolling boil once the timer started */
  timer: number | null;
  rollT: number;
  speed: number;
  pump: number;
  pumpY: number;
  pumpHeld: boolean;
  tab: Pt & { held: boolean; in: boolean };
  waitT: number;
  sources: Source[];
  bandana: Pt & { held: boolean };
  done: boolean;
  fuelWaste: number;
};

export const boilPoint = (elev: number) => Math.round((100 - elev / 300) * 10) / 10;
export const needBoil = (elev: number) => (elev > 2000 ? 180 : 60);
export const TAB_WAIT = 30 * 60;

export function freshWater(o: Opts): Water {
  const filter = o.water === 'filter';
  return {
    step: 'collect',
    pot: { x: POT_HOME.x, y: POT_HOME.y, full: false, dirty: 0, held: false, onStove: false },
    temp: 12,
    lit: false,
    timer: null,
    rollT: 0,
    speed: 8,
    pump: 0,
    pumpY: 0,
    pumpHeld: false,
    tab: { x: 330, y: 300, held: false, in: false },
    waitT: 0,
    sources: filter
      ? [
          { id: 'pond', x0: 10, x1: 130, y: 470, label: 'STAGNANT POOL', clear: false, moving: false },
          { id: 'creek', x0: 230, x1: 392, y: 470, label: 'SILTY CREEK', clear: false, moving: true },
        ]
      : [
          { id: 'pond', x0: 10, x1: 130, y: 470, label: 'STAGNANT POND', clear: false, moving: false },
          { id: 'stream', x0: 250, x1: 392, y: 470, label: 'CLEAR STREAM', clear: true, moving: true },
        ],
    bandana: { x: 300, y: 214, held: false },
    done: false,
    fuelWaste: 0,
  };
}

export const potHit = (W: Water, p: Pt) => Math.abs(p.x - W.pot.x) < 36 && p.y > W.pot.y - 40 && p.y < W.pot.y + 30;

export function dropPot(W: Water, o: Opts, ev: Ev[]) {
  W.pot.held = false;
  const p = W.pot;
  if (W.step === 'collect') {
    const src = W.sources.find((s) => p.x > s.x0 && p.x < s.x1 && p.y > s.y - 60);
    if (src) {
      if (!src.moving) {
        ev.push({ type: 'mistake', text: 'Stagnant water: more germs and gunk. Use moving water' });
        W.pot.x = POT_HOME.x;
        W.pot.y = POT_HOME.y;
        return;
      }
      W.pot.full = true;
      W.pot.dirty = src.clear ? 0.15 : 1;
      ev.push({ type: 'sfx', name: 'whoosh', vol: 0.6 });
      ev.push({ type: 'good', text: src.clear ? 'Clear, moving water. Still treat it' : 'Silty. Pre-filter it through cloth first' });
      W.step = o.water === 'filter' ? 'prefilter' : 'stove';
      W.pot.x = o.water === 'filter' ? DIRTY.x : POT_HOME.x + 40;
      W.pot.y = o.water === 'filter' ? DIRTY.y : POT_HOME.y;
      return;
    }
    W.pot.x = POT_HOME.x;
    W.pot.y = POT_HOME.y;
    return;
  }
  if (W.step === 'stove') {
    if (Math.abs(p.x - STOVE.x) < 50 && Math.abs(p.y - (STOVE.y - 24)) < 50) {
      W.pot.onStove = true;
      W.pot.x = STOVE.x;
      W.pot.y = STOVE.y - 26;
      W.step = 'light';
      ev.push({ type: 'sfx', name: 'clunk', vol: 0.7 });
    }
  }
}

export function lightStove(W: Water, ev: Ev[]) {
  if (W.step !== 'light' && W.step !== 'boil' && W.step !== 'off') return;
  if (!W.lit) {
    W.lit = true;
    W.step = 'boil';
    ev.push({ type: 'sfx', name: 'whoosh' });
  }
}

/** 0 still, 1 tiny bubbles, 2 simmer, 3 rolling boil */
export function boilStage(W: Water, o: Opts) {
  const bp = boilPoint(o.elev);
  if (W.temp >= bp - 0.05) return 3;
  if (W.temp > bp - 8) return 2;
  if (W.temp > bp - 25) return 1;
  return 0;
}

export function startTimer(W: Water, o: Opts, ev: Ev[]) {
  if (W.step !== 'boil' || W.timer !== null) return;
  if (boilStage(W, o) < 3) {
    ev.push({ type: 'mistake', text: boilStage(W, o) === 2 ? 'That is a simmer. Wait for a rolling boil' : 'Not boiling yet' });
    return;
  }
  W.timer = 0;
  W.step = 'off';
  ev.push({ type: 'sfx', name: 'beep' });
}

export function flameOff(W: Water, o: Opts, ev: Ev[]) {
  if (!W.lit) return;
  const need = needBoil(o.elev);
  if (W.timer === null || W.timer < need - 2) {
    const got = W.timer === null ? 0 : Math.floor(W.timer);
    ev.push({
      type: 'fail',
      text: `Only ${got} s at a rolling boil. ${o.elev > 2000 ? `At ${o.elev.toLocaleString('en-US')} m (above 2,000 m / 6,500 ft) boil 3 minutes.` : 'Boil for a full minute.'}`,
    });
    return;
  }
  W.lit = false;
  W.fuelWaste = Math.max(0, W.timer - need);
  W.step = 'done';
  W.done = true;
  ev.push({ type: 'good', text: W.fuelWaste > 120 ? 'Safe, but that burned a lot of fuel' : 'Boiled long enough. Let it cool, then drink' });
}

export function dropBandana(W: Water, ev: Ev[]) {
  W.bandana.held = false;
  if (W.step !== 'prefilter') return;
  if (Math.abs(W.bandana.x - W.pot.x) < 50 && Math.abs(W.bandana.y - (W.pot.y - 30)) < 50) {
    W.pot.dirty = 0.4;
    W.step = 'pump';
    ev.push({ type: 'good', text: 'Silt strained out. Now filter it' });
    ev.push({ type: 'sfx', name: 'whoosh', vol: 0.5 });
  }
  W.bandana.x = 300;
  W.bandana.y = 214;
}

/** pump handle: drag down-and-up strokes */
export function pumpMove(W: Water, y: number) {
  const prev = W.pumpY;
  W.pumpY = Math.max(0, Math.min(1, y));
  if (W.step === 'pump' && W.pumpY > prev) W.pump = Math.min(1, W.pump + (W.pumpY - prev) * 0.13);
}

export function dropTab(W: Water, ev: Ev[]) {
  W.tab.held = false;
  if (W.step === 'tab' && Math.abs(W.tab.x - BOTTLE.x) < 34 && Math.abs(W.tab.y - (BOTTLE.y - 40)) < 60) {
    W.tab.in = true;
    W.step = 'wait';
    W.waitT = 0;
    ev.push({ type: 'sfx', name: 'drop' });
    ev.push({ type: 'info', text: 'Label: wait 30 minutes before drinking' });
    return;
  }
  W.tab.x = 330;
  W.tab.y = 300;
}
export const BOTTLE = { x: 300, y: 400 };

export function drink(W: Water, ev: Ev[]) {
  if (W.step !== 'wait') return;
  if (W.waitT < TAB_WAIT) {
    ev.push({ type: 'mistake', text: `Only ${Math.floor(W.waitT / 60)} min. Wait the full label time (30 min)` });
    return;
  }
  W.step = 'done';
  W.done = true;
  ev.push({ type: 'good', text: 'Filtered and disinfected. Drink up' });
}

export function tickWater(W: Water, o: Opts, rdt: number, ev: Ev[]) {
  const gdt = rdt * (W.step === 'wait' ? 180 : W.timer !== null ? 14 : W.speed);
  if (W.lit) {
    const bp = boilPoint(o.elev);
    W.temp = Math.min(bp, W.temp + gdt * 1.2);
    if (W.timer !== null) W.timer += gdt;
    if (W.temp >= bp) W.rollT += gdt;
    if (W.timer === null && W.rollT > 240) {
      W.rollT = -999;
      ev.push({ type: 'info', text: 'Rolling boil! Start the timer' });
    }
    if (W.timer !== null && W.timer > needBoil(o.elev) + 300) {
      W.timer = needBoil(o.elev) + 300;
      ev.push({ type: 'info', text: 'Plenty. Flame off to save fuel' });
    }
  }
  if (W.step === 'pump' && W.pump >= 1) {
    W.step = 'tab';
    ev.push({ type: 'good', text: 'Filtered. Filters can miss viruses: add a tablet' });
  }
  if (W.step === 'wait') W.waitT += gdt;
}

// ================================================================== COLD
export type GearId = 'cottonTee' | 'synthBase' | 'merino' | 'cottonHoodie' | 'fleece' | 'puffy' | 'shell' | 'beanie' | 'gloves';
export type Slot = 'base' | 'mid' | 'shell' | 'hat' | 'hands';
export type Gear = { id: GearId; name: string; slot: Slot; ins: number; wetLoss: number; wicks: boolean; water?: boolean; wind?: boolean; color: string };

export const GEAR: Record<GearId, Gear> = {
  cottonTee: { id: 'cottonTee', name: 'Cotton tee', slot: 'base', ins: 0.4, wetLoss: 0.85, wicks: false, color: '#D8D2C4' },
  synthBase: { id: 'synthBase', name: 'Synthetic base', slot: 'base', ins: 0.5, wetLoss: 0.3, wicks: true, color: '#4FB3E8' },
  merino: { id: 'merino', name: 'Merino base', slot: 'base', ins: 0.6, wetLoss: 0.25, wicks: true, color: '#7A8CA0' },
  cottonHoodie: { id: 'cottonHoodie', name: 'Cotton hoodie', slot: 'mid', ins: 0.9, wetLoss: 0.85, wicks: false, color: '#8A8F98' },
  fleece: { id: 'fleece', name: 'Fleece', slot: 'mid', ins: 1.1, wetLoss: 0.3, wicks: true, color: '#E2683C' },
  puffy: { id: 'puffy', name: 'Down puffy', slot: 'mid', ins: 1.9, wetLoss: 0.75, wicks: false, color: '#E8C14A' },
  shell: { id: 'shell', name: 'Rain shell', slot: 'shell', ins: 0.3, wetLoss: 0, wicks: false, water: true, wind: true, color: '#3FA56B' },
  beanie: { id: 'beanie', name: 'Beanie', slot: 'hat', ins: 0.3, wetLoss: 0.3, wicks: true, color: '#C4473D' },
  gloves: { id: 'gloves', name: 'Gloves', slot: 'hands', ins: 0.2, wetLoss: 0.3, wicks: true, color: '#3A3F46' },
};
export const TRAY: GearId[] = ['cottonTee', 'synthBase', 'merino', 'cottonHoodie', 'fleece', 'puffy', 'shell', 'beanie', 'gloves'];

export type Seg = { label: string; temp: number; wind: boolean; rain: boolean; climb: boolean; dur: number };
export const SEGS: Record<Opts['cold'], Seg[]> = {
  base: [
    { label: 'Climbing the trail', temp: 9, wind: false, rain: false, climb: true, dur: 13 },
    { label: 'Windy ridge break', temp: 2, wind: true, rain: false, climb: false, dur: 13 },
    { label: 'Rain moves in', temp: 5, wind: false, rain: true, climb: true, dur: 13 },
  ],
  rain: [
    { label: 'Climbing in drizzle', temp: 7, wind: false, rain: true, climb: true, dur: 12 },
    { label: 'Lunch stop, wind and rain', temp: 3, wind: true, rain: true, climb: false, dur: 13 },
    { label: 'Steep climb, rain stops', temp: 8, wind: false, rain: false, climb: true, dur: 12 },
    { label: 'Sleet on the pass', temp: 0, wind: true, rain: true, climb: false, dur: 12 },
  ],
};

export type CareId = 'tent' | 'dry' | 'bag' | 'drink' | 'flask' | 'hike';
export const CARE: { id: CareId; name: string; good: boolean }[] = [
  { id: 'tent', name: 'Shelter', good: true },
  { id: 'dry', name: 'Dry clothes', good: true },
  { id: 'bag', name: 'Pad + bag', good: true },
  { id: 'drink', name: 'Warm sweet drink', good: true },
  { id: 'flask', name: 'Whiskey', good: false },
  { id: 'hike', name: 'Hike faster', good: false },
];

export type Cold = {
  stage: 'dress' | 'signs' | 'care' | 'done';
  seg: number;
  segT: number;
  worn: Partial<Record<Slot, GearId>>;
  warmth: number;
  wet: number;
  comfort: number;
  total: number;
  held: { id: GearId | CareId; x: number; y: number; from: 'tray' | 'body' } | null;
  hints: Record<string, number>;
  signs: { shiver: boolean; mumble: boolean; fumble: boolean };
  care: Partial<Record<CareId, boolean>>;
  t: number;
  done: boolean;
};

export function freshCold(o: Opts): Cold {
  return {
    stage: 'dress',
    seg: 0,
    segT: 0,
    worn: o.cold === 'rain' ? { base: 'cottonTee' } : { base: 'cottonTee', mid: 'cottonHoodie' },
    warmth: 55,
    wet: 0,
    comfort: 0,
    total: 0,
    held: null,
    hints: {},
    signs: { shiver: false, mumble: false, fumble: false },
    care: {},
    t: 0,
    done: false,
  };
}

/** effective insulation (clo-ish) of what is worn right now */
export function insulation(C: Cold, seg: Seg) {
  let ins = 0;
  const hasShell = C.worn.shell === 'shell';
  for (const s of Object.keys(C.worn) as Slot[]) {
    const g = GEAR[C.worn[s] as GearId];
    if (!g) continue;
    ins += g.ins * (1 - g.wetLoss * (C.wet / 100));
  }
  if (seg.wind && !hasShell) ins *= 0.55;
  return ins;
}
export const needed = (seg: Seg) => (18 - seg.temp) / (seg.climb ? 16 : 7);

export function wear(C: Cold, id: GearId, ev: Ev[]) {
  const g = GEAR[id];
  const prev = C.worn[g.slot];
  C.worn[g.slot] = id;
  ev.push({ type: 'sfx', name: 'drop', vol: 0.6 });
  if (prev === id) return;
  if (g.id === 'cottonTee' || g.id === 'cottonHoodie') ev.push({ type: 'info', text: 'Cotton soaks up sweat and rain and stays cold' });
}
export function strip(C: Cold, slot: Slot) {
  delete C.worn[slot];
}

export function tickCold(C: Cold, o: Opts, rdt: number, ev: Ev[]) {
  C.t += rdt;
  if (C.stage !== 'dress') return;
  const segs = SEGS[o.cold];
  const seg = segs[C.seg];
  const I = insulation(C, seg);
  const N = needed(seg);
  const b = I - N;
  // warmth relaxes toward the level the heat balance can hold
  const goal = Math.max(0, Math.min(100, 55 + b * 40));
  C.warmth += (goal - C.warmth) * Math.min(1, 0.35 * rdt);
  // sweat: overdressed while working
  const base = C.worn.base ? GEAR[C.worn.base] : null;
  if (C.warmth > 68 && seg.climb) C.wet += (C.warmth - 68) * 0.55 * rdt * (base?.wicks ? 0.6 : 1);
  // rain soaks through anything but a shell
  if (seg.rain && C.worn.shell !== 'shell') C.wet += 9 * rdt;
  // drying: wicking layers dry fast, cotton barely
  const dry = base?.wicks ? 3 : 0.6;
  if (!(seg.rain && C.worn.shell !== 'shell') && C.warmth <= 68) C.wet -= dry * rdt;
  C.wet = Math.max(0, Math.min(100, C.wet));
  // score
  C.total += rdt;
  if (C.warmth >= 38 && C.warmth <= 72) C.comfort += rdt;
  // coaching (each once in a while)
  const say = (k: string, text: string, bad = false) => {
    if ((C.hints[k] ?? -99) > C.t - 7) return;
    C.hints[k] = C.t;
    ev.push({ type: bad ? 'mistake' : 'info', text });
  };
  if (C.warmth > 74 && seg.climb) say('hot', 'Sweating hard. Shed a layer before you soak');
  if (C.warmth < 32) say('cold', seg.wind && C.worn.shell !== 'shell' ? 'Wind cuts through. Shell on' : 'Getting cold. Add insulation');
  if (seg.rain && C.worn.shell !== 'shell' && C.wet > 25) say('rain', 'Getting soaked. Rain shell on', true);
  if (C.wet > 35 && (C.worn.base === 'cottonTee' || C.worn.mid === 'cottonHoodie')) say('cotton', 'Wet cotton steals heat. Swap it', true);
  if (C.wet > 30 && C.worn.mid === 'puffy' && C.worn.shell !== 'shell') say('down', 'Wet down goes flat. Keep it under the shell');
  if (C.warmth <= 6) {
    ev.push({ type: 'fail', text: 'Core temperature dropping: your hiker is hypothermic. Dry wicking base, insulation, shell.' });
    return;
  }
  C.segT += rdt;
  if (C.segT >= seg.dur) {
    C.seg++;
    C.segT = 0;
    if (C.seg >= segs.length) {
      C.stage = 'signs';
      ev.push({ type: 'info', text: 'Your partner is acting strange. Spot the signs' });
    } else ev.push({ type: 'info', text: `${segs[C.seg].label}: ${segs[C.seg].temp}°C` });
    ev.push({ type: 'sfx', name: 'step' });
  }
}

export function tapSign(C: Cold, k: keyof Cold['signs'], ev: Ev[]) {
  if (C.stage !== 'signs' || C.signs[k]) return;
  C.signs[k] = true;
  ev.push({ type: 'sfx', name: 'correct', vol: 0.7 });
  const names = { shiver: 'Uncontrolled shivering', mumble: 'Slurred mumbling', fumble: 'Fumbling, dropping things' };
  ev.push({ type: 'good', text: names[k] });
  if (C.signs.shiver && C.signs.mumble && C.signs.fumble) {
    C.stage = 'care';
    ev.push({ type: 'info', text: 'The umbles: hypothermia. Treat it now' });
  }
}

export function giveCare(C: Cold, id: CareId, ev: Ev[]) {
  if (C.stage !== 'care' || C.care[id]) return;
  if (id === 'flask') {
    ev.push({ type: 'mistake', text: 'Alcohol widens blood vessels and speeds heat loss' });
    return;
  }
  if (id === 'hike') {
    ev.push({ type: 'mistake', text: 'Pushing on wet and stumbling makes it worse. Stop and warm them' });
    return;
  }
  if (id !== 'tent' && !C.care.tent) {
    ev.push({ type: 'mistake', text: 'Out of the wind and rain first' });
    return;
  }
  C.care[id] = true;
  ev.push({ type: 'sfx', name: 'correct', vol: 0.7 });
  const txt: Record<string, string> = { tent: 'Out of the wind and rain', dry: 'Wet clothes off, dry layers on', bag: 'Insulated from the cold ground', drink: 'Warm, sweet drink: fuel for heat' };
  ev.push({ type: 'good', text: txt[id] });
  if (C.care.tent && C.care.dry && C.care.bag && C.care.drink) {
    C.stage = 'done';
    C.done = true;
  }
}

// ================================================================== GAME
export type Sim = {
  o: Opts;
  phase: number;
  L: Lightning;
  W: Water;
  C: Cold;
  rt: number;
  mistakes: number;
  ev: Ev[];
  between: number;
  done: boolean;
};

export function freshSim(o: Opts): Sim {
  return { o, phase: 0, L: freshLightning(o), W: freshWater(o), C: freshCold(o), rt: 0, mistakes: 0, ev: [], between: 0, done: false };
}
export const curPhase = (s: Sim): PhaseId => s.o.phases[Math.min(s.phase, s.o.phases.length - 1)];

export function tickSim(s: Sim, rdt: number) {
  s.rt += rdt;
  if (s.done) return;
  if (s.between > 0) {
    s.between -= rdt;
    if (s.between <= 0) {
      s.phase++;
      s.ev.push({ type: 'phase', i: s.phase });
    }
    return;
  }
  const ph = curPhase(s);
  if (ph === 'lightning') tickLightning(s.L, s.o, rdt, s.ev);
  else if (ph === 'water') tickWater(s.W, s.o, rdt, s.ev);
  else tickCold(s.C, s.o, rdt, s.ev);
  const finished = ph === 'lightning' ? s.L.done : ph === 'water' ? s.W.done : s.C.done;
  if (finished) {
    if (s.phase + 1 >= s.o.phases.length) {
      s.done = true;
      s.ev.push({ type: 'won' });
    } else s.between = 1.6;
  }
}

export function finalScore(s: Sim) {
  let score = 100 - s.mistakes * 9;
  if (s.o.phases.includes('cold') && s.C.total > 0) score -= Math.round((1 - s.C.comfort / s.C.total) * 30);
  if (s.o.phases.includes('water') && s.W.fuelWaste > 120) score -= 5;
  score = Math.max(10, Math.min(100, score));
  const stars = score >= 85 ? 3 : score >= 62 ? 2 : 1;
  return { score, stars };
}
