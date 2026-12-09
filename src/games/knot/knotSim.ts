import { catmull, polyLen, resampleN, Track } from '../shared/path';
import { dist, type Pt } from '../shared/scene';
import type { KnotMods } from './variants';

/*
 * Path-driven bowline. There is no physics solver: every stage has a preset track the
 * working end runs along, and the whole rope's shape is a pure function of how far along
 * it you are. The finger is projected onto the track (only near where the end already is),
 * so the rope always follows the hand smoothly and can never snap, jitter or tighten itself.
 *
 * Rope = standing part + the hole + a short hook + the eye (the fixed loop) + the route the
 * end has been threaded along. Rope length is conserved by the eye: whatever is threaded
 * through comes out of the loop, exactly like the real knot.
 *
 * Everything is built in one canonical orientation; the screen mirrors it for `mirror`.
 */

export type Stage = 'hole' | 'up' | 'tree' | 'down' | 'set' | 'won';
export const STAGES: Stage[] = ['hole', 'up', 'tree', 'down', 'set'];

export const VBW = 360;
export const VBH = 540;
export const ANCHOR: Pt = { x: 180, y: 46 };
export const ROPE_W = 7;

// ---------------------------------------------------------------- geometry
/** hole (rabbit hole) circle and the crossing point on top of it */
export const HOLE_C: Pt = { x: 180, y: 250 };
const HOLE_R = 26;
const X: Pt = { x: 180, y: 208 };
const STANDING_CTRL: Pt[] = [ANCHOR, { x: 180, y: 110 }, { x: 172, y: 160 }];
/** where the end waits under the hole once the loop is made */
const Q0: Pt = { x: 166, y: 298 };
/** where the eye leaves the knot */
const E0: Pt = { x: 244, y: 238 };
/** tail you must leave before the knot can be set (units) */
const TAIL_MIN = 26;
/** furthest the tail can be pulled through */
const TAIL_MAX = 170;
/** how far down the loop must be pulled to load the knot */
const PULL_MAX = 56;

function line(a: Pt, b: Pt, step = 6): Pt[] {
  const n = Math.max(1, Math.ceil(dist(a, b) / step));
  return Array.from({ length: n + 1 }, (_, i) => ({ x: a.x + ((b.x - a.x) * i) / n, y: a.y + ((b.y - a.y) * i) / n }));
}

const join = (...parts: Pt[][]) => parts.reduce<Pt[]>((acc, p) => (acc.length ? [...acc, ...p.slice(1)] : p.slice()), []);

/** teardrop hole: X → right tangent → round the bottom → left tangent → back over X */
const HOLE = (() => {
  const d = dist(X, HOLE_C);
  const tl = Math.sqrt(d * d - HOLE_R * HOLE_R);
  const sa = HOLE_R / d;
  const ca = tl / d;
  const TR = { x: X.x + tl * sa, y: X.y + tl * ca };
  const TL = { x: X.x - tl * sa, y: X.y + tl * ca };
  const a0 = Math.atan2(TR.y - HOLE_C.y, TR.x - HOLE_C.x);
  const a1 = Math.atan2(TL.y - HOLE_C.y, TL.x - HOLE_C.x) + Math.PI * 2;
  const n = Math.ceil(((a1 - a0) * HOLE_R) / 6);
  const arc = Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return { x: HOLE_C.x + Math.cos(a) * HOLE_R, y: HOLE_C.y + Math.sin(a) * HOLE_R };
  });
  const pts = join(line(X, TR), arc, line(TL, X));
  // approach direction of the standing part into X, and the hook's exit direction
  return { pts, inDir: { x: sa, y: ca }, outDir: { x: sa, y: -ca } };
})();

const A0: Pt = { x: X.x - HOLE.inDir.x * 22, y: X.y - HOLE.inDir.y * 22 };
const HOOK_CTRL: Pt[] = [X, { x: X.x + HOLE.outDir.x * 16, y: X.y + HOLE.outDir.y * 16 }, { x: 212, y: 186 }, { x: 236, y: 202 }, E0];

