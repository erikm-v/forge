import type { SfxName } from '@/src/audio/sfx';
import type { Pt } from '../shared/scene';
import type { CprVariant } from './variants';

/* Pure CPR / choking simulation: state + tick + pointer actions. No React. */

export const VBW = 400;
export const VBH = 640;

/** pixels (viewBox units) of drag per cm of chest depth */
export const PX_PER_CM = 10;

export type Mode = 'stand' | 'floor' | 'infant';
export type Step =
  // standing adult choking
  | 'assess'
  | 'lean'
  | 'blows'
  | 'fist'
  | 'thrusts'
  | 'lower'
  // floor
  | 'check'
  | 'call'
  | 'hands'
  | 'compress'
  | 'airway'
  | 'breaths'
  | 'aedOn'
  | 'aedBare'
  | 'aedDry'
  | 'aedPads'
  | 'aedPlug'
  | 'aedAnalyze'
  | 'aedShock'
  // infant choking
  | 'infPlace'
  | 'infTilt'
  | 'infSlaps'
  | 'infTurn'
  | 'infFingers'
  | 'infThrusts'
  | 'infRemove'
  | 'done';

export type Patient = 'adult' | 'child' | 'infant' | 'pregnant';
type Phase = 'comp' | 'breaths' | 'aed';

export type Ev =
  | { t: 'sfx'; name: SfxName; vol?: number }
  | { t: 'bad'; text: string }
  | { t: 'good'; text: string }
  | { t: 'info'; text: string }
  | { t: 'coach'; text: string }
  | { t: 'fail'; text: string }
  | { t: 'step' }
  | { t: 'won' };

/* ---------------- geometry ---------------- */

/** floor scene: lower half of the sternum (body-local coords, adult size) */
export const CHEST: Pt = { x: 200, y: 290 };
/** standing scene: hips are the lean pivot */
export const HIP: Pt = { x: 200, y: 384 };
/** body-local landmarks on the standing patient (lean 0) */
export const STAND = {
  shoulder: { x: 196, y: 236 },
  blades: { x: 172, y: 268 },
  head: { x: 214, y: 170 },
  mouth: { x: 240, y: 180 },
  sternum: { x: 238, y: 284 },
  xiphoid: { x: 238, y: 308 },
  abdomen: { x: 242, y: 338 },
  navel: { x: 244, y: 356 },
};
/** floor-local landmarks (adult size, before patient scale) */
export const FLOOR = {
  head: { x: 200, y: 140 },
  mouth: { x: 200, y: 162 },
  notch: { x: 200, y: 212 },
  nipY: 262,
  xiphoid: { x: 200, y: 324 },
  navel: { x: 200, y: 384 },
  padR: { x: 160, y: 236 },
  padL: { x: 266, y: 314 },
  infantTarget: { x: 200, y: 276 },
};
/** infant-on-forearm scene: rescuer's forearm pivots at the elbow */
export const ELBOW: Pt = { x: 70, y: 360 };
/** the forearm scene is drawn at this scale */
export const INF_K = 1.5;
export const INF = {
  /** arm-frame coordinates (x along the forearm, y up is negative) */
  blades: { x: 150, y: -34 },
  chest: { x: 146, y: -32 },
  belly: { x: 112, y: -30 },
  head: { x: 196, y: -26 },
  mouth: { x: 214, y: -22 },
  cradle: { x: 220, y: 200 },
};

export const UI = {
  phone: { x: 56, y: 584, r: 34 },
  handsHome: { x: 56, y: 486 },
  fistHome: { x: 334, y: 540 },
  towelHome: { x: 214, y: 596 },
  swap: { x: 334, y: 594, r: 36 },
  aed: { x: 294, y: 428, w: 100, h: 118 },
  aedPower: { x: 318, y: 452 },
  aedShock: { x: 370, y: 452 },
  aedSocket: { x: 344, y: 534 },
  padHome: [
    { x: 318, y: 496 },
    { x: 370, y: 496 },
  ] as Pt[],
  plugHome: { x: 300, y: 590 },
  inset: { x: 280, y: 64, w: 112, h: 112 },
  bystander: { x: 316, y: 332 },
};

/* ---------------- state ---------------- */

export type Held =
  | { k: 'hands'; x: number; y: number }
  | { k: 'fist'; x: number; y: number }
  | { k: 'lean' }
  | { k: 'thrust'; from: Pt }
  | { k: 'lower'; y0: number }
  | { k: 'press'; y0: number }
  | { k: 'tilt'; y0: number; t0: number }
  | { k: 'obj'; x: number; y: number }
  | { k: 'breath' }
  | { k: 'shirt'; y0: number }
  | { k: 'towel'; x: number; y: number; last: Pt }
  | { k: 'pad'; i: number; x: number; y: number }
  | { k: 'plug'; x: number; y: number }
  | { k: 'baby'; x: number; y: number }
  | { k: 'arm'; y0: number; a0: number }
  | { k: 'flip'; y0: number }
  | null;

export type Cfg = {
  start: 'choke' | 'collapse' | 'infantChoke';
  patient: Patient;
  plan: Phase[];
  compsPerSet: number;
  handsOnly: boolean;
  /** depth band that counts as good, cm */
  ok: [number, number];
  /** green band drawn on the gauge, cm */
  band: [number, number];
  minCount: number;
  scale: number;
};

export type Sim = {
  v: CprVariant | undefined;
  c: Cfg;
  t: number;
  mode: Mode;
  step: Step;
  ev: Ev[];
  mistakes: number;
  held: Held;
  // choking (standing)
  coughT: number;
  asked: boolean;
  lean: number;
  blows: number;
  thrusts: number;
  round: number;
  hitAnim: number;
  hitAt: Pt;
  fist: Pt | null;
  objFly: number;
  lowerK: number;
  // floor
  checked: boolean;
  called: boolean;
  hands: Pt | null;
  pressing: boolean;
  depthTarget: number;
  depth: number;
  cphase: 'idle' | 'down' | 'up';
  peak: number;
  minAfter: number;
  comps: number;
  setTarget: number;
  times: number[];
  rate: number | null;
  total: number;
  good: number;
  lastDepth: number;
  lastGrade: 'good' | 'shallow' | 'deep' | 'slow' | 'fast' | 'lean' | null;
  runs: { shallow: number; deep: number; slow: number; fast: number; lean: number; good: number };
  lastComp: number;
  pauseWarned: boolean;
  resumeBy: number;
  setStats: { n: number; depth: number; rate: number; rn: number };
  planI: number;
  cycle: number;
  // airway & breaths
  tilt: number;
  mouthObj: boolean;
  breaths: number;
  breathHold: number;
  chestRise: number;
  breathTry: number;
  // AED
  aed: { here: number; on: boolean; shirt: number; wet: number; pads: (Pt | null)[]; plugged: boolean; analyze: number; charge: number; shocked: boolean; flash: number };
  towel: Pt;
  bystander: number;
  bystanderTimes: number;
  // fatigue
  clock: number;
  swapped: boolean;
  swapT: number;
  // infant choking
  baby: Pt | null;
  babyOn: boolean;
  armAngle: number;
  faceDown: boolean;
  fingers: Pt | null;
  // misc
  promptT: number;
  doneT: number;
};

