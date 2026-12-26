import type { SfxName } from '@/src/audio/sfx';
import type { Pt } from '../shared/scene';
import type { Env, Limb, SplintVariant } from './variants';

/* Pure splint / RICE / heat & cold simulation. No React. */

export const VBW = 400;
export const VBH = 640;
export const LIMB_Y = 320;
export const TRAY_Y = 560;

export type Step =
  // Part A: fractures
  | 'cover'
  | 'call'
  | 'csm1'
  | 'pad'
  | 'board'
  | 'ties'
  | 'csm2'
  | 'sling'
  // Part A: sprain (RICE)
  | 'ice'
  | 'icing'
  | 'wrap'
  | 'snug'
  | 'csmR'
  | 'elevate'
  // Part A: collarbone
  | 'cSling'
  | 'cHeight'
  | 'cSwathe'
  | 'cCsm'
  // Part B
  | 'env'
  | 'done';

export type Ev =
  | { t: 'sfx'; name: SfxName; vol?: number }
  | { t: 'bad'; text: string }
  | { t: 'good'; text: string }
  | { t: 'info'; text: string }
  | { t: 'fail'; text: string }
  | { t: 'step' }
  | { t: 'part' }
  | { t: 'won' };

export type ItemId =
  | 'pad'
  | 'short'
  | 'long'
  | 'cravat'
  | 'sling'
  | 'dressing'
  | 'phone'
  | 'ice'
  | 'cloth'
  | 'wrap'
  | 'binder'
  // env
  | 'water'
  | 'beer'
  | 'salt'
  | 'wetcloth'
  | 'icepack'
  | 'spray'
  | 'fan'
  | 'foam'
  | 'bag'
  | 'hat'
  | 'heatpack'
  | 'cocoa'
  | 'flask';

export type Item = { id: ItemId; x: number; y: number; n: number; used: boolean };

/* ---------- limb geometry (Part A, top-down, limb horizontal) ---------- */

export type LimbGeo = {
  prox: number;
  dist: number;
  brk: number;
  w: number;
  boards: { short: number; long: number };
  nail: Pt;
  skin: Pt;
  tip: Pt;
};

export const GEO: Record<'forearm' | 'leg', LimbGeo> = {
  forearm: { prox: 104, dist: 286, brk: 196, w: 46, boards: { short: 116, long: 272 }, nail: { x: 356, y: 306 }, skin: { x: 318, y: 322 }, tip: { x: 364, y: 336 } },
  leg: { prox: 96, dist: 300, brk: 200, w: 58, boards: { short: 120, long: 300 }, nail: { x: 352, y: 292 }, skin: { x: 320, y: 322 }, tip: { x: 356, y: 340 } },
};
/** ankle sprain uses the leg layout */
export const ANKLE_X = 300;

/** collarbone scene (front view) */
export const COL = { elbow: { x: 286, y: 380 }, shoulder: { x: 270, y: 236 }, sling: { x: 230, y: 368 }, binder: { x: 200, y: 360 } };

/** elevation inset (ankle) */
export const ELEV = { x: 16, y: 70, w: 368, h: 150, heartY: 160, footX: 330 };

/* ---------- env geometry (Part B) ---------- */
export const SHADE = { x0: 0, x1: 190, y0: 200, y1: 460 };
export const OUTSIDE_PT: Pt = { x: 300, y: 380 };
/** lying, top-down: head on the left */
export const BODY = {
  head: { x: 70, y: 320 },
  mouth: { x: 92, y: 320 },
  neck: { x: 104, y: 320 },
  armL: { x: 146, y: 286 },
  armR: { x: 146, y: 354 },
  chest: { x: 176, y: 320 },
  groin: { x: 262, y: 320 },
  handL: { x: 252, y: 266 },
  handR: { x: 252, y: 374 },
  footL: { x: 372, y: 300 },
  footR: { x: 372, y: 340 },
  forehead: { x: 58, y: 320 },
};
export const TUB = { x: 210, y: 404, w: 170, h: 64 };

/* ---------- state ---------- */

export type Held =
  | { k: 'item'; i: number; x: number; y: number; from: Pt }
  | { k: 'board'; dx: number }
  | { k: 'limb'; from: Pt; warned: boolean }
  | { k: 'nail' }
  | { k: 'tie'; i: number }
  | { k: 'wrapDrag'; x0: number }
  | { k: 'snug' }
  | { k: 'foot'; y0: number; h0: number }
  | { k: 'hand'; y0: number; h0: number }
  | { k: 'patient'; dx: number; dy: number }
  | { k: 'sip' }
  | { k: 'spray'; last: Pt }
  | { k: 'rub'; last: Pt; dist: number }
  | null;

export type Sim = {
  v: SplintVariant | undefined;
  limb: Limb | null;
  env: Env | null;
  part: 'A' | 'B';
  t: number;
  step: Step;
  ev: Ev[];
  mistakes: number;
  held: Held;
  items: Item[];
  promptT: number;
  // part A
  checks: { c: number; s: number; m: number }; // 0 unknown, 1 normal, -1 abnormal
  nailHold: number;
  refill: number;
  refillDur: number;
  covered: boolean;
  called: boolean;
  padded: boolean;
  board: { x0: number; x1: number; kind: 'short' | 'long' } | null;
  ties: { x: number; tension: number }[];
  tieHold: number;
  slung: boolean;
  swelled: boolean;
  swellAt: number;
  // RICE
  iceWrapped: boolean;
  iceOn: boolean;
  iceMin: number;
  iceWarned: boolean;
  iced: boolean;
  wrapK: number;
  wrapTension: number;
  footH: number;
  // collarbone
  handH: number;
  bound: boolean;
  // part B
  temp: number;
  inShade: boolean;
  patient: Pt;
  gear: string[];
  sips: number;
  sipHold: number;
  drinkAt: ItemId | null;
  coolCloth: boolean;
  inTub: boolean;
  wasInTub: boolean;
  overcoolWarned: boolean;
  packs: Pt[];
  wet: number;
  fanOn: boolean;
  foam: boolean;
  bagged: boolean;
  hatted: boolean;
  drank: boolean;
  recover: number;
  nudgeT: number;
};