function standingPts(f: (p: Pt) => Pt) {
  return catmull([...STANDING_CTRL, f(A0), f(X)], 6);
}

/** the eye (fixed loop) from E0 round to Q0; k = size, sag = extra pull down at the bottom */
function eyePts(k: number, e0: Pt, q0: Pt, sag = 0): Pt[] {
  const c = { x: 196, y: 300 + 100 * k };
  const ax = 56 + 92 * k;
  const ay = 24 + 102 * k;
  const L = { x: c.x - ax, y: Math.max(c.y - ay * 0.05, q0.y + 20) };
  return catmull(
    [
      e0,
      { x: c.x + ax, y: c.y - ay * 0.2 },
      { x: c.x + ax * 0.74, y: c.y + ay * 0.7 + sag * 0.6 },
      { x: c.x, y: c.y + ay + sag },
      { x: c.x - ax * 0.74, y: c.y + ay * 0.7 + sag * 0.6 },
      L,
      // a point bowed out between the left side and the hole, so the loop stays convex at any size
      { x: q0.x - (q0.x - L.x) * 0.45, y: q0.y + 10 + (L.y - q0.y - 10) * 0.35 },
      q0,
    ],
    6,
  );
}
const EYE_K_MIN = 0.02;
const EYE_K_MAX = 0.98;
const EYE_TABLE = Array.from({ length: 49 }, (_, i) => {
  const k = EYE_K_MIN + ((EYE_K_MAX - EYE_K_MIN) * i) / 48;
  return { k, len: polyLen(eyePts(k, E0, Q0)) };
});
function kForLen(len: number) {
  const T = EYE_TABLE;
  if (len <= T[0].len) return T[0].k;
  for (let i = 1; i < T.length; i++) {
    if (len <= T[i].len) return T[i - 1].k + ((T[i].k - T[i - 1].k) * (len - T[i - 1].len)) / (T[i].len - T[i - 1].len);
  }
  return T[T.length - 1].k;
}
export const EYE_MIN = EYE_TABLE[0].len;

type TrackDef = { t: Track; z: number[]; zRuns: number[] };

const STRUCT = join(standingPts((p) => p), HOLE.pts, catmull(HOOK_CTRL, 6));

/** depth for each point of a track: each run that crosses the knot gets the next authored z */
function mkTrack(ctrl: Pt[], runs: number[]): TrackDef {
  const t = new Track(catmull(ctrl, 5));
  const near = t.pts.map((p) => STRUCT.some((q) => dist(p, q) < ROPE_W * 1.5));
  const z: number[] = [];
  let run = -1;
  const zRuns: number[] = [];
  for (let i = 0; i < near.length; i++) {
    if (near[i] && (i === 0 || !near[i - 1])) {
      run++;
      zRuns.push(t.cum[i]);
    }
    z.push(near[i] ? (runs[run] ?? 1) : 0);
  }
  // spread each crossing's depth a little either side so the over/under reads cleanly
  const zz = z.slice();
  for (let i = 0; i < z.length; i++) {
    if (z[i] !== 0) continue;
    for (let j = Math.max(0, i - 2); j <= Math.min(z.length - 1, i + 2); j++) if (z[j] !== 0) zz[i] = z[j];
  }
  return { t, z: zz, zRuns };
}

const U1: Pt = { x: 150, y: 180 };
const T1: Pt = { x: 203, y: 172 };
const D1: Pt = { x: 194, y: 300 };

