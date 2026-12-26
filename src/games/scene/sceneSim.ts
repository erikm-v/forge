import type { SfxName } from '@/src/audio/sfx';
import type { Pt } from '../shared/scene';
import type { Breath, SceneVariant, Setting } from './variants';

/** Pure DRSABCD scene simulation: state + actions + tick. No React. */

export const VBW = 400;
export const VBH = 640;

export type Stage = 'danger' | 'response' | 'send' | 'airway' | 'breathing' | 'cpr' | 'aed' | 'recovery' | 'won';

export type Ev =
  | { type: 'sfx'; name: SfxName; vol?: number }
  | { type: 'mistake'; text: string }
  | { type: 'fail'; text: string }
  | { type: 'info'; text: string }
  | { type: 'good'; text: string }
  | { type: 'advance'; stage: Stage };

export type Cfg = {
  setting: Setting;
  breath: Breath;
  bystanders: number;
  aed: boolean;
  toucher: boolean;
  mirror: boolean;
};

// ---------- geometry: site view ----------
export const KNEEL_R = 46;
export const RESCUER_START: Pt = { x: 330, y: 598 };
export function rescuerStart(st: Setting): Pt {
  return st === 'garage' ? { x: 370, y: 410 } : { ...RESCUER_START };
}
export const CASUALTY: Record<Setting, Pt> = {
  road: { x: 200, y: 440 },
  workshop: { x: 215, y: 370 },
  garage: { x: 230, y: 330 },
  yard: { x: 205, y: 340 },
  lot: { x: 200, y: 290 },
};
/** road: live lane ends at this y (everything above is traffic) */
export const LANE_EDGE = 288;
export const CAR = { x: 205, y: 318, w: 124, h: 52 };
export const KEY_SPOT: Pt = { x: 178, y: 318 };
export const HAZ_SPOT: Pt = { x: 234, y: 318 };
export const TRI_HOME: Pt = { x: 58, y: 598 };
export const TRI_ZONE = { y0: 284, y1: 352, near: 268, far: 398 };
export const OUTLET: Pt = { x: 66, y: 74 };
export const BREAKER: Pt = { x: 342, y: 70 };
export const VALVE: Pt = { x: 104, y: 266 };
export const SWITCH: Pt = { x: 362, y: 150 };
export const DOOR = { y0: 470, y1: 600, x0: 70, x1: 330 };
export const POLE: Pt = { x: 54, y: 120 };
export const WIRE: Pt[] = [
  { x: 60, y: 96 },
  { x: 120, y: 160 },
  { x: 170, y: 228 },
  { x: 232, y: 256 },
  { x: 268, y: 248 },
];
export const WIRE_R = 112;
export const STICK_HOME: Pt = { x: 110, y: 586 };
export const PHONE_SITE: Pt = { x: 346, y: 44 };
export const PHONE_BODY: Pt = { x: 346, y: 596 };
export const LOT_AISLE = { y: 452, h: 50, w: 96 };

// ---------- geometry: body view (casualty face up, head at top, you kneel on the right) ----------
export const HEAD: Pt & { r: number } = { x: 200, y: 118, r: 34 };
export const SH_L: Pt = { x: 142, y: 184 };
export const SH_R: Pt = { x: 258, y: 184 };
export const HIP_L: Pt = { x: 172, y: 362 };
export const HIP_R: Pt = { x: 228, y: 362 };
export const HAND_L0: Pt = { x: 112, y: 348 };
export const HAND_R0: Pt = { x: 288, y: 348 };
export const FOOT_L0: Pt = { x: 166, y: 592 };
export const FOOT_R0: Pt = { x: 234, y: 592 };
export const CHEST: Pt & { r: number } = { x: 200, y: 244, r: 30 };
export const PAD_T: (Pt & { r: number })[] = [
  { x: 160, y: 208, r: 30 },
  { x: 266, y: 282, r: 30 },
];
export const AED_BOX = { x: 300, y: 418, w: 92, h: 104 };
export const AED_POWER: Pt = { x: 322, y: 500 };
export const AED_SHOCK: Pt = { x: 370, y: 500 };
export const PAD_HOME: Pt[] = [
  { x: 324, y: 448 },
  { x: 368, y: 448 },
];
export const HANDS_HOME: Pt = { x: 346, y: 590 };
export const TASK_CALL: Pt = { x: 54, y: 92 };
export const TASK_AED: Pt = { x: 54, y: 196 };
export const BY_HOME: Pt[] = [
  { x: 50, y: 452 },
  { x: 50, y: 540 },
];
export const TOUCH_SPOT: Pt = { x: 120, y: 300 };
export const REC_T = {
  near: { x: 326, y: 122, r: 36 },
  far: { x: 228, y: 134, r: 28 },
  foot: { x: 178, y: 468, r: 38 },
};
// side view (airway & breathing)
export const PIVOT: Pt = { x: 206, y: 430 };
export const CHIN0: Pt = { x: 150, y: 350 };
export const TOK_CPR: Pt = { x: 108, y: 586 };
export const TOK_REC: Pt = { x: 292, y: 586 };

export const SEND_TASKS = ['call', 'aed'] as const;

