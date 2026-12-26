import type { SfxName } from '@/src/audio/sfx';
import type { Pt } from '../shared/scene';
import type { BleedKind, TourniquetVariant, WoundSite } from './variants';

/** Pure bleeding-control simulation. No React. */

export const VBW = 400;
export const VBH = 640;
/** pixels per inch along the limb */
export const PX_IN = 18;
export const LIMB_Y = 262;

export type StepId = 'gloves' | 'expose' | 'control' | 'time' | 'pressure' | 'rinse' | 'cover' | 'pad' | 'pack' | 'lean' | 'pinch' | 'won';
export type ItemId = 'gloves' | 'shears' | 'gauze' | 'tq' | 'marker' | 'water' | 'bandage' | 'roll' | 'cloth' | 'stick' | 'cord';

export type Ev =
  | { type: 'sfx'; name: SfxName; vol?: number }
  | { type: 'mistake'; text: string }
  | { type: 'fail'; text: string }
  | { type: 'info'; text: string }
  | { type: 'good'; text: string }
  | { type: 'step'; step: StepId };

export type Limb = {
  leg: boolean;
  /** thickness at the root and at the far end */
  w0: number;
  w1: number;
  joint: { x: number; x0: number; x1: number };
  label: string;
};
export const ARM: Limb = { leg: false, w0: 58, w1: 44, joint: { x: 218, x0: 200, x1: 236 }, label: 'ELBOW' };
export const LEG: Limb = { leg: true, w0: 92, w1: 64, joint: { x: 308, x0: 288, x1: 328 }, label: 'KNEE' };

export const WOUND_X: Record<WoundSite, number> = { forearm: 322, thigh: 176, shin: 352, groin: 44, nose: 0 };

export function limbW(l: Limb, x: number) {
  const k = Math.max(0, Math.min(1, x / 420));
  return l.w0 + (l.w1 - l.w0) * k;
}

export type Tq = {
  x: number;
  phase: 'placed' | 'strapped' | 'twisting' | 'locked';
  tension: number;
  ang: number;
  seated: number;
};

export type KitItem = { id: ItemId; home: Pt; x: number; y: number; used: boolean };

type Held =
  | { kind: 'item'; id: ItemId }
  | { kind: 'press' }
  | { kind: 'stack'; y0: number; x0: number }
  | { kind: 'strap'; i: number }
  | { kind: 'windlass'; i: number; last: number }
  | { kind: 'shard' }
  | { kind: 'head'; x0: number; l0: number }
  | { kind: 'pinch' };

export type Cfg = {
  kind: BleedKind;
  site: WoundSite;
  limb: Limb;
  wound: number;
  rate: number;
  improvised: boolean;
  second: boolean;
  need: number;
};

export type Sim = {
  v: TourniquetVariant | undefined;
  cfg: Cfg;
  t: number;
  steps: StepId[];
  step: StepId;
  ev: Ev[];
  mistakes: number;
  held: Held | null;
  hp: Pt;
  items: KitItem[];
  gloves: boolean;
  noGloveWarned: boolean;
  cut: number;
  exposed: boolean;
  gauze: number;
  sat: number;
  pressure: number;
  holdT: number;
  stopped: boolean;
  lost: number;
  flow: number;
  tqs: Tq[];
  stickOn: boolean;
  tqGhost: number | null;
  timed: string;
  rinse: number;
  covered: boolean;
  pads: [boolean, boolean];
  pack: number;
  lean: number;
  pinchT: number;
  pain: number;
  pressInfo: number;
  peekWarned: number;
  dead: boolean;
};

export function cfgOf(v: TourniquetVariant | undefined): Cfg {
  const kind = v?.kind ?? 'arterial';
  const site = v?.site ?? (kind === 'groin' ? 'groin' : kind === 'nose' ? 'nose' : 'forearm');
  const limb = site === 'thigh' || site === 'shin' || site === 'groin' ? LEG : ARM;
  const baseRate = kind === 'arterial' ? 0.045 : kind === 'groin' ? 0.05 : kind === 'impaled' ? 0.012 : kind === 'minor' ? 0.006 : 0.004;
  return {
    kind,
    site,
    limb,
    wound: WOUND_X[site],
    rate: baseRate * (v?.rate ?? 1),
    improvised: !!v?.improvised,
    second: !!v?.second,
    need: v?.second ? 1.4 : limb.leg ? 0.98 : 0.78,
  };
}