/** main + decoy track per threading stage */
const TRACKS = {
  up: [
    mkTrack([Q0, { x: 168, y: 280 }, { x: 170, y: 256 }, { x: 166, y: 232 }, { x: 158, y: 204 }, U1], [-1, 1]),
    // past the hole on the outside
    mkTrack([Q0, { x: 150, y: 290 }, { x: 132, y: 266 }, { x: 126, y: 234 }, { x: 132, y: 204 }], [1, 1]),
  ],
  tree: [
    mkTrack([U1, { x: 147, y: 158 }, { x: 156, y: 138 }, { x: 176, y: 130 }, { x: 196, y: 137 }, { x: 205, y: 155 }, T1], [-1]),
    // straight back down without going round the standing part
    mkTrack([U1, { x: 160, y: 196 }, { x: 172, y: 214 }, { x: 182, y: 236 }, { x: 186, y: 258 }], [1, 1]),
  ],
  down: [
    mkTrack([T1, { x: 201, y: 192 }, { x: 198, y: 218 }, { x: 195, y: 246 }, { x: 194, y: 272 }, D1], [1, 1, -1]),
    // down the outside of the hole
    mkTrack([T1, { x: 222, y: 184 }, { x: 242, y: 214 }, { x: 250, y: 250 }, { x: 246, y: 290 }], [1, 1, 1]),
  ],
} as const;
const TAIL = mkTrack([D1, { x: 196, y: 330 }, { x: 200, y: 370 }, { x: 207, y: 410 }, { x: 222, y: 448 }, { x: 252, y: 476 }, { x: 292, y: 488 }, { x: 322, y: 466 }], []);
const THREAD_LEN = TRACKS.up[0].t.len + TRACKS.tree[0].t.len + TRACKS.down[0].t.len;
/** working rope from E0 to the end: starts as all eye, ends as eye + threaded route + tail */
const WK = EYE_TABLE[EYE_TABLE.length - 1].len;
/** eye size (units) right after threading, before any tail is pulled through */
export const EYE_AFTER_THREAD = WK - THREAD_LEN;
export const EYE_MAX = WK;

// ----- the hole-making stage: morph from the loose rope to the loop, driven by the grab point
const S1_PARTS = [standingPts((p) => p), HOLE.pts, catmull(HOOK_CTRL, 6), eyePts(EYE_K_MAX, E0, Q0)];
const S1_RAW = join(...S1_PARTS);
const M = 200;
const S1 = resampleN(S1_RAW, M);
const ROPE_LEN = polyLen(S1_RAW);
const S0_CTRL: Pt[] = [ANCHOR, { x: 180, y: 140 }, { x: 184, y: 230 }, { x: 204, y: 300 }, { x: 250, y: 342 }, { x: 304, y: 368 }, { x: 330, y: 420 }, { x: 318, y: 480 }, { x: 262, y: 512 }, { x: 180, y: 520 }, { x: 102, y: 506 }, { x: 54, y: 460 }, { x: 46, y: 396 }, { x: 66, y: 340 }, { x: 108, y: 316 }];
const S0 = (() => {
  // trim/extend the loose rope to the same length as the tied one
  const raw = catmull(S0_CTRL, 4);
  const T = new Track(raw);
  const pts = T.len >= ROPE_LEN ? T.upTo(ROPE_LEN) : raw;
  return resampleN(pts, M);
})();
/** morph index of the point that ends up crossing over the standing part at X */
const G = Math.round(((polyLen(join(S1_PARTS[0], S1_PARTS[1])) / ROPE_LEN) * (M - 1)));
/** per-point sideways bulge so the rope swings round into a loop instead of sliding straight */
const BULGE = S0.map((_, i) => {
  const d = Math.abs(i - G) / M;
  return Math.max(0, 1 - d * 3.2);
});
function morphPt(i: number, p: number): Pt {
  const a = S0[i];
  const b = S1[i];
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  // swing out to the left of the direction of travel
  const m = { x: (a.x + b.x) / 2 + dy * 0.55 * BULGE[i], y: (a.y + b.y) / 2 - dx * 0.55 * BULGE[i] };
  const u = 1 - p;
  return { x: u * u * a.x + 2 * u * p * m.x + p * p * b.x, y: u * u * a.y + 2 * u * p * m.y + p * p * b.y };
}
const HOLE_TRACK_P = Array.from({ length: 61 }, (_, i) => i / 60);
const HOLE_TRACK = new Track(HOLE_TRACK_P.map((p) => morphPt(G, p)));
function holeP(s: number) {
  const T = HOLE_TRACK;
  if (s <= 0) return 0;
  if (s >= T.len) return 1;
  for (let i = 1; i < T.cum.length; i++) if (T.cum[i] >= s) return HOLE_TRACK_P[i - 1] + ((s - T.cum[i - 1]) / (T.cum[i] - T.cum[i - 1] || 1)) * (HOLE_TRACK_P[i] - HOLE_TRACK_P[i - 1]);
  return 1;
}
/** depth of the finished loop (for the end of the morph) */
const S1Z = S1.map((p, i) => (i > G - 4 && i <= G + 1 ? 1 : 0));

