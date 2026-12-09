import { Track } from '../shared/path';
import { clamp, type Pt } from '../shared/scene';
import type { SfxName } from '@/src/audio/sfx';
import type { FlareVariant, FoodId, ItemSpec } from './variants';

export const VBW = 400;
export const VBH = 640;
/** grate rectangle (top view, 3/4) */
export const GRATE = { x0: 50, x1: 350, y0: 212, y1: 334 };
export const HOT_X = 200;
/** lid: hinge at the back, rim y goes from OPEN_Y (standing up) to SHUT_Y (closed) */
export const HINGE_Y = 206;
export const OPEN_Y = 94;
export const SHUT_Y = 336;
/** vent lever / gas knob on the bowl front */
export const VENT = { x0: 166, x1: 234, y: 380 };
export const KNOB = { x: 200, y: 378, r: 17 };
/** grease drawer under the bowl; slides right over the bin */
export const TRAY = { x: 200, y: 422, w: 96, h: 16, out: 140, pour: 112 };
export const BIN = { x: 326, y: 440, w: 62, h: 44 };
export const BOARD = { x: 10, y: 498, w: 272, h: 132 };
export const PLATE = { x: 342, y: 566, r: 50 };
export const TOOL_Y = 72;

export type ToolId = 'knife' | 'wire' | 'brush' | 'towel' | 'water';
export type Stage = 'trim' | 'grates' | 'tray' | 'oil' | 'dry' | 'cook' | 'won';

export type Item = {
  food: FoodId;
  x: number;
  y: number;
  home: Pt;
  where: 'board' | 'grate' | 'plate';
  cook: number;
  char: number;
  burnt: boolean;
  over: boolean;
  fat: number;
  trim: boolean;
  cut: boolean[];
  /** 0..1 fat piece falling away after the trim */
  cutAnim: number;
  oil: number;
  wet: number;
  nextFlare: number;
  tw: { fx: number; fy: number; tx: number; ty: number; t: number; to: Item['where'] } | null;
  exposure: number;
};

export type Flare = { x: number; y: number; k: number; seed: number; fed: boolean };
export type Puff = { x: number; y: number; vx: number; vy: number; life: number; max: number; kind: 'smoke' | 'steam' | 'ash' | 'dark' | 'spray' | 'grease' };
export type Tool = { id: ToolId; rest: Pt; x: number; y: number; held: boolean; home: number };

export type Held =
  | { kind: 'item'; i: number; dx: number; dy: number; from: Pt; fromWhere: Item['where'] }
  | { kind: 'tool'; id: ToolId; dx: number; dy: number; warned: boolean; last: Pt; scrub: number }
  | { kind: 'lid'; dy: number }
  | { kind: 'vent'; dx: number }
  | { kind: 'knob'; last: number }
  | { kind: 'tray'; dx: number }
  | null;

export type Ev =
  | { type: 'sfx'; name: SfxName; vol?: number }
  | { type: 'mistake'; text: string }
  | { type: 'fail'; text: string }
  | { type: 'info'; text: string }
  | { type: 'good'; text: string }
  | { type: 'advance'; stage: Stage };

export type Sim = {
  v: FlareVariant | undefined;
  t: number;
  stages: Stage[];
  stage: Stage;
  items: Item[];
  sc: number;
  flares: Flare[];
  puffs: Puff[];
  tools: Tool[];
  held: Held;
  mistakes: number;
  /** lid 0 open .. 1 shut; lidGo = settle direction after release */
  lid: number;
  lidGo: number;
  /** air: vent opening or burner knob 0..1 */
  air: number;
  heat: number;
  tray: { dx: number; grease: number; emptied: boolean; tilt: number };
  grime: number[];
  cookT: number;
  gf: number;
  gfState: 'none' | 'burning' | 'out';
  gfNext: number[];
  gfClosed: boolean;
  gfOpenT: number;
  gfWarned: boolean;
  gust: number;
  gustT: number;
  spray: number;
  ev: Ev[];
  seen: Record<string, boolean>;
  rnd: number;
  sizzle: number;
};

export const FAT: Record<FoodId, number> = { chop: 1, patty: 0.85, thigh: 0.95, sausage: 0.75 };
/** item half-size before scale */
export const RX = 30;
export const RY = 20;