function cfgFor(v: CprVariant | undefined): Cfg {
  const start = v?.start ?? 'choke';
  const patient: Patient = v?.patient ?? 'adult';
  const aed = v?.aed ?? (patient === 'adult' || patient === 'pregnant');
  const handsOnly = !!v?.handsOnly;
  let plan: Phase[];
  if (handsOnly) plan = aed ? ['comp', 'aed', 'comp'] : ['comp', 'comp'];
  else if (v?.tired) plan = ['comp', 'breaths', 'comp', 'breaths', 'comp'];
  else if (aed) plan = ['comp', 'breaths', 'comp', 'aed', 'comp'];
  else plan = ['comp', 'breaths', 'comp'];
  const infant = patient === 'infant';
  const child = patient === 'child';
  return {
    start,
    patient,
    plan,
    compsPerSet: handsOnly ? 40 : 30,
    handsOnly,
    // AHA: adult at least 5 cm (2 in), not more than 6 cm (2.4 in). Child about 5 cm. Infant about 4 cm.
    ok: infant ? [3.3, 4.8] : child ? [4.3, 6.2] : [4.6, 6.4],
    band: infant ? [3.6, 4.4] : child ? [4.6, 5.6] : [5, 6],
    minCount: infant ? 1.6 : 2.2,
    scale: infant ? 0.56 : child ? 0.78 : 1,
  };
}

export function freshSim(v: CprVariant | undefined): Sim {
  const c = cfgFor(v);
  const mode: Mode = c.start === 'choke' ? 'stand' : c.start === 'infantChoke' ? 'infant' : 'floor';
  const step: Step = c.start === 'choke' ? 'assess' : c.start === 'infantChoke' ? 'infPlace' : 'check';
  return {
    v,
    c,
    t: 0,
    mode,
    step,
    ev: [],
    mistakes: 0,
    held: null,
    coughT: c.start === 'choke' ? 3.6 : 0,
    asked: false,
    lean: 0,
    blows: 0,
    thrusts: 0,
    round: 1,
    hitAnim: 0,
    hitAt: { x: 0, y: 0 },
    fist: null,
    objFly: 0,
    lowerK: 0,
    checked: false,
    called: false,
    hands: null,
    pressing: false,
    depthTarget: 0,
    depth: 0,
    cphase: 'idle',
    peak: 0,
    minAfter: 0,
    comps: 0,
    setTarget: c.compsPerSet,
    times: [],
    rate: null,
    total: 0,
    good: 0,
    lastDepth: 0,
    lastGrade: null,
    runs: { shallow: 0, deep: 0, slow: 0, fast: 0, lean: 0, good: 0 },
    lastComp: -1,
    pauseWarned: false,
    resumeBy: -1,
    setStats: { n: 0, depth: 0, rate: 0, rn: 0 },
    planI: 0,
    cycle: 0,
    tilt: 0,
    mouthObj: c.start === 'choke',
    breaths: 0,
    breathHold: -1,
    chestRise: 0,
    breathTry: 0,
    aed: { here: 0, on: false, shirt: 1, wet: v?.wetChest ? 1 : 0, pads: [null, null], plugged: false, analyze: 0, charge: 0, shocked: false, flash: 0 },
    towel: { ...UI.towelHome },
    bystander: 0,
    bystanderTimes: 0,
    clock: v?.tired ? 90 : 0,
    swapped: false,
    swapT: 0,
    baby: { ...INF.cradle },
    babyOn: false,
    armAngle: 0,
    faceDown: false,
    fingers: null,
    promptT: 0,
    doneT: 0,
  };
}

/* ---------------- helpers ---------------- */

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const d = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
const sfx = (s: Sim, name: SfxName, vol?: number) => s.ev.push({ t: 'sfx', name, vol });
const bad = (s: Sim, text: string) => {
  s.mistakes++;
  s.ev.push({ t: 'bad', text });
};
const go = (s: Sim, step: Step) => {
  s.step = step;
  s.promptT = 0;
  s.ev.push({ t: 'step' });
};

/** body-local (adult) floor coords -> world, given patient scale */
export function fw(s: Sim, p: Pt): Pt {
  const k = s.c.scale;
  return { x: CHEST.x + (p.x - CHEST.x) * k, y: CHEST.y + (p.y - CHEST.y) * k };
}
function fl(s: Sim, p: Pt): Pt {
  const k = s.c.scale;
  return { x: CHEST.x + (p.x - CHEST.x) / k, y: CHEST.y + (p.y - CHEST.y) / k };
}
/** standing-local -> world, rotated by the lean around the hips */
export function sw(s: Sim, p: Pt, lean = s.lean): Pt {
  const a = (lean * Math.PI) / 180;
  const dx = p.x - HIP.x;
  const dy = p.y - HIP.y;
  return { x: HIP.x + dx * Math.cos(a) - dy * Math.sin(a), y: HIP.y + dx * Math.sin(a) + dy * Math.cos(a) };
}
/** infant arm frame -> world */
export function aw(s: Sim, p: Pt): Pt {
  const a = (s.armAngle * Math.PI) / 180;
  const x = p.x * INF_K;
  const y = p.y * INF_K;
  return { x: ELBOW.x + x * Math.cos(a) - y * Math.sin(a), y: ELBOW.y + x * Math.sin(a) + y * Math.cos(a) };
}

export function handTarget(s: Sim): Pt {
  return fw(s, s.c.patient === 'infant' ? FLOOR.infantTarget : CHEST);
}

