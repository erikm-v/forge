import type { Pt } from '../shared/scene';
import { Rotor, bad, baseSim, failRun, good, info, sfx, stepDone, winRun, type BaseSim, type Hud } from '../caulk/simCore';
import type { DoorVariant } from './variants';

/**
 * Sagging, squeaky door. Swing test, read the gaps, find the loose hinge, snug its screws,
 * fix the stripped hole (3-in screw into the stud, or glued toothpicks), grease the squeaky pin
 * one hinge at a time, file the strike when the latch misses. Pure sim.
 */

// overview door geometry
export const OPEN = { x0: 44, x1: 236, y0: 30, y1: 330 };
export const DOOR = { x0: 50, x1: 230, y0: 36, y1: 324 };
export const PIVOT: Pt = { x: 50, y: 304 };
export const HINGE_Y = [56, 180, 304];
export const LATCH: Pt = { x: 230, y: 185 };
export const SAG0 = 2.4; // degrees of sag with the top hinge fully loose
/** close-up panel */
export const CU = { y0: 344, y1: 492 };
export const HOLES = [
  { x: 186, y: 378, stud: true },
  { x: 150, y: 418, stud: false },
  { x: 186, y: 458, stud: true },
];
export const KNUCKLE = { x: 200, top: 362, bot: 478 };
export const PIN_OUT: Pt = { x: 320, y: 420 };
export const NAILSET: Pt = { x: 200, y: 488 };
export const STRIKE = { x: 200, top: 404, bot: 432 };

export type DTool = 'driver' | 'long' | 'picks' | 'hammer' | 'grease' | 'oil' | 'marker' | 'file';
export const DTOOL_NAME: Record<DTool, string> = {
  driver: 'Screwdriver',
  long: '3-in screw',
  picks: 'Glue + picks',
  hammer: 'Hammer + set',
  grease: 'Lithium grease',
  oil: 'Cooking oil',
  marker: 'Marker',
  file: 'File',
};

export type Screw = { kind: 'std' | 'long' | 'empty'; back: number; extra: number; stripped: boolean; w: number; rot: number; fixed: boolean };
export type Pin = { rise: number; out: boolean; greased: boolean; squeaky: boolean };
export type DStage = 'test1' | 'rub' | 'which' | 'fix' | 'mark' | 'file' | 'pin' | 'final';

export type DoorSim = BaseSim & {
  vr?: DoorVariant;
  tools: DTool[];
  tool: DTool | null;
  stages: DStage[];
  si: number;
  screws: Screw[];
  pins: Pin[];
  focus: number;
  swing: number;
  opened: boolean;
  grabbing: boolean;
  latched: boolean;
  bounce: number;
  squeakT: number;
  turning: { i: number; r: Rotor; wrong: number } | null;
  pinDrag: Pt | null;
  overWarned: boolean;
  spinWarned: boolean;
  strikeOff: number;
  marked: boolean;
  fileBot: number;
  fileTop: number;
  fileLast: Pt | null;
  overFiled: boolean;
  wrongEdge: boolean;
  stripCount: number;
  autoClose: number;
};

export function freshDoor(vr?: DoorVariant): DoorSim {
  const tasks = vr?.tasks ?? ['sag', 'squeak'];
  const sag = tasks.includes('sag');
  const stages: DStage[] = ['test1'];
  if (sag) stages.push('rub', 'which', 'fix');
  if (tasks.includes('strike')) stages.push('mark', 'file');
  if (tasks.includes('squeak')) stages.push('pin');
  stages.push('final');
  const tools: DTool[] = ['driver'];
  if (sag) tools.push(vr?.toothpicks ? 'picks' : 'long');
  if (tasks.includes('squeak')) tools.push('hammer', 'grease', 'oil');
  if (tasks.includes('strike')) tools.push('marker', 'file');
  const std = (back: number): Screw => ({ kind: 'std', back, extra: 0, stripped: false, w: 0.2, rot: 0, fixed: false });
  const screws: Screw[] = sag ? [{ kind: 'std', back: 0.3, extra: 0, stripped: true, w: 0.6, rot: 0, fixed: false }, std(1.2), std(1.2)] : [std(0), std(0), std(0)];
  const squeak = tasks.includes('squeak');
  const pins: Pin[] = [0, 1, 2].map((i) => ({ rise: 0, out: false, greased: false, squeaky: squeak && (vr?.allSqueak ? true : i === 1) }));
  return {
    ...baseSim(),
    vr,
    tools,
    tool: null,
    stages,
    si: 0,
    screws,
    pins,
    focus: vr?.allSqueak ? 0 : 1,
    swing: 0,
    opened: false,
    grabbing: false,
    latched: !sag,
    bounce: 0,
    squeakT: 0,
    turning: null,
    pinDrag: null,
    overWarned: false,
    spinWarned: false,
    strikeOff: tasks.includes('strike') ? 5 : 0,
    marked: false,
    fileBot: 0,
    fileTop: 0,
    fileLast: null,
    overFiled: false,
    wrongEdge: false,
    stripCount: 0,
    autoClose: 0,
  };
}