/** knife line + fat region (local coords, before scale), per trimmable food */
export const CUT: Record<'chop' | 'thigh', { line: Pt[]; fat: Pt[]; away: Pt }> = {
  chop: {
    line: [
      { x: -27, y: -5 },
      { x: -14, y: -11 },
      { x: 0, y: -13 },
      { x: 14, y: -11 },
      { x: 27, y: -5 },
    ],
    fat: [
      { x: -27, y: -5 },
      { x: -14, y: -11 },
      { x: 0, y: -13 },
      { x: 14, y: -11 },
      { x: 27, y: -5 },
      { x: 30, y: -12 },
      { x: 16, y: -21 },
      { x: 0, y: -23 },
      { x: -16, y: -21 },
      { x: -30, y: -12 },
    ],
    away: { x: 0, y: -1 },
  },
  thigh: {
    line: [
      { x: 18, y: -16 },
      { x: 21, y: -5 },
      { x: 21, y: 6 },
      { x: 18, y: 16 },
    ],
    fat: [
      { x: 18, y: -16 },
      { x: 21, y: -5 },
      { x: 21, y: 6 },
      { x: 18, y: 16 },
      { x: 30, y: 19 },
      { x: 38, y: 8 },
      { x: 37, y: -6 },
      { x: 30, y: -18 },
    ],
    away: { x: 1, y: 0 },
  },
};
const CUT_BINS = 8;
const COOK_DONE = 1;
const COOK_OVER = 1.75;
const GREASE_FAIL = 11;

export const toolsFor = (v: FlareVariant | undefined): ToolId[] => {
  const ids: ToolId[] = ['knife'];
  if (v?.grates) ids.push('wire');
  if (v?.marinade) ids.push('towel');
  ids.push('brush', 'water');
  return ids;
};

export function stagesFor(v: FlareVariant | undefined): Stage[] {
  const s: Stage[] = ['trim'];
  if (v?.grates) s.push('grates');
  s.push('tray', v?.marinade ? 'dry' : 'oil', 'cook');
  return s;
}

const BASE_ITEMS: ItemSpec[] = [{ food: 'chop', trim: true }, { food: 'patty' }, { food: 'thigh' }];

export function boardSlot(i: number, n: number): Pt {
  if (n <= 3) return { x: BOARD.x + (BOARD.w * (i + 0.5)) / n, y: BOARD.y + 66 };
  const cols = Math.ceil(n / 2);
  const c = i % cols;
  const r = Math.floor(i / cols);
  return { x: BOARD.x + (BOARD.w * (c + 0.5)) / cols, y: BOARD.y + 34 + r * 66 };
}

export function freshSim(v: FlareVariant | undefined): Sim {
  const specs = v?.items ?? BASE_ITEMS;
  const items: Item[] = specs.map((sp, i) => {
    const h = boardSlot(i, specs.length);
    return {
      food: sp.food,
      x: h.x,
      y: h.y,
      home: h,
      where: 'board',
      cook: 0,
      char: 0,
      burnt: false,
      over: false,
      fat: FAT[sp.food] * (sp.trim ? 1.5 : 1),
      trim: !!sp.trim,
      cut: Array.from({ length: CUT_BINS }, () => false),
      cutAnim: 0,
      oil: 0,
      wet: v?.marinade ? 1 : 0,
      nextFlare: 2.6 + i * 1.9,
      tw: null,
      exposure: 0,
    };
  });
  const ids = toolsFor(v);
  const xs = ids.length === 3 ? [40, 108, 356] : [36, 100, 292, 356];
  const tools: Tool[] = ids.map((id, i) => ({ id, rest: { x: xs[i], y: TOOL_Y }, x: xs[i], y: TOOL_Y, held: false, home: 1 }));
  const stages = stagesFor(v);
  return {
    v,
    t: 0,
    stages,
    stage: stages[0],
    items,
    sc: v?.scale ?? 1.15,
    flares: [],
    puffs: [],
    tools,
    held: null,
    mistakes: 0,
    lid: 0,
    lidGo: 0,
    air: 1,
    heat: 1,
    tray: { dx: 0, grease: v?.tray ?? 1, emptied: false, tilt: 0 },
    grime: Array.from({ length: 12 }, (_, i) => (v?.grates ? 0.75 + 0.25 * ((i * 7) % 5) / 4 : 0)),
    cookT: 0,
    gf: 0,
    gfState: 'none',
    gfNext: (v?.greaseAt ?? [13]).slice(),
    gfClosed: false,
    gfOpenT: 0,
    gfWarned: false,
    gust: 0,
    gustT: 6,
    spray: 0,
    ev: [],
    seen: {},
    rnd: 12345,
    sizzle: 0,
  };
}

function rand(s: Sim) {
  s.rnd = (s.rnd * 16807) % 2147483647;
  return (s.rnd - 1) / 2147483646;
}

const sfx = (s: Sim, name: SfxName, vol?: number) => s.ev.push({ type: 'sfx', name, vol });
const mistake = (s: Sim, text: string) => {
  s.mistakes += 1;
  s.ev.push({ type: 'mistake', text });
};
const info = (s: Sim, text: string, key?: string) => {
  if (key) {
    if (s.seen[key]) return;
    s.seen[key] = true;
  }
  s.ev.push({ type: 'info', text });
};

export const hasLid = (s: Sim) => !s.v?.noLid;
export const lidShut = (s: Sim) => hasLid(s) && s.lid > 0.85;
export const lidOpen = (s: Sim) => !hasLid(s) || s.lid < 0.3;
export const rimY = (a: number) => OPEN_Y + (SHUT_Y - OPEN_Y) * a;

