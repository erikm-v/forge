/**
 * Tread & Brakes: pure simulation (no React). Inspect four wheels, set pressures,
 * tag tread / wear / pads, then rotate the tires in the right pattern.
 */
import { BASE_CAR, type CarSpec, type TreadVariant, type WheelId, type WheelSpec } from './variants';

export const VBW = 400;
export const VBH = 640;
export const WHEELS: WheelId[] = ['FL', 'FR', 'RL', 'RR'];
export const WNAME: Record<WheelId, string> = { FL: 'front left', FR: 'front right', RL: 'rear left', RR: 'rear right' };

export type Stage = 'tires' | 'brakes' | 'rotate' | 'won';
export type TreadTag = 'keep' | 'soon' | 'now';
export type Sticker = 'align' | 'shocks';
export type PadTag = 'padsOk' | 'pads';
export type TagId = TreadTag | Sticker | PadTag | 'rotor';
export type ToolId = 'gauge' | 'penny' | 'quarter' | 'inflator';

/* ---------------------------------------------------------------- layout */
export const BAND = { x: 72, y: 214, w: 216, h: 262 };
/** groove centre x (outer shoulder groove first) */
export const GROOVES = [BAND.x + 34, BAND.x + 84, BAND.x + 132, BAND.x + 182];
export const GROOVE_W = 13;
export const VALVE = { x: 372, y: 456 };
export const DIAL = { x: 342, y: 262, r: 40 };
export const AIR_UP = { x: 302, y: 312, w: 80, h: 30 };
export const AIR_DN = { x: 302, y: 348, w: 80, h: 30 };
export const RIM = { x: 150, y: 352, r: 118 };
export const CALIPER = { x: RIM.x + RIM.r * 0.64, y: RIM.y };
export const CALIPER_A = 0;
export const NEXT_BTN = { x: 282, y: 548, w: 110, h: 40 };
export const TEST_BTN = { x: 248, y: 74, w: 144, h: 36 };
export const OVER = { x: 150, y: 60 };
export const WPOS: Record<WheelId, { x: number; y: number }> = { FL: { x: 104, y: 32 }, FR: { x: 196, y: 32 }, RL: { x: 104, y: 92 }, RR: { x: 196, y: 92 } };
export const SLOTS: Record<WheelId, { x: number; y: number }> = { FL: { x: 104, y: 218 }, FR: { x: 288, y: 218 }, RL: { x: 104, y: 410 }, RR: { x: 288, y: 410 } };

export type ToolState = { id: ToolId; x: number; y: number; home: { x: number; y: number }; groove: number | null; anim: number };
export type WheelState = {
  spec: WheelSpec;
  measured: boolean[];
  psi: number;
  tread: TreadTag | null;
  stickers: Sticker[];
  padSeen: boolean;
  pad: PadTag | null;
  rotor: boolean;
  rimA: number;
};
export type Chip = { id: TagId; label: string; x: number; y: number; w: number; h: number; color: string };

export type Out = { type: 'sfx'; name: 'pickup' | 'drop' | 'tap' | 'correct' | 'wrong' | 'whoosh' | 'creak' | 'crank' | 'clunk' | 'ratchet'; vol?: number } | { type: 'mistake' | 'fail' | 'good' | 'info'; text: string };

export type Held =
  | { k: 'tool'; id: ToolId; dx: number; dy: number }
  | { k: 'chip'; id: TagId; x: number; y: number }
  | { k: 'rim'; last: number }
  | { k: 'air'; dir: 1 | -1 }
  | { k: 'token'; slot: WheelId; x: number; y: number }
  | null;

export type Sim = {
  t: number;
  car: CarSpec;
  stage: Stage;
  sel: WheelId;
  w: Record<WheelId, WheelState>;
  tools: ToolState[];
  inflatorOn: boolean;
  held: Held;
  air: 0 | 1 | -1;
  /** rotate stage: which original tire sits in each slot */
  slots: Record<WheelId, WheelId>;
  mistakes: number;
  maxMistakes?: number;
  out: Out[];
  failed: string | null;
  torch: { x: number; y: number };
  listen: number;
  listened: boolean;
  timeLeft: number;
  v?: TreadVariant;
  airTick: number;
};