function stepsFor(c: Cfg): StepId[] {
  if (c.kind === 'minor') return ['gloves', 'pressure', 'rinse', 'cover'];
  if (c.kind === 'impaled') return ['gloves', 'pad', 'cover'];
  if (c.kind === 'groin') return ['gloves', 'expose', 'pack', 'pressure'];
  if (c.kind === 'nose') return ['lean', 'pinch'];
  return ['gloves', 'expose', 'control', 'time'];
}

function kitFor(c: Cfg): ItemId[] {
  if (c.kind === 'minor') return ['gloves', 'gauze', 'water', 'bandage', 'tq'];
  if (c.kind === 'impaled') return ['gloves', 'roll', 'gauze', 'bandage'];
  if (c.kind === 'groin') return ['gloves', 'shears', 'gauze', 'tq'];
  if (c.kind === 'nose') return [];
  if (c.improvised) return ['gloves', 'shears', 'gauze', 'cloth', 'stick', 'cord', 'marker'];
  return ['gloves', 'shears', 'gauze', 'tq', 'marker'];
}

export const TRAY_Y = 588;

export function freshSim(v: TourniquetVariant | undefined): Sim {
  const cfg = cfgOf(v);
  const steps = stepsFor(cfg);
  const kit = kitFor(cfg);
  const gap = VBW / Math.max(1, kit.length);
  return {
    v,
    cfg,
    t: 0,
    steps,
    step: steps[0],
    ev: [],
    mistakes: 0,
    held: null,
    hp: { x: 0, y: 0 },
    items: kit.map((id, i) => ({ id, home: { x: gap * (i + 0.5), y: TRAY_Y }, x: gap * (i + 0.5), y: TRAY_Y, used: false })),
    gloves: false,
    noGloveWarned: false,
    cut: 0,
    exposed: cfg.kind === 'minor' || cfg.kind === 'impaled' || cfg.kind === 'nose',
    gauze: 0,
    sat: 0,
    pressure: 0,
    holdT: 0,
    stopped: false,
    lost: 0,
    flow: 1,
    tqs: [],
    stickOn: false,
    tqGhost: null,
    timed: '',
    rinse: 0,
    covered: false,
    pads: [false, false],
    pack: 0,
    lean: 0,
    pinchT: 0,
    pain: 0,
    pressInfo: 0,
    peekWarned: 0,
    dead: false,
  };
}

const sfx = (s: Sim, name: SfxName, vol?: number) => s.ev.push({ type: 'sfx', name, vol });
const mistake = (s: Sim, text: string) => {
  s.mistakes++;
  s.ev.push({ type: 'mistake', text });
};
const info = (s: Sim, text: string) => s.ev.push({ type: 'info', text });
const good = (s: Sim, text: string) => s.ev.push({ type: 'good', text });

function nextStep(s: Sim) {
  const i = s.steps.indexOf(s.step);
  s.step = i + 1 < s.steps.length ? s.steps[i + 1] : 'won';
  s.ev.push({ type: 'step', step: s.step });
}

const near = (a: Pt, b: Pt, r: number) => Math.hypot(a.x - b.x, a.y - b.y) < r;
export const woundPt = (s: Sim): Pt => ({ x: s.cfg.wound, y: LIMB_Y });
export function onLimb(s: Sim, p: Pt, pad = 10) {
  return p.x > 0 && Math.abs(p.y - LIMB_Y) < limbW(s.cfg.limb, p.x) / 2 + pad;
}
export const inJoint = (s: Sim, x: number) => x > s.cfg.limb.joint.x0 && x < s.cfg.limb.joint.x1;

/** inches above the wound (toward the heart) for a band at x */
export const inchesAbove = (s: Sim, x: number) => (s.cfg.wound - x) / PX_IN;

