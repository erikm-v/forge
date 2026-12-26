import type { SfxName } from '@/src/audio/sfx';
import { RotaryTracker, clamp, type Pt } from '../shared/scene';
import type { JobId, PlungerVariant } from './variants';

export const VBW = 400;
export const VBH = 640;
export const RACK_Y = 588;

export type ToolId = 'cup' | 'flange' | 'rag' | 'auger' | 'closet' | 'zip' | 'bucket' | 'chem' | 'dye' | 'flapperNew';
export const TOOL_NAME: Record<ToolId, string> = {
  cup: 'Cup plunger',
  flange: 'Flange plunger',
  rag: 'Wet rag',
  auger: 'Hand auger',
  closet: 'Toilet auger',
  zip: 'Zip tool',
  bucket: 'Bucket',
  chem: 'Drain cleaner',
  dye: 'Food dye',
  flapperNew: 'New flapper',
};
const RACKS: Record<JobId, ToolId[]> = {
  sink: ['cup', 'flange', 'rag', 'chem'],
  deep: ['cup', 'flange', 'rag', 'auger', 'chem'],
  double: ['cup', 'flange', 'rag', 'chem'],
  toilet: ['cup', 'flange', 'closet', 'chem'],
  auger: ['cup', 'flange', 'auger', 'closet', 'chem'],
  overflow: ['cup', 'flange', 'chem'],
  running: ['dye', 'flapperNew'],
  flapper: ['dye', 'flapperNew'],
  tub: ['cup', 'zip', 'chem'],
  trap: ['bucket', 'chem'],
};
export type Scene = 'sink' | 'double' | 'toilet' | 'tank' | 'tub' | 'trap';
export const SCENE_OF: Record<JobId, Scene> = { sink: 'sink', deep: 'sink', double: 'double', toilet: 'toilet', auger: 'toilet', overflow: 'toilet', running: 'tank', flapper: 'tank', tub: 'tub', trap: 'trap' };

// ---------------------------------------------------------------- geometry (screen space)
/** basin: water fraction 0 (empty) .. 1 (brim) maps to y = bottom - w * depth */
export const SINK = { x0: 70, x1: 330, rim: 172, bottom: 292, drain: { x: 200, y: 292 }, ovf: { x: 104, y: 200 }, faucet: { x: 300, y: 128 } };
export const DOUBLE = { rim: 172, bottom: 292, drains: [{ x: 115, y: 292 }, { x: 285, y: 292 }], faucet: { x: 200, y: 120 } };
export const TOILET = { tank: { x: 34, y: 132, w: 118, h: 112 }, rim: 272, outlet: { x: 262, y: 386 }, flush: { x: 50, y: 150 }, stop: { x: 56, y: 478 }, flapper: { x: 116, y: 232 }, crank: { x: 262, y: 176 } };
export const TANK = { x: 40, y: 104, w: 250, h: 338, ovfX: 222, ovfTop: 214, fillX: 92, seat: { x: 252, y: 430 }, arm: { x: 252, y: 158 }, flush: { x: 26, y: 150 }, stop: { x: 74, y: 506 }, bowl: { x: 350, y: 506 } };
export const INCH = 24;
export const TUB = { x0: 30, x1: 370, rim: 232, bottom: 362, drain: { x: 300, y: 364 }, ovf: { x: 352, y: 262 } };
export const TRAP = { basinY: 150, nutA: { x: 200, y: 300 }, nutB: { x: 282, y: 342 }, bucket: { x: 240, y: 498 }, faucet: { x: 330, y: 74 } };
export const CRANK_R = 44;
export const AUGER_C: Record<string, Pt> = { sink: { x: 200, y: 214 }, toilet: { x: 262, y: 176 } };

export type Ev =
  | { type: 'sfx'; name: SfxName; vol?: number }
  | { type: 'mistake'; text: string }
  | { type: 'fail'; text: string }
  | { type: 'info'; text: string }
  | { type: 'good'; text: string }
  | { type: 'next'; idx: number }
  | { type: 'won' };

export type Held =
  | { kind: 'tool'; id: ToolId; x: number; y: number }
  | { kind: 'plunger'; y0: number; s0: number }
  | { kind: 'crank'; c: Pt; tr: RotaryTracker; what: 'auger' | 'stop' | 'nutA' | 'nutB' }
  | { kind: 'float'; dy: number }
  | { kind: 'clip'; dy: number }
  | { kind: 'lid'; dx: number; dy: number; x0: number; y0: number }
  | { kind: 'stopper' }
  | { kind: 'zip'; y0: number; d0: number }
  | { kind: 'oldFlapper'; x: number; y: number }
  | { kind: 'trap'; y0: number; off0: number }
  | { kind: 'gunk'; x: number; y: number }
  | null;

export type Drop = { x: number; y: number; vx: number; vy: number; life: number };

export type Sim = {
  v: PlungerVariant | undefined;
  t: number;
  jobs: JobId[];
  idx: number;
  job: JobId;
  scene: Scene;
  rack: ToolId[];
  held: Held;
  mistakes: number;
  resolved: boolean;
  resolveT: number;
  jobT: number;
  ev: Ev[];
  over: boolean;
  drops: Drop[];
  bubbles: number;
  // basin / bowl
  water: number;
  faucet: boolean;
  overfilled: boolean;
  clog: number;
  clogCap: number;
  cleared: boolean;
  testFlushed: boolean;
  /** plunger on the drain */
  plunger: null | { tool: 'cup' | 'flange'; at: number; stroke: number; target: number; air: number; prev: number; half: 'up' | 'down'; peak: number; weak: number; capped: number };
  /** which openings are stuffed with a rag: overflow (0) or drain index */
  rag: number | null;
  auger: null | { tool: 'auger' | 'closet'; depth: number; ang: number };
  // toilet / tank
  lid: Pt;
  lidOff: boolean;
  flapperOpen: boolean;
  tank: number;
  stop: number;
  flushT: number;
  /** tank: float shutoff level, inches below the overflow top (negative = above it) */
  setLevel: number;
  /** tank water level, inches below the overflow top */
  level: number;
  slack: number;
  flapper: 'worn' | 'none' | 'new' | 'good';
  adjusted: boolean;
  flushedAfter: boolean;
  filling: boolean;
  dye: number;
  dyeIn: boolean;
  dyeT: number;
  refillT: number;
  // tub
  stopperIn: boolean;
  zip: null | { depth: number; reached: boolean };
  hair: number;
  clumps: Pt[];
  // trap
  bucket: boolean;
  nuts: [number, number];
  trapOff: number;
  trapIn: 'on' | 'loose' | 'bucket';
  gunk: number;
  gunkPos: Pt | null;
  runT: number;
  timeLeft: number;
};

