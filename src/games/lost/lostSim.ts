import type { SfxName } from '@/src/audio/sfx';
import type { Pt } from '../shared/scene';
import type { LostTask, LostVariant } from './variants';

/* ------------------------------------------------------------------ layout */
export const VBW = 400;
export const VBH = 560;
/** the map is y 0..MAP_H; the pack tray sits below */
export const MAP_H = 488;
export const START: Pt = { x: 205, y: 300 };
export const CLEARING = { x: 130, y: 212, rx: 64, ry: 46 };
export const BOULDERS: Pt[] = [
  { x: 62, y: 140 },
  { x: 80, y: 128 },
  { x: 48, y: 158 },
];
/** sheltered pocket SE of the boulders (lee of a NW wind) */
export const LEE: Pt = { x: 80, y: 160 };
export const CREEK: Pt[] = [
  { x: 236, y: 336 },
  { x: 252, y: 384 },
  { x: 226, y: 432 },
  { x: 178, y: 468 },
  { x: 110, y: 500 },
];
export const TRAIL: Pt[] = [
  { x: 376, y: -20 },
  { x: 362, y: 110 },
  { x: 382, y: 250 },
  { x: 356, y: 380 },
  { x: 372, y: 520 },
];
export const TRAILHEAD: Pt = { x: 368, y: 28 };
export const DEADFALL: Pt[] = [
  { x: 58, y: 262 },
  { x: 196, y: 150 },
  { x: 238, y: 238 },
];
/** your own bootprints from the trail to where you stopped (no-plan variant) */
export const TRACK: Pt[] = [
  { x: 205, y: 300 },
  { x: 232, y: 286 },
  { x: 258, y: 296 },
  { x: 286, y: 280 },
  { x: 312, y: 268 },
  { x: 340, y: 262 },
  { x: 372, y: 252 },
];
export const RIDGE_Y = 74;
export const TRAY_Y = 492;
export type ItemId = 'jacket' | 'logs' | 'fire' | 'whistle' | 'mirror' | 'phone';
export const ITEMS: ItemId[] = ['jacket', 'logs', 'fire', 'whistle', 'mirror', 'phone'];
export const slotX = (i: number) => 36 + i * 65.6;
export const SLOT_Y = 520;

export type Stage = 'stop' | 'think' | 'observe' | 'signal' | 'backtrack' | 'shelter' | 'rescue' | 'won';

export type Ev =
  | { type: 'sfx'; name: SfxName; vol?: number }
  | { type: 'mistake'; text: string }
  | { type: 'fail'; text: string }
  | { type: 'info'; text: string }
  | { type: 'good'; text: string }
  | { type: 'advance'; stage: Stage };

export type Held =
  | { kind: 'walk'; target: Pt }
  | { kind: 'breathe' }
  | { kind: 'look'; ang: number }
  | { kind: 'item'; id: 'jacket' | 'fire'; p: Pt }
  | { kind: 'log'; a: Pt; b: Pt }
  | { kind: 'branch'; p: Pt }
  | { kind: 'mirror'; p: Pt }
  | { kind: 'whistle'; t0: number }
  | null;

export type Chopper = { x: number; y: number; vx: number; seen: number; spotted: boolean; done: boolean; early: boolean };

export type Sim = {
  v: LostVariant | undefined;
  t: number;
  stage: Stage;
  stages: Stage[];
  mistakes: number;
  maxMistakes: number;
  ev: Ev[];
  held: Held;
  guides: boolean;
  /* clock (game minutes after midnight) */
  min: number;
  pace: number;
  sunsetMin: number;
  darkMin: number;
  /* hiker */
  me: Pt;
  walked: number;
  speed: number;
  budget: number;
  panic: number;
  breathe: number;
  /* fog */
  sight: number;
  reveal: { x: number; y: number; r: number }[];
  lastReveal: Pt;
  lookBins: boolean[];
  lookAng: number | null;
  /* tasks */
  tasks: LostTask[];
  done: Record<LostTask, boolean>;
  jacket: Pt | null;
  logs: [Pt, Pt][];
  signKind: 'V' | 'X' | null;
  fires: { p: Pt; lit: boolean }[];
  logMode: boolean;
  /* phone */
  battery: number;
  airplane: boolean;
  texted: boolean;
  phoneOpen: boolean;
  phoneMsg: string;
  /* shelter */
  site: Pt | null;
  branches: number;
  /* rescue */
  chopper: Chopper | null;
  chopperQueue: { at: number; early: boolean }[];
  calls: number;
  nextCall: number;
  callT: number;
  blasts: { a: number; b: number }[];
  sets: number;
  searchers: { p: Pt; from: Pt; k: number } | null;
  wonT: number;
  /* backtrack */
  onTrail: boolean;
  noPlan: boolean;
  planRead: boolean;
  earlyDone: boolean;
  failed: boolean;
};