export function limbOf(s: Sim): LimbGeo {
  return GEO[s.limb === 'leg' || s.limb === 'ankle' ? 'leg' : 'forearm'];
}

const trayX = (i: number, n: number) => (n <= 5 ? [44, 122, 200, 278, 356][i] : 36 + (i * 328) / (n - 1));

function trayFor(s: Sim): Item[] {
  const mk = (ids: ItemId[], n: Partial<Record<ItemId, number>> = {}) => ids.map((id, i) => ({ id, x: trayX(i, ids.length), y: TRAY_Y, n: n[id] ?? 1, used: false }));
  if (s.part === 'A') {
    if (s.limb === 'ankle') return mk(['ice', 'cloth', 'wrap', 'short']);
    if (s.limb === 'collar') return mk(['sling', 'binder', 'cravat']);
    const base: ItemId[] = s.v?.open ? ['dressing', 'pad', 'short', 'long', 'cravat', 'sling'] : ['pad', 'short', 'long', 'cravat', s.limb === 'forearm' ? 'sling' : 'ice'];
    return mk(base, { cravat: 4 });
  }
  switch (s.env) {
    case 'stroke':
      return mk(['water', 'icepack', 'wetcloth'], { icepack: 4 });
    case 'strokePacks':
      return mk(['icepack', 'spray', 'fan', 'water', 'wetcloth'], { icepack: 4 });
    case 'hypo':
      return [
        ...mk(['foam', 'bag', 'hat', 'heatpack', 'cocoa'], { heatpack: 3 }),
        { id: 'flask' as ItemId, x: 44, y: TRAY_Y - 80, n: 1, used: false },
      ];
    default:
      return mk(['water', 'beer', 'salt', 'wetcloth']);
  }
}

function firstStep(s: Sim): Step {
  if (s.part === 'B') return 'env';
  if (s.limb === 'ankle') return 'ice';
  if (s.limb === 'collar') return 'cSling';
  if (s.v?.open) return 'cover';
  if (s.limb === 'leg') return 'call';
  return 'csm1';
}

function startEnv(s: Sim) {
  const e = s.env;
  s.temp = e === 'heatEx' ? 101.2 : e === 'hypo' ? 94.2 : 105.4;
  s.inShade = false;
  s.patient = { ...OUTSIDE_PT };
  s.gear = e === 'heatEx' ? ['hardhat', 'vest'] : e === 'hypo' ? ['jacket', 'shirt'] : e === 'strokePacks' ? ['hardhat', 'shirt'] : ['bib'];
  s.called = false;
}

export function freshSim(v: SplintVariant | undefined): Sim {
  const limb: Limb | null = v ? (v.limb === undefined ? 'forearm' : v.limb) : 'forearm';
  const env: Env | null = v ? (v.env === undefined ? 'heatEx' : v.env) : 'heatEx';
  const s: Sim = {
    v,
    limb,
    env,
    part: limb ? 'A' : 'B',
    t: 0,
    step: 'csm1',
    ev: [],
    mistakes: 0,
    held: null,
    items: [],
    promptT: 0,
    checks: { c: 0, s: 0, m: 0 },
    nailHold: -1,
    refill: -1,
    refillDur: 1.2,
    covered: false,
    called: false,
    padded: false,
    board: null,
    ties: [],
    tieHold: -1,
    slung: false,
    swelled: false,
    swellAt: -1,
    iceWrapped: false,
    iceOn: false,
    iceMin: 0,
    iceWarned: false,
    iced: false,
    wrapK: 0,
    wrapTension: 0,
    footH: 0,
    handH: -20,
    bound: false,
    temp: 98.6,
    inShade: false,
    patient: { ...OUTSIDE_PT },
    gear: [],
    sips: 0,
    sipHold: -1,
    drinkAt: null,
    coolCloth: false,
    inTub: false,
    wasInTub: false,
    overcoolWarned: false,
    packs: [],
    wet: 0,
    fanOn: false,
    foam: false,
    bagged: false,
    hatted: false,
    drank: false,
    recover: 0,
    nudgeT: 0,
  };
  if (s.part === 'B') startEnv(s);
  s.items = trayFor(s);
  s.step = firstStep(s);
  return s;
}

/* ---------- helpers ---------- */

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const d = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
const near = (p: Pt, q: Pt, r: number) => d(p, q) <= r;
const sfx = (s: Sim, name: SfxName, vol?: number) => s.ev.push({ t: 'sfx', name, vol });
const bad = (s: Sim, text: string) => {
  s.mistakes++;
  s.ev.push({ t: 'bad', text });
};
const good = (s: Sim, text: string) => s.ev.push({ t: 'good', text });
const info = (s: Sim, text: string) => s.ev.push({ t: 'info', text });
const go = (s: Sim, step: Step) => {
  s.step = step;
  s.promptT = 0;
  s.nudgeT = 0;
  s.ev.push({ t: 'step' });
};

const TIGHT = 0.78;
const SNUG = 0.4;
/** circulation beyond the splint is fine unless something is tied too tight */
export function circOk(s: Sim) {
  if (s.limb === 'ankle') return s.wrapTension <= TIGHT;
  return !s.ties.some((t) => t.tension > TIGHT);
}
export function tensionLabel(k: number) {
  return k < SNUG ? 'LOOSE' : k <= TIGHT ? 'SNUG' : 'TOO TIGHT';
}

function finishPartA(s: Sim) {
  if (s.env) {
    s.part = 'B';
    startEnv(s);
    s.items = trayFor(s);
    s.ev.push({ t: 'part' });
    info(s, 'Later that afternoon, a coworker staggers over...');
    go(s, 'env');
  } else win(s);
}
function win(s: Sim) {
  go(s, 'done');
  s.ev.push({ t: 'won' });
}

function resetChecks(s: Sim) {
  s.checks = { c: 0, s: 0, m: 0 };
  s.refill = -1;
}

function checksDone(s: Sim) {
  const c = s.checks;
  return c.c !== 0 && c.s !== 0 && c.m !== 0;
}

