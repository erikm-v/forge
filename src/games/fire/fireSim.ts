import type { SfxName } from '@/src/audio/sfx';
import { clamp, dist, lerp, type Pt } from '../shared/scene';
import type { FireVariant } from './variants';

/*
 * Campfire sim. Everything the player touches follows their finger exactly; things they
 * let go of ease into their resting place (or back to the tray) over a fifth of a second,
 * so nothing ever jumps. The fire itself is a small deterministic model of the fire
 * triangle: heat (fire size L), fuel (burning pieces) and air (gaps in the lay).
 */

export const VBW = 360;
export const VBH = 540;
/** fire ring centre (ground plane) */
export const C: Pt = { x: 180, y: 296 };
export const RING = { rx: 124, ry: 46 };
export const TINDER: Pt = { x: 180, y: 294 };
export const TRAY_TOP = 436;

export type Stage = 'clear' | 'lay' | 'light' | 'blow' | 'feed' | 'out' | 'won';
export const STAGES: Stage[] = ['clear', 'lay', 'light', 'blow', 'feed', 'out'];

export type Kind = 'kindling' | 'stick' | 'log';
export type Pose = { a: Pt; b: Pt };
export type Slot = { style: 'tee'; outer: boolean; ang: number } | { style: 'cabin'; layer: number; pos: number };

export type Piece = {
  id: number;
  kind: Kind;
  wet: boolean;
  where: 'tray' | 'held' | 'lay' | 'gone';
  home: Pose;
  slot?: Slot;
  pose: Pose;
  from: Pose;
  to: Pose;
  anim: number;
  lit: boolean;
  mass: number;
  catchT: number;
};

export type Mover = { pos: Pt; from: Pt; to: Pt; anim: number; home: Pt };
export type ObjId = 'tinder' | 'hand' | 'box' | 'bucket' | 'stir' | 'feel' | 'shovel';
export type Debris = Mover & { kind: 'leaf' | 'cone' | 'twig'; rot: number };
export type Cell = { x: number; y: number; s: number; d: number; wet: number; checked: boolean };

export type Ev =
  | { type: 'sfx'; name: SfxName; vol?: number }
  | { type: 'mistake'; text: string }
  | { type: 'info'; text: string }
  | { type: 'alert'; text: string }
  | { type: 'good'; text: string }
  | { type: 'advance'; stage: Stage }
  | { type: 'fail'; text: string };

type Held =
  | { type: 'debris'; i: number; off: Pt }
  | { type: 'piece'; id: number; off: Pt }
  | { type: 'obj'; id: ObjId; off: Pt }
  | { type: 'match' }
  | { type: 'breath' };

export type Match = { head: Pt; lit: boolean; burn: number; h: number; strike: number; slow: number; downT: number; warned: boolean };

export type Sim = {
  vr: FireVariant | undefined;
  stage: Stage;
  t: number;
  dir: 1 | -1;
  /** displayed wind direction, eases toward dir */
  windShow: number;
  shifted: boolean;
  /** seconds in the current stage */
  stageT: number;
  mistakes: number;
  events: Ev[];
  held: Held | null;
  ptr: Pt;
  lastMove: number;
  speed: number;
  debris: Debris[];
  pieces: Piece[];
  lay: 'tee' | 'cabin';
  objs: Record<ObjId, Mover>;
  tinderPlaced: boolean;
  shieldPlaced: boolean;
  matches: number;
  match: Match | null;
  catchP: number;
  gustNext: number;
  gustOn: number;
  ember: number;
  breath: number;
  breathLock: boolean;
  L: number;
  air: number;
  smoke: number;
  burnDown: number;
  cells: Cell[];
  water: number;
  pouring: boolean;
  steam: number;
  stirAcc: number;
  feel: number;
  feelCd: number;
  bucketFill: boolean;
};

// ---------------------------------------------------------------- tunables
const LEN: Record<Kind, number> = { kindling: 62, stick: 74, log: 68 };
export const THICK: Record<Kind, number> = { kindling: 5, stick: 9, log: 15 };
/** fire size a piece needs before it will catch */
export const THR: Record<Kind, number> = { kindling: 0.1, stick: 0.9, log: 1.8 };
const WEIGHT: Record<Kind, number> = { kindling: 0.24, stick: 0.55, log: 0.9 };
const BURN: Record<Kind, number> = { kindling: 1 / 13, stick: 1 / 34, log: 1 / 110 };
/** how far ahead of its catch threshold a piece can go in before it smothers the fire */
const SMOTHER_SLACK = 0.35;
const GUST_LEN = 1.3;
const GUST_WARN = 0.9;
const BREATH = { rise: 0.8, g0: 0.22, g1: 0.68, red: 0.82 };
export { BREATH };
/** striker strip on the matchbox */
export const STRIP = { x0: 240, x1: 332, y0: 510, y1: 522 };
export const BOX_HOME: Pt = { x: 286, y: 486 };
export const JUG: Pt = { x: 118, y: 488 };
const CELL_R = 34;

