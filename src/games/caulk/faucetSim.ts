import type { Pt } from '../shared/scene';
import { Rotor, bad, baseSim, failRun, good, info, sfx, stepDone, winRun, type BaseSim, type Hud } from './simCore';
import type { CaulkVariant } from './variants';

/** Fix a dripping faucet: shut off, relieve, plug, strip, match, rebuild in reverse, water on slowly, test. */

export type FTool = 'flat' | 'phillips' | 'wrench' | 'pliers' | 'hand';
export const FTOOLS: FTool[] = ['flat', 'phillips', 'wrench', 'pliers', 'hand'];
export const FSLOT = (i: number): Pt => ({ x: 48 + i * 76, y: 562 });
export const TOOL_NAME: Record<FTool, string> = { flat: 'flat screwdriver', phillips: 'Phillips screwdriver', wrench: 'adjustable wrench', pliers: 'pliers', hand: 'bare hands' };

export const DECK = 230;
export const DRAIN: Pt = { x: 200, y: 322 };
export const VALVES: Pt[] = [
  { x: 120, y: 418 },
  { x: 280, y: 418 },
];
export const VALVE_CLOSED = Math.PI * 3; // 1.5 turns clockwise
export const MAT_Y = 52;
export const matSlot = (i: number): Pt => ({ x: 44 + i * 62, y: MAT_Y });
export const BENCH: Pt = { x: 352, y: 176 };
export const PLUG_HOME: Pt = { x: 46, y: 216 };

export type PartId = 'cap' | 'screw' | 'handle' | 'nut' | 'cartridge' | 'stem' | 'brass' | 'washer';
export type Part = {
  id: PartId;
  name: string;
  tool: FTool;
  act: 'pry' | 'turn' | 'pull';
  turns: number;
  /** installed position */
  home: Pt;
  /** holds back water pressure: never remove with the supply on */
  pressure?: boolean;
  small?: boolean;
  match?: boolean;
  /** lives at the bench (sub-part of the stem) */
  bench?: boolean;
};

export type Cand = { id: number; ok: boolean; len: number; tone: string; style: number; why: string };

export type FaucetSim = BaseSim & {
  kind: 'cartridge' | 'compression';
  /** x of the faucet/handle being repaired */
  fx: number;
  parts: Part[];
  /** parts removed so far (stack, in removal order) */
  removed: number;
  /** turn progress of the part being worked, radians */
  turn: number;
  turning: { what: 'part' | 'valve' | 'align'; i: number; tr: Rotor; wrongWay: number } | null;
  tool: FTool | null;
  valve: number[];
  valveSpeed: number;
  openAcc: number;
  fastWarned: boolean;
  tapOpen: boolean[];
  pressure: number;
  relieved: boolean;
  plugged: boolean;
  plug: Pt | null;
  sprayed: boolean;
  lostScrew: boolean;
  replaced: boolean;
  cands: Cand[];
  dragCand: { i: number; x: number; y: number } | null;
  dragPart: { i: number; x: number; y: number } | null;
  pullStart: Pt | null;
  align: number;
  aligned: boolean;
  downAt: Pt;
  flowed: boolean;
  closedAt: number;
  rebuilt: boolean;
  dripT: number;
  /** part just put back that still needs tightening (-1 none) */
  pendingTurn: number;
};

