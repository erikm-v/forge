import type { SfxName } from '@/src/audio/sfx';
import { RotaryTracker, clamp, type Pt } from '../shared/scene';
import type { IncidentId, ShutoffVariant } from './variants';

export const VBW = 400;
export const VBH = 640;
/** ground line outside, floor lines inside */
export const GROUND_Y = 390;
export const FLOOR_UP = 253;
export const FLOOR_MAIN = 388;
export const FLOOR_BASE = 538;
export const WALL_L = 70;
export const WALL_R = 392;
/** outside yard (unmirrored house space): people dropped here are safe */
export const YARD = { x0: -40, x1: 64, y0: 250, y1: GROUND_Y };

/** everything you can tap in the house, in unmirrored house space */
export type Spot =
  | 'main'
  | 'meter'
  | 'curb'
  | 'heaterValve'
  | 'heaterGas'
  | 'faucet'
  | 'panel'
  | 'toilet'
  | 'bathSink'
  | 'kitchenSink'
  | 'stove'
  | 'switchK'
  | 'switchE'
  | 'phoneIn'
  | 'phoneOut'
  | 'outlet'
  | 'bucket';

export const SPOTS: Record<Spot, Pt & { r: number }> = {
  main: { x: 128, y: 500, r: 22 },
  meter: { x: 96, y: 500, r: 14 },
  curb: { x: 30, y: 394, r: 24 },
  heaterValve: { x: 206, y: 420, r: 18 },
  heaterGas: { x: 222, y: 508, r: 16 },
  faucet: { x: 292, y: 452, r: 22 },
  panel: { x: 364, y: 452, r: 26 },
  toilet: { x: 108, y: 222, r: 30 },
  bathSink: { x: 188, y: 222, r: 26 },
  kitchenSink: { x: 228, y: 360, r: 28 },
  stove: { x: 322, y: 352, r: 28 },
  switchK: { x: 184, y: 318, r: 13 },
  switchE: { x: 150, y: 318, r: 13 },
  phoneIn: { x: 270, y: 334, r: 13 },
  phoneOut: { x: 32, y: 318, r: 22 },
  outlet: { x: 372, y: 330, r: 14 },
  bucket: { x: 196, y: 375, r: 14 },
};

/** spots in the basement (dangerous in a flood) */
export const BASEMENT: Spot[] = ['main', 'meter', 'heaterValve', 'heaterGas', 'faucet', 'panel'];

/** close-up views */
export type CloseId = 'main' | 'curb' | 'heaterValve' | 'heaterGas' | 'faucet' | 'panel' | 'toilet' | 'kitchenSink' | 'bathSink';
export type ValveId = 'main' | 'curb' | 'heaterValve' | 'heaterGas' | 'faucet' | 'toiletStop' | 'sinkHot' | 'sinkCold' | 'bathHot' | 'bathCold';
export type ValveKind = 'wheel' | 'lever' | 'oval' | 'faucet' | 'knob' | 'curb';
/** amt: 0 = as found (supply open / faucet shut), 1 = job done (closed / faucet open) */
export type Valve = { amt: number; turns: number; kind: ValveKind; done: boolean };

/** close-up card in screen space */
export const CU = { x: 16, y: 128, w: 368, h: 456 };
export const CU_X = { x: CU.x + CU.w - 30, y: CU.y + 30 };
export const VC = { x: 200, y: 380 };
export const LEVER_L = 118;
export const STOPS = { hot: { x: 128, y: 452 }, cold: { x: 272, y: 452 } };
export const TOILET = { stop: { x: 96, y: 500 }, flush: { x: 92, y: 236 }, bowlTop: 352 };
export const CURB_LID = { x: 200, y: 360, w: 170, h: 120 };
export const BREAKERS = { main: { x: 200, y: 232 }, rows: [304, 352, 400, 448, 496], cols: [138, 262], len: 26 };
export const BREAKER_LABELS = ['KITCHEN', 'KITCHEN CTR', 'BATH', 'BEDROOMS', 'LIVING', 'BASEMENT', 'LAUNDRY', 'FURNACE', 'DRYER', 'WATER HTR'];

export type Person = { id: 'kid' | 'adult'; x: number; y: number; home: Pt; out: boolean; walk: number };

export type Held =
  | { kind: 'valve'; id: ValveId; c: Pt; tr: RotaryTracker; wrong: number; warned: boolean; effort: number }
  | { kind: 'lever'; id: ValveId; c: Pt; warned: boolean }
  | { kind: 'lid'; dx: number; x0: number }
  | { kind: 'breaker'; which: 'main' | number; y0: number; a0: number }
  | { kind: 'person'; i: number; dx: number; dy: number }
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

