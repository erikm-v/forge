import type { SfxName } from '@/src/audio/sfx';
import { clamp, dist, segHit, type Pt } from '../shared/scene';
import type { MeasureVariant } from './variants';

/* ───────────── layout (viewBox units) ───────────── */
export const VBW = 360;
export const VBH = 600;
/** overview strip (whole board, tiny) */
export const OV_H = 110;
export const OX0 = 26;
export const OV_W = 296;
export const OBY0 = 50;
export const OBY1 = 72;
export const TPL_Y0 = 34;
export const TPL_Y1 = 47;
/** close-up (the "loupe"): K px per mm around view centre vx */
export const CU_Y = 114;
export const K = 5;
export const CX = VBW / 2;
export const FE = 164; // far edge of the board
export const NE = 484; // near edge (board is 64 mm wide)
export const BLADE_PX = 62;
export const RE = FE + BLADE_PX; // tape reading edge
export const TRAY_Y = 560;
export const SQ_ICON = { x: 84, y: TRAY_Y };
export const SAW_ICON = { x: 276, y: TRAY_Y };
export const PARK = { x: 150, y: 94 };
export const LEG = 178 * K;
export const LIP = 22;
export const NSAMP = 40;
export const HY_MIN = NE + 14;
export const HY_MAX = VBH + 20;
const STEER = 0.01; // how fast the blade follows your hand sideways, per px of stroke
const SAW_PX = 1100; // stroke px for a full cut
const BINS = 32;

export type Stage = 'hook' | 'pull' | 'mark' | 'check' | 'square' | 'xmark' | 'saw' | 'verify' | 'won';

export type Cfg = {
  units: 'mm' | 'in';
  targets: number[];
  boardMm: number;
  kerf: number;
  tol: number;
  vTol: number;
  crookTol: number;
  dark: boolean;
  timeLimit: number;
  looseHook: number;
  template: boolean;
  sawRate: number;
  sawDrift: number;
  maxMistakes?: number;
  noGuides: boolean;
  wood: [string, string];
};

export function cfgOf(v?: MeasureVariant): Cfg {
  return {
    units: v?.units ?? 'mm',
    targets: (v?.targets ?? [742]).slice().sort((a, b) => a - b),
    boardMm: v?.boardMm ?? 1000,
    kerf: v?.kerf ?? 2.5,
    tol: v?.tol ?? 2,
    vTol: v?.vTol ?? 1,
    crookTol: v?.crookTol ?? 1.5,
    dark: !!v?.dark,
    timeLimit: v?.timeLimit ?? 0,
    looseHook: v?.looseHook ?? 0,
    template: !!v?.template,
    sawRate: v?.sawRate ?? 1,
    sawDrift: v?.sawDrift ?? 0,
    maxMistakes: v?.maxMistakes,
    noGuides: !!v?.noGuides,
    wood: v?.wood ?? ['#E3B574', '#B98549'],
  };
}

export function stagesOf(c: Cfg): Stage[] {
  return c.template ? ['hook', 'mark', 'check', 'square', 'xmark', 'saw', 'verify'] : ['hook', 'pull', 'mark', 'check', 'square', 'xmark', 'saw', 'verify'];
}

/* ───────────── state ───────────── */
export type BP = { b: number; y: number };
export type Stroke = { pts: BP[]; kind: 'v' | 'line' | 'x' | 'stray'; bad?: boolean };
export type VMark = { b: number; target: number; void: boolean; checked: boolean };
export type Cut = { line: number; lineB: number; samples: (number | null)[]; p: number; done: boolean; warned: boolean };
export type Piece = { len: number; target: number; crook: number };

type Held =
  | { kind: 'hook' }
  | { kind: 'case'; off: number }
  | { kind: 'tmpl'; off: number }
  | { kind: 'lens'; x0: number; vx0: number }
  | { kind: 'scrub'; x0: number; vx0: number }
  | { kind: 'pencil'; mode: 'v' | 'x' | 'line' }
  | { kind: 'square'; dx: number; dy: number }
  | { kind: 'saw'; dx: number; dy: number; dir: number; run: number };

export type Ev =
  | { type: 'sfx'; name: SfxName; vol: number }
  | { type: 'mistake'; text: string }
  | { type: 'info'; text: string }
  | { type: 'good'; text: string }
  | { type: 'fail'; text: string }
  | { type: 'advance'; stage: Stage };

