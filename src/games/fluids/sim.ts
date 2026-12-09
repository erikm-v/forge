import type { SfxName } from '@/src/audio/sfx';
import { RotaryTracker, clamp, dist, lerp, type Pt } from '../shared/scene';
import type { FluidsVariant } from './variants';

/* ------------------------------------------------------------------ geometry */

export const VBW = 400;
export const VBH = 640;

export type FluidId = 'oil' | 'coolant' | 'brake' | 'washer';
export const FLUIDS: FluidId[] = ['oil', 'coolant', 'brake', 'washer'];
export const NAMES: Record<FluidId, string> = { oil: 'oil', coolant: 'coolant tank', brake: 'brake fluid', washer: 'washer tank' };

// front view: hood front edge height, prop rod, release lever, safety latch
export const FV = { hinge: 196, closed: 330, open: 100, pop: 316 };
export const POP_F = (FV.closed - FV.pop) / (FV.closed - FV.open);
export const PIVOT: Pt = { x: 64, y: 326 };
export const SLOT: Pt = { x: 96, y: 116 };
export const ROD_L = dist(PIVOT, SLOT);
export const ROD_OPEN = Math.atan2(SLOT.y - PIVOT.y, SLOT.x - PIVOT.x);
export const LEVER = { x: 124, y: 560, r: 62 };
export const INSET = { x: 12, y: 516, w: 156, h: 114 };
export const LATCH: Pt = { x: 196, y: 325 };
export const hoodY = (f: number) => lerp(FV.closed, FV.open, f);
export const hoodSpan = (f: number) => ({ l: lerp(26, 44, f), r: lerp(374, 356, f) });
export const rodTip = (a: number): Pt => ({ x: PIVOT.x + Math.cos(a) * ROD_L, y: PIVOT.y + Math.sin(a) * ROD_L });
export const leverHandle = (a: number): Pt => ({ x: LEVER.x - Math.cos(a) * LEVER.r, y: LEVER.y + Math.sin(a) * LEVER.r });
const LEVER_PULL = 0.82;

// bay view (top-down, bumper at the bottom)
export type Rect = { x: number; y: number; w: number; h: number };
export type TankId = 'coolant' | 'brake' | 'washer';
export type Bay = {
  mirror: boolean;
  oilCap: Pt;
  tube: Pt;
  tanks: Record<TankId, Rect>;
  rag: Rect;
  rest: Pt;
  engine: Rect;
  airbox: Rect;
  battery: Rect;
};
const BAY_A: Bay = {
  mirror: false,
  oilCap: { x: 236, y: 176 },
  tube: { x: 162, y: 368 },
  tanks: { brake: { x: 60, y: 66, w: 60, h: 62 }, coolant: { x: 292, y: 172, w: 62, h: 92 }, washer: { x: 42, y: 368, w: 72, h: 66 } },
  rag: { x: 126, y: 461, w: 92, h: 34 },
  rest: { x: 16, y: 112 },
  engine: { x: 128, y: 128, w: 164, h: 216 },
  airbox: { x: 40, y: 182, w: 76, h: 118 },
  battery: { x: 280, y: 362, w: 82, h: 62 },
};
const mx = (r: Rect): Rect => ({ ...r, x: VBW - r.x - r.w });
const mp = (p: Pt): Pt => ({ x: VBW - p.x, y: p.y });
const BAY_B: Bay = {
  mirror: true,
  oilCap: mp(BAY_A.oilCap),
  tube: mp(BAY_A.tube),
  tanks: { brake: mx(BAY_A.tanks.brake), coolant: mx(BAY_A.tanks.coolant), washer: mx(BAY_A.tanks.washer) },
  rag: mx(BAY_A.rag),
  rest: mp(BAY_A.rest),
  engine: mx(BAY_A.engine),
  airbox: mx(BAY_A.airbox),
  battery: mx(BAY_A.battery),
};
export const CALLOUT: Rect = { x: 124, y: 42, w: 152, h: 64 };
export const GAUGE: Rect = { x: 284, y: 463, w: 104, h: 32 };
export const TRAY: Rect = { x: 6, y: 508, w: 388, h: 126 };
export const DIP_L = 150;
export const STICK = DIP_L + 14;
export const HOT = 0.4;

export const capPos = (L: Bay, f: FluidId): Pt => (f === 'oil' ? L.oilCap : { x: L.tanks[f].x + L.tanks[f].w / 2, y: L.tanks[f].y });
export const capRest = (L: Bay, f: FluidId): Pt => {
  const c = capPos(L, f);
  return { x: c.x + (c.x < VBW / 2 ? 44 : -44), y: c.y + 10 };
};
/** handle centre while the stick is in the tube, s = how far it is pulled out */
export const dipInHandle = (L: Bay, s: number, bx: number): Pt => ({
  x: L.tube.x + bx * clamp((s - (DIP_L - 34)) / 34, 0, 1),
  y: L.tube.y - 12 - s,
});

/* ------------------------------------------------------------------ items */

