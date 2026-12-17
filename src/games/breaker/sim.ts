import type { SfxName } from '@/src/audio/sfx';
import { clamp, type Pt } from '../shared/scene';
import type { BreakerVariant, ProblemId } from './variants';

export const VBW = 400;
export const VBH = 640;
export const VOLTS = 120;
export const LIGHT_W = 60;

export type RoomId = 'bed' | 'bath' | 'kitchen' | 'living' | 'garage' | 'patio';
export const ROOMS: Record<RoomId, { x: number; y: number; w: number; h: number; name: string; light: Pt; circuit: number; outside?: boolean }> = {
  bed: { x: 10, y: 12, w: 130, h: 100, name: 'BEDROOM', light: { x: 112, y: 30 }, circuit: 1 },
  bath: { x: 140, y: 12, w: 110, h: 100, name: 'BATH', light: { x: 232, y: 30 }, circuit: 4 },
  kitchen: { x: 250, y: 12, w: 140, h: 138, name: 'KITCHEN', light: { x: 370, y: 140 }, circuit: 3 },
  living: { x: 10, y: 112, w: 240, h: 110, name: 'LIVING', light: { x: 130, y: 132 }, circuit: 0 },
  garage: { x: 250, y: 150, w: 140, h: 172, name: 'GARAGE', light: { x: 290, y: 246 }, circuit: 5 },
  patio: { x: 10, y: 222, w: 240, h: 100, name: 'PATIO', light: { x: 230, y: 236 }, circuit: 5, outside: true },
};

export type OutletId = 'bed' | 'bath' | 'k1' | 'k2' | 'k3' | 'liv1' | 'liv2' | 'gar1' | 'gar2' | 'pat';
export type Outlet = { id: OutletId; room: RoomId; x: number; y: number; circuit: number; gfci: boolean; feed: OutletId | null; tripped: boolean; scorched: boolean };

/** fixed wiring of the house: outlet -> circuit, and which GFCI protects which outlet */
function freshOutlets(v: BreakerVariant | undefined): Outlet[] {
  const o = (id: OutletId, room: RoomId, x: number, y: number, circuit: number, gfci = false, feed: OutletId | null = null): Outlet => ({ id, room, x, y, circuit, gfci, feed, tripped: false, scorched: false });
  const garageFeedsBath = !!v?.gfciInGarage;
  return [
    o('bed', 'bed', 16, 78, 1),
    o('bath', 'bath', 196, 18, 4, !garageFeedsBath, garageFeedsBath ? 'gar1' : null),
    o('k1', 'kitchen', 340, 18, 2, true),
    o('k2', 'kitchen', 372, 18, 2, false, 'k1'),
    o('k3', 'kitchen', 384, 86, 3),
    o('liv1', 'living', 16, 196, 0),
    o('liv2', 'living', 244, 180, 0),
    o('gar1', 'garage', 384, 186, 5, true),
    o('gar2', 'garage', 384, 290, 5, false, 'gar1'),
    o('pat', 'patio', 120, 228, 5, false, 'gar1'),
  ];
}

export type Circuit = { label: string; amps: number; state: 'on' | 'tripped' | 'off'; pos: number; heat: number; short: boolean; lastTripSig: string | null; instant: boolean };
export const CIRCUIT_DEF: { label: string; amps: number }[] = [
  { label: 'LIVING', amps: 15 },
  { label: 'BEDROOM', amps: 15 },
  { label: 'KITCHEN CTR 1', amps: 20 },
  { label: 'KITCHEN CTR 2', amps: 20 },
  { label: 'BATH', amps: 20 },
  { label: 'GARAGE/OUT', amps: 20 },
  { label: 'FURNACE', amps: 15 },
  { label: 'FRIDGE', amps: 20 },
  { label: 'DRYER', amps: 30 },
  { label: 'A/C', amps: 30 },
];
export const capW = (c: Circuit) => c.amps * VOLTS;