const ease = (u: number) => 1 - Math.pow(1 - u, 3);
const lp = (a: Pt, b: Pt, u: number): Pt => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u) });
const cp = (p: Pt): Pt => ({ x: p.x, y: p.y });
const cpose = (p: Pose): Pose => ({ a: cp(p.a), b: cp(p.b) });
/** normalised ellipse radius around the ring centre */
export const ringR = (p: Pt, grow = 0) => Math.hypot((p.x - C.x) / (RING.rx + grow), (p.y - C.y) / (RING.ry + grow * 0.4));
const angOf = (p: Pt) => Math.atan2((p.y - C.y) / 0.38, p.x - C.x);
const angDiff = (a: number, b: number) => {
  let d = Math.abs(a - b) % (Math.PI * 2);
  if (d > Math.PI) d = Math.PI * 2 - d;
  return d;
};
/** squashed distance on the ground plane (depth counts double) */
const gdist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, (a.y - b.y) * 2);

function mover(p: Pt): Mover {
  return { pos: cp(p), from: cp(p), to: cp(p), anim: 1, home: cp(p) };
}
function sendTo(m: Mover, to: Pt) {
  m.from = cp(m.pos);
  m.to = cp(to);
  m.anim = 0;
}
function sendPiece(pc: Piece, to: Pose) {
  pc.from = cpose(pc.pose);
  pc.to = cpose(to);
  pc.anim = 0;
}

export const needKindling = (s: Sim) => (s.lay === 'cabin' ? 6 : 5);
export const needLogs = (s: Sim) => s.vr?.needLogs ?? 2;
export const upwind = (s: Sim): Pt => ({ x: TINDER.x - 20 * s.dir, y: TINDER.y - 4 });
export const downwind = (s: Sim): Pt => ({ x: TINDER.x + 20 * s.dir, y: TINDER.y - 4 });

// ---------------------------------------------------------------- setup
export function freshSim(vr: FireVariant | undefined): Sim {
  const lay = vr?.lay ?? 'tee';
  const pieces: Piece[] = [];
  let id = 0;
  const add = (kind: Kind, wet: boolean, c: Pt) => {
    const h = LEN[kind] / 2;
    const home = { a: { x: c.x - h, y: c.y }, b: { x: c.x + h, y: c.y } };
    pieces.push({ id: id++, kind, wet, where: 'tray', home, pose: cpose(home), from: cpose(home), to: cpose(home), anim: 1, lit: false, mass: 1, catchT: 0 });
  };
  const nk = lay === 'cabin' ? 6 : 5;
  for (let i = 0; i < nk; i++) add('kindling', false, { x: 134, y: 464 + i * (lay === 'cabin' ? 10 : 11.5) });
  const nl = vr?.needLogs ?? 2;
  const sticks: boolean[] = vr?.wetWood ? [true, false, true, false] : [false, false];
  const logs: boolean[] = vr?.wetWood ? [false, true, ...Array.from({ length: nl - 1 }, () => false)] : Array.from({ length: nl }, () => false);
  sticks.forEach((w, i) => add('stick', w, { x: 224, y: 468 + i * (sticks.length > 2 ? 17 : 24) }));
  logs.forEach((w, i) => add('log', w, { x: 310, y: 472 + i * (logs.length > 2 ? 22 : 28) }));

  const debris: Debris[] = (
    [
      { p: { x: 128, y: 292 }, kind: 'leaf', rot: -20 },
      { p: { x: 206, y: 280 }, kind: 'twig', rot: 12 },
      { p: { x: 238, y: 306 }, kind: 'leaf', rot: 40 },
      { p: { x: 162, y: 314 }, kind: 'cone', rot: 0 },
      { p: { x: 182, y: 290 }, kind: 'leaf', rot: 160 },
    ] as const
  ).map((d) => ({ ...mover(d.p), kind: d.kind, rot: d.rot }));

  const objs: Record<ObjId, Mover> = {
    tinder: mover({ x: 48, y: 486 }),
    hand: mover({ x: 64, y: 486 }),
    box: mover(BOX_HOME),
    bucket: mover({ x: 50, y: 482 }),
    stir: mover({ x: 178, y: 506 }),
    feel: mover({ x: 250, y: 490 }),
    shovel: mover({ x: 316, y: 500 }),
  };

  return {
    vr,
    stage: 'clear',
    t: 0,
    dir: 1,
    windShow: 1,
    shifted: false,
    stageT: 0,
    mistakes: 0,
    events: [],
    held: null,
    ptr: { x: 0, y: 0 },
    lastMove: 0,
    speed: 0,
    debris,
    pieces,
    lay,
    objs,
    tinderPlaced: false,
    shieldPlaced: false,
    matches: vr?.matches ?? 3,
    match: null,
    catchP: 0,
    gustNext: vr?.gustEvery ?? 4.5,
    gustOn: 0,
    ember: 0,
    breath: 0,
    breathLock: false,
    L: 0,
    air: 1,
    smoke: 0,
    burnDown: 0,
    cells: [],
    water: 0,
    pouring: false,
    steam: 0,
    stirAcc: 0,
    feel: 0,
    feelCd: 0,
    bucketFill: false,
  };
}