export type ItemId = 'oil' | 'coolant' | 'green' | 'brake' | 'washer' | 'funnel' | 'tag' | 'pump';
export const ITEM: Record<ItemId, { w: number; h: number; label: string; spout?: Pt; fluid?: FluidId; rate?: number; color?: string }> = {
  oil: { w: 34, h: 62, label: 'OIL', spout: { x: -11, y: -39 }, fluid: 'oil', rate: 0.3, color: '#D8962A' },
  coolant: { w: 42, h: 62, label: 'COOLANT', spout: { x: -13, y: -39 }, fluid: 'coolant', rate: 0.42, color: '#F06FA8' },
  green: { w: 42, h: 62, label: 'COOLANT', spout: { x: -13, y: -39 }, fluid: 'coolant', rate: 0.42, color: '#5BCB4A' },
  brake: { w: 28, h: 48, label: 'DOT 4', spout: { x: -7, y: -31 }, fluid: 'brake', rate: 0.4, color: '#E3C77A' },
  washer: { w: 46, h: 68, label: 'WASHER', spout: { x: -15, y: -42 }, fluid: 'washer', rate: 0.55, color: '#4DB3F0' },
  funnel: { w: 40, h: 38, label: 'FUNNEL' },
  tag: { w: 28, h: 40, label: 'TAG' },
  pump: { w: 26, h: 64, label: 'PUMP' },
};
export const pumpNozzle = (p: Pt): Pt => ({ x: p.x, y: p.y + ITEM.pump.h / 2 + 10 });

/* ------------------------------------------------------------------ world */

export type Knobs = {
  oil: number;
  oilLook: 'fresh' | 'dark' | 'milky';
  coolant: number;
  brake: number;
  washer: number;
  temp: number;
  coolRate: number;
  drainAbove: number;
  dark: boolean;
  noSymbols: boolean;
  mirror: boolean;
  timeLimit: number;
  decoy: boolean;
  leak: boolean;
  pump: boolean;
  maxMistakes: number | undefined;
};

export function knobsOf(v?: FluidsVariant): Knobs {
  return {
    oil: v?.oil ?? -0.45,
    oilLook: v?.oilLook ?? 'fresh',
    coolant: v?.coolant ?? -0.3,
    brake: v?.brake ?? 0.85,
    washer: v?.washer ?? 0.12,
    temp: v?.temp ?? 0.78,
    coolRate: v?.coolRate ?? 0.022,
    drainAbove: v?.drainAbove ?? 2,
    dark: !!v?.dark,
    noSymbols: !!v?.noSymbols,
    mirror: !!v?.mirror,
    timeLimit: v?.timeLimit ?? 0,
    decoy: !!v?.decoy,
    leak: !!v?.leak,
    pump: !!v?.pump,
    maxMistakes: v?.maxMistakes,
  };
}

export type Reading = { kind: 'valid' | 'smeared' | 'partial' | 'draining'; level: number };
type Cap = { on: boolean; open: number; pos: Pt; to: Pt | null };
type Item = { pos: Pt; home: Pt; tilt: number; back: boolean };
export type Held =
  | null
  | { k: 'lever' }
  | { k: 'latch'; x0: number; l0: number }
  | { k: 'hood'; off: number }
  | { k: 'rod' }
  | { k: 'dip'; off: Pt }
  | { k: 'cap'; f: FluidId; tr: RotaryTracker; checked: boolean; cw: number; snd: number }
  | { k: 'capMove'; f: FluidId; off: Pt }
  | { k: 'flip'; y0: number; o0: number }
  | { k: 'item'; id: ItemId; off: Pt; blocked: boolean }
  | { k: 'scrub'; f: TankId; last: Pt; snd: number };

export type Ev =
  | { t: 'sfx'; name: SfxName; vol?: number }
  | { t: 'mistake'; text: string }
  | { t: 'bad'; text: string }
  | { t: 'info'; text: string }
  | { t: 'good'; text: string }
  | { t: 'fail'; text: string }
  | { t: 'step' };

export type Stage = 'hood' | 'bay' | 'close' | 'won';

export type World = {
  K: Knobs;
  L: Bay;
  stage: Stage;
  /** 0 = front view, 1 = bay view */
  fade: number;
  fadeTo: number;
  // front
  lever: number;
  released: boolean;
  latch: number;
  latchFree: boolean;
  hood: number;
  hoodV: number;
  hoodFall: number | null;
  rod: number;
  rodV: number;
  rodFall: boolean;
  rodSeated: boolean;
  latched: boolean;
  wonT: number;
  closeT: number;
  // bay
  temp: number;
  level: Record<FluidId, number>;
  revealed: Record<TankId, number>;
  tagged: FluidId | null;
  caps: Record<FluidId, Cap>;
  dip: { mode: 'in' | 'free' | 'rest'; s: number; bx: number; pos: Pt; clean: number; insertedClean: boolean; seated: boolean; armed: boolean };
  reading: Reading | null;
  oilChanged: boolean;
  poured: boolean;
  funnelOn: FluidId | null;
  items: Partial<Record<ItemId, Item>>;
  order: ItemId[];
  pouring: { f: FluidId; color: string; from: Pt; to: Pt } | null;
  pumping: boolean;
  held: Held;
  mistakes: number;
  mkeys: string[];
  done: Record<FluidId, boolean>;
  coolantToldCold: boolean;
  pointer: Pt;
  t: number;
  timeLeft: number;
  ended: boolean;
  ev: Ev[];
  sndT: number;
  nearT: number;
};

export const problem = (w: World): FluidId | null => (w.K.oilLook === 'milky' ? 'oil' : w.K.brake < 0 ? 'brake' : w.K.leak ? 'coolant' : null);