/** heat reaching the grate at x (1 over the coals, low on the cool side) */
export function zoneHeat(x: number) {
  const k = clamp((x - (HOT_X - 14)) / 28, 0, 1);
  const e = k * k * (3 - 2 * k);
  return 1 - 0.72 * e;
}
export const onGrate = (p: Pt) => p.x >= GRATE.x0 && p.x <= GRATE.x1 && p.y >= GRATE.y0 && p.y <= GRATE.y1;
const onBoard = (p: Pt) => p.x >= BOARD.x && p.x <= BOARD.x + BOARD.w && p.y >= BOARD.y && p.y <= BOARD.y + BOARD.h;
const onPlate = (p: Pt) => Math.hypot(p.x - PLATE.x, p.y - PLATE.y) <= PLATE.r + 6;

export function itemHit(s: Sim, it: Item, p: Pt, pad = 8) {
  const dx = (p.x - it.x) / (RX * s.sc + pad);
  const dy = (p.y - it.y) / (RY * s.sc + pad + 4);
  return dx * dx + dy * dy <= 1;
}

/** world points of an item's knife line */
export function cutLine(s: Sim, it: Item): Pt[] {
  const c = CUT[it.food === 'thigh' ? 'thigh' : 'chop'];
  return c.line.map((p) => ({ x: it.x + p.x * s.sc, y: it.y + p.y * s.sc }));
}
export const needsTrim = (it: Item) => it.trim && it.cut.some((c) => !c);
const greaseLeft = (s: Sim) => s.tray.grease > 0.001;
export const grimeBin = (p: Pt) => {
  const c = clamp(Math.floor(((p.x - GRATE.x0) / (GRATE.x1 - GRATE.x0)) * 6), 0, 5);
  const r = clamp(Math.floor(((p.y - GRATE.y0) / (GRATE.y1 - GRATE.y0)) * 2), 0, 1);
  return r * 6 + c;
};

function advance(s: Sim) {
  const i = s.stages.indexOf(s.stage);
  const next = s.stages[i + 1] ?? 'won';
  s.stage = next;
  s.ev.push({ type: 'advance', stage: next });
}

function stageDone(s: Sim) {
  switch (s.stage) {
    case 'trim':
      return s.items.every((it) => !needsTrim(it));
    case 'grates':
      return s.grime.every((g) => g <= 0.04);
    case 'tray':
      return s.tray.emptied && s.tray.dx < 6;
    case 'oil':
      return s.items.every((it) => it.oil >= 1);
    case 'dry':
      return s.items.every((it) => it.wet <= 0);
    case 'cook':
      // all food plated and no fire burning (a grease fire still pending never gets its fuel)
      return s.items.every((it) => it.where === 'plate' && !it.tw) && s.gfState !== 'burning';
    default:
      return false;
  }
}

/** the tool the current stage is about */
export function stageTool(s: Sim): ToolId | null {
  if (s.stage === 'trim') return 'knife';
  if (s.stage === 'grates') return 'wire';
  if (s.stage === 'oil') return 'brush';
  if (s.stage === 'dry') return 'towel';
  return null;
}

function addPuff(s: Sim, x: number, y: number, kind: Puff['kind'], vx = 0, vy = -30, max = 1.4) {
  if (s.puffs.length > 90) s.puffs.shift();
  s.puffs.push({ x, y, vx, vy, life: max, max, kind });
}

function spawnFlare(s: Sim, x: number, y: number, k: number) {
  const near = s.flares.find((f) => Math.hypot(f.x - x, f.y - y) < 22);
  if (near) {
    near.k = Math.max(near.k, k);
    return;
  }
  s.flares.push({ x, y, k, seed: rand(s) * 10, fed: true });
}

// ---------- gestures ----------

export function grab(s: Sim, p: Pt): boolean {
  if (s.stage === 'won') return false;
  // tools in the top strip (or wherever they are, while returning home)
  let idle: Tool | null = null;
  for (const tl of s.tools) {
    if (Math.hypot(p.x - (tl.x + 4), p.y - (tl.y - 24)) > 30) continue;
    const active = tl.id === 'water' ? s.stage === 'cook' : tl.id === stageTool(s) || (tl.id === 'brush' && s.stage === 'dry');
    if (!active) {
      idle = tl;
      continue;
    }
    tl.held = true;
    s.held = { kind: 'tool', id: tl.id, dx: tl.x - p.x, dy: tl.y - p.y, warned: false, last: p, scrub: 0 };
    sfx(s, 'pickup', 0.5);
    return true;
  }
  if (grabScene(s, p)) return true;
  if (idle) info(s, idle.id === 'water' ? 'Not now' : 'Not that tool yet');
  return false;
}