export type St = {
  c: Cfg;
  stages: Stage[];
  stage: Stage;
  mistakes: number;
  hookT: number;
  hooked: boolean;
  /** tape: case position (mm of blade out). template: old piece's left end (mm from the stop) */
  m: number;
  /** tape zero offset (hook riding on a chip) */
  z: number;
  zGoal: number;
  vx: number;
  strokes: Stroke[];
  cur: Stroke | null;
  vmarks: VMark[];
  checkPhase: 'retract' | 'pull' | 'look' | 'roll';
  skipWarned: boolean;
  sq: { on: boolean; b: number; gap: number; grow: number; cover: boolean[]; key: string };
  lines: { b: number; target: number; stroke: number }[];
  xPending: number[];
  xAt: BP | null;
  saw: { on: boolean; b: number; hy: number; grow: number; acc: number; idle: number };
  cuts: Cut[];
  active: number;
  pieces: Piece[] | null;
  offT: number;
  verifyT: number;
  reading: number | null;
  held: Held | null;
  light: Pt;
  tapAcc: number;
  ev: Ev[];
};

export function freshSt(c: Cfg): St {
  const stages = stagesOf(c);
  return {
    c,
    stages,
    stage: stages[0],
    mistakes: 0,
    hookT: 0,
    hooked: false,
    m: c.template ? 150 : 30,
    z: c.looseHook,
    zGoal: c.looseHook,
    vx: c.template ? 60 : 22,
    strokes: [],
    cur: null,
    vmarks: [],
    checkPhase: 'retract',
    skipWarned: false,
    sq: { on: false, b: 0, gap: 0, grow: 0, cover: new Array(BINS).fill(false), key: '' },
    lines: [],
    xPending: [],
    xAt: null,
    saw: { on: false, b: 0, hy: TRAY_Y, grow: 0, acc: 0, idle: 0 },
    cuts: [],
    active: -1,
    pieces: null,
    offT: -1,
    verifyT: -1,
    reading: null,
    held: null,
    light: { x: CX, y: RE },
    tapAcc: 0,
    ev: [],
  };
}

/* ───────────── geometry helpers ───────────── */
export const bx = (s: St, b: number) => CX + (b - s.vx) * K;
export const bOf = (s: St, x: number) => s.vx + (x - CX) / K;
export const ovs = (s: St) => OV_W / s.c.boardMm;
export const ov = (s: St, b: number) => OX0 + b * ovs(s);
const HOOKED_M = 30;
export const hookedCase = (s: St): Pt => ({ x: ov(s, HOOKED_M) + 11, y: OBY0 + 2 });
export function casePos(s: St): Pt {
  if (!s.hooked) {
    const h = hookedCase(s);
    return { x: PARK.x + (h.x - PARK.x) * s.hookT, y: PARK.y + (h.y - PARK.y) * s.hookT };
  }
  return { x: ov(s, s.m) + 11, y: OBY0 + 2 };
}
export const tplLen = (s: St) => s.c.targets[0];
/** board end on the right (moves in after the last cut) */
export function boardEnd(s: St) {
  return s.c.boardMm;
}
export const maxT = (s: St) => s.c.targets[s.c.targets.length - 1];
export const minT = (s: St) => s.c.targets[0];
/** y where the pencil stops (tape blade edge, or the board's far edge) */
export function edgeY(s: St, b: number) {
  if (!s.c.template && s.hooked && b >= s.z - 1 && b <= s.m) return RE;
  return FE;
}
/** what the measuring tool says at board position b */
export const readAt = (s: St, b: number) => (s.c.template ? b - s.m : b - s.z);

/** square tilt (degrees) when its fence isn't pressed to the edge */
export const sqTilt = (s: St) => Math.min(5, s.sq.gap * 0.09);
/** x of the square's guide edge at screen height y */
export function sqEdgeX(s: St, y: number) {
  const a = (sqTilt(s) * Math.PI) / 180;
  return bx(s, s.sq.b) + (NE + s.sq.gap - y) * Math.tan(a);
}

/* ───────────── formatting ───────────── */
function gcd(a: number, b: number): number {
  return b ? gcd(b, a % b) : a;
}
export function fmtLen(c: Cfg, mm: number, precise = false) {
  if (c.units === 'in') {
    const sx = Math.round((mm / 25.4) * (precise ? 32 : 16));
    const den = precise ? 32 : 16;
    const whole = Math.floor(sx / den);
    const rem = sx - whole * den;
    if (!rem) return `${whole}"`;
    const g = gcd(rem, den);
    return `${whole} ${rem / g}/${den / g}"`;
  }
  return precise ? `${mm.toFixed(1)} mm` : `${Math.round(mm)} mm`;
}
export function fmtDev(c: Cfg, dmm: number) {
  if (c.units === 'in') {
    const n = Math.round((Math.abs(dmm) / 25.4) * 32);
    if (!n) return 'on size';
    const g = gcd(n, 32);
    return `${n / g}/${32 / g}" ${dmm > 0 ? 'long' : 'short'}`;
  }
  if (Math.abs(dmm) < 0.25) return 'on size';
  return `${Math.abs(dmm).toFixed(1)} mm ${dmm > 0 ? 'long' : 'short'}`;
}