const blank = (v: PlungerVariant | undefined, jobs: JobId[]): Sim => ({
  v,
  t: 0,
  jobs,
  idx: 0,
  job: jobs[0],
  scene: SCENE_OF[jobs[0]],
  rack: [],
  held: null,
  mistakes: 0,
  resolved: false,
  resolveT: 0,
  jobT: 0,
  ev: [],
  over: false,
  drops: [],
  bubbles: 0,
  water: 0,
  faucet: false,
  overfilled: false,
  clog: 0,
  clogCap: 1,
  cleared: false,
  testFlushed: false,
  plunger: null,
  rag: null,
  auger: null,
  lid: { x: 0, y: 0 },
  lidOff: false,
  flapperOpen: false,
  tank: 1,
  stop: 0,
  flushT: 0,
  setLevel: 1,
  level: 1,
  slack: 0.5,
  flapper: 'good',
  adjusted: false,
  flushedAfter: false,
  filling: false,
  dye: 0,
  dyeIn: false,
  dyeT: 0,
  refillT: 0,
  stopperIn: true,
  zip: null,
  hair: 3,
  clumps: [],
  bucket: false,
  nuts: [0, 0],
  trapOff: 0,
  trapIn: 'on',
  gunk: 2,
  gunkPos: null,
  runT: 0,
  timeLeft: v?.timeLimit ?? 0,
});

function setup(s: Sim) {
  const keep = { v: s.v, jobs: s.jobs, idx: s.idx, mistakes: s.mistakes, t: s.t, timeLeft: s.timeLeft };
  Object.assign(s, blank(s.v, s.jobs), keep);
  s.job = s.jobs[s.idx];
  s.scene = SCENE_OF[s.job];
  s.rack = [...RACKS[s.job]];
  switch (s.job) {
    case 'sink':
      s.water = 0.42;
      break;
    case 'deep':
      s.water = 0.42;
      s.clogCap = 0.4;
      break;
    case 'double':
      s.water = 0.45;
      break;
    case 'toilet':
      s.water = 0.72;
      break;
    case 'auger':
      s.water = 0.72;
      s.clogCap = 0.3;
      break;
    case 'overflow':
      s.water = 0.7;
      s.flapperOpen = true;
      s.tank = 0.9;
      break;
    case 'running':
      s.setLevel = -0.4;
      s.level = 0;
      break;
    case 'flapper':
      s.setLevel = 1;
      s.level = 1;
      s.flapper = 'worn';
      break;
    case 'tub':
      s.water = 0.3;
      break;
    case 'trap':
      s.water = 0.55;
      break;
  }
}

export function freshSim(v: PlungerVariant | undefined): Sim {
  const s = blank(v, v?.jobs ?? ['sink', 'toilet', 'running']);
  setup(s);
  return s;
}

function emit(s: Sim, e: Ev) {
  s.ev.push(e);
}
function mistake(s: Sim, text: string) {
  s.mistakes++;
  emit(s, { type: 'mistake', text });
  if (s.v?.maxMistakes !== undefined && s.mistakes > s.v.maxMistakes) fail(s, 'Too many wrong moves. That is how a clog becomes a flood');
}
function fail(s: Sim, text: string) {
  if (s.over) return;
  s.over = true;
  s.held = null;
  emit(s, { type: 'fail', text });
}
function info(s: Sim, text: string) {
  emit(s, { type: 'info', text });
}
function good(s: Sim, text: string) {
  emit(s, { type: 'good', text });
}

// ---------------------------------------------------------------- helpers
export const isToilet = (s: Sim) => s.scene === 'toilet';
export const usesPlunger = (s: Sim) => s.scene === 'sink' || s.scene === 'double' || s.scene === 'toilet';
export function drainPt(s: Sim, at = s.plunger?.at ?? 0): Pt {
  if (s.scene === 'double') return DOUBLE.drains[at];
  if (s.scene === 'toilet') return TOILET.outlet;
  if (s.scene === 'tub') return TUB.drain;
  return SINK.drain;
}
/** water surface y for the current basin */
export function waterY(s: Sim) {
  if (s.scene === 'toilet') return TOILET.outlet.y - s.water * (TOILET.outlet.y - TOILET.rim);
  if (s.scene === 'tub') return TUB.bottom - s.water * (TUB.bottom - TUB.rim);
  if (s.scene === 'trap') return TRAP.basinY - s.water * 90;
  const b = s.scene === 'double' ? DOUBLE : SINK;
  return b.bottom - s.water * (b.bottom - b.rim);
}
/** plunger handle top for drawing and grabbing */
export function plungerTop(s: Sim) {
  const d = drainPt(s);
  const st = s.plunger?.stroke ?? 0;
  return { x: d.x, y: d.y - 34 - 150 + st * 26 };
}
export const COVER = { sink: 0.3, double: 0.3, toilet: 0.42 };
const covered = (s: Sim) => s.water >= (isToilet(s) ? COVER.toilet : COVER.sink);
export function rackPos(s: Sim, id: ToolId): Pt {
  const i = s.rack.indexOf(id);
  const n = s.rack.length;
  const w = Math.min(80, 380 / n);
  return { x: 200 - ((n - 1) * w) / 2 + i * w, y: RACK_Y };
}
export function inTank(s: Sim) {
  return s.scene === 'tank';
}
export const floatY = (s: Sim) => TANK.ovfTop + s.setLevel * INCH;
export const clipY = (s: Sim) => TANK.arm.y + 14 + s.slack * 40;
export const leaks = (s: Sim) => s.flapper === 'worn' || s.flapper === 'none' || (s.flapper === 'new' && s.slack < 0.2);