export type Sim = {
  v: ShutoffVariant | undefined;
  t: number;
  incidents: IncidentId[];
  idx: number;
  inc: IncidentId;
  /** damage meter for this incident 0..1 */
  dmg: number;
  peak: number;
  /** seconds since the incident started */
  incT: number;
  resolved: boolean;
  resolveT: number;
  valves: Record<ValveId, Valve>;
  /** breaker handle 0 = ON, 1 = OFF */
  brMain: number;
  br: number[];
  close: CloseId | null;
  lid: number;
  held: Held;
  people: Person[];
  called: boolean;
  callT: number;
  /** burst spray strength 0..1 */
  spray: number;
  snapped: boolean;
  seizedNote: number;
  overkill: boolean;
  mistakes: number;
  light: Pt;
  bowl: number;
  flushT: number;
  ev: Ev[];
  over: boolean;
};

const BASE: IncidentId[] = ['burst', 'toilet', 'gas'];

function freshValves(v: ShutoffVariant | undefined): Record<ValveId, Valve> {
  const mk = (kind: ValveKind, turns: number): Valve => ({ amt: 0, turns, kind, done: false });
  return {
    main: v?.main === 'ball' ? mk('lever', 0.25) : mk('wheel', 4),
    curb: mk('curb', 0.25),
    heaterValve: mk('wheel', 3),
    heaterGas: mk('knob', 0.25),
    faucet: mk('faucet', 0.5),
    toiletStop: mk('oval', 2),
    sinkHot: mk('oval', 2),
    sinkCold: mk('oval', 2),
    bathHot: mk('oval', 2),
    bathCold: mk('oval', 2),
  };
}

function freshPeople(): Person[] {
  return [
    { id: 'kid', x: 318, y: 248, home: { x: 318, y: 248 }, out: false, walk: 0 },
    { id: 'adult', x: 118, y: 384, home: { x: 118, y: 384 }, out: false, walk: 0 },
  ];
}

export function freshSim(v: ShutoffVariant | undefined): Sim {
  const incidents = v?.incidents ?? BASE;
  const s: Sim = {
    v,
    t: 0,
    incidents,
    idx: 0,
    inc: incidents[0],
    dmg: 0,
    peak: 0,
    incT: 0,
    resolved: false,
    resolveT: 0,
    valves: freshValves(v),
    brMain: 0,
    br: BREAKER_LABELS.map(() => 0),
    close: null,
    lid: 0,
    held: null,
    people: freshPeople(),
    called: false,
    callT: 0,
    spray: 0,
    snapped: false,
    seizedNote: 0,
    overkill: false,
    mistakes: 0,
    light: { x: 200, y: 330 },
    bowl: 0.55,
    flushT: 0,
    ev: [],
    over: false,
  };
  startIncident(s, 0);
  return s;
}

function startIncident(s: Sim, idx: number) {
  s.idx = idx;
  s.inc = s.incidents[idx];
  s.dmg = s.inc === 'flood' ? 0.25 : 0;
  s.incT = 0;
  s.resolved = false;
  s.resolveT = 0;
  s.valves = freshValves(s.v);
  s.brMain = 0;
  s.br = BREAKER_LABELS.map(() => 0);
  s.close = null;
  s.lid = 0;
  s.held = null;
  s.people = freshPeople();
  s.called = false;
  s.callT = 0;
  s.spray = s.inc === 'burst' ? 1 : 0;
  s.snapped = false;
  s.seizedNote = 0;
  s.bowl = s.inc === 'toilet' ? 0.62 : 0.5;
  s.flushT = 0;
}

const rate = (s: Sim) => s.v?.rate ?? 1;
export const isMirror = (s: Sim) => !!s.v?.mirror;
/** screen x of a house-space x */
export const mx = (s: Sim, x: number) => (isMirror(s) ? VBW - x : x);
export const toHouse = (s: Sim, p: Pt): Pt => (isMirror(s) ? { x: VBW - p.x, y: p.y } : p);