export const stage = (s: DoorSim) => s.stages[s.si];
const near = (a: Pt, b: Pt, r: number) => Math.hypot(a.x - b.x, a.y - b.y) < r;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** how far the top hinge is pulled in: 0 = sagging, 1 = true, >1 = overdriven */
export function pull(s: DoorSim): number {
  if (!s.vr?.tasks?.includes('sag') && s.vr?.tasks) return 1;
  let P = 0;
  for (const [i, sc] of s.screws.entries()) {
    if (sc.kind === 'empty' || sc.stripped) continue;
    if (sc.kind === 'std') P += sc.w * clamp(1 - sc.back / 1.25, 0, 1);
    else {
      const w = HOLES[i].stud ? 0.6 : 0.15;
      P += w * clamp(1 - sc.back / 4, 0, 1) + (HOLES[i].stud ? 0.6 * sc.extra : 0);
    }
  }
  return P;
}
export const sagDeg = (s: DoorSim) => SAG0 * (1 - pull(s));
export function rot(s: DoorSim, p: Pt): Pt {
  const a = (sagDeg(s) * Math.PI) / 180;
  const dx = p.x - PIVOT.x;
  const dy = p.y - PIVOT.y;
  return { x: PIVOT.x + dx * Math.cos(a) - dy * Math.sin(a), y: PIVOT.y + dx * Math.sin(a) + dy * Math.cos(a) };
}
/** reveal gaps in overview px (6 px = 1/8 in) */
export function gaps(s: DoorSim) {
  const tl = rot(s, { x: DOOR.x0, y: DOOR.y0 });
  const tr = rot(s, { x: DOOR.x1, y: DOOR.y0 });
  const la = rot(s, LATCH);
  return { hinge: tl.x - OPEN.x0, latch: OPEN.x1 - tr.x, drop: la.y - LATCH.y + s.strikeOff, head: tr.y - OPEN.y0 };
}
export const rubs = (s: DoorSim) => gaps(s).latch < 1.5;
export const latchFits = (s: DoorSim) => {
  const g = gaps(s);
  if (s.strikeOff) return s.fileBot * 0.333 >= g.drop - 1;
  return Math.abs(g.drop) <= 2.5;
};
export const knobX = (swing: number) => DOOR.x0 + 172 * (1 - 0.72 * swing);

function advance(s: DoorSim) {
  s.si = Math.min(s.stages.length - 1, s.si + 1);
  s.tool = null;
  stepDone(s);
  sfx(s, 'correct', 0.6);
  const st = stage(s);
  if (st === 'final') s.opened = false;
  if (st === 'pin') {
    const first = s.pins.findIndex((p) => p.squeaky);
    if (first >= 0) s.focus = first;
  }
}

export const TSLOT = (s: DoorSim, i: number): Pt => {
  const n = s.tools.length;
  const w = Math.min(76, 380 / n);
  return { x: 200 - (w * (n - 1)) / 2 + i * w, y: 568 };
};

/* ---------------- input ---------------- */