export type DevKind = 'heater' | 'tv' | 'console' | 'lamp' | 'microwave' | 'toaster' | 'coffee' | 'slow' | 'hairdryer' | 'vac' | 'radio' | 'fridge' | 'lights' | 'inflatable' | 'strip' | 'charger';
export const DEV: Record<DevKind, { name: string; watts: number }> = {
  heater: { name: 'Heater', watts: 1500 },
  tv: { name: 'TV', watts: 150 },
  console: { name: 'Console', watts: 200 },
  lamp: { name: 'Lamp', watts: 60 },
  microwave: { name: 'Microwave', watts: 1200 },
  toaster: { name: 'Toaster oven', watts: 1500 },
  coffee: { name: 'Coffee', watts: 900 },
  slow: { name: 'Slow cooker', watts: 250 },
  hairdryer: { name: 'Hair dryer', watts: 1500 },
  vac: { name: 'Shop vac', watts: 1000 },
  radio: { name: 'Radio', watts: 20 },
  fridge: { name: 'Fridge', watts: 200 },
  lights: { name: 'Lights', watts: 300 },
  inflatable: { name: 'Inflatable', watts: 150 },
  strip: { name: 'Strip', watts: 0 },
  charger: { name: 'Charger', watts: 10 },
};

export type Plug = { kind: 'outlet'; id: OutletId } | { kind: 'strip'; i: number } | null;
export type Device = { kind: DevKind; x: number; y: number; plug: Plug; faulty: boolean; need: boolean };

export type Held =
  | { kind: 'device'; i: number; dx: number; dy: number; moved: boolean; start: Pt }
  | { kind: 'outlet'; id: OutletId }
  | { kind: 'breaker'; i: number | 'main'; x0: number; p0: number }
  | { kind: 'light' }
  | null;

export type Ev =
  | { type: 'sfx'; name: SfxName; vol?: number }
  | { type: 'mistake'; text: string }
  | { type: 'fail'; text: string }
  | { type: 'info'; text: string }
  | { type: 'good'; text: string }
  | { type: 'next'; idx: number }
  | { type: 'won' };

export type Spark = { x: number; y: number; life: number };

export type Sim = {
  v: BreakerVariant | undefined;
  t: number;
  problems: ProblemId[];
  idx: number;
  prob: ProblemId;
  outlets: Outlet[];
  circuits: Circuit[];
  main: { state: 'on' | 'off'; pos: number };
  devices: Device[];
  held: Held;
  pop: OutletId | null;
  /** GFCI verification: reset -> test (trips) -> reset */
  gfciStep: 0 | 1 | 2 | 3;
  called: boolean;
  okT: number;
  probT: number;
  resolved: boolean;
  resolveT: number;
  mistakes: number;
  sparks: Spark[];
  light: Pt;
  /** instant trip seen with nothing plugged into the circuit */
  emptyShortSeen: boolean;
  ev: Ev[];
  over: boolean;
};

// ---------------------------------------------------------------- layout: panel + popover

export const PANEL = { x: 6, y: 336, w: 388, h: 298 };
export const MAIN_BR = { x: 200, y: 378 };
export const BR_ROWS = [430, 470, 510, 550, 590];
/** handle travel: left column OFF x=118 .. ON x=176; right column OFF 282 .. ON 224 */
export const BR_COL = [
  { off: 118, on: 176 },
  { off: 282, on: 224 },
];
export const CALL_BTN = { x: 300, y: 362, w: 84, h: 36 };
export const POP = { x: 30, y: 26, w: 340, h: 286 };
export const POP_X = { x: POP.x + POP.w - 26, y: POP.y + 26 };
export const GF_TEST = { x: 200, y: 150 };
export const GF_RESET = { x: 200, y: 196 };

export function breakerXY(i: number, pos: number): Pt {
  const col = i % 2;
  const row = Math.floor(i / 2);
  const c = BR_COL[col];
  return { x: c.off + (c.on - c.off) * pos, y: BR_ROWS[row] };
}
export const mainXY = (pos: number): Pt => ({ x: MAIN_BR.x - 26 + 52 * pos, y: MAIN_BR.y });
/** label shown on the panel for breaker i (variants can lie) */
export function breakerLabel(s: Sim, i: number) {
  if (s.v?.mislabeled) {
    if (i === 0) return 'BEDROOM';
    if (i === 1) return 'LIVING';
  }
  return s.circuits[i].label;
}

// ---------------------------------------------------------------- scenarios

const dev = (kind: DevKind, x: number, y: number, plug: Plug, opts: Partial<Device> = {}): Device => ({ kind, x, y, plug, faulty: false, need: false, ...opts });
const at = (id: OutletId): Plug => ({ kind: 'outlet', id });

