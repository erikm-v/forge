import { catmull, polyLen, Track } from '../shared/path';
import { dist, type Pt } from '../shared/scene';
import type { HitchMods } from './variants';

/*
 * Path-driven clove hitch + taut-line hitch. No physics solver: every stage has an authored
 * track the working end runs along and the rope's whole shape is a pure function of how far
 * along it you are. The finger is projected onto the track only near where the end already
 * is, so the rope follows the hand smoothly and can never snap or creep by itself.
 *
 * Wrong ways (decoy tracks) are real paths too: follow one and it counts a mistake, then the
 * end glides back to where that pass began. Depth: z < 0 is behind the pole / stake / line.
 *
 * Built in one canonical orientation; the screen mirrors it for `mirror`.
 */

export const VBW = 360;
export const VBH = 540;
export const GROUND = 470;
export const ROPE_W = 8;
const PI = Math.PI;

export type Stage =
  | 'c-wrap1'
  | 'c-cross'
  | 'c-wrap2'
  | 'c-tuck'
  | 'c-snug'
  | 'c-done'
  | 't-round'
  | 't-in1'
  | 't-in2'
  | 't-out'
  | 't-snug'
  | 't-slide'
  | 'won';
export const CLOVE_STAGES: Stage[] = ['c-wrap1', 'c-cross', 'c-wrap2', 'c-tuck', 'c-snug'];
export const TAUT_STAGES: Stage[] = ['t-round', 't-in1', 't-in2', 't-out', 't-snug', 't-slide'];
type Thread = 'c-wrap1' | 'c-cross' | 'c-wrap2' | 'c-tuck' | 't-round' | 't-in1' | 't-in2' | 't-out';
const CLOVE_THREADS: Thread[] = ['c-wrap1', 'c-cross', 'c-wrap2', 'c-tuck'];
const TAUT_THREADS: Thread[] = ['t-round', 't-in1', 't-in2', 't-out'];
export const isThread = (st: Stage): st is Thread => (CLOVE_THREADS as Stage[]).includes(st) || (TAUT_THREADS as Stage[]).includes(st);
export const isCloveScene = (st: Stage) => st.startsWith('c-');

const NEXT: Record<Thread, Stage> = {
  'c-wrap1': 'c-cross',
  'c-cross': 'c-wrap2',
  'c-wrap2': 'c-tuck',
  'c-tuck': 'c-snug',
  't-round': 't-in1',
  't-in1': 't-in2',
  't-in2': 't-out',
  't-out': 't-snug',
};
const WRONG: Partial<Record<Thread, string>> = {
  'c-cross': 'Cross OVER it to make the X',
  'c-wrap2': 'Wrong way round! Same direction',
  'c-tuck': 'Over the X unwinds. Tuck UNDER',
  't-in1': 'Inside the loop: toward stake',
  't-in2': 'Wrong way! Same direction',
  't-out': 'Third wrap goes ABOVE: outside',
};

// ---------------------------------------------------------------- pieces
type Piece = { pts: Pt[]; z: number[] };
type TrackDef = { t: Track; z: number[] };

function cat(...ps: Piece[]): Piece {
  const pts: Pt[] = [];
  const z: number[] = [];
  for (const p of ps)
    p.pts.forEach((q, i) => {
      if (pts.length && i === 0) return;
      pts.push(q);
      z.push(p.z[i]);
    });
  return { pts, z };
}
function seg(a: Pt, b: Pt, zv: number, step = 4): Piece {
  const n = Math.max(1, Math.ceil(dist(a, b) / step));
  const pts = Array.from({ length: n + 1 }, (_, i) => ({ x: a.x + ((b.x - a.x) * i) / n, y: a.y + ((b.y - a.y) * i) / n }));
  return { pts, z: pts.map(() => zv) };
}
function spl(ctrl: Pt[], zv: number): Piece {
  const pts = catmull(ctrl, 4);
  return { pts, z: pts.map(() => zv) };
}
const mk = (p: Piece): TrackDef => ({ t: new Track(p.pts), z: p.z });

function bez(a: Pt, c1: Pt, c2: Pt, b: Pt, n = 28): Pt[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    const u = 1 - t;
    return {
      x: u * u * u * a.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * b.x,
      y: u * u * u * a.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * b.y,
    };
  });
}
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const unit = (v: Pt): Pt => {
  const m = Math.hypot(v.x, v.y) || 1;
  return { x: v.x / m, y: v.y / m };
};