const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
export const inClearing = (p: Pt, pad = 0) => ((p.x - CLEARING.x) / (CLEARING.rx + pad)) ** 2 + ((p.y - CLEARING.y) / (CLEARING.ry + pad)) ** 2 <= 1;
export function distToPath(p: Pt, path: Pt[]) {
  let best = 1e9;
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i];
    const b = path[i + 1];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const k = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)));
    best = Math.min(best, Math.hypot(p.x - (a.x + dx * k), p.y - (a.y + dy * k)));
  }
  return best;
}
export const inDrainage = (p: Pt) => p.y > 340 && distToPath(p, CREEK) < 34;
export const isDark = (s: Sim) => s.min >= s.sunsetMin;
export const darkness = (s: Sim) => Math.max(0, Math.min(1, (s.min - s.sunsetMin + 10) / (s.darkMin - s.sunsetMin + 10)));
export const searchR = 150;
export const fmtClock = (min: number) => {
  const h = Math.floor(min / 60);
  const m = Math.floor(min % 60);
  return `${h > 12 ? h - 12 : h}:${m.toString().padStart(2, '0')} ${h >= 12 ? 'pm' : 'am'}`;
};
export const bars = (s: Sim) => (s.me.y < RIDGE_Y + 30 ? 2 : inClearing(s.me, 12) ? 1 : 0);

export function freshSim(v: LostVariant | undefined): Sim {
  const noPlan = !!v?.noPlan;
  const tasks: LostTask[] = noPlan ? [] : v?.tasks ?? ['clearing', 'jacket', 'sign', 'fires', 'phone'];
  const startMin = v?.startMin ?? 17 * 60;
  const darkMin = v?.darkMin ?? 18 * 60 + 50;
  const stages: Stage[] = noPlan ? ['stop', 'think', 'observe', 'backtrack'] : ['stop', 'think', 'observe', 'signal', 'shelter', 'rescue'];
  const s: Sim = {
    v,
    t: 0,
    stage: 'stop',
    stages,
    mistakes: 0,
    maxMistakes: v?.maxMistakes ?? 5,
    ev: [],
    held: null,
    guides: !v?.noGuides,
    min: startMin,
    pace: v?.pace ?? 1,
    sunsetMin: darkMin - 20,
    darkMin,
    me: { ...START },
    walked: 0,
    speed: 62 * (v?.speed ?? 1),
    budget: v?.walkBudget ?? Infinity,
    panic: 1,
    breathe: 0,
    sight: 62 * (v?.sight ?? 1),
    reveal: [],
    lastReveal: { x: -999, y: -999 },
    lookBins: Array(12).fill(false),
    lookAng: null,
    tasks,
    done: { clearing: false, jacket: false, sign: false, fires: false, phone: false },
    jacket: null,
    logs: [],
    signKind: null,
    fires: [],
    logMode: false,
    battery: v?.battery ?? 40,
    airplane: false,
    texted: false,
    phoneOpen: false,
    phoneMsg: '',
    site: null,
    branches: 0,
    chopper: null,
    chopperQueue: [],
    calls: 0,
    nextCall: 0,
    callT: 0,
    blasts: [],
    sets: 0,
    searchers: null,
    wonT: 0,
    onTrail: false,
    noPlan,
    planRead: false,
    earlyDone: false,
    failed: false,
  };
  addReveal(s, s.me, s.sight);
  return s;
}