function partsFor(kind: 'cartridge' | 'compression', fx: number): Part[] {
  if (kind === 'cartridge') {
    return [
      { id: 'cap', name: 'decorative cap', tool: 'flat', act: 'pry', turns: 0, home: { x: fx, y: 118 } },
      { id: 'screw', name: 'handle screw', tool: 'phillips', act: 'turn', turns: 2, home: { x: fx, y: 124 }, small: true },
      { id: 'handle', name: 'handle', tool: 'hand', act: 'pull', turns: 0, home: { x: fx, y: 132 } },
      { id: 'nut', name: 'retaining nut', tool: 'wrench', act: 'turn', turns: 1.5, home: { x: fx, y: 162 }, pressure: true },
      { id: 'cartridge', name: 'cartridge', tool: 'pliers', act: 'pull', turns: 0, home: { x: fx, y: 190 }, pressure: true, match: true },
    ];
  }
  return [
    { id: 'cap', name: 'index cap', tool: 'flat', act: 'pry', turns: 0, home: { x: fx, y: 160 } },
    { id: 'screw', name: 'handle screw', tool: 'phillips', act: 'turn', turns: 2, home: { x: fx, y: 164 }, small: true },
    { id: 'handle', name: 'handle', tool: 'hand', act: 'pull', turns: 0, home: { x: fx, y: 170 } },
    { id: 'stem', name: 'stem', tool: 'wrench', act: 'turn', turns: 2.5, home: { x: fx, y: 202 }, pressure: true },
    { id: 'brass', name: 'brass screw', tool: 'phillips', act: 'turn', turns: 1.5, home: { x: BENCH.x, y: BENCH.y + 37 }, small: true, bench: true },
    { id: 'washer', name: 'seat washer', tool: 'hand', act: 'pull', turns: 0, home: { x: BENCH.x, y: BENCH.y + 29 }, match: true, bench: true },
  ];
}

function candsFor(kind: 'cartridge' | 'compression'): Cand[] {
  const c: Cand[] =
    kind === 'cartridge'
      ? [
          { id: 0, ok: true, len: 1, tone: '#E8E2D6', style: 0, why: '' },
          { id: 1, ok: false, len: 0.78, tone: '#E8E2D6', style: 0, why: 'Too short: it will not seat. Compare the length.' },
          { id: 2, ok: false, len: 1, tone: '#9FB6CC', style: 1, why: 'Wrong stem: the splines do not match the handle.' },
        ]
      : [
          { id: 0, ok: true, len: 1, tone: '#3A3F45', style: 0, why: '' },
          { id: 1, ok: false, len: 0.72, tone: '#3A3F45', style: 0, why: 'Too small: it will not cover the seat. Match the size.' },
          { id: 2, ok: false, len: 1, tone: '#3A3F45', style: 1, why: 'Beveled washer, but the old one is flat. Match the shape.' },
        ];
  // fixed shuffle so the right one is not always first
  return [c[1], c[0], c[2]];
}

export function freshFaucet(vr?: CaulkVariant): FaucetSim {
  const kind = vr?.faucet ?? 'cartridge';
  const fx = kind === 'cartridge' ? 200 : 130;
  return {
    ...baseSim(),
    kind,
    fx,
    parts: partsFor(kind, fx),
    removed: 0,
    turn: 0,
    turning: null,
    tool: null,
    valve: [0, 0],
    valveSpeed: 0,
    openAcc: 0,
    fastWarned: false,
    tapOpen: [false, false],
    pressure: 1,
    relieved: false,
    plugged: false,
    plug: null,
    sprayed: false,
    lostScrew: false,
    replaced: false,
    cands: candsFor(kind),
    dragCand: null,
    dragPart: null,
    pullStart: null,
    align: 0.9,
    aligned: false,
    downAt: { x: 0, y: 0 },
    flowed: false,
    closedAt: -1,
    rebuilt: false,
    dripT: 0,
    pendingTurn: -1,
  };
}

const near = (a: Pt, b: Pt, r: number) => Math.hypot(a.x - b.x, a.y - b.y) < r;

/** which valve feeds the side being repaired */
export const keyValves = (s: FaucetSim) => (s.kind === 'cartridge' ? [0, 1] : [0]);
export const supplyOn = (s: FaucetSim) => keyValves(s).some((i) => s.valve[i] < VALVE_CLOSED - 0.05);
export const allOpen = (s: FaucetSim) => s.valve.every((v) => v <= 0.15);
/** where a removed part sits */
export function partPos(s: FaucetSim, i: number): Pt {
  const p = s.parts[i];
  if (i >= s.removed) {
    if (s.dragPart && s.dragPart.i === i) return s.dragPart;
    return p.home;
  }
  if (p.id === 'stem') return BENCH;
  let k = 0;
  for (let j = 0; j < i; j++) if (s.parts[j].id !== 'stem') k++;
  return matSlot(k);
}
export const matchIndex = (s: FaucetSim) => s.parts.findIndex((p) => p.match);