const sticker = (car: CarSpec, id: WheelId) => (id[0] === 'F' ? car.sticker.front : car.sticker.rear);

export function freshSim(v?: TreadVariant): Sim {
  const car = v?.car ?? BASE_CAR;
  const w = {} as Record<WheelId, WheelState>;
  for (const id of WHEELS) {
    const spec = car.wheels[id];
    w[id] = { spec, measured: [false, false, false, false], psi: spec.psi, tread: null, stickers: [], padSeen: false, pad: null, rotor: false, rimA: 0 };
  }
  const tools: ToolState[] = v?.coins
    ? [
        { id: 'penny', x: 340, y: 150, home: { x: 340, y: 150 }, groove: null, anim: 0 },
        { id: 'quarter', x: 340, y: 196, home: { x: 340, y: 196 }, groove: null, anim: 0 },
        { id: 'inflator', x: 346, y: 344, home: { x: 346, y: 344 }, groove: null, anim: 0 },
      ]
    : [
        { id: 'gauge', x: 340, y: 168, home: { x: 340, y: 168 }, groove: null, anim: 0 },
        { id: 'inflator', x: 346, y: 344, home: { x: 346, y: 344 }, groove: null, anim: 0 },
      ];
  return {
    t: 0,
    car,
    stage: 'tires',
    sel: 'FL',
    w,
    tools,
    inflatorOn: false,
    held: null,
    air: 0,
    slots: { FL: 'FL', FR: 'FR', RL: 'RL', RR: 'RR' },
    mistakes: 0,
    maxMistakes: v?.maxMistakes,
    out: [],
    failed: null,
    torch: { x: 180, y: 330 },
    listen: 0,
    listened: false,
    timeLeft: v?.timeLimit ?? 0,
    v,
    airTick: 0,
  };
}

/* ---------------------------------------------------------------- truths */
export const minDepth = (sp: WheelSpec) => Math.min(...sp.g);
export function treadVerdict(sp: WheelSpec): TreadTag {
  const m = minDepth(sp);
  return m <= 2 ? 'now' : m <= 4 ? 'soon' : 'keep';
}
export const stickerNeeded = (sp: WheelSpec): Sticker | null => (sp.cause === 'align' ? 'align' : sp.cause === 'cup' ? 'shocks' : null);
export const padVerdict = (sp: WheelSpec): PadTag => (sp.pad <= 3 ? 'pads' : 'padsOk');
export function noise(s: Sim): { kind: 'grind' | 'squeal' | 'scrape' | 'none'; axle: 'F' | 'R' } {
  const ws = WHEELS.map((id) => ({ id, p: s.car.wheels[id].pad }));
  const g = ws.find((x) => x.p <= 1);
  if (g) return { kind: 'grind', axle: g.id[0] as 'F' | 'R' };
  const q = ws.find((x) => x.p <= 3);
  if (q) return { kind: 'squeal', axle: q.id[0] as 'F' | 'R' };
  if (s.v?.rustScrape) return { kind: 'scrape', axle: 'F' };
  return { kind: 'none', axle: 'F' };
}

const sfx = (s: Sim, name: Extract<Out, { type: 'sfx' }>['name'], vol = 1) => s.out.push({ type: 'sfx', name, vol });
const say = (s: Sim, type: 'good' | 'info', text: string) => s.out.push({ type, text });

export function mistake(s: Sim, text: string) {
  if (s.failed || s.stage === 'won') return;
  s.mistakes++;
  sfx(s, 'wrong');
  if (s.maxMistakes !== undefined && s.mistakes > s.maxMistakes) {
    fail(s, `${text} One strike and you're out.`);
    return;
  }
  s.out.push({ type: 'mistake', text });
}
export function fail(s: Sim, text: string) {
  if (s.failed) return;
  s.failed = text;
  s.out.push({ type: 'fail', text });
}