/* ------------------------------------------------------------------ helpers */
function emit(s: Sim, e: Ev) {
  s.ev.push(e);
}
function fail(s: Sim, text: string) {
  if (s.failed) return;
  s.failed = true;
  s.held = null;
  emit(s, { type: 'fail', text });
}
function mistake(s: Sim, text: string) {
  s.mistakes++;
  emit(s, { type: 'mistake', text });
  if (s.mistakes > s.maxMistakes) fail(s, `Too many risky calls. ${text}`);
}
function setStage(s: Sim, st: Stage) {
  s.stage = st;
  emit(s, { type: 'advance', stage: st });
}
function addReveal(s: Sim, p: Pt, r: number) {
  s.reveal.push({ x: p.x, y: p.y, r });
  if (s.reveal.length > 320) s.reveal.splice(1, 1);
}
export const stageIndex = (s: Sim) => Math.max(0, s.stages.indexOf(s.stage === 'won' ? s.stages[s.stages.length - 1] : s.stage));
export const sunUp = (s: Sim) => s.min < s.sunsetMin && !s.v?.sight;
const allTasksDone = (s: Sim) => s.tasks.every((t) => s.done[t]);

function checkTasks(s: Sim) {
  if (s.stage !== 'signal') return;
  if (allTasksDone(s)) {
    emit(s, { type: 'good', text: 'Visible and reported. Now a shelter before dark' });
    setStage(s, 'shelter');
  }
}
function complete(s: Sim, t: LostTask, text: string) {
  if (s.done[t]) return;
  s.done[t] = true;
  if (s.tasks.includes(t)) emit(s, { type: 'good', text });
  emit(s, { type: 'sfx', name: 'correct', vol: 0.7 });
  checkTasks(s);
}

/* ------------------------------------------------------------------ tray */
export function trayHit(p: Pt): ItemId | null {
  if (p.y < TRAY_Y) return null;
  for (let i = 0; i < ITEMS.length; i++) if (Math.abs(p.x - slotX(i)) < 32) return ITEMS[i];
  return null;
}
export function trayOpen(s: Sim) {
  return s.stage !== 'stop' && (s.stage !== 'think' || s.planRead);
}

/* ------------------------------------------------------------------ input */
export function down(s: Sim, p: Pt): boolean {
  if (s.stage === 'won') return false;
  const item = trayOpen(s) ? trayHit(p) : null;
  if (item) return pressItem(s, item, p);
  if (p.y >= TRAY_Y) return false;
  if (s.fires.length && !s.held && tapFire(s, p)) return false;
  const onMe = dist(p, s.me) < 30;
  switch (s.stage) {
    case 'stop':
      if (onMe) {
        s.held = { kind: 'breathe' };
        return true;
      }
      emit(s, { type: 'info', text: 'Press and HOLD on yourself: sit, breathe' });
      return false;
    case 'think':
      if (!s.planRead) {
        if (p.y > 120 && p.y < 360) {
          s.planRead = true;
          emit(s, { type: 'sfx', name: 'pickup' });
          emit(s, { type: 'good', text: s.noPlan ? 'Nobody is coming. You must get yourself out' : 'Help WILL come. Stay findable' });
          setStage(s, 'observe');
        }
        return false;
      }
      return false;
    case 'observe':
      if (onMe) {
        s.held = { kind: 'walk', target: { ...p } };
        return true;
      }
      s.held = { kind: 'look', ang: 0 };
      look(s, p);
      return true;
    case 'shelter': {
      const pile = DEADFALL.find((d) => dist(d, p) < 30);
      if (pile) {
        s.held = { kind: 'branch', p: { ...p } };
        emit(s, { type: 'sfx', name: 'pickup' });
        return true;
      }
      break;
    }
  }
  if (s.logMode && s.stage === 'signal') {
    s.held = { kind: 'log', a: { ...p }, b: { ...p } };
    return true;
  }
  if (onMe || s.held === null) {
    if (onMe) {
      s.held = { kind: 'walk', target: { ...p } };
      return true;
    }
  }
  return false;
}