const ev = (s: Sim, e: Ev) => s.events.push(e);
function mistake(s: Sim, text: string) {
  s.mistakes++;
  ev(s, { type: 'mistake', text });
}
function advance(s: Sim, stage: Stage) {
  s.stage = stage;
  s.stageT = 0;
  ev(s, { type: 'advance', stage });
}

// ---------------------------------------------------------------- lay geometry
const cabinH = (s: Sim, layer: number) => {
  let h = 0;
  for (let k = 0; k < layer; k++) {
    const p = s.pieces.find((q) => q.slot?.style === 'cabin' && q.slot.layer === k);
    h += p ? THICK[p.kind] + 2 : 7;
  }
  return h;
};

export function slotPose(s: Sim, kind: Kind, slot: Slot): Pose {
  if (slot.style === 'tee') {
    const c = Math.cos(slot.ang);
    const sn = Math.sin(slot.ang);
    if (!slot.outer) return { a: { x: C.x + 40 * c, y: C.y + 15 * sn }, b: { x: C.x + 4 * c, y: C.y - 50 } };
    if (kind === 'log') return { a: { x: C.x + 74 * c, y: C.y + 28 * sn }, b: { x: C.x + 22 * c, y: C.y - 36 } };
    return { a: { x: C.x + 64 * c, y: C.y + 24 * sn }, b: { x: C.x + 10 * c, y: C.y - 56 } };
  }
  const h = cabinH(s, slot.layer);
  const th = THICK[kind];
  if (slot.layer % 2 === 0) {
    const x = C.x + slot.pos;
    return { a: { x: x + Math.sign(slot.pos) * 4, y: C.y - 20 - h - th / 2 }, b: { x: x - Math.sign(slot.pos) * 4, y: C.y + 20 - h - th / 2 } };
  }
  const y = C.y + slot.pos * 15 - h - th / 2;
  const half = slot.layer >= 3 ? 46 : 40;
  return { a: { x: C.x - half, y }, b: { x: C.x + half, y } };
}

/** where a piece would go if dropped at p (null = not on the lay), or a rejection */
type Plan = { ok: true; slot: Slot } | { ok: false; why: 'outside' | 'tight' | 'crush' | 'side' };
function plan(s: Sim, pc: Piece, p: Pt, c: Pt): Plan {
  if (ringR(p) > 1.12 && ringR(c) > 1.12) return { ok: false, why: 'outside' };
  const placed = s.pieces.filter((q) => q.where === 'lay' && q.slot);
  if (s.lay === 'tee') {
    const outer = pc.kind !== 'kindling';
    const ang = angOf(c);
    const near = placed.filter((q) => q.slot!.style === 'tee' && (q.slot as { outer: boolean }).outer === outer);
    const gap = outer ? 0.75 : 0.6;
    if (near.some((q) => angDiff((q.slot as { ang: number }).ang, ang) < gap)) return { ok: false, why: 'tight' };
    return { ok: true, slot: { style: 'tee', outer, ang } };
  }
  const layer = placed.length ? Math.max(...placed.map((q) => (q.slot as { layer: number }).layer)) : 0;
  const inLayer = placed.filter((q) => (q.slot as { layer: number }).layer === layer);
  const L = inLayer.length >= 2 ? layer + 1 : layer;
  const same = L === layer ? inLayer : [];
  if (L % 2 === 0) {
    const dx = c.x - C.x;
    if (Math.abs(dx) < 24) return { ok: false, why: 'crush' };
    const side = Math.sign(dx);
    if (same.some((q) => Math.sign((q.slot as { pos: number }).pos) === side)) return { ok: false, why: 'side' };
    return { ok: true, slot: { style: 'cabin', layer: L, pos: side * clamp(Math.abs(dx), 34, 52) } };
  }
  let pos = c.y < C.y - cabinH(s, L) ? -1 : 1;
  if (same.some((q) => (q.slot as { pos: number }).pos === pos)) pos = -pos;
  return { ok: true, slot: { style: 'cabin', layer: L, pos } };
}

const pieceCenter = (pc: Piece): Pt => lp(pc.pose.a, pc.pose.b, 0.5);

/** ghost for the held piece: where it would land, and whether that spot is legal */
export function preview(s: Sim, pc: Piece): { pose: Pose; ok: boolean } | null {
  const c = pieceCenter(pc);
  if (ringR(c) > 1.12 && ringR(s.ptr) > 1.12) return null;
  const pl = plan(s, pc, s.ptr, c);
  if (pl.ok) return { pose: slotPose(s, pc.kind, pl.slot), ok: true };
  if (pl.why === 'tight' && s.lay === 'tee') return { pose: slotPose(s, pc.kind, { style: 'tee', outer: pc.kind !== 'kindling', ang: angOf(c) }), ok: false };
  return null;
}