// ---------------------------------------------------------------- clove hitch (pole)
export const CX = 180;
const CYC = 292;
/** tarp grommet the ridgeline comes from */
export const TARP_G: Pt = { x: 30, y: 192 };
const C_E0: Pt = { x: 84, y: 280 };
const DIR_G = unit({ x: TARP_G.x - C_E0.x, y: TARP_G.y - C_E0.y });
/** pull (units) on each end that fully sets the clove */
const PE = 40;
const PS = 30;

type CloveGeo = { main: Record<string, TrackDef>; decoy: Record<string, TrackDef>; tailEnd: Pt; e0: Pt; R: number; xAt: Pt };

function cloveGeo(pw: number, T: number, standPull: number): CloveGeo {
  const R = pw + 11 - 5.5 * T;
  const sq = 1 - 0.35 * T;
  const Y = (y: number) => CYC + (y - CYC) * 1.45 * sq;
  const hel = (f0: number, f1: number, y0: number, y1: number, zf: number): Piece => {
    const n = Math.max(3, Math.ceil((Math.abs(f1 - f0) * R) / 4));
    const pts: Pt[] = [];
    const z: number[] = [];
    for (let i = 0; i <= n; i++) {
      const f = f0 + ((f1 - f0) * i) / n;
      pts.push({ x: CX + R * Math.cos(f), y: Y(y0 + ((y1 - y0) * i) / n) });
      z.push(Math.sin(f) > 1e-6 ? zf : -1);
    }
    return { pts, z };
  };
  const e0 = { x: C_E0.x + DIR_G.x * standPull, y: C_E0.y + DIR_G.y * standPull };
  const peek = { x: CX - R * Math.cos(0.35), y: Y(312) };
  const main = {
    'c-wrap1': mk(cat(seg(e0, { x: CX, y: Y(276) }, 1), hel(PI / 2, 0, 276, 272, 1), hel(0, -PI - 0.35, 272, 232, 1))),
    'c-cross': mk(hel(-PI - 0.35, -2 * PI, 232, 352, 2)),
    'c-wrap2': mk(hel(-2 * PI, -3 * PI - 0.35, 352, 312, 1)),
    'c-tuck': mk(cat(hel(-3 * PI - 0.35, -3.5 * PI, 312, 306, 1), seg({ x: CX, y: Y(306) }, { x: CX + Math.max(104, R + 70), y: Y(308) }, 1))),
  };
  const decoy = {
    'c-cross': mk(hel(-PI - 0.35, -2 * PI, 232, 212, 2)),
    'c-wrap2': mk(hel(-2 * PI, -PI - 0.12, 352, 390, 3)),
    'c-tuck': mk(spl([peek, { x: peek.x + 20, y: peek.y - 26 }, { x: CX + 18, y: Y(244) }, { x: CX + 74, y: Y(206) }], 3)),
  };
  const tl = main['c-tuck'].t;
  // where the rider crosses over the standing part (for the "X" label)
  let xAt = main['c-cross'].t.pts[0];
  let best = Infinity;
  const w1 = main['c-wrap1'];
  const firstBack = w1.z.findIndex((v) => v < 0);
  for (const q of main['c-cross'].t.pts)
    w1.t.pts.forEach((r, i) => {
      if (i >= firstBack) return;
      const dd = dist(q, r);
      if (dd < best) {
        best = dd;
        xAt = q;
      }
    });
  return { main, decoy, tailEnd: tl.pts[tl.pts.length - 1], e0, R, xAt };
}

// ---------------------------------------------------------------- taut-line hitch (guy line)
/** fly guy-out point when taut / when slack */
const F_T: Pt = { x: 70, y: 104 };
const F_L: Pt = { x: 50, y: 130 };
/** where the line goes round the stake */
export const STAKE: Pt = { x: 318, y: 440 };
const U = unit({ x: STAKE.x - F_T.x, y: STAKE.y - F_T.y });
const N = { x: U.y, y: -U.x };
export const AXIS_U = U;
const AX = (a: number, b: number): Pt => ({ x: F_T.x + U.x * a + N.x * b, y: F_T.y + U.y * a + N.y * b });
const A_END = 372;
const A0 = 250;
/** pull on the tail that snugs the wraps */
const PT = 34;
/** slack (rope length over the chord) left in the line once the hitch is tied */
const ES = 55;
const E_START = 90;
const TAIL_DIR = unit({ x: AX(4, -40).x - AX(0, 0).x, y: AX(4, -40).y - AX(0, 0).y });

