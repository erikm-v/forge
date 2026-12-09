import type { SfxName } from '@/src/audio/sfx';
import { RotaryTracker, clamp, dist, type Pt } from '../shared/scene';
import type { ToolsVariant } from './variants';

export const VBW = 400;
export const VBH = 740;
/** pegboard is 0..PEG_H, the job bench below */
export const PEG_H = 284;
export const JOB_TOP = 292;

export type ToolId =
  | 'ph1'
  | 'ph2'
  | 'ph2s'
  | 'flat'
  | 't25'
  | 'knife'
  | 'pliers'
  | 'hammer'
  | 'tape'
  | 'level'
  | 'w10'
  | 'w12'
  | 'w13'
  | 'w17'
  | 'wi12'
  | 'wi916'
  | 'ratchet'
  | 'drill'
  | 'driver'
  | 'impact';

export type JobKind = 'level' | 'screw' | 'nut' | 'nail' | 'pilot' | 'drive';
export type Pose = { x: number; y: number; a: number; s: number };

export type Ev =
  | { type: 'mistake'; text: string }
  | { type: 'info'; text: string }
  | { type: 'good'; text: string }
  | { type: 'fail'; text: string }
  | { type: 'sfx'; name: SfxName; vol?: number };

/** wrench / socket size in mm */
export const WRENCH_MM: Partial<Record<ToolId, number>> = { w10: 10, w12: 12, w13: 13, w17: 17, wi12: 12.7, wi916: 14.29, ratchet: 13 };
export const WRENCH_LABEL: Partial<Record<ToolId, string>> = { w10: '10', w12: '12', w13: '13', w17: '17', wi12: '1/2"', wi916: '9/16"', ratchet: '13' };
export const isScrewdriver = (id: ToolId) => id === 'ph1' || id === 'ph2' || id === 'ph2s' || id === 'flat' || id === 't25';
export const isPower = (id: ToolId) => id === 'drill' || id === 'driver' || id === 'impact';
/** hex circumradius per mm of nut size */
export const MM_PX = 1.3;
/** wrenches are drawn bigger on the nut job */
export const NUT_S = 1.3;
export const LONG_SD = 52;
export const STUBBY_SD = 14;

/** local hit boxes [x0, y0, x1, y1]; origin is the working point */
export function toolBox(id: ToolId): [number, number, number, number] {
  if (isScrewdriver(id)) {
    const L = id === 'ph2s' ? STUBBY_SD : LONG_SD;
    const hw = id === 'ph2s' ? 12 : 9;
    return [-hw, -L - (id === 'ph2s' ? 30 : 42), hw, 2];
  }
  const mm = WRENCH_MM[id];
  if (mm !== undefined) {
    const ro = id === 'ratchet' ? 28 : mm * MM_PX + 7;
    return [-ro, -136, ro, ro];
  }
  switch (id) {
    case 'hammer':
      return [-24, -50, 100, 4];
    case 'knife':
      return [-9, -74, 9, 2];
    case 'pliers':
      return [-15, -100, 15, 2];
    case 'tape':
      return [-22, -22, 22, 24];
    case 'level':
      return [-76, -11, 76, 11];
    default: {
      const bit = id === 'drill' ? 64 : 22;
      const top = -bit - 18 - (id === 'driver' ? 8 : 0) - 46;
      return [-24, top - 2, 58, 2];
    }
  }
}

// ---------- job geometry ----------
export const SHELF = { x: 70, y: 520, len: 260 };
export const POST = { x: 200, y: 716, len: 320 };
export const SCREW = { x: 100, top: 470, proud: 26, dial: { x: 284, y: 478 }, dialR: 80, cabinet: 392 };
export const NUT = { x: 200, y: 530 };
export const NAIL = { x: 200, board: 640 };
export const BOARD = { top: 540, bottom: 640 };
export const CLUTCH = { x: 322, y: 372, r: 50, max: 15 };
export const CLUTCH_STEP = 0.45;
export const RATCHET_LIMIT = 0.75;

export type Sim = {
  vr: ToolsVariant | undefined;
  jobs: JobKind[];
  ji: number;
  phase: 'pick' | 'use' | 'done' | 'over';
  doneT: number;
  jobT: number;
  tools: { id: ToolId; home: Pose; pose: Pose; state: 'peg' | 'held' | 'use' }[];
  held: ToolId | null;
  heldOff: Pt;
  hover: boolean;
  using: ToolId | null;
  /** accepted, but the wrong size / type: fails when used */
  loose: boolean;
  seatT: number;
  seatFrom: Pose;
  grab: null | 'shelf' | 'dial' | 'wrench' | 'lever' | 'hammer' | 'drill' | 'trigger' | 'clutch';
  grabOff: Pt;
  grabStart: Pt;
  rot: RotaryTracker;
  mistakes: number;
  events: Ev[];
  t: number;
  lv: { off: number };
  sc: { depth: number; back: number; cam: number; damage: number; rot: number; tick: number };
  nt: { ang: number; nutAng: number; loosen: number; tight: number; round: number; rounded: number; budget: number; lever: 'tighten' | 'loosen'; offT: number; tick: number; cracked: boolean; atWall: boolean };
  nl: { depth: number; face: Pt; peak: number; bent: number; bendDir: number };
  pl: { depth: number; target: number; max: number; inWood: boolean };
  dr: { clutch: number; acc: number; f: number; holding: boolean; tick: number; slipWarned: boolean; clicked: boolean };
};