export function doorDown(s: DoorSim, p: Pt): boolean {
  if (s.done) return false;
  for (let i = 0; i < s.tools.length; i++) {
    if (near(p, TSLOT(s, i), 34)) {
      const t = s.tools[i];
      s.tool = s.tool === t ? null : t;
      sfx(s, 'tap');
      return true;
    }
  }
  const st = stage(s);
  // the knob: swing tests
  if ((st === 'test1' || st === 'final') && near(p, { x: knobX(s.swing), y: LATCH.y }, 36)) {
    s.grabbing = true;
    return true;
  }
  if (st === 'rub' && p.y < CU.y0 - 6 && p.x < 254) {
    if (near(p, { x: OPEN.x1, y: OPEN.y0 }, 40)) {
      good(s, 'Right: tight at the top latch corner.');
      advance(s);
    } else bad(s, 'The gap there is fine. Look where the door touches the frame.');
    return true;
  }
  if (st === 'which' && p.y < CU.y0 - 6 && p.x < 254) {
    const h = HINGE_Y.findIndex((y) => Math.abs(p.y - y) < 26 && p.x < 90);
    if (h === 0) {
      good(s, 'Top hinge. Its screws have pulled loose.');
      advance(s);
    } else if (h > 0) bad(s, 'That hinge is tight. A tight top-latch corner means the TOP hinge let go.');
    else info(s, 'Tap one of the hinges.');
    return true;
  }
  if (st === 'fix') return fixDown(s, p);
  if (st === 'mark') {
    if (near(p, rot(s, LATCH), 30)) {
      if (s.tool !== 'marker') {
        info(s, 'Hold the marker to color the latch.');
        return true;
      }
      if (s.marked) return true;
      s.marked = true;
      s.autoClose = 0.01;
      sfx(s, 'tap');
      return true;
    }
    return false;
  }
  if (st === 'file') {
    if (s.tool !== 'file') {
      if (p.y > CU.y0) info(s, 'Hold the file.');
      return p.y > CU.y0;
    }
    if (p.y > CU.y0 && p.y < CU.y1) {
      s.fileLast = { ...p };
      return true;
    }
    return false;
  }
  if (st === 'pin') return pinDown(s, p);
  return false;
}

function fixDown(s: DoorSim, p: Pt): boolean {
  for (let i = 0; i < HOLES.length; i++) {
    const h = HOLES[i];
    if (!near(p, h, 26)) continue;
    const sc = s.screws[i];
    if (sc.kind === 'empty') {
      if (s.tool === 'long') {
        s.screws[i] = { kind: 'long', back: 4, extra: 0, stripped: false, w: 0.6, rot: 0, fixed: true };
        sfx(s, 'clunk', 0.6);
        if (!h.stud) info(s, 'That hole sits over the shim gap, not the stud. It will not pull.');
        else info(s, 'Drive it clockwise into the stud.');
      } else if (s.tool === 'picks') {
        s.screws[i] = { kind: 'std', back: 1.2, extra: 0, stripped: false, w: i === 0 ? 0.6 : 0.2, rot: 0, fixed: true };
        sfx(s, 'snap', 0.6);
        good(s, 'Glued toothpicks in, snapped flush. Drive the screw back.');
      } else info(s, s.vr?.toothpicks ? 'Empty hole: fill it with glued toothpicks.' : 'Empty hole: a 3-in screw goes here.');
      return true;
    }
    if (s.tool !== 'driver') {
      info(s, 'Hold the screwdriver.');
      return true;
    }
    const r = new Rotor();
    r.start(p, h);
    s.turning = { i, r, wrong: 0 };
    return true;
  }
  return false;
}