function grabScene(s: Sim, p: Pt): boolean {
  if (s.stage === 'tray') {
    const tx = TRAY.x + s.tray.dx;
    if (Math.abs(p.x - tx) <= TRAY.w / 2 + 16 && Math.abs(p.y - TRAY.y) <= 24) {
      s.held = { kind: 'tray', dx: tx - p.x };
      sfx(s, 'creak', 0.4);
      return true;
    }
    return false;
  }
  if (s.stage !== 'cook') {
    if (s.items.some((it) => itemHit(s, it, p))) info(s, s.stage === 'trim' ? 'Use the knife' : 'Use the tool');
    return false;
  }
  const lidIsShut = hasLid(s) && s.lid > 0.5;
  // closed (or closing) lid sits over everything on the grate
  if (hasLid(s) && lidIsShut) {
    const ry = rimY(s.lid);
    if (p.x > 36 && p.x < 364 && p.y > 130 && p.y < ry + 18) {
      s.held = { kind: 'lid', dy: ry - p.y };
      s.lidGo = 0;
      sfx(s, 'creak', 0.45);
      return true;
    }
  }
  // food (topmost first)
  for (let i = s.items.length - 1; i >= 0; i--) {
    const it = s.items[i];
    if (it.where === 'plate' || it.tw) continue;
    if (it.where === 'grate' && hasLid(s) && s.lid > 0.3) continue;
    if (!itemHit(s, it, p)) continue;
    s.held = { kind: 'item', i, dx: it.x - p.x, dy: it.y - p.y, from: { x: it.x, y: it.y }, fromWhere: it.where };
    // lifted items go on top
    s.items.splice(i, 1);
    s.items.push(it);
    s.held.i = s.items.length - 1;
    if (it.where === 'grate') it.where = 'board';
    sfx(s, 'pickup', 0.5);
    return true;
  }
  // open lid: grab anywhere on the raised hood or its handle
  if (hasLid(s) && !lidIsShut) {
    const ry = rimY(s.lid);
    if (p.x > 40 && p.x < 360 && p.y > ry - 26 && p.y < Math.max(ry + 26, HINGE_Y - 4)) {
      s.held = { kind: 'lid', dy: ry - p.y };
      s.lidGo = 0;
      sfx(s, 'creak', 0.45);
      return true;
    }
  }
  if (s.v?.gas) {
    if (Math.hypot(p.x - KNOB.x, p.y - KNOB.y) < 30) {
      s.held = { kind: 'knob', last: Math.atan2(p.y - KNOB.y, p.x - KNOB.x) };
      sfx(s, 'tap', 0.4);
      return true;
    }
  } else {
    const kx = VENT.x0 + (VENT.x1 - VENT.x0) * s.air;
    if (Math.hypot(p.x - kx, p.y - VENT.y) < 26 || (Math.abs(p.y - VENT.y) < 14 && p.x > VENT.x0 - 10 && p.x < VENT.x1 + 10)) {
      s.held = { kind: 'vent', dx: kx - p.x };
      sfx(s, 'tap', 0.4);
      return true;
    }
  }
  return false;
}

function separate(s: Sim, it: Item) {
  // the held piece slides around the others instead of stacking on them
  for (let k = 0; k < 3; k++) {
    for (const o of s.items) {
      if (o === it || o.where === 'plate' || o.tw) continue;
      const dx = it.x - o.x;
      const dy = (it.y - o.y) * 1.45;
      const d = Math.hypot(dx, dy);
      const min = RX * s.sc * 1.75;
      if (d >= min || d < 0.001) continue;
      const push = (min - d) / d;
      it.x += dx * push;
      it.y += (dy * push) / 1.45;
    }
  }
}

export function drag(s: Sim, p: Pt) {
  const h = s.held;
  if (!h) return;
  if (h.kind === 'item') {
    const it = s.items[h.i];
    it.x = clamp(p.x + h.dx, 10, VBW - 10);
    it.y = clamp(p.y + h.dy, 120, VBH - 10);
    separate(s, it);
    return;
  }
  if (h.kind === 'lid') {
    const before = s.lid;
    s.lid = clamp((p.y + h.dy - OPEN_Y) / (SHUT_Y - OPEN_Y), 0, 1);
    if (before < 0.97 && s.lid >= 0.97) sfx(s, 'clunk', 0.6);
    return;
  }
  if (h.kind === 'vent') {
    const before = s.air;
    s.air = clamp((p.x + h.dx - VENT.x0) / (VENT.x1 - VENT.x0), 0, 1);
    if (Math.floor(before * 6) !== Math.floor(s.air * 6)) sfx(s, 'ratchet', 0.35);
    return;
  }
  if (h.kind === 'knob') {
    if (Math.hypot(p.x - KNOB.x, p.y - KNOB.y) < 8) return;
    const a = Math.atan2(p.y - KNOB.y, p.x - KNOB.x);
    let d = a - h.last;
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    h.last = a;
    const before = s.air;
    s.air = clamp(s.air + d / (Math.PI * 1.4), 0, 1);
    if (Math.floor(before * 5) !== Math.floor(s.air * 5)) sfx(s, 'crank', 0.35);
    return;
  }
  if (h.kind === 'tray') {
    const before = s.tray.dx;
    s.tray.dx = clamp(p.x + h.dx - TRAY.x, 0, TRAY.out);
    if (s.tray.emptied && before >= 6 && s.tray.dx < 6) sfx(s, 'thud', 0.6);
    return;
  }
  if (h.kind === 'tool') {
    const tl = s.tools.find((x) => x.id === h.id)!;
    const tip = { x: clamp(p.x + h.dx, 6, VBW - 6), y: clamp(p.y + h.dy, 6, VBH - 6) };
    const moved = Math.hypot(tip.x - tl.x, tip.y - tl.y);
    h.scrub = onGrate(tip) ? h.scrub + Math.abs(tip.x - tl.x) : 0;
    tl.x = tip.x;
    tl.y = tip.y;
    toolWork(s, h, tl, moved);
    h.last = p;
  }
}