function afterCheck(s: Sim) {
  if (!checksDone(s)) return;
  const ok = s.checks.c === 1 && s.checks.s === 1 && s.checks.m === 1;
  if (s.step === 'csm1') {
    good(s, 'Baseline: warm, pink, refill under 2 s, feels and moves');
    go(s, 'pad');
  } else if (s.step === 'csm2') {
    if (!ok) {
      info(s, 'Pale, cool, tingling: something is too tight. Tap a tie to loosen it');
      return;
    }
    good(s, 'Circulation still good beyond the splint');
    if (s.v?.swelling && !s.swelled && s.swellAt < 0) s.swellAt = s.t + 3;
    if (s.limb === 'forearm' && !s.slung) go(s, 'sling');
    else if (s.v?.swelling && !s.swelled) {
      // keep watching: the swelling arrives shortly
    } else finishPartA(s);
  } else if (s.step === 'csmR') {
    if (!ok) {
      info(s, 'Toes pale and tingling: wrap too tight. Tap the wrap to loosen');
      return;
    }
    good(s, 'Toes pink and warm. Wrap is snug, not tight');
    go(s, 'elevate');
  } else if (s.step === 'cCsm') {
    good(s, 'Fingers warm, pink and moving');
    finishPartA(s);
  }
}

/* ---------- tick ---------- */

export function tick(s: Sim, dt: number, playing: boolean) {
  s.t += dt;
  s.promptT += dt;
  s.nudgeT += dt;
  if (s.refill >= 0) s.refill += dt;
  if (!playing) return;
  const h = s.held;
  if (h?.k === 'nail') s.nailHold += dt;
  if (h?.k === 'tie') s.ties[h.i].tension = clamp(s.ties[h.i].tension + dt / 1.7, 0, 1);
  if (h?.k === 'snug') s.wrapTension = clamp(s.wrapTension + dt / 1.7, 0, 1);
  if (h?.k === 'sip') {
    s.sipHold += dt;
    if (s.sipHold > 1.8) {
      s.held = null;
      s.sipHold = -1;
      s.ev.push({ t: 'info', text: 'Small sips, not gulps: gulping can bring on vomiting' });
    }
  }

  if (s.step === 'icing' && s.iceOn) {
    s.iceMin += dt;
    if (s.iceMin >= 20 && !s.iceWarned) {
      s.iceWarned = true;
      bad(s, '20 minutes is the max. Take the ice off now');
    }
  }
  if (s.v?.swelling && s.swellAt > 0 && !s.swelled && s.t >= s.swellAt && (s.step === 'sling' || s.step === 'done' || s.step === 'csm2')) {
    s.swelled = true;
    for (const t of s.ties) t.tension = Math.max(t.tension, TIGHT + 0.12);
    resetChecks(s);
    info(s, '15 minutes later: "My fingers are going numb." Recheck!');
    go(s, 'csm2');
  }

  if (s.part === 'B' && s.step === 'env') envTick(s, dt);
}

function envTick(s: Sim, dt: number) {
  const e = s.env;
  let rate = 0;
  if (e === 'heatEx') {
    rate = s.inShade ? -0.004 : 0.012;
    if (s.inShade && s.gear.length === 0) rate -= 0.006;
    if (s.coolCloth) rate -= 0.006;
    rate -= Math.min(s.sips, 5) * 0.002;
    s.temp = clamp(s.temp + rate * dt, 99.2, 104);
    const ready = s.inShade && s.gear.length === 0 && s.sips >= 4 && s.coolCloth;
    if (ready) {
      s.recover += dt;
      if (s.recover >= 3) {
        good(s, '20 minutes later: color back, nausea gone');
        win(s);
      }
    }
    if (s.temp >= 103.8 && !s.inShade) {
      s.ev.push({ t: 'fail', text: 'Left in the sun, heat exhaustion turned into heatstroke. Shade and cooling first.' });
    }
  } else if (e === 'stroke' || e === 'strokePacks') {
    rate = s.inShade ? -0.004 : 0.016;
    if (s.inTub) rate = -0.09;
    const bigZones = s.packs.filter((p) => [BODY.neck, BODY.armL, BODY.armR, BODY.groin].some((z) => near(p, z, 26))).length;
    rate -= bigZones * 0.008 + (s.packs.length - bigZones) * 0.0015;
    const evap = s.wet * (s.fanOn ? 0.045 : 0.006) + (s.fanOn ? 0.003 : 0);
    rate -= evap;
    if (!s.gear.includes('shirt') && e === 'strokePacks') rate *= 1.15;
    s.wet = Math.max(0, s.wet - dt * 0.02);
    s.temp = clamp(s.temp + rate * dt, 99, 108);
    if (s.inTub && s.temp < 101 && !s.overcoolWarned) {
      s.overcoolWarned = true;
      bad(s, 'Overcooling. Lift him out at about 102°F (39°C)');
    }
    if (s.temp >= 107) s.ev.push({ t: 'fail', text: 'Core temperature hit 107°F. Heatstroke needs 911 and aggressive cooling right away.' });
    const cooled = s.temp <= 102.5;
    if (cooled && s.called && !s.inTub) {
      good(s, e === 'stroke' ? 'Down to safe range. Paramedics take over' : 'Cooling worked. Paramedics take over');
      win(s);
    }
  } else if (e === 'hypo') {
    if (!s.inShade) rate = -0.012;
    else {
      rate = -0.004;
      if (s.gear.length === 0) rate += 0.004;
      if (s.foam) rate += 0.003;
      if (s.bagged) rate += s.gear.length === 0 ? 0.006 : 0.001;
      if (s.hatted) rate += 0.002;
      const core = s.packs.filter((p) => [BODY.armL, BODY.armR, BODY.chest, BODY.groin, BODY.neck].some((z) => near(p, z, 28))).length;
      rate += core * 0.004;
    }
    s.temp = clamp(s.temp + rate * dt, 89, 97);
    if (s.temp <= 91) s.ev.push({ t: 'fail', text: 'He kept losing heat until he stopped shivering. Shelter, dry and insulate fast.' });
    if (s.temp >= 95.2 && s.inShade && s.gear.length === 0 && s.foam && s.bagged && s.called) {
      good(s, 'Shivering strong, speech clearer. Help is on the way');
      win(s);
    }
  }
}