/** human fraction for chain slack */
export function slackText(x: number) {
  const q = Math.round(x * 4) / 4;
  const whole = Math.floor(q);
  const frac = q - whole;
  const f = frac === 0.25 ? '\u00bc' : frac === 0.5 ? '\u00bd' : frac === 0.75 ? '\u00be' : '';
  return `${whole > 0 ? whole : f ? '' : '0'}${f} in`;
}

// ---------------------------------------------------------------- pointer: down

export function down(s: Sim, p: Pt): boolean {
  if (s.over || s.resolved) return false;
  // rack tools
  for (const id of s.rack) {
    const r = rackPos(s, id);
    if (Math.abs(p.x - r.x) < 32 && Math.abs(p.y - r.y) < 36) {
      s.held = { kind: 'tool', id, x: p.x, y: p.y };
      emit(s, { type: 'sfx', name: 'pickup' });
      return true;
    }
  }
  switch (s.scene) {
    case 'sink':
    case 'double':
    case 'toilet':
      return downBasin(s, p);
    case 'tank':
      return downTank(s, p);
    case 'tub':
      return downTub(s, p);
    case 'trap':
      return downTrap(s, p);
  }
}

function grabPlunger(s: Sim, p: Pt) {
  if (!s.plunger) return false;
  const top = plungerTop(s);
  const d = drainPt(s);
  if (Math.abs(p.x - top.x) < 34 && p.y > top.y - 20 && p.y < d.y + 10) {
    s.held = { kind: 'plunger', y0: p.y, s0: s.plunger.target };
    return true;
  }
  return false;
}
function grabCrank(s: Sim, p: Pt, c: Pt, what: 'auger' | 'stop' | 'nutA' | 'nutB', r = CRANK_R + 26) {
  if (Math.hypot(p.x - c.x, p.y - c.y) < r) {
    const tr = new RotaryTracker();
    tr.start(p, c);
    s.held = { kind: 'crank', c, tr, what };
    return true;
  }
  return false;
}

function downBasin(s: Sim, p: Pt): boolean {
  if (grabPlunger(s, p)) return true;
  if (s.auger) {
    const c = AUGER_C[s.scene === 'toilet' ? 'toilet' : 'sink'];
    if (grabCrank(s, p, c, 'auger')) return true;
  }
  if (s.scene === 'toilet') {
    if (Math.hypot(p.x - TOILET.flush.x, p.y - TOILET.flush.y) < 24) return flush(s), true;
    if (grabCrank(s, p, TOILET.stop, 'stop', 40)) return true;
    const t = TOILET.tank;
    if (!s.lidOff && p.x > t.x - 6 && p.x < t.x + t.w + 6 && p.y > t.y - 24 && p.y < t.y + 8) {
      s.held = { kind: 'lid', dx: p.x, dy: p.y, x0: s.lid.x, y0: s.lid.y };
      return true;
    }
    if (s.lidOff && Math.hypot(p.x - TOILET.flapper.x, p.y - TOILET.flapper.y) < 26) {
      if (s.flapperOpen) {
        s.flapperOpen = false;
        emit(s, { type: 'sfx', name: 'clunk' });
        good(s, 'Flapper down: the tank stops dumping into the bowl');
      }
      return true;
    }
    return true;
  }
  // faucet handle
  const f = s.scene === 'double' ? DOUBLE.faucet : SINK.faucet;
  if (Math.hypot(p.x - f.x, p.y - f.y) < 28) {
    s.faucet = !s.faucet;
    emit(s, { type: 'sfx', name: 'tap' });
    if (s.faucet && !s.cleared && s.water > 0.6) info(s, 'Careful: it is clogged. Just enough to cover the cup');
    return true;
  }
  return true;
}

function downTank(s: Sim, p: Pt): boolean {
  if (Math.hypot(p.x - TANK.flush.x, p.y - TANK.flush.y) < 26) return flush(s), true;
  if (grabCrank(s, p, TANK.stop, 'stop', 40)) return true;
  const fy = floatY(s) + 14;
  if (Math.abs(p.x - TANK.fillX) < 26 && Math.abs(p.y - fy) < 26) {
    s.held = { kind: 'float', dy: fy - p.y };
    return true;
  }
  if (s.flapper !== 'none' && Math.abs(p.x - (TANK.arm.x + 18)) < 22 && Math.abs(p.y - clipY(s)) < 20) {
    s.held = { kind: 'clip', dy: clipY(s) - p.y };
    return true;
  }
  if ((s.flapper === 'worn' || s.flapper === 'good') && Math.hypot(p.x - TANK.seat.x, p.y - (TANK.seat.y - 8)) < 30) {
    if (s.tank > 0.15) {
      mistake(s, 'The tank is still full. Shut the stop valve and flush to drain it first');
      return true;
    }
    s.held = { kind: 'oldFlapper', x: p.x, y: p.y };
    return true;
  }
  return true;
}

function downTub(s: Sim, p: Pt): boolean {
  if (s.zip && Math.abs(p.x - TUB.drain.x) < 30 && p.y < TUB.drain.y + 10 && p.y > TUB.drain.y - 170) {
    s.held = { kind: 'zip', y0: p.y, d0: s.zip.depth };
    return true;
  }
  if (s.stopperIn && Math.hypot(p.x - TUB.drain.x, p.y - (TUB.drain.y - 8)) < 30) {
    s.held = { kind: 'stopper' };
    return true;
  }
  return true;
}

function downTrap(s: Sim, p: Pt): boolean {
  if (Math.hypot(p.x - TRAP.faucet.x, p.y - TRAP.faucet.y) < 28) {
    s.faucet = !s.faucet;
    emit(s, { type: 'sfx', name: 'tap' });
    if (s.faucet && s.trapIn === 'bucket') {
      s.faucet = false;
      mistake(s, 'No trap fitted! That water goes straight into the cabinet');
    }
    return true;
  }
  if (s.trapIn === 'bucket' && s.gunk > 0 && s.gunkPos && Math.hypot(p.x - s.gunkPos.x, p.y - s.gunkPos.y) < 26) {
    s.held = { kind: 'gunk', x: p.x, y: p.y };
    return true;
  }
  if (s.trapIn !== 'bucket') {
    if (grabCrank(s, p, TRAP.nutA, 'nutA', 34)) return true;
    if (grabCrank(s, p, TRAP.nutB, 'nutB', 34)) return true;
  }
  // grab the U-bend itself
  const ty = 400 + s.trapOff;
  if (p.x > 186 && p.x < 300 && p.y > ty - 60 && p.y < ty + 24) {
    if (s.nuts[0] < 0.98 || s.nuts[1] < 0.98) {
      if (s.trapIn === 'on') info(s, 'Loosen both slip nuts first (counterclockwise)');
      return true;
    }
    s.held = { kind: 'trap', y0: p.y, off0: s.trapOff };
    return true;
  }
  return true;
}