function setup(s: Sim) {
  s.outlets = freshOutlets(s.v);
  s.circuits = CIRCUIT_DEF.map((d) => ({ ...d, state: 'on', pos: 1, heat: 0, short: false, lastTripSig: null, instant: false }));
  s.main = { state: 'on', pos: 1 };
  s.gfciStep = 0;
  s.called = false;
  s.okT = 0;
  s.probT = 0;
  s.resolved = false;
  s.resolveT = 0;
  s.held = null;
  s.pop = null;
  s.sparks = [];
  s.emptyShortSeen = false;
  const trip = (i: number) => {
    s.circuits[i].state = 'tripped';
    s.circuits[i].pos = 0.5;
  };
  // every house has a few things running elsewhere
  const base: Device[] = [dev('fridge', 300, 300, at('gar2')), dev('lamp', 44, 62, at('bed')), dev('charger', 86, 62, at('bed'))];
  switch (s.prob) {
    case 'overload':
      s.devices = [...base, dev('heater', 50, 186, at('liv1'), { need: true }), dev('tv', 206, 184, at('liv2'), { need: true }), dev('console', 160, 184, at('liv2'))];
      trip(0);
      break;
    case 'gfci': {
      s.devices = [...base, dev('hairdryer', 170, 70, at('bath'), { need: true }), dev('coffee', 290, 62, at('k1'))];
      const g = s.v?.gfciInGarage ? 'gar1' : 'bath';
      s.outlets.find((o) => o.id === g)!.tripped = true;
      break;
    }
    case 'faulty':
      s.devices = [dev('lamp', 44, 62, at('bed')), dev('fridge', 300, 300, at('gar2'), { need: true }), dev('vac', 350, 216, at('gar1'), { faulty: true }), dev('radio', 312, 196, at('gar1'))];
      trip(5);
      break;
    case 'deadShort':
      s.devices = [dev('lamp', 44, 62, at('bed')), dev('fridge', 300, 300, at('gar2')), dev('radio', 312, 196, at('gar1'))];
      s.circuits[5].short = true;
      trip(5);
      break;
    case 'burning':
      s.devices = [...base, dev('lamp', 206, 184, at('liv2')), dev('tv', 50, 186, at('liv1'))];
      s.outlets.find((o) => o.id === 'liv2')!.scorched = true;
      trip(0);
      break;
    case 'holiday': {
      s.devices = [
        dev('fridge', 300, 300, at('gar2'), { need: true }),
        dev('heater', 330, 204, at('gar1'), { need: true }),
        dev('strip', 84, 270, at('pat')),
        dev('strip', 140, 290, { kind: 'strip', i: 2 }),
        dev('lights', 40, 290, { kind: 'strip', i: 2 }, { need: true }),
        dev('lights', 200, 290, { kind: 'strip', i: 3 }, { need: true }),
        dev('inflatable', 200, 256, { kind: 'strip', i: 3 }, { need: true }),
        dev('lamp', 44, 62, at('bed')),
      ];
      trip(5);
      break;
    }
    case 'kitchen':
      s.devices = [...base, dev('microwave', 274, 64, at('k1'), { need: true }), dev('toaster', 330, 64, at('k2'), { need: true }), dev('slow', 366, 52, at('k2'), { need: true }), dev('coffee', 350, 118, at('k3'), { need: true })];
      trip(2);
      break;
    case 'strips':
      s.devices = [
        ...base,
        dev('strip', 52, 190, at('liv1')),
        dev('strip', 110, 200, { kind: 'strip', i: 3 }),
        dev('heater', 170, 196, { kind: 'strip', i: 4 }, { need: true }),
        dev('tv', 214, 160, { kind: 'strip', i: 3 }, { need: true }),
        dev('console', 56, 150, { kind: 'strip', i: 3 }),
      ];
      trip(0);
      break;
  }
}

export function freshSim(v: BreakerVariant | undefined): Sim {
  const problems = v?.problems ?? ['overload', 'gfci', 'faulty'];
  const s: Sim = {
    v,
    t: 0,
    problems,
    idx: 0,
    prob: problems[0],
    outlets: [],
    circuits: [],
    main: { state: 'on', pos: 1 },
    devices: [],
    held: null,
    pop: null,
    gfciStep: 0,
    called: false,
    okT: 0,
    probT: 0,
    resolved: false,
    resolveT: 0,
    mistakes: 0,
    sparks: [],
    light: { x: 200, y: 470 },
    emptyShortSeen: false,
    ev: [],
    over: false,
  };
  setup(s);
  return s;
}