/** what's still missing (for nudges and the result card) */
export function envMissing(s: Sim): string[] {
  const out: string[] = [];
  const e = s.env;
  if (e === 'stroke' || e === 'strokePacks') {
    if (!s.called) out.push('Call 911');
    if (!s.inShade) out.push('Get him into the shade');
    if (e === 'stroke' && !s.wasInTub) out.push('Cold-water tub');
    if (e === 'strokePacks' && s.packs.length < 3) out.push('Ice packs: neck, armpits, groin');
    if (e === 'strokePacks' && !(s.wet > 0.2 && s.fanOn)) out.push('Wet the skin and fan');
  } else if (e === 'heatEx') {
    if (!s.inShade) out.push('Move him into the shade');
    if (s.gear.length) out.push('Take off the hard hat and vest');
    if (s.sips < 4) out.push('Sips of water or a sports drink');
    if (!s.coolCloth) out.push('Cool wet cloth on the skin');
  } else if (e === 'hypo') {
    if (!s.inShade) out.push('Get him into the tent');
    if (s.gear.length) out.push('Strip the wet clothes');
    if (!s.foam) out.push('Foam pad under him');
    if (!s.bagged) out.push('Sleeping bag');
    if (!s.called) out.push('Call for help');
  }
  return out;
}

/* ---------- pointer ---------- */

function itemAt(s: Sim, p: Pt): number {
  for (let i = s.items.length - 1; i >= 0; i--) {
    const it = s.items[i];
    if (it.used && it.n <= 0) continue;
    if (near(p, { x: it.x, y: it.y }, 34)) return i;
  }
  return -1;
}

function onLimb(s: Sim, p: Pt) {
  const g = limbOf(s);
  return p.x > g.prox - 70 && p.x < g.dist + 80 && Math.abs(p.y - LIMB_Y) < g.w * 0.75;
}

export function down(s: Sim, p: Pt): boolean {
  s.held = null;
  s.nudgeT = 0;
  if (s.step === 'done') return false;
  // phone (always in the tray area, top right)
  if (near(p, PHONE, 30) && phoneVisible(s)) {
    if (!s.called) {
      s.called = true;
      sfx(s, 'beep', 0.6);
      good(s, s.part === 'B' ? (s.env === 'hypo' ? 'Help is on the way. Keep rewarming' : '911 called. Keep cooling until they arrive') : '911 called. Splint while you wait');
      if (s.step === 'call') go(s, 'csm1');
    }
    return false;
  }
  const ii = itemAt(s, p);
  if (ii >= 0) {
    const it = s.items[ii];
    if (it.id === 'fan') {
      s.fanOn = !s.fanOn;
      sfx(s, 'whoosh', 0.5);
      if (s.fanOn) info(s, s.wet > 0.2 ? 'Fan on wet skin: evaporation pulls heat out' : 'Fan on. It works far better on wet skin');
      return false;
    }
    s.held = { k: 'item', i: ii, x: p.x, y: p.y, from: { x: it.x, y: it.y } };
    sfx(s, 'pickup');
    return true;
  }
  if (s.part === 'A') return downA(s, p);
  return downB(s, p);
}

export const PHONE: Pt = { x: 360, y: 470 };
export function phoneVisible(s: Sim) {
  if (s.part === 'B') return true;
  return s.limb === 'leg' || !!s.v?.open;
}

function downA(s: Sim, p: Pt): boolean {
  const g = limbOf(s);
  const checking = s.step === 'csm1' || s.step === 'csm2' || s.step === 'csmR' || s.step === 'cCsm';
  if (s.limb === 'collar') {
    const hand = collarHand(s);
    if (s.step === 'cHeight' && near(p, hand, 46)) {
      s.held = { k: 'hand', y0: p.y, h0: s.handH };
      return true;
    }
    if (checking) return csmTap(s, p, { nail: { x: hand.x - 18, y: hand.y - 10 }, skin: { x: hand.x + 10, y: hand.y + 4 }, tip: { x: hand.x - 26, y: hand.y + 8 } });
    return false;
  }
  if (checking) return csmTap(s, p, g);
  if (s.step === 'csm2' || s.step === 'csmR') return false;
  // ties: hold to tighten / tap to loosen when rechecking
  if (s.step === 'ties') {
    for (let i = 0; i < s.ties.length; i++) {
      if (Math.abs(p.x - s.ties[i].x) < 18 && Math.abs(p.y - LIMB_Y) < 50) {
        s.ties[i].tension = 0;
        s.held = { k: 'tie', i };
        sfx(s, 'creak', 0.5);
        return true;
      }
    }
  }
  if (s.step === 'snug' && Math.abs(p.x - 236) < 26 && Math.abs(p.y - LIMB_Y) < 50) {
    s.wrapTension = 0;
    s.held = { k: 'snug' };
    sfx(s, 'creak', 0.5);
    return true;
  }
  if (s.step === 'icing' && s.iceOn && near(p, { x: ANKLE_X, y: LIMB_Y }, 40)) {
    s.held = { k: 'item', i: s.items.findIndex((it) => it.id === 'ice'), x: p.x, y: p.y, from: { x: ANKLE_X, y: LIMB_Y } };
    return true;
  }
  if (s.step === 'wrap' && s.held === null && p.x > 316 && Math.abs(p.y - LIMB_Y) < 60 && s.items.find((it) => it.id === 'wrap')?.used) {
    s.held = { k: 'wrapDrag', x0: p.x };
    return true;
  }
  if (s.step === 'elevate') {
    const fy = ELEV.heartY + 20 - s.footH;
    if (near(p, { x: ELEV.footX, y: fy }, 46)) {
      s.held = { k: 'foot', y0: p.y, h0: s.footH };
      return true;
    }
    return false;
  }
  if (s.board && (s.step === 'board' || s.step === 'ties') && p.x > s.board.x0 && p.x < s.board.x1 && Math.abs(p.y - (LIMB_Y + g.w / 2 + 10)) < 16 && s.step === 'board') {
    s.held = { k: 'board', dx: p.x - s.board.x0 };
    return true;
  }
  if (s.v?.open && !s.covered && near(p, { x: g.brk, y: LIMB_Y - 14 }, 22)) {
    bad(s, 'Never push the bone back in or probe the wound');
    return false;
  }
  if (onLimb(s, p)) {
    s.held = { k: 'limb', from: p, warned: false };
    return true;
  }
  return false;
}