function trayHomes(order: ItemId[]): Record<string, Pt> {
  const n = order.length;
  const sw = (TRAY.w - 12) / n;
  const out: Record<string, Pt> = {};
  order.forEach((id, i) => {
    out[id] = { x: TRAY.x + 6 + sw * (i + 0.5), y: TRAY.y + 74 - ITEM[id].h / 2 };
  });
  return out;
}

function layoutTray(w: World) {
  const homes = trayHomes(w.order);
  for (const id of w.order) {
    const it = w.items[id];
    if (it) it.home = homes[id];
    else w.items[id] = { pos: { ...homes[id] }, home: homes[id], tilt: 0, back: false };
  }
}

export function freshWorld(v?: FluidsVariant): World {
  const K = knobsOf(v);
  const L = K.mirror ? BAY_B : BAY_A;
  const order: ItemId[] = ['oil', 'coolant'];
  if (K.decoy) order.push('green');
  order.push('brake', 'washer', 'funnel', 'tag');
  if (K.pump) order.push('pump');
  const caps = {} as Record<FluidId, Cap>;
  FLUIDS.forEach((f) => (caps[f] = { on: true, open: 0, pos: { ...capPos(L, f) }, to: null }));
  const w: World = {
    K,
    L,
    stage: 'hood',
    fade: 0,
    fadeTo: 0,
    lever: 0,
    released: false,
    latch: 0,
    latchFree: false,
    hood: 0,
    hoodV: 0,
    hoodFall: null,
    rod: 0,
    rodV: 0,
    rodFall: false,
    rodSeated: false,
    latched: false,
    wonT: 0,
    closeT: 0,
    temp: K.temp,
    level: { oil: K.oil, coolant: K.coolant, brake: K.brake, washer: K.washer },
    revealed: { coolant: 0, brake: 0, washer: 1 },
    tagged: null,
    caps,
    dip: { mode: 'in', s: 0, bx: 0, pos: dipInHandle(L, 0, 0), clean: 0, insertedClean: false, seated: true, armed: false },
    reading: null,
    oilChanged: false,
    poured: false,
    funnelOn: null,
    items: {},
    order,
    pouring: null,
    pumping: false,
    held: null,
    mistakes: 0,
    mkeys: [],
    done: { oil: false, coolant: false, brake: false, washer: false },
    coolantToldCold: false,
    pointer: { x: 70, y: 590 },
    t: 0,
    timeLeft: K.timeLimit,
    ended: false,
    ev: [],
    sndT: 0,
    nearT: 0,
  };
  layoutTray(w);
  return w;
}

/* ------------------------------------------------------------------ helpers */

const sfx = (w: World, name: SfxName, vol?: number) => w.ev.push({ t: 'sfx', name, vol });
const info = (w: World, text: string) => w.ev.push({ t: 'info', text });
const good = (w: World, text: string) => w.ev.push({ t: 'good', text });
function mistake(w: World, key: string, text: string) {
  if (w.mkeys.includes(key)) {
    w.ev.push({ t: 'bad', text });
    return;
  }
  w.mkeys.push(key);
  w.mistakes++;
  w.ev.push({ t: 'mistake', text });
}
export function fail(w: World, text: string) {
  if (w.ended) return;
  w.ended = true;
  w.held = null;
  w.pouring = null;
  w.ev.push({ t: 'fail', text });
}

export const hot = (w: World) => w.temp > HOT;
const capTight = (w: World, f: FluidId) => w.caps[f].on && w.caps[f].open <= 0.001 && dist(w.caps[f].pos, capPos(w.L, f)) < 1;
export const neckOpen = (w: World, f: FluidId) => (f === 'washer' ? w.caps.washer.open > 0.85 : !w.caps[f].on);
const inRange = (u: number) => u >= 0 && u <= 1;
const inRect = (p: Pt, r: Rect, pad = 0) => p.x >= r.x - pad && p.x <= r.x + r.w + pad && p.y >= r.y - pad && p.y <= r.y + r.h + pad;

/** has the player read this fluid's level (dipstick or wiped tank, cold for coolant) */
export function isRead(w: World, f: FluidId) {
  if (f === 'oil') return !!w.reading && w.reading.kind === 'valid';
  if (f === 'washer') return true;
  if (f === 'coolant') return w.revealed.coolant >= 1 && !hot(w);
  return w.revealed[f] >= 1;
}
/** level the player knows about */
const knownLevel = (w: World, f: FluidId) => (f === 'oil' ? (w.reading?.level ?? 0) : w.level[f]);

export const dipHandle = (w: World): Pt => (w.dip.mode === 'in' ? dipInHandle(w.L, w.dip.s, w.dip.bx) : w.dip.pos);

function approach(p: Pt, to: Pt, dt: number, rate = 14): boolean {
  const k = Math.min(1, dt * rate);
  p.x += (to.x - p.x) * k;
  p.y += (to.y - p.y) * k;
  if (Math.abs(p.x - to.x) < 0.3 && Math.abs(p.y - to.y) < 0.3) {
    p.x = to.x;
    p.y = to.y;
    return true;
  }
  return false;
}

/* ------------------------------------------------------------------ input */

const viewReady = (w: World) => w.fade === w.fadeTo;

export function grab(w: World, p: Pt): boolean {
  w.pointer = p;
  if (w.ended || !viewReady(w)) return false;
  if (w.stage === 'hood' || w.stage === 'close') return grabFront(w, p);
  if (w.stage === 'bay') return grabBay(w, p);
  return false;
}