/** why a tourniquet at x is wrong, or null if fine */
export function tqProblem(s: Sim, x: number): string | null {
  const c = s.cfg;
  if (c.kind === 'groin') return 'Too close to the body: a tourniquet cannot go on the groin. Pack the wound instead.';
  if (s.tqs.length === 1) {
    const first = s.tqs[0].x;
    if (x > first - 10) return 'The second one goes ABOVE the first, closer to the heart.';
    if (inJoint(s, x)) return 'Not on the joint. Above it.';
    if (first - x > 4.5 * PX_IN) return 'Keep the second one close: just above the first.';
    return null;
  }
  const ins = inchesAbove(s, x);
  if (ins < -0.3) return 'Below the wound does nothing. It goes between the wound and the heart.';
  if (ins < 1.2) return 'Not on the wound. 2-3 inches above it.';
  if (inJoint(s, x)) return `Not on the ${c.limb.label.toLowerCase()}: a joint will not compress the artery. Go above it.`;
  const jointBetween = c.limb.joint.x1 > x && c.limb.joint.x0 < c.wound;
  if (ins > 4.2 && !(jointBetween && x >= c.limb.joint.x0 - 3.5 * PX_IN)) return 'Too far up. Place it 2-3 inches above the wound.';
  return null;
}

export function tqPressure(s: Sim, i: number) {
  const q = s.tqs[i];
  if (!q) return 0;
  return q.tension * 0.4 + (Math.max(0, q.ang) / (Math.PI * 2)) * 0.25;
}
export function totalPressure(s: Sim) {
  const a = tqPressure(s, 0);
  const b = tqPressure(s, 1);
  return a + b * 0.75;
}
export const MAX_ANG = Math.PI * 2 * 3;

/** windlass centre for a band */
export function windlassAt(s: Sim, q: Tq): Pt {
  return { x: q.x, y: LIMB_Y - limbW(s.cfg.limb, q.x) / 2 - 12 };
}
export function strapHandle(s: Sim, q: Tq): Pt {
  return { x: q.x, y: LIMB_Y + limbW(s.cfg.limb, q.x) / 2 + 26 + q.tension * 110 };
}
export function timeTag(s: Sim, q: Tq): Pt {
  return { x: q.x + 46, y: LIMB_Y - limbW(s.cfg.limb, q.x) / 2 - 58 };
}

// nose geometry (seated profile, facing right)
export const NECK: Pt = { x: 150, y: 430 };
export function headRot(s: Sim) {
  return s.lean * 28;
}
function rotAbout(p: Pt, c: Pt, deg: number): Pt {
  const a = (deg * Math.PI) / 180;
  const dx = p.x - c.x;
  const dy = p.y - c.y;
  return { x: c.x + dx * Math.cos(a) - dy * Math.sin(a), y: c.y + dx * Math.sin(a) + dy * Math.cos(a) };
}
export const NOSE_SOFT0: Pt = { x: 274, y: 284 };
export const NOSE_BONE0: Pt = { x: 262, y: 250 };
export const noseSoft = (s: Sim) => rotAbout(NOSE_SOFT0, NECK, headRot(s));
export const noseBone = (s: Sim) => rotAbout(NOSE_BONE0, NECK, headRot(s));
export const rot = rotAbout;

function itemAt(s: Sim, p: Pt) {
  for (const it of s.items) if (!it.used && near(p, it, 34)) return it;
  return null;
}