/* ───────────── events ───────────── */
const sfx = (s: St, name: SfxName, vol = 0.6) => s.ev.push({ type: 'sfx', name, vol });
function mistake(s: St, text: string) {
  s.mistakes++;
  s.ev.push({ type: 'mistake', text });
}
const info = (s: St, text: string) => s.ev.push({ type: 'info', text });
function advance(s: St, stage: Stage) {
  s.stage = stage;
  s.ev.push({ type: 'advance', stage });
}

/** tool sits in the tray (never taken, or left lying out of view) */
export const sqInTray = (s: St) => !s.sq.on || bx(s, s.sq.b) < -10 || bx(s, s.sq.b) > VBW + 150;
export const sawInTray = (s: St) => !s.saw.on || (s.active < 0 && (bx(s, s.saw.b) < -20 || bx(s, s.saw.b) > VBW + 20));

/* ───────────── input ───────────── */
function inCU(p: Pt) {
  return p.y >= CU_Y;
}

function trayGrab(s: St, which: 'square' | 'saw'): boolean {
  const order = s.stages.indexOf(s.stage);
  const need = s.stages.indexOf(which === 'square' ? 'square' : 'saw');
  if (order >= need) return true;
  if (s.stage === 'check' && s.checkPhase !== 'roll') {
    if (!s.skipWarned) {
      s.skipWarned = true;
      mistake(s, 'Measure twice, cut once');
    } else info(s, 'Measure again first');
    return false;
  }
  if (s.stage === 'check') info(s, 'Roll the tape in first');
  else if (which === 'saw' && s.stage === 'xmark') info(s, 'X the waste side first');
  else if (which === 'saw' && s.stage === 'square') info(s, 'Square a line first');
  else info(s, 'Mark it first');
  return false;
}

export function down(s: St, p: Pt): boolean {
  if (s.stage === 'won') return false;
  if (inCU(p)) s.light = { x: p.x, y: Math.max(p.y, CU_Y + 10) };
  // ── overview strip
  if (!inCU(p)) {
    if (!s.c.template) {
      const cp = casePos(s);
      const near = Math.abs(p.x - cp.x) < 22 && Math.abs(p.y - cp.y) < 24;
      if (!s.hooked && near) {
        s.held = { kind: 'hook' };
        sfx(s, 'pickup', 0.5);
        return true;
      }
      const caseOk = s.stage === 'pull' || s.stage === 'mark' || s.stage === 'check' || s.stage === 'verify';
      if (s.hooked && near && caseOk) {
        s.held = { kind: 'case', off: s.m - (p.x - OX0) / ovs(s) };
        sfx(s, 'pickup', 0.4);
        return true;
      }
    } else {
      const x0 = ov(s, s.m);
      const x1 = ov(s, s.m + tplLen(s));
      const tplOk = s.stage === 'hook' || s.stage === 'check' || s.stage === 'verify';
      if (tplOk && p.y > TPL_Y0 - 14 && p.y < TPL_Y1 + 10 && p.x > x0 - 8 && p.x < x1 + 8) {
        s.held = { kind: 'tmpl', off: s.m - (p.x - OX0) / ovs(s) };
        sfx(s, 'pickup', 0.4);
        return true;
      }
    }
    s.held = { kind: 'lens', x0: p.x, vx0: s.vx };
    return true;
  }
  // ── tray
  if (sqInTray(s) && dist(p, SQ_ICON) < 34) {
    if (!trayGrab(s, 'square')) return false;
    s.sq.on = true;
    s.sq.grow = 0;
    s.held = { kind: 'square', dx: -34, dy: -16 };
    placeSquare(s, p, -34, -16);
    sfx(s, 'pickup', 0.6);
    return true;
  }
  if (sawInTray(s) && dist(p, SAW_ICON) < 36) {
    if (!trayGrab(s, 'saw')) return false;
    s.saw.on = true;
    s.saw.grow = 0;
    s.saw.b = clamp(bOf(s, p.x), 0, boardEnd(s));
    s.saw.hy = clamp(p.y, HY_MIN, HY_MAX);
    s.held = { kind: 'saw', dx: p.x - bx(s, s.saw.b), dy: p.y - s.saw.hy, dir: 0, run: 0 };
    sfx(s, 'pickup', 0.6);
    return true;
  }
  // ── saw on the board
  if (s.saw.on) {
    const sx = bx(s, s.saw.b);
    const onHandle = Math.abs(p.x - sx) < 28 && Math.abs(p.y - (s.saw.hy + 8)) < 44;
    const onBlade = Math.abs(p.x - sx) < 14 && p.y < s.saw.hy && p.y > CU_Y;
    if (onHandle || onBlade) {
      s.held = { kind: 'saw', dx: p.x - sx, dy: p.y - s.saw.hy, dir: 0, run: 0 };
      sfx(s, 'pickup', 0.35);
      return true;
    }
  }
  // ── pencil along the square
  if (s.sq.on && s.stage === 'square' && p.y > FE - 10 && p.y < NE + 6) {
    const ex = sqEdgeX(s, clamp(p.y, FE, NE));
    if (p.x > ex - 5 && p.x < ex + 30) {
      startStroke(s, 'line');
      movePencil(s, p);
      return true;
    }
  }
  // ── square body
  // while marking the waste, the pencil wins over the square's body (grab it by the fence)
  if (s.sq.on && onSquare(s, p, s.stage === 'xmark')) {
    const cx = bx(s, s.sq.b);
    const cy = NE + s.sq.gap;
    s.held = { kind: 'square', dx: p.x - cx, dy: p.y - cy };
    sfx(s, 'pickup', 0.35);
    return true;
  }
  // ── free pencil (V or X) on the wood
  const drawStage = s.stage === 'mark' || (s.stage === 'check' && s.checkPhase === 'look') || s.stage === 'xmark';
  if (drawStage && p.y >= edgeY(s, bOf(s, p.x)) - 2 && p.y <= NE + 4) {
    const b = bOf(s, p.x);
    if (b > 0 && b < boardEnd(s)) {
      startStroke(s, s.stage === 'xmark' ? 'x' : 'v');
      movePencil(s, p);
      return true;
    }
  }
  // ── everything else scrubs the view
  if (p.y < NE + 20 || !s.sq.on) {
    s.held = { kind: 'scrub', x0: p.x, vx0: s.vx };
    return true;
  }
  return false;
}