function nearHoodEdge(w: World, p: Pt) {
  const y = hoodY(w.hood);
  const s = hoodSpan(w.hood);
  return Math.abs(p.y - y) < 30 && p.x > s.l && p.x < s.r;
}

function grabFront(w: World, p: Pt): boolean {
  if (w.stage === 'hood') {
    if (!w.released) {
      if (dist(p, leverHandle(w.lever)) < 34 || inRect(p, INSET)) {
        w.held = { k: 'lever' };
        sfx(w, 'pickup', 0.4);
        return true;
      }
      if (nearHoodEdge(w, p) || p.y < FV.closed) info(w, 'Pull the release lever first');
      return false;
    }
    if (!w.latchFree) {
      if (dist(p, { x: LATCH.x + w.latch * 24, y: LATCH.y }) < 28) {
        w.held = { k: 'latch', x0: p.x, l0: w.latch };
        return true;
      }
      if (nearHoodEdge(w, p)) info(w, 'Slide the safety latch first');
      return false;
    }
    if (!w.rodSeated && dist(p, rodTip(w.rod)) < 30 && w.hood > 0.97) {
      w.held = { k: 'rod' };
      w.rodFall = false;
      sfx(w, 'pickup', 0.4);
      return true;
    }
    if (nearHoodEdge(w, p) && w.hoodFall === null) {
      w.held = { k: 'hood', off: p.y - hoodY(w.hood) };
      sfx(w, 'creak', 0.4);
      return true;
    }
    if (dist(p, rodTip(w.rod)) < 30) info(w, 'Lift the hood all the way first');
    return false;
  }
  // close
  if (w.latched) return false;
  if (dist(p, rodTip(w.rod)) < 30) {
    w.held = { k: 'rod' };
    w.rodSeated = false;
    w.rodFall = false;
    sfx(w, 'pickup', 0.4);
    return true;
  }
  if (nearHoodEdge(w, p) && w.hoodFall === null) {
    if (w.rodSeated || w.rod < -0.12) {
      info(w, 'Stow the prop rod first');
      return false;
    }
    w.held = { k: 'hood', off: p.y - hoodY(w.hood) };
    sfx(w, 'creak', 0.4);
    return true;
  }
  return false;
}

function grabBay(w: World, p: Pt): boolean {
  const L = w.L;
  // dipstick handle (or the stick itself when it's out)
  const h = dipHandle(w);
  const onStick = w.dip.mode !== 'in' && Math.abs(p.x - h.x) < 14 && p.y > h.y && p.y < h.y + STICK;
  if (dist(p, h) < 26 || onStick) {
    if (w.dip.mode === 'rest') w.dip.mode = 'free';
    w.held = { k: 'dip', off: { x: p.x - h.x, y: p.y - h.y } };
    sfx(w, 'pickup', 0.35);
    return true;
  }
  // seated funnel
  if (w.funnelOn && dist(p, capPos(L, w.funnelOn)) < 24) {
    const it = w.items.funnel!;
    w.funnelOn = null;
    w.held = { k: 'item', id: 'funnel', off: { x: p.x - it.pos.x, y: p.y - it.pos.y }, blocked: false };
    sfx(w, 'pickup', 0.35);
    return true;
  }
  // caps
  for (const f of FLUIDS) {
    const c = w.caps[f];
    if (c.on && dist(p, c.pos) < 26) {
      if (f === 'washer') w.held = { k: 'flip', y0: p.y, o0: c.open };
      else {
        const tr = new RotaryTracker();
        tr.start(p, c.pos);
        w.held = { k: 'cap', f, tr, checked: false, cw: 0, snd: 0 };
      }
      return true;
    }
    if (!c.on && dist(p, c.pos) < 22) {
      c.to = null;
      w.held = { k: 'capMove', f, off: { x: p.x - c.pos.x, y: p.y - c.pos.y } };
      sfx(w, 'pickup', 0.3);
      return true;
    }
  }
  // tray items (topmost last drawn = last in order)
  for (let i = w.order.length - 1; i >= 0; i--) {
    const id = w.order[i];
    const it = w.items[id]!;
    if (id === 'funnel' && w.funnelOn) continue;
    if (id === 'tag' && w.tagged) continue;
    const d = ITEM[id];
    if (inRect(p, { x: it.pos.x - d.w / 2, y: it.pos.y - d.h / 2, w: d.w, h: d.h }, 8)) {
      w.held = { k: 'item', id, off: { x: p.x - it.pos.x, y: p.y - it.pos.y }, blocked: false };
      it.back = false;
      sfx(w, 'pickup', 0.35);
      return true;
    }
  }
  // grimy tanks: rub to read
  for (const f of ['coolant', 'brake'] as const) {
    if (inRect(p, L.tanks[f], 4)) {
      if (w.revealed[f] < 1) {
        w.held = { k: 'scrub', f, last: p, snd: 0 };
        return true;
      }
      return false;
    }
  }
  return false;
}