function toolWork(s: Sim, h: Extract<Held, { kind: 'tool' }>, tl: Tool, moved: number) {
  const tip = { x: tl.x, y: tl.y };
  if (h.id === 'knife') {
    for (const it of s.items) {
      if (!needsTrim(it)) continue;
      const line = cutLine(s, it);
      const tr = new Track(line);
      const pr = tr.project(tip);
      if (pr.d < 12 * Math.max(0.85, s.sc)) {
        const b = clamp(Math.floor((pr.s / tr.len) * CUT_BINS), 0, CUT_BINS - 1);
        if (!it.cut[b]) {
          it.cut[b] = true;
          sfx(s, 'tap', 0.35);
          if (it.cut.every((c) => c)) {
            sfx(s, 'snap', 0.7);
            it.fat = FAT[it.food] * 0.5;
            s.ev.push({ type: 'good', text: it.food === 'thigh' ? 'Flap off' : 'Fat cap off' });
          }
        }
        continue;
      }
      // blade past the line into the meat
      const c = CUT[it.food === 'thigh' ? 'thigh' : 'chop'];
      const q = tr.at(pr.s);
      const side = (tip.x - q.x) * c.away.x + (tip.y - q.y) * c.away.y;
      const lx = (tip.x - it.x) / s.sc;
      const ly = (tip.y - it.y) / s.sc;
      const inside = (lx / (RX + 2)) ** 2 + (ly / (RY + 2)) ** 2 < 1;
      if (inside && side < 0 && pr.d > 13 && !h.warned) {
        h.warned = true;
        mistake(s, 'Too deep! Just the fat');
      }
    }
    return;
  }
  if (h.id === 'wire') {
    if (s.stage !== 'grates' || !onGrate(tip)) return;
    const b = grimeBin(tip);
    const before = s.grime[b];
    s.grime[b] = Math.max(0, s.grime[b] - moved / 70);
    if (before > 0.04 && moved > 2 && Math.floor(before * 8) !== Math.floor(s.grime[b] * 8)) {
      sfx(s, 'ratchet', 0.3);
      if (rand(s) < 0.5) addPuff(s, tip.x, tip.y, 'ash', (rand(s) - 0.5) * 30, -20, 0.8);
    }
    return;
  }
  if (h.id === 'brush' || h.id === 'towel') {
    if (onGrate(tip)) {
      // passing over is fine; brushing strokes on the bars is not
      if (h.id === 'brush' && !h.warned && h.scrub > 70) {
        h.warned = true;
        mistake(s, 'Oil the food, not the grate!');
        if (zoneHeat(tip.x) > 0.6) {
          spawnFlare(s, tip.x, tip.y, 0.75);
          s.flares[s.flares.length - 1].fed = false;
          sfx(s, 'whoosh', 0.6);
        }
      }
      return;
    }
    for (const it of s.items) {
      if (it.where !== 'board' || !itemHit(s, it, tip, 2)) continue;
      if (h.id === 'brush') {
        if (it.wet > 0.05) {
          if (!h.warned) {
            h.warned = true;
            mistake(s, 'Pat it dry first!');
          }
          continue;
        }
        if (s.stage !== 'oil') continue;
        const before = it.oil;
        it.oil = Math.min(1, it.oil + moved / 150);
        if (before < 1 && it.oil >= 1) sfx(s, 'drop', 0.35);
        else if (Math.floor(before * 5) !== Math.floor(it.oil * 5)) sfx(s, 'tap', 0.2);
      } else {
        const before = it.wet;
        it.wet = Math.max(0, it.wet - moved / 150);
        if (before > 0 && it.wet <= 0) sfx(s, 'drop', 0.35);
        else if (Math.floor(before * 5) !== Math.floor(it.wet * 5)) sfx(s, 'tap', 0.2);
      }
    }
    return;
  }
  if (h.id === 'water') {
    if (!onGrate({ x: tip.x, y: tip.y + 10 }) && !(hasLid(s) && s.lid > 0.5 && tip.y > 140 && tip.y < SHUT_Y)) return;
    if (h.warned) return;
    h.warned = true;
    s.spray = 0.6;
    sfx(s, 'whoosh', 0.9);
    sfx(s, 'sizzle', 0.8);
    for (let k = 0; k < 14; k++) addPuff(s, tip.x + (rand(s) - 0.5) * 60, GRATE.y0 + 40 + rand(s) * 60, k % 3 === 0 ? 'ash' : 'steam', (rand(s) - 0.5) * 80, -40 - rand(s) * 60, 1.6);
    if (s.gfState === 'burning' && !lidShut(s)) {
      s.gf = 1.5;
      s.ev.push({ type: 'fail', text: 'Water on a grease fire throws burning fat everywhere' });
      return;
    }
    // grease spatters: flames jump
    for (const f of s.flares) f.k = Math.min(1.5, f.k + 0.6);
    for (const it of s.items) if (it.where === 'grate' && zoneHeat(it.x) > 0.6) spawnFlare(s, it.x, it.y + 4, 0.9);
    mistake(s, 'Water! Steam & ash blow-up');
  }
}