// ---------- actions ----------
export function grab(s: Sim, p: Pt): boolean {
  if (s.held || s.step === 'won') return true;
  s.hp = { ...p };
  const c = s.cfg;
  if (c.kind === 'nose') return grabNose(s, p);
  const it = itemAt(s, p);
  if (it) {
    if (it.id === 'gloves') {
      if (!s.gloves) {
        s.gloves = true;
        it.used = true;
        sfx(s, 'snap', 0.8);
        good(s, 'Gloves on');
        if (s.step === 'gloves') nextStep(s);
      }
      return true;
    }
    s.held = { kind: 'item', id: it.id };
    sfx(s, 'pickup', 0.6);
    return true;
  }
  // tourniquet controls
  for (let i = s.tqs.length - 1; i >= 0; i--) {
    const q = s.tqs[i];
    if (q.phase === 'locked') {
      if (near(p, windlassAt(s, q), 30)) {
        mistake(s, 'Never loosen a tourniquet. It stays on until hospital staff remove it.');
        return true;
      }
      continue;
    }
    if (q.phase === 'placed' && near(p, strapHandle(s, q), 34)) {
      s.held = { kind: 'strap', i };
      return true;
    }
    if (q.phase !== 'placed' && near(p, windlassAt(s, q), 46)) {
      if (c.improvised && !s.stickOn) {
        info(s, 'Put the stick on the knot first: it is your windlass');
        return true;
      }
      s.held = { kind: 'windlass', i, last: Math.atan2(p.y - windlassAt(s, q).y, p.x - windlassAt(s, q).x) };
      q.phase = 'twisting';
      return true;
    }
    if (q.phase === 'placed' && near(p, windlassAt(s, q), 40)) {
      info(s, s.cfg.improvised ? 'Tie it tight first: pull the tails down' : 'Pull the strap tight first: no slack');
      return true;
    }
  }
  if (c.kind === 'impaled' && near(p, { x: c.wound, y: LIMB_Y - 40 }, 30)) {
    s.held = { kind: 'shard' };
    return true;
  }
  // the wound: pressing
  if (near(p, woundPt(s), 46)) {
    if (!s.gloves && !s.noGloveWarned) {
      s.noGloveWarned = true;
      mistake(s, 'Gloves first. Protect yourself from blood.');
      return true;
    }
    if (!s.exposed) {
      info(s, 'Cut the clothing away first so you can see the wound');
      return true;
    }
    if (c.kind === 'impaled') {
      mistake(s, 'Do not press on the shard. It drives it deeper. Pad around it.');
      return true;
    }
    if (s.gauze > 0 || s.pack >= 1) {
      s.held = { kind: 'stack', x0: p.x, y0: p.y };
      return true;
    }
    info(s, c.kind === 'groin' ? 'Pack gauze into the wound first' : 'Put gauze on the wound first, then press');
    return true;
  }
  return false;
}

function grabNose(s: Sim, p: Pt): boolean {
  if (near(p, noseSoft(s), 26)) {
    if (s.lean < 0.4) {
      info(s, 'Lean him forward first');
      return true;
    }
    s.held = { kind: 'pinch' };
    sfx(s, 'tap', 0.6);
    return true;
  }
  if (near(p, noseBone(s), 22)) {
    mistake(s, 'That is the bony bridge. Pinch the soft part, just below it.');
    return true;
  }
  const head = rotAbout({ x: 200, y: 280 }, NECK, headRot(s));
  if (near(p, head, 96)) {
    s.held = { kind: 'head', x0: p.x, l0: s.lean };
    return true;
  }
  return false;
}