type Held =
  | { kind: 'rescuer' }
  | { kind: 'triangle' }
  | { kind: 'stick' }
  | { kind: 'valve'; last: number }
  | { kind: 'door' }
  | { kind: 'by'; i: number }
  | { kind: 'chin'; y0: number; t0: number }
  | { kind: 'token'; which: 'cpr' | 'rec' }
  | { kind: 'hands' }
  | { kind: 'press' }
  | { kind: 'pad'; i: number }
  | { kind: 'limb'; which: 'near' | 'far' | 'foot' | 'knee' }
  | { kind: 'head'; y0: number; x0: number };

export type Bystander = { home: Pt; x: number; y: number; task: null | 'call' | 'aed'; gone: number; color: string };

export type Sim = {
  v: SceneVariant | undefined;
  cfg: Cfg;
  t: number;
  stage: Stage;
  stages: Stage[];
  mistakes: number;
  ev: Ev[];
  held: Held | null;
  // danger
  rescuer: Pt;
  tri: Pt & { placed: boolean };
  hazardsOn: boolean;
  engineOff: boolean;
  powerOff: boolean;
  valve: number;
  door: number;
  called: boolean;
  utilityT: number;
  lineDead: boolean;
  walker: Pt & { stopped: boolean; turned: boolean };
  stick: Pt;
  bump: number;
  // response
  taps: number;
  shake: number;
  shout: number;
  stageT: number;
  // send
  bys: Bystander[];
  selfCall: boolean;
  aedSent: boolean;
  sendDone: boolean;
  // airway
  tilt: number;
  // breathing
  bt: number;
  warned10: boolean;
  tok: { cpr: Pt; rec: Pt };
  // cpr
  hands: Pt & { placed: boolean };
  good: number;
  need: number;
  lastDown: number;
  downAt: number;
  ivs: number[];
  rate: number;
  press: number;
  cprPhase: 'c1' | 'resume' | 'wait';
  // aed
  aedPhase: 'arrive' | 'power' | 'pads' | 'analyze' | 'shock' | 'done';
  aedT: number;
  pads: (Pt & { placed: boolean })[];
  toucher: boolean;
  shockFlash: number;
  // recovery
  near: Pt;
  far: Pt;
  foot: Pt;
  recStep: number;
  roll: number;
  rolling: boolean;
  headTilt: number;
};

export function cfgOf(v: SceneVariant | undefined): Cfg {
  return {
    setting: v?.setting ?? 'road',
    breath: v?.breath ?? 'agonal',
    bystanders: v?.bystanders ?? 2,
    aed: v?.aed ?? true,
    toucher: !!v?.toucher,
    mirror: !!v?.mirror,
  };
}

export function freshSim(v: SceneVariant | undefined): Sim {
  const cfg = cfgOf(v);
  const colors = ['#E0B23C', '#4FA3E0'];
  const stages: Stage[] = ['danger', 'response', 'send', 'airway', 'breathing', cfg.breath === 'normal' ? 'recovery' : 'cpr'];
  if (cfg.breath !== 'normal' && cfg.aed) stages.push('aed');
  return {
    v,
    cfg,
    t: 0,
    stage: 'danger',
    stages,
    mistakes: 0,
    ev: [],
    held: null,
    rescuer: rescuerStart(cfg.setting),
    tri: { ...TRI_HOME, placed: false },
    hazardsOn: false,
    engineOff: false,
    powerOff: false,
    valve: 0,
    door: 0,
    called: false,
    utilityT: -1,
    lineDead: false,
    walker: { x: 44, y: 520, stopped: false, turned: false },
    stick: { ...STICK_HOME },
    bump: 0,
    taps: 0,
    shake: 0,
    shout: 0,
    stageT: 0,
    bys: Array.from({ length: Math.min(2, cfg.bystanders) }, (_, i) => ({ home: BY_HOME[i], x: BY_HOME[i].x, y: BY_HOME[i].y, task: null, gone: 0, color: colors[i] })),
    selfCall: false,
    aedSent: false,
    sendDone: false,
    tilt: 0,
    bt: 0,
    warned10: false,
    tok: { cpr: { ...TOK_CPR }, rec: { ...TOK_REC } },
    hands: { ...HANDS_HOME, placed: false },
    good: 0,
    need: 30,
    lastDown: -1,
    downAt: -1,
    ivs: [],
    rate: 0,
    press: 0,
    cprPhase: 'c1',
    aedPhase: 'arrive',
    aedT: 0,
    pads: PAD_HOME.map((p) => ({ ...p, placed: false })),
    toucher: false,
    shockFlash: 0,
    near: { ...HAND_R0 },
    far: { ...HAND_L0 },
    foot: { ...FOOT_L0 },
    recStep: 0,
    roll: 0,
    rolling: false,
    headTilt: 0,
  };
}

const d = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
const sfx = (s: Sim, name: SfxName, vol?: number) => s.ev.push({ type: 'sfx', name, vol });
const mistake = (s: Sim, text: string) => {
  s.mistakes++;
  s.ev.push({ type: 'mistake', text });
};
const fail = (s: Sim, text: string) => s.ev.push({ type: 'fail', text });
const info = (s: Sim, text: string) => s.ev.push({ type: 'info', text });
const good = (s: Sim, text: string) => s.ev.push({ type: 'good', text });

function advance(s: Sim, stage: Stage) {
  s.stage = stage;
  s.stageT = 0;
  s.held = null;
  s.ev.push({ type: 'advance', stage });
}

function segDist(p: Pt, a: Pt, b: Pt) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const k = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(p.x - (a.x + dx * k), p.y - (a.y + dy * k));
}
export function wireDist(p: Pt) {
  let m = Infinity;
  for (let i = 0; i < WIRE.length - 1; i++) m = Math.min(m, segDist(p, WIRE[i], WIRE[i + 1]));
  return m;
}