function pressItem(s: Sim, id: ItemId, p: Pt): boolean {
  switch (id) {
    case 'jacket':
      if (s.jacket) {
        emit(s, { type: 'info', text: 'Jacket is already laid out' });
        return false;
      }
      s.held = { kind: 'item', id: 'jacket', p: { ...p } };
      emit(s, { type: 'sfx', name: 'pickup' });
      return true;
    case 'fire':
      if (s.fires.length >= 3) {
        emit(s, { type: 'info', text: 'Three fire lays is the signal. Tap one to light it' });
        return false;
      }
      s.held = { kind: 'item', id: 'fire', p: { ...p } };
      emit(s, { type: 'sfx', name: 'pickup' });
      return true;
    case 'logs':
      if (s.signKind) {
        emit(s, { type: 'info', text: `Your ${s.signKind} is already laid out` });
        return false;
      }
      s.logMode = !s.logMode;
      emit(s, { type: 'info', text: s.logMode ? 'Drag on the clearing to lay a log line (2 lines)' : 'Logs put away' });
      return false;
    case 'whistle':
      s.held = { kind: 'whistle', t0: s.t };
      blastStart(s);
      emit(s, { type: 'sfx', name: 'beep', vol: 0.9 });
      return true;
    case 'mirror':
      if (!sunUp(s)) {
        emit(s, { type: 'info', text: s.v?.sight ? 'No sun through this fog: no flash' : 'Sun is down: no flash. Use fire and whistle' });
        return false;
      }
      s.held = { kind: 'mirror', p: { ...p } };
      return true;
    case 'phone':
      s.phoneOpen = !s.phoneOpen;
      emit(s, { type: 'sfx', name: 'tap' });
      return false;
  }
  return false;
}

export function move(s: Sim, p: Pt) {
  const h = s.held;
  if (!h) return;
  if (h.kind === 'breathe' && dist(p, s.me) > 44) {
    // dragging yourself away before calming down = panic walk
    s.held = null;
    const d = dist(p, s.me);
    s.me.x = Math.max(20, Math.min(VBW - 20, s.me.x + ((p.x - s.me.x) / d) * 34));
    s.me.y = Math.max(20, Math.min(MAP_H - 20, s.me.y + ((p.y - s.me.y) / d) * 34));
    s.breathe = 0;
    mistake(s, 'Panic-walking makes it worse. STOP first: hold still, breathe');
    return;
  }
  if (h.kind === 'walk') {
    h.target.x = p.x;
    h.target.y = Math.min(MAP_H - 10, p.y);
  } else if (h.kind === 'look') look(s, p);
  else if (h.kind === 'item' || h.kind === 'branch' || h.kind === 'mirror') {
    h.p.x = p.x;
    h.p.y = p.y;
  } else if (h.kind === 'log') {
    h.b.x = p.x;
    h.b.y = p.y;
  }
}

export function up(s: Sim) {
  const h = s.held;
  s.held = null;
  if (!h) return;
  if (h.kind === 'breathe' && s.stage === 'stop') {
    if (s.breathe < 1) emit(s, { type: 'info', text: 'Keep holding. Slow breaths' });
  } else if (h.kind === 'look') {
    s.lookAng = null;
  } else if (h.kind === 'item') dropItem(s, h.id, h.p);
  else if (h.kind === 'log') dropLog(s, h.a, h.b);
  else if (h.kind === 'branch') dropBranch(s, h.p);
  else if (h.kind === 'whistle') blastEnd(s);
}

function look(s: Sim, p: Pt) {
  const a = Math.atan2(p.x - s.me.x, -(p.y - s.me.y));
  s.lookAng = a;
  const deg = ((a * 180) / Math.PI + 360) % 360;
  s.lookBins[Math.floor(deg / 30) % 12] = true;
  const reach = 140 * (s.v?.sight ?? 1);
  for (const k of [0.45, 0.75, 1]) {
    const q = { x: s.me.x + Math.sin(a) * reach * k, y: s.me.y - Math.cos(a) * reach * k };
    const last = s.reveal[s.reveal.length - 1];
    if (!last || dist(last, q) > 18) addReveal(s, q, 34 + k * 18);
  }
  if (s.stage === 'observe' && s.lookBins.filter(Boolean).length >= 11) {
    emit(s, { type: 'good', text: s.noPlan ? 'Your own bootprints lead east. The trail runs north-south out there' : 'A clearing NW, a drainage dropping south' });
    emit(s, { type: 'sfx', name: 'correct' });
    s.lookAng = null;
    s.held = null;
    setStage(s, s.noPlan ? 'backtrack' : 'signal');
  }
}