/** water from the street reaches the house */
export const supplyOn = (s: Sim) => !s.valves.main.done && !s.valves.curb.done;
export const powerOn = (s: Sim) => s.brMain < 0.5;
export const kitchenLive = (s: Sim) => powerOn(s) && s.br[0] < 0.5 && s.br[1] < 0.5;
export const allOut = (s: Sim) => s.people.every((p) => p.out);
/** the phone in the yard is usable */
export const phoneOutside = (s: Sim) => (s.inc === 'gas' && allOut(s)) || (s.inc === 'flood' && !supplyOn(s));
export const floodLevel = (s: Sim) => (s.inc === 'flood' ? 0.55 + s.dmg * 0.45 : s.inc === 'burst' ? s.dmg : s.inc === 'heater' ? s.dmg * 0.4 : 0);

function emit(s: Sim, e: Ev) {
  s.ev.push(e);
}
function mistake(s: Sim, text: string) {
  s.mistakes++;
  emit(s, { type: 'mistake', text });
}
function fail(s: Sim, text: string) {
  if (s.over) return;
  s.over = true;
  s.held = null;
  emit(s, { type: 'fail', text });
}

/** headline + one short line for the HintBar */
export function copy(s: Sim): { title: string; hint: string } {
  const v = s.valves;
  if (s.resolved) return { title: 'Under control', hint: s.idx + 1 < s.incidents.length ? 'Next emergency coming\u2026' : 'House is safe' };
  switch (s.inc) {
    case 'burst':
      if (s.v?.seized && (s.seizedNote > 0 || s.snapped) && supplyOn(s)) return { title: 'Burst pipe!', hint: 'Main is stuck. Try the curb stop outside' };
      if (supplyOn(s)) return { title: 'Burst pipe!', hint: 'Shut off the water to the whole house' };
      return { title: 'Burst pipe', hint: 'Water off. Now drain the pipes at the lowest tap' };
    case 'toilet':
      return { title: 'Toilet overflowing!', hint: 'Stop the water feeding this toilet' };
    case 'gas':
      if (!allOut(s)) return { title: 'Smell gas', hint: 'Rotten eggs. Get everyone out. Touch nothing' };
      return { title: 'Everyone out', hint: s.called ? 'Help is on the way' : 'Now call the gas company from outside' };
    case 'heater':
      if (!v.heaterValve.done && supplyOn(s)) return { title: 'Heater leaking', hint: 'Stop the water going into the heater' };
      return { title: 'Heater leaking', hint: v.heaterGas.done ? 'Done' : 'Water off. Now shut its fuel off' };
    case 'sink':
      return { title: 'Sink line split', hint: 'Stop this one leak, keep the house\u2019s water on' };
    case 'outlet':
      return { title: 'Outlet smoking!', hint: 'Kill the power to it. Safely' };
    case 'flood':
      if (supplyOn(s)) return { title: 'Basement flooded', hint: 'Water is at the outlets. Stop the water safely' };
      return { title: 'Basement flooded', hint: s.called ? 'Help is on the way' : 'Call the power company from outside' };
  }
}

// ---------------------------------------------------------------- taps in the house

/** what a house-view tap hits (screen point) */
export function spotAt(s: Sim, p: Pt): Spot | null {
  const h = toHouse(s, p);
  let best: Spot | null = null;
  let bd = 1e9;
  for (const k of Object.keys(SPOTS) as Spot[]) {
    if (k === 'phoneOut' && !phoneOutside(s)) continue;
    if (k === 'bucket' && s.inc !== 'outlet') continue;
    const sp = SPOTS[k];
    const d = Math.hypot(h.x - sp.x, h.y - sp.y);
    if (d < sp.r + 6 && d < bd) {
      bd = d;
      best = k;
    }
  }
  return best;
}

function personAt(s: Sim, p: Pt): number {
  const h = toHouse(s, p);
  for (let i = 0; i < s.people.length; i++) {
    const q = s.people[i];
    if (q.out) continue;
    if (Math.abs(h.x - q.x) < 20 && h.y < q.y + 6 && h.y > q.y - 46) return i;
  }
  return -1;
}

function openClose(s: Sim, id: CloseId) {
  s.close = id;
  s.held = null;
  emit(s, { type: 'sfx', name: 'pickup', vol: 0.6 });
}