export function move(w: World, p: Pt) {
  w.pointer = p;
  const H = w.held;
  if (!H || w.ended) return;
  switch (H.k) {
    case 'lever': {
      const a = clamp(Math.atan2(p.y - LEVER.y, LEVER.x - p.x), 0, 0.95);
      w.lever = a;
      if (a >= LEVER_PULL && !w.released) {
        w.released = true;
        w.hood = POP_F;
        sfx(w, 'clunk', 0.8);
        good(w, 'Hood popped');
        w.ev.push({ t: 'step' });
      }
      return;
    }
    case 'latch': {
      w.latch = clamp(H.l0 + (p.x - H.x0) / 26, 0, 1);
      if (w.latch >= 1 && !w.latchFree) {
        w.latchFree = true;
        sfx(w, 'snap', 0.7);
      }
      return;
    }
    case 'hood': {
      const y = p.y - H.off;
      const lo = w.stage === 'close' ? 0 : POP_F;
      let f = clamp((FV.closed - y) / (FV.closed - FV.open), lo, 1);
      if (f > 0.985) f = 1;
      w.hood = f;
      return;
    }
    case 'rod': {
      let a = Math.atan2(p.y - PIVOT.y, p.x - PIVOT.x);
      if (a > Math.PI / 2) a = -Math.PI; // finger far left/below: clamp to the open end
      a = clamp(a, ROD_OPEN - 0.22, 0);
      w.rod = a;
      if (w.stage === 'hood' && w.hood >= 1 && dist(rodTip(a), SLOT) < 16) {
        w.rod = ROD_OPEN;
        w.rodSeated = true;
        w.held = null;
        sfx(w, 'clunk', 0.8);
        good(w, 'Hood propped');
        w.ev.push({ t: 'step' });
        w.stage = 'bay';
        w.fadeTo = 1;
      }
      return;
    }
    case 'dip':
      return moveDip(w, p, H.off);
    case 'cap':
      return turnCap(w, p, H);
    case 'flip': {
      const c = w.caps.washer;
      const prev = c.open;
      c.open = clamp(H.o0 + (H.y0 - p.y) / 34, 0, 1);
      if (prev < 1 && c.open >= 1) sfx(w, 'snap', 0.5);
      if (prev > 0 && c.open <= 0) sfx(w, 'snap', 0.5);
      return;
    }
    case 'capMove': {
      const c = w.caps[H.f];
      c.pos = { x: clamp(p.x - H.off.x, 10, VBW - 10), y: clamp(p.y - H.off.y, 10, VBH - 10) };
      return;
    }
    case 'item': {
      const it = w.items[H.id]!;
      const d = ITEM[H.id];
      it.pos = { x: clamp(p.x - H.off.x, d.w / 2, VBW - d.w / 2), y: clamp(p.y - H.off.y, d.h / 2 + 4, VBH - d.h / 2) };
      return;
    }
    case 'scrub': {
      const d = dist(p, H.last);
      H.last = p;
      const before = w.revealed[H.f];
      w.revealed[H.f] = Math.min(1, before + d / 260);
      H.snd += d;
      if (H.snd > 55) {
        H.snd = 0;
        sfx(w, 'whoosh', 0.18);
      }
      if (before < 1 && w.revealed[H.f] >= 1) {
        w.held = null;
        sfx(w, 'tap', 0.5);
        tankVerdict(w, H.f);
      }
      return;
    }
  }
}

function tankVerdict(w: World, f: TankId) {
  if (f === 'coolant') {
    if (hot(w)) return info(w, 'Engine hot: read it when cold');
    w.coolantToldCold = true;
    if (w.level.coolant < 0) return info(w, w.K.leak ? 'Way low: top up, tag the leak' : 'Coolant below MIN');
    return good(w, 'Coolant OK');
  }
  if (f === 'brake') {
    if (w.level.brake < 0) return info(w, 'Brake fluid low: tag it');
    return good(w, 'Brake fluid near MAX');
  }
}

function moveDip(w: World, p: Pt, off: Pt) {
  const dp = w.dip;
  const L = w.L;
  const hx = p.x - off.x;
  const hy = p.y - off.y;
  if (dp.mode === 'in') {
    const s = clamp(L.tube.y - 12 - hy, 0, DIP_L);
    dp.s = s;
    if (s < DIP_L - 34) dp.bx = 0;
    if (s <= 1.5 && !dp.seated) {
      dp.seated = true;
      sfx(w, 'clunk', 0.5);
    }
    if (s >= DIP_L) {
      // out of the tube: take the reading
      dp.mode = 'free';
      dp.pos = dipInHandle(L, DIP_L, dp.bx);
      dp.bx = 0;
      dp.armed = false;
      takeReading(w);
      dp.clean = 0;
    }
    return;
  }
  const prev = dp.pos;
  const nx = clamp(hx, 8, VBW - 8);
  const ny = clamp(hy, 10, VBH - STICK - 2);
  dp.pos = { x: nx, y: ny };
  // wipe on the rag: the lower stick sweeps across it
  const r = L.rag;
  const tipY = ny + STICK;
  if (nx > r.x && nx < r.x + r.w && tipY > r.y + 6 && ny + STICK * 0.5 < r.y + r.h) {
    const d = Math.abs(nx - prev.x) + Math.abs(ny - prev.y) * 0.4;
    const before = dp.clean;
    dp.clean = Math.min(1, dp.clean + d / 170);
    w.sndT += d;
    if (w.sndT > 45) {
      w.sndT = 0;
      sfx(w, 'whoosh', 0.2);
    }
    if (before < 1 && dp.clean >= 1) {
      sfx(w, 'tap', 0.5);
      good(w, 'Wiped clean');
    }
  }
  // tip into the tube mouth
  const tip = { x: nx, y: tipY };
  if (dist(tip, L.tube) > 34) dp.armed = true;
  if (dp.armed && ny > prev.y + 0.5 && Math.abs(nx - L.tube.x) < 16 && tipY >= L.tube.y + 6 && tipY < L.tube.y + 30) {
    dp.armed = false;
    dp.mode = 'in';
    dp.bx = nx - L.tube.x;
    dp.s = clamp(L.tube.y - 12 - ny, 0, DIP_L - 2);
    dp.insertedClean = dp.clean >= 0.95;
    dp.seated = false;
    sfx(w, 'tap', 0.4);
  }
}