// ---------------------------------------------------------------- state
export type KnotEvent =
  | { type: 'advance'; stage: Stage }
  | { type: 'mistake'; text: string }
  | { type: 'info'; text: string }
  | { type: 'sound'; name: 'whoosh' | 'creak' | 'pickup' | 'drop'; vol: number }
  | { type: 'fail'; text: string };

export type Sim = {
  stage: Stage;
  mods: KnotMods;
  mistakes: number;
  time: number;
  /** progress along the current stage's track (target, from the hand) and shown (smoothed) */
  s: number;
  sv: number;
  /** 0 = the right path, 1 = a wrong path, null = not committed yet */
  branch: 0 | 1 | null;
  held: null | 'end' | 'eye';
  /** threaded length of finished stages */
  done: number;
  sTail: number;
  sTailV: number;
  pull: number;
  pullV: number;
  setProgress: number;
  rewind: boolean;
  mistakeCd: number;
  creakT: number;
  creaked: boolean;
  queue: KnotEvent[];
};

export function freshSim(mods: KnotMods = {}): Sim {
  return {
    stage: 'hole',
    mods,
    mistakes: 0,
    time: 0,
    s: 0,
    sv: 0,
    branch: null,
    held: null,
    done: 0,
    sTail: 0,
    sTailV: 0,
    pull: 0,
    pullV: 0,
    setProgress: 0,
    rewind: false,
    mistakeCd: 0,
    creakT: 0,
    creaked: false,
    queue: [],
  };
}

const threading = (st: Stage): st is 'up' | 'tree' | 'down' => st === 'up' || st === 'tree' || st === 'down';
const NEXT: Record<'up' | 'tree' | 'down', Stage> = { up: 'tree', tree: 'down', down: 'set' };
const WRONG: Record<'up' | 'tree' | 'down', string> = {
  up: 'Missed the hole — the rabbit comes UP through it',
  tree: 'Round the back of the tree first',
  down: 'Back DOWN through the same hole',
};

function curTrack(s: Sim): TrackDef | null {
  if (!threading(s.stage)) return null;
  return TRACKS[s.stage][s.branch ?? 0];
}

/** knot shrink as it sets, around the hole */
function setScale(s: Sim) {
  const k = 1 - 0.2 * s.setProgress;
  return (p: Pt): Pt => ({ x: HOLE_C.x + (p.x - HOLE_C.x) * k, y: HOLE_C.y - 30 + (p.y - HOLE_C.y + 30) * k });
}

export function eyeLen(s: Sim) {
  if (s.stage === 'hole') return WK;
  if (threading(s.stage)) return WK - s.done - s.sv;
  return WK - THREAD_LEN - s.sTailV;
}

/** loop size in "rope segments" (tenths), for the variants' loop bands */
export function loopSize(s: Sim): number | null {
  return s.stage === 'hole' ? null : eyeLen(s) / 10;
}

function gust(s: Sim) {
  const w = s.mods.wind ?? 0;
  if (!w) return { x: 0, y: 0 };
  const t = s.time;
  const g = w * 0.55 * Math.sin(t * 0.9) * (0.6 + 0.4 * Math.sin(t * 2.3));
  return { x: g, y: g * 0.2 * Math.cos(t * 1.7) };
}

// ---------------------------------------------------------------- shape
export type Shape = { pts: Pt[]; z: number[] };