// ---------------------------------------------------------------- pointer: move / up

export function move(s: Sim, p: Pt) {
  const H = s.held;
  if (!H || s.over) return;
  switch (H.kind) {
    case 'tool':
      H.x = p.x;
      H.y = p.y;
      return;
    case 'plunger':
      if (s.plunger) {
        s.plunger.target = clamp(H.s0 + (p.y - H.y0) / 70, -0.9, 1);
        if (s.plunger.target <= -0.85) liftPlunger(s);
      }
      return;
    case 'crank': {
      const d = H.tr.move(p, H.c, 10);
      if (d) crank(s, H.what, d);
      return;
    }
    case 'float': {
      const fy = p.y + H.dy - 14;
      s.setLevel = clamp((fy - TANK.ovfTop) / INCH, -0.8, 4.5);
      if (!s.adjusted) {
        s.adjusted = true;
        if (s.job === 'flapper') mistake(s, 'Water already stops below the overflow. The leak is the flapper');
      }
      return;
    }
    case 'clip':
      s.slack = clamp((p.y + H.dy - TANK.arm.y - 14) / 40, 0, 2.5);
      return;
    case 'lid':
      s.lid = { x: H.x0 + p.x - H.dx, y: Math.min(0, H.y0 + p.y - H.dy) };
      return;
    case 'stopper':
      if (p.y < TUB.drain.y - 50 || Math.abs(p.x - TUB.drain.x) > 50) {
        s.stopperIn = false;
        s.held = null;
        emit(s, { type: 'sfx', name: 'pickup' });
        good(s, 'Stopper out. Look at that hair');
      }
      return;
    case 'zip':
      zipMove(s, clamp(H.d0 + (p.y - H.y0) / 90, 0, 1));
      return;
    case 'oldFlapper':
    case 'gunk':
      H.x = p.x;
      H.y = p.y;
      return;
    case 'trap':
      s.trapOff = clamp(H.off0 + p.y - H.y0, 0, 70);
      return;
  }
}

export function up(s: Sim) {
  const H = s.held;
  s.held = null;
  if (!H || s.over) return;
  if (H.kind === 'tool') return dropTool(s, H.id, { x: H.x, y: H.y });
  if (H.kind === 'plunger' && s.plunger) {
    s.plunger.target = Math.max(0, Math.min(s.plunger.target, 0));
    return;
  }
  if (H.kind === 'lid') {
    if (s.lid.y < -40 || Math.abs(s.lid.x) > 70) {
      s.lidOff = true;
      emit(s, { type: 'sfx', name: 'clunk', vol: 0.6 });
    } else s.lid = { x: 0, y: 0 };
    return;
  }
  if (H.kind === 'oldFlapper') {
    if (Math.hypot(H.x - TANK.seat.x, H.y - TANK.seat.y) > 50) {
      s.flapper = 'none';
      emit(s, { type: 'sfx', name: 'drop' });
      good(s, s.flapper === 'none' && s.job === 'flapper' ? 'Old flapper off. Warped and slimy' : 'Flapper off');
    }
    return;
  }
  if (H.kind === 'gunk') {
    if (H.y > 440 || Math.hypot(H.x - (s.gunkPos?.x ?? 0), H.y - (s.gunkPos?.y ?? 0)) > 50) {
      s.gunk--;
      emit(s, { type: 'sfx', name: 'drop' });
      if (s.gunk <= 0) good(s, 'Trap clean. Found the ring too!');
      s.gunkPos = s.gunk > 0 ? { x: 236, y: 430 } : null;
    }
    return;
  }
  if (H.kind === 'trap') {
    if (s.trapIn === 'on' && s.trapOff > 40) {
      if (!s.bucket) mistake(s, 'Dirty trap water all over the cabinet. Bucket under it first');
      s.trapIn = 'bucket';
      s.trapOff = 70;
      s.water = 0;
      s.gunkPos = { x: 236, y: 430 };
      emit(s, { type: 'sfx', name: 'whoosh' });
      return;
    }
    if (s.trapIn === 'bucket' && s.trapOff < 25) {
      if (s.gunk > 0) {
        s.trapOff = 70;
        info(s, 'Clean the gunk out of the trap first');
        return;
      }
      s.trapIn = 'loose';
      s.trapOff = 0;
      emit(s, { type: 'sfx', name: 'clunk' });
      info(s, 'Trap back in place. Hand-tighten both nuts (clockwise)');
      return;
    }
    s.trapOff = s.trapIn === 'bucket' ? 70 : 0;
  }
}

// ---------------------------------------------------------------- tool drops

function dropTool(s: Sim, id: ToolId, p: Pt) {
  const back = () => emit(s, { type: 'sfx', name: 'drop', vol: 0.4 });
  if (p.y > RACK_Y - 30) return back();
  if (id === 'chem') {
    if (s.scene === 'tank') return back();
    return mistake(s, 'No chemicals: they can splash back when you plunge, and mixing them makes toxic gas');
  }
  switch (s.scene) {
    case 'sink':
    case 'double':
    case 'toilet':
      return dropBasin(s, id, p);
    case 'tank':
      return dropTank(s, id, p);
    case 'tub':
      return dropTub(s, id, p);
    case 'trap':
      if (id === 'bucket' && p.y > 380 && p.x > 120 && p.x < 360) {
        s.bucket = true;
        s.rack = s.rack.filter((x) => x !== 'bucket');
        emit(s, { type: 'sfx', name: 'drop' });
        good(s, 'Bucket under the trap');
        return;
      }
      return back();
  }
}