/** x of the reversing car in the parking lot */
export function lotCarX(t: number) {
  return 70 + 260 * (0.5 - 0.5 * Math.cos(t * 0.75));
}

export function triZoneOk(s: Sim, p: Pt) {
  const z = TRI_ZONE;
  if (p.y < z.y0 || p.y > z.y1) return false;
  return s.cfg.mirror ? p.x > VBW - z.far && p.x < VBW - z.near : p.x > z.near && p.x < z.far;
}

export function gasLevel(s: Sim) {
  const leak = s.valve >= 1 ? 0 : 1 - s.valve * 0.4;
  return Math.max(0, leak * (1 - s.door * 0.85));
}

/** what still makes the scene unsafe (first reason), or null */
function unsafe(s: Sim): string | null {
  const st = s.cfg.setting;
  if (st === 'road') {
    if (!s.hazardsOn) return 'Warn traffic first: turn the hazard lights on.';
    if (!s.tri.placed) return 'Put the warning triangle out behind the scene first.';
    if (!s.engineOff) return 'Engine still running: switch the ignition off.';
  }
  if (st === 'garage') {
    if (s.door < 0.7) return 'Gas is building up. Open the door to air it out first.';
    if (s.valve < 1) return 'Shut the gas valve (clockwise) before you go in.';
  }
  return null;
}

// ---------- breathing ----------
/** chest rise 0..1 at time `bt` of the breathing check */
export function chestRise(breath: Breath, bt: number) {
  if (breath === 'normal') return 0.5 - 0.5 * Math.cos(((bt + 0.6) / 4) * Math.PI * 2);
  if (breath === 'agonal') {
    let k = 0;
    for (const g of [2.3, 7.4]) {
      const x = bt - g;
      if (x > 0 && x < 0.9) k = Math.max(k, x < 0.18 ? x / 0.18 : Math.max(0, 1 - (x - 0.18) / 0.72));
    }
    return k * 0.9;
  }
  return 0;
}

// ---------- IK ----------
/** two-bone joint position between a and b with bone lengths l1, l2; bend = +1/-1 side */
export function joint(a: Pt, b: Pt, l1: number, l2: number, bend: number): Pt {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const L = Math.max(1, Math.min(l1 + l2 - 0.01, Math.hypot(dx, dy)));
  const cos = (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L);
  const ang = Math.atan2(dy, dx) + bend * Math.acos(Math.max(-1, Math.min(1, cos)));
  return { x: a.x + Math.cos(ang) * l1, y: a.y + Math.sin(ang) * l1 };
}
export const ARM = 92;
export const LEG = 118;
/** knee position for the far leg (bulges outward to the left as the foot comes up) */
export function farKnee(s: Sim) {
  return joint(HIP_L, s.foot, LEG, LEG, 1);
}
function clampReach(a: Pt, p: Pt, max: number): Pt {
  const L = d(a, p);
  if (L <= max) return { ...p };
  return { x: a.x + ((p.x - a.x) / L) * max, y: a.y + ((p.y - a.y) / L) * max };
}

// ---------- CPR ----------
function compress(s: Sim) {
  const now = s.t;
  s.downAt = now;
  s.press = 1;
  sfx(s, 'tap', 0.55);
  if (s.lastDown >= 0) {
    const iv = now - s.lastDown;
    if (iv > 2) {
      s.ivs = [];
    } else {
      s.ivs.push(iv);
      if (s.ivs.length > 4) s.ivs.shift();
    }
  }
  s.lastDown = now;
  const avg = s.ivs.length ? s.ivs.reduce((a, b) => a + b, 0) / s.ivs.length : 0;
  s.rate = avg ? 60 / avg : 0;
  if (s.ivs.length < 2) {
    s.good++;
    return;
  }
  if (s.rate < 95) info(s, 'Faster: 100 to 120 a minute');
  else if (s.rate > 132) info(s, 'Slow down a touch: 100 to 120 a minute');
  else s.good++;
}

function onCount(s: Sim) {
  if (s.cprPhase === 'c1' && s.good >= s.need) {
    if (s.cfg.aed && s.aedSent) {
      s.cprPhase = 'wait';
      good(s, 'AED is here! Switch it on');
      advance(s, 'aed');
      s.aedPhase = 'power';
    } else {
      s.cprPhase = 'wait';
      good(s, 'Paramedics arrive and take over');
      advance(s, 'won');
    }
  } else if (s.cprPhase === 'resume' && s.good >= s.need) {
    s.cprPhase = 'wait';
    s.aedPhase = 'done';
    good(s, 'Paramedics arrive and take over');
    advance(s, 'won');
  }
}