export function shape(s: Sim): Shape {
  if (s.stage === 'hole') {
    const p = holeP(s.sv);
    const pts = S0.map((_, i) => morphPt(i, p));
    return { pts, z: S1Z.map((z) => (p > 0.8 ? z : 0)) };
  }
  const f = setScale(s);
  const pts: Pt[] = [];
  const z: number[] = [];
  const add = (ps: Pt[], zs: number | number[]) => {
    ps.forEach((p, i) => {
      if (pts.length && i === 0) return;
      pts.push(p);
      z.push(typeof zs === 'number' ? zs : (zs[i] ?? 0));
    });
  };
  add(standingPts(f), 0);
  const hole = HOLE.pts.map(f);
  add(
    hole,
    hole.map((_, i) => (i >= hole.length - 3 ? 1 : 0)),
  );
  add(catmull(HOOK_CTRL.map(f), 6), 0);
  const eyeStart = pts.length - 1;
  const sag = (s.mods.gravity ? 14 : 0) + s.pullV;
  add(eyePts(kForLen(eyeLen(s)), f(E0), f(Q0), sag), 0);
  const eyeEnd = pts.length - 1;

  // threaded route
  const order: ('up' | 'tree' | 'down')[] = ['up', 'tree', 'down'];
  const routeStart = pts.length - 1;
  for (const st of order) {
    if (threading(s.stage) && st === s.stage) {
      const tr = curTrack(s)!;
      const part = tr.t.upTo(s.sv);
      add(part.map(f), tr.z);
      break;
    }
    const tr = TRACKS[st][0];
    add(tr.t.pts.map(f), tr.z);
    if (st === 'down') {
      const off = { x: f(D1).x - D1.x, y: f(D1).y - D1.y };
      add(
        TAIL.t.upTo(Math.max(0.5, s.sTailV)).map((p) => ({ x: p.x + off.x, y: p.y + off.y })),
        0,
      );
    }
  }

  // weather: wind sways the loose parts, the tip most
  const g = gust(s);
  if (g.x || g.y) {
    for (let i = eyeStart; i <= eyeEnd; i++) {
      const w = Math.sin((Math.PI * (i - eyeStart)) / Math.max(1, eyeEnd - eyeStart));
      pts[i] = { x: pts[i].x + g.x * w, y: pts[i].y + g.y * w };
    }
    const n = pts.length;
    let L = 0;
    for (let i = n - 1; i > routeStart && L < 90; i--) {
      const w = 1 - L / 90;
      pts[i] = { x: pts[i].x + g.x * w * 0.6, y: pts[i].y + g.y * w * 0.6 };
      L += dist(pts[i], pts[i - 1]);
    }
  }
  return { pts, z };
}

/** The bit you hold: in the hole stage a spot on the rope, otherwise the end. */
export function handle(s: Sim): Pt {
  if (s.stage === 'hole') return morphPt(G, holeP(s.sv));
  const sh = shape(s);
  return sh.pts[sh.pts.length - 1];
}

/** bottom of the eye, which you pull to load and set the knot */
export function eyeHandle(s: Sim): Pt {
  const k = kForLen(eyeLen(s));
  const f = setScale(s);
  const c = f({ x: 196, y: 300 + 100 * k });
  return { x: c.x, y: c.y + (24 + 102 * k) * (1 - 0.2 * s.setProgress) + (s.mods.gravity ? 14 : 0) + s.pullV };
}

/** The hole's outline (for the fill), centre, and the spot to label the standing part. */
export function holeOutline(s: Sim) {
  const f = setScale(s);
  return { poly: HOLE.pts.map(f), c: f(HOLE_C), tree: f({ x: 176, y: 128 }) };
}