function dropItem(s: Sim, id: 'jacket' | 'fire', p: Pt) {
  if (p.y >= TRAY_Y - 6) return;
  if (!inClearing(p)) {
    if (id === 'jacket') mistake(s, 'Hidden under the trees. Lay bright colors out in the OPEN');
    else mistake(s, 'Fire under trees: smoke is hidden and it can start a wildfire. Open ground only');
    return;
  }
  if (id === 'jacket') {
    s.jacket = { ...p };
    emit(s, { type: 'sfx', name: 'drop' });
    complete(s, 'jacket', 'Bright jacket spread in the open: visible from the air');
    return;
  }
  if (s.fires.some((f) => dist(f.p, p) < 26)) {
    emit(s, { type: 'info', text: 'Spread them out: a big triangle, well apart' });
    return;
  }
  if (s.jacket && dist(s.jacket, p) < 18) {
    emit(s, { type: 'info', text: 'Not on your jacket. Clear bare ground for each fire' });
    return;
  }
  s.fires.push({ p: { ...p }, lit: false });
  emit(s, { type: 'sfx', name: 'drop' });
  if (s.fires.length === 3) {
    const [a, b, c] = s.fires.map((f) => f.p);
    const area = Math.abs((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y)) / 2;
    complete(s, 'fires', area > 300 ? 'Three fire lays in a triangle: the distress signal' : 'Three fires in a line also reads as distress');
  } else emit(s, { type: 'info', text: `Fire lay ${s.fires.length} of 3, ready to light` });
}

function dropLog(s: Sim, a: Pt, b: Pt) {
  const len = dist(a, b);
  if (len < 12) return;
  if (!inClearing(a, 4) || !inClearing(b, 4)) {
    mistake(s, 'Logs under trees can not be seen from the air. Keep the sign in the open');
    return;
  }
  if (len < 34) {
    emit(s, { type: 'info', text: 'Bigger! Each line at least 3 m (10 ft), longer is better' });
    return;
  }
  s.logs.push([{ ...a }, { ...b }]);
  emit(s, { type: 'sfx', name: 'thud' });
  if (s.logs.length < 2) {
    emit(s, { type: 'info', text: 'One line down. Lay the second' });
    return;
  }
  const [[p1, p2], [q1, q2]] = s.logs;
  const kind = classify(p1, p2, q1, q2);
  if (!kind) {
    s.logs = [];
    emit(s, { type: 'info', text: 'Not a clear V or X. Try again: two straight lines' });
    return;
  }
  if (s.v?.needX && kind === 'V') {
    s.logs = [];
    mistake(s, 'V means "need help". Injured, you need X: "need MEDICAL help"');
    return;
  }
  s.signKind = kind;
  s.logMode = false;
  complete(s, 'sign', kind === 'X' ? 'X: "need medical help", big and in the open' : 'V: "need assistance", big and in the open');
}

function classify(p1: Pt, p2: Pt, q1: Pt, q2: Pt): 'V' | 'X' | null {
  const r = { x: p2.x - p1.x, y: p2.y - p1.y };
  const q = { x: q2.x - q1.x, y: q2.y - q1.y };
  const den = r.x * q.y - r.y * q.x;
  const ang = Math.abs((Math.atan2(r.y, r.x) - Math.atan2(q.y, q.x)) * (180 / Math.PI)) % 180;
  const a = Math.min(ang, 180 - ang);
  if (a < 20) return null;
  if (Math.abs(den) > 1e-6) {
    const t = ((q1.x - p1.x) * q.y - (q1.y - p1.y) * q.x) / den;
    const u = ((q1.x - p1.x) * r.y - (q1.y - p1.y) * r.x) / den;
    if (t > 0.2 && t < 0.8 && u > 0.2 && u < 0.8) return 'X';
  }
  const ends = [
    [p1, q1],
    [p1, q2],
    [p2, q1],
    [p2, q2],
  ];
  if (ends.some(([m, n]) => dist(m, n) < 16)) return 'V';
  return null;
}

function dropBranch(s: Sim, p: Pt) {
  if (p.y >= TRAY_Y - 6) return;
  if (!s.site) {
    const why = siteProblem(s, p);
    if (why) {
      mistake(s, why);
      return;
    }
    s.site = { ...p };
  } else if (dist(p, s.site) > 34) {
    emit(s, { type: 'info', text: 'Stack the branches on your shelter spot' });
    return;
  }
  s.branches++;
  emit(s, { type: 'sfx', name: 'thud' });
  if (s.branches >= 3) {
    emit(s, { type: 'good', text: 'Lean-to up, out of the wind, near your signals' });
    startRescue(s);
  } else emit(s, { type: 'info', text: `Branch ${s.branches} of 3` });
}