export function drag(s: Sim, p: Pt) {
  const h = s.held;
  if (!h) return;
  s.hp = { ...p };
  const c = s.cfg;
  if (h.kind === 'item') {
    const it = s.items.find((x) => x.id === h.id);
    if (it) {
      it.x = p.x;
      it.y = p.y;
    }
    if (h.id === 'shears' && !s.exposed && onLimb(s, p, 6)) {
      const cutTo = Math.max(0, 420 - p.x);
      if (cutTo > s.cut + 2) {
        s.cut = cutTo;
        if (Math.floor(s.cut / 30) !== Math.floor((s.cut - 3) / 30)) sfx(s, 'snap', 0.35);
      }
      if (420 - s.cut < c.wound - 20) {
        s.exposed = true;
        sfx(s, 'whoosh', 0.6);
        good(s, 'Wound exposed: now you can see what you are dealing with');
        if (s.step === 'expose') nextStep(s);
      }
    }
    s.tqGhost = (h.id === 'tq' || h.id === 'cloth') && onLimb(s, p, 30) ? p.x : null;
    return;
  }
  if (h.kind === 'stack') {
    if (Math.hypot(p.x - h.x0, p.y - h.y0) > 46) {
      s.held = null;
      s.pressure = 0;
      mistake(s, 'Never peel off soaked gauze: it rips out the clot. Stack fresh gauze on top.');
    }
    return;
  }
  if (h.kind === 'strap') {
    const q = s.tqs[h.i];
    const base = LIMB_Y + limbW(c.limb, q.x) / 2 + 26;
    const before = q.tension;
    q.tension = Math.max(q.tension, Math.max(0, Math.min(1, (p.y - base) / 110)));
    if (Math.floor(before * 5) !== Math.floor(q.tension * 5)) sfx(s, 'ratchet', 0.5);
    return;
  }
  if (h.kind === 'windlass') {
    const q = s.tqs[h.i];
    const w = windlassAt(s, q);
    if (Math.hypot(p.x - w.x, p.y - w.y) < 10) return;
    const a = Math.atan2(p.y - w.y, p.x - w.x);
    let da = a - h.last;
    if (da > Math.PI) da -= Math.PI * 2;
    if (da < -Math.PI) da += Math.PI * 2;
    h.last = a;
    const before = q.ang;
    q.ang = Math.max(0, Math.min(MAX_ANG, q.ang + da));
    if (Math.floor(before / (Math.PI / 3)) !== Math.floor(q.ang / (Math.PI / 3))) sfx(s, 'creak', 0.5);
    if (da < -0.05 && q.ang > 0.2 && Math.floor(before / Math.PI) !== Math.floor(q.ang / Math.PI)) info(s, 'Tighten, do not loosen. Keep turning the other way');
    if (q.ang >= MAX_ANG - 0.01 && before < MAX_ANG - 0.01) {
      if (totalPressure(s) < c.need) info(s, c.second && s.tqs.length === 1 ? '3 turns, still bleeding: lock it and add a second above' : 'Maxed out. Lock it in the clip');
    }
    s.pain = Math.max(s.pain, Math.min(1, totalPressure(s) / c.need));
    return;
  }
  if (h.kind === 'shard') {
    if (p.y < LIMB_Y - 80) {
      s.held = null;
      mistake(s, 'Never pull an impaled object out. It is plugging the wound.');
    }
    return;
  }
  if (h.kind === 'head') {
    const l = h.l0 + (p.x - h.x0) / 140;
    s.lean = Math.max(-0.6, Math.min(1, l));
    if (s.lean < -0.25) {
      s.held = null;
      s.lean = 0;
      mistake(s, 'Never tip the head back. Blood runs down the throat and can make him vomit.');
    }
  }
}

function returnItem(s: Sim, id: ItemId) {
  const it = s.items.find((x) => x.id === id);
  if (it) {
    it.x = it.home.x;
    it.y = it.home.y;
  }
}

function hhmm() {
  const d = new Date();
  const h = d.getHours() % 12 || 12;
  return `${h}:${String(d.getMinutes()).padStart(2, '0')}${d.getHours() < 12 ? 'AM' : 'PM'}`;
}

export function release(s: Sim) {
  const h = s.held;
  s.held = null;
  s.tqGhost = null;
  if (!h) return;
  const c = s.cfg;
  if (h.kind === 'item') {
    const it = s.items.find((x) => x.id === h.id);
    if (!it) return;
    dropItem(s, it);
    if (!it.used) returnItem(s, it.id);
    return;
  }
  if (h.kind === 'stack') {
    if (s.pressure > 0.3 && !s.stopped) {
      if (s.holdT > 0.8) info(s, c.kind === 'arterial' ? 'Pressure off: it is pumping again' : 'You let go: bleeding restarts. Hold it, no peeking');
      s.holdT = 0;
    }
    s.pressure = 0;
    return;
  }
  if (h.kind === 'strap') {
    const q = s.tqs[h.i];
    if (q.tension >= 0.75) {
      q.phase = 'strapped';
      sfx(s, 'snap', 0.7);
      good(s, c.improvised ? 'Knot tied tight' : 'Strap pulled tight and stuck down');
    } else info(s, 'Tighter: pull all the slack out');
    return;
  }
  if (h.kind === 'windlass') {
    const q = s.tqs[h.i];
    const k = Math.round(q.ang / Math.PI);
    const off = Math.abs(q.ang - k * Math.PI);
    if (off < 0.5 && k > 0) {
      q.ang = k * Math.PI;
      q.seated = q.ang;
      const stopped = totalPressure(s) >= c.need;
      const maxed = q.ang >= MAX_ANG - 0.01;
      if (stopped || (maxed && c.second && s.tqs.length === 1)) {
        q.phase = 'locked';
        sfx(s, 'clunk', 0.9);
        if (stopped) {
          good(s, c.improvised ? 'Stick tied down. Bleeding stopped' : 'Windlass locked in the clip. Bleeding stopped');
          if (s.step === 'control') nextStep(s);
        } else info(s, 'Locked, still bleeding: second tourniquet just above it');
      } else {
        info(s, maxed ? 'Still bleeding at full twist' : 'Still bleeding: keep twisting until it STOPS');
      }
    } else {
      q.ang = q.seated;
      sfx(s, 'creak', 0.6);
      info(s, c.improvised ? 'It unwinds unless you tie the stick down. Stop with it level' : 'It unwinds unless it sits in the clip. Stop with the rod level');
    }
    return;
  }
  if (h.kind === 'pinch') {
    if (s.step === 'pinch' && s.pinchT < 10) {
      if (s.pinchT > 0.6) info(s, 'You peeked: it starts again. Hold 10 full minutes');
      s.pinchT = 0;
    }
    return;
  }
  if (h.kind === 'head') {
    if (s.lean >= 0.4) {
      if (s.step === 'lean') {
        good(s, 'Leaning forward: blood drains out, not down his throat');
        nextStep(s);
      }
    } else s.lean = Math.max(0, s.lean);
  }
}