function tapSpot(s: Sim, k: Spot) {
  const inc = s.inc;
  // gas: anything that can spark ends it, fiddling costs time
  if (inc === 'gas' && !s.resolved) {
    if (k === 'switchK' || k === 'switchE') return fail(s, 'Flipping a switch can spark. With gas in the air that is an explosion');
    if (k === 'stove') return fail(s, 'Touching the stove knobs can click the igniter. Never with gas in the air');
    if (k === 'panel') return fail(s, 'A breaker can arc when switched. Touch nothing electrical, just get out');
    if (k === 'outlet') return fail(s, 'Unplugging can spark. Leave everything as it is and get out');
    if (k === 'phoneIn') return mistake(s, 'Don\u2019t call from inside. Get out first, then call from outside');
    if (k === 'phoneOut') {
      if (!allOut(s)) return;
      if (!s.called) {
        s.called = true;
        emit(s, { type: 'good', text: 'Calling the gas company from outside' });
        emit(s, { type: 'sfx', name: 'beep' });
      }
      return;
    }
    return mistake(s, 'Don\u2019t hunt for the leak or fix things. Get everyone out first');
  }
  if (inc === 'flood' && !s.resolved) {
    if (BASEMENT.includes(k)) return fail(s, 'Never step into water that may be live. That basement could kill you');
    if (k === 'phoneOut') {
      if (supplyOn(s)) return;
      if (!s.called) {
        s.called = true;
        emit(s, { type: 'good', text: 'Calling the power company to cut the power' });
        emit(s, { type: 'sfx', name: 'beep' });
      }
      return;
    }
  }
  if (inc === 'outlet' && !s.resolved) {
    if (k === 'bucket') return fail(s, 'Water conducts electricity. You could be shocked and spread the fire');
    if (k === 'outlet') return mistake(s, 'Don\u2019t touch a smoking outlet. Kill its power at the panel');
  }
  if (k === 'panel' && floodLevel(s) > 0.42) return fail(s, 'You stood in water to reach the panel. Never touch electrics while wet');
  switch (k) {
    case 'main':
    case 'curb':
    case 'heaterValve':
    case 'heaterGas':
    case 'faucet':
    case 'panel':
    case 'toilet':
    case 'kitchenSink':
    case 'bathSink':
      return openClose(s, k);
    case 'meter':
      return emit(s, { type: 'info', text: 'The water meter. The main shutoff sits right beside it' });
    case 'switchK':
    case 'switchE':
      return emit(s, { type: 'info', text: s.v?.dark ? 'Power\u2019s out. Use the flashlight' : 'Light switch' });
    case 'stove':
      return emit(s, { type: 'info', text: 'Gas stove' });
    case 'phoneIn':
      return emit(s, { type: 'info', text: 'Phone' });
    case 'outlet':
      return emit(s, { type: 'info', text: 'Kitchen outlet' });
    default:
      return;
  }
}

// ---------------------------------------------------------------- close-up controls

/** valve centres shown in a close-up */
export function closeValves(s: Sim): { id: ValveId; c: Pt }[] {
  switch (s.close) {
    case 'main':
      return [{ id: 'main', c: VC }];
    case 'curb':
      return [{ id: 'curb', c: VC }];
    case 'heaterValve':
      return [{ id: 'heaterValve', c: VC }];
    case 'heaterGas':
      return [{ id: 'heaterGas', c: VC }];
    case 'faucet':
      return [{ id: 'faucet', c: { x: VC.x, y: VC.y - 40 } }];
    case 'toilet':
      return [{ id: 'toiletStop', c: TOILET.stop }];
    case 'kitchenSink':
      return [
        { id: 'sinkHot', c: STOPS.hot },
        { id: 'sinkCold', c: STOPS.cold },
      ];
    case 'bathSink':
      return [
        { id: 'bathHot', c: STOPS.hot },
        { id: 'bathCold', c: STOPS.cold },
      ];
    default:
      return [];
  }
}

/** lever angle in radians: 0 along the pipe (pointing right), +PI/2 across (pointing down) */
export const leverAngle = (vl: Valve) => vl.amt * (Math.PI / 2);
export const leverTip = (vl: Valve, c: Pt): Pt => ({ x: c.x + Math.cos(leverAngle(vl)) * LEVER_L, y: c.y + Math.sin(leverAngle(vl)) * LEVER_L });
export const breakerHandle = (which: 'main' | number, a: number): Pt => {
  if (which === 'main') return { x: BREAKERS.main.x, y: BREAKERS.main.y - 16 + a * 32 };
  const col = which % 2;
  const row = Math.floor(which / 2);
  return { x: BREAKERS.cols[col], y: BREAKERS.rows[row] - 10 + a * 20 };
};