/** chapter list for the progress pips */
export function chapters(s: Sim): string[] {
  if (s.c.start === 'infantChoke') return ['Position', 'Back slaps', 'Chest thrusts', 'Clear'];
  const out: string[] = [];
  if (s.c.start === 'choke') out.push('Choking');
  out.push('Check & call');
  out.push('CPR');
  if (s.c.plan.includes('aed')) out.push('AED');
  return out;
}
export function chapterIndex(s: Sim): number {
  const st = s.step;
  if (s.c.start === 'infantChoke') {
    if (st === 'infPlace' || st === 'infTilt') return 0;
    if (st === 'infSlaps') return 1;
    if (st === 'infRemove' || st === 'done') return 3;
    return 2;
  }
  const off = s.c.start === 'choke' ? 1 : 0;
  if (s.mode === 'stand') return 0;
  if (st === 'check' || st === 'call') return off;
  if (st.startsWith('aed')) return off + 2;
  if (st === 'done') return chapters(s).length - 1;
  if (s.aed.shocked || (s.c.plan.includes('aed') && s.planI > s.c.plan.indexOf('aed'))) return off + 2;
  return off + 1;
}

export function quality(s: Sim) {
  return s.total ? s.good / s.total : 1;
}

/* ---------------- flow ---------------- */

function startPhase(s: Sim) {
  const ph = s.c.plan[s.planI];
  if (ph === undefined) {
    if (s.v?.tired && !s.swapped) bad(s, 'Never swapped. Tired compressions go shallow');
    go(s, 'done');
    s.ev.push({ t: 'won' });
    return;
  }
  if (ph === 'comp') {
    s.comps = 0;
    s.setTarget = s.planI === s.c.plan.length - 1 && s.c.plan.length > 2 ? Math.min(30, s.c.compsPerSet) : s.c.compsPerSet;
    s.setStats = { n: 0, depth: 0, rate: 0, rn: 0 };
    s.times = [];
    s.rate = null;
    go(s, 'compress');
  } else if (ph === 'breaths') {
    s.cycle++;
    s.tilt = 0;
    s.breaths = 0;
    s.breathTry = 0;
    s.pauseWarned = false;
    go(s, 'airway');
  } else {
    s.aed.here = 0.001;
    sfx(s, 'whoosh');
    s.ev.push({ t: 'info', text: 'A helper brings the AED. Use it now' });
    go(s, 'aedOn');
  }
}
function nextPhase(s: Sim) {
  s.planI++;
  startPhase(s);
}

function endSet(s: Sim) {
  const st = s.setStats;
  if (s.v?.blind && st.n) {
    const dep = (st.depth / st.n).toFixed(1);
    const rate = st.rn ? Math.round(st.rate / st.rn) : 0;
    s.ev.push({ t: 'coach', text: `Set: ${rate || '?'} /min, ${dep} cm average` });
  }
  if (s.total >= 30 && quality(s) < 0.35) {
    s.ev.push({ t: 'fail', text: `Only ${Math.round(quality(s) * 100)}% of compressions were deep enough, on the beat and fully released. That barely moves blood.` });
    return;
  }
  nextPhase(s);
}

/** one compression just bottomed out at `peak` cm */
function register(s: Sim, peak: number) {
  const now = s.t;
  const prev = s.times[s.times.length - 1];
  s.times.push(now);
  if (s.times.length > 6) s.times.shift();
  const iv: number[] = [];
  for (let i = 1; i < s.times.length; i++) {
    const g = s.times[i] - s.times[i - 1];
    if (g < 1.6) iv.push(g);
    else iv.length = 0;
  }
  s.rate = iv.length >= 2 ? 60 / (iv.reduce((a, b) => a + b, 0) / iv.length) : prev !== undefined && now - prev < 1.6 ? 60 / (now - prev) : null;
  s.comps++;
  s.total++;
  s.lastComp = now;
  s.resumeBy = -1;
  s.lastDepth = peak;
  s.setStats.n++;
  s.setStats.depth += peak;
  if (s.rate !== null && iv.length >= 2) {
    s.setStats.rate += s.rate;
    s.setStats.rn++;
  }
  const [lo, hi] = s.c.ok;
  const rateOk = s.rate === null || iv.length < 2 || (s.rate >= 97 && s.rate <= 126);
  let grade: Sim['lastGrade'] = 'good';
  if (peak < lo) grade = 'shallow';
  else if (peak > hi) grade = 'deep';
  else if (!rateOk) grade = (s.rate ?? 110) < 100 ? 'slow' : 'fast';
  s.lastGrade = grade;
  const r = s.runs;
  if (grade === 'good') {
    s.good++;
    r.good++;
    r.shallow = r.deep = r.slow = r.fast = 0;
    if (r.good === 12) s.ev.push({ t: 'good', text: 'Solid rhythm. Keep it there' });
  } else {
    r.good = 0;
    const name = grade as 'shallow' | 'deep' | 'slow' | 'fast';
    r[name]++;
    const blind = !!s.v?.blind;
    const tips: Record<typeof name, string> = {
      shallow: s.v?.tired && !s.swapped && s.clock > 120 ? 'Tired arms go shallow: swap now' : s.c.patient === 'infant' ? 'Deeper: about 4 cm (1.5 in), 1/3 of the chest' : s.c.patient === 'child' ? 'Deeper: about 5 cm (2 in), 1/3 of the chest' : 'Push harder: at least 5 cm (2 in)',
      deep: s.c.patient === 'infant' ? 'Too deep for a baby: about 4 cm' : 'Too deep: no more than 6 cm (2.4 in)',
      slow: 'Faster: 100 to 120 a minute',
      fast: 'Slower: past 120 your pushes get shallow',
    };
    if (r[name] >= (blind ? 5 : 3)) {
      r[name] = 0;
      s.ev.push({ t: 'coach', text: tips[name] });
    }
  }
  sfx(s, 'tap', 0.5);
  if (s.comps >= s.setTarget) {
    s.pressing = false;
    s.depthTarget = 0;
    s.held = null;
    endSet(s);
  }
}

function markLean(s: Sim) {
  // the previous push never let the chest come back up
  if (s.lastGrade === 'good') s.good = Math.max(0, s.good - 1);
  s.lastGrade = 'lean';
  s.runs.lean++;
  if (s.runs.lean >= 2) {
    s.runs.lean = 0;
    s.ev.push({ t: 'coach', text: 'Let the chest rise all the way. Don\'t lean' });
  }
}