/* ---------------------------------------------------------------- chips per stage */
const CH = 36;
export function chips(s: Sim): Chip[] {
  if (s.stage === 'tires')
    return [
      { id: 'keep', label: 'KEEP', x: 8, y: 500, w: 112, h: CH, color: '#7BC62D' },
      { id: 'soon', label: 'REPLACE SOON', x: 126, y: 500, w: 136, h: CH, color: '#FFB020' },
      { id: 'now', label: 'REPLACE NOW', x: 268, y: 500, w: 124, h: CH, color: '#F0524F' },
      { id: 'align', label: 'ALIGNMENT', x: 8, y: 550, w: 128, h: CH, color: '#3A9EE8' },
      { id: 'shocks', label: 'SHOCKS/STRUTS', x: 142, y: 550, w: 134, h: CH, color: '#B07CFF' },
    ];
  if (s.stage === 'brakes')
    return [
      { id: 'padsOk', label: 'PADS OK', x: 8, y: 500, w: 124, h: CH, color: '#7BC62D' },
      { id: 'pads', label: 'NEW PADS', x: 138, y: 500, w: 124, h: CH, color: '#F0524F' },
      { id: 'rotor', label: 'ROTORS', x: 268, y: 500, w: 124, h: CH, color: '#FFB020' },
    ];
  return [];
}

/* ---------------------------------------------------------------- per-wheel checks */
export function treadIssues(s: Sim, id: WheelId): { text: string; bad: boolean } | null {
  const w = s.w[id];
  const m = w.measured;
  if (!(m[0] && m[3] && (m[1] || m[2]))) return { text: `Measure the ${WNAME[id]}: outer, center and inner grooves.`, bad: false };
  const target = sticker(s.car, id);
  if (Math.abs(w.psi - target) > 1) return { text: `The ${WNAME[id]} is at ${Math.round(w.psi)} psi. Set it to the door sticker: ${target}.`, bad: true };
  if (!w.tread) return { text: `Tag the ${WNAME[id]} tread: keep or replace?`, bad: false };
  const need = stickerNeeded(w.spec);
  if (need && !w.stickers.includes(need))
    return { text: need === 'align' ? `The ${WNAME[id]} is worn on one edge only: that is alignment.` : `Scalloped patches on the ${WNAME[id]}: worn shocks/struts.`, bad: true };
  return null;
}

export function brakeIssues(s: Sim, id: WheelId): { text: string; bad: boolean } | null {
  const w = s.w[id];
  if (!w.padSeen) return { text: `Check the ${WNAME[id]} pad: spin a gap to the caliper.`, bad: false };
  if (!w.pad) return { text: `Tag the ${WNAME[id]} pad.`, bad: false };
  if (w.spec.scored && !w.rotor) return { text: `The ${WNAME[id]} rotor is scored from metal-on-metal. It needs new rotors too.`, bad: true };
  return null;
}

const done = (s: Sim, id: WheelId) => (s.stage === 'brakes' ? !brakeIssues(s, id) : !treadIssues(s, id));

export function nextLabel(s: Sim) {
  if (s.stage === 'rotate') return 'CHECK';
  const all = WHEELS.every((id) => done(s, id));
  if (all) return s.stage === 'tires' ? 'BRAKES ▶' : 'ROTATE ▶';
  return 'NEXT WHEEL';
}

/* ---------------------------------------------------------------- actions */
export function selectWheel(s: Sim, id: WheelId) {
  if (s.sel === id) return;
  s.sel = id;
  for (const tl of s.tools) {
    tl.x = tl.home.x;
    tl.y = tl.home.y;
    tl.groove = null;
  }
  s.inflatorOn = false;
  s.air = 0;
  sfx(s, 'tap', 0.6);
}