/** Remaining part of the path to follow (for the dashed guide). */
export function guidePts(s: Sim): Pt[] | null {
  if (s.stage === 'hole') return HOLE_TRACK.from(s.sv);
  if (threading(s.stage)) {
    const f = setScale(s);
    // on a wrong path: show the right one from where the passes split
    return TRACKS[s.stage][0].t.from(s.branch === 0 ? s.sv : 0).map(f);
  }
  if (s.stage === 'set' && s.sTail < TAIL_MIN) {
    const f = setScale(s);
    const off = { x: f(D1).x - D1.x, y: f(D1).y - D1.y };
    return TAIL.t
      .from(s.sTailV)
      .filter((_, i, a) => i < a.length && dist(a[0], a[i]) < 70)
      .map((p) => ({ x: p.x + off.x, y: p.y + off.y }));
  }
  return null;
}

export function tailReady(s: Sim) {
  return s.sTail >= TAIL_MIN;
}

// ---------------------------------------------------------------- input (canonical coords)
export function grab(s: Sim, p: Pt): 'ok' | 'knot' | null {
  if (s.rewind || s.stage === 'won') return null;
  if (s.stage === 'set') {
    const tip = handle(s);
    const eh = eyeHandle(s);
    const dT = dist(p, tip);
    const dE = dist(p, eh);
    if (dE < 40 && (dE < dT || dT > 40)) {
      s.held = 'eye';
      return 'ok';
    }
    if (dT < 40) {
      s.held = 'end';
      return 'ok';
    }
  } else if (dist(p, handle(s)) < 42) {
    s.held = 'end';
    return 'ok';
  }
  return shape(s).pts.some((q) => dist(p, q) < 22) ? 'knot' : null;
}

export function drag(s: Sim, p: Pt) {
  if (!s.held || s.rewind) return;
  if (s.stage === 'hole') {
    s.s = HOLE_TRACK.project(p, s.s, 60).s;
    return;
  }
  if (threading(s.stage)) {
    const defs = TRACKS[s.stage];
    const before = s.s;
    if (s.branch === null || s.s < 26) {
      // not committed yet: whichever path the hand is following
      const a = defs[0].t.project(p, 0, 80);
      const b = defs[1].t.project(p, 0, 80);
      const start = defs[0].t.pts[0];
      if (dist(p, start) < 12) {
        s.s = Math.min(a.s, b.s);
      } else if (a.d <= b.d + 2) {
        s.branch = 0;
        s.s = a.s;
      } else {
        s.branch = 1;
        s.s = b.s;
      }
    } else {
      s.s = defs[s.branch].t.project(p, s.s, 50).s;
    }
    if (s.mods.slick && s.s - before > 42) {
      // wet nylon: yank it and it slips out of your fingers
      s.s = before;
      s.held = null;
      s.queue.push({ type: 'info', text: 'Too fast — the wet rope slipped' }, { type: 'sound', name: 'drop', vol: 0.4 });
    }
    return;
  }
  if (s.stage === 'set') {
    if (s.held === 'end') {
      const f = setScale(s);
      const off = { x: f(D1).x - D1.x, y: f(D1).y - D1.y };
      const q = TAIL.t.project({ x: p.x - off.x, y: p.y - off.y }, s.sTail, 60);
      s.sTail = Math.max(0, Math.min(TAIL_MAX, q.s));
    } else if (s.held === 'eye') {
      const rest = eyeHandle({ ...s, pullV: 0 } as Sim);
      s.pull = Math.max(0, Math.min(PULL_MAX, p.y - rest.y));
    }
  }
}

export function release(s: Sim) {
  s.held = null;
}