function takeReading(w: World) {
  const dp = w.dip;
  let r: Reading;
  if (!dp.insertedClean) r = { kind: 'smeared', level: w.level.oil };
  else if (!dp.seated) r = { kind: 'partial', level: w.level.oil - 0.6 };
  else if (w.temp > w.K.drainAbove) r = { kind: 'draining', level: w.level.oil - 0.7 };
  else r = { kind: 'valid', level: w.level.oil };
  w.reading = r;
  dp.insertedClean = false;
  sfx(w, 'whoosh', 0.35);
  if (r.kind === 'smeared') return info(w, 'Smeared. Wipe it, dip again');
  if (r.kind === 'partial') return info(w, 'Not seated: false reading');
  if (r.kind === 'draining') return info(w, 'Oil still draining: wait');
  w.oilChanged = false;
  if (r.level > 1) {
    if (w.poured && !w.mkeys.includes('overfill')) mistake(w, 'overfill', 'Overfilled! Pump the extra out');
    else info(w, 'Over MAX: pump some out');
    if (!w.order.includes('pump')) {
      w.order.push('pump');
      layoutTray(w);
    }
    return;
  }
  if (r.level < 0) return info(w, 'Below MIN: add a little');
  if (w.K.oilLook === 'milky') return info(w, 'Milky oil! Tag it');
  if (w.K.oilLook === 'dark') return good(w, 'Level OK. Dark is normal');
  good(w, 'Oil level good');
}

function turnCap(w: World, p: Pt, H: Extract<Held, { k: 'cap' }>) {
  const f = H.f;
  const c = w.caps[f];
  const d = H.tr.move(p, c.pos, 7);
  if (!d) return;
  if (d < 0 && c.open <= 0.001 && !H.checked) {
    H.checked = true;
    // gate: what happens when you crack this cap
    if (!(f === 'coolant' && hot(w))) {
      if (!isRead(w, f)) {
        info(w, f === 'oil' ? 'Check the dipstick first' : f === 'coolant' && w.revealed.coolant >= 1 ? 'Wait for it to cool' : 'Read the level first');
        w.held = null;
        return;
      }
      const lvl = knownLevel(w, f);
      if (lvl >= 0 && !(f === 'brake' && w.K.brake < 0)) {
        mistake(w, `open-${f}`, lvl > 1 ? 'Already over MAX: don’t add' : 'Level is fine: keep it sealed');
        w.held = null;
        return;
      }
    }
  }
  const prev = c.open;
  c.open = clamp(c.open - d / (Math.PI * 1.5), 0, 1);
  if (d > 0 && prev <= 0.001) {
    H.cw += d;
    if (H.cw > 0.7) {
      H.cw = -99;
      info(w, 'Lefty-loosey: turn it left');
    }
  }
  H.snd += Math.abs(c.open - prev);
  if (H.snd > 0.16) {
    H.snd = 0;
    sfx(w, 'ratchet', 0.3);
  }
  if (f === 'coolant' && hot(w) && c.open > 0.25) {
    fail(w, 'Hot coolant sprayed out. Burns!');
    return;
  }
  if (prev > 0.001 && c.open <= 0.001) {
    sfx(w, 'clunk', 0.5);
    w.held = null;
  }
  if (c.open >= 1) {
    c.on = false;
    c.to = capRest(w.L, f);
    w.held = null;
    sfx(w, 'pickup', 0.5);
  }
}

export function release(w: World) {
  const H = w.held;
  w.held = null;
  if (!H || w.ended) return;
  switch (H.k) {
    case 'lever':
    case 'latch':
      return;
    case 'hood':
      if (w.stage === 'hood' && w.hood < 1) w.hoodFall = POP_F;
      else if (w.stage === 'hood') info(w, 'Now prop it with the rod');
      else if (w.stage === 'close' && w.hood < 1) w.hoodFall = 0;
      w.hoodV = 0;
      return;
    case 'rod':
      if (!w.rodSeated) {
        w.rodFall = true;
        w.rodV = 0;
      }
      return;
    case 'dip':
      if (w.dip.mode === 'free') w.dip.mode = 'rest';
      if (w.dip.mode === 'in' && !w.dip.seated && w.dip.s < DIP_L - 2) info(w, 'Push it all the way in');
      return;
    case 'cap':
      return;
    case 'flip': {
      const c = w.caps.washer;
      c.open = c.open > 0.5 ? 1 : 0;
      sfx(w, 'snap', 0.45);
      return;
    }
    case 'capMove': {
      const c = w.caps[H.f];
      const neck = capPos(w.L, H.f);
      if (dist(c.pos, neck) < 22) {
        if (w.funnelOn === H.f) {
          info(w, 'Take the funnel out first');
          c.to = capRest(w.L, H.f);
          return;
        }
        c.on = true;
        c.open = 1;
        c.to = neck;
        sfx(w, 'tap', 0.5);
        info(w, 'Turn it right to tighten');
        return;
      }
      c.to = capRest(w.L, H.f);
      return;
    }
    case 'scrub':
      return;
    case 'item':
      return dropItem(w, H.id);
  }
}