export type FStage = 'shut' | 'relieve' | 'plug' | 'strip' | 'match' | 'rebuild' | 'restore' | 'test';
export function faucetStage(s: FaucetSim): FStage {
  const m = matchIndex(s);
  if (!s.replaced) {
    if (s.removed === 0 && supplyOn(s)) return 'shut';
    if (s.removed === 0 && !s.relieved) return 'relieve';
    if (s.removed === 0 && !s.plugged) return 'plug';
    if (s.removed <= m) return 'strip';
    return 'match';
  }
  if (s.removed > 0 || (s.kind === 'cartridge' && !s.aligned)) return 'rebuild';
  if (!allOpen(s)) return 'restore';
  return 'test';
}

/* ---------------- input ---------------- */

export function faucetDown(s: FaucetSim, p: Pt): boolean {
  if (s.done) return false;
  s.downAt = { ...p };
  // tool tray
  for (let i = 0; i < FTOOLS.length; i++) {
    if (near(p, FSLOT(i), 36)) {
      s.tool = s.tool === FTOOLS[i] ? null : FTOOLS[i];
      sfx(s, 'tap');
      return true;
    }
  }
  // match panel candidates
  if (faucetStage(s) === 'match') {
    for (let i = 0; i < s.cands.length; i++) {
      if (near(p, candPos(i), 40)) {
        s.dragCand = { i, x: p.x, y: p.y };
        sfx(s, 'pickup');
        return true;
      }
    }
  }
  // drain plug
  if (!s.plugged && near(p, s.plug ?? PLUG_HOME, 30)) {
    s.plug = { ...p };
    sfx(s, 'pickup');
    return true;
  }
  // stop valves
  for (let i = 0; i < VALVES.length; i++) {
    if (near(p, VALVES[i], 44)) {
      const tr = new Rotor();
      tr.start(p, VALVES[i]);
      s.turning = { what: 'valve', i, tr, wrongWay: 0 };
      return true;
    }
  }
  // cartridge alignment (after the new one drops in)
  if (s.kind === 'cartridge' && s.replaced && !s.aligned && s.removed === matchIndex(s) && near(p, alignCenter(s), 60)) {
    const tr = new Rotor();
    tr.start(p, alignCenter(s));
    s.turning = { what: 'align', i: 0, tr, wrongWay: 0 };
    return true;
  }
  // reinstall: drag a removed part back
  if (s.replaced && s.removed > 0) {
    for (let i = s.removed - 1; i >= 0; i--) {
      if (s.parts[i].match && i === matchIndex(s)) continue;
      if (near(p, partPos(s, i), 26)) {
        s.dragPart = { i, x: p.x, y: p.y };
        sfx(s, 'pickup');
        return true;
      }
    }
  }
  // work an installed part
  const k = s.removed; // next part to remove
  const target = s.pendingTurn;
  if (target >= 0) {
    const part = s.parts[target];
    if (near(p, part.home, 48)) {
      if ((s.tool ?? 'hand') !== part.tool) {
        info(s, `The ${part.name} needs the ${TOOL_NAME[part.tool]}.`);
        return true;
      }
      const tr = new Rotor();
      tr.start(p, part.home);
      s.turning = { what: 'part', i: target, tr, wrongWay: 0 };
      return true;
    }
  }
  const tool = s.tool ?? 'hand';
  const part = !s.replaced && k < s.parts.length ? s.parts[k] : null;
  if (part && near(p, part.home, 34) && tool === part.tool) {
    if (part.act === 'pry') {
      removePart(s, k);
      return true;
    }
    if (part.act === 'pull') {
      s.pullStart = { ...p };
      return true;
    }
    const tr = new Rotor();
    tr.start(p, part.home);
    s.turning = { what: 'part', i: k, tr, wrongWay: 0 };
    return true;
  }
  // taps (handles) toggle open/closed with a quick tap
  if (handleInstalled(s) && near(p, handlePos(s, 0), 34) && tool === 'hand') {
    s.pullStart = { ...p };
    return true;
  }
  if (s.kind === 'compression' && near(p, handlePos(s, 1), 34) && tool === 'hand') {
    s.pullStart = { ...p };
    return true;
  }
  if (part && near(p, part.home, 34)) {
    info(s, `The ${part.name} needs the ${TOOL_NAME[part.tool]}.`);
    return true;
  }
  if (s.kind === 'compression' && s.tool && s.tool !== 'hand' && near(p, { x: 270, y: 190 }, 40)) {
    bad(s, 'That side is not the leak: the drip stops when the HOT valve is shut.');
    return true;
  }
  return false;
}