function pinDown(s: DoorSim, p: Pt): boolean {
  // focus a hinge on the overview
  if (p.y < CU.y0 - 6 && p.x < 110) {
    const h = HINGE_Y.findIndex((y) => Math.abs(p.y - y) < 28);
    if (h >= 0) {
      s.focus = h;
      sfx(s, 'tap', 0.5);
      return true;
    }
  }
  const pin = s.pins[s.focus];
  const head: Pt = { x: KNUCKLE.x, y: KNUCKLE.top - 10 - pin.rise * 60 };
  if (!pin.out) {
    if (s.tool === 'hammer' && near(p, NAILSET, 30) && pin.rise < 0.7) {
      pin.rise = Math.min(0.72, pin.rise + 0.18);
      sfx(s, 'tap');
      if (pin.rise >= 0.7) info(s, 'Pin is loose. Pull it out.');
      return true;
    }
    if (s.tool === 'hammer' && near(p, head, 28) && pin.rise > 0 && pin.greased) {
      pin.rise = Math.max(0, pin.rise - 0.18);
      sfx(s, 'tap');
      if (pin.rise <= 0.01) {
        pin.rise = 0;
        if (pin.greased) {
          pin.squeaky = false;
          good(s, 'Pin seated and greased.');
          sfx(s, 'clunk', 0.5);
        }
      }
      return true;
    }
    if (near(p, head, 26) && pin.rise >= 0.7 && (s.tool === null || s.tool === 'hammer')) {
      s.pinDrag = { ...p };
      return true;
    }
    if (near(p, head, 26) && pin.rise < 0.7) {
      info(s, s.tool === 'hammer' ? 'Tap from below, on the nail set, to drive the pin up.' : 'Stuck. Tap it up from below with the nail set and hammer.');
      return true;
    }
    return false;
  }
  // pin is out
  if (near(p, PIN_OUT, 40)) {
    if (s.tool === 'grease') {
      if (!pin.greased) {
        pin.greased = true;
        sfx(s, 'drop', 0.5);
        good(s, 'Coated. Slide it back in.');
      }
      return true;
    }
    if (s.tool === 'oil') {
      bad(s, 'Cooking oil gums up and goes rancid. Use white lithium grease or silicone spray.');
      return true;
    }
    s.pinDrag = { ...p };
    return true;
  }
  return false;
}

export function doorMove(s: DoorSim, p: Pt) {
  if (s.done) return;
  if (s.grabbing) {
    let target = clamp((1 - (p.x - DOOR.x0) / 172) / 0.72, 0, 1);
    const minSw = rubs(s) ? 0.07 : 0;
    if (target < minSw) {
      if (s.swing > minSw + 0.005) {
        sfx(s, 'thud', 0.5);
        info(s, 'It rubs at the top corner and will not close.');
      }
      target = minSw;
    }
    const moved = Math.abs(target - s.swing);
    if (target > 0.02) s.latched = false;
    s.swing = target;
    if (s.swing > 0.6) s.opened = true;
    if (moved > 0.002 && s.pins.some((q) => q.squeaky)) {
      s.squeakT += moved;
      if (s.squeakT > 0.12) {
        s.squeakT = 0;
        sfx(s, 'creak', 0.8);
      }
    }
    return;
  }
  if (s.turning) {
    turnMove(s, p);
    return;
  }
  if (s.pinDrag) {
    s.pinDrag = { ...p };
    return;
  }
  if (stage(s) === 'file' && s.fileLast && s.tool === 'file') {
    const dx = Math.abs(p.x - s.fileLast.x);
    const y = p.y;
    const bot = STRIKE.bot + s.fileBot;
    const top = STRIKE.top - s.fileTop;
    if (Math.abs(y - bot) < 14 && p.x > STRIKE.x - 30 && p.x < STRIKE.x + 30) {
      s.fileBot += dx * 0.035;
      if (dx > 2 && Math.random() < 0.3) sfx(s, 'ratchet', 0.3);
      if (s.fileBot > 24 && !s.overFiled) {
        s.overFiled = true;
        bad(s, 'Filed past 1/8 in. That weakens the strike. Bigger misses: move the plate.');
      }
    } else if (Math.abs(y - top) < 14 && p.x > STRIKE.x - 30 && p.x < STRIKE.x + 30 && dx > 1) {
      s.fileTop += dx * 0.02;
      if (!s.wrongEdge) {
        s.wrongEdge = true;
        bad(s, 'Wrong edge. The mark shows the latch hits below the opening.');
      }
    }
    s.fileLast = { ...p };
  }
}