export function release(s: Sim) {
  const h = s.held;
  s.held = null;
  if (!h) return;
  if (h.kind === 'lid') {
    s.lidGo = s.lid >= 0.5 ? 1 : -1;
    return;
  }
  if (h.kind === 'tool') {
    const tl = s.tools.find((x) => x.id === h.id)!;
    tl.held = false;
    tl.home = 0;
    sfx(s, 'drop', 0.25);
    return;
  }
  if (h.kind !== 'item') return;
  const it = s.items[h.i];
  const back = (text?: string, bad?: boolean) => {
    if (text) {
      if (bad) mistake(s, text);
      else info(s, text);
    }
    it.tw = { fx: it.x, fy: it.y, tx: h.from.x, ty: h.from.y, t: 0, to: h.fromWhere };
  };
  const p = { x: it.x, y: it.y };
  if (onGrate(p)) {
    if (!lidOpen(s)) return back('Lid is down');
    it.where = 'grate';
    sfx(s, zoneHeat(it.x) > 0.6 ? 'sizzle' : 'drop', 0.5);
    return;
  }
  if (onPlate(p)) {
    if (it.cook < COOK_DONE) {
      if (it.food === 'thigh' || it.food === 'sausage') return back(it.food === 'thigh' ? 'Raw chicken! Cook it through' : 'Raw pork! Keep cooking', true);
      return back('Not done yet');
    }
    const d = Math.hypot(p.x - PLATE.x, p.y - PLATE.y);
    const lim = PLATE.r - 18;
    const tx = d > lim ? PLATE.x + ((p.x - PLATE.x) / d) * lim : p.x;
    const ty = d > lim ? PLATE.y + ((p.y - PLATE.y) / d) * lim : p.y;
    it.tw = { fx: p.x, fy: p.y, tx, ty, t: 0, to: 'plate' };
    s.ev.push({ type: 'sfx', name: 'correct', vol: 0.5 });
    return;
  }
  if (onBoard(p)) {
    it.where = 'board';
    sfx(s, 'drop', 0.3);
    return;
  }
  back();
}

// ---------- tick ----------