// ---------- actions ----------
export function grab(s: Sim, p: Pt): boolean {
  if (s.held) return true;
  const st = s.stage;
  if (st === 'danger') return grabDanger(s, p);
  if (st === 'response') {
    if (d(p, SH_L) < 34 || d(p, SH_R) < 34) {
      s.taps++;
      s.shake = 1;
      s.shout = 1.4;
      sfx(s, 'thud', 0.6);
      if (s.taps >= 3) {
        info(s, 'No response. He is unresponsive');
        s.stageT = -0.9;
      }
      return true;
    }
    if (d(p, HEAD) < HEAD.r + 8) {
      mistake(s, 'Never shake the head or slap the face. Tap both shoulders and shout.');
      return true;
    }
    return false;
  }
  if (st === 'send') {
    for (let i = 0; i < s.bys.length; i++) {
      const b = s.bys[i];
      if (!b.task && d(p, b) < 34) {
        s.held = { kind: 'by', i };
        sfx(s, 'pickup', 0.6);
        return true;
      }
    }
    if (d(p, PHONE_BODY) < 36 && !s.called) {
      s.called = true;
      s.selfCall = true;
      sfx(s, 'beep', 0.6);
      good(s, '911 on speaker: location first');
      checkSend(s);
      return true;
    }
    if (d(p, HEAD) < 60 || (p.x > 130 && p.x < 270 && p.y > 160 && p.y < 380)) {
      info(s, s.called ? 'Get the AED on its way first' : 'Send for help first: 911, then an AED');
      return true;
    }
    return false;
  }
  if (st === 'airway') {
    if (p.x < 290 && p.y > 250 && p.y < 480) {
      s.held = { kind: 'chin', y0: p.y, t0: s.tilt };
      return true;
    }
    return false;
  }
  if (st === 'breathing') {
    if (d(p, s.tok.cpr) < 44) {
      s.held = { kind: 'token', which: 'cpr' };
      return true;
    }
    if (d(p, s.tok.rec) < 44) {
      s.held = { kind: 'token', which: 'rec' };
      return true;
    }
    return false;
  }
  if (st === 'cpr') {
    if (!s.hands.placed) {
      if (d(p, s.hands) < 46) {
        s.held = { kind: 'hands' };
        sfx(s, 'pickup', 0.5);
        return true;
      }
      return false;
    }
    s.held = { kind: 'press' };
    compress(s);
    onCount(s);
    return true;
  }
  if (st === 'aed') return grabAed(s, p);
  if (st === 'recovery') return grabRecovery(s, p);
  return false;
}

function grabDanger(s: Sim, p: Pt): boolean {
  const st = s.cfg.setting;
  if (d(p, s.rescuer) < 34) {
    s.held = { kind: 'rescuer' };
    sfx(s, 'step', 0.4);
    return true;
  }
  if (st === 'road') {
    if (!s.tri.placed && d(p, s.tri) < 36) {
      s.held = { kind: 'triangle' };
      sfx(s, 'pickup', 0.6);
      return true;
    }
    const kx = s.cfg.mirror ? VBW - KEY_SPOT.x : KEY_SPOT.x;
    const hx = s.cfg.mirror ? VBW - HAZ_SPOT.x : HAZ_SPOT.x;
    if (Math.hypot(p.x - hx, p.y - HAZ_SPOT.y) < 24) {
      if (!s.hazardsOn) {
        s.hazardsOn = true;
        sfx(s, 'clunk', 0.7);
        good(s, 'Hazard lights on');
      }
      return true;
    }
    if (Math.hypot(p.x - kx, p.y - KEY_SPOT.y) < 24) {
      if (!s.engineOff) {
        s.engineOff = true;
        sfx(s, 'clunk', 0.7);
        good(s, 'Ignition off');
      }
      return true;
    }
  }
  if (st === 'workshop') {
    if ((d(p, OUTLET) < 34 || d(p, BREAKER) < 36) && !s.powerOff) {
      s.powerOff = true;
      sfx(s, 'clunk', 0.8);
      good(s, d(p, OUTLET) < 34 ? 'Unplugged: power is off' : 'Breaker off: power is off');
      return true;
    }
  }
  if (st === 'garage') {
    if (d(p, SWITCH) < 30) {
      fail(s, 'You flicked a light switch in a gas cloud. One spark can ignite it.');
      return true;
    }
    if (d(p, VALVE) < 34) {
      s.held = { kind: 'valve', last: Math.atan2(p.y - VALVE.y, p.x - VALVE.x) };
      return true;
    }
    const hy = doorHandleY(s);
    if (Math.abs(p.y - hy) < 28 && p.x > DOOR.x0 && p.x < DOOR.x1) {
      s.held = { kind: 'door' };
      return true;
    }
  }
  if (st === 'yard') {
    if (d(p, PHONE_SITE) < 36 && !s.called) {
      s.called = true;
      s.utilityT = 7;
      sfx(s, 'beep', 0.7);
      good(s, '911 called: they alert the power company');
      return true;
    }
    if (!s.walker.stopped && d(p, s.walker) < 34) {
      s.walker.stopped = true;
      sfx(s, 'tap', 0.8);
      good(s, '"Stay back! The line may be live!"');
      return true;
    }
    if (d(p, s.stick) < 34) {
      s.held = { kind: 'stick' };
      return true;
    }
  }
  if (st === 'lot') return false;
  return false;
}

export function doorHandleY(s: Sim) {
  return DOOR.y1 - 14 - s.door * (DOOR.y1 - DOOR.y0 - 30);
}

function checkSend(s: Sim) {
  const aedOk = !s.cfg.aed || s.aedSent;
  if (s.called && aedOk && !s.sendDone) {
    s.sendDone = true;
    s.stageT = -0.8;
  }
}