function turnMove(s: DoorSim, p: Pt) {
  const tn = s.turning!;
  const h = HOLES[tn.i];
  const sc = s.screws[tn.i];
  const d = tn.r.move(p, h, 7);
  if (!d) return;
  const turns = d / (Math.PI * 2);
  sc.rot += d;
  if (sc.stripped) {
    if (turns > 0) {
      if (!s.spinWarned) {
        s.spinWarned = true;
        info(s, 'It just spins: the hole is stripped. Back it out.');
      }
      return;
    }
    sc.back -= turns;
    if (sc.back > 1.1) {
      s.screws[tn.i] = { kind: 'empty', back: 0, extra: 0, stripped: false, w: sc.w, rot: 0, fixed: false };
      s.turning = null;
      sfx(s, 'pickup');
      info(s, s.vr?.toothpicks ? 'Out. Fill the stripped hole with glued toothpicks.' : 'Out. Put a 3-in screw in that hole to reach the stud.');
    }
    return;
  }
  // tighten (clockwise positive) or loosen
  if (sc.back > 0 || turns < 0) {
    sc.back -= turns;
    if (sc.back < 0) {
      sc.extra += -sc.back;
      sc.back = 0;
    }
    if (sc.back > 2.4 && sc.kind === 'std') {
      s.screws[tn.i] = { kind: 'empty', back: 0, extra: 0, stripped: false, w: sc.w, rot: 0, fixed: false };
      s.turning = null;
      sfx(s, 'pickup');
      return;
    }
    if (turns < 0 && sc.extra > 0) {
      sc.extra = Math.max(0, sc.extra + turns);
      sc.back = 0;
    }
    if (Math.random() < Math.abs(turns) * 6) sfx(s, 'ratchet', 0.25);
  } else {
    sc.extra += turns;
    if (sc.kind === 'std' && sc.extra > 0.6) {
      sc.stripped = true;
      sc.extra = 0;
      sc.back = 0.3;
      s.stripCount++;
      s.turning = null;
      bad(s, 'Overtightened: the screw stripped its hole. Stop at snug.');
      return;
    }
    if (sc.kind === 'long') {
      sc.extra = Math.min(0.7, sc.extra);
      if (pull(s) > 1.22 && !s.overWarned) {
        s.overWarned = true;
        bad(s, 'Overdriven: the 3-in screw is bowing the jamb. Back it off a touch.');
      }
    }
  }
}

export function doorUp(s: DoorSim, p: Pt) {
  if (s.done) return;
  if (s.grabbing) {
    s.grabbing = false;
    if (s.swing <= 0.02) closeAttempt(s);
    return;
  }
  s.turning = null;
  s.fileLast = null;
  if (s.pinDrag) {
    const pin = s.pins[s.focus];
    const at = s.pinDrag;
    s.pinDrag = null;
    if (!pin.out) {
      if (at.y < KNUCKLE.top - 50) {
        const other = s.pins.findIndex((q, i) => i !== s.focus && q.out);
        if (other >= 0) {
          failRun(s, 'Two pins out at once and the door dropped off its hinges. Do one hinge at a time.');
          return;
        }
        pin.out = true;
        sfx(s, 'pickup');
        info(s, 'Grease the pin.');
      }
    } else if (near(at, { x: KNUCKLE.x, y: KNUCKLE.top - 20 }, 40)) {
      if (!pin.greased) {
        info(s, 'Grease it before it goes back in.');
        return;
      }
      pin.out = false;
      pin.rise = 0.7;
      sfx(s, 'clunk', 0.5);
      info(s, 'Tap it down with the hammer.');
    }
    void p;
  }
}

function closeAttempt(s: DoorSim) {
  if (rubs(s)) return;
  if (s.swing > 0.02) return;
  s.swing = 0;
  if (latchFits(s)) {
    if (!s.latched) {
      s.latched = true;
      sfx(s, 'clunk', 0.8);
    }
  } else {
    s.bounce = 0.6;
    sfx(s, 'thud', 0.6);
    info(s, 'The latch hits the strike plate and will not catch.');
  }
  const st = stage(s);
  if (st === 'test1' && s.opened) {
    const issues: string[] = [];
    if (s.pins.some((q) => q.squeaky)) issues.push('squeaks');
    if (!s.latched) issues.push('will not latch');
    info(s, issues.length ? `It ${issues.join(' and ')}.` : 'Seems fine?');
  }
}

/* ---------------- tick ---------------- */