export const alignCenter = (s: FaucetSim): Pt => ({ x: s.fx, y: 190 });
export const candPos = (i: number): Pt => ({ x: 110 + i * 90, y: 420 });
export const handlePos = (s: FaucetSim, side: number): Pt => (s.kind === 'cartridge' ? { x: s.fx, y: 132 } : { x: side === 0 ? 130 : 270, y: 176 });
export const handleInstalled = (s: FaucetSim) => {
  const h = s.parts.findIndex((p) => p.id === 'handle');
  return s.removed <= h;
};

function removePart(s: FaucetSim, i: number) {
  const part = s.parts[i];
  if (part.pressure && supplyOn(s)) {
    failRun(s, `Geyser! You pulled the ${part.name} with the water on. Shut the stop valves under the sink first.`);
    return;
  }
  if (part.pressure && !s.relieved && !s.sprayed) {
    s.sprayed = true;
    bad(s, 'Pressure trapped in the line sprayed you. Open the tap first to relieve it.');
  }
  if (part.small && !s.plugged && !s.lostScrew) {
    s.lostScrew = true;
    bad(s, `The ${part.name} rolled down the drain. Plug the drain first.`);
  }
  s.removed = i + 1;
  s.turn = 0;
  sfx(s, part.act === 'pry' ? 'snap' : 'pickup');
  stepDone(s);
  if (part.match) good(s, `Old ${part.name} out. Find its exact match.`);
}

export function faucetMove(s: FaucetSim, p: Pt) {
  if (s.done) return;
  if (s.plug) {
    s.plug = { ...p };
    return;
  }
  if (s.dragCand) {
    s.dragCand.x = p.x;
    s.dragCand.y = p.y;
    return;
  }
  if (s.dragPart) {
    s.dragPart.x = p.x;
    s.dragPart.y = p.y;
    return;
  }
  const tn = s.turning;
  if (tn) {
    if (tn.what === 'valve') {
      const d = tn.tr.move(p, VALVES[tn.i], 8);
      const before = s.valve[tn.i];
      s.valve[tn.i] = Math.max(0, Math.min(VALVE_CLOSED, s.valve[tn.i] + d));
      const moved = s.valve[tn.i] - before;
      if (moved < 0) s.openAcc += -moved;
      if (Math.abs(moved) > 0.3) sfx(s, 'ratchet', 0.25);
      if (before < VALVE_CLOSED && s.valve[tn.i] >= VALVE_CLOSED) sfx(s, 'clunk', 0.6);
      return;
    }
    if (tn.what === 'align') {
      const d = tn.tr.move(p, alignCenter(s), 6);
      s.align += d;
      if (s.align > Math.PI) s.align -= Math.PI * 2;
      if (s.align < -Math.PI) s.align += Math.PI * 2;
      if (Math.abs(s.align) < 0.18) {
        s.align = 0;
        s.aligned = true;
        s.turning = null;
        sfx(s, 'clunk');
        good(s, 'Tab in the notch. Seated.');
      }
      return;
    }
    const part = s.parts[tn.i];
    const d = tn.tr.move(p, part.home, 6);
    const removing = !s.replaced;
    // removing: counter-clockwise (negative d) loosens; installing: clockwise tightens
    const useful = removing ? -d : d;
    if (useful < 0) {
      tn.wrongWay += -useful;
      if (tn.wrongWay > 1.2) {
        tn.wrongWay = 0;
        info(s, removing ? 'Lefty-loosey: turn it counter-clockwise.' : 'Righty-tighty: turn it clockwise.');
      }
      return;
    }
    s.turn += useful;
    if (Math.random() < useful * 2) sfx(s, 'ratchet', 0.3);
    if (s.turn >= part.turns * Math.PI * 2) {
      s.turning = null;
      if (removing && !s.replaced) removePart(s, tn.i);
      else {
        s.turn = 0;
        s.pendingTurn = -1;
        sfx(s, 'clunk', 0.7);
        stepDone(s);
        afterInstall(s);
      }
    }
  }
}