// ---------------------------------------------------------------- input
export function grab(s: Sim, p: Pt, now: number): boolean {
  s.ptr = cp(p);
  s.lastMove = now;
  s.speed = 0;
  const st = s.stage;
  if (s.burnDown > 0) return false;
  if (st === 'clear') {
    let best = -1;
    let bd = 26;
    s.debris.forEach((d, i) => {
      const dd = dist(d.pos, p);
      if (dd < bd) {
        bd = dd;
        best = i;
      }
    });
    if (best < 0) return false;
    const d = s.debris[best];
    s.held = { type: 'debris', i: best, off: { x: d.pos.x - p.x, y: d.pos.y - p.y } };
    ev(s, { type: 'sfx', name: 'pickup', vol: 0.4 });
    return true;
  }
  if (st === 'lay' || st === 'feed') {
    if (st === 'lay' && !s.tinderPlaced && dist(s.objs.tinder.pos, p) < 30) {
      s.held = { type: 'obj', id: 'tinder', off: { x: s.objs.tinder.pos.x - p.x, y: s.objs.tinder.pos.y - p.y } };
      ev(s, { type: 'sfx', name: 'pickup', vol: 0.4 });
      return true;
    }
    // topmost tray piece under the finger (later = drawn on top)
    let pick: Piece | null = null;
    for (const pc of s.pieces) {
      if (pc.where !== 'tray') continue;
      if (st === 'feed' && pc.kind === 'kindling') continue;
      if (segDist(p, pc.pose.a, pc.pose.b) < THICK[pc.kind] / 2 + 9) pick = pc;
    }
    if (!pick) return false;
    pick.where = 'held';
    pick.anim = 1;
    const c = pieceCenter(pick);
    s.held = { type: 'piece', id: pick.id, off: { x: c.x - p.x, y: c.y - p.y } };
    ev(s, { type: 'sfx', name: 'pickup', vol: 0.45 });
    return true;
  }
  if (st === 'light') {
    if (!s.shieldPlaced && dist(s.objs.hand.pos, p) < 34) {
      s.held = { type: 'obj', id: 'hand', off: { x: s.objs.hand.pos.x - p.x, y: s.objs.hand.pos.y - p.y } };
      ev(s, { type: 'sfx', name: 'pickup', vol: 0.4 });
      return true;
    }
    if (p.x > BOX_HOME.x - 50 && p.x < BOX_HOME.x + 50 && p.y > BOX_HOME.y - 26 && p.y < BOX_HOME.y + 22) {
      if (!s.shieldPlaced) {
        ev(s, { type: 'info', text: 'Cup your hand upwind first' });
        return false;
      }
      if (s.matches <= 0) return false;
      s.matches--;
      s.match = { head: cp(p), lit: false, burn: 0, h: 1, strike: 0, slow: 0, downT: 0, warned: false };
      s.held = { type: 'match' };
      ev(s, { type: 'sfx', name: 'tap', vol: 0.5 });
      return true;
    }
    return false;
  }
  if (st === 'blow') {
    s.held = { type: 'breath' };
    s.breathLock = false;
    ev(s, { type: 'sfx', name: 'whoosh', vol: 0.25 });
    return true;
  }
  if (st === 'out') {
    const ids: ObjId[] = ['bucket', 'stir', 'feel', 'shovel'];
    for (const id of ids) {
      const o = s.objs[id];
      if (dist(o.pos, p) < 32) {
        s.held = { type: 'obj', id, off: { x: o.pos.x - p.x, y: o.pos.y - p.y } };
        o.anim = 1;
        ev(s, { type: 'sfx', name: 'pickup', vol: 0.45 });
        return true;
      }
    }
  }
  return false;
}

function segDist(p: Pt, a: Pt, b: Pt) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const l2 = dx * dx + dy * dy || 1;
  const u = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / l2, 0, 1);
  return Math.hypot(p.x - (a.x + dx * u), p.y - (a.y + dy * u));
}

const bound = (p: Pt, yMax = VBH - 8): Pt => ({ x: clamp(p.x, 10, VBW - 10), y: clamp(p.y, 60, yMax) });