// ---------------------------------------------------------------- electrics

const outlet = (s: Sim, id: OutletId) => s.outlets.find((o) => o.id === id)!;
export const breakerOn = (s: Sim, i: number) => s.main.state === 'on' && s.circuits[i].state === 'on';
/** does this outlet have power (breaker on, GFCI upstream not tripped)? */
export function outletLive(s: Sim, id: OutletId): boolean {
  const o = outlet(s, id);
  if (!breakerOn(s, o.circuit)) return false;
  if (o.gfci && o.tripped) return false;
  if (o.feed) return outletLive(s, o.feed);
  return true;
}
/** the wall outlet a device ultimately draws from */
export function rootOutlet(s: Sim, i: number, depth = 0): OutletId | null {
  const p = s.devices[i].plug;
  if (!p || depth > 6) return null;
  if (p.kind === 'outlet') return p.id;
  return rootOutlet(s, p.i, depth + 1);
}
export const devicePowered = (s: Sim, i: number) => {
  const r = rootOutlet(s, i);
  return !!r && outletLive(s, r);
};
export const roomLit = (s: Sim, r: RoomId) => breakerOn(s, ROOMS[r].circuit);

/** watts that WOULD flow on circuit c if it were on (GFCI state respected) */
export function loadOf(s: Sim, c: number): number {
  let w = 0;
  for (const r of Object.keys(ROOMS) as RoomId[]) if (ROOMS[r].circuit === c) w += LIGHT_W;
  s.devices.forEach((d, i) => {
    const r = rootOutlet(s, i);
    if (!r) return;
    const o = outlet(s, r);
    if (o.circuit !== c) return;
    if ((o.gfci && o.tripped) || (o.feed && outlet(s, o.feed).tripped)) return;
    w += DEV[d.kind].watts;
  });
  return w;
}
function shortOn(s: Sim, c: number) {
  if (s.circuits[c].short) return true;
  return s.devices.some((d, i) => {
    if (!d.faulty) return false;
    const r = rootOutlet(s, i);
    if (!r) return false;
    const o = outlet(s, r);
    return o.circuit === c && !((o.gfci && o.tripped) || (o.feed && outlet(s, o.feed).tripped));
  });
}
function plugCount(s: Sim, c: number) {
  return s.devices.filter((_, i) => {
    const r = rootOutlet(s, i);
    return r && outlet(s, r).circuit === c;
  }).length;
}
function sig(s: Sim, c: number) {
  return s.devices
    .map((d, i) => (rootOutlet(s, i) && outlet(s, rootOutlet(s, i)!).circuit === c ? `${i}` : ''))
    .filter(Boolean)
    .join(',');
}

function emit(s: Sim, e: Ev) {
  s.ev.push(e);
}
function mistake(s: Sim, text: string) {
  s.mistakes++;
  emit(s, { type: 'mistake', text });
  if (s.v?.maxMistakes !== undefined && s.mistakes > s.v.maxMistakes) fail(s, 'Too many wrong moves around live electrics');
}
function fail(s: Sim, text: string) {
  if (s.over) return;
  s.over = true;
  s.held = null;
  emit(s, { type: 'fail', text });
}

function trip(s: Sim, c: number, why: 'short' | 'overload') {
  const cc = s.circuits[c];
  cc.state = 'tripped';
  cc.pos = 0.5;
  cc.heat = 0;
  cc.lastTripSig = sig(s, c);
  cc.instant = why === 'short';
  const p = breakerXY(c, 0.5);
  s.sparks.push({ x: p.x, y: p.y, life: 1 });
  emit(s, { type: 'sfx', name: why === 'short' ? 'spark' : 'snap' });
  if (why === 'short') {
    if (plugCount(s, c) === 0) s.emptyShortSeen = true;
    const faultyDev = s.devices.findIndex((d, i) => d.faulty && rootOutlet(s, i) && outlet(s, rootOutlet(s, i)!).circuit === c);
    if (faultyDev >= 0) s.sparks.push({ x: s.devices[faultyDev].x, y: s.devices[faultyDev].y, life: 1 });
    emit(s, { type: 'info', text: plugCount(s, c) === 0 ? 'Tripped instantly with NOTHING plugged in: a wiring fault' : 'Tripped instantly: that is a short, not an overload' });
  } else {
    const w = loadOf(s, c);
    emit(s, { type: 'info', text: `Tripped again: ${w} W on a ${capW(cc)} W circuit (${cc.amps} A × 120 V)` });
  }
}