export function onSquare(s: St, p: Pt, lipOnly = false) {
  const cx = bx(s, s.sq.b);
  const cy = NE + s.sq.gap;
  // in square-local coords (un-rotate)
  const a = (-sqTilt(s) * Math.PI) / 180;
  const dx = p.x - cx;
  const dy = p.y - cy;
  const lx = dx * Math.cos(a) - dy * Math.sin(a);
  const ly = dx * Math.sin(a) + dy * Math.cos(a);
  if (lx > 2 || lx < -LEG) return false;
  if (ly > LIP + 4) return false;
  if (lipOnly) return ly >= -4;
  // inside triangle (0,0),(0,-LEG),(-LEG,0) or on the lip
  return ly >= 0 || -ly <= LEG + lx;
}

function placeSquare(s: St, p: Pt, dx: number, dy: number) {
  const cx = p.x - dx;
  const cy = p.y - dy;
  const b = clamp(bOf(s, cx), -20, boardEnd(s) + 20);
  const gap = clamp(cy - NE, 0, 120);
  const was = s.sq.gap;
  s.sq.b = b;
  s.sq.gap = gap;
  if (was > 0.5 && gap === 0) sfx(s, 'clunk', 0.45);
  const key = `${b.toFixed(2)}:${gap.toFixed(1)}`;
  if (key !== s.sq.key) {
    s.sq.key = key;
    if (s.sq.cover.some(Boolean)) {
      s.sq.cover = new Array(BINS).fill(false);
      // the half-drawn line is orphaned
      for (const st of s.strokes) if (st.kind === 'line' && !s.lines.some((l) => s.strokes[l.stroke] === st)) st.kind = 'stray';
    }
  }
}

function startStroke(s: St, mode: 'v' | 'x' | 'line') {
  s.cur = { pts: [], kind: mode };
  s.strokes.push(s.cur);
  s.held = { kind: 'pencil', mode };
}

function movePencil(s: St, p: Pt) {
  const cur = s.cur;
  const h = s.held;
  if (!cur || !h || h.kind !== 'pencil') return;
  if (h.mode === 'line') {
    const y = clamp(p.y, FE, NE);
    const ex = sqEdgeX(s, y);
    if (Math.abs(p.x - (ex + 8)) > 46) {
      // pencil slid off the square
      endStroke(s);
      return;
    }
    const prev = cur.pts[cur.pts.length - 1];
    cur.pts.push({ b: bOf(s, ex + 1.5), y });
    const y0 = prev ? prev.y : y;
    const lo = Math.min(y0, y);
    const hi = Math.max(y0, y);
    for (let i = 0; i < BINS; i++) {
      const c0 = FE + ((NE - FE) * i) / BINS;
      const c1 = FE + ((NE - FE) * (i + 1)) / BINS;
      if (c1 >= lo && c0 <= hi) s.sq.cover[i] = true;
    }
    if (s.tapAcc++ % 6 === 0) sfx(s, 'tap', 0.12);
    if (s.sq.cover.filter(Boolean).length >= BINS - 1) finishLine(s);
    return;
  }
  let b = bOf(s, p.x);
  b = clamp(b, 0.2, boardEnd(s) - 0.2);
  const y = clamp(p.y, edgeY(s, b), NE);
  const last = cur.pts[cur.pts.length - 1];
  if (last && Math.hypot((last.b - b) * K, last.y - y) < 1.5) return;
  cur.pts.push({ b, y });
  if (s.tapAcc++ % 8 === 0) sfx(s, 'tap', 0.1);
}