function downClose(s: Sim, p: Pt): boolean {
  if (Math.hypot(p.x - CU_X.x, p.y - CU_X.y) < 26 || p.y < CU.y - 4 || p.y > CU.y + CU.h + 4 || p.x < CU.x - 4 || p.x > CU.x + CU.w + 4) {
    s.close = null;
    s.held = null;
    emit(s, { type: 'sfx', name: 'drop', vol: 0.5 });
    return true;
  }
  if (s.close === 'panel') {
    const mh = breakerHandle('main', s.brMain);
    if (Math.abs(p.x - mh.x) < 46 && Math.abs(p.y - mh.y) < 34) {
      s.held = { kind: 'breaker', which: 'main', y0: p.y, a0: s.brMain };
      return true;
    }
    for (let i = 0; i < s.br.length; i++) {
      const h = breakerHandle(i, s.br[i]);
      if (Math.abs(p.x - h.x) < 58 && Math.abs(p.y - h.y) < 22) {
        s.held = { kind: 'breaker', which: i, y0: p.y, a0: s.br[i] };
        return true;
      }
    }
    return true;
  }
  if (s.close === 'toilet' && Math.hypot(p.x - TOILET.flush.x, p.y - TOILET.flush.y) < 26) {
    if (s.inc === 'toilet' && !s.resolved) {
      s.bowl = Math.min(1.2, s.bowl + 0.28);
      s.dmg = Math.min(0.99, s.dmg + 0.18);
      s.flushT = 1;
      emit(s, { type: 'sfx', name: 'whoosh' });
      mistake(s, 'Flushing a clogged toilet sends a whole tank more into the bowl');
    } else emit(s, { type: 'info', text: 'Flush handle' });
    return true;
  }
  if (s.close === 'curb' && s.lid < 1) {
    if (Math.abs(p.x - (CURB_LID.x + s.lid * 160)) < CURB_LID.w / 2 + 10 && Math.abs(p.y - CURB_LID.y) < CURB_LID.h / 2 + 10) {
      s.held = { kind: 'lid', dx: p.x, x0: s.lid };
      emit(s, { type: 'sfx', name: 'creak', vol: 0.5 });
    }
    return true;
  }
  for (const { id, c } of closeValves(s)) {
    const vl = s.valves[id];
    if (vl.kind === 'lever' || vl.kind === 'curb' || vl.kind === 'knob') {
      const tip = leverTip(vl, c);
      const reach = vl.kind === 'knob' ? 70 : 40;
      if (Math.hypot(p.x - tip.x, p.y - tip.y) < reach || Math.hypot(p.x - c.x, p.y - c.y) < 50) {
        s.held = { kind: 'lever', id, c, warned: false };
        return true;
      }
    } else {
      const r = vl.kind === 'wheel' ? 96 : vl.kind === 'faucet' ? 70 : 56;
      if (Math.hypot(p.x - c.x, p.y - c.y) < r) {
        const tr = new RotaryTracker();
        tr.start(p, c);
        s.held = { kind: 'valve', id, c, tr, wrong: 0, warned: false, effort: 0 };
        return true;
      }
    }
  }
  return true;
}

function valveDone(s: Sim, id: ValveId) {
  const vl = s.valves[id];
  if (vl.done) return;
  vl.done = true;
  vl.amt = 1;
  emit(s, { type: 'sfx', name: 'clunk' });
  const inc = s.inc;
  const supplyWide = id === 'main' || id === 'curb';
  if (id === 'faucet') {
    emit(s, { type: supplyOn(s) && inc === 'burst' ? 'info' : 'good', text: supplyOn(s) && inc === 'burst' ? 'Tap open, but the supply is still on' : 'Tap open: the pipes drain, the spray dies' });
    return;
  }
  if (id === 'heaterGas') {
    emit(s, { type: inc === 'heater' ? 'good' : 'info', text: inc === 'heater' ? 'Gas control OFF: the burner can\u2019t fire on an empty tank' : 'Heater gas off' });
    return;
  }
  if (inc === 'burst') {
    if (supplyWide) emit(s, { type: 'good', text: id === 'curb' ? 'Curb stop closed: the whole house is off' : 'Main closed: water off to the whole house' });
    else mistake(s, id === 'heaterValve' ? 'That only feeds the water heater. The main is where the line comes in' : 'That stop only feeds one fixture. The burst is on the main line');
  } else if (inc === 'toilet') {
    if (id === 'toiletStop') emit(s, { type: 'good', text: 'Stop valve closed: the tank stops refilling' });
    else if (supplyWide) {
      s.overkill = true;
      emit(s, { type: 'info', text: 'Works, but the whole house is dry. The toilet stop was enough' });
    } else mistake(s, 'Wrong valve. The toilet has its own stop on the wall behind it');
  } else if (inc === 'sink') {
    if (id === 'sinkCold') emit(s, { type: 'good', text: 'Cold stop closed: leak stopped, house still has water' });
    else if (id === 'sinkHot') mistake(s, 'That is the hot line (left). The split line is the cold one');
    else if (supplyWide) {
      s.overkill = true;
      emit(s, { type: 'info', text: 'Works, but the whole house is dry. The sink stop was enough' });
    } else mistake(s, 'Wrong fixture. The leak is under the kitchen sink');
  } else if (inc === 'heater') {
    if (id === 'heaterValve' || supplyWide) emit(s, { type: 'good', text: 'Cold inlet closed: no more water into the tank' });
    else mistake(s, 'Wrong valve. The heater\u2019s cold inlet is on top of the tank');
  } else if (inc === 'flood') {
    if (id === 'curb') emit(s, { type: 'good', text: 'Curb stop closed from the yard. Nobody went near the water' });
  } else if (inc === 'outlet') {
    emit(s, { type: 'info', text: 'Water valves won\u2019t stop an electrical fire' });
  }
}