function grabAed(s: Sim, p: Pt): boolean {
  if (s.aedPhase === 'power') {
    if (d(p, AED_POWER) < 22) {
      s.aedPhase = 'pads';
      sfx(s, 'beep', 0.8);
      good(s, 'AED on: follow its voice');
      return true;
    }
    if (p.x > AED_BOX.x && p.y > AED_BOX.y && p.y < AED_BOX.y + AED_BOX.h) {
      info(s, 'Press the power button first');
      return true;
    }
    return false;
  }
  if (s.aedPhase === 'pads') {
    for (let i = 0; i < 2; i++) {
      const pd = s.pads[i];
      if (!pd.placed && d(p, pd) < 28) {
        s.held = { kind: 'pad', i };
        sfx(s, 'pickup', 0.6);
        return true;
      }
    }
    return false;
  }
  if (s.aedPhase === 'analyze' || s.aedPhase === 'shock') {
    if (s.toucher && d(p, TOUCH_SPOT) < 40) {
      s.toucher = false;
      sfx(s, 'tap', 0.8);
      good(s, '"Everyone clear!"');
      return true;
    }
    if (s.aedPhase === 'shock' && d(p, AED_SHOCK) < 24) {
      if (s.toucher) {
        fail(s, 'Someone was touching him. The shock went through them too.');
        return true;
      }
      s.shockFlash = 1;
      sfx(s, 'spark', 1);
      good(s, 'Shock delivered. Back on the chest NOW');
      s.aedPhase = 'done';
      s.good = 0;
      s.need = 10;
      s.ivs = [];
      s.lastDown = -1;
      s.cprPhase = 'resume';
      advance(s, 'cpr');
      return true;
    }
    if (p.x > 110 && p.x < 290 && p.y > 150 && p.y < 380) {
      mistake(s, s.aedPhase === 'analyze' ? 'Hands off while it analyzes: movement spoils the reading.' : 'Hands off! You would be shocked too.');
      return true;
    }
  }
  return false;
}

function grabRecovery(s: Sim, p: Pt): boolean {
  if (s.rolling && s.roll < 1) return true;
  if (s.recStep === 4) {
    if (d(p, { x: 232, y: 128 }) < 48) {
      s.held = { kind: 'head', y0: p.y, x0: p.x };
      return true;
    }
    return false;
  }
  const knee = farKnee(s);
  const cand: { which: 'near' | 'far' | 'foot' | 'knee'; at: Pt; step: number }[] = [
    { which: 'near', at: s.near, step: 0 },
    { which: 'far', at: s.far, step: 1 },
    { which: 'foot', at: s.foot, step: 2 },
    { which: 'knee', at: knee, step: 3 },
  ];
  let best: (typeof cand)[number] | null = null;
  let bd = 40;
  for (const c of cand) {
    const dd = d(p, c.at);
    if (dd < bd) {
      bd = dd;
      best = c;
    }
  }
  if (!best) return false;
  if (best.which === 'knee' && s.recStep < 3) {
    if (s.recStep < 2) {
      mistake(s, 'Arms first, then bend the far knee. Rolling now traps his arm.');
      return true;
    }
    best = cand[2];
  }
  if (best.step !== s.recStep && best.which !== 'knee') {
    const want = ['Near arm out at a right angle first, palm up', 'Far hand to his near cheek next', 'Bend the far knee up next', 'Pull the bent knee toward you to roll him'][s.recStep];
    info(s, want);
    return true;
  }
  s.held = { kind: 'limb', which: best.which };
  sfx(s, 'pickup', 0.4);
  return true;
}

export function drag(s: Sim, p: Pt) {
  const h = s.held;
  if (!h) return;
  switch (h.kind) {
    case 'rescuer': {
      s.rescuer = { x: Math.max(14, Math.min(VBW - 14, p.x)), y: Math.max(14, Math.min(VBH - 14, p.y)) };
      checkRescuer(s);
      break;
    }
    case 'triangle':
      s.tri.x = p.x;
      s.tri.y = p.y;
      break;
    case 'stick':
      s.stick = { ...p };
      if (!s.lineDead && wireDist(p) < 26) fail(s, 'Never move a downed line, even with a dry stick. Wood can conduct.');
      break;
    case 'valve': {
      const a = Math.atan2(p.y - VALVE.y, p.x - VALVE.x);
      let da = a - h.last;
      if (da > Math.PI) da -= Math.PI * 2;
      if (da < -Math.PI) da += Math.PI * 2;
      h.last = a;
      if (Math.hypot(p.x - VALVE.x, p.y - VALVE.y) < 8) break;
      const before = s.valve;
      s.valve = Math.max(0, Math.min(1, s.valve + da / (Math.PI * 2.5)));
      if (da < -0.02 && s.valve === 0) info(s, 'Clockwise closes it. Righty tighty');
      if (Math.floor(before * 6) !== Math.floor(s.valve * 6)) sfx(s, 'ratchet', 0.5);
      if (before < 1 && s.valve >= 1) good(s, 'Valve shut: the hiss stops');
      break;
    }
    case 'door': {
      const k = (DOOR.y1 - 14 - p.y) / (DOOR.y1 - DOOR.y0 - 30);
      const before = s.door;
      s.door = Math.max(s.door, Math.max(0, Math.min(1, k)));
      if (before < 0.7 && s.door >= 0.7) good(s, 'Door open: fresh air in');
      break;
    }
    case 'by': {
      const b = s.bys[h.i];
      b.x = p.x;
      b.y = p.y;
      break;
    }
    case 'chin': {
      s.tilt = Math.max(0, Math.min(1, h.t0 + (h.y0 - p.y) / 120));
      break;
    }
    case 'token':
      s.tok[h.which] = { ...p };
      break;
    case 'hands':
      s.hands.x = p.x;
      s.hands.y = p.y;
      break;
    case 'pad':
      s.pads[h.i].x = p.x;
      s.pads[h.i].y = p.y;
      break;
    case 'limb': {
      if (h.which === 'near') s.near = clampReach(SH_R, p, ARM * 2 - 2);
      else if (h.which === 'far') s.far = clampReach(SH_L, p, ARM * 2 - 2);
      else if (h.which === 'foot') s.foot = clampReach(HIP_L, { x: Math.min(p.x, 230), y: Math.max(p.y, 430) }, LEG * 2 - 2);
      else if (h.which === 'knee') {
        const k = farKnee(s);
        if (p.x - k.x > 70 && !s.rolling) {
          s.rolling = true;
          s.held = null;
          sfx(s, 'whoosh', 0.7);
          good(s, 'Rolled onto his side');
        }
      }
      break;
    }
    case 'head': {
      s.headTilt = Math.max(0, Math.min(1, Math.max((h.y0 - p.y) / 40, (p.x - h.x0) / 40)));
      break;
    }
    default:
      break;
  }
}