export function doorTick(s: DoorSim, dt: number) {
  if (s.done) return;
  const st = stage(s);
  if (s.bounce > 0) {
    s.swing = Math.max(s.swing, s.bounce * 0.12);
    s.bounce = Math.max(0, s.bounce - dt * 1.5);
  }
  if (st === 'test1') {
    if (s.opened && !s.grabbing && (s.swing <= 0.08 || s.latched)) {
      if (rubs(s)) good(s, 'Rubs at the top latch corner. Read the gaps.');
      advance(s);
    }
  } else if (st === 'fix') {
    const P = pull(s);
    const allSnug = s.screws.every((sc) => sc.kind !== 'empty' && !sc.stripped && sc.back <= 0.02);
    if (allSnug && P >= 0.89 && P <= 1.11 && !s.turning) {
      good(s, 'Gaps even. The top hinge is tight to the stud.');
      advance(s);
    }
  } else if (st === 'mark') {
    if (s.autoClose > 0) {
      s.autoClose += dt;
      if (s.autoClose > 1) {
        s.autoClose = 0;
        good(s, 'The mark shows the latch hits below the opening.');
        advance(s);
      }
    }
  } else if (st === 'file') {
    if (latchFits(s) && !s.fileLast) {
      good(s, 'Opening widened. The latch clears now.');
      advance(s);
    }
  } else if (st === 'pin') {
    if (s.pins.every((q) => !q.squeaky && !q.out && q.rise <= 0)) {
      good(s, 'Quiet hinges.');
      advance(s);
    }
  } else if (st === 'final') {
    if (s.opened && s.latched && s.swing <= 0.001 && !s.grabbing) {
      let q = 1 - s.stripCount * 0.1;
      if (s.overWarned) q -= 0.08;
      if (s.overFiled) q -= 0.1;
      if (s.wrongEdge) q -= 0.05;
      s.quality = Math.max(0.3, q);
      winRun(s);
    }
  }
}

/* ---------------- HUD ---------------- */

const COPY: Record<DStage, { title: string; hint: string }> = {
  test1: { title: 'Swing test', hint: 'Drag the knob: open the door, then shut it' },
  rub: { title: 'Read the gaps', hint: 'Tap where the door is tight to the frame' },
  which: { title: 'Find the culprit', hint: 'Which hinge let the door drop?' },
  fix: { title: 'Fix the top hinge', hint: 'Snug the screws clockwise. Watch the gaps' },
  mark: { title: 'Where does it hit?', hint: 'Hold the marker and tap the latch' },
  file: { title: 'File the strike', hint: 'File the edge of the opening the mark shows' },
  pin: { title: 'Kill the squeak', hint: 'Tap the pin up from below, then pull it' },
  final: { title: 'Final test', hint: 'Open it, then shut it: quiet and latched' },
};

export function doorHud(s: DoorSim): Hud {
  const st = stage(s);
  let hint = COPY[st].hint;
  if (st === 'fix') {
    const sc0 = s.screws.findIndex((sc) => sc.stripped);
    const empty = s.screws.findIndex((sc) => sc.kind === 'empty');
    if (empty >= 0) hint = s.vr?.toothpicks ? 'Hold glue + picks, tap the empty hole' : 'Hold the 3-in screw, tap the empty hole';
    else if (sc0 >= 0 && s.spinWarned) hint = 'Stripped: turn it counter-clockwise to back it out';
    else if (pull(s) > 1.11) hint = 'Too far: back the long screw off a little';
  }
  if (st === 'pin') {
    const pin = s.pins[s.focus];
    if (!pin.squeaky && s.pins.some((q) => q.squeaky)) hint = 'This one is done. Tap the next squeaky hinge';
    else if (pin.out && !pin.greased) hint = 'Hold the grease and tap the pin';
    else if (pin.out) hint = 'Drag the pin back into the knuckle';
    else if (pin.greased && pin.rise > 0) hint = 'Hammer the pin head back down';
    else if (pin.rise >= 0.7) hint = 'Drag the pin head up and out';
  }
  return { title: COPY[st].title, hint, step: s.si, total: s.stages.length, warn: st === 'fix' && pull(s) > 1.15 };
}

export function doorInfo(s: DoorSim, p: Pt): string | null {
  if (p.y < CU.y0 && p.x < 70 && HINGE_Y.some((y) => Math.abs(p.y - y) < 20)) return 'hf-hinge-pin';
  if (p.y < CU.y0 && Math.abs(p.x - OPEN.x1) < 14 && Math.abs(p.y - LATCH.y) < 20) return 'hf-strike-plate';
  if (p.y < CU.y0 && p.x < 254 && (Math.abs(p.x - OPEN.x1) < 8 || Math.abs(p.y - OPEN.y0) < 8)) return 'hf-reveal';
  if (stage(s) === 'fix' && HOLES.some((h) => near(p, h, 16)) && s.screws.some((sc) => sc.stripped)) return 'hf-stripped-screw';
  return null;
}