function nearestDrain(s: Sim, p: Pt): number {
  if (s.scene !== 'double') {
    const d = drainPt(s, 0);
    const r = s.scene === 'toilet' ? 90 : 75;
    return Math.hypot(p.x - d.x, p.y - d.y) < r ? 0 : -1;
  }
  let best = -1;
  let bd = 75;
  DOUBLE.drains.forEach((d, i) => {
    const dd = Math.hypot(p.x - d.x, p.y - d.y);
    if (dd < bd) {
      bd = dd;
      best = i;
    }
  });
  return best;
}

function dropBasin(s: Sim, id: ToolId, p: Pt) {
  const back = () => emit(s, { type: 'sfx', name: 'drop', vol: 0.4 });
  if (id === 'rag') {
    if (s.scene === 'sink' && Math.hypot(p.x - SINK.ovf.x, p.y - SINK.ovf.y) < 40) {
      s.rag = 0;
      s.rack = s.rack.filter((x) => x !== 'rag');
      emit(s, { type: 'sfx', name: 'drop' });
      good(s, 'Overflow hole plugged with a wet rag');
      return;
    }
    if (s.scene === 'double') {
      const i = nearestDrain(s, p);
      if (i >= 0 && s.plunger?.at !== i) {
        s.rag = 10 + i;
        s.rack = s.rack.filter((x) => x !== 'rag');
        emit(s, { type: 'sfx', name: 'drop' });
        good(s, 'Other drain sealed with a wet rag');
        return;
      }
    }
    return back();
  }
  if (id === 'cup' || id === 'flange') {
    const i = nearestDrain(s, p);
    if (i < 0) return back();
    if (s.auger) return info(s, 'Pull the auger out first');
    if (s.scene === 'double' && s.rag === 10 + i) return info(s, 'That drain has the rag in it. Plunge the other one');
    if (isToilet(s) && id === 'cup') return mistake(s, 'A flat cup can\u2019t seal the toilet\u2019s curved outlet. Use the flange plunger');
    if (!isToilet(s) && id === 'flange') return mistake(s, 'The flange is for toilets. A flat drain needs the cup plunger');
    if (s.job === 'overflow' && (s.flapperOpen || s.stop < 0.99)) return mistake(s, 'Stop the water first: flapper down, stop valve shut');
    s.plunger = { tool: id, at: i, stroke: 0, target: 0, air: 1, prev: 0, half: 'up', peak: 0, weak: 0, capped: 0 };
    s.rack = s.rack.filter((x) => x !== id);
    emit(s, { type: 'sfx', name: 'drop' });
    if (!covered(s)) info(s, 'Not enough water to cover the cup. It will just suck air');
    return;
  }
  if (id === 'auger' || id === 'closet') {
    if (nearestDrain(s, p) < 0) return back();
    if (s.plunger) return info(s, 'Lift the plunger off first');
    if (isToilet(s) && id === 'auger') return mistake(s, 'A sink snake can scratch the bowl and kink. Use the toilet (closet) auger');
    if (!isToilet(s) && id === 'closet') return mistake(s, 'The closet auger is for toilets. Use the hand auger on a sink');
    s.auger = { tool: id, depth: 0, ang: 0 };
    s.rack = s.rack.filter((x) => x !== id);
    emit(s, { type: 'sfx', name: 'drop' });
    info(s, 'Crank clockwise to feed the cable');
    return;
  }
  back();
}

function dropTank(s: Sim, id: ToolId, p: Pt) {
  const back = () => emit(s, { type: 'sfx', name: 'drop', vol: 0.4 });
  const inside = p.x > TANK.x && p.x < TANK.x + TANK.w && p.y > TANK.y && p.y < TANK.y + TANK.h;
  if (id === 'dye') {
    if (!inside) return back();
    if (s.tank < 0.5) return info(s, 'Dye goes in a full tank');
    s.dyeIn = true;
    s.dyeT = 0;
    s.rack = s.rack.filter((x) => x !== 'dye');
    emit(s, { type: 'sfx', name: 'drop' });
    info(s, 'Dye in. Don\u2019t flush: watch the bowl');
    return;
  }
  if (id === 'flapperNew') {
    if (Math.hypot(p.x - TANK.seat.x, p.y - TANK.seat.y) > 60) return back();
    if (s.flapper !== 'none') {
      if (s.job === 'running') return mistake(s, 'The flapper seals fine. Water is spilling into the overflow tube');
      return info(s, 'Take the old flapper off first');
    }
    s.flapper = 'new';
    s.slack = 2;
    s.rack = s.rack.filter((x) => x !== 'flapperNew');
    emit(s, { type: 'sfx', name: 'clunk' });
    good(s, 'New flapper on its pegs. Now set the chain');
    return;
  }
  back();
}

function dropTub(s: Sim, id: ToolId, p: Pt) {
  const back = () => emit(s, { type: 'sfx', name: 'drop', vol: 0.4 });
  const near = Math.hypot(p.x - TUB.drain.x, p.y - TUB.drain.y) < 80;
  if (!near) return back();
  if (id === 'cup') return info(s, 'Plunging just packs hair tighter. Pull it out');
  if (id === 'zip') {
    if (s.stopperIn) return info(s, 'Lift the stopper out first');
    s.zip = { depth: 0, reached: false };
    s.rack = s.rack.filter((x) => x !== 'zip');
    emit(s, { type: 'sfx', name: 'drop' });
    info(s, 'Push it all the way down, then pull up slowly');
    return;
  }
  back();
}

function zipMove(s: Sim, d: number) {
  const z = s.zip!;
  z.depth = d;
  if (d > 0.9 && !z.reached) {
    z.reached = true;
    emit(s, { type: 'sfx', name: 'creak', vol: 0.4 });
  }
  if (d < 0.08 && z.reached) {
    z.reached = false;
    if (s.hair > 0) {
      s.hair--;
      s.clumps.push({ x: 250 - s.clumps.length * 26, y: TUB.rim - 6 });
      emit(s, { type: 'sfx', name: 'pickup' });
      if (s.hair > 0) good(s, 'Gross. Again');
      else {
        s.cleared = true;
        good(s, 'Clear! Water\u2019s draining');
      }
    }
  }
}

// ---------------------------------------------------------------- rotary actions