type TautGeo = { main: Record<string, TrackDef>; decoy: Record<string, TrackDef>; ht: Pt; tailBase: Pt; tip0: Pt; center: Pt };

function tautGeo(T: number, d: number): TautGeo {
  const r = 24 - 14 * T;
  const p = 25 - 12 * T;
  const a0 = A0 - d;
  const bR = 46 - 12 * T;
  const k = 0.32;
  const coil = (t0: number, t1: number, ac0: number, ac1: number, zf: number): Piece => {
    const n = Math.max(6, Math.ceil((Math.abs(t1 - t0) * r) / 3.5));
    const pts: Pt[] = [];
    const z: number[] = [];
    for (let i = 0; i <= n; i++) {
      const th = t0 + ((t1 - t0) * i) / n;
      const ac = ac0 + ((ac1 - ac0) * i) / n;
      pts.push(AX(ac - k * r * Math.cos(th), r * Math.sin(th)));
      z.push(Math.cos(th) < -1e-6 ? zf : -1);
    }
    return { pts, z };
  };
  const K = STAKE;
  const round = cat(
    spl([AX(A_END, 0), AX(A_END + 22, 0), { x: K.x - 9, y: K.y + 1 }], 0),
    spl([{ x: K.x - 9, y: K.y + 1 }, { x: K.x, y: K.y + 6 }, { x: K.x + 9, y: K.y + 3 }], -1),
    spl(
      [
        { x: K.x + 9, y: K.y + 3 },
        { x: K.x + 15, y: K.y - 12 },
        AX(388, bR),
        AX(330, bR),
        AX(a0 - 16, bR),
        AX(a0 - 28, (bR + r) / 2 + 1),
        AX(a0 - 19, r + 2),
        AX(a0, r),
      ],
      0,
    ),
  );
  const outEnd = a0 - p + 16;
  const main = {
    't-round': mk(round),
    't-in1': mk(coil(PI / 2, (5 * PI) / 2, a0, a0 + p, 1)),
    't-in2': mk(coil((5 * PI) / 2, (9 * PI) / 2, a0 + p, a0 + 2 * p, 1)),
    't-out': mk(
      cat(
        spl([AX(a0 + 2 * p, r), AX(a0 + 2 * p + 2, r * 0.7), AX(a0 + p, -0.05 * r), AX(a0 - 0.2 * p, -0.75 * r), AX(a0 - p, -r)], 2),
        coil((3 * PI) / 2, (5 * PI) / 2, a0 - p, a0 - p, 1),
        coil((5 * PI) / 2, (7 * PI) / 2, a0 - p, outEnd, 1),
        spl([AX(outEnd, -r), AX(outEnd + 2, -r - 16), AX(outEnd + 4, -r - 40)], 1),
      ),
    ),
  };
  const decoy = {
    't-in1': mk(coil(PI / 2, -(3 * PI) / 2, a0, a0 - p, 1)),
    't-in2': mk(coil((5 * PI) / 2, PI / 2, a0 + p, a0 + 2 * p, 1)),
    't-out': mk(coil((9 * PI) / 2, (13 * PI) / 2, a0 + 2 * p, a0 + 3 * p, 1)),
  };
  const ot = main['t-out'].t;
  return {
    main,
    decoy,
    ht: AX(a0 - 56, 0),
    tailBase: ot.pts[ot.pts.length - 1],
    tip0: AX(A0 - d - 22 + 16 + 4, -24 - 40),
    center: AX(a0 + p * 0.4, 0),
  };
}

const T_LEN = (() => {
  const g = tautGeo(0, 0);
  return TAUT_THREADS.reduce((a, st) => a + g.main[st].t.len, 0);
})();