function csmTap(s: Sim, p: Pt, g: { nail: Pt; skin: Pt; tip: Pt }): boolean {
  const ok = circOk(s);
  if (near(p, g.nail, 18)) {
    s.held = { k: 'nail' };
    s.nailHold = 0;
    s.refill = -1;
    return true;
  }
  if (near(p, g.skin, 22)) {
    s.checks = { ...s.checks, s: ok ? 1 : -1 };
    sfx(s, 'tap');
    info(s, ok ? 'Skin: warm and pink' : 'Skin: pale and cool');
    afterCheck(s);
    return false;
  }
  if (near(p, g.tip, 18)) {
    s.checks = { ...s.checks, m: ok ? 1 : -1 };
    sfx(s, 'tap');
    info(s, ok ? '"I feel that." Wiggles fingers fine' : '"It\'s tingly... numb." Barely moves');
    afterCheck(s);
    return false;
  }
  // loosen a tie (or the wrap) during the recheck
  if (s.step === 'csm2') {
    for (const t of s.ties) {
      if (Math.abs(p.x - t.x) < 20 && Math.abs(p.y - LIMB_Y) < 50) {
        if (t.tension > TIGHT) {
          t.tension = 0.56;
          sfx(s, 'creak', 0.6);
          good(s, 'Loosened: snug, a finger fits under. Recheck');
          resetChecks(s);
        } else info(s, 'That one is snug already');
        return false;
      }
    }
  }
  if (s.step === 'csmR' && Math.abs(p.x - 236) < 70 && Math.abs(p.y - LIMB_Y) < 50) {
    if (s.wrapTension > TIGHT) {
      s.wrapTension = 0.56;
      sfx(s, 'creak', 0.6);
      good(s, 'Wrap loosened a little. Recheck the toes');
      resetChecks(s);
    } else info(s, 'The wrap is snug, not tight');
    return false;
  }
  if (onLimb(s, p)) {
    s.held = { k: 'limb', from: p, warned: false };
    return true;
  }
  return false;
}

function downB(s: Sim, p: Pt): boolean {
  // gear: tap to take off
  for (const gname of s.gear) {
    const at = gearPos(s, gname);
    if (near(p, at, 30)) {
      s.gear = s.gear.filter((x) => x !== gname);
      sfx(s, 'whoosh', 0.5);
      const msg: Record<string, string> = {
        hardhat: 'Hard hat off: heat escapes from the head',
        vest: 'Vest off, collar loosened',
        shirt: s.env === 'hypo' ? 'Wet shirt off' : 'Shirt off: more skin to cool',
        jacket: 'Soaked jacket off',
        bib: 'Race bib and singlet off',
      };
      info(s, msg[gname] ?? 'Off');
      if (s.env === 'hypo' && s.bagged && s.gear.length === 0) info(s, 'Dry now, inside the bag');
      return false;
    }
  }
  if (s.drinkAt && near(p, BODY.mouth, 34) && s.inShade) {
    s.held = { k: 'sip' };
    s.sipHold = 0;
    return true;
  }
  if (!s.inShade && near(p, s.patient, 70)) {
    s.held = { k: 'patient', dx: p.x - s.patient.x, dy: p.y - s.patient.y };
    sfx(s, 'pickup', 0.6);
    return true;
  }
  if (s.inShade && s.env === 'stroke') {
    if (s.inTub && near(p, { x: TUB.x + 60, y: TUB.y + 20 }, 70)) {
      s.held = { k: 'patient', dx: 0, dy: 0 };
      return true;
    }
    if (!s.inTub && near(p, BODY.chest, 70)) {
      s.held = { k: 'patient', dx: 0, dy: 0 };
      return true;
    }
  }
  if (s.inShade && s.env === 'hypo') {
    // rubbing limbs is a classic mistake
    const limbs = [BODY.handL, BODY.handR, BODY.footL, BODY.footR, { x: 200, y: 270 }, { x: 200, y: 370 }, { x: 320, y: 300 }, { x: 320, y: 340 }];
    if (limbs.some((z) => near(p, z, 30))) {
      s.held = { k: 'rub', last: p, dist: 0 };
      return true;
    }
  }
  return false;
}

export function gearPos(s: Sim, g: string): Pt {
  if (!s.inShade) {
    const P = s.patient;
    if (g === 'hardhat') return { x: P.x + 4, y: P.y - 112 };
    if (g === 'vest' || g === 'shirt' || g === 'bib') return { x: P.x, y: P.y - 40 };
    if (g === 'jacket') return { x: P.x, y: P.y - 50 };
    return P;
  }
  if (g === 'hardhat') return { x: BODY.head.x - 24, y: BODY.head.y };
  if (g === 'jacket') return { x: 190, y: 300 };
  return { x: 190, y: 330 };
}

export function collarHand(s: Sim): Pt {
  return { x: 176, y: COL.elbow.y + s.handH - 10 };
}

export function move(s: Sim, p: Pt) {
  const h = s.held;
  if (!h) return;
  switch (h.k) {
    case 'item':
      h.x = p.x;
      h.y = p.y;
      return;
    case 'board':
      if (s.board) {
        const L = s.board.x1 - s.board.x0;
        s.board.x0 = clamp(p.x - h.dx, -60, VBW - L + 60);
        s.board.x1 = s.board.x0 + L;
      }
      return;
    case 'limb':
      if (!h.warned && d(p, h.from) > 18) {
        h.warned = true;
        bad(s, 'Don\'t move or straighten it. Splint it as you found it');
      }
      return;
    case 'wrapDrag': {
      const span = h.x0 - 230;
      s.wrapK = clamp((h.x0 - p.x) / Math.max(60, span), 0, 1);
      if (p.x > h.x0 + 30) {
        s.held = null;
        bad(s, 'Start at the toes and wrap toward the heart');
        s.wrapK = 0;
      }
      return;
    }
    case 'foot':
      s.footH = clamp(h.h0 + (h.y0 - p.y), 0, 90);
      return;
    case 'hand':
      s.handH = clamp(h.h0 + (p.y - h.y0), -90, 30);
      return;
    case 'patient':
      s.patient = { x: p.x - h.dx, y: p.y - h.dy };
      return;
    case 'spray':
      return;
    case 'rub':
      h.dist += d(p, h.last);
      h.last = p;
      if (h.dist > 140) {
        s.held = null;
        bad(s, 'Never rub cold limbs: it damages tissue and chills the core');
      }
      return;
    default:
      return;
  }
}