function dropItem(s: Sim, it: KitItem) {
  const c = s.cfg;
  const p = { x: it.x, y: it.y };
  const onW = near(p, woundPt(s), 56);
  const limb = onLimb(s, p, 24);
  if (!limb && !onW && it.id !== 'marker') return;
  if (it.id !== 'shears' && it.id !== 'marker' && !s.gloves && !s.noGloveWarned) {
    s.noGloveWarned = true;
    mistake(s, 'Gloves first. Protect yourself from blood.');
    return;
  }
  switch (it.id) {
    case 'shears':
      return;
    case 'gauze': {
      if (!onW) return;
      if (!s.exposed) return info(s, 'Expose the wound first');
      if (c.kind === 'impaled') return mistake(s, 'Gauze on top would press the shard in. Pad around it instead.');
      if (c.kind === 'groin' && s.step === 'pack') {
        s.pack = Math.min(1, s.pack + 0.25);
        sfx(s, 'drop', 0.6);
        if (s.pack >= 1) {
          good(s, 'Packed full. Now press hard with both hands');
          nextStep(s);
        } else info(s, 'Keep packing: fill the wound right down to the bleeding');
        return;
      }
      s.gauze++;
      s.sat = 0;
      sfx(s, 'drop', 0.6);
      if (s.gauze === 1) info(s, 'Now press and HOLD on it');
      else good(s, 'Fresh layer on top. Keep pressing');
      return;
    }
    case 'tq':
    case 'cloth': {
      if (c.kind === 'minor') return mistake(s, 'Overkill. A tourniquet is for life-threatening bleeding. Pressure will stop this.');
      if (c.kind === 'groin') return mistake(s, 'A tourniquet cannot go on the groin. Pack the wound and press.');
      if (!s.exposed) return info(s, 'Expose the wound first so you can measure from it');
      if (s.tqs.length >= (c.second ? 2 : 1)) return info(s, 'Already on');
      if (s.tqs.length === 1 && s.tqs[0].phase !== 'locked') return info(s, 'Finish and lock the first one');
      const why = tqProblem(s, p.x);
      if (why) return mistake(s, why);
      s.tqs.push({ x: p.x, phase: 'placed', tension: 0, ang: 0, seated: 0 });
      if (!c.second || s.tqs.length === 2) it.used = true;
      sfx(s, 'drop', 0.8);
      good(s, `${inchesAbove(s, p.x).toFixed(1)} in above the wound. Now ${c.improvised ? 'tie it' : 'pull the strap'} tight`);
      return;
    }
    case 'stick': {
      const q = s.tqs[0];
      if (!q) return info(s, 'Wrap the cloth band on first');
      if (q.phase === 'placed') return info(s, 'Tie the band first');
      if (Math.abs(p.x - q.x) < 40) {
        s.stickOn = true;
        it.used = true;
        sfx(s, 'drop', 0.7);
        good(s, 'Stick on the knot. Twist it');
      }
      return;
    }
    case 'cord':
      return mistake(s, 'Too thin. A cord or shoelace cuts in and will not squeeze the artery shut. Use a wide band.');
    case 'marker': {
      const q = s.tqs[0];
      if (!q || q.phase !== 'locked' || s.step !== 'time') {
        if (q && near(p, timeTag(s, q), 50)) info(s, 'Stop the bleeding first');
        return;
      }
      if (near(p, timeTag(s, q), 46) || near(p, { x: q.x, y: LIMB_Y }, 40)) {
        s.timed = hhmm();
        it.used = true;
        sfx(s, 'tap', 0.8);
        good(s, `Time written: ${s.timed}. Never loosen it`);
        nextStep(s);
      }
      return;
    }
    case 'water': {
      if (s.step === 'pressure') return info(s, 'Stop the bleeding first, then rinse');
      return;
    }
    case 'bandage': {
      if (!onW && !limb) return;
      if (c.kind === 'impaled') {
        if (!(s.pads[0] && s.pads[1])) return mistake(s, 'Pads on both sides first, or the bandage pushes on the shard.');
        s.covered = true;
        it.used = true;
        sfx(s, 'drop', 0.7);
        good(s, 'Bandaged over the pads, shard untouched');
        nextStep(s);
        return;
      }
      if (s.step === 'pressure') return info(s, 'Stop the bleeding first');
      if (s.step === 'rinse') return info(s, 'Rinse it first');
      if (s.step === 'cover') {
        s.covered = true;
        it.used = true;
        sfx(s, 'drop', 0.7);
        good(s, 'Clean bandage on');
        nextStep(s);
      }
      return;
    }
    case 'roll': {
      if (c.kind !== 'impaled') return;
      const side = p.x < c.wound ? 0 : 1;
      if (Math.abs(p.x - c.wound) < 10 && Math.abs(p.y - LIMB_Y) < 40) return mistake(s, 'Not on top of the shard. One pad each side of it.');
      if (s.pads[side]) {
        if (!s.pads[1 - side]) info(s, 'Other side too');
        return;
      }
      s.pads[side] = true;
      sfx(s, 'drop', 0.7);
      if (s.pads[0] && s.pads[1]) {
        good(s, 'Padded both sides: pressure without touching the shard');
        it.used = true;
        nextStep(s);
      } else good(s, 'One side padded. Now the other side');
      return;
    }
    default:
      return;
  }
}