export function siteProblem(s: Sim, p: Pt): string | null {
  if (inDrainage(p)) return 'Drainage bottom: cold air sinks there at night and it can flood. Pick higher ground';
  if (p.y < RIDGE_Y + 10) return 'Exposed ridge: wind strips your heat. Get down into the trees';
  if (inClearing(p, -6)) return 'Middle of the clearing: open to wind and cold sky. Build at the EDGE, under trees';
  if (!inClearing(p, 60)) return 'Too far from your signals. Camp at the clearing edge so searchers find you';
  if (s.v?.wind && dist(p, LEE) > 40) return 'Wide open to the NW wind. Tuck in on the lee (downwind) side of the boulders';
  return null;
}

/* ------------------------------------------------------------------ phone (UI buttons) */
export function phoneAction(s: Sim, a: 'call' | 'text' | 'airplane' | 'close') {
  if (a === 'close') {
    s.phoneOpen = false;
    return;
  }
  if (s.battery <= 0) {
    s.phoneMsg = 'Dead.';
    return;
  }
  if (a === 'airplane') {
    s.airplane = !s.airplane;
    s.phoneMsg = s.airplane ? 'Airplane mode ON: radio off, battery saved' : 'Radio on: searching for signal drains battery';
    if (s.airplane && s.texted) complete(s, 'phone', 'Text sent, phone in airplane mode to save battery');
    return;
  }
  if (s.airplane) {
    s.phoneMsg = 'Turn airplane mode off to send';
    return;
  }
  const b = bars(s);
  if (a === 'call') {
    s.battery = Math.max(0, s.battery - 3);
    if (b >= 2) {
      s.phoneMsg = 'Connected to 911. Help is on the way. Stay put';
      s.texted = true;
    } else {
      s.phoneMsg = b === 1 ? 'Call dropped: one bar is not enough. Try a text' : 'No service here. Try higher or more open ground';
      if (s.v?.battery !== undefined && s.v.battery <= 10) emit(s, { type: 'mistake', text: 'A failed call burned battery you could not spare. Text first' });
    }
  } else {
    s.battery = Math.max(0, s.battery - 1);
    if (b >= 1) {
      s.texted = true;
      s.phoneMsg = '911: "Message received. Stay where you are, help is coming."';
      emit(s, { type: 'sfx', name: 'correct' });
    } else s.phoneMsg = 'Not delivered: no service. Get into the open';
  }
  if (s.battery <= 0) phoneDied(s);
  if (s.texted && s.airplane) complete(s, 'phone', 'Text sent, phone in airplane mode');
}

function phoneDied(s: Sim) {
  s.phoneMsg = 'Battery dead.';
  if (!s.texted && s.tasks.includes('phone')) {
    if (s.v?.battery !== undefined && s.v.battery <= 10) fail(s, 'Phone died before your text went out. Text from the open first, then airplane mode');
    else {
      mistake(s, 'Phone died. Text from the open, then airplane mode');
      s.done.phone = true;
      checkTasks(s);
    }
  }
}

/* ------------------------------------------------------------------ rescue */
function startRescue(s: Sim) {
  setStage(s, 'rescue');
  s.site && (s.me = { x: s.site.x + 10, y: s.site.y + 8 });
  if (!s.v?.noChopper) s.chopperQueue.push({ at: s.t + 2.5, early: false });
  s.nextCall = s.t + (s.v?.noChopper ? 3 : 14);
}

function spawnChopper(s: Sim, early: boolean) {
  s.chopper = { x: VBW + 70, y: early ? 120 : 190, vx: -46, seen: 0, spotted: false, done: false, early };
  emit(s, { type: 'info', text: 'Helicopter! Signal it NOW' });
  emit(s, { type: 'sfx', name: 'whoosh' });
}

export function tapFire(s: Sim, p: Pt) {
  const f = s.fires.find((x) => dist(x.p, p) < 22);
  if (!f) return false;
  if (f.lit) return true;
  if (s.stage !== 'rescue' && !s.chopper) {
    emit(s, { type: 'info', text: 'Keep them ready. Light them when you hear an aircraft or searchers' });
    return true;
  }
  f.lit = true;
  emit(s, { type: 'sfx', name: 'whoosh', vol: 0.6 });
  emit(s, { type: 'good', text: sunUp(s) ? 'Lit, green boughs on top: white smoke' : 'Lit: bright at night' });
  return true;
}