export function up(s: Sim, p: Pt) {
  const h = s.held;
  s.held = null;
  if (!h) return;
  switch (h.k) {
    case 'nail': {
      const held = s.nailHold;
      s.nailHold = -1;
      if (held < 0.5) {
        info(s, 'Press and hold the nail until it turns white, then let go');
        return;
      }
      const ok = circOk(s);
      s.refillDur = ok ? 1.2 : 3.6;
      s.refill = 0;
      s.checks = { ...s.checks, c: ok ? 1 : -1 };
      sfx(s, 'tap');
      info(s, ok ? 'Pink again in about 1 second: under 2 s is normal' : 'Slow refill, over 3 seconds: circulation is cut off');
      afterCheck(s);
      return;
    }
    case 'tie': {
      const t = s.ties[h.i];
      const lbl = tensionLabel(t.tension);
      if (lbl === 'LOOSE') info(s, 'Too loose: the splint will slide. Hold longer');
      else if (lbl === 'SNUG') good(s, 'Snug: firm, a finger fits under');
      else info(s, 'Very tight...');
      checkTies(s);
      return;
    }
    case 'snug': {
      const lbl = tensionLabel(s.wrapTension);
      if (lbl === 'LOOSE') {
        info(s, 'Too loose to limit swelling. Hold longer');
        return;
      }
      if (lbl === 'SNUG') good(s, 'Snug, not tight');
      else info(s, 'Very tight...');
      resetChecks(s);
      go(s, 'csmR');
      return;
    }
    case 'wrapDrag':
      if (s.wrapK >= 0.95) {
        s.wrapK = 1;
        good(s, 'Wrapped toes to calf in overlapping turns');
        s.wrapTension = 0;
        go(s, 'snug');
      } else s.wrapK = 0;
      return;
    case 'foot':
      if (s.footH >= 30) {
        good(s, 'Foot above heart level: swelling drains away');
        finishPartA(s);
      } else info(s, 'Higher: the ankle must be above the heart');
      return;
    case 'hand':
      if (s.handH <= -10 && s.handH >= -60) {
        good(s, 'Wrist a little higher than the elbow');
        go(s, 'cSwathe');
      } else if (s.handH > -10) info(s, 'Raise the hand: wrist slightly above the elbow');
      else info(s, 'Too high: just a little above the elbow');
      return;
    case 'patient':
      dropPatient(s, p);
      return;
    case 'sip': {
      const hold = s.sipHold;
      s.sipHold = -1;
      if (hold < 0.25) return;
      s.sips++;
      sfx(s, 'tap', 0.5);
      if (s.sips === 1) good(s, 'Small sip. Keep them coming slowly');
      if (s.sips === 4) good(s, 'Steady sips: fluids and salts coming back');
      return;
    }
    case 'item':
      dropItem(s, h.i, p);
      return;
    case 'board':
      boardUp(s);
      return;
    default:
      return;
  }
}

function checkTies(s: Sim) {
  const g = limbOf(s);
  const above = s.ties.some((t) => t.x < g.brk && t.tension >= SNUG);
  const below = s.ties.some((t) => t.x > g.brk && t.tension >= SNUG);
  if (above && below) {
    resetChecks(s);
    info(s, 'Tied above and below. Now recheck beyond the splint');
    go(s, 'csm2');
  }
}

function dropPatient(s: Sim, p: Pt) {
  if (!s.inShade) {
    if (p.x < SHADE.x1 + 10 && p.y > SHADE.y0 - 60 && p.y < SHADE.y1 + 40) {
      s.inShade = true;
      sfx(s, 'drop');
      good(s, s.env === 'hypo' ? 'Out of the wind and rain' : 'Into the shade, lying down');
    } else s.patient = { ...OUTSIDE_PT };
    return;
  }
  if (s.env === 'stroke') {
    const inTubZone = p.x > TUB.x - 20 && p.x < TUB.x + TUB.w + 20 && p.y > TUB.y - 40 && p.y < TUB.y + TUB.h + 30;
    if (!s.inTub && inTubZone) {
      s.inTub = true;
      s.wasInTub = true;
      sfx(s, 'whoosh');
      good(s, 'Into the ice water up to the neck. Hold his head clear');
    } else if (s.inTub && !inTubZone) {
      s.inTub = false;
      sfx(s, 'drop');
      if (s.temp > 103) bad(s, 'Out too soon: keep him in until about 102°F (39°C)');
      else good(s, 'Out at a safe temperature. Dry and monitor');
    }
    s.patient = { ...OUTSIDE_PT };
  }
}

function returnItem(s: Sim, i: number) {
  const it = s.items[i];
  const n = s.items.filter((x) => x.id !== 'flask').length;
  it.x = trayX(i, n);
  if (it.id === 'flask') {
    it.x = 44;
    it.y = TRAY_Y - 80;
  } else it.y = TRAY_Y;
}

function consume(s: Sim, i: number) {
  const it = s.items[i];
  it.n--;
  if (it.n <= 0) it.used = true;
}

function dropItem(s: Sim, i: number, p: Pt) {
  const it = s.items[i];
  if (s.part === 'A') dropA(s, it, i, p);
  else dropB(s, it, i, p);
}