function crank(s: Sim, what: 'auger' | 'stop' | 'nutA' | 'nutB', d: number) {
  if (what === 'auger' && s.auger) {
    if (d < 0) {
      if (d < -0.15 && Math.random() < 0.05) info(s, 'Clockwise feeds and bites. Keep cranking right');
      return;
    }
    s.auger.ang += d;
    const turnsToClog = s.auger.tool === 'closet' ? 3 : 4;
    if (s.auger.depth < 1) {
      s.auger.depth = Math.min(1, s.auger.depth + d / (Math.PI * 2 * turnsToClog));
      if (s.auger.depth >= 1) emit(s, { type: 'sfx', name: 'thud' });
    } else if (!s.cleared) {
      s.clog = Math.min(1, s.clog + d / (Math.PI * 2 * 2));
      if (Math.random() < 0.15) emit(s, { type: 'sfx', name: 'ratchet', vol: 0.4 });
      if (s.clog >= 1) clearClog(s, s.auger.tool === 'closet' ? 'Hooked it! The toy comes out on the cable' : 'Bored through. The cable broke up the clog');
    }
    return;
  }
  if (what === 'stop') {
    // clockwise (positive) closes; two turns
    const before = s.stop;
    s.stop = clamp(s.stop + d / (Math.PI * 2 * 2), 0, 1);
    if (Math.abs(s.stop - before) > 0.01) emit(s, { type: 'sfx', name: 'ratchet', vol: 0.25 });
    if (before < 1 && s.stop >= 1) {
      emit(s, { type: 'sfx', name: 'clunk' });
      good(s, 'Stop valve closed: no more water in');
    }
    if (before > 0 && s.stop <= 0) good(s, 'Stop valve open: refilling');
    return;
  }
  // slip nuts: counterclockwise (negative) loosens, about 1.5 turns
  const k = what === 'nutA' ? 0 : 1;
  const before = s.nuts[k];
  s.nuts[k] = clamp(s.nuts[k] - d / (Math.PI * 2 * 1.5), 0, 1);
  if (Math.abs(s.nuts[k] - before) > 0.01) emit(s, { type: 'sfx', name: 'ratchet', vol: 0.25 });
  if (before < 1 && s.nuts[k] >= 1) {
    if (!s.bucket) info(s, 'Nut free. Got a bucket under there?');
    else good(s, 'Nut loose');
  }
  if (before > 0 && s.nuts[k] <= 0) {
    good(s, 'Hand-tight. Don\u2019t crank plastic nuts with pliers');
    if (s.trapIn === 'loose' && s.nuts[0] <= 0 && s.nuts[1] <= 0) s.trapIn = 'on';
  }
}

// ---------------------------------------------------------------- flush

function flush(s: Sim) {
  emit(s, { type: 'sfx', name: 'whoosh' });
  if (s.scene === 'toilet') {
    if (!s.cleared) {
      s.water = Math.min(1.3, s.water + 0.3);
      s.flushT = 1;
      if (s.water > 1.02) return fail(s, 'You flushed a clogged toilet and it overflowed. Never flush to test a clog');
      return mistake(s, 'Never flush a clogged toilet. That\u2019s a whole tank more in the bowl');
    }
    if (s.stop > 0.5) return info(s, 'The stop valve is shut. Open it so the tank can refill');
    if (!s.testFlushed) {
      s.testFlushed = true;
      s.flushT = 1;
      good(s, 'Clean flush. Swirl and gone');
    }
    return;
  }
  // tank
  if (s.flushT > 0) return;
  if (s.flapper === 'none') return info(s, 'No flapper fitted');
  if (s.flapper === 'new' && s.slack > 1.1) return info(s, 'Chain too loose: the handle can\u2019t lift the flapper fully. Weak flush');
  s.flushT = 1.6;
  s.flapperOpen = true;
  s.refillT = 0;
  if (s.adjusted) s.flushedAfter = true;
}

function clearClog(s: Sim, text: string) {
  if (s.cleared) return;
  s.cleared = true;
  s.clog = 1;
  emit(s, { type: 'sfx', name: 'whoosh' });
  good(s, text);
}

// ---------------------------------------------------------------- tick

export function tick(s: Sim, dt: number, playing: boolean) {
  s.t += dt;
  for (const d of s.drops) {
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    d.vy += 500 * dt;
    d.life -= dt;
  }
  s.drops = s.drops.filter((d) => d.life > 0);
  s.bubbles = Math.max(0, s.bubbles - dt);
  if (!playing || s.over) return;
  if (s.v?.timeLimit) {
    s.timeLeft = Math.max(0, s.timeLeft - dt);
    if (s.timeLeft <= 0) return fail(s, 'Out of time. The guests found the clog');
  }
  if (s.resolved) {
    s.resolveT += dt;
    if (s.resolveT > 1.8) {
      if (s.idx + 1 < s.jobs.length) {
        s.idx++;
        setup(s);
        emit(s, { type: 'next', idx: s.idx });
      } else {
        s.over = true;
        emit(s, { type: 'won' });
      }
    }
    return;
  }
  s.jobT += dt;
  s.flushT = Math.max(0, s.flushT - dt);
  switch (s.scene) {
    case 'sink':
    case 'double':
      tickBasin(s, dt);
      break;
    case 'toilet':
      tickToilet(s, dt);
      break;
    case 'tank':
      tickTank(s, dt);
      break;
    case 'tub':
      if (s.cleared) {
        s.water = Math.max(0, s.water - dt * 0.12);
        if (s.water <= 0.01) resolve(s);
      }
      break;
    case 'trap':
      if (s.faucet) {
        s.runT += dt;
        if (s.nuts[0] > 0.12 || s.nuts[1] > 0.12) {
          if (Math.random() < dt * 12) s.drops.push({ x: s.nuts[0] > 0.12 ? TRAP.nutA.x : TRAP.nutB.x, y: s.nuts[0] > 0.12 ? TRAP.nutA.y + 10 : TRAP.nutB.y + 10, vx: 0, vy: 0, life: 0.8 });
          if (s.runT > 1.2 && s.runT - dt <= 1.2) mistake(s, 'Dripping at a slip nut. Snug it clockwise, hand-tight');
        } else if (s.runT > 2.2) resolve(s);
      } else s.runT = 0;
      break;
  }
  if (s.plunger) plungeTick(s, dt);
}