export function pressNext(s: Sim) {
  if (s.stage === 'rotate') return checkRotation(s);
  const issue = s.stage === 'tires' ? treadIssues(s, s.sel) : brakeIssues(s, s.sel);
  if (issue) {
    if (issue.bad) mistake(s, issue.text);
    else say(s, 'info', issue.text);
    return;
  }
  const todo = WHEELS.find((id) => !done(s, id));
  if (todo) {
    selectWheel(s, todo);
    return;
  }
  if (s.stage === 'tires') {
    s.stage = 'brakes';
    s.sel = 'FL';
    for (const tl of s.tools) {
      tl.x = tl.home.x;
      tl.y = tl.home.y;
      tl.groove = null;
    }
    s.inflatorOn = false;
    say(s, 'good', 'Tires done. Now the brakes: look through the spokes.');
  } else {
    s.stage = 'rotate';
    say(s, 'good', `Worn parts replaced. Now rotate: this car is ${s.car.drive}${s.car.directional ? ' with directional tires' : s.car.sizes ? ' with staggered sizes' : ''}.`);
  }
  sfx(s, 'correct', 0.7);
}

export function applyChip(s: Sim, id: TagId) {
  const w = s.w[s.sel];
  if (s.stage === 'tires') {
    const m = w.measured;
    if (id === 'keep' || id === 'soon' || id === 'now') {
      if (!(m[0] && m[3] && (m[1] || m[2]))) {
        say(s, 'info', 'Measure outer, center and inner first. Wear is rarely even.');
        return;
      }
      const right = treadVerdict(w.spec);
      if (id !== right) {
        const md = minDepth(w.spec);
        mistake(
          s,
          right === 'now'
            ? `Lowest groove is ${md}/32": at or under the 2/32" legal minimum. Replace now.`
            : right === 'soon'
              ? `Lowest groove is ${md}/32": wet grip is fading by 4/32". Replace soon.`
              : `Lowest groove is ${md}/32": plenty left. Keep it.`,
        );
        return;
      }
      w.tread = id;
      sfx(s, 'drop');
      say(s, 'good', id === 'now' ? 'Bald: illegal under 2/32". New tire.' : id === 'soon' ? 'Near 4/32": budget for new tires.' : 'Good tread.');
      return;
    }
    if (id === 'align' || id === 'shocks') {
      const need = stickerNeeded(w.spec);
      if (!(m[0] && m[3] && (m[1] || m[2]))) {
        say(s, 'info', 'Measure across the tread first to see the wear pattern.');
        return;
      }
      if (need !== id) {
        const c = w.spec.cause;
        mistake(
          s,
          c === 'over'
            ? 'Center worn, edges fine = overinflated. Fix the pressure, not the alignment.'
            : c === 'under'
              ? 'Both edges worn = underinflated. Fix the pressure.'
              : c === 'align'
                ? 'One edge worn = alignment, not shocks.'
                : c === 'cup'
                  ? 'Scalloped patches = shocks/struts, not alignment.'
                  : 'Wear is even across the tread. No sticker needed.',
        );
        return;
      }
      if (!w.stickers.includes(id)) w.stickers.push(id);
      sfx(s, 'drop');
      say(s, 'good', id === 'align' ? 'Right: one-edge wear. Alignment.' : 'Right: cupping. Worn shocks/struts.');
    }
    return;
  }
  if (s.stage === 'brakes') {
    if (!w.padSeen) {
      say(s, 'info', 'Look at the pad first: spin a gap in the spokes to the caliper.');
      return;
    }
    if (id === 'padsOk' || id === 'pads') {
      const right = padVerdict(w.spec);
      if (id !== right) {
        mistake(s, right === 'pads' ? `Only ${w.spec.pad} mm of pad left. Replace at about 3 mm.` : `${w.spec.pad} mm of pad: still good (replace near 3 mm).`);
        return;
      }
      w.pad = id;
      sfx(s, 'drop');
      say(s, 'good', id === 'pads' ? (w.spec.pad <= 1 ? 'Metal on metal. Do not drive it.' : 'Thin pads: replace.') : 'Pads fine.');
      return;
    }
    if (id === 'rotor') {
      if (!w.spec.scored) {
        mistake(s, 'This rotor is smooth. Rotors are for scoring or grooves from metal-on-metal.');
        return;
      }
      w.rotor = true;
      sfx(s, 'drop');
      say(s, 'good', 'Scored rotor: replace with the pads.');
    }
  }
}