function dropItem(w: World, id: ItemId) {
  const it = w.items[id]!;
  it.tilt = 0;
  if (id === 'funnel') {
    for (const f of FLUIDS) {
      if (f !== 'washer' && !w.caps[f].on && dist(it.pos, capPos(w.L, f)) < 26) {
        w.funnelOn = f;
        sfx(w, 'tap', 0.5);
        return;
      }
    }
  }
  if (id === 'tag') {
    const top = { x: it.pos.x, y: it.pos.y - ITEM.tag.h / 2 };
    for (const f of FLUIDS) {
      const c = capPos(w.L, f);
      if (dist(top, c) < 30 || dist(it.pos, c) < 30) {
        const pr = problem(w);
        if (pr === f && isRead(w, f)) {
          w.tagged = f;
          sfx(w, 'snap', 0.6);
          good(w, 'Tagged for a mechanic');
          return;
        }
        if (pr === f) info(w, f === 'oil' ? 'Check the dipstick first' : 'Read the level first');
        else mistake(w, `tag-${f}`, f === 'oil' && w.K.oilLook === 'dark' ? 'Dark oil is normal with age' : 'Nothing wrong there');
        break;
      }
    }
  }
  it.back = true;
}

/* ------------------------------------------------------------------ tick */

function findNeck(w: World, spout: Pt): { f: FluidId; open: boolean } | null {
  let best: { f: FluidId; open: boolean } | null = null;
  let bd = 1e9;
  for (const f of FLUIDS) {
    const c = capPos(w.L, f);
    const d = dist(spout, c);
    const r = w.funnelOn === f ? 30 : 24;
    if (d < r && d < bd) {
      bd = d;
      best = { f, open: neckOpen(w, f) };
    }
  }
  return best;
}

export function tick(w: World, dt: number, playing: boolean) {
  w.t += dt;
  // view crossfade (intended camera move)
  if (w.fade !== w.fadeTo) {
    const dir = Math.sign(w.fadeTo - w.fade);
    w.fade = clamp(w.fade + dir * dt * 1.8, 0, 1);
    if ((dir > 0 && w.fade >= w.fadeTo) || (dir < 0 && w.fade <= w.fadeTo)) w.fade = w.fadeTo;
  }
  if (!playing) return;
  // engine cools
  const wasHot = hot(w);
  w.temp = Math.max(0.08, w.temp - w.K.coolRate * dt);
  if (wasHot && !hot(w) && w.stage === 'bay') {
    sfx(w, 'beep', 0.35);
    if (w.revealed.coolant >= 1 && !w.coolantToldCold) tankVerdict(w, 'coolant');
    else info(w, 'Engine cool now');
  }
  if (w.K.timeLimit && !w.ended && w.stage !== 'won') {
    w.timeLeft = Math.max(0, w.timeLeft - dt);
    if (w.timeLeft <= 0) fail(w, 'Out of time');
  }

  // front-view animations
  if (w.held?.k !== 'lever' && w.lever > 0) {
    w.lever = Math.max(0, w.lever - dt * 3);
  }
  if (w.held?.k !== 'latch' && !w.latchFree && w.latch > 0) w.latch = Math.max(0, w.latch - dt * 5);
  if (w.hoodFall !== null) {
    w.hoodV += dt * 4;
    w.hood -= w.hoodV * dt;
    if (w.hood <= w.hoodFall) {
      w.hood = w.hoodFall;
      w.hoodFall = null;
      sfx(w, 'thud', 0.8);
      if (w.stage === 'close') {
        w.latched = true;
        good(w, 'Hood latched');
        w.ev.push({ t: 'step' });
      }
    }
  }
  if (w.rodFall) {
    w.rodV += dt * 9;
    w.rod = Math.min(0, w.rod + w.rodV * dt);
    if (w.rod >= 0) {
      w.rodFall = false;
      w.rod = 0;
      sfx(w, 'clunk', 0.45);
    }
  }
  if (w.stage === 'close' && w.latched) {
    w.wonT += dt;
    if (w.wonT > 0.7) w.stage = 'won';
  }

  // bay: settle caps, dipstick, items
  for (const f of FLUIDS) {
    const c = w.caps[f];
    if (c.to && !(w.held?.k === 'capMove' && w.held.f === f)) {
      if (approach(c.pos, c.to, dt, 12)) c.to = null;
    }
  }
  if (w.dip.mode === 'rest') approach(w.dip.pos, w.L.rest, dt, 10);
  for (const id of w.order) {
    const it = w.items[id]!;
    if (w.held?.k === 'item' && w.held.id === id) continue;
    if (id === 'funnel' && w.funnelOn) {
      approach(it.pos, capPos(w.L, w.funnelOn), dt, 16);
      it.tilt = 0;
      continue;
    }
    if (id === 'tag' && w.tagged) {
      const c = capPos(w.L, w.tagged);
      approach(it.pos, { x: c.x + 16, y: c.y + 22 }, dt, 14);
      continue;
    }
    if (it.back) {
      if (approach(it.pos, it.home, dt, 11)) it.back = false;
    }
    it.tilt = Math.max(0, it.tilt - dt * 4);
  }

  // pouring / pumping with whatever is in hand
  w.pouring = null;
  w.pumping = false;
  const H = w.held;
  if (H?.k === 'item' && w.stage === 'bay' && !w.ended) {
    const id = H.id;
    const it = w.items[id]!;
    const d = ITEM[id];
    if (d.spout && d.fluid) {
      const spout = { x: it.pos.x + d.spout.x, y: it.pos.y + d.spout.y };
      const neck = findNeck(w, spout);
      if (neck && neck.open) it.tilt = Math.min(1, it.tilt + dt * 3.2);
      else it.tilt = Math.max(0, it.tilt - dt * 4);
      // hovering over a closed cap for a moment: say why nothing pours
      if (neck && !neck.open && dist(spout, capPos(w.L, neck.f)) < 20) {
        w.nearT += dt;
        if (w.nearT > 0.6 && w.nearT - dt <= 0.6) info(w, 'Open the cap first');
      } else w.nearT = 0;
      if (neck && neck.open && it.tilt > 0.7 && !H.blocked) pourInto(w, H, id, neck.f, spout, dt);
    } else if (id === 'pump') {
      const nz = pumpNozzle(it.pos);
      if (dist(nz, w.L.tube) < 22) {
        if (w.dip.mode === 'in') {
          if (!H.blocked) info(w, 'Pull the dipstick out first');
          H.blocked = true;
        } else {
          w.pumping = true;
          w.level.oil -= 0.32 * dt;
          w.oilChanged = true;
          w.sndT -= dt;
          if (w.sndT <= 0) {
            sfx(w, 'creak', 0.3);
            w.sndT = 0.45;
          }
        }
      } else H.blocked = false;
    }
  }

  updateDone(w, dt);
}