function moveClose(s: Sim, p: Pt) {
  const H = s.held;
  if (!H) return;
  if (H.kind === 'lid') {
    s.lid = clamp(H.x0 + (p.x - H.dx) / 160, 0, 1);
    return;
  }
  if (H.kind === 'breaker') {
    const span = H.which === 'main' ? 32 : 20;
    const a = clamp(H.a0 + (p.y - H.y0) / span, 0, 1);
    if (H.which === 'main') s.brMain = a;
    else s.br[H.which] = a;
    return;
  }
  if (H.kind === 'lever') {
    const vl = s.valves[H.id];
    if (vl.done && H.id !== 'heaterGas') return;
    let a = Math.atan2(p.y - H.c.y, p.x - H.c.x);
    if (a < -Math.PI / 2) a += Math.PI * 2;
    if (a < -0.25 && !H.warned) {
      H.warned = true;
      emit(s, { type: 'info', text: vl.kind === 'knob' ? 'Other way: clockwise toward OFF' : 'The stop pin blocks that way. Quarter turn clockwise' });
    }
    const k = clamp(a / (Math.PI / 2), 0, 1);
    if (k > vl.amt && k - vl.amt > 0.02) emit(s, { type: 'sfx', name: 'creak', vol: 0.25 });
    vl.amt = Math.max(vl.amt, Math.min(k, vl.amt + 0.35));
    if (vl.amt >= 0.97) valveDone(s, H.id);
    return;
  }
  if (H.kind === 'valve') {
    const vl = s.valves[H.id];
    const d = H.tr.move(p, H.c, 14);
    if (!d) return;
    const opens = vl.kind === 'faucet';
    // closing = clockwise (positive) for supply valves; the faucet opens counterclockwise
    const prog = opens ? -d : d;
    if (H.id === 'main' && s.v?.seized && !s.snapped) {
      if (prog > 0) {
        H.effort += prog;
        s.seizedNote += prog;
        if (Math.random() < 0.3) emit(s, { type: 'sfx', name: 'creak', vol: 0.5 });
        if (s.seizedNote > Math.PI * 2 && s.seizedNote - prog <= Math.PI * 2) emit(s, { type: 'info', text: 'Rusted solid. Forcing an old valve can snap it' });
        if (s.seizedNote > Math.PI * 7) {
          s.snapped = true;
          emit(s, { type: 'sfx', name: 'snap' });
          mistake(s, 'Snapped the stem. Now it leaks worse. Use the curb stop');
          s.held = null;
        }
      }
      return;
    }
    if (H.id === 'main' && s.snapped) return;
    if (vl.done) return;
    if (prog < 0 && vl.amt <= 0.001) {
      H.wrong += -prog;
      if (H.wrong > Math.PI * 0.6 && !H.warned) {
        H.warned = true;
        if (opens) emit(s, { type: 'info', text: 'Already shut. Lefty-loosey: counterclockwise opens it' });
        else mistake(s, 'Counterclockwise opens it wider. Righty-tighty: clockwise closes');
      }
      return;
    }
    vl.amt = clamp(vl.amt + prog / (Math.PI * 2 * vl.turns), 0, 1);
    if (Math.abs(d) > 0.05) emit(s, { type: 'sfx', name: 'ratchet', vol: 0.25 });
    if (vl.amt >= 0.995) valveDone(s, H.id);
  }
}