function dropA(s: Sim, it: Item, i: number, p: Pt) {
  const g = limbOf(s);
  const on = onLimb(s, p);
  const brkNear = Math.abs(p.x - g.brk) < 26;
  switch (it.id) {
    case 'dressing':
      if (on && brkNear) {
        s.covered = true;
        consume(s, i);
        sfx(s, 'drop');
        good(s, 'Sterile dressing over the wound, no pressure on the bone');
        if (s.called) go(s, 'csm1');
        else {
          info(s, 'Now call 911: open fractures need a hospital');
          go(s, 'call');
        }
        return;
      }
      if (on) info(s, 'Cover the wound itself');
      break;
    case 'pad':
      if (s.step !== 'pad') {
        info(s, stepNudge(s));
        break;
      }
      if (on) {
        s.padded = true;
        consume(s, i);
        sfx(s, 'drop');
        good(s, 'Padded the hollows: firm and comfortable');
        go(s, 'board');
        return;
      }
      break;
    case 'short':
    case 'long': {
      if (s.limb === 'ankle') {
        if (on) info(s, 'A simple sprain needs RICE, not a rigid splint');
        break;
      }
      if (s.step !== 'board') {
        info(s, s.step === 'pad' ? 'Pad first: fill the hollows' : stepNudge(s));
        break;
      }
      if (!on) break;
      const L = it.id === 'long' ? g.boards.long : g.boards.short;
      s.board = { x0: p.x - L / 2, x1: p.x + L / 2, kind: it.id };
      it.used = true;
      it.n = 0;
      sfx(s, 'clunk', 0.6);
      checkBoard(s);
      return;
    }
    case 'cravat': {
      if (s.limb === 'collar') {
        info(s, 'Use the sling and the wide binder');
        break;
      }
      if (s.step !== 'ties') {
        info(s, stepNudge(s));
        break;
      }
      if (!on || !s.board) break;
      if (p.x < s.board.x0 + 6 || p.x > s.board.x1 - 6) {
        info(s, 'Tie it around the splint');
        break;
      }
      if (brkNear) {
        bad(s, 'Never tie over the injury. Above and below it');
        break;
      }
      if (s.ties.some((t) => Math.abs(t.x - p.x) < 24)) {
        info(s, 'Space the ties out');
        break;
      }
      s.ties.push({ x: p.x, tension: 0 });
      consume(s, i);
      sfx(s, 'drop');
      info(s, 'Tie placed. Hold it to tighten: snug, not tight');
      returnItem(s, i);
      return;
    }
    case 'sling':
      if (s.limb === 'collar') {
        if (s.step === 'cSling' && Math.abs(p.x - COL.sling.x) < 110 && Math.abs(p.y - COL.sling.y) < 80) {
          s.slung = true;
          consume(s, i);
          sfx(s, 'drop');
          good(s, 'Sling under the forearm, tied at the neck');
          go(s, 'cHeight');
          return;
        }
        break;
      }
      if (s.step !== 'sling') {
        info(s, stepNudge(s));
        break;
      }
      if (on) {
        s.slung = true;
        consume(s, i);
        sfx(s, 'drop');
        good(s, 'Sling holds the splinted arm against the body');
        if (!(s.v?.swelling && !s.swelled)) finishPartA(s);
        return;
      }
      break;
    case 'binder':
      if (s.step === 'cSwathe' && Math.abs(p.x - COL.binder.x) < 140 && Math.abs(p.y - COL.binder.y) < 90) {
        s.bound = true;
        consume(s, i);
        sfx(s, 'drop');
        good(s, 'Binder holds the arm to the chest');
        resetChecks(s);
        go(s, 'cCsm');
        return;
      }
      if (s.step === 'cSling' || s.step === 'cHeight') info(s, 'Sling first, then bind it to the chest');
      break;
    case 'ice':
      if (s.limb !== 'ankle') {
        if (on) info(s, 'Ice can help later. Splint it first');
        break;
      }
      if (near(p, { x: ANKLE_X, y: LIMB_Y }, 60)) {
        if (s.step === 'icing') {
          // put back after lifting too early
          s.iceOn = true;
          return;
        }
        if (!s.iceWrapped) {
          bad(s, 'Never put ice on bare skin. Wrap it in a cloth');
          break;
        }
        if (s.step === 'ice') {
          s.iceOn = true;
          s.iceMin = 0;
          sfx(s, 'drop');
          info(s, 'Ice on. Leave it about 15 to 20 minutes');
          go(s, 'icing');
          return;
        }
        break;
      }
      if (s.step === 'icing' && s.iceOn) {
        if (s.iceMin < 10) {
          info(s, 'Leave it on longer: 15 to 20 minutes');
          return;
        }
        s.iceOn = false;
        s.iced = true;
        it.used = true;
        it.n = 0;
        sfx(s, 'drop');
        if (s.iceMin <= 20.5) good(s, `Off at ${Math.round(s.iceMin)} min. Skin gets a break before the next round`);
        else info(s, `Off at ${Math.round(s.iceMin)} min. Too long risks frostbite`);
        go(s, 'wrap');
        return;
      }
      if (near(p, s.items.find((x) => x.id === 'cloth') ?? { x: -999, y: -999 }, 40)) {
        s.iceWrapped = true;
        const cl = s.items.findIndex((x) => x.id === 'cloth');
        if (cl >= 0) {
          s.items[cl].used = true;
          s.items[cl].n = 0;
        }
        sfx(s, 'drop');
        good(s, 'Ice wrapped in a thin cloth');
      }
      break;
    case 'cloth':
      if (near(p, s.items.find((x) => x.id === 'ice') ?? { x: -999, y: -999 }, 40)) {
        s.iceWrapped = true;
        it.used = true;
        it.n = 0;
        sfx(s, 'drop');
        good(s, 'Ice wrapped in a thin cloth');
        return;
      }
      break;
    case 'wrap':
      if (s.step === 'ice' || s.step === 'icing') {
        info(s, 'Ice first, then the wrap');
        break;
      }
      if (s.step === 'wrap' && on) {
        it.used = true;
        it.n = 0;
        sfx(s, 'drop');
        info(s, 'Now drag along the foot to wrap it');
        return;
      }
      break;
    default:
      break;
  }
  returnItem(s, i);
}

function stepNudge(s: Sim): string {
  switch (s.step) {
    case 'cover':
      return 'Cover the open wound first';
    case 'call':
      return 'Call 911 first';
    case 'csm1':
      return 'Check fingers or toes first: circulation, sensation, movement';
    case 'pad':
      return 'Pad first';
    case 'board':
      return 'Next: the rigid splint';
    case 'ties':
      return 'Tie the splint on first';
    case 'csm2':
      return 'Recheck circulation beyond the splint first';
    default:
      return 'Not yet';
  }
}