export function bleedFactor(s: Sim) {
  const c = s.cfg;
  if (s.step === 'won' || s.stopped) return 0;
  let f = 1;
  if (c.kind === 'nose') {
    if (s.held?.kind === 'pinch') return 0.05;
    return s.lean >= 0.4 ? 1 : 1.2;
  }
  if (c.kind === 'impaled') return s.pads[0] && s.pads[1] ? (s.covered ? 0 : 0.25) : 1;
  if (s.pressure > 0) {
    const eff = c.kind === 'arterial' ? 0.55 : 1;
    f *= 1 - eff * s.pressure * (s.sat >= 1 ? 0.5 : 1);
  }
  if (c.kind === 'groin') f *= 1 - 0.35 * s.pack;
  if (s.tqs.length) {
    const p = totalPressure(s);
    if (p >= c.need) return 0;
    f *= 1 - 0.7 * (p / c.need);
  }
  return Math.max(0, f);
}

export function tickSim(s: Sim, dt: number, playing: boolean) {
  s.t += dt;
  s.pain = Math.max(0, s.pain - dt * 0.3);
  s.pressInfo = Math.max(0, s.pressInfo - dt);
  if (!playing) return;
  const c = s.cfg;
  // pressure ramps while holding the stack
  if (s.held?.kind === 'stack') {
    s.pressure = Math.min(1, s.pressure + dt * 2.5);
    s.holdT += dt;
    if (c.kind === 'arterial' && s.holdT > 3 && s.pressInfo <= 0 && s.tqs.length === 0) {
      s.pressInfo = 4;
      info(s, 'Bright red and still pumping through. Tourniquet NOW');
    }
    const holdNeed = c.kind === 'groin' ? 3 : 5;
    if ((c.kind === 'minor' || c.kind === 'groin') && s.step === 'pressure' && s.holdT >= holdNeed && s.sat < 1) {
      s.stopped = true;
      s.held = null;
      s.pressure = 0;
      sfx(s, 'correct', 0.7);
      good(s, `${holdNeed} minutes of pressure: bleeding has stopped`);
      nextStep(s);
    }
  }
  if (s.held?.kind === 'pinch' && s.step === 'pinch') {
    s.pinchT += dt;
    if (s.pinchT >= 10) {
      s.held = null;
      s.stopped = true;
      sfx(s, 'correct', 0.7);
      good(s, '10 minutes: the bleeding has stopped');
      nextStep(s);
    }
  }
  if (s.held?.kind === 'item' && s.held.id === 'water' && s.step === 'rinse') {
    const it = s.items.find((x) => x.id === 'water');
    if (it && near(it, { x: c.wound, y: LIMB_Y - 60 }, 60)) {
      s.rinse = Math.min(1, s.rinse + dt / 2.2);
      if (s.rinse >= 1) {
        good(s, 'Rinsed clean with running water');
        s.held = null;
        returnItem(s, 'water');
        nextStep(s);
      }
    }
  }
  const f = bleedFactor(s);
  s.flow = f;
  if (s.gauze > 0 && f > 0) {
    s.sat = Math.min(1, s.sat + f * c.rate * dt * (c.kind === 'minor' ? 25 : 5));
    if (s.sat >= 1 && s.peekWarned <= 0) {
      s.peekWarned = 1;
      info(s, 'Soaked through. Add more gauze ON TOP');
    }
  }
  if (s.sat < 1) s.peekWarned = 0;
  s.lost = Math.min(1, s.lost + c.rate * f * dt);
  if (s.lost >= 1 && !s.dead) {
    s.dead = true;
    s.ev.push({ type: 'fail', text: c.kind === 'arterial' ? 'He bled out. Life-threatening limb bleed: tourniquet early, tight, until it stops.' : 'Too much blood lost. Control the bleeding faster.' });
  }
}