function pourInto(w: World, H: Extract<Held, { k: 'item' }>, id: ItemId, f: FluidId, spout: Pt, dt: number) {
  const d = ITEM[id];
  if (d.fluid !== f) {
    H.blocked = true;
    if (f === 'brake') return fail(w, 'Wrong fluid in the brakes. Seals ruined.');
    mistake(w, `wrong-${id}-${f}`, `Wrong fluid! That's the ${NAMES[f]}`);
    return;
  }
  if (id === 'green') {
    H.blocked = true;
    return mistake(w, 'wrong-coolant', 'Wrong type! Match the tank');
  }
  if (f === 'oil' && w.funnelOn !== 'oil') {
    H.blocked = true;
    return mistake(w, 'spill', 'Spilled! Use the funnel');
  }
  w.pouring = { f, color: d.color!, from: spout, to: capPos(w.L, f) };
  w.level[f] += (d.rate ?? 0.3) * dt;
  if (f === 'oil') {
    w.oilChanged = true;
    w.poured = true;
  }
  if ((f === 'coolant' || f === 'brake') && w.level[f] > 1.08) {
    w.level[f] = Math.min(w.level[f], 1.12);
    H.blocked = true;
    mistake(w, `over-${f}`, 'Over MAX: stop at the line');
  }
  if (f === 'washer' && w.level.washer >= 1) {
    w.level.washer = 1;
    H.blocked = true;
    good(w, 'Washer full');
  }
}

function updateDone(w: World, dt: number) {
  const pr = problem(w);
  const r = w.reading;
  const dp = w.dip;
  const next: Record<FluidId, boolean> = {
    oil:
      !!r &&
      r.kind === 'valid' &&
      !w.oilChanged &&
      inRange(r.level) &&
      dp.mode === 'in' &&
      dp.s <= 1.5 &&
      capTight(w, 'oil') &&
      w.funnelOn !== 'oil' &&
      (pr !== 'oil' || w.tagged === 'oil'),
    coolant: isRead(w, 'coolant') && w.level.coolant >= 0 && capTight(w, 'coolant') && w.funnelOn !== 'coolant' && (pr !== 'coolant' || w.tagged === 'coolant'),
    brake: isRead(w, 'brake') && (pr === 'brake' ? w.tagged === 'brake' : w.level.brake >= 0) && capTight(w, 'brake') && w.funnelOn !== 'brake',
    washer: w.level.washer >= 0.8 && w.caps.washer.open <= 0.001,
  };
  if (w.stage !== 'bay') return;
  for (const f of FLUIDS) {
    if (next[f] && !w.done[f] && w.held?.k !== 'dip') {
      w.done[f] = true;
      w.ev.push({ t: 'step' });
      good(w, `${f === 'oil' ? 'Oil' : f === 'coolant' ? 'Coolant' : f === 'brake' ? 'Brake fluid' : 'Washer'} done`);
    } else if (!next[f] && w.done[f]) w.done[f] = false;
  }
  if (FLUIDS.every((f) => w.done[f]) && !w.held) {
    w.closeT += dt;
    if (w.closeT > 0.9) {
      w.stage = 'close';
      w.fadeTo = 0;
    }
  } else w.closeT = 0;
}

export const doneCount = (w: World) => (w.stage === 'hood' ? 0 : 1 + FLUIDS.filter((f) => w.stage !== 'bay' || w.done[f]).length) + (w.latched ? 1 : 0);