export function tickSim(s: Sim, dt: number, playing: boolean) {
  s.t += dt;
  const v = s.v;
  // puffs
  for (const p of s.puffs) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.98;
    if (p.kind === 'spray' || p.kind === 'grease') p.vy += 260 * dt;
  }
  s.puffs = s.puffs.filter((p) => p.life > 0);
  s.spray = Math.max(0, s.spray - dt);

  // tools glide home after release
  for (const tl of s.tools) {
    if (tl.held || tl.home >= 1) continue;
    tl.home = Math.min(1, tl.home + dt * 4);
    const e = 1 - (1 - tl.home) ** 3;
    tl.x += (tl.rest.x - tl.x) * e;
    tl.y += (tl.rest.y - tl.y) * e;
    if (tl.home >= 1) {
      tl.x = tl.rest.x;
      tl.y = tl.rest.y;
    }
  }
  // item tweens
  for (const it of s.items) {
    if (it.cutAnim > 0 && it.cutAnim < 1) it.cutAnim = Math.min(1, it.cutAnim + dt * 1.6);
    if (it.trim && !needsTrim(it) && it.cutAnim === 0) it.cutAnim = 0.001;
    if (!it.tw) continue;
    it.tw.t = Math.min(1, it.tw.t + dt / 0.24);
    const e = 1 - (1 - it.tw.t) ** 3;
    it.x = it.tw.fx + (it.tw.tx - it.tw.fx) * e;
    it.y = it.tw.fy + (it.tw.ty - it.tw.fy) * e;
    if (it.tw.t >= 1) {
      it.where = it.tw.to;
      it.tw = null;
    }
  }
  // lid settles after release
  if (s.held?.kind !== 'lid' && s.lidGo !== 0) {
    const before = s.lid;
    s.lid = clamp(s.lid + s.lidGo * dt * 3.2, 0, 1);
    if ((s.lid === 1 && before < 1) || (s.lid === 0 && before > 0)) {
      sfx(s, 'clunk', s.lid === 1 ? 0.6 : 0.35);
      s.lidGo = 0;
    }
  }
  // grease tray pour
  const tilt = s.tray.dx >= TRAY.pour && greaseLeft(s) ? 1 : 0;
  s.tray.tilt += (tilt - s.tray.tilt) * Math.min(1, dt * 8);
  if (s.tray.tilt > 0.6 && greaseLeft(s)) {
    s.tray.grease = Math.max(0, s.tray.grease - dt * 0.7);
    if (rand(s) < 0.7) addPuff(s, TRAY.x + s.tray.dx + TRAY.w / 2 - 4, TRAY.y + 6, 'grease', 10, 20, 0.5);
    if (s.tray.grease <= 0) {
      s.tray.emptied = true;
      sfx(s, 'drop', 0.5);
    }
  }

  if (playing && s.stage !== 'cook' && s.stage !== 'won' && stageDone(s)) {
    advance(s);
    return;
  }
  if (!playing || s.stage !== 'cook') return;

  // ---- fire ----
  const target = v?.gas ? s.air : 0.2 + 0.8 * s.air;
  s.heat += (target - s.heat) * Math.min(1, dt * (v?.gas ? 2 : 0.35));
  const shut = lidShut(s);
  const lidK = hasLid(s) ? clamp((s.lid - 0.3) / 0.6, 0, 1) : 0;
  // wind
  if (v?.wind) {
    s.gustT -= dt;
    if (s.gustT <= 0) {
      s.gust = 2.2;
      s.gustT = 7 + rand(s) * 4;
      sfx(s, 'whoosh', 0.55);
      if (!s.seen.gust) info(s, 'Gust! Flames jump', 'gust');
    }
    s.gust = Math.max(0, s.gust - dt);
  }
  const gusting = s.gust > 0 && !shut;
  const anyOn = s.items.some((it) => it.where === 'grate');
  if (anyOn) s.cookT += dt;

  // grease fire
  if (s.gfNext.length && s.cookT >= s.gfNext[0] && s.gfState !== 'burning' && lidOpen(s)) {
    s.gfNext.shift();
    s.gfState = 'burning';
    s.gf = 0.5;
    s.gfClosed = false;
    s.gfOpenT = 0;
    s.gfWarned = false;
    sfx(s, 'whoosh', 1);
    s.ev.push({ type: 'info', text: 'Grease fire in the firebox!' });
  }
  if (s.gfState === 'burning') {
    const airShut = s.air < 0.12;
    if (hasLid(s)) {
      if (shut) {
        s.gfClosed = true;
        if (airShut) s.gf -= dt * 0.2;
        else s.gf += (0.7 - s.gf) * Math.min(1, dt * 1.2);
      } else {
        if (s.gfClosed && s.lid < 0.5 && s.gf > 0.04) {
          s.gf = 1.25;
          s.gfClosed = false;
          sfx(s, 'whoosh', 1);
          mistake(s, 'Opened too soon. Wait it out');
        }
        s.gf = Math.min(1.3, s.gf + dt * 0.35 * (1 - lidK));
        if (lidK < 0.5) s.gfOpenT += dt;
      }
    } else {
      const fed = s.items.some((it) => it.where === 'grate' && zoneHeat(it.x) > 0.6);
      if (airShut && !fed) s.gf -= dt * 0.26;
      else if (airShut) s.gf += (0.55 - s.gf) * Math.min(1, dt);
      else {
        s.gf = Math.min(1.3, s.gf + dt * 0.35);
        s.gfOpenT += dt;
      }
    }
    if (s.gfOpenT > GREASE_FAIL - 4 && !s.gfWarned) {
      s.gfWarned = true;
      s.ev.push({ type: 'info', text: 'It is spreading! Act now' });
    }
    if (s.gfOpenT > GREASE_FAIL) {
      s.ev.push({ type: 'fail', text: 'The grease fire got away from you' });
      return;
    }
    if (s.gf <= 0) {
      s.gf = 0;
      s.gfState = 'out';
      s.ev.push({ type: 'good', text: 'Fire out. Air back on' });
    }
    if (rand(s) < dt * 14) addPuff(s, 80 + rand(s) * 110, shut ? 160 : GRATE.y0 + 20, 'dark', (rand(s) - 0.5) * 20 + (gusting ? 50 : 0), -50, 1.6);
  }

  // flares
  for (const f of s.flares) {
    const feeder = s.items.find((it) => it.where === 'grate' && !it.tw && Math.hypot(it.x - f.x, (it.y - f.y) * 1.4) < RX * s.sc * 1.1 && it.fat > 0.1);
    f.fed = !!feeder && zoneHeat(f.x) > 0.6 && s.heat > 0.3;
    if (f.fed && !shut) f.k = Math.min(1.35, f.k + dt * 0.42 * s.heat * (gusting ? 2.2 : 1) * (1 - lidK));
    else f.k -= dt * (f.fed ? 0.25 : 0.9);
    if (lidK > 0) f.k -= dt * 1.9 * lidK;
    if (v?.gas && s.air < 0.4) f.k -= dt * 0.9;
  }
  s.flares = s.flares.filter((f) => f.k > 0);

  let sizzle = 0;
  for (const it of s.items) {
    if (it.where !== 'grate' || it.tw) {
      it.exposure = 0;
      continue;
    }
    const zh = zoneHeat(it.x);
    const h = zh * s.heat;
    sizzle += h;
    const ck = (v?.cook ?? 1) * (shut ? 1.25 : 1);
    it.cook += (dt / 16) * h * ck;
    if (zh > 0.6 && s.heat > 0.3) it.fat = Math.max(0.15, it.fat - dt * 0.006);
    // dripping fat lights up
    if (zh > 0.6 && !shut && s.heat > 0.3) {
      it.nextFlare -= dt * it.fat * s.heat * (v?.fat ?? 1) * (gusting ? 3 : 1) * (it.wet > 0 ? 1.6 : 1) * (1 + s.grime.reduce((a, b) => a + b, 0) / 12);
      if (it.nextFlare <= 0) {
        it.nextFlare = 4.5 + rand(s) * 4.5;
        spawnFlare(s, it.x + (rand(s) - 0.5) * 14 * s.sc, it.y + 4, 0.45);
        sfx(s, 'whoosh', 0.45);
        info(s, 'Flare-up! Move it to COOL', 'firstFlare');
      }
    }
    let ex = 0;
    for (const f of s.flares) {
      const d = Math.hypot(it.x - f.x, (it.y - f.y) * 1.4);
      ex += f.k * clamp(1 - d / (RX * s.sc * 1.8), 0, 1);
    }
    if (s.gfState === 'burning' && !shut) ex += s.gf * (zh > 0.6 ? 1 : 0.15);
    it.exposure = ex;
    it.char = Math.min(1.2, it.char + dt * ex * 0.3);
    if (it.char >= 1 && !it.burnt) {
      it.burnt = true;
      mistake(s, 'Charred! Move it sooner');
    }
    if (it.cook >= COOK_OVER && !it.over) {
      it.over = true;
      mistake(s, 'Dried out! Plate it sooner');
    }
    if (it.cook >= COOK_DONE && !s.seen['done']) info(s, 'Done! Drag to the plate', 'done');
  }
  if (stageDone(s)) advance(s);
  s.sizzle = sizzle;
}