export function drag(s: Sim, p: Pt, now: number) {
  const prev = s.ptr;
  const dtm = Math.max(0.004, (now - s.lastMove) / 1000);
  const seg = dist(prev, p);
  const inst = seg / dtm;
  s.speed = lerp(s.speed, inst, 0.5);
  s.lastMove = now;
  s.ptr = cp(p);
  const h = s.held;
  if (!h) return;
  if (h.type === 'debris') {
    s.debris[h.i].pos = bound({ x: p.x + h.off.x, y: p.y + h.off.y });
  } else if (h.type === 'piece') {
    const pc = s.pieces.find((q) => q.id === h.id)!;
    const c = bound({ x: p.x + h.off.x, y: p.y + h.off.y });
    const half = LEN[pc.kind] / 2;
    pc.pose = { a: { x: c.x - half, y: c.y }, b: { x: c.x + half, y: c.y } };
  } else if (h.type === 'obj') {
    s.objs[h.id].pos = bound({ x: p.x + h.off.x, y: p.y + h.off.y });
    if (h.id === 'stir') stirMove(s, prev, s.objs.stir.pos, seg);
  } else if (h.type === 'match' && s.match) {
    const m = s.match;
    const a = m.head;
    m.head = bound(p);
    if (!m.lit) {
      const mid = lp(a, m.head, 0.5);
      const onStrip = mid.x > STRIP.x0 && mid.x < STRIP.x1 && mid.y > STRIP.y0 - 7 && mid.y < STRIP.y1 + 7;
      if (onStrip && seg > 0.5) {
        if (inst > 320) {
          m.strike += seg;
          if (m.strike > 8 && Math.floor((m.strike - seg) / 14) !== Math.floor(m.strike / 14)) ev(s, { type: 'sfx', name: 'tap', vol: 0.3 });
          if (m.strike >= 34 * (s.vr?.rain ? 1.7 : 1)) {
            m.lit = true;
            m.burn = 10;
            m.h = 1;
            ev(s, { type: 'sfx', name: 'spark', vol: 0.9 });
            ev(s, { type: 'sfx', name: 'flare', vol: 0.5 });
          }
        } else {
          m.slow += seg;
          if (m.slow > 30) {
            m.slow = 0;
            m.strike = 0;
            ev(s, { type: 'info', text: 'Swipe it fast across the strip' });
          }
        }
      }
    }
  }
}

/** stirring: dig the stick through the ash and bring buried heat up to the surface */
function stirMove(s: Sim, a: Pt, b: Pt, seg: number) {
  if (s.stage !== 'out' || ringR(b) > 1.05) return;
  let hit = false;
  for (const c of s.cells) {
    if (gdist(b, c) < CELL_R) {
      const amt = Math.min(c.d, seg * 0.013);
      c.d -= amt;
      c.s += amt * 0.95;
      if (amt > 0.001 && c.s > 0.05) c.checked = false;
      hit = true;
    }
  }
  if (hit) {
    s.stirAcc += seg;
    if (s.stirAcc > 36) {
      s.stirAcc = 0;
      ev(s, { type: 'sfx', name: 'creak', vol: 0.25 });
    }
  }
  void a;
}