// ---------------------------------------------------------------- state
export type HitchEvent =
  | { type: 'advance'; stage: Stage }
  | { type: 'mistake'; text: string }
  | { type: 'info'; text: string }
  | { type: 'good'; text: string }
  | { type: 'sound'; name: 'whoosh' | 'creak' | 'pickup' | 'drop' | 'thud' | 'snap'; vol: number }
  | { type: 'fail'; text: string };

export type Sim = {
  stage: Stage;
  mods: HitchMods;
  mistakes: number;
  time: number;
  s: number;
  sv: number;
  branch: 0 | 1 | null;
  held: null | 'end' | 'stand' | 'hitch';
  /** threaded length of finished stages of the current knot */
  done: number;
  rewind: boolean;
  mistakeCd: number;
  behindSnd: boolean;
  /** clove snug pulls */
  endPull: number;
  endPullV: number;
  standPull: number;
  standPullV: number;
  /** taut-line snug pull and slide distance */
  tPull: number;
  tPullV: number;
  d: number;
  dv: number;
  grabOff: number;
  creakAt: number;
  swapT: number;
  fadeT: number;
  /** rain stretch (extra slack) */
  stretch: number;
  stretchTarget: number;
  holdT: number;
  overArmed: boolean;
  infoArmed: boolean;
  queue: HitchEvent[];
};

export function freshSim(mods: HitchMods = {}): Sim {
  return {
    stage: 'c-wrap1',
    mods,
    mistakes: 0,
    time: 0,
    s: 0,
    sv: 0,
    branch: null,
    held: null,
    done: 0,
    rewind: false,
    mistakeCd: 0,
    behindSnd: false,
    endPull: 0,
    endPullV: 0,
    standPull: 0,
    standPullV: 0,
    tPull: 0,
    tPullV: 0,
    d: 0,
    dv: 0,
    grabOff: 0,
    creakAt: 0,
    swapT: 0,
    fadeT: 1,
    stretch: 0,
    stretchTarget: 0,
    holdT: 0,
    overArmed: true,
    infoArmed: false,
    queue: [],
  };
}

const pw = (s: Sim) => s.mods.poleR ?? 27;
export const cloveT = (s: Sim) => 0.5 * clamp01(s.endPullV / PE) + 0.5 * clamp01(s.standPullV / PS);
export const tautT = (s: Sim) => clamp01(s.tPullV / PT);

let cCache: { k: string; g: CloveGeo } | null = null;
function cg(s: Sim): CloveGeo {
  const k = `${pw(s)}|${cloveT(s).toFixed(4)}|${s.standPullV.toFixed(3)}`;
  if (!cCache || cCache.k !== k) cCache = { k, g: cloveGeo(pw(s), cloveT(s), s.standPullV) };
  return cCache.g;
}
let tCache: { k: string; g: TautGeo } | null = null;
function tg(s: Sim): TautGeo {
  const k = `${tautT(s).toFixed(4)}|${s.dv.toFixed(3)}`;
  if (!tCache || tCache.k !== k) tCache = { k, g: tautGeo(tautT(s), s.dv) };
  return tCache.g;
}

function curTrack(s: Sim): TrackDef | null {
  if (!isThread(s.stage)) return null;
  const g = isCloveScene(s.stage) ? cg(s) : tg(s);
  return s.branch === 1 ? g.decoy[s.stage] : g.main[s.stage];
}

/** slack left in the guy line (rope length beyond the straight chord), units */
export function guySlack(s: Sim) {
  if (isCloveScene(s.stage)) return E_START;
  if (isThread(s.stage)) {
    const done = s.done + (s.branch === 0 ? s.sv : 0);
    return lerp(E_START, ES, clamp01(done / T_LEN));
  }
  return ES - s.dv + s.stretch;
}
/** 0 = slack, 1 = just taut, >1 = over-tight */
export function tension(s: Sim) {
  return Math.max(0, Math.min(1.3, 1 - guySlack(s) / ES));
}
export function band(s: Sim) {
  return s.mods.sand ? { lo: 0.86, hi: 0.95, fail: 1.0 } : { lo: 0.84, hi: 1.02, fail: Infinity };
}
const OVER = 1.07;
const DMAX = ES * 1.18 + 22;

export function flyPoint(s: Sim): Pt {
  const t = Math.min(1, tension(s));
  return { x: lerp(F_L.x, F_T.x, t), y: lerp(F_L.y, F_T.y, t) };
}