function releaseClose(s: Sim) {
  const H = s.held;
  if (H?.kind === 'lid') {
    if (s.lid > 0.5) s.lid = 1;
    else s.lid = 0;
  }
  if (H?.kind === 'breaker') {
    const a = H.which === 'main' ? s.brMain : s.br[H.which];
    const off = a > 0.5;
    if (H.which === 'main') s.brMain = off ? 1 : 0;
    else s.br[H.which] = off ? 1 : 0;
    if (off !== H.a0 > 0.5) {
      emit(s, { type: 'sfx', name: 'clunk' });
      breakerChanged(s, H.which, off);
    }
  }
  if (H?.kind === 'lever') {
    const vl = s.valves[H.id];
    if (!vl.done && vl.amt < 0.97) emit(s, { type: 'info', text: vl.kind === 'knob' ? 'Turn it all the way to OFF' : 'All the way: a full quarter turn' });
  }
  s.held = null;
}

function breakerChanged(s: Sim, which: 'main' | number, off: boolean) {
  if (!off) return;
  if (s.inc === 'outlet' && !s.resolved) {
    if (which === 'main' || which === 0 || which === 1) emit(s, { type: 'good', text: which === 'main' ? 'Main breaker off: the whole house is dead' : 'Kitchen circuit off' });
    else emit(s, { type: 'info', text: `${BREAKER_LABELS[which as number]} off, but the outlet is still smoking` });
  } else if (s.inc === 'burst' || s.inc === 'toilet' || s.inc === 'sink') {
    emit(s, { type: 'info', text: 'Power off won\u2019t stop water' });
  } else if (s.inc === 'heater' && which === 9) {
    emit(s, { type: 'info', text: 'This heater runs on gas. Use its gas control' });
  }
}

// ---------------------------------------------------------------- pointer entry points

export function down(s: Sim, p: Pt): boolean {
  if (s.over || s.resolved) return false;
  if (s.close) return downClose(s, p);
  if (s.v?.dark && Math.hypot(p.x - s.light.x, p.y - s.light.y) > 70) {
    s.light = { ...p };
    s.held = { kind: 'light' };
    return true;
  }
  const pi = s.inc === 'gas' ? personAt(s, p) : -1;
  if (pi >= 0) {
    const q = s.people[pi];
    const h = toHouse(s, p);
    s.held = { kind: 'person', i: pi, dx: q.x - h.x, dy: q.y - h.y };
    emit(s, { type: 'sfx', name: 'pickup' });
    return true;
  }
  const k = spotAt(s, p);
  if (s.v?.dark) s.held = { kind: 'light' };
  if (k) tapSpot(s, k);
  return true;
}

export function move(s: Sim, p: Pt) {
  if (s.over) return;
  if (s.v?.dark && !s.close) s.light = { ...p };
  const H = s.held;
  if (!H) return;
  if (H.kind === 'person') {
    const q = s.people[H.i];
    const h = toHouse(s, p);
    q.x = h.x + H.dx;
    q.y = h.y + H.dy;
    return;
  }
  if (s.close) moveClose(s, p);
}

export function up(s: Sim) {
  const H = s.held;
  if (H?.kind === 'person') {
    const q = s.people[H.i];
    if (q.x > YARD.x0 && q.x < YARD.x1 && q.y > YARD.y0 && q.y < YARD.y1 + 20) {
      q.out = true;
      q.x = 14 + H.i * 26;
      q.y = GROUND_Y - 2;
      emit(s, { type: 'sfx', name: 'step' });
      emit(s, { type: 'good', text: allOut(s) ? 'Everyone\u2019s out. Now call' : 'Out the front door. Keep going' });
    } else {
      q.walk = 1;
    }
    s.held = null;
    return;
  }
  if (s.close) return releaseClose(s);
  s.held = null;
}

// ---------------------------------------------------------------- tick