export function release(s: Sim) {
  const h = s.held;
  s.held = null;
  if (!h) return;
  if (h.type === 'debris') {
    ev(s, { type: 'sfx', name: 'drop', vol: 0.25 });
    const d = s.debris[h.i];
    d.from = cp(d.pos);
    d.to = cp(d.pos);
    d.anim = 1;
    d.pos.y = Math.min(d.pos.y, TRAY_TOP - 12);
    if (s.debris.every((q) => ringR(q.pos, 30) > 1)) {
      ev(s, { type: 'good', text: 'Ring clear' });
      advance(s, 'lay');
    }
    return;
  }
  if (h.type === 'breath') return;
  if (h.type === 'match') {
    const m = s.match;
    s.match = null;
    if (!m) return;
    if (!m.lit) {
      s.matches++;
      return;
    }
    ev(s, { type: 'info', text: 'Dropped it — match gone' });
    ev(s, { type: 'sfx', name: 'drop', vol: 0.2 });
    return;
  }
  if (h.type === 'obj') {
    const o = s.objs[h.id];
    if (h.id === 'tinder') {
      if (ringR(o.pos) < 0.62) {
        sendTo(o, TINDER);
        s.tinderPlaced = true;
        ev(s, { type: 'sfx', name: 'drop', vol: 0.4 });
      } else {
        if (ringR(o.pos) < 1.15) ev(s, { type: 'info', text: 'Tinder goes in the middle' });
        sendTo(o, o.home);
      }
      return;
    }
    if (h.id === 'hand') {
      const dx = (o.pos.x - TINDER.x) * s.dir;
      const inRing = ringR(o.pos) < 1.1;
      if (inRing && dx <= -26 && dx >= -118 && Math.abs(o.pos.y - C.y) < 46) {
        s.shieldPlaced = true;
        sendTo(o, { x: o.pos.x, y: clamp(o.pos.y, C.y - 26, C.y + 26) });
        ev(s, { type: 'sfx', name: 'drop', vol: 0.35 });
        return;
      }
      if (inRing && dx > -26) {
        mistake(s, 'Shield the upwind side');
        s.air = Math.min(s.air, 0.4);
      }
      sendTo(o, o.home);
      return;
    }
    // put-out tools
    if (h.id === 'shovel' && ringR(o.pos) < 1.05) {
      if (s.cells.some((c) => c.s + c.d > 0.04)) {
        mistake(s, 'Never bury a hot fire');
        s.air = 0.2;
      } else ev(s, { type: 'info', text: 'It’s out — no need to bury it' });
    }
    ev(s, { type: 'sfx', name: 'drop', vol: 0.3 });
    sendTo(o, o.home);
    return;
  }
  // a wood piece
  const pc = s.pieces.find((q) => q.id === h.id)!;
  const c = pieceCenter(pc);
  const back = () => {
    pc.where = 'tray';
    sendPiece(pc, pc.home);
  };
  if (ringR(c) > 1.12 && ringR(s.ptr) > 1.12) {
    back();
    ev(s, { type: 'sfx', name: 'drop', vol: 0.2 });
    return;
  }
  if (s.stage === 'lay') {
    if (pc.kind !== 'kindling') {
      mistake(s, 'Kindling first — fuel wood later');
      return back();
    }
    if (!s.tinderPlaced) {
      mistake(s, 'Tinder first — it takes the flame');
      return back();
    }
  }
  if (s.stage === 'feed') {
    if (pc.wet) {
      mistake(s, 'Wet wood — it only smokes');
      s.smoke = 1;
      s.L = Math.max(0.05, s.L - 0.3);
      return back();
    }
    if (THR[pc.kind] > s.L + SMOTHER_SLACK) {
      mistake(s, pc.kind === 'log' ? 'Too big too early — smothered' : 'Too big — let it grow first');
      s.smoke = 1;
      s.air = 0.25;
      s.L = Math.max(0.05, s.L - 0.45);
      return back();
    }
  }
  const pl = plan(s, pc, s.ptr, c);
  if (!pl.ok) {
    if (pl.why === 'tight') {
      mistake(s, 'Too tight — leave air gaps');
      s.air = 0.25;
    } else if (pl.why === 'crush') {
      mistake(s, 'Keep the middle open for air');
      s.air = 0.25;
    } else if (pl.why === 'side') ev(s, { type: 'info', text: 'Pair it on the other side' });
    return back();
  }
  pc.where = 'lay';
  pc.slot = pl.slot;
  sendPiece(pc, slotPose(s, pc.kind, pl.slot));
  ev(s, { type: 'sfx', name: pc.kind === 'log' ? 'thud' : 'snap', vol: pc.kind === 'log' ? 0.6 : 0.35 });
  if (s.stage === 'lay' && s.pieces.filter((q) => q.kind === 'kindling' && q.where === 'lay').length >= needKindling(s)) {
    ev(s, { type: 'good', text: 'Lay built' });
    advance(s, 'light');
  }
}

// ---------------------------------------------------------------- tick
function stepMover(m: Mover, dt: number, held: boolean) {
  if (held || m.anim >= 1) return;
  m.anim = Math.min(1, m.anim + dt / 0.22);
  m.pos = lp(m.from, m.to, ease(m.anim));
}

/** true when the lit match head is out of the wind: in the hand's lee, or low by your body over the tray */
export function sheltered(s: Sim, head: Pt) {
  if (head.y > TRAY_TOP - 8) return true;
  if (!s.shieldPlaced) return false;
  const hp = s.objs.hand.pos;
  const dx = (head.x - hp.x) * s.dir;
  return dx > -6 && dx < 118 && Math.abs(head.y - hp.y) < 56;
}

export const gustWarn = (s: Sim) => s.stage === 'light' && s.gustOn <= 0 && s.gustNext < GUST_WARN;
export const cellHeat = (c: Cell) => c.s + 0.7 * c.d;

function setupOut(s: Sim) {
  const deep = s.vr?.deep ?? 1;
  const xs = [-62, 0, 62];
  const cells: Cell[] = [];
  [-12, 14].forEach((dy, r) =>
    xs.forEach((dx, i) => cells.push({ x: C.x + dx + (r ? 8 : -8), y: C.y + dy, s: 0.8 + 0.06 * ((i + r) % 3), d: deep * (0.85 + 0.1 * ((i * 2 + r) % 3)), wet: 0, checked: false })),
  );
  s.cells = cells;
  s.water = s.vr?.bucketCap ?? 1;
  s.pieces.forEach((p) => {
    if (p.where === 'lay') p.where = 'gone';
  });
}