/** called whenever a breaker is switched to ON */
function energize(s: Sim, c: number, label = true) {
  const cc = s.circuits[c];
  if (s.prob === 'burning' && outlet(s, 'liv2').circuit === c && !s.resolved) return fail(s, 'You re-powered a scorched outlet. That is how house fires start');
  const sameAsLast = cc.lastTripSig !== null && cc.lastTripSig === sig(s, c);
  if (shortOn(s, c)) {
    if (sameAsLast && cc.instant) mistake(s, 'Same setup, same short. Don\u2019t keep resetting into a fault');
    trip(s, c, 'short');
    return;
  }
  if (sameAsLast && !cc.instant && loadOf(s, c) > capW(cc)) mistake(s, 'Nothing changed since it tripped. Remove load first');
  if (label) emit(s, { type: 'sfx', name: 'clunk' });
}

// ---------------------------------------------------------------- pointer

function deviceAt(s: Sim, p: Pt): number {
  for (let i = s.devices.length - 1; i >= 0; i--) {
    const d = s.devices[i];
    if (Math.abs(p.x - d.x) < 20 && Math.abs(p.y - d.y) < 22) return i;
  }
  return -1;
}
function outletAt(s: Sim, p: Pt, r = 15): OutletId | null {
  let best: OutletId | null = null;
  let bd = r;
  for (const o of s.outlets) {
    const d = Math.hypot(p.x - o.x, p.y - o.y);
    if (d < bd) {
      bd = d;
      best = o.id;
    }
  }
  return best;
}
export const inPanel = (p: Pt) => p.y > PANEL.y;

export function down(s: Sim, p: Pt): boolean {
  if (s.over || s.resolved) return false;
  if (s.pop) {
    popDown(s, p);
    return true;
  }
  if (s.v?.dark && inPanel(p) && Math.hypot(p.x - s.light.x, p.y - s.light.y) > 64) {
    s.light = { ...p };
    s.held = { kind: 'light' };
    return true;
  }
  if (inPanel(p)) {
    if (p.x > CALL_BTN.x && p.x < CALL_BTN.x + CALL_BTN.w && p.y > CALL_BTN.y - CALL_BTN.h / 2 && p.y < CALL_BTN.y + CALL_BTN.h / 2) {
      callPro(s);
      return true;
    }
    const m = mainXY(s.main.pos);
    if (Math.abs(p.x - m.x) < 40 && Math.abs(p.y - m.y) < 22) {
      s.held = { kind: 'breaker', i: 'main', x0: p.x, p0: s.main.pos };
      return true;
    }
    for (let i = 0; i < s.circuits.length; i++) {
      const h = breakerXY(i, s.circuits[i].pos);
      if (Math.abs(p.x - h.x) < 36 && Math.abs(p.y - h.y) < 19) {
        s.held = { kind: 'breaker', i, x0: p.x, p0: s.circuits[i].pos };
        emit(s, { type: 'sfx', name: 'tap', vol: 0.5 });
        return true;
      }
    }
    if (s.v?.dark) s.held = { kind: 'light' };
    return true;
  }
  const oid = outletAt(s, p, 12);
  if (oid) {
    s.held = { kind: 'outlet', id: oid };
    return true;
  }
  const di = deviceAt(s, p);
  if (di >= 0) {
    const d = s.devices[di];
    s.held = { kind: 'device', i: di, dx: d.x - p.x, dy: d.y - p.y, moved: false, start: { ...p } };
    return true;
  }
  const o2 = outletAt(s, p, 22);
  if (o2) s.held = { kind: 'outlet', id: o2 };
  return true;
}