export function flarePower(s: Sim) {
  return s.flares.reduce((a, f) => a + f.k, 0) + (s.gfState === 'burning' && !lidShut(s) ? s.gf * 2 : 0);
}

/** one-line hint for the cook stage */
export function cookHint(s: Sim): string {
  const gas = !!s.v?.gas;
  if (s.gfState === 'burning') {
    if (!hasLid(s)) {
      if (s.items.some((it) => it.where === 'grate' && zoneHeat(it.x) > 0.6)) return 'Food off the hot side!';
      return s.air >= 0.12 ? (gas ? 'Turn the burner OFF' : 'Now shut the vents') : 'Starving it… wait';
    }
    if (!lidShut(s)) return s.gfClosed ? 'Keep the lid down!' : 'Grease fire! Lid down';
    if (s.air >= 0.12) return gas ? 'Now burner OFF' : 'Now shut the vents';
    return 'Wait it out…';
  }
  if (s.air < 0.5) return gas ? 'Burner back up' : 'Open the vents again';
  if (hasLid(s) && s.lid > 0.3) return s.flares.length ? 'Lid down… flames dying' : 'Lift the lid';
  if (s.items.some((it) => it.exposure > 0.25)) return 'Flare! Move it to COOL';
  if (s.items.some((it) => it.where === 'grate' && it.cook >= COOK_DONE)) return 'Done! Drag to the plate';
  if (s.items.some((it) => it.where === 'board' || (it.where === 'grate' && zoneHeat(it.x) < 0.6 && it.cook < COOK_DONE)) && !s.flares.length) return 'Drag food to HOT side';
  return 'Watch under the food';
}

export const COPY: Record<Stage, { title: string; hint: string }> = {
  trim: { title: 'Trim the fat', hint: 'Knife along the dashes' },
  grates: { title: 'Scrub grates', hint: 'Scrub the grate clean' },
  tray: { title: 'Empty the tray', hint: 'Slide tray over the bin' },
  oil: { title: 'Oil the food', hint: 'Oil food, not the grate' },
  dry: { title: 'Pat it dry', hint: 'Towel each piece dry' },
  cook: { title: 'Tame flames', hint: '' },
  won: { title: 'Cooked clean', hint: '' },
};

export const DONE_AT = COOK_DONE;
export const OVER_AT = COOK_OVER;
export const GF_FAIL = GREASE_FAIL;