/* ------------------------------------------------------------------ tick */
export function tickSim(s: Sim, dt: number, playing: boolean) {
  s.t += dt;
  if (!playing || s.failed) return;
  const h = s.held;
  // clock
  if (s.stage !== 'rescue' && s.stage !== 'won') s.min += dt * s.pace;
  else s.min += dt * 0.5;
  if (s.min >= s.darkMin && s.stage !== 'rescue' && s.stage !== 'won') {
    fail(s, s.stage === 'backtrack' ? 'Dark caught you still moving. Stop and shelter before night' : 'Full dark with no shelter. Build it BEFORE night: cold is the real killer');
    return;
  }
  // phone drain
  if (s.battery > 0) {
    s.battery = Math.max(0, s.battery - dt * (s.airplane ? 0.005 : 0.07) * s.pace);
    if (s.battery <= 0) phoneDied(s);
  }
  // STOP
  if (s.stage === 'stop') {
    if (h?.kind === 'breathe') {
      s.breathe = Math.min(1, s.breathe + dt / 2.2);
      s.panic = 1 - s.breathe;
      if (s.breathe >= 1) {
        s.held = null;
        emit(s, { type: 'good', text: 'Stopped. Calm. Now think' });
        setStage(s, 'think');
      }
    } else s.breathe = Math.max(0, s.breathe - dt * 0.3);
  }
  // walking
  if (h?.kind === 'walk') {
    {
      const d = dist(h.target, s.me);
      if (d > 2) {
        const step = Math.min(d, s.speed * dt);
        const nx = s.me.x + ((h.target.x - s.me.x) / d) * step;
        const ny = s.me.y + ((h.target.y - s.me.y) / d) * step;
        const np = { x: nx, y: ny };
        if (inDrainage(np)) {
          s.held = null;
          mistake(s, 'Do not descend a drainage blindly: cliffs, brush, cold air, and searchers can not see you');
          s.me.y -= 10;
        } else if (!s.noPlan && dist(np, START) > searchR) {
          s.held = null;
          mistake(s, 'Stay put: searchers start at your planned route and last known point');
          const k = (searchR - 6) / dist(np, START);
          s.me.x = START.x + (np.x - START.x) * k;
          s.me.y = START.y + (np.y - START.y) * k;
        } else {
          s.me.x = nx;
          s.me.y = ny;
          s.walked += step;
          if (s.walked > s.budget) {
            fail(s, 'Too much walking on that ankle: now you can not stand. Injured? Stay put and signal');
            s.walked = -1e9;
          }
        }
      }
    }
  }
  if (dist(s.me, s.lastReveal) > 14) {
    s.lastReveal = { ...s.me };
    addReveal(s, s.me, s.sight * (1 - darkness(s) * 0.45));
  }
  if (s.stage === 'signal' && inClearing(s.me, 6)) complete(s, 'clearing', 'In the open clearing: seen from the air, heard from far');
  // backtrack win
  if (s.stage === 'backtrack') {
    if (!s.onTrail && distToPath(s.me, TRAIL) < 14) {
      s.onTrail = true;
      emit(s, { type: 'good', text: 'Trail! Your catching feature. Follow it north to the trailhead' });
      emit(s, { type: 'sfx', name: 'correct' });
    }
    if (s.onTrail && dist(s.me, TRAILHEAD) < 26) {
      setStage(s, 'won');
      return;
    }
  }
  // helicopter
  for (let i = s.chopperQueue.length - 1; i >= 0; i--) {
    if (s.t >= s.chopperQueue[i].at && !s.chopper) {
      spawnChopper(s, s.chopperQueue[i].early);
      s.chopperQueue.splice(i, 1);
    }
  }
  if (s.v?.earlyChopper && s.stage === 'signal' && !s.chopper && s.chopperQueue.length === 0 && !s.earlyDone) {
    s.earlyDone = true;
    s.chopperQueue.push({ at: s.t + 8, early: true });
  }
  const c = s.chopper;
  if (c && !c.done) {
    c.x += c.vx * dt;
    c.y += Math.sin(s.t * 0.8) * 6 * dt;
    if (h?.kind === 'mirror' && dist(h.p, c) < 30) c.seen += dt;
    const litFires = s.fires.filter((f) => f.lit).length;
    if (!c.spotted && (c.seen > 0.6 || litFires >= 2)) {
      c.spotted = true;
      c.vx = -80;
      emit(s, { type: 'good', text: c.seen > 0.6 ? 'Flash seen! The pilot rocks the helicopter: spotted' : 'Smoke seen! The pilot circles: spotted' });
      emit(s, { type: 'sfx', name: 'correct' });
    }
    if (c.x < -80) {
      c.done = true;
      if (!c.spotted) mistake(s, 'The helicopter flew past. Flash the mirror on it, or light 2+ fires');
      s.chopper = null;
    }
  }
  // searchers calling
  if (s.stage === 'rescue' && !s.searchers && s.nextCall > 0 && s.t >= s.nextCall && !s.chopper) {
    s.calls++;
    s.callT = s.t;
    s.nextCall = s.t + 4.2;
    emit(s, { type: 'info', text: s.sets === 0 ? 'Voices far off: "HELLOOO?"' : '"We hear you! Again!"' });
    if (s.calls > 7 && s.sets === 0) fail(s, 'The search team passed by. Three whistle blasts carry far further than a voice');
  }
  // whistle pattern: evaluate after a pause
  if (h?.kind !== 'whistle' && s.blasts.length && s.t - s.blasts[s.blasts.length - 1].b > 1.4) {
    evalBlasts(s);
  }
  // searchers walk in
  if (s.searchers) {
    s.searchers.k = Math.min(1, s.searchers.k + dt / 4);
    const f = s.searchers.from;
    s.searchers.p = { x: f.x + (s.me.x - f.x) * s.searchers.k, y: f.y + (s.me.y - f.y) * s.searchers.k };
    if (s.searchers.k >= 1) {
      s.wonT += dt;
      if (s.wonT > 0.8) setStage(s, 'won');
    }
  }
}