export function move(s: Sim, p: Pt) {
  if (s.over) return;
  const H = s.held;
  if (s.v?.dark && (H?.kind === 'light' || H?.kind === 'breaker' || !H) && inPanel(p)) s.light = { ...p };
  if (!H) return;
  if (H.kind === 'device') {
    if (!H.moved && Math.hypot(p.x - H.start.x, p.y - H.start.y) > 6) {
      H.moved = true;
      emit(s, { type: 'sfx', name: 'pickup', vol: 0.6 });
    }
    if (H.moved) {
      const d = s.devices[H.i];
      d.x = clamp(p.x + H.dx, 22, VBW - 22);
      d.y = clamp(p.y + H.dy, 24, PANEL.y - 18);
    }
    return;
  }
  if (H.kind === 'breaker') {
    if (H.i === 'main') {
      s.main.pos = clamp(H.p0 + (p.x - H.x0) / 52, 0, 1);
      return;
    }
    const col = H.i % 2;
    const span = BR_COL[col].on - BR_COL[col].off;
    s.circuits[H.i].pos = clamp(H.p0 + (p.x - H.x0) / span, 0, 1);
  }
}

export function up(s: Sim) {
  const H = s.held;
  s.held = null;
  if (!H || s.over) return;
  if (H.kind === 'outlet') {
    s.pop = H.id;
    emit(s, { type: 'sfx', name: 'pickup', vol: 0.5 });
    return;
  }
  if (H.kind === 'device') {
    if (!H.moved) {
      const o = outletAt(s, { x: s.devices[H.i].x, y: s.devices[H.i].y }, 22);
      if (o) s.pop = o;
      return;
    }
    dropDevice(s, H.i);
    return;
  }
  if (H.kind === 'breaker') {
    if (H.i === 'main') {
      const on = s.main.pos > 0.5;
      const was = s.main.state === 'on';
      s.main.state = on ? 'on' : 'off';
      s.main.pos = on ? 1 : 0;
      if (on !== was) {
        emit(s, { type: 'sfx', name: 'clunk' });
        if (!on) emit(s, { type: 'info', text: 'Main off: the whole house is dead' });
        else s.circuits.forEach((c, i) => c.state === 'on' && energize(s, i, false));
      }
      return;
    }
    releaseBreaker(s, H.i);
  }
}

function releaseBreaker(s: Sim, i: number) {
  const c = s.circuits[i];
  const pos = c.pos;
  if (c.state === 'tripped') {
    if (pos <= 0.22) {
      c.state = 'off';
      c.pos = 0;
      emit(s, { type: 'sfx', name: 'clunk', vol: 0.7 });
    } else {
      c.pos = 0.5;
      if (pos >= 0.7) emit(s, { type: 'info', text: 'It won\u2019t latch from the middle. Push it fully OFF first, then ON' });
    }
    return;
  }
  if (c.state === 'off') {
    if (pos >= 0.78) {
      c.state = 'on';
      c.pos = 1;
      energize(s, i);
    } else c.pos = 0;
    return;
  }
  if (pos <= 0.25) {
    c.state = 'off';
    c.pos = 0;
    emit(s, { type: 'sfx', name: 'clunk', vol: 0.7 });
    if (s.prob === 'burning' && i === outlet(s, 'liv2').circuit) emit(s, { type: 'good', text: 'Off and staying off' });
  } else c.pos = 1;
}

function dropDevice(s: Sim, i: number) {
  const d = s.devices[i];
  const wasPowered = devicePowered(s, i);
  // plug into the nearest free socket: wall outlet (2 sockets) or a power strip (3 sockets)
  let target: Plug = null;
  let bd = 46;
  for (const o of s.outlets) {
    const dd = Math.hypot(d.x - o.x, d.y - o.y);
    const used = s.devices.filter((q, j) => j !== i && q.plug?.kind === 'outlet' && q.plug.id === o.id).length;
    if (dd < bd && used < 2) {
      bd = dd;
      target = { kind: 'outlet', id: o.id };
    }
  }
  s.devices.forEach((q, j) => {
    if (j === i || q.kind !== 'strip') return;
    const dd = Math.hypot(d.x - q.x, d.y - q.y);
    const used = s.devices.filter((r) => r.plug?.kind === 'strip' && r.plug.i === j).length;
    if (dd < bd && used < 3 && !(q.plug?.kind === 'strip' && q.plug.i === i)) {
      bd = dd;
      target = { kind: 'strip', i: j };
    }
  });
  // anything plugged into this strip comes along
  d.plug = target;
  emit(s, { type: 'sfx', name: target ? 'drop' : 'drop', vol: target ? 1 : 0.5 });
  if (!target) {
    if (wasPowered) emit(s, { type: 'info', text: `${DEV[d.kind].name} unplugged` });
    return;
  }
  const tp = target as NonNullable<Plug>;
  if (tp.kind === 'strip') {
    if (d.kind === 'strip') mistake(s, 'Never plug a power strip into another strip. It overloads the first one');
    else if (d.kind === 'heater') mistake(s, 'Space heaters go straight into a wall outlet, never a strip or extension cord');
  }
  // plugging into a live circuit
  const r = rootOutlet(s, i);
  if (r) {
    const o = outlet(s, r);
    if (o.scorched) return mistake(s, 'Don\u2019t use a scorched outlet. It needs an electrician');
    if (outletLive(s, r) && d.faulty) {
      trip(s, o.circuit, 'short');
    }
  }
}