function tickBasin(s: Sim, dt: number) {
  if (s.faucet) s.water += dt * 0.12;
  if (s.cleared) {
    s.water = Math.max(0, s.water - dt * 0.25);
    if (s.water <= 0.02) {
      s.faucet = false;
      resolve(s);
    }
  }
  if (s.water > 0.95 && !s.overfilled) {
    s.overfilled = true;
    s.faucet = false;
    mistake(s, 'Overfilled: water over the rim. Only enough to cover the cup');
  }
  s.water = Math.min(0.97, s.water);
}

function tickToilet(s: Sim, dt: number) {
  if (s.job === 'overflow' && !s.cleared) {
    const out = s.flapperOpen ? Math.min(s.tank, dt * 0.22) : 0;
    s.tank -= out;
    const supply = 1 - s.stop;
    s.tank = Math.min(1, s.tank + dt * 0.16 * supply);
    s.water += out * 0.12 + dt * 0.006 * supply;
    if (s.water > 1.04) return fail(s, 'The bowl overflowed. Lid off, flapper down, stop valve shut, fast');
  }
  if (s.cleared) {
    s.water = Math.max(0.3, s.water - dt * 0.3);
    if (s.job === 'overflow') {
      if (s.stop <= 0 && s.water <= 0.31) {
        s.tank = Math.min(1, s.tank + dt * 0.3);
        if (s.tank >= 1) resolve(s);
      }
    } else if (s.testFlushed && s.flushT <= 0) resolve(s);
  }
}

function tickTank(s: Sim, dt: number) {
  const supply = 1 - s.stop;
  if (s.flushT > 0) {
    // flushing: tank dumps
    s.tank = Math.max(0, s.tank - dt * 1.1);
    s.level = Math.min(10, s.level + dt * 7);
    if (s.flushT - dt <= 0) s.flapperOpen = false;
  } else {
    // leaks
    if (leaks(s) && s.tank > 0) {
      s.level += dt * (s.flapper === 'none' ? 6 : 0.12);
      if (s.dyeIn && s.flapper === 'worn') s.dye = Math.min(1, s.dye + dt * 0.25);
    }
    // fill valve: opens when the float drops, shuts at the float set point
    const target = Math.max(s.setLevel, 0);
    if (s.level > target + 0.5) s.filling = true;
    if (s.filling && supply > 0.05 && s.flapper !== 'none') {
      s.level = Math.max(target, s.level - dt * 2.2 * supply);
      if (s.level <= target + 0.001) s.filling = s.setLevel <= 0;
    }
    if (supply <= 0.05) s.filling = false;
  }
  s.level = clamp(s.level, 0, 11);
  s.tank = clamp(1 - s.level / 10, 0, 1);
  if (s.dyeIn && !s.flushT) {
    s.dyeT += dt;
    if (s.dyeT > 4 && s.dyeT - dt <= 4) {
      if (s.dye > 0.3) good(s, 'Color in the bowl without a flush: the flapper leaks');
      else info(s, 'Bowl stayed clear: the flapper seals. Look at the overflow tube');
    }
  }
  if (s.flushT > 0) s.dye = 0;
  // goals
  const filling = s.filling && supply > 0.05;
  const running = (s.setLevel <= 0 && supply > 0.05) || leaks(s);
  if (s.job === 'running') {
    if (!s.flushT && !filling && !running && s.flushedAfter && s.setLevel >= 0.4 && s.setLevel <= 1.6 && s.level <= s.setLevel + 0.05) resolve(s);
  } else if (s.job === 'flapper') {
    if (!s.flushT && !filling && !running && s.flapper === 'new' && s.slack >= 0.3 && s.slack <= 0.85 && s.stop <= 0.01 && s.level < 1.6) resolve(s);
  }
}

function plungeTick(s: Sim, dt: number) {
  const P = s.plunger!;
  P.stroke += (P.target - P.stroke) * Math.min(1, dt * 30);
  const vel = (P.stroke - P.prev) / dt;
  P.prev = P.stroke;
  if (P.stroke < -0.75) return liftPlunger(s);
  if (P.stroke < -0.4 && P.air < 1) {
    P.air = 1;
    info(s, 'Broke the seal: air got in. Keep the rim on the drain');
  }
  if (P.half === 'up') P.peak = Math.max(P.peak, vel);
  else P.peak = Math.max(P.peak, -vel);
  if (P.half === 'up' && P.stroke >= 0.6) {
    stroke(s, 'push', P.peak);
    P.half = 'down';
    P.peak = 0;
  } else if (P.half === 'down' && P.stroke <= 0.25) {
    stroke(s, 'pull', P.peak);
    P.half = 'up';
    P.peak = 0;
  }
}

function liftPlunger(s: Sim) {
  const P = s.plunger;
  if (!P) return;
  s.plunger = null;
  s.held = null;
  s.rack = [P.tool, ...s.rack];
  emit(s, { type: 'sfx', name: 'pickup' });
  if (!s.cleared) info(s, 'Plunger off');
}