function strength(s: Sim) {
  if (!s.v?.tired || s.swapped) return 1;
  return s.clock < 120 ? 1 : Math.max(0.6, 1 - (s.clock - 120) * 0.014);
}

/* ---------------- tick ---------------- */

export function tick(s: Sim, dt: number, playing: boolean) {
  s.t += dt;
  s.promptT += dt;
  s.hitAnim = Math.max(0, s.hitAnim - dt * 3);
  if (s.objFly > 0 && s.objFly < 1) s.objFly = Math.min(1, s.objFly + dt * 1.6);
  if (s.aed.here > 0 && s.aed.here < 1) s.aed.here = Math.min(1, s.aed.here + dt * 2.5);
  s.aed.flash += dt;
  if (!playing) {
    s.depth += (0 - s.depth) * Math.min(1, dt * 20);
    return;
  }

  // standing: cough timer and collapse sag
  if (s.mode === 'stand') {
    if (s.step === 'assess' && s.coughT > 0) {
      const before = s.coughT;
      s.coughT = Math.max(0, s.coughT - dt);
      if (Math.floor(before * 1.6) !== Math.floor(s.coughT * 1.6) && s.coughT > 0) sfx(s, 'thud', 0.25);
      if (s.coughT === 0) s.ev.push({ t: 'info', text: 'Gone silent. Hands at the throat' });
    }
    if (s.step === 'lower' && !(s.held && s.held.k === 'lower')) s.lowerK = Math.min(0.25, s.lowerK + dt * 0.3);
    if (s.step === 'thrusts' || s.step === 'fist') s.lean += (10 - s.lean) * Math.min(1, dt * 3);
  }

  // compression spring
  const k = s.pressing ? 28 : 16;
  s.depth += (s.depthTarget - s.depth) * Math.min(1, dt * k);
  if (s.step === 'compress' || s.step === 'infThrusts') detect(s);

  // fatigue clock runs while you work the chest
  if (s.mode === 'floor' && s.v?.tired && (s.step === 'compress' || s.step === 'airway' || s.step === 'breaths')) {
    if (s.swapT > 0) s.swapT = Math.max(0, s.swapT - dt);
    else s.clock += dt;
    if (!s.swapped && s.clock >= 120 && s.clock - dt < 120) s.ev.push({ t: 'info', text: '2:00. Arms are burning: swap now' });
    if (!s.swapped && s.clock >= 150 && s.clock - dt < 150) bad(s, 'Past 2:30 without a swap. Depth is fading');
  }

  // pauses off the chest
  if (s.mode === 'floor' && (s.step === 'airway' || s.step === 'breaths') && s.lastComp >= 0 && !s.pauseWarned && s.t - s.lastComp > 10) {
    s.pauseWarned = true;
    bad(s, 'Over 10 s off the chest. Keep breath pauses short');
  }
  if (s.step === 'compress' && s.resumeBy > 0 && s.t > s.resumeBy) {
    s.resumeBy = -1;
    bad(s, 'Restart compressions right after the shock');
  }

  // breath hold
  if (s.step === 'breaths' && s.breathHold >= 0) {
    s.breathHold += dt;
    s.chestRise = Math.min(1, s.breathHold / (s.c.patient === 'infant' ? 0.7 : 0.9));
    if (s.breathHold > 2.2) endBreath(s);
  } else s.chestRise = Math.max(0, s.chestRise - dt * 1.4);

  // AED
  if (s.step === 'aedAnalyze') {
    if (s.v?.bystander && s.bystanderTimes === 0 && s.aed.analyze > 0.5) {
      s.bystander = 1;
      s.bystanderTimes = 1;
      s.ev.push({ t: 'info', text: 'A helper is holding his arm!' });
    }
    if (s.bystander > 0) {
      s.promptT = 0;
    } else {
      s.aed.analyze += dt;
      if (s.aed.analyze >= 3.2) {
        if (s.v?.noShock) {
          s.ev.push({ t: 'info', text: 'AED: "No shock advised. Start CPR."' });
          s.resumeBy = s.t + 10;
          nextPhase(s);
        } else {
          s.aed.charge = 0;
          go(s, 'aedShock');
          sfx(s, 'beep', 0.6);
        }
      }
    }
  }
  if (s.step === 'aedShock') {
    s.aed.charge = Math.min(1, s.aed.charge + dt / 1.6);
    if (s.v?.bystander && s.bystanderTimes === 1 && s.aed.charge > 0.6) {
      s.bystander = 1;
      s.bystanderTimes = 2;
    }
  }
}

function detect(s: Sim) {
  const dep = s.depth;
  const RECOIL = 0.6;
  if (s.cphase === 'idle') {
    if (dep > s.c.minCount) {
      s.cphase = 'down';
      s.peak = dep;
    }
  } else if (s.cphase === 'up') {
    s.minAfter = Math.min(s.minAfter, dep);
    if (dep < RECOIL) s.cphase = 'idle';
    else if (dep > s.minAfter + 1.0 && dep > s.c.minCount) {
      // pushed again before the chest came all the way back up
      if (s.step === 'compress') markLean(s);
      s.cphase = 'down';
      s.peak = dep;
    }
  } else {
    s.peak = Math.max(s.peak, dep);
    if (dep < s.peak - 1.0) {
      s.cphase = 'up';
      s.minAfter = dep;
      if (s.step === 'compress') register(s, s.peak);
      else infThrust(s, s.peak);
    }
  }
}

function endBreath(s: Sim) {
  const h = s.breathHold;
  s.breathHold = -1;
  s.held = null;
  const inf = s.c.patient === 'infant';
  if (h < (inf ? 0.35 : 0.5)) {
    s.ev.push({ t: 'coach', text: 'Too short: the chest didn\'t rise. About 1 second' });
    return;
  }
  s.breathTry++;
  if (h > (inf ? 1.5 : 1.8)) bad(s, inf ? 'Too much air for a baby: gentle 1-second puffs' : 'Too long: extra air goes into the stomach. 1 second each');
  else s.ev.push({ t: 'good', text: inf ? 'Small puff, chest rose' : 'Chest rose' });
  s.breaths++;
  sfx(s, 'whoosh', 0.4);
  if (s.breaths >= 2) {
    s.resumeBy = -1;
    nextPhase(s);
  }
}