export const STEP_COPY: Record<StepId, { title: string; hint: string }> = {
  gloves: { title: 'Protect yourself', hint: 'Tap the gloves to put them on' },
  expose: { title: 'Expose the wound', hint: 'Drag the shears along the clothing to cut it away' },
  control: { title: 'Stop the bleeding', hint: 'Pumping blood? Tourniquet 2-3 in above the wound' },
  time: { title: 'Note the time', hint: 'Drag the marker to the time tag' },
  pressure: { title: 'Direct pressure', hint: 'Gauze on the wound, then press and hold' },
  rinse: { title: 'Rinse', hint: 'Hold the water over the cut to rinse it' },
  cover: { title: 'Cover', hint: 'Drag a clean bandage on' },
  pad: { title: 'Pad around it', hint: 'Rolled gauze on BOTH sides of the shard' },
  pack: { title: 'Pack the wound', hint: 'Drag gauze into the wound until it is full' },
  lean: { title: 'Lean forward', hint: 'Drag his head forward' },
  pinch: { title: 'Pinch and hold', hint: 'Press and hold the soft part of the nose' },
  won: { title: 'Bleeding controlled', hint: '' },
};

export function liveHint(s: Sim) {
  const base = STEP_COPY[s.step].hint;
  if (s.step === 'control') {
    const q = s.tqs[s.tqs.length - 1];
    if (!q) return s.cfg.improvised ? 'No tourniquet: wide cloth band 2-3 in above' : base;
    if (q.phase === 'placed') return s.cfg.improvised ? 'Drag the tails down to tie it tight' : 'Drag the red strap tab down: pull it tight';
    if (s.cfg.improvised && !s.stickOn) return 'Drag the stick onto the knot';
    if (s.cfg.second && s.tqs.length === 1 && q.phase === 'locked') return 'Second tourniquet just above the first';
    return 'Twist the rod in circles until bleeding STOPS';
  }
  if (s.step === 'pressure' && s.gauze > 0) return s.sat >= 1 ? 'Soaked: drag more gauze on top' : 'Press and hold on the gauze. No peeking';
  return base;
}