export function tick(s: Sim, dt: number, playing: boolean) {
  s.t += dt;
  for (const q of s.people) {
    if (q.walk > 0 && !(s.held?.kind === 'person' && s.people[s.held.i] === q)) {
      q.x += (q.home.x - q.x) * Math.min(1, dt * 6);
      q.y += (q.home.y - q.y) * Math.min(1, dt * 6);
      if (Math.hypot(q.x - q.home.x, q.y - q.home.y) < 1) q.walk = 0;
    }
  }
  s.flushT = Math.max(0, s.flushT - dt);
  if (!playing || s.over) return;
  if (s.resolved) {
    s.resolveT += dt;
    s.dmg = Math.max(0, s.dmg - dt * 0.15);
    if (s.resolveT > 1.8) {
      if (s.idx + 1 < s.incidents.length) {
        startIncident(s, s.idx + 1);
        emit(s, { type: 'next', idx: s.idx });
      } else {
        s.over = true;
        emit(s, { type: 'won' });
      }
    }
    return;
  }
  s.incT += dt;
  const r = rate(s) * dt;
  const v = s.valves;
  let fill = 0;
  switch (s.inc) {
    case 'burst': {
      const target = supplyOn(s) ? (s.snapped ? 1.4 : 1) : v.faucet.done ? 0 : 0.18;
      s.spray += (target - s.spray) * Math.min(1, dt * (supplyOn(s) ? 3 : 0.8));
      fill = (s.spray / 42) * r;
      if (!supplyOn(s) && v.faucet.done && s.spray < 0.05) resolve(s);
      break;
    }
    case 'toilet': {
      const feeding = supplyOn(s) && !v.toiletStop.done;
      if (feeding) s.bowl = Math.min(1.25, s.bowl + r * 0.03);
      else s.bowl = Math.max(0.5, s.bowl - dt * 0.02);
      fill = s.bowl > 1 ? r / 18 : 0;
      if (!feeding) resolve(s);
      break;
    }
    case 'gas':
      fill = r / 75;
      if (allOut(s) && s.called) {
        s.callT += dt;
        if (s.callT > 1) resolve(s);
      }
      break;
    case 'heater':
      fill = supplyOn(s) && !v.heaterValve.done ? r / 50 : 0;
      if ((!supplyOn(s) || v.heaterValve.done) && v.heaterGas.done) resolve(s);
      break;
    case 'sink':
      fill = supplyOn(s) && !v.sinkCold.done ? r / 45 : 0;
      if (!supplyOn(s) || v.sinkCold.done) resolve(s);
      break;
    case 'outlet':
      fill = kitchenLive(s) ? r / 36 : 0;
      if (!kitchenLive(s)) resolve(s);
      break;
    case 'flood':
      fill = supplyOn(s) ? r / 55 : 0;
      if (!supplyOn(s) && s.called) {
        s.callT += dt;
        if (s.callT > 1) resolve(s);
      }
      break;
  }
  s.dmg = Math.min(1, s.dmg + fill);
  s.peak = Math.max(s.peak, s.dmg);
  if (s.dmg >= 1) fail(s, FAIL_TEXT[s.inc]);
  if (s.v?.maxMistakes !== undefined && s.mistakes > s.v.maxMistakes) fail(s, 'Too many wrong moves. In a real emergency every one costs');
}

const FAIL_TEXT: Record<IncidentId, string> = {
  burst: 'The basement flooded. Know where the main is before you need it',
  toilet: 'The bathroom flooded. Close the stop valve behind the toilet',
  gas: 'Too long inside a gas-filled house. Leave first, call from outside',
  heater: 'The heater emptied across the floor. Close its cold inlet',
  sink: 'The cabinet and floor are soaked. Close the stop under the sink',
  outlet: 'The outlet caught fire. Breaker off at the panel, fast',
  flood: 'The water reached the panel. Shut off outside and call the utility',
};

function resolve(s: Sim) {
  if (s.resolved) return;
  s.resolved = true;
  s.resolveT = 0;
  s.close = null;
  s.held = null;
  emit(s, { type: 'sfx', name: 'correct' });
}

export function stars(s: Sim) {
  return clamp(3 - s.mistakes - (s.overkill ? 1 : 0) - (s.peak > 0.75 ? 1 : 0), 1, 3);
}

/** where the player should look if stuck for a while (screen space), or null */
export function helpAt(s: Sim): Pt | null {
  if (s.resolved || s.incT < 14 || s.v?.dark || s.v?.mirror) return null;
  const sp = (k: Spot): Pt => ({ x: mx(s, SPOTS[k].x), y: SPOTS[k].y });
  const v = s.valves;
  if (s.close) return null;
  switch (s.inc) {
    case 'burst':
      if (supplyOn(s)) return s.v?.seized && s.seizedNote > 0 ? sp('curb') : sp('main');
      return sp('faucet');
    case 'toilet':
      return sp('toilet');
    case 'gas': {
      const q = s.people.find((p) => !p.out);
      return q ? { x: mx(s, q.x), y: q.y - 20 } : sp('phoneOut');
    }
    case 'heater':
      return supplyOn(s) && !v.heaterValve.done ? sp('heaterValve') : sp('heaterGas');
    case 'sink':
      return sp('kitchenSink');
    case 'outlet':
      return sp('panel');
    case 'flood':
      return supplyOn(s) ? sp('curb') : sp('phoneOut');
  }
}