/** cubic from a to b arriving along `dir` at b, sagging until its length is chord + slack */
function sagCurve(a: Pt, b: Pt, dirB: Pt, slack: number): Pt[] {
  const chord = dist(a, b);
  const build = (h: number) =>
    bez(a, { x: a.x + (b.x - a.x) * 0.3, y: a.y + (b.y - a.y) * 0.3 + h * 1.5 }, { x: b.x - dirB.x * chord * 0.35, y: b.y - dirB.y * chord * 0.35 + h * 0.25 }, b, 30);
  if (slack <= 0.3) return build(0);
  let lo = 0;
  let hi = 400;
  for (let i = 0; i < 22; i++) {
    const m = (lo + hi) / 2;
    if (polyLen(build(m)) - chord < slack) lo = m;
    else hi = m;
  }
  return build(lo);
}

function gust(s: Sim) {
  const w = s.mods.wind ?? 0;
  if (!w) return { x: 0, y: 0 };
  const t = s.time;
  const g = w * 0.5 * Math.sin(t * 0.9) * (0.6 + 0.4 * Math.sin(t * 2.3));
  return { x: g, y: g * 0.25 * Math.cos(t * 1.7) };
}

// ---------------------------------------------------------------- shape
export type Shape = { pts: Pt[]; z: number[] };

export function shape(s: Sim): Shape {
  const pts: Pt[] = [];
  const z: number[] = [];
  const add = (p: Piece | { pts: Pt[]; z: number[] }) => {
    p.pts.forEach((q, i) => {
      if (pts.length && i === 0) return;
      pts.push(q);
      z.push(p.z[i] ?? 0);
    });
  };
  const addTrack = (tr: TrackDef, upTo?: number) => {
    const ps = upTo === undefined ? tr.t.pts : tr.t.upTo(upTo);
    add({ pts: ps, z: ps.map((_, i) => tr.z[Math.min(i, tr.z.length - 1)]) });
  };
  const g0 = gust(s);
  let looseFrom = 0;
  if (isCloveScene(s.stage)) {
    const g = cg(s);
    // standing part from the tarp, slack shrinking as rope is drawn round the pole
    const done = s.done + (isThread(s.stage) && s.branch === 0 ? s.sv : 0);
    const tie = isThread(s.stage) ? clamp01(done / CLOVE_THREADS.reduce((a, st) => a + g.main[st].t.len, 0)) : 1;
    const slack = lerp(46, 12, tie) * (1 - 0.92 * clamp01(s.standPullV / PS));
    const lead = unit({ x: CX - g.e0.x, y: 0.0001 });
    const stand = sagCurve(TARP_G, g.e0, lead, slack);
    if (g0.x || g0.y) {
      for (let i = 1; i < stand.length - 1; i++) {
        const w = Math.sin((PI * i) / (stand.length - 1)) * Math.min(1, slack / 20);
        stand[i] = { x: stand[i].x + g0.x * w * 0.5, y: stand[i].y + g0.y * w * 0.5 };
      }
    }
    add({ pts: stand, z: stand.map(() => 1) });
    looseFrom = pts.length - 1;
    for (const st of CLOVE_THREADS) {
      if (st === s.stage) {
        addTrack(curTrack(s)!, s.sv);
        break;
      }
      addTrack(g.main[st]);
    }
    if (!isThread(s.stage)) {
      add(seg(g.tailEnd, { x: g.tailEnd.x + s.endPullV, y: g.tailEnd.y }, 1));
    }
  } else {
    const g = tg(s);
    const slack = guySlack(s);
    const F = flyPoint(s);
    const upper = sagCurve(F, g.ht, U, slack);
    // a slack line flaps in the wind; a taut one doesn't
    const flap = (s.mods.wind ? gust(s).x * 0.8 : 0) + (s.mods.rain ? 0 : 0);
    if (flap) {
      const k = clamp01(slack / ES);
      for (let i = 1; i < upper.length - 1; i++) {
        const w = Math.sin((PI * i) / (upper.length - 1)) * k;
        upper[i] = { x: upper[i].x + flap * w * 0.6, y: upper[i].y + Math.abs(flap) * w * 0.2 };
      }
    }
    add({ pts: upper, z: upper.map(() => 0) });
    add(seg(g.ht, AX(A_END, 0), 0));
    looseFrom = pts.length - 1;
    for (const st of TAUT_THREADS) {
      if (st === s.stage) {
        addTrack(curTrack(s)!, s.sv);
        break;
      }
      addTrack(g.main[st]);
    }
    if (!isThread(s.stage)) {
      const tip = { x: g.tip0.x + TAIL_DIR.x * s.tPullV, y: g.tip0.y + TAIL_DIR.y * s.tPullV };
      const b = g.tailBase;
      add(seg(b, tip, 1));
    }
  }
  // wind sways the free end while you work
  if ((g0.x || g0.y) && isThread(s.stage)) {
    const n = pts.length;
    let L = 0;
    for (let i = n - 1; i > looseFrom && L < 80; i--) {
      const w = 1 - L / 80;
      pts[i] = { x: pts[i].x + g0.x * w * 0.5, y: pts[i].y + g0.y * w * 0.5 };
      L += dist(pts[i], pts[i - 1]);
    }
  }
  return { pts, z };
}