function stroke(s: Sim, dir: 'push' | 'pull', speed: number) {
  const P = s.plunger!;
  if (s.cleared) return;
  const d = drainPt(s);
  if (!covered(s)) {
    if (dir === 'push') info(s, isToilet(s) ? 'Bowl too low: add water from a bucket' : 'Not enough water: run the tap to cover the cup');
    return;
  }
  if (P.air >= 1) {
    if (dir !== 'push') return;
    if (speed > 3.2) {
      for (let i = 0; i < 10; i++) s.drops.push({ x: d.x + (i - 5) * 6, y: waterY(s), vx: (i - 5) * 30, vy: -260 - (i % 3) * 60, life: 0.9 });
      emit(s, { type: 'sfx', name: 'whoosh' });
      P.air = 0;
      return mistake(s, 'Splash! The cup was full of air. Make the first push slow and gentle');
    }
    P.air = 0;
    s.bubbles = 1;
    emit(s, { type: 'sfx', name: 'creak', vol: 0.4 });
    return good(s, 'Air pushed out. Now firm push-pull strokes');
  }
  const strength = clamp((speed - 0.8) / 2.6, 0, 1.2);
  if (strength < 0.3) {
    P.weak++;
    if (P.weak % 3 === 1) info(s, 'Too gentle. Firm, fast push-pulls');
    return;
  }
  let leak = 1;
  if (s.scene === 'sink' && s.rag !== 0) {
    leak = 0.05;
    s.drops.push({ x: SINK.ovf.x, y: SINK.ovf.y, vx: 40, vy: -120, life: 0.6 });
    if (P.capped++ % 4 === 0) info(s, 'Pressure escapes out the overflow hole. Plug it');
  }
  if (s.scene === 'double' && s.rag !== 10 + (1 - P.at)) {
    leak = 0.05;
    const o = DOUBLE.drains[1 - P.at];
    s.drops.push({ x: o.x, y: waterY(s), vx: 0, vy: -150, life: 0.6 });
    if (P.capped++ % 4 === 0) info(s, 'Water burps up the other drain. Seal it');
  }
  emit(s, { type: 'sfx', name: dir === 'push' ? 'thud' : 'creak', vol: 0.5 });
  const gain = (dir === 'push' ? 0.075 : 0.06) * strength * leak;
  s.clog = Math.min(s.clogCap, s.clog + gain);
  if (s.clog >= 1) return clearClog(s, isToilet(s) ? 'It gulps down! Now flush once to test' : 'Glug! The clog let go');
  if (s.clog >= s.clogCap - 0.001 && s.clogCap < 1) {
    P.capped++;
    if (P.capped === 6 || P.capped % 10 === 0) info(s, s.job === 'auger' ? 'Something solid is stuck. Lift off, use the toilet auger' : 'It won\u2019t budge. Lift the plunger, try the hand auger');
  }
}

function resolve(s: Sim) {
  if (s.resolved) return;
  s.resolved = true;
  s.resolveT = 0;
  s.held = null;
  emit(s, { type: 'sfx', name: 'correct' });
}

// ---------------------------------------------------------------- copy

export function copy(s: Sim): { title: string; hint: string } {
  if (s.resolved) return { title: 'Fixed', hint: s.idx + 1 < s.jobs.length ? 'Next job\u2026' : 'All flowing' };
  const P = s.plunger;
  switch (s.job) {
    case 'sink':
    case 'deep':
    case 'double': {
      const t = s.job === 'double' ? 'Kitchen sink clogged' : 'Bathroom sink clogged';
      if (s.auger) return { title: t, hint: s.auger.depth < 1 ? 'Crank clockwise to feed the cable in' : 'You hit it. Keep cranking to break it up' };
      if (!P) return { title: t, hint: s.job === 'double' ? 'Pick the right plunger. Think about the other drain' : 'Pick the right plunger. Seal every escape route' };
      if (P.air >= 1) return { title: t, hint: 'Gentle first push to squeeze the air out' };
      return { title: t, hint: 'Firm push and pull. Keep the rim sealed' };
    }
    case 'toilet':
    case 'auger':
      if (s.cleared) return { title: 'Toilet cleared', hint: 'Flush once to test' };
      if (s.auger) return { title: 'Toilet clogged', hint: s.auger.depth < 1 ? 'Crank clockwise to feed the auger' : 'Keep cranking to hook it' };
      if (!P) return { title: 'Toilet clogged', hint: 'Grab the right plunger. Don\u2019t flush!' };
      if (P.air >= 1) return { title: 'Toilet clogged', hint: 'Gentle first push to purge the air' };
      return { title: 'Toilet clogged', hint: 'Firm push-pull strokes' };
    case 'overflow':
      if (s.flapperOpen) return { title: 'Bowl rising!', hint: s.lidOff ? 'Push the flapper down' : 'Lift the tank lid off. Fast' };
      if (s.stop < 1 && !s.cleared) return { title: 'Bowl still filling', hint: 'Close the stop valve (clockwise)' };
      if (!s.cleared) return { title: 'Water stopped', hint: P ? (P.air >= 1 ? 'Gentle first push' : 'Firm push-pull strokes') : 'Now plunge it with the right plunger' };
      return { title: 'Cleared', hint: 'Open the stop valve to refill (counterclockwise)' };
    case 'running':
      if (s.dyeIn && s.dyeT < 4) return { title: 'Running toilet', hint: 'Waiting on the dye\u2026' };
      if (s.adjusted && s.setLevel > 1.6) return { title: 'Running toilet', hint: 'Too low makes a weak flush. Aim about 1 inch below' };
      return { title: 'Running toilet', hint: s.adjusted ? 'Flush to test the new water level' : 'Watch where the water goes. Find the cause' };
    case 'flapper':
      if (s.flapper === 'worn') return { title: 'Phantom refills', hint: s.stop < 1 ? 'Find the leak. Then water off at the stop' : s.tank > 0.15 ? 'Flush to drain the tank' : 'Unhook the old flapper' };
      if (s.flapper === 'none') return { title: 'Phantom refills', hint: 'Fit the new flapper on the seat' };
      if (s.slack < 0.3 || s.slack > 0.85) return { title: 'New flapper on', hint: `Set the chain slack (now ${slackText(s.slack)})` };
      return { title: 'New flapper on', hint: 'Open the stop valve and let it fill' };
    case 'tub':
      if (s.stopperIn) return { title: 'Tub draining slowly', hint: 'Get at the drain' };
      if (!s.zip) return { title: 'Hair clog', hint: 'Pick the tool for hair' };
      return { title: 'Hair clog', hint: s.zip.reached ? 'Pull it up and out' : 'Push the zip tool all the way down' };
    case 'trap':
      if (s.trapIn === 'on') return { title: 'Ring down the drain', hint: !s.bucket ? 'Get ready for dirty water' : 'Loosen the slip nuts (counterclockwise)' };
      if (s.trapIn === 'bucket') return { title: 'Trap off', hint: s.gunk > 0 ? 'Drag the gunk out of the trap' : 'Push the trap back up into place' };
      return { title: 'Trap back on', hint: s.nuts[0] > 0 || s.nuts[1] > 0 ? 'Hand-tighten both nuts (clockwise)' : 'Run the tap and check for drips' };
  }
}

export function stars(s: Sim) {
  return clamp(3 - s.mistakes, 1, 3);
}