export function faucetUp(s: FaucetSim, p: Pt) {
  if (s.done) return;
  if (s.turning) {
    s.turning = null;
    return;
  }
  if (s.plug) {
    const at = s.plug;
    s.plug = null;
    if (near(at, DRAIN, 34)) {
      s.plugged = true;
      sfx(s, 'clunk', 0.6);
      good(s, 'Drain plugged. Small parts are safe.');
    } else sfx(s, 'drop', 0.4);
    return;
  }
  if (s.dragCand) {
    const c = s.cands[s.dragCand.i];
    const at = { x: s.dragCand.x, y: s.dragCand.y };
    s.dragCand = null;
    const dest = s.parts[matchIndex(s)].home;
    if (near(at, dest, 60)) {
      if (!c.ok) {
        bad(s, c.why);
        return;
      }
      s.replaced = true;
      s.removed = matchIndex(s);
      s.turn = 0;
      sfx(s, 'clunk');
      stepDone(s);
      if (s.kind === 'cartridge') info(s, 'Rotate it so the tab sits in the notch.');
    } else sfx(s, 'drop', 0.4);
    return;
  }
  if (s.dragPart) {
    const { i } = s.dragPart;
    const at = { x: s.dragPart.x, y: s.dragPart.y };
    s.dragPart = null;
    const part = s.parts[i];
    const dest = part.home;
    if (!near(at, dest, 44)) {
      sfx(s, 'drop', 0.4);
      return;
    }
    const next = s.removed - 1;
    if (i !== next) {
      bad(s, `Reverse order: the ${s.parts[next].name} goes back on first.`);
      return;
    }
    if (s.kind === 'cartridge' && !s.aligned) {
      info(s, 'Line up the cartridge tab with the notch first.');
      return;
    }
    if (s.pendingTurn >= 0) {
      info(s, `Tighten the ${s.parts[s.pendingTurn].name} first.`);
      return;
    }
    s.removed = i;
    sfx(s, 'clunk', 0.6);
    if (part.act === 'turn') {
      s.pendingTurn = i;
      s.turn = 0;
      info(s, `Tighten it clockwise with the ${TOOL_NAME[part.tool]}.`);
    } else {
      stepDone(s);
      afterInstall(s);
    }
    return;
  }
  if (s.pullStart) {
    const st = s.pullStart;
    s.pullStart = null;
    const dy = st.y - p.y;
    const moved = Math.hypot(p.x - st.x, p.y - st.y);
    const k = s.removed;
    const part = s.parts[k];
    if (!s.replaced && part && part.act === 'pull' && near(st, part.home, 36) && dy > 30) {
      if ((s.tool ?? 'hand') !== part.tool) {
        info(s, `The ${part.name} needs the ${TOOL_NAME[part.tool]}.`);
        return;
      }
      removePart(s, k);
      return;
    }
    if (moved < 14) {
      // quick tap on a handle = open / close that tap
      const side = s.kind === 'compression' && near(st, handlePos(s, 1), 34) ? 1 : 0;
      if (side === 0 && !handleInstalled(s)) return;
      s.tapOpen[side] = !s.tapOpen[side];
      sfx(s, 'creak', 0.5);
      if (!s.tapOpen[side] && faucetStage(s) === 'test' && s.flowed) s.closedAt = s.t;
    } else if (part && part.act === 'pull' && dy <= 30) info(s, 'Pull it straight up.');
  }
}

function afterInstall(s: FaucetSim) {
  if (s.removed === 0 && !s.rebuilt) {
    s.rebuilt = true;
    good(s, 'Rebuilt. Now turn the water back on, slowly.');
  }
}

/* ---------------- tick ---------------- */