/** Place a gauge / coin into groove k of the selected tire. */
export function seatTool(s: Sim, tl: ToolState, k: number) {
  tl.groove = k;
  tl.x = GROOVES[k];
  tl.y = BAND.y + BAND.h * 0.42;
  tl.anim = 0;
  s.w[s.sel].measured[k] = true;
  sfx(s, 'clunk', 0.6);
}

export function grooveAt(p: { x: number; y: number }) {
  if (p.y < BAND.y - 20 || p.y > BAND.y + BAND.h + 10) return -1;
  for (let k = 0; k < 4; k++) if (Math.abs(p.x - GROOVES[k]) < 18) return k;
  return -1;
}

export function rimGapAligned(s: Sim) {
  const a = (((s.w[s.sel].rimA + 36) % 72) + 72) % 72;
  const off = Math.min(Math.abs(a - 0), Math.abs(a - 72));
  return off < 13;
}

export function tickSim(s: Sim, dt: number) {
  if (s.failed || s.stage === 'won') return;
  s.t += dt;
  if (s.v?.timeLimit) {
    s.timeLeft = Math.max(0, s.timeLeft - dt);
    if (s.timeLeft <= 0) fail(s, 'Out of time. The seller sold it to someone else.');
  }
  s.listen = Math.max(0, s.listen - dt);
  for (const tl of s.tools) tl.anim = Math.min(1, tl.anim + dt * 1.6);
  if (s.stage === 'tires' && s.inflatorOn && s.air !== 0) {
    const w = s.w[s.sel];
    w.psi = Math.max(0, Math.min(60, w.psi + s.air * 2.6 * dt));
    s.airTick += dt;
    if (s.airTick > 0.22) {
      s.airTick = 0;
      sfx(s, s.air > 0 ? 'ratchet' : 'whoosh', 0.25);
    }
    if (w.psi >= 48 && s.air > 0) {
      s.air = 0;
      mistake(s, 'The sidewall number is the tire\'s MAX, not the target. Use the door sticker.');
    }
  }
  if (s.stage === 'brakes') {
    const w = s.w[s.sel];
    const lit = !s.v?.dark || Math.hypot(s.torch.x - CALIPER.x, s.torch.y - CALIPER.y) < 80;
    if (!w.padSeen && rimGapAligned(s) && lit) {
      w.padSeen = true;
      sfx(s, 'tap', 0.6);
    }
  }
}

export function startListen(s: Sim) {
  if (s.listen > 0) return;
  s.listen = 3.2;
  s.listened = true;
  const n = noise(s);
  if (n.kind === 'grind') sfx(s, 'crank', 0.8);
  else if (n.kind === 'squeal') sfx(s, 'creak', 0.8);
  else if (n.kind === 'scrape') sfx(s, 'whoosh', 0.5);
}

/* ---------------------------------------------------------------- rotation */
type Pattern = Record<WheelId, WheelId>;
const P: Record<string, Pattern> = {
  fwdCross: { FL: 'RR', FR: 'RL', RL: 'FL', RR: 'FR' },
  rwdCross: { FL: 'RL', FR: 'RR', RL: 'FR', RR: 'FL' },
  x: { FL: 'RR', FR: 'RL', RL: 'FR', RR: 'FL' },
  frontBack: { FL: 'RL', FR: 'RR', RL: 'FL', RR: 'FR' },
  sideSide: { FL: 'FR', FR: 'FL', RL: 'RR', RR: 'RL' },
};
const same = (a: Pattern, b: Pattern) => WHEELS.every((k) => a[k] === b[k]);
export function acceptedPatterns(car: CarSpec): string[] {
  if (car.directional) return ['frontBack'];
  if (car.sizes) return ['sideSide'];
  return car.drive === 'FWD' ? ['fwdCross', 'x'] : ['rwdCross', 'x'];
}
export const patternOf = (name: string) => P[name];