function endStroke(s: St) {
  const cur = s.cur;
  s.cur = null;
  s.held = null;
  if (!cur) return;
  if (cur.kind === 'v') judgeV(s, cur);
  else if (cur.kind === 'x') judgeX(s, cur);
  else if (cur.kind === 'line') {
    // partial line: stays and can be continued while the square sits still
  }
}

/* ───────────── V marks ───────────── */
function judgeV(s: St, st: Stroke) {
  const pts = st.pts;
  if (pts.length < 3) {
    st.kind = 'stray';
    return;
  }
  let len = 0;
  for (let i = 1; i < pts.length; i++) len += Math.hypot((pts[i].b - pts[i - 1].b) * K, pts[i].y - pts[i - 1].y);
  if (len < 14) {
    st.kind = 'stray';
    return;
  }
  let vi = 0;
  for (let i = 1; i < pts.length; i++) if (pts[i].y < pts[vi].y) vi = i;
  // the V's point: middle of the bit pressed against the edge
  const tipPts = pts.filter((q) => q.y <= pts[vi].y + 0.6);
  const v = { b: tipPts.reduce((a, q) => a + q.b, 0) / tipPts.length, y: pts[vi].y };
  let l = 0;
  let r = 0;
  for (let i = 0; i <= vi; i++) l = Math.max(l, pts[i].y - v.y);
  for (let i = vi; i < pts.length; i++) r = Math.max(r, pts[i].y - v.y);
  const sx = (pts[0].b - v.b) * K;
  const ex = (pts[pts.length - 1].b - v.b) * K;
  const isV = l >= 16 && r >= 16 && sx * ex < 0 && Math.abs(sx) >= 3 && Math.abs(ex) >= 3;
  if (!isV) {
    st.kind = 'stray';
    st.bad = true;
    info(s, 'Draw a V: point on the tick');
    return;
  }
  if (v.y > edgeY(s, v.b) + 7) {
    st.kind = 'stray';
    st.bad = true;
    info(s, s.c.template ? 'Point the V at the board edge' : 'Point the V at the tape edge');
    return;
  }
  if (!s.c.template && (v.b > s.m - 2 || v.b < s.z)) {
    st.kind = 'stray';
    info(s, 'Pull the tape past it first');
    return;
  }
  const r0 = readAt(s, v.b);
  let ti = 0;
  for (let i = 1; i < s.c.targets.length; i++) if (Math.abs(r0 - s.c.targets[i]) < Math.abs(r0 - s.c.targets[ti])) ti = i;
  const target = s.c.targets[ti];
  const err = r0 - target;
  const already = s.vmarks.some((m) => m.target === target && !m.void);
  if (Math.abs(err) <= s.c.vTol) {
    sfx(s, 'tap', 0.7);
    if (already) return;
    const checked = s.stage === 'check';
    s.vmarks.push({ b: v.b, target, void: false, checked });
    if (checked) {
      s.ev.push({ type: 'good', text: `Re-marked at ${fmtLen(s.c, target)}` });
      maybeChecked(s);
    } else if (s.c.targets.every((t) => s.vmarks.some((m) => m.target === t && !m.void))) {
      advance(s, 'check');
      s.checkPhase = 'retract';
    }
    return;
  }
  st.bad = true;
  s.vmarks.push({ b: v.b, target, void: true, checked: false });
  if (s.c.template) mistake(s, 'Not at its end. Point at the end');
  else if (ti > 0 && Math.abs(r0 - (target - s.c.kerf)) <= s.c.vTol) mistake(s, `Forgot the kerf: ${fmtLen(s.c, target)}`);
  else mistake(s, `That's ${fmtLen(s.c, r0)}, not ${fmtLen(s.c, target)}`);
}

function maybeChecked(s: St) {
  const ok = s.c.targets.every((t) => s.vmarks.some((m) => m.target === t && !m.void && m.checked));
  if (!ok) return;
  if (s.c.template) {
    s.ev.push({ type: 'good', text: 'Checks out' });
    advance(s, 'square');
  } else {
    s.checkPhase = 'roll';
    s.ev.push({ type: 'good', text: 'Checks out. Roll it in' });
  }
}