export function tickSim(s: Sim, dt: number, live: boolean) {
  s.t += dt;
  s.feelCd = Math.max(0, s.feelCd - dt);
  s.air = Math.min(1, s.air + dt * 0.5);
  s.smoke = Math.max(0, s.smoke - dt * 0.5);
  s.windShow += (s.dir - s.windShow) * Math.min(1, dt * 3);
  const h = s.held;
  s.debris.forEach((d, i) => stepMover(d, dt, h?.type === 'debris' && h.i === i));
  (Object.keys(s.objs) as ObjId[]).forEach((id) => stepMover(s.objs[id], dt, h?.type === 'obj' && h.id === id));
  for (const pc of s.pieces) {
    if (pc.where === 'held' || pc.anim >= 1) continue;
    pc.anim = Math.min(1, pc.anim + dt / 0.2);
    const e = ease(pc.anim);
    pc.pose = { a: lp(pc.from.a, pc.to.a, e), b: lp(pc.from.b, pc.to.b, e) };
  }
  // pointer speed decays when the finger stops moving
  s.speed *= Math.exp(-dt * 8);
  if (!live) return;

  if (s.stage === 'light') {
    s.stageT += dt;
    if (s.vr?.windShift && !s.shifted && s.stageT > 1.2) {
      s.shifted = true;
      s.dir = -1;
      s.gustOn = GUST_LEN;
      s.gustNext = s.vr?.gustEvery ?? 4.5;
      if (s.shieldPlaced) {
        s.shieldPlaced = false;
        sendTo(s.objs.hand, s.objs.hand.home);
      }
      ev(s, { type: 'alert', text: 'Wind shifted! Re-read it' });
      ev(s, { type: 'sfx', name: 'whoosh', vol: 0.7 });
    }
    const wm = s.vr?.windMul ?? 1;
    if (s.gustOn > 0) s.gustOn -= dt;
    else {
      s.gustNext -= dt;
      if (s.gustNext <= 0) {
        s.gustOn = GUST_LEN;
        s.gustNext = s.vr?.gustEvery ?? 4.5;
        ev(s, { type: 'sfx', name: 'whoosh', vol: 0.5 });
      }
    }
    const m = s.match;
    if (m && m.lit) {
      m.burn -= dt;
      const sh = sheltered(s, m.head);
      let drain = s.speed > 650 ? 1.8 : 0;
      if (!sh) drain += 0.15 * wm + (s.gustOn > 0 ? 1.8 * wm : 0) + (s.vr?.rain ? 0.25 : 0);
      else m.h = Math.min(1, m.h + dt * 0.6);
      m.h -= drain * dt;
      const lose = (text: string) => {
        s.match = null;
        if (s.held?.type === 'match') s.held = null;
        mistake(s, text);
      };
      if (m.h <= 0) lose(s.speed > 650 ? 'Too fast — it blew out' : 'Blown out — shield it');
      else if (m.burn <= 0) lose('Burnt down — light it sooner');
      else {
        const nearU = dist(m.head, upwind(s)) < 16;
        const nearD = dist(m.head, downwind(s)) < 16;
        if (nearU) s.catchP += dt / (s.vr?.tinderCatch ?? 1);
        else s.catchP = Math.max(0, s.catchP - dt * 0.4);
        if (nearD && !nearU) {
          m.downT += dt;
          if (m.downT > 0.55 && !m.warned) {
            m.warned = true;
            mistake(s, 'Light the upwind side');
          }
        }
        if (s.catchP >= 1) {
          s.catchP = 0;
          s.match = null;
          s.held = null;
          s.ember = 0.3;
          ev(s, { type: 'sfx', name: 'whoosh', vol: 0.4 });
          ev(s, { type: 'good', text: 'It caught!' });
          advance(s, 'blow');
        }
      }
    }
    if (s.stage === 'light' && !s.match && s.matches <= 0) ev(s, { type: 'fail', text: 'Out of matches' });
    return;
  }

  if (s.stage === 'blow') {
    const holding = s.held?.type === 'breath' && !s.breathLock;
    if (holding) s.breath = Math.min(1, s.breath + dt * BREATH.rise);
    else s.breath = Math.max(0, s.breath - dt * 2.5);
    const gain = 0.42 * (s.vr?.emberGain ?? 1);
    if (holding && s.breath >= BREATH.g0 && s.breath <= BREATH.g1) s.ember += gain * dt;
    if (holding && s.breath > BREATH.red) s.ember -= 0.6 * dt;
    s.ember -= dt * (s.vr?.rain ? 0.08 : 0.035);
    if (holding && s.breath >= 1) {
      s.breathLock = true;
      s.ember -= 0.25;
      s.air = 0.3;
      mistake(s, 'Too hard — you scattered it');
    }
    if (s.ember <= 0) {
      s.ember = 0;
      s.breath = 0;
      s.held = null;
      mistake(s, 'Ember died — light it again');
      advance(s, 'light');
      return;
    }
    if (s.ember >= 1) {
      s.ember = 1;
      s.held = null;
      s.breath = 0;
      s.pieces.forEach((p) => {
        if (p.where === 'lay') p.lit = true;
      });
      s.L = 0.35;
      ev(s, { type: 'sfx', name: 'whoosh', vol: 0.8 });
      ev(s, { type: 'good', text: 'Flames!' });
      advance(s, 'feed');
    }
    return;
  }

  if (s.stage === 'feed') {
    if (s.burnDown > 0) {
      s.burnDown -= dt;
      s.L = Math.max(0.2, s.L - dt * 1.1);
      s.pieces.forEach((p) => {
        if (p.where === 'lay') p.mass = Math.max(0.05, p.mass - dt * 0.4);
      });
      if (s.burnDown <= 0) {
        setupOut(s);
        advance(s, 'out');
      }
      return;
    }
    let target = 0;
    let litLogs = 0;
    let burning = 0;
    for (const p of s.pieces) {
      if (p.where !== 'lay') continue;
      if (!p.lit) {
        if (s.L >= THR[p.kind]) {
          p.catchT += dt;
          if (p.catchT > 0.8) {
            p.lit = true;
            ev(s, { type: 'sfx', name: 'whoosh', vol: 0.3 });
          }
        }
        continue;
      }
      if (p.mass <= 0) continue;
      p.mass = Math.max(0, p.mass - BURN[p.kind] * dt * (0.6 + s.L / 3) * (s.vr?.rain ? 1.3 : 1));
      target += WEIGHT[p.kind];
      burning++;
      if (p.kind === 'log') litLogs++;
    }
    target = Math.min(3, target) * (0.5 + 0.5 * s.air);
    s.L += clamp(target - s.L, -0.22 * dt, 0.35 * dt);
    if (s.vr?.rain) s.L = Math.max(0, s.L - 0.03 * dt);
    if (s.L < 0.05 && burning === 0) {
      ev(s, { type: 'fail', text: 'Fire died — feed it in time' });
      return;
    }
    if (s.L >= 2.6 && litLogs >= needLogs(s)) {
      s.burnDown = 2.6;
      if (s.held?.type === 'piece') {
        const pc = s.pieces.find((q) => q.id === (s.held as { id: number }).id);
        if (pc) {
          pc.where = 'tray';
          sendPiece(pc, pc.home);
        }
        s.held = null;
      }
      ev(s, { type: 'good', text: 'Roaring! …hours later' });
      ev(s, { type: 'sfx', name: 'whoosh', vol: 0.6 });
    }
    return;
  }

  if (s.stage === 'out') {
    s.pouring = false;
    s.bucketFill = false;
    s.feel = 0;
    let steam = 0;
    if (h?.type === 'obj' && h.id === 'bucket') {
      const b = s.objs.bucket.pos;
      const land = bucketLand(b);
      const cap = s.vr?.bucketCap ?? 1;
      if (dist(b, JUG) < 40 && s.water < cap) {
        s.bucketFill = true;
        s.water = Math.min(cap, s.water + dt * 0.75);
      } else if (ringR(land) < 1.08 && s.water > 0) {
        s.pouring = true;
        s.water = Math.max(0, s.water - dt * 0.24);
        for (const c of s.cells) {
          if (gdist(land, c) < CELL_R) {
            if (c.s > 0.05) steam += c.s;
            c.s = Math.max(0, c.s - dt * 1.6);
            c.d = Math.max(0, c.d - dt * 0.1);
            c.wet = Math.min(1, c.wet + dt * 2);
          }
        }
      } else if (ringR(land) < 1.08 && s.water <= 0 && s.feelCd <= 0) {
        s.feelCd = 2;
        ev(s, { type: 'info', text: 'Bucket’s empty — refill at the jug' });
      }
    }
    s.steam = lerp(s.steam, Math.min(1, steam), Math.min(1, dt * 6));
    if (h?.type === 'obj' && h.id === 'feel') {
      const p = s.objs.feel.pos;
      let best: Cell | null = null;
      let bd = CELL_R;
      for (const c of s.cells) {
        const dd = gdist(p, c);
        if (dd < bd) {
          bd = dd;
          best = c;
        }
      }
      if (best) {
        const heat = cellHeat(best);
        s.feel = heat;
        if (best.s > 0.45) {
          s.held = null;
          sendTo(s.objs.feel, s.objs.feel.home);
          mistake(s, 'Ouch! Still hot — drown it');
        } else if (heat > 0.04) {
          best.checked = false;
          if (s.feelCd <= 0) {
            s.feelCd = 1.8;
            ev(s, { type: 'info', text: 'Still warm — stir and drown' });
          }
        } else if (!best.checked) {
          best.checked = true;
          ev(s, { type: 'sfx', name: 'tap', vol: 0.5 });
        }
      }
    }
    for (const c of s.cells) {
      if (c.checked && cellHeat(c) > 0.04) c.checked = false;
      c.wet = Math.max(0, c.wet - dt * 0.03);
    }
    if (s.cells.every((c) => c.checked && cellHeat(c) <= 0.04)) {
      s.held = null;
      advance(s, 'won');
    }
  }
}

/** where the bucket's water lands, from the bucket's position */
export const bucketLand = (b: Pt): Pt => ({ x: b.x + 24, y: b.y + 48 });
export const fireSize = (s: Sim) => s.L;
export { CELL_R };