function checkRescuer(s: Sim) {
  const st = s.cfg.setting;
  const p = s.rescuer;
  if (st === 'road' && p.y < LANE_EDGE) {
    s.held = null;
    fail(s, 'You stepped into live traffic. Stay off the road: warn drivers from the shoulder.');
    return;
  }
  if (st === 'yard' && !s.lineDead && wireDist(p) < WIRE_R) {
    s.held = null;
    fail(s, 'You walked into the danger zone. The ground near a downed line can be live: stay 35+ ft away.');
    return;
  }
  if (st === 'lot') {
    const cx = lotCarX(s.t);
    if (Math.abs(p.x - cx) < LOT_AISLE.w / 2 + 14 && Math.abs(p.y - LOT_AISLE.y) < LOT_AISLE.h / 2 + 14) {
      s.held = null;
      s.rescuer = rescuerStart(st);
      s.bump = 1;
      mistake(s, 'Watch the reversing car! Check the scene for moving vehicles.');
      return;
    }
  }
  const c = CASUALTY[st];
  if (d(p, c) < KNEEL_R) {
    if (st === 'workshop' && !s.powerOff) {
      s.held = null;
      fail(s, 'He was still touching live current. It flowed into you. Power off first.');
      return;
    }
    const why = unsafe(s);
    if (why) {
      s.held = null;
      mistake(s, why);
      const L = d(p, c) || 1;
      s.rescuer = { x: c.x + ((p.x - c.x) / L) * 110, y: Math.min(VBH - 20, c.y + ((p.y - c.y) / L) * 110) };
      if (st === 'road' && s.rescuer.y < LANE_EDGE + 20) s.rescuer.y = LANE_EDGE + 60;
      return;
    }
    good(s, 'Scene safe. Kneel beside him');
    s.rescuer = { x: c.x + 30, y: c.y + 8 };
    advance(s, 'response');
  }
}