/* ───────────── square line ───────────── */
function finishLine(s: St) {
  const cur = s.cur;
  s.cur = null;
  s.held = null;
  if (!cur) return;
  s.sq.cover = new Array(BINS).fill(false);
  sfx(s, 'step', 0.5);
  if (sqTilt(s) > 0.3) {
    cur.kind = 'stray';
    cur.bad = true;
    mistake(s, 'Square not flush: crooked line');
    return;
  }
  const lineB = bOf(s, sqEdgeX(s, RE) + 1.5);
  let best: VMark | null = null;
  for (const m of s.vmarks) if (!m.void && (!best || Math.abs(m.b - lineB) < Math.abs(best.b - lineB))) best = m;
  if (!best || Math.abs(best.b - lineB) > 10) {
    cur.kind = 'stray';
    cur.bad = true;
    mistake(s, 'No V there. Square off your V');
    return;
  }
  if (s.lines.some((l) => l.target === best.target)) {
    cur.kind = 'stray';
    info(s, 'Already squared. Next V');
    return;
  }
  if (Math.abs(best.b - lineB) > s.c.vTol + 0.6) {
    cur.kind = 'stray';
    cur.bad = true;
    mistake(s, 'Line misses your V');
    return;
  }
  s.lines.push({ b: lineB, target: best.target, stroke: s.strokes.indexOf(cur) });
  s.lines.sort((a, b) => a.b - b.b);
  if (s.lines.length === s.c.targets.length) {
    s.ev.push({ type: 'good', text: 'Square line' });
    advance(s, 'xmark');
  } else s.ev.push({ type: 'good', text: 'Next V' });
}

/* ───────────── X on the waste ───────────── */
function diagOf(st: Stroke) {
  const a = st.pts[0];
  const e = st.pts[st.pts.length - 1];
  if (!a || !e) return 0;
  const dx = (e.b - a.b) * K;
  const dy = e.y - a.y;
  if (Math.abs(dx) < 12 || Math.abs(dy) < 12 || Math.hypot(dx, dy) < 24) return 0;
  return Math.sign(dx * dy);
}

function judgeX(s: St, st: Stroke) {
  const d = diagOf(st);
  if (!d) {
    st.kind = 'stray';
    if (st.pts.length > 3) info(s, 'Two crossing strokes: an X');
    return;
  }
  const idx = s.strokes.indexOf(st);
  s.xPending = [...s.xPending.filter((i) => diagOf(s.strokes[i]) !== d), idx].slice(-2);
  if (s.xPending.length < 2) return;
  const [ia, ib] = s.xPending;
  const A = s.strokes[ia];
  const B = s.strokes[ib];
  const P = (q: BP): Pt => ({ x: q.b * K, y: q.y });
  const a0 = P(A.pts[0]);
  const a1 = P(A.pts[A.pts.length - 1]);
  const hit = segHit(a0, a1, P(B.pts[0]), P(B.pts[B.pts.length - 1]));
  if (!hit) {
    s.xPending = [ib];
    return;
  }
  const at: BP = { b: (a0.x + (a1.x - a0.x) * hit.t) / K, y: a0.y + (a1.y - a0.y) * hit.t };
  const last = s.lines[s.lines.length - 1];
  s.xPending = [];
  if (at.b > last.b + 1.5) {
    s.xAt = at;
    sfx(s, 'tap', 0.7);
    s.ev.push({ type: 'good', text: 'Waste marked' });
    advance(s, 'saw');
    return;
  }
  A.bad = true;
  B.bad = true;
  mistake(s, "That's your piece. X the waste");
}

/* ───────────── saw ───────────── */
function moveSaw(s: St, p: Pt) {
  const h = s.held;
  if (!h || h.kind !== 'saw') return;
  const hy = clamp(p.y - h.dy, HY_MIN, HY_MAX);
  const dy = hy - s.saw.hy;
  const ady = Math.abs(dy);
  s.saw.hy = hy;
  const fingerB = clamp(bOf(s, p.x - h.dx), -10, boardEnd(s) + 10);
  if (s.active < 0) {
    s.saw.b = fingerB;
    if (ady > 0.5 && s.stage === 'saw') {
      // engage on a line that isn't cut yet
      let li = -1;
      for (let i = 0; i < s.lines.length; i++) {
        if (s.cuts.some((c) => c.line === i)) continue;
        if (Math.abs(s.saw.b - s.lines[i].b) < 6 && (li < 0 || Math.abs(s.saw.b - s.lines[i].b) < Math.abs(s.saw.b - s.lines[li].b))) li = i;
      }
      if (li >= 0) {
        s.cuts.push({ line: li, lineB: s.lines[li].b, samples: new Array(NSAMP).fill(null), p: 0, done: false, warned: false });
        s.active = s.cuts.length - 1;
        sfx(s, 'creak', 0.4);
      } else if (s.saw.b > 0 && s.saw.b < boardEnd(s)) {
        s.saw.idle += ady;
        if (s.saw.idle > 70) {
          s.saw.idle = 0;
          info(s, 'Set the blade on your line');
        }
      }
    }
    return;
  }
  const cut = s.cuts[s.active];
  if (ady > 0) {
    s.saw.b += (fingerB - s.saw.b) * Math.min(1, STEER * ady) + s.c.sawDrift * ady;
    const dir = Math.sign(dy);
    if (dir && h.dir && dir !== h.dir && h.run > 26) {
      sfx(s, 'creak', 0.22);
      h.run = 0;
    }
    if (dir) h.dir = dir;
    h.run += ady;
    cut.p = Math.min(1, cut.p + (ady / SAW_PX) * s.c.sawRate);
    const upto = Math.floor(cut.p * (NSAMP - 1) + 1e-6);
    for (let j = 0; j <= upto; j++) if (cut.samples[j] === null) cut.samples[j] = s.saw.b;
    s.saw.acc += ady;
    if (s.saw.acc > 24) {
      s.saw.acc = 0;
      sfx(s, 'ratchet', 0.16);
    }
    if (!cut.warned && cut.p > 0.08) {
      cut.warned = true;
      const done = cut.samples.filter((v): v is number => v !== null);
      const c = done.reduce((a, v) => a + v, 0) / done.length;
      if (c < cut.lineB - 0.2) mistake(s, 'Wrong side! Kerf goes in the waste');
    }
    if (cut.p >= 1) {
      cut.done = true;
      s.active = -1;
      h.dx = p.x - bx(s, s.saw.b);
      sfx(s, 'snap', 0.8);
      if (s.cuts.filter((c) => c.done).length === s.lines.length) finishCuts(s);
    }
  }
}