function popDown(s: Sim, p: Pt) {
  if (Math.hypot(p.x - POP_X.x, p.y - POP_X.y) < 24 || p.x < POP.x || p.x > POP.x + POP.w || p.y < POP.y || p.y > POP.y + POP.h) {
    s.pop = null;
    emit(s, { type: 'sfx', name: 'drop', vol: 0.4 });
    return;
  }
  const o = outlet(s, s.pop!);
  if (!o.gfci) return;
  const near = (q: Pt) => Math.abs(p.x - q.x) < 52 && Math.abs(p.y - q.y) < 20;
  if (near(GF_RESET)) {
    if (!breakerOn(s, o.circuit)) {
      emit(s, { type: 'info', text: 'No power reaches this GFCI. Check its breaker first' });
      return;
    }
    if (!o.tripped) {
      emit(s, { type: 'sfx', name: 'tap' });
      return;
    }
    o.tripped = false;
    emit(s, { type: 'sfx', name: 'clunk' });
    if (s.prob === 'gfci') {
      if (s.gfciStep === 0) {
        s.gfciStep = 1;
        emit(s, { type: 'good', text: 'Reset: power is back downstream. Now TEST it' });
      } else if (s.gfciStep === 2) {
        s.gfciStep = 3;
        emit(s, { type: 'good', text: 'It trips and resets. This GFCI protects you' });
      }
    }
    return;
  }
  if (near(GF_TEST)) {
    if (o.tripped || !breakerOn(s, o.circuit)) {
      emit(s, { type: 'info', text: 'Already off. Nothing to test until it\u2019s reset' });
      return;
    }
    o.tripped = true;
    emit(s, { type: 'sfx', name: 'snap' });
    if (s.prob === 'gfci' && s.gfciStep === 1) {
      s.gfciStep = 2;
      emit(s, { type: 'good', text: 'Click: it cut the power. That\u2019s a working GFCI. RESET it' });
    }
  }
}

function callPro(s: Sim) {
  emit(s, { type: 'sfx', name: 'beep' });
  if (s.called) return;
  if (s.prob === 'deadShort') {
    if (s.emptyShortSeen) {
      s.called = true;
      emit(s, { type: 'good', text: 'Right call: a short in the wiring. Breaker stays off' });
      return;
    }
    return mistake(s, 'Check first: unplug everything on that circuit and try it once');
  }
  if (s.prob === 'burning') {
    const c = s.circuits[outlet(s, 'liv2').circuit];
    if (c.state !== 'on') {
      s.called = true;
      emit(s, { type: 'good', text: 'Electrician booked. That circuit stays off till then' });
    }
    return;
  }
  if (s.prob === 'faulty') return mistake(s, 'A faulty appliance, not the wiring. Find it by unplugging');
  return mistake(s, 'You can fix this one yourself. Breaker or GFCI, then the load');
}

// ---------------------------------------------------------------- tick + goals

function strayChain(s: Sim) {
  return s.devices.some((d) => d.kind === 'strip' && d.plug?.kind === 'strip');
}
function heaterInStrip(s: Sim) {
  return s.devices.some((d) => d.kind === 'heater' && d.plug?.kind === 'strip');
}
function needsPowered(s: Sim) {
  return s.devices.every((d, i) => !d.need || devicePowered(s, i));
}