/** whistle presses are logged as start/end pairs by the component through blastStart/blastEnd */
export function blastStart(s: Sim) {
  s.blasts.push({ a: s.t, b: Infinity });
}
export function blastEnd(s: Sim) {
  const b = s.blasts[s.blasts.length - 1];
  if (b && b.b === Infinity) b.b = s.t;
}

function evalBlasts(s: Sim) {
  const bl = s.blasts.filter((b) => b.b !== Infinity);
  s.blasts = [];
  const n = bl.length;
  const okLen = bl.every((b) => b.b - b.a > 0.15 && b.b - b.a < 2.2);
  let okGap = true;
  for (let i = 1; i < n; i++) if (bl[i].a - bl[i - 1].b > 1.4) okGap = false;
  if (n === 3 && okLen && okGap) {
    if (s.stage !== 'rescue' || s.calls === 0) {
      emit(s, { type: 'info', text: 'Good signal. Save breath, blow when you hear searchers' });
      return;
    }
    s.sets++;
    emit(s, { type: 'sfx', name: 'correct' });
    if (s.sets >= 2) {
      const ty = s.me.y;
      s.searchers = { p: { x: 372, y: ty }, from: { x: 372, y: ty }, k: 0 };
      emit(s, { type: 'good', text: 'They are coming toward the whistle!' });
    } else {
      emit(s, { type: 'good', text: '"Heard you! Keep signaling!"' });
      s.nextCall = s.t + 2.5;
    }
    return;
  }
  if (n === 0) return;
  if (!okLen) emit(s, { type: 'info', text: 'Sharp blasts, about a second each' });
  else emit(s, { type: 'info', text: `That was ${n}. Distress is THREE blasts, then pause` });
}

export const STAGE_COPY: Record<Stage, { title: string; hint: string }> = {
  stop: { title: 'S · Stop', hint: 'Do not run. Hold on yourself: sit, drink, breathe' },
  think: { title: 'T · Think', hint: 'Tap your note: who knows where you are?' },
  observe: { title: 'O · Observe', hint: 'Drag around yourself to look in every direction' },
  signal: { title: 'P · Plan: be found', hint: 'Get to the open, signal, report in. Drag items from the pack' },
  backtrack: { title: 'P · Plan: backtrack', hint: 'Follow your bootprints east to the trail, then north' },
  shelter: { title: 'Shelter before dark', hint: 'Drag 3 branches from deadfall to a sheltered spot' },
  rescue: { title: 'Signal the search', hint: 'Answer aircraft and voices: mirror, fire, 3 whistle blasts' },
  won: { title: 'Found', hint: '' },
};