const mean = (a: number[]) => a.reduce((x, v) => x + v, 0) / a.length;

function finishCuts(s: St) {
  const c = s.c;
  const byLine = s.lines.map((_, i) => s.cuts.find((k) => k.line === i && k.done)!);
  const pieces: Piece[] = [];
  let prevRight = 0;
  for (let i = 0; i < s.lines.length; i++) {
    const cs = byLine[i].samples.map((v) => v ?? byLine[i].lineB);
    const left = cs.map((v) => v - c.kerf / 2);
    const target = c.targets[i] - (i === 0 ? 0 : c.targets[i - 1] + c.kerf);
    pieces.push({ len: mean(left) - prevRight, target, crook: Math.max(...left) - Math.min(...left) });
    prevRight = mean(cs.map((v) => v + c.kerf / 2));
  }
  s.pieces = pieces;
  s.offT = 0;
  s.held = null;
  const short = pieces.find((pc) => pc.len < pc.target - c.tol);
  if (short) {
    s.ev.push({ type: 'fail', text: `${fmtDev(c, short.len - short.target)}. You can't add wood back.` });
    return;
  }
  if (pieces.some((pc) => pc.crook > c.crookTol)) mistake(s, 'Cut wandered: not square');
  const long = pieces.find((pc) => pc.len > pc.target + c.tol);
  if (long) mistake(s, `${fmtDev(c, long.len - long.target)}: trim needed`);
  advance(s, 'verify');
}

/** right end of the finished piece(s) */
export function pieceEnd(s: St) {
  const c = s.cuts.find((k) => k.done && k.line === s.lines.length - 1);
  if (!c) return boardEnd(s);
  return mean(c.samples.map((v) => (v ?? c.lineB) - s.c.kerf / 2));
}

/* ───────────── move / up ───────────── */
export function move(s: St, p: Pt) {
  const h = s.held;
  if (!h) return;
  if (inCU(p)) s.light = { x: p.x, y: Math.max(p.y, CU_Y + 10) };
  switch (h.kind) {
    case 'hook': {
      const a = PARK;
      const e = hookedCase(s);
      const vx = e.x - a.x;
      const vy = e.y - a.y;
      const t = clamp(((p.x - a.x) * vx + (p.y - a.y) * vy) / (vx * vx + vy * vy), 0, 1);
      s.hookT = t;
      if (t >= 0.999) {
        s.hooked = true;
        s.hookT = 1;
        s.held = null;
        s.m = HOOKED_M;
        sfx(s, 'clunk', 0.8);
        s.ev.push({ type: 'good', text: s.z > 0 ? 'Hooked… on a chip?' : 'Hooked on' });
        advance(s, 'pull');
      }
      return;
    }
    case 'case': {
      const before = s.m;
      s.m = clamp((p.x - OX0) / ovs(s) + h.off, HOOKED_M, s.c.boardMm + 70);
      s.tapAcc += Math.abs(s.m - before);
      if (s.tapAcc > 60) {
        s.tapAcc = 0;
        sfx(s, 'tap', 0.14);
      }
      afterMeasureMove(s);
      return;
    }
    case 'tmpl': {
      const before = s.m;
      s.m = clamp((p.x - OX0) / ovs(s) + h.off, 0, 260);
      if (before > 0.05 && s.m === 0) sfx(s, 'clunk', 0.6);
      afterMeasureMove(s);
      return;
    }
    case 'lens':
      s.vx = clamp(h.vx0 + (p.x - h.x0) / ovs(s), -30, s.c.boardMm + 30);
      return;
    case 'scrub':
      s.vx = clamp(h.vx0 - (p.x - h.x0) / K, -30, s.c.boardMm + 30);
      return;
    case 'pencil':
      movePencil(s, p);
      return;
    case 'square':
      placeSquare(s, p, h.dx, h.dy);
      return;
    case 'saw':
      moveSaw(s, p);
      return;
  }
}