function goalMet(s: Sim): boolean {
  const overloaded = s.circuits.some((c, i) => breakerOn(s, i) && loadOf(s, i) > capW(c));
  switch (s.prob) {
    case 'overload':
    case 'kitchen':
      return needsPowered(s) && !overloaded;
    case 'holiday':
    case 'strips':
      return needsPowered(s) && !overloaded && !strayChain(s) && !heaterInStrip(s);
    case 'gfci':
      return s.gfciStep === 3 && needsPowered(s);
    case 'faulty':
      return needsPowered(s) && !overloaded && breakerOn(s, 5) && !s.devices.some((d, i) => d.faulty && rootOutlet(s, i));
    case 'deadShort':
    case 'burning':
      return s.called;
  }
}

export function tick(s: Sim, dt: number, playing: boolean) {
  s.t += dt;
  for (const sp of s.sparks) sp.life -= dt * 1.6;
  s.sparks = s.sparks.filter((sp) => sp.life > 0);
  if (!playing || s.over) return;
  if (s.resolved) {
    s.resolveT += dt;
    if (s.resolveT > 1.8) {
      if (s.idx + 1 < s.problems.length) {
        s.idx++;
        s.prob = s.problems[s.idx];
        setup(s);
        emit(s, { type: 'next', idx: s.idx });
      } else {
        s.over = true;
        emit(s, { type: 'won' });
      }
    }
    return;
  }
  s.probT += dt;
  // thermal overload: trips a couple of seconds after the load passes the rating
  s.circuits.forEach((c, i) => {
    if (!breakerOn(s, i)) {
      c.heat = 0;
      return;
    }
    const ratio = loadOf(s, i) / capW(c);
    if (ratio > 1) c.heat += dt * (0.4 + (ratio - 1) * 3);
    else c.heat = Math.max(0, c.heat - dt * 0.6);
    if (c.heat >= 1) trip(s, i, 'overload');
  });
  if (goalMet(s)) {
    s.okT += dt;
    if (s.okT > (s.prob === 'deadShort' || s.prob === 'burning' || s.prob === 'gfci' ? 0.6 : 2.5)) {
      s.resolved = true;
      s.resolveT = 0;
      s.pop = null;
      s.held = null;
      emit(s, { type: 'sfx', name: 'correct' });
      emit(s, { type: 'good', text: WIN_TEXT[s.prob] });
    }
  } else s.okT = 0;
}

const WIN_TEXT: Record<ProblemId, string> = {
  overload: 'Load spread out. Breaker holds',
  gfci: 'GFCI reset and tested',
  faulty: 'Bad appliance found and unplugged',
  deadShort: 'Wiring fault left for the pro',
  burning: 'Power off, pro on the way',
  holiday: 'Lights on, nothing tripping',
  kitchen: 'Both counter circuits sharing the load',
  strips: 'No chains, heater in the wall',
};

export function copy(s: Sim): { title: string; hint: string } {
  if (s.resolved) return { title: 'Fixed', hint: s.idx + 1 < s.problems.length ? 'Next problem coming\u2026' : 'All power restored' };
  const anyTripped = s.circuits.some((c) => c.state !== 'on');
  switch (s.prob) {
    case 'overload':
      return { title: 'Living room dark', hint: anyTripped ? 'Find the tripped breaker. Off, then on' : 'Keep the heater and TV running, no trips' };
    case 'gfci':
      if (s.gfciStep === 0) return { title: 'Bathroom outlet dead', hint: 'Every breaker is ON. Find the GFCI outlet' };
      if (s.gfciStep === 1) return { title: 'Bathroom outlet back', hint: 'Test it: press TEST, power should cut' };
      return { title: 'GFCI tripped by TEST', hint: 'Good. Press RESET' };
    case 'faulty':
      return { title: 'Garage dead', hint: s.circuits[5].instant ? 'Instant trip = short. Unplug all, add back one by one' : 'Reset the garage breaker' };
    case 'deadShort':
      return { title: 'Garage dead', hint: s.emptyShortSeen ? 'Trips with nothing plugged in. Who fixes that?' : 'Reset it. If it snaps off, unplug everything' };
    case 'burning':
      return { title: 'Burning smell!', hint: 'Scorched outlet. Make it safe, then get help' };
    case 'holiday':
      return { title: 'Patio lights out', hint: 'Add the watts on the garage circuit' };
    case 'kitchen':
      return { title: 'Kitchen keeps tripping', hint: 'Keep all four running on two 20 A circuits' };
    case 'strips':
      return { title: 'Living room dark', hint: 'Untangle the strips. Heater to the wall' };
  }
}

export function stars(s: Sim) {
  return clamp(3 - s.mistakes, 1, 3);
}