function checkBoard(s: Sim) {
  const g = limbOf(s);
  const b = s.board;
  if (!b) return;
  const coversProx = b.x0 <= g.prox - 8;
  const coversDist = b.x1 >= g.dist + 16;
  if (b.kind === 'short' && !(coversProx && coversDist)) {
    bad(s, s.limb === 'leg' ? 'Too short: it must lock the knee AND the ankle' : 'Too short: it must lock the elbow AND the wrist');
    s.board = null;
    const it = s.items.find((x) => x.id === 'short');
    if (it) {
      it.used = false;
      it.n = 1;
    }
    return;
  }
  if (coversProx && coversDist) {
    good(s, s.limb === 'leg' ? 'Splint runs past the knee and the ankle' : 'Splint runs past the elbow and the wrist');
    go(s, 'ties');
  } else info(s, s.limb === 'leg' ? 'Slide it so it covers the knee AND ankle' : 'Slide it so it covers the elbow AND wrist');
}

export function boardUp(s: Sim) {
  if (s.step === 'board') checkBoard(s);
}

function dropB(s: Sim, it: Item, i: number, p: Pt) {
  const onBody = s.inShade && p.x > 30 && p.x < 400 && p.y > 240 && p.y < 410 && !s.inTub;
  const atMouth = s.inShade && near(p, BODY.mouth, 40);
  const confused = s.env === 'stroke' || s.env === 'strokePacks';
  const needShade = () => {
    info(s, s.env === 'hypo' ? 'Get him into the tent first' : 'Get him into the shade first');
  };
  switch (it.id) {
    case 'water':
      if (!atMouth && !(s.inShade && near(p, BODY.head, 50))) break;
      if (confused) {
        bad(s, 'Confused? Nothing by mouth: he could choke');
        break;
      }
      s.drinkAt = 'water';
      it.used = true;
      it.n = 0;
      sfx(s, 'drop');
      info(s, 'Hold on the mouth for small sips');
      return;
    case 'beer':
      if (atMouth || (s.inShade && near(p, BODY.head, 50))) {
        bad(s, 'No alcohol: it dehydrates and worsens heat illness');
      }
      break;
    case 'salt':
      if (atMouth || (s.inShade && near(p, BODY.head, 50))) {
        bad(s, 'No salt tablets. A sports drink or water is enough');
      }
      break;
    case 'wetcloth':
      if (!s.inShade && near(p, s.patient, 80)) {
        needShade();
        break;
      }
      if (onBody) {
        s.coolCloth = true;
        if (confused) s.wet = Math.min(1, s.wet + 0.4);
        it.used = true;
        it.n = 0;
        sfx(s, 'drop');
        good(s, s.env === 'heatEx' ? 'Cool wet cloth on the neck and skin' : 'Wet cloth helps a little. Faster cooling needed');
        return;
      }
      break;
    case 'icepack':
      if (!s.inShade) {
        if (near(p, s.patient, 80)) needShade();
        break;
      }
      if (s.inTub) {
        info(s, 'He\'s in the ice water already');
        break;
      }
      if (onBody) {
        s.packs.push({ x: p.x, y: p.y });
        consume(s, i);
        sfx(s, 'drop');
        const big = [BODY.neck, BODY.armL, BODY.armR, BODY.groin].some((z) => near(p, z, 26));
        if (big) good(s, 'Big blood vessels close to the skin: good spot');
        else info(s, 'Weak spot. Neck, armpits and groin cool the blood fastest');
        returnItem(s, i);
        return;
      }
      break;
    case 'spray':
      if (onBody) {
        s.wet = 1;
        sfx(s, 'whoosh', 0.5);
        info(s, s.fanOn ? 'Wet skin plus fan: evaporation cools fast' : 'Skin soaked. Now fan it');
      }
      break;
    case 'foam':
      if (!s.inShade) {
        if (near(p, s.patient, 80)) needShade();
        break;
      }
      if (onBody) {
        s.foam = true;
        it.used = true;
        it.n = 0;
        sfx(s, 'drop');
        good(s, 'Foam pad underneath: the ground stops stealing heat');
        return;
      }
      break;
    case 'bag':
      if (!s.inShade) {
        if (near(p, s.patient, 80)) needShade();
        break;
      }
      if (onBody) {
        if (s.gear.length) {
          bad(s, 'Wet clothes off first or the bag soaks through');
          break;
        }
        if (!s.foam) info(s, 'Bag on. Still needs a pad under: the ground is cold');
        else good(s, 'Wrapped in a dry sleeping bag');
        s.bagged = true;
        it.used = true;
        it.n = 0;
        sfx(s, 'drop');
        return;
      }
      break;
    case 'hat':
      if (s.inShade && near(p, BODY.head, 40)) {
        s.hatted = true;
        it.used = true;
        it.n = 0;
        sfx(s, 'drop');
        good(s, 'Head covered: big heat loss stopped');
        return;
      }
      break;
    case 'heatpack':
      if (!s.inShade) break;
      if (onBody) {
        const core = [BODY.armL, BODY.armR, BODY.chest, BODY.groin, BODY.neck].some((z) => near(p, z, 28));
        if (!core) {
          info(s, 'Warm the core first: armpits, chest, groin');
          break;
        }
        s.packs.push({ x: p.x, y: p.y });
        consume(s, i);
        sfx(s, 'drop');
        good(s, 'Warm pack on the core, wrapped so it can\'t burn');
        returnItem(s, i);
        return;
      }
      break;
    case 'cocoa':
      if (atMouth || (s.inShade && near(p, BODY.head, 50))) {
        if (s.drank) break;
        s.drank = true;
        s.temp += 0.15;
        it.used = true;
        it.n = 0;
        sfx(s, 'drop');
        good(s, 'He\'s alert and can swallow: warm sweet drink');
        return;
      }
      break;
    case 'flask':
      if (atMouth || (s.inShade && near(p, BODY.head, 50))) {
        bad(s, 'No alcohol: it opens skin vessels and dumps core heat');
      }
      break;
    default:
      break;
  }
  returnItem(s, i);
}