export function release(s: Sim) {
  const h = s.held;
  s.held = null;
  if (!h) return;
  switch (h.kind) {
    case 'triangle': {
      if (triZoneOk(s, s.tri)) {
        s.tri.placed = true;
        sfx(s, 'drop', 0.8);
        good(s, 'Triangle out: oncoming drivers warned');
      } else {
        const inLane = s.tri.y < LANE_EDGE;
        const wrongSide = s.tri.y >= TRI_ZONE.y0 - 10 && s.tri.y <= TRI_ZONE.y1 + 20 && (s.cfg.mirror ? s.tri.x > VBW / 2 : s.tri.x < VBW / 2);
        if (inLane) mistake(s, 'Not in the live lane. Set it on the shoulder, behind the scene.');
        else if (wrongSide) mistake(s, 'Wrong side. It goes behind the scene, facing traffic coming toward you.');
        else if (Math.hypot(s.tri.x - TRI_HOME.x, s.tri.y - TRI_HOME.y) > 40) info(s, 'Set it on the shoulder behind the car');
        s.tri.x = TRI_HOME.x;
        s.tri.y = TRI_HOME.y;
      }
      break;
    }
    case 'stick':
      s.stick = { ...STICK_HOME };
      break;
    case 'by': {
      const b = s.bys[h.i];
      const onCall = d(b, TASK_CALL) < 46;
      const onAed = s.cfg.aed && d(b, TASK_AED) < 46;
      if (onCall && !s.called) {
        b.task = 'call';
        s.called = true;
        sfx(s, 'drop', 0.7);
        const last = s.cfg.aed && !s.aedSent && s.bys.every((o) => o.task);
        if (last) s.aedSent = true;
        good(s, last ? '"You! Call 911 and bring back the AED."' : '"You! Call 911, put it on speaker."');
      } else if (onAed && !s.aedSent) {
        b.task = 'aed';
        s.aedSent = true;
        sfx(s, 'drop', 0.7);
        good(s, '"You! Find the AED and bring it here."');
      } else {
        if (onCall || onAed) info(s, 'Someone is already on that');
        b.x = b.home.x;
        b.y = b.home.y;
      }
      checkSend(s);
      break;
    }
    case 'chin': {
      if (s.tilt >= 0.62) {
        sfx(s, 'correct', 0.6);
        good(s, 'Airway open: the tongue is off the throat');
        s.tilt = 0.8;
        s.stageT = -0.7;
        s.held = null;
        s.bt = 0;
        // advance handled in tick after a beat
      } else {
        info(s, 'Tilt further: lift the chin until the airway opens');
      }
      break;
    }
    case 'token': {
      const tk = s.tok[h.which];
      const onBody = tk.x > 150 && tk.y > 300 && tk.y < 480;
      if (!onBody) {
        s.tok[h.which] = h.which === 'cpr' ? { ...TOK_CPR } : { ...TOK_REC };
        break;
      }
      s.tok[h.which] = h.which === 'cpr' ? { ...TOK_CPR } : { ...TOK_REC };
      if (s.bt < 5) {
        info(s, 'Keep watching: give it at least 5 seconds');
        break;
      }
      const normal = s.cfg.breath === 'normal';
      if (h.which === 'cpr' && normal) {
        mistake(s, 'He is breathing normally. That needs the recovery position, not CPR.');
        break;
      }
      if (h.which === 'rec' && !normal) {
        mistake(s, s.cfg.breath === 'agonal' ? 'Those gasps are NOT normal breathing. It is cardiac arrest: start CPR.' : 'No breathing at all. Start CPR now.');
        break;
      }
      advance(s, normal ? 'recovery' : 'cpr');
      break;
    }
    case 'hands': {
      const dd = d(s.hands, CHEST);
      if (dd < CHEST.r) {
        s.hands = { x: CHEST.x, y: CHEST.y, placed: true };
        sfx(s, 'drop', 0.7);
        good(s, 'Heel of hand on the breastbone. Push!');
      } else {
        const hp = s.hands;
        if (hp.x > 120 && hp.x < 280 && hp.y > 150 && hp.y < 400) {
          if (hp.y > CHEST.y + CHEST.r) mistake(s, 'Too low: that is the belly. Centre of the chest, lower half of the breastbone.');
          else if (hp.y < CHEST.y - CHEST.r - 6) mistake(s, 'Too high. Lower half of the breastbone, between the nipples.');
          else mistake(s, 'That is on the ribs. Centre of the chest, right on the breastbone.');
        }
        s.hands = { ...HANDS_HOME, placed: false };
      }
      break;
    }
    case 'press': {
      if (s.downAt >= 0 && s.t - s.downAt > 0.75) info(s, 'Let the chest come all the way back up');
      s.downAt = -1;
      break;
    }
    case 'pad': {
      const pd = s.pads[h.i];
      let hit = -1;
      for (let k = 0; k < 2; k++) if (d(pd, PAD_T[k]) < PAD_T[k].r && !s.pads.some((o, j) => j !== h.i && o.placed && d(o, PAD_T[k]) < 6)) hit = k;
      if (hit >= 0) {
        pd.x = PAD_T[hit].x;
        pd.y = PAD_T[hit].y;
        pd.placed = true;
        sfx(s, 'drop', 0.7);
        if (s.pads.every((q) => q.placed)) {
          good(s, '"Analyzing. Do not touch the patient."');
          s.aedPhase = 'analyze';
          s.aedT = 0;
          s.toucher = s.cfg.toucher;
        }
      } else {
        if (pd.x > 110 && pd.x < 300 && pd.y > 150 && pd.y < 400) {
          mistake(s, 'Wrong spot. One pad below his right collarbone, the other low on his left side under the armpit.');
        }
        pd.x = PAD_HOME[h.i].x;
        pd.y = PAD_HOME[h.i].y;
      }
      break;
    }
    case 'limb': {
      if (h.which === 'near') {
        if (d(s.near, REC_T.near) < REC_T.near.r) {
          s.near = { x: REC_T.near.x, y: REC_T.near.y };
          s.recStep = 1;
          sfx(s, 'drop', 0.6);
          good(s, 'Near arm out, elbow bent, palm up');
        } else s.near = { ...HAND_R0 };
      } else if (h.which === 'far') {
        if (d(s.far, REC_T.far) < REC_T.far.r) {
          s.far = { x: REC_T.far.x, y: REC_T.far.y };
          s.recStep = 2;
          sfx(s, 'drop', 0.6);
          good(s, 'Back of his hand against his near cheek');
        } else s.far = { ...HAND_L0 };
      } else if (h.which === 'foot') {
        if (d(s.foot, REC_T.foot) < REC_T.foot.r) {
          s.foot = { x: REC_T.foot.x, y: REC_T.foot.y };
          s.recStep = 3;
          sfx(s, 'drop', 0.6);
          good(s, 'Far knee up, foot flat');
        } else s.foot = { ...FOOT_L0 };
      }
      break;
    }
    case 'head': {
      if (s.headTilt >= 0.6) {
        s.headTilt = 1;
        s.recStep = 5;
        sfx(s, 'correct', 0.6);
        good(s, 'Head tilted back: airway stays open');
        s.stageT = -1;
      } else s.headTilt = 0;
      break;
    }
    default:
      break;
  }
}