/** the working end */
export function handle(s: Sim): Pt {
  const sh = shape(s);
  return sh.pts[sh.pts.length - 1];
}
/** clove: the standing part handle (pull toward the tarp) */
export function standHandle(s: Sim): Pt {
  return cg(s).e0;
}
export const STAND_DIR = DIR_G;
export const TAIL_PULL_DIR = TAIL_DIR;
/** taut-line: the hitch (grab to slide it) */
export function hitchHandle(s: Sim): Pt {
  return tg(s).center;
}
export function cloveInfo(s: Sim) {
  const g = cg(s);
  return { R: g.R, xAt: g.xAt, pw: pw(s) };
}
/** camera: zoom in on the taut-line hitch while it is being wrapped */
export function camFor(st: Stage): { z: number; x: number; y: number } {
  if (st === 't-in1' || st === 't-in2' || st === 't-out' || st === 't-snug') {
    const c = AX(A0 + 14, -6);
    return { z: 1.7, x: c.x, y: c.y };
  }
  return { z: 1, x: VBW / 2, y: VBH / 2 };
}
export function tautInfo(s: Sim) {
  const g = tg(s);
  return { ht: g.ht, fly: flyPoint(s), center: g.center, toward: AX(A0 + 110, -64) };
}

/** remaining part of the right path (for the dashed guide), with depth */
export function guide(s: Sim): Shape | null {
  if (!isThread(s.stage)) return null;
  const g = isCloveScene(s.stage) ? cg(s) : tg(s);
  const tr = g.main[s.stage];
  const from = s.branch === 0 ? s.sv : 0;
  const pts = tr.t.from(from);
  // z for each remaining point: find index offset
  const off = tr.t.pts.length - pts.length;
  return { pts, z: pts.map((_, i) => tr.z[Math.max(0, Math.min(tr.z.length - 1, off + i))]) };
}

/** the wrong path of this stage (dev/test only) */
export function decoyPts(s: Sim): Pt[] {
  if (!isThread(s.stage)) return [];
  const g = isCloveScene(s.stage) ? cg(s) : tg(s);
  return g.decoy[s.stage]?.t.pts ?? [];
}

// ---------------------------------------------------------------- input (canonical coords)
export function grab(s: Sim, p: Pt): 'ok' | 'rope' | null {
  if (s.rewind || s.stage === 'won' || s.stage === 'c-done') return null;
  if (s.stage === 'c-snug') {
    const tip = handle(s);
    const sh = standHandle(s);
    const dT = dist(p, tip);
    const dS = dist(p, sh);
    if (dS < 42 && dS <= dT) {
      s.held = 'stand';
      s.grabOff = p.x * STAND_DIR.x + p.y * STAND_DIR.y - s.standPull;
      return 'ok';
    }
    if (dT < 42) {
      s.held = 'end';
      s.grabOff = p.x - s.endPull;
      return 'ok';
    }
  } else if (s.stage === 't-snug') {
    if (dist(p, handle(s)) < 42) {
      s.held = 'end';
      s.grabOff = p.x * TAIL_DIR.x + p.y * TAIL_DIR.y - s.tPull;
      return 'ok';
    }
  } else if (s.stage === 't-slide') {
    if (dist(p, hitchHandle(s)) < 46) {
      s.held = 'hitch';
      s.grabOff = -(p.x * U.x + p.y * U.y) - s.d;
      s.infoArmed = true;
      return 'ok';
    }
  } else if (dist(p, handle(s)) < 42) {
    s.held = 'end';
    return 'ok';
  }
  return shape(s).pts.some((q) => dist(p, q) < 22) ? 'rope' : null;
}