const BASE_JOBS: JobKind[] = ['level', 'screw', 'nut', 'nail', 'pilot', 'drive'];

function shuffle<T>(a: T[]): T[] {
  const r = a.slice();
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

/** Pegboard layout. Rows: level/tape strip, hanging hand tools, wrenches + power tools. */
function pegLayout(vr: ToolsVariant | undefined): { id: ToolId; home: Pose }[] {
  const hand: ToolId[] = vr?.tight ? ['ph1', 'ph2', 'ph2s', 'flat', 't25', 'pliers', 'knife'] : ['ph1', 'ph2', 'flat', 't25', 'pliers', 'knife'];
  const wrenches: ToolId[] = vr?.imperial ? ['w12', 'w13', 'wi12', 'wi916'] : vr?.tight ? ['w10', 'w13', 'w17', 'ratchet'] : ['w10', 'w13', 'w17'];
  const power: ToolId[] = ['drill', 'driver', 'impact'];
  let handX = hand.length === 7 ? [24, 60, 96, 132, 168, 212, 256] : [30, 70, 110, 150, 210, 256];
  let wrX = wrenches.length === 4 ? [26, 70, 116, 164] : [30, 80, 136];
  let pwX = [218, 284, 350];
  if (vr?.mixed) {
    handX = shuffle(handX);
    wrX = shuffle(wrX);
    pwX = shuffle(pwX);
  }
  const out: { id: ToolId; home: Pose }[] = [];
  out.push({ id: 'level', home: { x: 95, y: 22, a: 0, s: 0.85 } });
  out.push({ id: 'tape', home: { x: 200, y: 24, a: 0, s: 0.85 } });
  out.push({ id: 'hammer', home: { x: 304, y: 30, a: Math.PI / 2, s: 0.9 } });
  hand.forEach((id, i) => out.push({ id, home: { x: handX[i], y: 140, a: 0, s: isScrewdriver(id) ? 1 : 0.9 } }));
  wrenches.forEach((id, i) => out.push({ id, home: { x: wrX[i], y: 256, a: 0, s: 0.8 } }));
  power.forEach((id, i) => out.push({ id, home: { x: pwX[i], y: 280, a: 0, s: 0.8 } }));
  if (vr?.mixed) {
    // swap the top strip around too
    const a = out[0].home;
    const b = out[1].home;
    if (Math.random() < 0.5) {
      out[0].home = { ...a, x: 140 };
      out[1].home = { ...b, x: 40 };
    }
  }
  return out;
}

export function freshSim(vr: ToolsVariant | undefined): Sim {
  let jobs = BASE_JOBS.slice();
  if (vr?.mixed) jobs = shuffle(jobs);
  const s: Sim = {
    vr,
    jobs,
    ji: 0,
    phase: 'pick',
    doneT: 0,
    jobT: 0,
    tools: pegLayout(vr).map((t) => ({ id: t.id, home: t.home, pose: { ...t.home }, state: 'peg' as const })),
    held: null,
    heldOff: { x: 0, y: 0 },
    hover: false,
    using: null,
    loose: false,
    seatT: 0,
    seatFrom: { x: 0, y: 0, a: 0, s: 1 },
    grab: null,
    grabOff: { x: 0, y: 0 },
    grabStart: { x: 0, y: 0 },
    rot: new RotaryTracker(),
    mistakes: 0,
    events: [],
    t: 0,
    lv: { off: 0 },
    sc: { depth: 0, back: 0, cam: 0, damage: 0, rot: 0, tick: 0 },
    nt: { ang: 0, nutAng: 0, loosen: 0, tight: 0, round: 0, rounded: 0, budget: 0, lever: 'tighten', offT: 0, tick: 0, cracked: false, atWall: false },
    nl: { depth: 0, face: { x: 0, y: 0 }, peak: 0, bent: 0, bendDir: 1 },
    pl: { depth: -4, target: -4, max: 0, inWood: false },
    dr: { clutch: CLUTCH.max, acc: 0, f: 0, holding: false, tick: 0, slipWarned: false, clicked: false },
  };
  resetJob(s);
  return s;
}

export const job = (s: Sim): JobKind => s.jobs[Math.min(s.ji, s.jobs.length - 1)];

function resetJob(s: Sim) {
  const vr = s.vr;
  s.jobT = 0;
  s.loose = false;
  s.grab = null;
  s.lv = { off: vr?.plumb ? -14 : 9 };
  s.sc = { depth: 0, back: 0, cam: 0, damage: 0, rot: 0, tick: 0 };
  s.nt = { ang: -0.35, nutAng: 0, loosen: 0, tight: 0, round: 0, rounded: 0, budget: 0, lever: 'tighten', offT: 0, tick: 0, cracked: false, atWall: false };
  s.nl = { depth: 0, face: { x: 110, y: NAIL.board }, peak: NAIL.board, bent: 0, bendDir: 1 };
  s.pl = { depth: -4, target: -4, max: 0, inWood: false };
  s.dr = { clutch: CLUTCH.max, acc: 0, f: 0, holding: false, tick: 0, slipWarned: false, clicked: false };
}

// ---------- parameters ----------
export const screwHead = (s: Sim) => s.vr?.screwHead ?? 'ph2';
export const nutMM = (s: Sim) => (s.vr?.imperial ? 12.7 : 13);
export const nailLen = (s: Sim) => (s.vr?.framing ? 80 : 56);
export const screwLen = (s: Sim) => (s.vr?.framing ? 86 : 56);
export const pilotBand = (s: Sim): [number, number] => (s.vr?.hardwood ? [50, 64] : [36, 54]);
const levelTol = (s: Sim) => (s.vr?.plumb ? 3 : 4);
const SCREW_TURNS = 2;
const nutNeed = (s: Sim) => (s.vr?.tight ? Math.PI * 2 : s.vr?.seized ? Math.PI * 3 : Math.PI * 2.5);
const torque = (s: Sim) => (s.vr?.hardwood ? { base: 2, span: 7, over: 11 } : { base: 1, span: 4, over: 8 });

// ---------- derived positions ----------
export function shelfAngle(s: Sim) {
  return Math.asin(clamp(s.lv.off / SHELF.len, -0.9, 0.9));
}
export function shelfEnd(s: Sim): Pt {
  const a = shelfAngle(s);
  return { x: SHELF.x + Math.cos(a) * SHELF.len, y: SHELF.y + Math.sin(a) * SHELF.len };
}
export function postTop(s: Sim): Pt {
  const lean = Math.asin(clamp(s.lv.off / POST.len, -0.9, 0.9));
  return { x: POST.x + Math.sin(lean) * POST.len, y: POST.y - Math.cos(lean) * POST.len };
}
/** bubble offset along the active vial, px; 0 = centred */
export function bubble(s: Sim) {
  const ang = s.vr?.plumb ? Math.asin(clamp(s.lv.off / POST.len, -0.9, 0.9)) : shelfAngle(s);
  return clamp(-ang * 560, -22, 22);
}
export const levelOk = (s: Sim) => Math.abs(s.lv.off) <= levelTol(s);
export const screwHeadTop = (s: Sim) => SCREW.top - (1 - s.sc.depth) * SCREW.proud;
export const nailTop = (s: Sim) => NAIL.board - (nailLen(s) - s.nl.depth);
export function driveHeadTop(s: Sim) {
  const run = screwLen(s) - 8;
  return s.dr.f <= 1 ? BOARD.top - (1 - s.dr.f) * run : BOARD.top + (s.dr.f - 1) * run;
}
export function ratchetLever(s: Sim): Pt {
  const a = s.nt.ang;
  return { x: NUT.x + Math.sin(a) * 40 * NUT_S, y: NUT.y - Math.cos(a) * 40 * NUT_S };
}

/** Where the tool in use sits for the current job. */
export function workPose(s: Sim, id: ToolId): Pose {
  switch (job(s)) {
    case 'level': {
      if (s.vr?.plumb) {
        const top = postTop(s);
        const dx = (top.x - POST.x) / POST.len;
        const dy = (top.y - POST.y) / POST.len;
        const mid = { x: (top.x + POST.x) / 2, y: (top.y + POST.y) / 2 };
        return { x: mid.x - dy * 22, y: mid.y + dx * 22, a: Math.atan2(dy, dx), s: 1 };
      }
      const a = shelfAngle(s);
      const mx = SHELF.x + Math.cos(a) * SHELF.len * 0.5;
      const my = SHELF.y + Math.sin(a) * SHELF.len * 0.5;
      return { x: mx + Math.sin(a) * 17, y: my - Math.cos(a) * 17, a, s: 1 };
    }
    case 'screw':
      return { x: SCREW.x, y: screwHeadTop(s), a: 0, s: 1 };
    case 'nut':
      return { x: NUT.x, y: NUT.y, a: s.nt.ang, s: NUT_S };
    case 'nail':
      return { x: s.nl.face.x, y: s.nl.face.y, a: -clamp((NAIL.board - s.nl.face.y) / 500, 0, 0.5), s: 1 };
    case 'pilot':
      return { x: NAIL.x, y: BOARD.top + s.pl.depth, a: 0, s: 1 };
    case 'drive':
      return { x: NAIL.x, y: driveHeadTop(s), a: 0, s: 1 };
  }
  void id;
}

export function toLocal(p: Pt, pose: Pose): Pt {
  const dx = (p.x - pose.x) / pose.s;
  const dy = (p.y - pose.y) / pose.s;
  const c = Math.cos(-pose.a);
  const n = Math.sin(-pose.a);
  return { x: dx * c - dy * n, y: dx * n + dy * c };
}
export function toWorld(l: Pt, pose: Pose): Pt {
  const c = Math.cos(pose.a);
  const n = Math.sin(pose.a);
  return { x: pose.x + (l.x * c - l.y * n) * pose.s, y: pose.y + (l.x * n + l.y * c) * pose.s };
}
export function hitTool(p: Pt, id: ToolId, pose: Pose, pad = 6) {
  const l = toLocal(p, pose);
  const [x0, y0, x1, y1] = toolBox(id);
  return l.x >= x0 - pad && l.x <= x1 + pad && l.y >= y0 - pad && l.y <= y1 + pad;
}
/** where to hold a power tool (its grip / trigger), world coords */
export function gripPoint(s: Sim, id: ToolId): Pt {
  const t = s.tools.find((k) => k.id === id);
  if (!t) return { x: 0, y: 0 };
  const bodyTop = toolBox(id)[1] + 2;
  return toWorld({ x: 33, y: bodyTop + 47 }, t.pose);
}
/** centre of a tool's hit box, world coords (for tests + hints) */
export function toolCenter(s: Sim, id: ToolId): Pt {
  const t = s.tools.find((k) => k.id === id);
  if (!t) return { x: 0, y: 0 };
  const [x0, y0, x1, y1] = toolBox(id);
  return toWorld({ x: (x0 + x1) / 2, y: (y0 + y1) / 2 }, t.pose);
}

/** Drop target for the current job (world rect). */
export function dropZone(s: Sim): { x: number; y: number; w: number; h: number } {
  switch (job(s)) {
    case 'level':
      return s.vr?.plumb ? { x: 110, y: 380, w: 180, h: 350 } : { x: 40, y: 430, w: 320, h: 170 };
    case 'screw':
      return { x: 20, y: 380, w: 365, h: 190 };
    case 'nut':
      return { x: 60, y: 390, w: 280, h: 280 };
    case 'nail':
      return { x: 40, y: 480, w: 320, h: 230 };
    case 'pilot':
    case 'drive':
      return { x: 40, y: 430, w: 320, h: 230 };
  }
}
const inRect = (p: Pt, r: { x: number; y: number; w: number; h: number }) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

const emit = (s: Sim, e: Ev) => s.events.push(e);
const sfx = (s: Sim, name: SfxName, vol?: number) => emit(s, { type: 'sfx', name, vol });
function mistake(s: Sim, text: string) {
  s.mistakes++;
  emit(s, { type: 'mistake', text });
}

function sendHome(s: Sim, id: ToolId) {
  const t = s.tools.find((k) => k.id === id);
  if (t) t.state = 'peg';
}

function finishJob(s: Sim, text: string) {
  if (s.using) sendHome(s, s.using);
  s.using = null;
  s.grab = null;
  s.dr.holding = false;
  s.phase = 'done';
  s.doneT = 0;
  emit(s, { type: 'good', text });
}

/** The tool in use slips/rounds/etc: back on the board, pick again. */
function bounce(s: Sim) {
  if (s.using) sendHome(s, s.using);
  s.using = null;
  s.grab = null;
  s.loose = false;
  s.phase = 'pick';
}

type Verdict = { ok: true; loose?: boolean } | { ok: false; mistake: boolean; text: string };

function judge(s: Sim, id: ToolId): Verdict {
  const no = (text: string): Verdict => ({ ok: false, mistake: true, text });
  const info = (text: string): Verdict => ({ ok: false, mistake: false, text });
  switch (job(s)) {
    case 'level':
      if (id === 'level') return { ok: true };
      if (id === 'tape') return no('Tape measures length, not level');
      return no(s.vr?.plumb ? 'Only a level shows plumb' : 'Your eye lies. Use a level');
    case 'screw': {
      const head = screwHead(s);
      if (isScrewdriver(id)) {
        if (s.vr?.tight && id !== 'ph2s') return info('Too long: won’t fit under the cabinet');
        if (head === 't25') return id === 't25' ? { ok: true } : id === 'flat' || id === 'ph2' || id === 'ph1' || id === 'ph2s' ? { ok: true, loose: true } : no('Wrong bit');
        if (id === 'ph2' || id === 'ph2s') return { ok: true };
        if (id === 't25') return no('A star bit won’t seat in a cross');
        return { ok: true, loose: true };
      }
      if (isPower(id)) return no('Hinge screw: by hand, power strips it');
      if (id === 'hammer') return no('Never hammer a screw');
      return no('Wrong tool: that needs a screwdriver');
    }
    case 'nut': {
      const mm = WRENCH_MM[id];
      if (mm !== undefined) {
        if (s.vr?.tight && id !== 'ratchet') return no('No room to swing: grab the ratchet');
        const d = mm - nutMM(s);
        if (d < -0.15) return info('Too small: won’t go over the nut');
        if (d > 0.15) return { ok: true, loose: true };
        return { ok: true };
      }
      if (id === 'pliers') return no('Pliers chew nuts up: use a wrench');
      return no('Wrong tool: nuts need a wrench');
    }
    case 'nail':
      if (id === 'hammer') return { ok: true };
      if (WRENCH_MM[id] !== undefined) return no('A wrench is not a hammer');
      return no('Wrong tool: nails need the hammer');
    case 'pilot':
      if (id === 'drill') return { ok: true };
      if (id === 'driver' || id === 'impact') return no('Drivers set screws. Holes need the drill');
      return no('Wrong tool: holes need the drill');
    case 'drive':
      if (s.vr?.framing) {
        if (id === 'impact') return { ok: true };
        if (id === 'driver') return no('Long screws in framing: impact driver');
        if (id === 'drill') return no('Drill makes holes, not screws');
        if (isScrewdriver(id)) return info('3" screw by hand? Grab a power tool');
        return no('Wrong tool for a screw');
      }
      if (id === 'driver') return { ok: true };
      if (id === 'impact') return no('Impact is overkill: strips small screws');
      if (id === 'drill') return no('Drill = holes. Driver = screws');
      if (isScrewdriver(id)) return info('Use the power driver for this one');
      return no('Wrong tool for a screw');
  }
}

// ---------- input ----------
export function pointerDown(s: Sim, p: Pt): boolean {
  if (s.phase === 'pick') {
    for (let i = s.tools.length - 1; i >= 0; i--) {
      const t = s.tools[i];
      if (t.state !== 'peg') continue;
      if (!hitTool(p, t.id, t.pose)) continue;
      s.held = t.id;
      t.state = 'held';
      s.heldOff = { x: t.pose.x - p.x, y: t.pose.y - p.y };
      // bring to front
      s.tools.splice(i, 1);
      s.tools.push(t);
      sfx(s, 'pickup', 0.5);
      return true;
    }
    return false;
  }
  if (s.phase !== 'use' || !s.using) return false;
  const tool = s.tools.find((k) => k.id === s.using);
  const pose = tool ? tool.pose : workPose(s, s.using);
  s.grabStart = p;
  switch (job(s)) {
    case 'level': {
      const h = s.vr?.plumb ? postTop(s) : shelfEnd(s);
      if (dist(p, h) < 46) {
        s.grab = 'shelf';
        s.grabOff = { x: h.x - p.x, y: h.y - p.y };
        sfx(s, 'creak', 0.3);
        return true;
      }
      return false;
    }
    case 'screw':
      if (dist(p, SCREW.dial) < SCREW.dialR + 40) {
        s.grab = 'dial';
        s.rot.start(p, SCREW.dial);
        return true;
      }
      return false;
    case 'nut': {
      if (s.vr?.tight && dist(p, ratchetLever(s)) < 20) {
        s.grab = 'lever';
        return true;
      }
      const d = dist(p, NUT);
      if (d > 24 && d < 220) {
        s.grab = 'wrench';
        s.rot.start(p, NUT);
        return true;
      }
      return false;
    }
    case 'nail':
      if (s.using && hitTool(p, s.using, pose, 14)) {
        s.grab = 'hammer';
        s.grabOff = { x: s.nl.face.x - p.x, y: s.nl.face.y - p.y };
        s.nl.peak = s.nl.face.y;
        return true;
      }
      return false;
    case 'pilot':
      if (s.using && hitTool(p, s.using, pose, 14)) {
        s.grab = 'drill';
        s.grabOff = { x: 0, y: BOARD.top + s.pl.depth - p.y };
        s.pl.target = s.pl.depth;
        return true;
      }
      return false;
    case 'drive':
      if (s.using === 'driver' && dist(p, CLUTCH) < CLUTCH.r + 22) {
        s.grab = 'clutch';
        s.rot.start(p, CLUTCH);
        s.dr.acc = 0;
        return true;
      }
      if (s.using && hitTool(p, s.using, pose, 14)) {
        s.grab = 'trigger';
        s.dr.holding = true;
        return true;
      }
      return false;
  }
  return false;
}

export function pointerMove(s: Sim, p: Pt) {
  if (s.held) {
    const t = s.tools.find((k) => k.id === s.held);
    if (t) {
      t.pose = { ...t.pose, x: p.x + s.heldOff.x, y: p.y + s.heldOff.y };
      s.hover = inRect(p, dropZone(s));
    }
    return;
  }
  switch (s.grab) {
    case 'shelf':
      if (s.vr?.plumb) s.lv.off = clamp(p.x + s.grabOff.x - POST.x, -60, 60);
      else s.lv.off = clamp(p.y + s.grabOff.y - SHELF.y, -60, 60);
      return;
    case 'dial':
      turnScrew(s, s.rot.move(p, SCREW.dial, 16));
      return;
    case 'wrench':
      turnNut(s, s.rot.move(p, NUT, 22), p);
      return;
    case 'lever': {
      const dx = p.x - s.grabStart.x;
      if (Math.abs(dx) > 10) {
        const want = dx < 0 ? 'loosen' : 'tighten';
        if (s.nt.lever !== want) {
          s.nt.lever = want;
          sfx(s, 'snap', 0.5);
        }
      }
      return;
    }
    case 'hammer':
      moveHammer(s, { x: p.x + s.grabOff.x, y: p.y + s.grabOff.y });
      return;
    case 'drill':
      s.pl.target = clamp(p.y + s.grabOff.y - BOARD.top, -40, 94);
      return;
    case 'clutch': {
      s.dr.acc += s.rot.move(p, CLUTCH, 10);
      while (s.dr.acc > CLUTCH_STEP) {
        s.dr.acc -= CLUTCH_STEP;
        if (s.dr.clutch < CLUTCH.max) {
          s.dr.clutch++;
          sfx(s, 'tap', 0.5);
        }
      }
      while (s.dr.acc < -CLUTCH_STEP) {
        s.dr.acc += CLUTCH_STEP;
        if (s.dr.clutch > 1) {
          s.dr.clutch--;
          sfx(s, 'tap', 0.5);
        }
      }
      return;
    }
  }
}

export function pointerUp(s: Sim, p: Pt) {
  if (s.held) {
    const id = s.held;
    const t = s.tools.find((k) => k.id === id);
    s.held = null;
    s.hover = false;
    if (!t) return;
    if (!inRect(p, dropZone(s))) {
      t.state = 'peg';
      sfx(s, 'drop', 0.25);
      return;
    }
    const v = judge(s, id);
    if (!v.ok) {
      t.state = 'peg';
      if (v.mistake) mistake(s, v.text);
      else emit(s, { type: 'info', text: v.text });
      return;
    }
    t.state = 'use';
    s.using = id;
    s.loose = !!v.loose;
    s.seatT = 0;
    s.seatFrom = { ...t.pose };
    s.phase = 'use';
    s.sc.cam = 0;
    s.nt.round = 0;
    sfx(s, 'clunk', 0.45);
    if (job(s) === 'nail') {
      s.nl.face = { x: 110, y: NAIL.board };
      s.nl.peak = NAIL.board;
    }
    return;
  }
  const g = s.grab;
  s.grab = null;
  s.rot.end();
  if (g === 'shelf' && s.phase === 'use') {
    if (levelOk(s)) finishJob(s, s.vr?.plumb ? 'Plumb!' : 'Dead level');
  }
  if (g === 'trigger') {
    s.dr.holding = false;
    if (s.using === 'impact' && s.phase === 'use') {
      if (s.dr.f >= 0.95 && s.dr.f <= 1.1) finishJob(s, 'Flush. Nice trigger control');
    }
  }
}

// ---------- job mechanics ----------
function turnScrew(s: Sim, d: number) {
  if (!d || s.phase !== 'use') return;
  const sc = s.sc;
  sc.rot += d;
  if (s.loose) {
    if (d > 0) sc.cam += d;
    sc.tick += Math.abs(d);
    if (sc.tick > 0.5) {
      sc.tick = 0;
      sfx(s, 'tap', 0.3);
    }
    if (sc.cam > (s.using === 'flat' ? 0.6 : 0.9)) {
      sc.damage++;
      sfx(s, 'snap', 0.8);
      if (sc.damage >= 2) {
        emit(s, { type: 'fail', text: 'Head stripped. That screw is ruined' });
        bounce(s);
        return;
      }
      mistake(s, 'Cam-out! Wrong bit chews the head');
      bounce(s);
    }
    return;
  }
  sc.depth = clamp(sc.depth + d / (SCREW_TURNS * Math.PI * 2), 0, 1);
  if (d < 0) {
    sc.back += -d;
    if (sc.back > 1.3) {
      sc.back = 0;
      mistake(s, 'Righty-tighty: that backs it out');
    }
  } else sc.back = Math.max(0, sc.back - d);
  sc.tick += Math.abs(d);
  if (sc.tick > 0.6) {
    sc.tick = 0;
    sfx(s, 'crank', 0.35);
  }
  if (sc.depth >= 1) finishJob(s, 'Snug. Bit stayed seated');
}

function turnNut(s: Sim, d: number, p: Pt) {
  if (!d || s.phase !== 'use') return;
  const nt = s.nt;
  if (s.vr?.tight) {
    const before = nt.ang;
    nt.ang = clamp(nt.ang + d, -RATCHET_LIMIT, RATCHET_LIMIT);
    const real = nt.ang - before;
    const atWall = Math.abs(real) < Math.abs(d) - 0.01;
    if (atWall && !nt.atWall) sfx(s, 'thud', 0.5);
    nt.atWall = atWall;
    if (!real) return;
    const drives = nt.lever === 'loosen' ? real < 0 : real > 0;
    if (!drives) {
      nt.tick += Math.abs(real);
      if (nt.tick > 0.2) {
        nt.tick = 0;
        sfx(s, 'ratchet', 0.5);
      }
      return;
    }
    nt.nutAng += real;
    if (real < 0) nt.loosen += -real;
    else {
      nt.tight += real;
      if (nt.tight > 0.5) {
        nt.tight = 0;
        mistake(s, 'Lever’s on tighten. Flip it');
      }
    }
    crankTick(s, real);
    if (nt.loosen >= nutNeed(s)) startNutOff(s);
    return;
  }
  // combination wrench: the nut turns with it both ways
  if (s.vr?.seized && !nt.cracked && d < 0 && !s.loose) {
    if (-d > nt.budget + 0.02) {
      sfx(s, 'clunk', 0.6);
      mistake(s, 'Jerked it. Slow, steady pull');
      s.grab = null;
      s.rot.end();
      nt.budget = 0;
      return;
    }
    nt.budget -= -d;
  }
  nt.ang += d;
  if (s.loose) {
    if (d < 0) nt.round += -d;
    if (nt.round > 0.45) {
      nt.rounded++;
      sfx(s, 'snap', 0.8);
      if (nt.rounded >= 2 || s.vr?.seized) {
        emit(s, { type: 'fail', text: 'Nut rounded off. Now it needs an extractor' });
        bounce(s);
        return;
      }
      mistake(s, 'Too big: rounded the corners');
      bounce(s);
    }
    return;
  }
  nt.nutAng += d;
  if (d < 0) {
    nt.loosen += -d;
    nt.tight = Math.max(0, nt.tight + d);
  } else {
    nt.tight += d;
    nt.loosen = Math.max(0, nt.loosen - d);
    if (nt.tight > 0.8) {
      nt.tight = 0;
      mistake(s, 'Righty-tighty: that tightens it');
    }
  }
  if (!nt.cracked && nt.loosen > (s.vr?.seized ? 0.7 : 0.25)) {
    nt.cracked = true;
    sfx(s, 'creak', 0.8);
  }
  crankTick(s, d);
  if (nt.loosen >= nutNeed(s)) startNutOff(s);
  void p;
}

function crankTick(s: Sim, d: number) {
  s.nt.tick += Math.abs(d);
  if (s.nt.tick > 0.45) {
    s.nt.tick = 0;
    sfx(s, 'crank', 0.35);
  }
}

function startNutOff(s: Sim) {
  if (s.nt.offT > 0) return;
  s.nt.offT = 0.001;
  s.grab = null;
  s.rot.end();
  sfx(s, 'clunk', 0.7);
}

function moveHammer(s: Sim, want: Pt) {
  const nl = s.nl;
  const prev = nl.face;
  const x = clamp(want.x, 30, 370);
  const top = nailTop(s);
  const dx = x - NAIL.x;
  const overNail = Math.abs(dx) < 16 && prev.y <= top + 1 && nl.bent <= 0;
  const surf = overNail ? top : NAIL.board;
  const y = Math.max(JOB_TOP + 60, Math.min(want.y, surf));
  const contact = y >= surf - 0.01 && prev.y < surf - 0.5;
  nl.face = { x, y };
  if (!contact) {
    nl.peak = Math.min(nl.peak, y);
    return;
  }
  const force = surf - nl.peak;
  nl.peak = y;
  if (overNail) {
    if (force < 10) return;
    if (Math.abs(dx) <= 9) {
      if (nl.depth < 8 && force > 120) return bend(s, 'Tap it to start it first', dx);
      nl.depth = Math.min(nailLen(s), nl.depth + clamp(force * 0.14, 2, 16));
      nl.face = { x, y: nailTop(s) };
      sfx(s, 'clunk', clamp(0.3 + force / 250, 0.3, 1));
      if (nl.depth >= nailLen(s) - 0.5) finishJob(s, 'Flush. Square hits');
    } else if (force > 40) bend(s, 'Glancing blow bent it. Hit square', dx);
    else sfx(s, 'tap', 0.4);
    return;
  }
  if (force > 60) {
    sfx(s, 'thud', 0.8);
    mistake(s, 'Missed. Dented the wood');
  } else if (force > 10) sfx(s, 'tap', 0.4);
}

function bend(s: Sim, text: string, dx: number) {
  s.nl.bent = 1;
  s.nl.bendDir = dx >= 0 ? -1 : 1;
  sfx(s, 'snap', 0.7);
  mistake(s, text);
}

// ---------- per frame ----------
export function tick(s: Sim, dt: number, live: boolean): Ev[] {
  s.t += dt;
  s.jobT += dt;
  // tools: return to the board smoothly, seat smoothly
  for (const t of s.tools) {
    if (t.state === 'peg') {
      const k = 1 - Math.exp(-14 * dt);
      let da = t.home.a - t.pose.a;
      while (da > Math.PI) da -= Math.PI * 2;
      while (da < -Math.PI) da += Math.PI * 2;
      t.pose = { x: t.pose.x + (t.home.x - t.pose.x) * k, y: t.pose.y + (t.home.y - t.pose.y) * k, a: t.pose.a + da * k, s: t.pose.s + (t.home.s - t.pose.s) * k };
    } else if (t.state === 'use') {
      s.seatT = Math.min(1, s.seatT + dt / 0.18);
      const e = 1 - (1 - s.seatT) * (1 - s.seatT);
      const w = workPose(s, t.id);
      let da = w.a - s.seatFrom.a;
      while (da > Math.PI) da -= Math.PI * 2;
      while (da < -Math.PI) da += Math.PI * 2;
      t.pose = {
        x: s.seatFrom.x + (w.x - s.seatFrom.x) * e,
        y: s.seatFrom.y + (w.y - s.seatFrom.y) * e,
        a: s.seatFrom.a + da * e,
        s: s.seatFrom.s + (w.s - s.seatFrom.s) * e,
      };
    } else if (t.state === 'held') {
      t.pose = { ...t.pose, a: t.pose.a, s: t.pose.s + (0.95 - t.pose.s) * (1 - Math.exp(-12 * dt)) };
    }
  }
  if (s.phase === 'done') {
    s.doneT += dt;
    if (s.doneT > 1.0) {
      if (s.ji >= s.jobs.length - 1) s.phase = 'over';
      else {
        s.ji++;
        s.phase = 'pick';
        resetJob(s);
      }
    }
  }
  if (live && s.phase === 'use') {
    const j = job(s);
    if (j === 'nut') {
      s.nt.budget = Math.min(0.25, s.nt.budget + 1.4 * dt);
      if (s.nt.offT > 0) {
        s.nt.offT += dt / 0.5;
        if (s.nt.offT >= 1) finishJob(s, s.vr?.tight ? 'Off. Ratchet did the work' : 'Lefty-loosey. Off it comes');
      }
    }
    if (j === 'nail' && s.nl.bent > 0) {
      s.nl.bent -= dt / 0.9;
      if (s.nl.bent <= 0) {
        s.nl.bent = 0;
        s.nl.depth = 0;
        s.nl.peak = s.nl.face.y;
        emit(s, { type: 'info', text: 'Fresh nail' });
      }
    }
    if (j === 'pilot') tickDrill(s, dt);
    if (j === 'drive') tickDrive(s, dt);
  }
  const ev = s.events;
  s.events = [];
  return ev;
}

function tickDrill(s: Sim, dt: number) {
  const pl = s.pl;
  if (s.grab !== 'drill') return;
  const rate = s.vr?.hardwood ? 70 : 500;
  if (pl.target > pl.depth) {
    if (s.vr?.hardwood && pl.depth > 0 && pl.target - pl.depth > 28) {
      sfx(s, 'clunk', 0.7);
      mistake(s, 'Forcing it binds the bit. Ease off');
      s.grab = null;
      pl.target = pl.depth;
      return;
    }
    pl.depth = Math.min(pl.target, pl.depth + rate * dt);
  } else pl.depth = pl.target;
  if (pl.depth > 0) {
    pl.inWood = true;
    pl.max = Math.max(pl.max, pl.depth);
  } else if (pl.inWood) {
    pl.inWood = false;
    const [lo, hi] = pilotBand(s);
    if (pl.max >= lo && pl.max <= hi + 2) finishJob(s, 'Clean pilot, right depth');
    else if (pl.max > hi + 2) {
      mistake(s, 'Too deep: past the tape flag');
      pl.max = 0;
    } else {
      emit(s, { type: 'info', text: 'Too shallow: down to the flag' });
    }
  }
}

function tickDrive(s: Sim, dt: number) {
  const dr = s.dr;
  if (!dr.holding) return;
  if (s.using === 'impact') {
    dr.f += (dr.f < 1 ? 0.32 : 0.4) * dt;
    dr.tick += dt;
    if (dr.tick > 0.07) {
      dr.tick = 0;
      sfx(s, 'ratchet', 0.55);
    }
    if (dr.f > 1.12) {
      mistake(s, 'Over-driven. Let off at flush');
      dr.f = 0;
      dr.holding = false;
      s.grab = null;
    }
    return;
  }
  const tq = torque(s);
  const need = tq.base + tq.span * Math.min(1, dr.f);
  if (dr.clutch < need) {
    dr.tick += dt;
    if (dr.tick > 0.09) {
      dr.tick = 0;
      sfx(s, 'ratchet', 0.5);
    }
    if (!dr.slipWarned) {
      dr.slipWarned = true;
      emit(s, { type: 'info', text: 'Clutch slipping: turn it up a notch' });
    }
    return;
  }
  if (dr.f < 1) {
    dr.f = Math.min(1, dr.f + 0.5 * dt);
    return;
  }
  if (dr.clutch > tq.over) {
    dr.f += 0.7 * dt;
    if (dr.f > 1.14) {
      mistake(s, 'Clutch too high: sank and stripped it');
      dr.f = 0;
      dr.holding = false;
      s.grab = null;
    }
    return;
  }
  dr.clicked = true;
  sfx(s, 'ratchet', 0.7);
  finishJob(s, 'Clutch clicked at flush');
}

export function driveRunning(s: Sim) {
  if (!s.dr.holding || s.phase !== 'use') return false;
  if (s.using === 'impact') return true;
  const tq = torque(s);
  return s.dr.clutch >= tq.base + tq.span * Math.min(1, s.dr.f);
}