export function tickSim(s: Sim, dt: number, playing: boolean) {
  s.t += dt;
  s.shake = Math.max(0, s.shake - dt * 3);
  s.shout = Math.max(0, s.shout - dt);
  s.bump = Math.max(0, s.bump - dt * 2);
  s.press = s.held?.kind === 'press' ? 1 : Math.max(0, s.press - dt * 7);
  s.shockFlash = Math.max(0, s.shockFlash - dt * 2.5);
  for (const b of s.bys) if (b.task) b.gone = Math.min(1, b.gone + dt * 1.5);
  if (!playing) return;
  s.stageT += dt;
  const st = s.stage;
  if (st === 'danger') {
    const cs = s.cfg.setting;
    if (cs === 'yard') {
      if (s.utilityT > 0) {
        s.utilityT -= dt;
        if (s.utilityT <= 0) {
          s.lineDead = true;
          sfx(s, 'clunk', 0.9);
          good(s, 'Power company: "Line is dead." Go!');
        }
      }
      const w = s.walker;
      if (!w.stopped && !w.turned && s.t > 2.5) {
        const c = CASUALTY.yard;
        const L = d(w, c) || 1;
        w.x += ((c.x - w.x) / L) * 26 * dt;
        w.y += ((c.y - w.y) / L) * 26 * dt;
        if (!s.lineDead && wireDist(w) < WIRE_R) {
          w.turned = true;
          mistake(s, 'A neighbor walked into the danger zone. Shout to keep everyone back.');
        }
      }
      if (w.turned) {
        w.x = Math.max(44, w.x - 60 * dt);
        w.y = Math.min(560, w.y + 30 * dt);
      }
    }
    if (cs === 'lot') checkRescuer(s);
  } else if (st === 'response') {
    if (s.taps >= 3 && s.stageT >= 0) advance(s, 'send');
  } else if (st === 'send') {
    if (s.cfg.setting === 'yard' && s.called && s.stageT > 0.6 && !s.cfg.aed) {
      // 911 was already called during the danger step
      good(s, '911 already on the way');
      advance(s, 'airway');
    } else if (s.sendDone && s.stageT >= 0) {
      advance(s, 'airway');
    }
  } else if (st === 'airway') {
    if (!s.held && s.tilt < 0.62) s.tilt = Math.max(0, s.tilt - dt * 1.5);
    if (s.tilt >= 0.62 && !s.held && s.stageT >= 0) advance(s, 'breathing');
  } else if (st === 'breathing') {
    s.bt += dt;
    if (s.bt > 10.5 && !s.warned10) {
      s.warned10 = true;
      mistake(s, '10 seconds max! Not sure it is normal? Treat it as not breathing: CPR.');
    }
  } else if (st === 'aed') {
    if (s.aedPhase === 'analyze') {
      s.aedT += dt;
      if (s.aedT > 3) {
        s.aedPhase = 'shock';
        sfx(s, 'beep', 0.9);
        info(s, '"Shock advised. Stand clear."');
      }
    }
  } else if (st === 'recovery') {
    if (s.rolling && s.roll < 1) {
      s.roll = Math.min(1, s.roll + dt * 1.4);
      if (s.roll >= 1) {
        s.recStep = 4;
        info(s, 'Now tilt his head back to keep the airway open');
      }
    }
    if (s.recStep === 5 && s.stageT >= 0) {
      good(s, 'Recovery position. Keep checking his breathing');
      advance(s, 'won');
    }
  }
}

export const COPY: Record<Stage, { letter: string; title: string; hint: string }> = {
  danger: { letter: 'D', title: 'Danger', hint: 'Make the scene safe, then drag yourself to him' },
  response: { letter: 'R', title: 'Response', hint: 'Tap both shoulders and shout' },
  send: { letter: 'S', title: 'Send for help', hint: 'Drag a person to each job' },
  airway: { letter: 'A', title: 'Airway', hint: 'Drag the chin up: head tilt, chin lift' },
  breathing: { letter: 'B', title: 'Breathing', hint: 'Watch the chest 5-10 s, then act' },
  cpr: { letter: 'C', title: 'CPR', hint: 'Hands on the chest, push 100-120 a minute' },
  aed: { letter: 'D', title: 'Defibrillation', hint: 'Power on, pads on, stand clear' },
  recovery: { letter: 'R', title: 'Recovery position', hint: 'Arm, hand to cheek, knee up, roll' },
  won: { letter: '✓', title: 'Handed over', hint: '' },
};

export function dangerHint(s: Sim) {
  const st = s.cfg.setting;
  if (st === 'road') return 'Warn traffic and stop the engine, then go to him';
  if (st === 'workshop') return 'He may be live. Kill the power, then go';
  if (st === 'garage') return 'Gas! Air it out, shut the source. No switches';
  if (st === 'yard') return s.lineDead ? 'Line is dead. Go to him' : 'Live line down. Call, keep back, wait';
  return 'Check for moving cars, then go to him';
}

export function sendHint(s: Sim) {
  if (!s.bys.length) return s.called ? '' : 'Nobody here: tap your phone, put it on speaker';
  return s.cfg.aed ? 'Drag one person to 911, one to the AED' : 'Drag a person to 911';
}

export function aedHint(s: Sim) {
  if (s.aedPhase === 'power') return 'Press the green power button';
  if (s.aedPhase === 'pads') return 'Pads: upper right chest, lower left side';
  if (s.aedPhase === 'analyze') return s.toucher ? 'Someone is touching him!' : 'Analyzing. Nobody touch him';
  if (s.aedPhase === 'shock') return s.toucher ? 'Clear everyone before you shock' : 'Stand clear, press the flashing shock button';
  return '';
}

export function recHint(s: Sim) {
  return ['Drag his near hand out to a right angle, palm up', 'Drag his far hand to his near cheek', 'Drag his far foot up to bend the knee', 'Drag the bent knee toward you to roll him', 'Drag his head back to open the airway', 'Done'][s.recStep] ?? '';
}