// ---------------------------------------------------------------- tick
export function tickSim(s: Sim, dt: number, playing: boolean): KnotEvent[] {
  const ev: KnotEvent[] = s.queue.splice(0);
  s.time += dt;
  s.mistakeCd = Math.max(0, s.mistakeCd - dt);

  if (s.rewind) {
    // a wrong path: the end is drawn smoothly back to where that pass began
    s.s = Math.max(0, s.s - 320 * dt);
    if (s.s <= 0 && s.sv < 0.5) {
      s.rewind = false;
      s.branch = null;
    }
  } else if (!s.held && (s.stage === 'hole' || threading(s.stage))) {
    // let go mid-pass: slippery / hanging / windy rope slides back out
    const back = s.mods.slick ? 150 : s.mods.gravity ? 90 : s.mods.wind ? 26 : 0;
    if (back) s.s = Math.max(0, s.s - back * dt);
  }
  const ease = Math.min(1, dt * 24);
  s.sv += (s.s - s.sv) * ease;
  if (Math.abs(s.s - s.sv) < 0.05) s.sv = s.s;
  if (s.stage === 'set') {
    if (s.held !== 'eye') s.pull = 0;
    s.sTailV += (s.sTail - s.sTailV) * ease;
    s.pullV += (s.pull - s.pullV) * Math.min(1, dt * (s.held === 'eye' ? 24 : 10));
  }
  if (!playing) return ev;

  const advance = (st: Stage) => {
    s.stage = st;
    s.s = 0;
    s.sv = 0;
    s.branch = null;
    s.creaked = false;
    ev.push({ type: 'advance', stage: st });
  };
  const mistake = (text: string) => {
    if (s.mistakeCd > 0) return;
    s.mistakeCd = 1.2;
    s.mistakes++;
    ev.push({ type: 'mistake', text });
  };

  if (s.stage === 'hole') {
    // close enough: glide the last bit in, then move on (no jump)
    if (s.s >= HOLE_TRACK.len - 5) s.s = HOLE_TRACK.len;
    if (s.sv >= HOLE_TRACK.len - 0.3) {
      s.held = null;
      advance('up');
    }
    return ev;
  }

  if (threading(s.stage)) {
    const st = s.stage;
    const tr = curTrack(s)!;
    if (s.branch === 1 && !s.rewind && s.sv >= tr.t.len * 0.6) {
      mistake(WRONG[st]);
      s.rewind = true;
      s.held = null;
      return ev;
    }
    if (s.branch === 0 && !s.creaked && tr.zRuns.length && s.sv > tr.zRuns[0] + 4) {
      s.creaked = true;
      ev.push({ type: 'sound', name: st === 'tree' ? 'creak' : 'whoosh', vol: 0.45 });
    }
    if (s.branch === 0 && s.s >= tr.t.len - 5) s.s = tr.t.len;
    if (s.branch === 0 && s.sv >= tr.t.len - 0.3) {
      s.done += tr.t.len;
      advance(NEXT[st]);
    }
    return ev;
  }

  if (s.stage === 'set') {
    const eye = eyeLen(s) / 10;
    const lo = s.mods.loopMin;
    const hi = s.mods.loopMax;
    if (lo !== undefined && eye < lo) {
      ev.push({ type: 'fail', text: 'Loop pulled too small — it won’t fit around a person' });
      return ev;
    }
    const slip = s.mods.slick ? 0.6 : 1;
    if (s.held === 'eye' && s.pull > 8) {
      if (s.sTail < TAIL_MIN) ev.push({ type: 'info', text: 'Pull the end through first — leave a tail' });
      else if (hi !== undefined && eye > hi) ev.push({ type: 'info', text: 'Loop too big — pull more tail through' });
      else {
        // a harder pull sets it faster; easing off stops it (never tightens by itself)
        s.setProgress = Math.min(1, s.setProgress + dt * 0.7 * slip * Math.min(1, (s.pull - 8) / 30));
        s.creakT -= dt;
        if (s.creakT <= 0) {
          s.creakT = 0.28;
          ev.push({ type: 'sound', name: 'creak', vol: 0.5 });
        }
      }
    } else if (s.mods.slick && s.held !== 'eye' && s.setProgress > 0) {
      // wet nylon: a half-set knot works itself loose
      s.setProgress = Math.max(0, s.setProgress - dt * 0.35);
    }
    if (s.setProgress >= 1) {
      s.held = null;
      s.pull = 0;
      advance('won');
    }
  }
  return ev;
}

/** sizes (in tenths) the loop band meter spans */
export const LOOP_RANGE = { lo: Math.floor((EYE_AFTER_THREAD - TAIL_MAX) / 10) - 2, hi: Math.ceil(EYE_AFTER_THREAD / 10) + 2 };