function infThrust(s: Sim, peak: number) {
  if (peak < 2.6) {
    s.ev.push({ t: 'coach', text: 'Firmer: about 4 cm (1.5 in), 1/3 of the chest' });
    return;
  }
  if (peak > 5.2) bad(s, 'Too hard for a baby: about 4 cm');
  s.thrusts++;
  sfx(s, 'thud', 0.5);
  if (s.round === 2 && s.thrusts === 3) {
    s.objFly = 0.001;
    s.mouthObj = true;
    s.ev.push({ t: 'good', text: 'It moved! You can see it in the mouth' });
    s.pressing = false;
    s.depthTarget = 0;
    s.held = null;
    go(s, 'infRemove');
    return;
  }
  if (s.thrusts >= 5) {
    s.round++;
    s.blows = 0;
    s.thrusts = 0;
    s.pressing = false;
    s.depthTarget = 0;
    s.held = null;
    s.ev.push({ t: 'info', text: 'Still stuck. Flip face down: 5 more back slaps' });
    go(s, 'infTurn');
  }
}

/* ---------------- pointer ---------------- */

const near = (p: Pt, q: Pt, r: number) => d(p, q) <= r;

export function down(s: Sim, p: Pt): boolean {
  s.held = null;
  switch (s.step) {
    case 'assess': {
      const head = sw(s, STAND.head);
      if (near(p, head, 46)) {
        if (s.coughT > 0) {
          s.ev.push({ t: 'info', text: '"*cough* ...stuck... *cough*" A strong cough: keep them coughing' });
        } else {
          s.asked = true;
          s.ev.push({ t: 'good', text: '"Are you choking?" A nod. No words, no cough' });
          go(s, 'lean');
        }
        return false;
      }
      if (near(p, sw(s, STAND.blades), 50) || near(p, sw(s, STAND.abdomen), 50)) {
        if (s.coughT > 0) bad(s, 'They can still cough hard. Let the cough work');
        else s.ev.push({ t: 'info', text: 'Ask first: "Are you choking? Can I help?"' });
        return false;
      }
      return false;
    }
    case 'lean':
      if (near(p, sw(s, STAND.shoulder), 70) || near(p, sw(s, STAND.head), 50)) {
        s.held = { k: 'lean' };
        sfx(s, 'pickup', 0.5);
        return true;
      }
      return false;
    case 'blows': {
      const z = sw(s, STAND.blades);
      if (near(p, z, 30)) {
        s.blows++;
        s.hitAnim = 1;
        s.hitAt = z;
        sfx(s, 'thud', 0.8);
        if (s.blows >= 5) {
          s.ev.push({ t: 'info', text: s.c.patient === 'pregnant' ? 'Still stuck. Now 5 chest thrusts' : 'Still stuck. Now 5 abdominal thrusts' });
          go(s, s.fist ? 'thrusts' : 'fist');
          s.thrusts = 0;
        }
        return false;
      }
      const head = sw(s, STAND.head);
      if (near(p, head, 40) || near(p, sw(s, { x: 196, y: 208 }), 22)) bad(s, 'Never hit the head or neck. Between the shoulder blades');
      else if (p.x < 260 && p.y > 180 && p.y < 420) s.ev.push({ t: 'coach', text: 'Between the shoulder blades, heel of your hand' });
      return false;
    }
    case 'fist':
      if (near(p, UI.fistHome, 46) || (s.fist && near(p, s.fist, 34))) {
        s.held = { k: 'fist', x: p.x, y: p.y };
        s.fist = null;
        sfx(s, 'pickup');
        return true;
      }
      return false;
    case 'thrusts':
      if (s.fist && near(p, s.fist, 60)) {
        s.held = { k: 'thrust', from: p };
        return true;
      }
      return false;
    case 'lower':
      if (p.x > 120 && p.x < 300 && p.y > 120 && p.y < 460) {
        s.held = { k: 'lower', y0: p.y };
        return true;
      }
      return false;
    case 'check': {
      const sh1 = fw(s, { x: 140, y: 214 });
      const sh2 = fw(s, { x: 260, y: 214 });
      const head = fw(s, FLOOR.head);
      const foot = fw(s, { x: 200, y: 560 });
      const r = 44 * Math.max(0.7, s.c.scale);
      if (near(p, sh1, r) || near(p, sh2, r) || near(p, head, r) || (s.c.patient === 'infant' && near(p, foot, 50))) {
        s.checked = true;
        sfx(s, 'tap');
        s.ev.push({
          t: 'good',
          text: s.c.patient === 'infant' ? 'No response. Not breathing, only gasps' : '"Are you OK?" No response. Only gasping: that is not breathing',
        });
        go(s, 'call');
      }
      return false;
    }
    case 'call':
      if (near(p, UI.phone, UI.phone.r + 8)) {
        s.called = true;
        sfx(s, 'beep', 0.6);
        s.ev.push({
          t: 'good',
          text: s.c.handsOnly ? '911 on speaker: "Push hard and fast, center of the chest"' : s.c.plan.includes('aed') ? '911 on speaker. "Someone get the AED!"' : '911 on speaker. Start CPR',
        });
        go(s, 'hands');
      } else if (p.y > 150 && p.y < 440 && p.x > 110 && p.x < 290) s.ev.push({ t: 'info', text: 'Call 911 first (speakerphone), then push' });
      return false;
    case 'hands':
      if (near(p, UI.handsHome, 48)) {
        s.held = { k: 'hands', x: p.x, y: p.y };
        sfx(s, 'pickup');
        return true;
      }
      return false;
    case 'compress': {
      if (s.v?.tired && near(p, UI.swap, UI.swap.r + 6)) {
        trySwap(s);
        return false;
      }
      if (s.swapT > 0) return false;
      s.pressing = true;
      s.held = { k: 'press', y0: p.y - (s.depth * PX_PER_CM) / strength(s) };
      return true;
    }
    case 'airway': {
      const ins = UI.inset;
      const inInset = p.x > ins.x - 10 && p.x < ins.x + ins.w + 10 && p.y > ins.y - 10 && p.y < ins.y + ins.h + 10;
      const head = fw(s, FLOOR.head);
      if (s.tilt >= tiltRange(s)[0] && s.mouthObj) {
        const obj = mouthObjPos();
        if (inInset && near(p, obj, 22)) {
          s.held = { k: 'obj', x: p.x, y: p.y };
          sfx(s, 'pickup');
          return true;
        }
      }
      if (inInset || near(p, head, 48 * Math.max(0.7, s.c.scale))) {
        s.held = { k: 'tilt', y0: p.y, t0: s.tilt };
        return true;
      }
      return false;
    }
    case 'breaths': {
      const head = fw(s, FLOOR.head);
      const ins = UI.inset;
      const inInset = p.x > ins.x && p.x < ins.x + ins.w && p.y > ins.y && p.y < ins.y + ins.h;
      if (inInset || near(p, head, 52 * Math.max(0.7, s.c.scale))) {
        s.held = { k: 'breath' };
        s.breathHold = 0;
        return true;
      }
      if (p.y > 200 && p.y < 440) s.ev.push({ t: 'info', text: 'Hold on the mouth to breathe: about 1 second' });
      return false;
    }
    case 'aedOn':
      if (near(p, UI.aedPower, 26)) {
        s.aed.on = true;
        sfx(s, 'beep', 0.7);
        s.ev.push({ t: 'info', text: 'AED: "Expose the chest. Apply pads."' });
        go(s, 'aedBare');
      } else if (near(p, UI.aedShock, 22)) s.ev.push({ t: 'info', text: 'Power it on first. It talks you through it' });
      return false;
    case 'aedBare':
      if (p.x > 130 && p.x < 270 && p.y > 200 && p.y < 430) {
        s.held = { k: 'shirt', y0: p.y };
        return true;
      }
      return false;
    case 'aedDry':
      if (near(p, s.towel, 40)) {
        s.held = { k: 'towel', x: p.x, y: p.y, last: p };
        sfx(s, 'pickup');
        return true;
      }
      if (near(p, UI.padHome[0], 26) || near(p, UI.padHome[1], 26)) s.ev.push({ t: 'coach', text: 'Pads won\'t stick to a wet chest. Dry it first' });
      return false;
    case 'aedPads':
      for (let i = 0; i < 2; i++) {
        if (s.aed.pads[i]) continue;
        if (near(p, UI.padHome[i], 30)) {
          s.held = { k: 'pad', i, x: p.x, y: p.y };
          sfx(s, 'pickup');
          return true;
        }
      }
      return false;
    case 'aedPlug':
      if (near(p, UI.plugHome, 34)) {
        s.held = { k: 'plug', x: p.x, y: p.y };
        sfx(s, 'pickup');
        return true;
      }
      return false;
    case 'aedAnalyze':
    case 'aedShock': {
      if (s.bystander > 0 && near(p, UI.bystander, 44)) {
        s.bystander = 0;
        sfx(s, 'tap');
        s.ev.push({ t: 'good', text: '"Everyone clear!" The helper lets go' });
        return false;
      }
      if (s.step === 'aedShock' && near(p, UI.aedShock, 28)) {
        if (s.aed.charge < 1) {
          s.ev.push({ t: 'info', text: 'Charging...' });
          return false;
        }
        if (s.bystander > 0) {
          s.ev.push({ t: 'fail', text: 'You shocked with someone touching him. Always shout "Clear!" and LOOK before pressing.' });
          return false;
        }
        s.aed.shocked = true;
        s.aed.flash = 0;
        sfx(s, 'spark');
        s.ev.push({ t: 'info', text: 'Shock delivered. Start compressions now' });
        s.resumeBy = s.t + 10;
        nextPhase(s);
        return false;
      }
      const onBody = p.x > 110 && p.x < 290 && p.y > 100 && p.y < 450;
      if (onBody) {
        if (s.step === 'aedAnalyze') {
          bad(s, 'Hands off! Touching spoils the analysis');
          s.aed.analyze = 0;
        } else bad(s, 'Never touch the patient while it charges or shocks');
      }
      return false;
    }
    case 'infPlace':
      if (s.baby && near(p, s.baby, 60)) {
        s.held = { k: 'baby', x: p.x, y: p.y };
        sfx(s, 'pickup');
        return true;
      }
      return false;
    case 'infTilt': {
      const hand = aw(s, { x: 230, y: 0 });
      if (near(p, hand, 70) || near(p, aw(s, INF.head), 60)) {
        s.held = { k: 'arm', y0: p.y, a0: s.armAngle };
        return true;
      }
      return false;
    }
    case 'infSlaps': {
      const z = aw(s, INF.blades);
      if (near(p, z, 32)) {
        if (s.armAngle < 8) {
          s.ev.push({ t: 'coach', text: 'Head lower than the chest first, so it can fall out' });
          return false;
        }
        s.blows++;
        s.hitAnim = 1;
        s.hitAt = z;
        sfx(s, 'thud', 0.6);
        if (s.blows >= 5) {
          s.ev.push({ t: 'info', text: 'Still stuck. Turn the baby face up' });
          go(s, 'infTurn');
        }
        return false;
      }
      if (near(p, aw(s, INF.head), 34)) bad(s, 'Never strike the head. Between the shoulder blades');
      return false;
    }
    case 'infTurn':
      if (near(p, aw(s, { x: 140, y: -30 }), 110)) {
        s.held = { k: 'flip', y0: p.y };
        return true;
      }
      return false;
    case 'infFingers':
      if (near(p, UI.handsHome, 48) || (s.fingers && near(p, s.fingers, 30))) {
        s.held = { k: 'hands', x: p.x, y: p.y };
        s.fingers = null;
        sfx(s, 'pickup');
        return true;
      }
      return false;
    case 'infThrusts':
      s.pressing = true;
      s.held = { k: 'press', y0: p.y - s.depth * PX_PER_CM };
      return true;
    case 'infRemove': {
      const m = aw(s, INF.mouth);
      if (near(p, m, 44)) {
        s.mouthObj = false;
        sfx(s, 'snap');
        s.ev.push({ t: 'good', text: 'Out! A big cry: that is good air' });
        go(s, 'done');
        s.ev.push({ t: 'won' });
      }
      return false;
    }
    default:
      return false;
  }
}