export function faucetTick(s: FaucetSim, dt: number) {
  if (s.done) return;
  const on = supplyOn(s);
  const tapOpen = s.tapOpen[0];
  if (on) {
    if (s.removed > 0 && !s.replaced) {
      const firstPressure = s.parts.findIndex((p) => p.pressure);
      if (s.removed > firstPressure) {
        failRun(s, 'Water on with the faucet open in pieces: a fountain under pressure. Keep the stop valves shut until it is rebuilt.');
        return;
      }
    }
    if (s.replaced && s.removed > 0) {
      const firstPressure = s.parts.findIndex((p) => p.pressure);
      if (s.removed > firstPressure || (s.pendingTurn >= 0 && s.parts[s.pendingTurn].pressure)) {
        failRun(s, 'You turned the water on before the faucet was rebuilt and tightened. Fountain.');
        return;
      }
    }
    s.pressure = 1;
    s.relieved = false;
  } else if (tapOpen) {
    s.pressure = Math.max(0, s.pressure - dt * 0.8);
    if (s.pressure <= 0.02 && !s.relieved) {
      s.relieved = true;
      if (s.removed === 0) {
        sfx(s, 'correct', 0.5);
        stepDone(s);
      }
    }
  }
  // opening the valves back up: too fast?
  s.valveSpeed += (s.openAcc / Math.max(dt, 1e-3) - s.valveSpeed) * Math.min(1, dt * 6);
  s.openAcc = 0;
  if (s.valveSpeed > 9 && s.rebuilt && !s.fastWarned) {
    s.fastWarned = true;
    info(s, 'Easy. Open the valves slowly so a surge does not slam the new part.');
  }
  // drip from the spout while the leak exists
  const leak = !s.rebuilt;
  if (leak && on && !s.tapOpen[0] && s.removed === 0) {
    s.dripT += dt;
    if (s.dripT > 1.1) {
      s.dripT = 0;
      sfx(s, 'tap', 0.25);
    }
  }
  if (faucetStage(s) === 'test') {
    if (s.tapOpen[0]) s.flowed = true;
    if (s.flowed && !s.tapOpen[0] && s.closedAt >= 0 && s.t - s.closedAt > 1.6) {
      let q = 1;
      if (s.lostScrew) q -= 0.1;
      if (s.sprayed) q -= 0.1;
      if (s.fastWarned) q -= 0.1;
      s.quality = Math.max(0.3, q);
      winRun(s);
    }
  }
}

/* ---------------- HUD ---------------- */

const FCOPY: Record<FStage, { title: string; hint: string }> = {
  shut: { title: 'Water off', hint: 'Turn the stop valves under the sink clockwise' },
  relieve: { title: 'Relieve pressure', hint: 'Tap the handle to open the tap and drain it' },
  plug: { title: 'Plug the drain', hint: 'Drag the stopper into the drain hole' },
  strip: { title: 'Strip it down', hint: 'Pick the right tool for each part, top down' },
  match: { title: 'Match the part', hint: 'Drag the new part that matches the old one in' },
  rebuild: { title: 'Rebuild in reverse', hint: 'Last off goes first back on' },
  restore: { title: 'Water back on', hint: 'Turn the stop valves counter-clockwise, slowly' },
  test: { title: 'Test it', hint: 'Open the tap, then close it. Watch for drips' },
};
const FORDER: FStage[] = ['shut', 'relieve', 'plug', 'strip', 'match', 'rebuild', 'restore', 'test'];

export function faucetHud(s: FaucetSim): Hud {
  const st = faucetStage(s);
  let hint = FCOPY[st].hint;
  if (st === 'strip') {
    const part = s.parts[s.removed];
    const verb = part.act === 'pry' ? 'pry off' : part.act === 'pull' ? 'pull up' : 'unscrew';
    hint = `${verb[0].toUpperCase()}${verb.slice(1)} the ${part.name}`;
  }
  if (st === 'rebuild') {
    if (s.kind === 'cartridge' && !s.aligned) hint = 'Rotate the cartridge until the tab hits the notch';
    else if (s.pendingTurn >= 0) hint = `Tighten the ${s.parts[s.pendingTurn].name} clockwise`;
    else hint = `Put the ${s.parts[s.removed - 1].name} back on`;
  }
  if (st === 'shut' && s.kind === 'compression') hint = 'Shut the valves. Which one stops the drip?';
  return { title: FCOPY[st].title, hint, step: FORDER.indexOf(st), total: FORDER.length };
}

export function faucetInfo(s: FaucetSim, p: Pt): string | null {
  if (VALVES.some((v) => near(p, v, 30))) return 'hf-fixture-shutoff';
  const i = matchIndex(s);
  if (near(p, partPos(s, i), 24)) return s.kind === 'cartridge' ? 'hf-cartridge' : 'hf-washer';
  return null;
}