export function swapSlots(s: Sim, a: WheelId, b: WheelId) {
  if (a === b) return;
  const t = s.slots[a];
  s.slots[a] = s.slots[b];
  s.slots[b] = t;
  sfx(s, 'drop', 0.7);
}

export function checkRotation(s: Sim) {
  const ok = acceptedPatterns(s.car).some((n) => same(s.slots, P[n]));
  if (ok) {
    s.stage = 'won';
    sfx(s, 'correct');
    return;
  }
  const car = s.car;
  const moved = WHEELS.filter((k) => s.slots[k] !== k);
  let why: string;
  if (moved.length === 0) why = 'Nothing moved. Every tire changes position.';
  else if (car.directional) why = WHEELS.some((k) => s.slots[k][1] !== k[1]) ? 'Directional tires crossed sides now roll backwards. Front to back, same side only.' : 'Directional: swap front and back on each side.';
  else if (car.sizes) why = WHEELS.some((k) => s.slots[k][0] !== k[0]) ? 'Rears are wider than fronts: they cannot swap axles. Side to side only.' : 'Staggered: swap left and right on each axle.';
  else if (car.drive === 'FWD') why = 'FWD (forward cross): fronts go straight back, rears cross to the front.';
  else why = `${car.drive} (rearward cross): rears go straight forward, fronts cross to the back.`;
  mistake(s, why);
  s.slots = { FL: 'FL', FR: 'FR', RL: 'RL', RR: 'RR' };
}

export function slotAt(p: { x: number; y: number }): WheelId | null {
  for (const id of WHEELS) if (Math.abs(p.x - SLOTS[id].x) < 42 && Math.abs(p.y - SLOTS[id].y) < 60) return id;
  return null;
}

export function hintFor(s: Sim): { title: string; hint: string } {
  if (s.stage === 'rotate') return { title: `Rotate · ${s.car.drive}`, hint: 'Drag tires onto each other to swap. Then CHECK' };
  const id = s.sel;
  const w = s.w[id];
  const n = WHEELS.indexOf(id) + 1;
  if (s.stage === 'tires') {
    const m = w.measured;
    const coin = !!s.v?.coins;
    if (!(m[0] && m[3] && (m[1] || m[2]))) return { title: `Tire ${n}/4 · ${id}`, hint: coin ? 'Drop a coin in the outer, center and inner grooves' : 'Drag the gauge into outer, center and inner grooves' };
    const target = sticker(s.car, id);
    if (Math.abs(w.psi - target) > 1) return { title: `Tire ${n}/4 · ${id}`, hint: s.inflatorOn ? `Hold + or − to reach the door sticker` : 'Drag the inflator onto the valve stem' };
    if (!w.tread) return { title: `Tire ${n}/4 · ${id}`, hint: 'Drag a tag onto the tire: lowest groove decides' };
    return { title: `Tire ${n}/4 · ${id}`, hint: 'Wear pattern sticker if needed, then NEXT' };
  }
  if (!w.padSeen) return { title: `Brake ${n}/4 · ${id}`, hint: s.v?.dark ? 'Light the caliper, spin a gap to it' : 'Spin the wheel until a gap lines up with the caliper' };
  if (!w.pad) return { title: `Brake ${n}/4 · ${id}`, hint: 'Read the pad in mm, then tag it' };
  return { title: `Brake ${n}/4 · ${id}`, hint: 'Rotor scored? Tag it. Then NEXT' };
}