export function drag(s: Sim, p: Pt) {
  if (!s.held || s.rewind) return;
  if (isThread(s.stage)) {
    const g = isCloveScene(s.stage) ? cg(s) : tg(s);
    const main = g.main[s.stage];
    const dec = g.decoy[s.stage];
    const before = s.s;
    if (dec && (s.branch === null || s.s < 22)) {
      const a = main.t.project(p, 0, 70);
      const b = dec.t.project(p, 0, 70);
      if (dist(p, main.t.pts[0]) < 10) s.s = Math.min(a.s, b.s);
      else if (a.d <= b.d + 3) {
        s.branch = 0;
        s.s = a.s;
      } else {
        s.branch = 1;
        s.s = b.s;
      }
    } else {
      if (s.branch === null) s.branch = 0;
      s.s = (s.branch === 1 && dec ? dec : main).t.project(p, s.s, 46).s;
    }
    if (s.mods.slick && s.s - before > 40) {
      // icy rope: yank it and it slips out of your fingers
      s.s = before;
      s.held = null;
      s.queue.push({ type: 'info', text: 'Too fast, the icy rope slipped' }, { type: 'sound', name: 'drop', vol: 0.4 });
    }
    return;
  }
  if (s.stage === 'c-snug') {
    if (s.held === 'end') s.endPull = Math.max(0, Math.min(PE, p.x - s.grabOff));
    else if (s.held === 'stand') s.standPull = Math.max(0, Math.min(PS, p.x * STAND_DIR.x + p.y * STAND_DIR.y - s.grabOff));
    return;
  }
  if (s.stage === 't-snug' && s.held === 'end') {
    s.tPull = Math.max(0, Math.min(PT, p.x * TAIL_DIR.x + p.y * TAIL_DIR.y - s.grabOff));
    return;
  }
  if (s.stage === 't-slide' && s.held === 'hitch') {
    s.d = Math.max(0, Math.min(DMAX, -(p.x * U.x + p.y * U.y) - s.grabOff));
  }
}

export function release(s: Sim) {
  s.held = null;
}