function afterMeasureMove(s: St) {
  if (s.stage !== 'check') return;
  const tpl = s.c.template;
  if (s.checkPhase === 'retract') {
    if (tpl ? s.m >= 30 : s.m < minT(s) - 20) {
      s.checkPhase = 'pull';
      if (s.z > 0) {
        s.zGoal = 0;
        sfx(s, 'clunk', 0.5);
      }
    }
  } else if (s.checkPhase === 'pull') {
    if (tpl ? s.m <= 0.5 : s.m >= maxT(s) + 10) s.checkPhase = 'look';
  } else if (s.checkPhase === 'roll') {
    if (s.m <= HOOKED_M + 4) {
      sfx(s, 'clunk', 0.5);
      advance(s, 'square');
    }
  }
}

export function up(s: St) {
  const h = s.held;
  if (!h) return;
  if (h.kind === 'pencil') {
    endStroke(s);
    return;
  }
  s.held = null;
  if (h.kind === 'hook') {
    if (!s.hooked) {
      s.hookT = 0;
      sfx(s, 'drop', 0.3);
    }
    return;
  }
  if (h.kind === 'case' || h.kind === 'tmpl' || h.kind === 'square' || h.kind === 'saw') sfx(s, 'drop', 0.25);
  if (h.kind === 'case' && s.stage === 'pull' && s.m >= maxT(s) + 10) advance(s, 'mark');
  if (h.kind === 'tmpl' && s.stage === 'hook' && s.m <= 0.5) {
    s.ev.push({ type: 'good', text: 'Butted to the stop' });
    advance(s, 'mark');
  }
}

/* ───────────── per-frame ───────────── */
export function tick(s: St, dt: number) {
  // hook settles onto the end (eased, no jump)
  if (s.z !== s.zGoal) {
    const d = s.zGoal - s.z;
    s.z = Math.abs(d) < 0.02 ? s.zGoal : s.z + d * Math.min(1, dt * 10);
  }
  if (s.sq.on && s.sq.grow < 1) s.sq.grow = Math.min(1, s.sq.grow + dt * 7);
  if (s.saw.on && s.saw.grow < 1) s.saw.grow = Math.min(1, s.saw.grow + dt * 7);
  if (s.offT >= 0 && s.offT < 1) {
    const before = s.offT;
    s.offT = Math.min(1, s.offT + dt * 1.6);
    if (before < 0.55 && s.offT >= 0.55) sfx(s, 'thud', 0.7);
  }
  // re-check: look at each V with the tape out again
  if (s.stage === 'check' && s.checkPhase === 'look') {
    for (const m of s.vmarks) {
      if (m.void || m.checked) continue;
      const seen = Math.abs(m.b - s.vx) < 22 && (s.c.template ? s.m <= 0.5 : s.m >= m.b + 4);
      if (!seen) continue;
      const r = readAt(s, m.b);
      if (Math.abs(r - m.target) <= s.c.vTol) {
        m.checked = true;
        sfx(s, 'correct', 0.4);
        maybeChecked(s);
      } else {
        m.void = true;
        for (const st of s.strokes) if (st.kind === 'v' && st.pts.some((q) => Math.abs(q.b - m.b) < 0.01)) st.bad = true;
        info(s, `Off by ${fmtDev(s.c, r - m.target).replace(/ (long|short)/, '')}. Mark again`);
      }
    }
  }
  // final check: read the finished piece
  if (s.stage === 'verify') {
    const end = pieceEnd(s);
    const near = Math.abs(s.vx - end) < 26;
    const measured = s.c.template ? s.m <= 0.5 : s.m >= end + 4;
    if (s.verifyT < 0 && s.offT >= 1 && near && measured && !s.held) {
      s.verifyT = 0;
      s.reading = readAt(s, end);
      sfx(s, 'correct', 0.6);
    }
    if (s.verifyT >= 0) {
      s.verifyT += dt;
      if (s.verifyT > 1.8) advance(s, 'won');
    }
  }
}

export const stars = (s: St) => Math.max(1, 3 - s.mistakes);

/** what to glow next (null = nothing obvious) */
export function nextGrab(s: St): Pt | null {
  switch (s.stage) {
    case 'hook':
      return s.c.template ? { x: ov(s, s.m + tplLen(s) / 2), y: (TPL_Y0 + TPL_Y1) / 2 } : casePos(s);
    case 'pull':
      return casePos(s);
    case 'check':
      if (s.checkPhase === 'look') return null;
      return s.c.template ? { x: ov(s, s.m + tplLen(s) / 2), y: (TPL_Y0 + TPL_Y1) / 2 } : casePos(s);
    case 'square':
      return sqInTray(s) ? SQ_ICON : null;
    case 'saw':
      return sawInTray(s) ? SAW_ICON : null;
    case 'verify':
      return s.c.template || s.verifyT >= 0 ? null : casePos(s);
    default:
      return null;
  }
}