function trySwap(s: Sim) {
  if (s.swapped) return;
  if (s.clock < 110) {
    s.ev.push({ t: 'info', text: 'Not yet. Swap at about 2 minutes' });
    return;
  }
  s.swapped = true;
  s.swapT = 2.2;
  s.pressing = false;
  s.depthTarget = 0;
  s.held = null;
  sfx(s, 'step');
  s.ev.push({ t: 'good', text: 'Swap! Fresh arms take over in 2 s' });
}

export function tiltRange(s: Sim): [number, number] {
  return s.c.patient === 'infant' ? [6, 18] : [22, 45];
}
export function mouthObjPos(): Pt {
  const ins = UI.inset;
  return { x: ins.x + 74, y: ins.y + 70 };
}

export function move(s: Sim, p: Pt) {
  const h = s.held;
  if (!h) return;
  switch (h.k) {
    case 'hands':
    case 'fist':
    case 'pad':
    case 'plug':
    case 'baby':
    case 'obj':
      h.x = p.x;
      h.y = p.y;
      if (h.k === 'baby') s.baby = { x: p.x, y: p.y };
      if (h.k === 'obj' && d(p, mouthObjPos()) > 40) {
        s.mouthObj = false;
        s.held = null;
        sfx(s, 'snap');
        s.ev.push({ t: 'good', text: 'You saw it, you hooked it out' });
        go(s, 'breaths');
      }
      return;
    case 'lean': {
      const a0 = Math.atan2(STAND.shoulder.y - HIP.y, STAND.shoulder.x - HIP.x);
      const a = Math.atan2(p.y - HIP.y, p.x - HIP.x);
      let deg = ((a - a0) * 180) / Math.PI;
      if (deg < -180) deg += 360;
      s.lean = clamp(deg, 0, 62);
      return;
    }
    case 'thrust': {
      const dx = p.x - h.from.x;
      const dy = p.y - h.from.y;
      const m = Math.hypot(dx, dy);
      if (m < 30) return;
      s.held = null;
      const preg = s.c.patient === 'pregnant';
      if (preg) {
        if (dx < -18 && Math.abs(dy) < Math.abs(dx) * 1.2) doThrust(s);
        else s.ev.push({ t: 'coach', text: 'Chest thrusts: pull straight back toward you' });
      } else {
        const upv = -dy;
        const inv = -dx;
        if (upv >= 6 && inv >= -8 && upv + inv >= 26) doThrust(s);
        else if (upv < 6 && dy > 8) s.ev.push({ t: 'coach', text: 'Inward and UP, like a J. Not down' });
        else if (upv < 6) s.ev.push({ t: 'coach', text: 'In AND up: aim under the ribs' });
        else s.ev.push({ t: 'coach', text: 'Pull in toward you and up' });
      }
      return;
    }
    case 'lower': {
      s.lowerK = clamp(0.25 + (p.y - h.y0) / 160, 0.25, 1);
      if (s.lowerK >= 1) {
        s.held = null;
        s.mode = 'floor';
        sfx(s, 'thud', 0.6);
        s.ev.push({ t: 'info', text: 'Down safely. Unresponsive: call and start CPR' });
        go(s, 'call');
      }
      return;
    }
    case 'press':
      s.depthTarget = clamp(((p.y - h.y0) / PX_PER_CM) * (s.step === 'compress' ? strength(s) : 1), 0, 8.5);
      return;
    case 'tilt': {
      const [, hi] = tiltRange(s);
      s.tilt = clamp(h.t0 + (h.y0 - p.y) * 0.55, 0, hi + 22);
      return;
    }
    case 'shirt':
      s.aed.shirt = clamp(1 - (h.y0 - p.y) / 120, 0, 1);
      if (s.aed.shirt <= 0.05) {
        s.aed.shirt = 0;
        s.held = null;
        sfx(s, 'whoosh', 0.5);
        if (s.aed.wet > 0) {
          s.ev.push({ t: 'info', text: 'His chest is soaking wet' });
          go(s, 'aedDry');
        } else go(s, 'aedPads');
      }
      return;
    case 'towel': {
      const onChest = p.x > 130 && p.x < 270 && p.y > 200 && p.y < 400;
      if (onChest) s.aed.wet = Math.max(0, s.aed.wet - d(p, h.last) / 520);
      h.last = p;
      h.x = p.x;
      h.y = p.y;
      s.towel = { x: p.x, y: p.y };
      if (s.aed.wet <= 0) {
        s.held = null;
        s.towel = { ...UI.towelHome };
        s.ev.push({ t: 'good', text: 'Dry. Pads will stick now' });
        go(s, 'aedPads');
      }
      return;
    }
    case 'arm':
      s.armAngle = clamp(h.a0 + ((p.y - h.y0) / 300) * 57, -20, 55);
      return;
    case 'flip':
      if (Math.abs(p.y - h.y0) > 40) {
        s.held = null;
        s.faceDown = !s.faceDown;
        sfx(s, 'whoosh', 0.5);
        if (s.armAngle < 8) s.armAngle = 22;
        if (s.faceDown) {
          s.blows = 0;
          go(s, 'infSlaps');
        } else {
          s.thrusts = 0;
          go(s, s.fingers ? 'infThrusts' : 'infFingers');
        }
      }
      return;
    default:
      return;
  }
}