// ---------------------------------------------------------------- tick
export function tickSim(s: Sim, dt: number, playing: boolean): HitchEvent[] {
  const ev: HitchEvent[] = s.queue.splice(0);
  s.time += dt;
  s.mistakeCd = Math.max(0, s.mistakeCd - dt);
  s.fadeT = Math.min(1, s.fadeT + dt / 0.35);

  if (s.rewind) {
    s.s = Math.max(0, s.s - 300 * dt);
    if (s.s <= 0 && s.sv < 0.5) {
      s.rewind = false;
      s.branch = null;
    }
  } else if (!s.held && isThread(s.stage)) {
    // let go mid-pass: icy / windy rope slides back out
    const back = s.mods.slick ? 150 : s.mods.wind ? 26 : 0;
    if (back) s.s = Math.max(0, s.s - back * dt);
  }
  const ease = Math.min(1, dt * 24);
  const sm = (a: number, b: number) => (Math.abs(b - a) < 0.03 ? b : a + (b - a) * ease);
  s.sv = sm(s.sv, s.s);
  s.endPullV = sm(s.endPullV, s.endPull);
  s.standPullV = sm(s.standPullV, s.standPull);
  s.tPullV = sm(s.tPullV, s.tPull);
  s.dv = sm(s.dv, s.d);
  if (s.stretch < s.stretchTarget) s.stretch = Math.min(s.stretchTarget, s.stretch + dt * 9);
  if (!playing) return ev;

  const advance = (st: Stage) => {
    s.stage = st;
    s.s = 0;
    s.sv = 0;
    s.branch = null;
    s.behindSnd = false;
    ev.push({ type: 'advance', stage: st });
  };
  const mistake = (text: string) => {
    if (s.mistakeCd > 0) return;
    s.mistakeCd = 1.2;
    s.mistakes++;
    ev.push({ type: 'mistake', text });
  };

  if (isThread(s.stage)) {
    const st = s.stage;
    const tr = curTrack(s)!;
    if (s.branch === 1 && !s.rewind && s.sv >= Math.min(tr.t.len * 0.6, 70)) {
      mistake(WRONG[st] ?? 'Wrong way');
      s.rewind = true;
      s.held = null;
      return ev;
    }
    if (!s.behindSnd && s.branch !== 1) {
      const i = Math.min(tr.z.length - 1, tr.t.pts.length - 1, Math.max(0, tr.t.upTo(s.sv).length - 1));
      if (tr.z[i] < 0) {
        s.behindSnd = true;
        ev.push({ type: 'sound', name: 'whoosh', vol: 0.35 });
      }
    }
    if (s.branch !== 1 && s.s >= tr.t.len - 5) s.s = tr.t.len;
    if (s.branch !== 1 && s.sv >= tr.t.len - 0.3) {
      s.done += tr.t.len;
      const next = NEXT[st];
      // a new grip for the pulls, and while the view zooms in on the hitch
      if (next === 'c-snug' || next === 't-snug' || next === 't-in1') s.held = null;
      advance(next);
    }
    return ev;
  }

  if (s.stage === 'c-snug') {
    const T = cloveT(s);
    if (s.held && T > s.creakAt + 0.08) {
      s.creakAt = T;
      ev.push({ type: 'sound', name: 'creak', vol: 0.45 });
    }
    if (s.endPull >= PE * 0.97 && s.standPull >= PS * 0.97 && T > 0.97) {
      s.held = null;
      s.creakAt = 0;
      s.swapT = 0;
      ev.push({ type: 'good', text: 'Clove hitch set' });
      advance('c-done');
    }
    return ev;
  }

  if (s.stage === 'c-done') {
    s.swapT += dt;
    if (s.swapT >= 1.3) {
      s.done = 0;
      s.fadeT = 0;
      advance('t-round');
    }
    return ev;
  }

  if (s.stage === 't-snug') {
    const T = tautT(s);
    if (s.held && T > s.creakAt + 0.12) {
      s.creakAt = T;
      ev.push({ type: 'sound', name: 'creak', vol: 0.45 });
    }
    if (s.tPull >= PT * 0.97 && T > 0.97) {
      s.held = null;
      s.creakAt = 0;
      advance('t-slide');
    }
    return ev;
  }

  if (s.stage === 't-slide') {
    const tau = tension(s);
    const b = band(s);
    if (s.held === 'hitch' && Math.abs(s.dv - s.creakAt) > 7) {
      s.creakAt = s.dv;
      ev.push({ type: 'sound', name: 'creak', vol: 0.3 + 0.3 * Math.min(1, tau) });
    }
    if (tau > b.fail) {
      ev.push({ type: 'sound', name: 'snap', vol: 0.8 }, { type: 'fail', text: 'Too tight: the stake ripped out of the sand' });
      return ev;
    }
    if (tau > OVER) {
      if (s.overArmed) {
        s.overArmed = false;
        mistake('Too tight! Ease it back');
      }
    } else if (tau < b.hi) s.overArmed = true;
    if (!s.held) {
      if (tau >= b.lo && tau <= b.hi && s.stretch >= s.stretchTarget) {
        s.holdT += dt;
        if (s.holdT > 0.7) {
          if (s.mods.rain && s.stretchTarget === 0) {
            s.stretchTarget = 18;
            s.holdT = 0;
            ev.push({ type: 'info', text: 'Rain is stretching the wet line...' });
          } else {
            ev.push({ type: 'sound', name: 'thud', vol: 0.4 });
            advance('won');
          }
        }
      } else {
        s.holdT = 0;
        if (s.infoArmed && s.stretch >= s.stretchTarget) {
          s.infoArmed = false;
          if (tau < b.lo) ev.push({ type: 'info', text: s.stretchTarget ? 'Stretched. Slide it up again' : 'Still sagging. Slide it higher' });
          else if (tau > b.hi) ev.push({ type: 'info', text: 'Too tight. Ease it back down' });
        }
      }
    } else s.holdT = 0;
  }
  return ev;
}