function doThrust(s: Sim) {
  s.thrusts++;
  s.hitAnim = 1;
  s.hitAt = s.fist ?? s.hitAt;
  sfx(s, 'thud', 0.7);
  if (s.v?.clears && s.round === 2 && s.thrusts === 3) {
    s.objFly = 0.001;
    s.ev.push({ t: 'good', text: 'Out! Coughing and breathing again' });
    go(s, 'done');
    s.ev.push({ t: 'won' });
    return;
  }
  if (s.thrusts >= 5) {
    if (!s.v?.clears && s.round >= 2) {
      s.ev.push({ t: 'bad', text: 'He goes limp! Support him to the floor' });
      sfx(s, 'wrong');
      go(s, 'lower');
      return;
    }
    s.round++;
    s.blows = 0;
    s.thrusts = 0;
    s.lean = 30;
    s.ev.push({ t: 'info', text: 'Still stuck. Back to 5 back blows' });
    go(s, 'blows');
  }
}

export function up(s: Sim, p: Pt) {
  const h = s.held;
  s.held = null;
  if (!h) return;
  switch (h.k) {
    case 'hands': {
      if (s.step === 'infFingers') {
        const z = aw(s, INF.chest);
        if (near(p, z, 30)) {
          s.fingers = z;
          sfx(s, 'drop');
          s.ev.push({ t: 'good', text: 'Center of the chest, just below the nipple line' });
          s.thrusts = 0;
          go(s, 'infThrusts');
        } else if (near(p, aw(s, INF.belly), 32)) bad(s, 'Never abdominal thrusts on a baby. Chest only');
        else s.ev.push({ t: 'coach', text: 'Center of the chest, just below the nipple line' });
        return;
      }
      const lp = fl(s, p);
      const inf = s.c.patient === 'infant';
      const tgt = inf ? FLOOR.infantTarget : CHEST;
      const dx = lp.x - tgt.x;
      const yLo = inf ? 258 : 250;
      const yHi = inf ? 300 : 320;
      const xTol = inf ? 22 : 22;
      if (Math.abs(dx) <= xTol && lp.y >= yLo && lp.y <= yHi) {
        s.hands = handTarget(s);
        sfx(s, 'drop');
        s.ev.push({
          t: 'good',
          text: inf ? 'Two thumbs, center chest just below the nipple line' : s.c.patient === 'child' ? 'Heel of one hand, lower half of the breastbone' : 'Heel of hand on the lower half of the breastbone',
        });
        startPhase(s);
      } else if (d(p, UI.handsHome) < 40) {
        // dropped back on the tray
      } else if (lp.y > yHi) bad(s, inf ? 'Too low: just below the nipple line, not the belly' : 'Too low: that\'s the tip of the breastbone and the belly');
      else if (lp.y < yLo) s.ev.push({ t: 'coach', text: inf ? 'Lower: just below the nipple line' : 'Too high: lower half of the breastbone, between the nipples' });
      else bad(s, 'Off center: that\'s the ribs. Middle of the chest');
      return;
    }
    case 'fist': {
      const preg = s.c.patient === 'pregnant';
      const abd = sw(s, STAND.abdomen);
      const ster = sw(s, STAND.sternum);
      const nav = sw(s, STAND.navel);
      if (preg) {
        if (near(p, ster, 24)) {
          s.fist = ster;
          sfx(s, 'drop');
          s.thrusts = 0;
          go(s, 'thrusts');
        } else if (near(p, abd, 30) || near(p, nav, 30)) bad(s, 'Pregnant: no abdominal thrusts. Lower half of the breastbone');
        else s.ev.push({ t: 'coach', text: 'Fist on the lower half of the breastbone' });
        return;
      }
      if (near(p, abd, 20)) {
        s.fist = abd;
        sfx(s, 'drop');
        s.thrusts = 0;
        go(s, 'thrusts');
      } else if (near(p, nav, 12) || (p.y > nav.y + 6 && Math.abs(p.x - nav.x) < 50)) s.ev.push({ t: 'coach', text: 'Just ABOVE the navel, not on or below it' });
      else if (near(p, ster, 26) || near(p, sw(s, STAND.xiphoid), 16)) bad(s, 'Too high: that\'s the breastbone. Above the navel, below the ribs');
      else s.ev.push({ t: 'coach', text: 'Fist just above the navel, thumb side in' });
      return;
    }
    case 'lean':
      if (s.lean >= 20) {
        sfx(s, 'drop', 0.5);
        s.ev.push({ t: 'good', text: 'Leaning forward. Gravity helps it out' });
        go(s, 'blows');
      } else s.ev.push({ t: 'coach', text: 'Lean them further forward, supporting the chest' });
      return;
    case 'press':
      s.pressing = false;
      s.depthTarget = 0;
      return;
    case 'tilt': {
      const [lo, hi] = tiltRange(s);
      if (s.tilt < lo) {
        s.ev.push({ t: 'coach', text: s.c.patient === 'infant' ? 'A little more: neutral sniffing position' : 'Further: head back, chin up opens the airway' });
        return;
      }
      if (s.tilt > hi + 8) {
        if (s.c.patient === 'infant') {
          bad(s, 'Too far: tipping a baby\'s head back can close the airway');
          s.tilt = hi;
        } else s.tilt = hi;
      }
      if (s.mouthObj) {
        s.ev.push({ t: 'info', text: 'Airway open. You can SEE something in the mouth' });
        return;
      }
      go(s, 'breaths');
      return;
    }
    case 'obj':
      return;
    case 'breath':
      endBreath(s);
      return;
    case 'shirt':
      if (s.aed.shirt > 0.05) s.aed.shirt = 1;
      return;
    case 'pad': {
      const lp = fl(s, p);
      const spots = [FLOOR.padR, FLOOR.padL];
      const taken = s.aed.pads.map((q) => (q ? spots.findIndex((sp) => d(fw(s, sp), q) < 4) : -1));
      let hit = -1;
      for (let j = 0; j < 2; j++) if (!taken.includes(j) && d(lp, spots[j]) < 32) hit = j;
      if (hit >= 0) {
        s.aed.pads[h.i] = fw(s, spots[hit]);
        sfx(s, 'drop');
        s.ev.push({ t: 'good', text: hit === 0 ? 'Upper right chest, below the collarbone' : 'Left side, below the armpit' });
        if (s.aed.pads.every(Boolean)) go(s, 'aedPlug');
      } else if (d(p, UI.padHome[h.i]) < 34) {
        // back in the tray
      } else if (Math.abs(lp.x - 200) < 20 && lp.y > 200 && lp.y < 330) s.ev.push({ t: 'coach', text: 'Not on the breastbone. Shock must cross the heart' });
      else if (lp.x > 200 && lp.y < 270) s.ev.push({ t: 'coach', text: 'That\'s his LEFT upper chest. Upper pad goes on his right' });
      else s.ev.push({ t: 'coach', text: 'Match the pad pictures: upper right chest, lower left side' });
      return;
    }
    case 'plug':
      if (d(p, UI.aedSocket) < 30) {
        s.aed.plugged = true;
        sfx(s, 'clunk');
        s.ev.push({ t: 'info', text: 'AED: "Analyzing. Do not touch the patient."' });
        s.aed.analyze = 0;
        go(s, 'aedAnalyze');
      }
      return;
    case 'baby': {
      const on = aw(s, { x: 140, y: -24 });
      if (d(p, on) < 90) {
        s.babyOn = true;
        s.baby = null;
        s.faceDown = true;
        sfx(s, 'drop');
        s.ev.push({ t: 'good', text: 'Face down along your forearm, jaw supported' });
        go(s, 'infTilt');
      } else s.baby = { ...INF.cradle };
      return;
    }
    case 'arm':
      if (s.armAngle >= 10 && s.armAngle <= 42) {
        s.ev.push({ t: 'good', text: 'Head lower than the chest. Rest your arm on your thigh' });
        s.blows = 0;
        go(s, 'infSlaps');
      } else if (s.armAngle > 42) s.ev.push({ t: 'coach', text: 'Too steep: keep a firm hold, head just lower than chest' });
      else s.ev.push({ t: 'coach', text: 'Tilt so the head is lower than the chest' });
      return;
    default:
      return;
  }
}
