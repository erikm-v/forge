import type { SfxName } from '@/src/audio/sfx';
import type { Pt } from '../shared/scene';
import type { BurnDepth, BurnSource, BurnVariant } from './variants';

/** Pure burn first-aid simulation. No React. */

export const VBW = 400;
export const VBH = 640;
export const ARM_Y = 330;
export const TRAY_Y = 590;
/** screen area of the casualty's palm template (px^2) */
export const PALM_RX = 34;
export const PALM_RY = 46;
export const PALM_AREA = Math.PI * PALM_RX * PALM_RY;
/** 20 game-minutes of cooling take this many real seconds */
export const COOL_REAL_S = 12;

export type StepId = 'stop' | 'brush' | 'power' | 'find' | 'shade' | 'strip' | 'cool' | 'size' | 'cover' | 'soothe' | 'hydrate' | 'won';
export type ItemId = 'ice' | 'butter' | 'paste' | 'film' | 'cotton' | 'blanket' | 'brush' | 'aloe' | 'bottle' | 'palm';
export type Part = 'forearm' | 'hand' | 'calf';

export type Ev =
  | { type: 'sfx'; name: SfxName; vol?: number }
  | { type: 'mistake'; text: string }
  | { type: 'fail'; text: string }
  | { type: 'info'; text: string }
  | { type: 'good'; text: string }
  | { type: 'step'; step: StepId };

export type Cfg = {
  source: BurnSource;
  depth: BurnDepth;
  palms: number;
  part: Part;
  child: boolean;
  burnX: number;
  coolMin: number;
  medical: boolean;
  why: string;
};

export type Strip = { id: 'watch' | 'ring' | 'sleeve' | 'glove' | 'stuck'; x: number; y: number; home: Pt; off: boolean };
export type KitItem = { id: ItemId; home: Pt; x: number; y: number; used: boolean };

type Held =
  | { kind: 'item'; id: ItemId }
  | { kind: 'strip'; i: number; x0: number; y0: number }
  | { kind: 'tap' }
  | { kind: 'man'; x0: number; y0: number }
  | { kind: 'roll'; lastX: number; dir: number; acc: number }
  | { kind: 'filmDraw'; x0: number; y0: number; minX: number; maxX: number; maxDy: number };

export type Sim = {
  v: BurnVariant | undefined;
  cfg: Cfg;
  t: number;
  steps: StepId[];
  step: StepId;
  ev: Ev[];
  mistakes: number;
  held: Held | null;
  hp: Pt;
  items: KitItem[];
  strips: Strip[];
  // person view
  fire: number;
  down: number;
  manX: number;
  powerOff: boolean;
  found: [boolean, boolean];
  shadeX: number;
  // arm view
  powder: number;
  water: boolean;
  coolS: number;
  heat: number;
  blanket: boolean;
  warmWarned: boolean;
  measured: boolean;
  palm: Pt;
  decided: boolean;
  film: number;
  filmStrip: { x0: number; x1: number } | null;
  soothed: boolean;
  drank: boolean;
  splash: number;
};

export function partOf(v: BurnVariant | undefined): Part {
  return v?.part ?? 'forearm';
}

export function cfgOf(v: BurnVariant | undefined): Cfg {
  const source = v?.source ?? 'flames';
  const depth = v?.depth ?? 'partial';
  const palms = v?.palms ?? 2;
  const part = partOf(v);
  const child = !!v?.child;
  const burnX = part === 'hand' ? 262 : part === 'calf' ? 220 : 196;
  let medical = false;
  let why = 'Smaller than his palm, superficial, not on a special area: treat at home and watch for infection.';
  if (source === 'electrical') [medical, why] = [true, 'Electrical burns: always 911. Damage can be deep and the heart rhythm can be affected.'];
  else if (source === 'chemical') [medical, why] = [true, 'Chemical burns always get medical help. Call Poison Control (1-800-222-1222) or 911.'];
  else if (depth === 'full') [medical, why] = [true, 'White, leathery or charred skin is a deep burn: call 911.'];
  else if (child) [medical, why] = [true, 'Young children with anything more than a tiny burn need a doctor.'];
  else if (part === 'hand') [medical, why] = [true, 'Hands (and face, feet, groin, joints) always get medical help.'];
  else if (palms > 1) [medical, why] = [true, 'Bigger than his palm: get medical help.'];
  return { source, depth, palms, part, child, burnX, coolMin: source === 'sun' ? 10 : 20, medical, why };
}

function stepsFor(c: Cfg): StepId[] {
  switch (c.source) {
    case 'flames':
      return ['stop', 'strip', 'cool', 'size', 'cover'];
    case 'chemical':
      return ['brush', 'strip', 'cool', 'size', 'cover'];
    case 'electrical':
      return ['power', 'find', 'strip', 'cool', 'size', 'cover'];
    case 'scald':
      return ['strip', 'cool', 'size', 'cover'];
    case 'sun':
      return ['shade', 'cool', 'soothe', 'hydrate'];
    case 'oil':
      return ['strip', 'cool', 'size', 'cover'];
    default:
      return ['cool', 'size', 'cover'];
  }
}

function kitFor(c: Cfg): ItemId[] {
  if (c.source === 'sun') return ['ice', 'butter', 'aloe', 'bottle'];
  const k: ItemId[] = ['ice', 'butter', 'paste', 'cotton', 'film'];
  if (c.source === 'chemical') k.unshift('brush');
  if (c.child) k.unshift('blanket');
  return k;
}

function stripsFor(c: Cfg): Strip[] {
  const out: Strip[] = [];
  const hand = c.part === 'hand';
  const add = (id: Strip['id'], x: number, y: number) => out.push({ id, x, y, home: { x, y }, off: false });
  if (c.source === 'flames') {
    add('sleeve', 70, ARM_Y);
    add('stuck', c.burnX - 24, ARM_Y - 8);
    add('watch', 322, ARM_Y);
  }
  if (c.source === 'chemical') {
    add('glove', 372, ARM_Y);
    add('watch', 322, ARM_Y);
  }
  if (c.source === 'electrical') add('ring', 352, ARM_Y + 14);
  if (c.source === 'scald') add('sleeve', c.burnX, ARM_Y);
  if (c.source === 'oil') {
    add('ring', 352, ARM_Y + 14);
    add('watch', hand ? 120 : 322, ARM_Y);
  }
  return out;
}

export function freshSim(v: BurnVariant | undefined): Sim {
  const cfg = cfgOf(v);
  const steps = stepsFor(cfg);
  const kit = kitFor(cfg);
  const gap = VBW / kit.length;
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
    strips: stripsFor(cfg),
    fire: cfg.source === 'flames' ? 1 : 0,
    down: 0,
    manX: 200,
    powerOff: false,
    found: [false, false],
    shadeX: 300,
    powder: cfg.source === 'chemical' ? 1 : 0,
    water: false,
    coolS: 0,
    heat: 1,
    blanket: false,
    warmWarned: false,
    measured: false,
    palm: { x: 330, y: 420 },
    decided: false,
    film: 0,
    filmStrip: null,
    soothed: false,
    drank: false,
    splash: 0,
  };
}

const sfx = (s: Sim, name: SfxName, vol?: number) => s.ev.push({ type: 'sfx', name, vol });
const mistake = (s: Sim, text: string) => {
  s.mistakes++;
  s.ev.push({ type: 'mistake', text });
};
const info = (s: Sim, text: string) => s.ev.push({ type: 'info', text });
const good = (s: Sim, text: string) => s.ev.push({ type: 'good', text });
const near = (a: Pt, b: Pt, r: number) => Math.hypot(a.x - b.x, a.y - b.y) < r;

function nextStep(s: Sim) {
  const i = s.steps.indexOf(s.step);
  s.step = i + 1 < s.steps.length ? s.steps[i + 1] : 'won';
  s.held = null;
  s.ev.push({ type: 'step', step: s.step });
}

/** arm-view thickness at x */
export function armW(s: Sim, x: number) {
  if (s.cfg.part === 'calf') return 96 - Math.max(0, x - 40) * 0.1;
  if (s.cfg.part === 'hand') return 92;
  return (s.cfg.child ? 48 : 64) - Math.max(0, x) * 0.04;
}
export function burnRadii(s: Sim) {
  const c = s.cfg;
  const ry = Math.min(armW(s, c.burnX) * 0.42, 36);
  const rx = Math.min(150, (Math.min(c.palms, 3.5) * PALM_AREA) / (Math.PI * ry));
  return { rx, ry };
}
export const burnPt = (s: Sim): Pt => ({ x: s.cfg.burnX, y: ARM_Y });
export const TAP: Pt = { x: 0, y: 112 };
export const tapPt = (s: Sim): Pt => ({ x: s.cfg.burnX + 44, y: TAP.y - 18 });
export function onBurn(s: Sim, p: Pt, pad = 12) {
  const { rx, ry } = burnRadii(s);
  const dx = (p.x - s.cfg.burnX) / (rx + pad);
  const dy = (p.y - ARM_Y) / (ry + pad);
  return dx * dx + dy * dy <= 1;
}
export const usesArmView = (s: Sim) => !['stop', 'power', 'find', 'shade'].includes(s.step);

// person view anchors
export const PLUG: Pt = { x: 54, y: 300 };
export const MAN_FEET_Y = 520;
export const ENTRY: Pt = { x: 312, y: 452 };
export const EXIT: Pt = { x: 96, y: 498 };
export const DECOY_MARK: Pt = { x: 232, y: 492 };
export const SHADE_X = 90;
export const FACE: Pt = { x: 52, y: 70 };
export const DECIDE_HOME: Pt = { x: 104, y: 440 };
export const DECIDE_MED: Pt = { x: 296, y: 440 };

function itemAt(s: Sim, p: Pt) {
  for (const it of s.items) if (!it.used && near(p, it, 32)) return it;
  return null;
}

function coolDone(s: Sim) {
  return s.coolS >= s.cfg.coolMin * 60;
}

// ---------- actions ----------
export function grab(s: Sim, p: Pt): boolean {
  if (s.held || s.step === 'won') return true;
  s.hp = { ...p };
  const c = s.cfg;
  const st = s.step;
  if (st === 'stop') {
    if (s.down < 1) {
      if (Math.abs(p.x - s.manX) < 70 && p.y > 220 && p.y < MAN_FEET_Y + 10) {
        s.held = { kind: 'man', x0: p.x, y0: p.y };
        return true;
      }
      return false;
    }
    s.held = { kind: 'roll', lastX: p.x, dir: 0, acc: 0 };
    return true;
  }
  if (st === 'power') {
    if (near(p, PLUG, 40)) {
      s.powerOff = true;
      sfx(s, 'clunk', 0.9);
      good(s, 'Unplugged. Now he is safe to touch');
      nextStep(s);
      return true;
    }
    if (p.x > 90 && p.y > 380 && p.y < 540) {
      s.ev.push({ type: 'fail', text: 'He was still connected. The current went through you. Power off first.' });
      return true;
    }
    return false;
  }
  if (st === 'find') {
    if (near(p, ENTRY, 30) && !s.found[0]) {
      s.found[0] = true;
      sfx(s, 'tap', 0.8);
      good(s, 'Entry burn: where he gripped the cord');
    } else if (near(p, EXIT, 30) && !s.found[1]) {
      s.found[1] = true;
      sfx(s, 'tap', 0.8);
      good(s, 'Exit burn: where the current left through his foot');
    } else if (near(p, DECOY_MARK, 26)) {
      info(s, 'Just dirt. Look where current went in and came out');
    }
    if (s.found[0] && s.found[1]) nextStep(s);
    return true;
  }
  if (st === 'shade') {
    if (Math.abs(p.x - s.shadeX) < 70 && p.y > 300 && p.y < 560) {
      s.held = { kind: 'man', x0: p.x, y0: p.y };
      return true;
    }
    return false;
  }
  // arm view
  const it = itemAt(s, p);
  if (it) {
    s.held = { kind: 'item', id: it.id };
    sfx(s, 'pickup', 0.6);
    return true;
  }
  if (st === 'size' && near(p, s.palm, 50) && !s.decided) {
    s.held = { kind: 'item', id: 'palm' };
    return true;
  }
  if (st === 'size' && s.measured && !s.decided) {
    if (near(p, DECIDE_HOME, 70) && Math.abs(p.y - DECIDE_HOME.y) < 30) return decide(s, false);
    if (near(p, DECIDE_MED, 70) && Math.abs(p.y - DECIDE_MED.y) < 30) return decide(s, true);
  }
  for (let i = 0; i < s.strips.length; i++) {
    const sp = s.strips[i];
    if (sp.off) continue;
    const r = sp.id === 'sleeve' ? 60 : 26;
    if (near(p, sp, r)) {
      if (sp.id === 'stuck') {
        mistake(s, 'Leave clothing that is stuck to the burn. Pulling rips the skin. Cut around it.');
        return true;
      }
      s.held = { kind: 'strip', i, x0: p.x, y0: p.y };
      return true;
    }
  }
  if (near(p, tapPt(s), 58) || (Math.abs(p.x - c.burnX) < 40 && p.y < 150 && p.y > 40)) {
    if (st === 'cool') {
      if (c.source === 'chemical' && s.powder > 0.05) {
        mistake(s, 'Brush the dry powder off first. Water can activate some chemicals.');
        return true;
      }
      s.held = { kind: 'tap' };
      s.water = true;
      sfx(s, 'whoosh', 0.4);
      return true;
    }
    if (st === 'strip') {
      info(s, 'Jewelry and loose clothing off first, before it swells');
      return true;
    }
    if (st === 'brush') {
      mistake(s, 'Brush the dry powder off first. Water can activate some chemicals.');
      return true;
    }
    return true;
  }
  if (st === 'brush' && onBurn(s, p, 30)) {
    info(s, 'Use the brush. Do not touch it with bare hands');
    return true;
  }
  if (st === 'cover' && onBurn(s, p, 20)) {
    info(s, 'Drag the cling film over the burn');
    return true;
  }
  return false;
}

function decide(s: Sim, medical: boolean): boolean {
  const c = s.cfg;
  if (medical === c.medical) {
    s.decided = true;
    sfx(s, 'correct', 0.8);
    good(s, medical ? 'Right: get medical help' : 'Right: this one can be treated at home');
    if (medical) info(s, c.why);
    nextStep(s);
  } else {
    mistake(s, medical ? `Not this time. ${c.why}` : c.why);
  }
  return true;
}

export function drag(s: Sim, p: Pt) {
  const h = s.held;
  if (!h) return;
  const prev = s.hp;
  s.hp = { ...p };
  if (h.kind === 'man') {
    if (s.step === 'stop') {
      const dy = p.y - h.y0;
      const dx = p.x - h.x0;
      if (Math.abs(dx) > 70 && dy < 50) {
        s.held = null;
        s.manX = 200;
        mistake(s, 'Running fans the flames. Stop, drop and roll.');
        return;
      }
      s.down = Math.max(s.down, Math.min(1, Math.max(0, dy / 110)));
      if (s.down >= 1) {
        s.held = null;
        sfx(s, 'thud', 0.8);
        good(s, 'Down, hands over his face. Now roll him');
      }
    } else if (s.step === 'shade') {
      s.shadeX = Math.max(SHADE_X - 10, Math.min(320, 300 + (p.x - h.x0)));
    }
    return;
  }
  if (h.kind === 'roll') {
    const dx = p.x - h.lastX;
    h.lastX = p.x;
    const dir = Math.sign(dx);
    if (dir !== 0 && dir !== h.dir) {
      if (h.acc > 50) {
        s.fire = Math.max(0, s.fire - 0.26);
        sfx(s, 'thud', 0.5);
        if (s.fire <= 0) {
          s.held = null;
          good(s, 'Flames out');
          nextStep(s);
          return;
        }
      }
      h.dir = dir;
      h.acc = 0;
    }
    h.acc += Math.abs(dx);
    s.manX = Math.max(140, Math.min(260, s.manX + dx * 0.25));
    return;
  }
  if (h.kind === 'strip') {
    const sp = s.strips[h.i];
    sp.x = sp.home.x + (p.x - h.x0);
    sp.y = sp.home.y + (p.y - h.y0);
    return;
  }
  if (h.kind === 'item') {
    if (h.id === 'palm') {
      s.palm = { ...p };
      return;
    }
    const it = s.items.find((x) => x.id === h.id);
    if (!it) return;
    it.x = p.x;
    it.y = p.y;
    if (h.id === 'brush' && s.step === 'brush' && onBurn(s, p, 30)) {
      const moved = Math.hypot(p.x - prev.x, p.y - prev.y);
      s.powder = Math.max(0, s.powder - moved * 0.0035);
      if (Math.random() < 0.3) sfx(s, 'tap', 0.25);
      if (s.powder <= 0) {
        good(s, 'Powder brushed off. Now flush with water');
        s.held = null;
        returnItem(s, 'brush');
        // glove/watch still to strip
        nextStep(s);
      }
    }
    if (h.id === 'film' && s.step === 'cover' && Math.abs(p.y - ARM_Y) < armW(s, p.x) / 2 + 20) {
      if (!s.filmStrip) s.filmStrip = { x0: p.x, x1: p.x };
      s.filmStrip.x0 = Math.min(s.filmStrip.x0, p.x);
      s.filmStrip.x1 = Math.max(s.filmStrip.x1, p.x);
    }
    if (h.id === 'film' && s.step === 'cover' && s.filmStrip && Math.abs(p.y - ARM_Y) > armW(s, p.x) / 2 + 70 && s.filmStrip.x1 - s.filmStrip.x0 < 40) {
      s.held = null;
      s.filmStrip = null;
      returnItem(s, 'film');
      mistake(s, 'Do not wrap it tight around the limb: burns swell. Lay it on lengthwise, loosely.');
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

export function release(s: Sim) {
  const h = s.held;
  s.held = null;
  if (!h) return;
  const c = s.cfg;
  if (h.kind === 'tap') {
    s.water = false;
    if (s.step === 'cool' && !coolDone(s)) info(s, `Keep it under: ${c.coolMin} full minutes`);
    return;
  }
  if (h.kind === 'man') {
    if (s.step === 'stop' && s.down < 1) s.down = 0;
    if (s.step === 'shade') {
      if (s.shadeX < SHADE_X + 40) {
        s.shadeX = SHADE_X;
        good(s, 'In the shade. No more sun on that skin');
        nextStep(s);
      } else s.shadeX = 300;
    }
    return;
  }
  if (h.kind === 'strip') {
    const sp = s.strips[h.i];
    const moved = Math.hypot(sp.x - sp.home.x, sp.y - sp.home.y);
    const away = sp.id === 'sleeve' ? moved > 80 : sp.id === 'ring' || sp.id === 'glove' ? sp.x - sp.home.x > 50 : moved > 60;
    if (away) {
      sp.off = true;
      sfx(s, 'pickup', 0.6);
      const msg: Record<Strip['id'], string> = {
        watch: 'Watch off before the swelling starts',
        ring: 'Ring off: a swollen finger can trap it',
        sleeve: c.source === 'scald' ? 'Hot wet clothing off. It keeps burning' : 'Loose clothing off, away from the burn',
        glove: 'Contaminated glove off. Keep it off your skin',
        stuck: '',
      };
      good(s, msg[sp.id]);
      if (s.step === 'strip' && s.strips.every((x) => x.off || x.id === 'stuck')) nextStep(s);
    } else {
      sp.x = sp.home.x;
      sp.y = sp.home.y;
    }
    return;
  }
  if (h.kind === 'item') {
    if (h.id === 'palm') {
      if (s.step === 'size' && onBurn(s, s.palm, 40)) {
        if (!s.measured) {
          s.measured = true;
          sfx(s, 'drop', 0.6);
          info(s, c.palms >= 1 ? `About ${Math.round(c.palms * 10) / 10} of his palms` : 'Smaller than his palm');
        }
      } else if (!s.measured) s.palm = { x: 330, y: 420 };
      return;
    }
    const it = s.items.find((x) => x.id === h.id);
    if (!it) return;
    dropItem(s, it);
    returnItem(s, it.id);
  }
}

function dropItem(s: Sim, it: KitItem) {
  const c = s.cfg;
  const p = { x: it.x, y: it.y };
  const onB = onBurn(s, p, 26);
  const onArm = Math.abs(p.y - ARM_Y) < armW(s, p.x) / 2 + 30;
  switch (it.id) {
    case 'ice':
      if (onB || onArm) mistake(s, 'Ice damages burned skin and can cause cold injury. Cool running water only.');
      return;
    case 'butter':
      if (onB || onArm) mistake(s, 'Butter and oils hold the heat in and invite infection. Water only.');
      return;
    case 'paste':
      if (onB || onArm) mistake(s, 'Toothpaste traps heat and irritates the wound. Water only.');
      return;
    case 'cotton':
      if (onB) mistake(s, 'Fluffy cotton wool sheds fibers that stick to the burn. Use cling film or a non-fluffy dressing.');
      return;
    case 'blanket':
      if (!c.child) return;
      if (p.x < 160 || p.y < ARM_Y - 40) {
        s.blanket = true;
        it.used = true;
        sfx(s, 'drop', 0.6);
        good(s, 'Blanket on: the rest of him stays warm');
      }
      return;
    case 'film': {
      const fs = s.filmStrip;
      s.filmStrip = null;
      if (s.step !== 'cover') {
        if (onB) info(s, s.step === 'cool' ? `Cool it for the full ${c.coolMin} minutes first` : 'Not yet');
        return;
      }
      if (!fs) return;
      const { rx } = burnRadii(s);
      const cover = (Math.min(fs.x1, c.burnX + rx) - Math.max(fs.x0, c.burnX - rx)) / (2 * rx);
      if (cover > 0.8) {
        s.film = 1;
        it.used = true;
        sfx(s, 'drop', 0.7);
        good(s, 'Cling film laid on loosely, lengthwise');
        nextStep(s);
      } else if (fs.x1 - fs.x0 > 20) info(s, 'Lay it along the whole burn, end to end');
      return;
    }
    case 'aloe':
      if (s.step === 'soothe' && (onB || onArm)) {
        s.soothed = true;
        it.used = true;
        sfx(s, 'drop', 0.6);
        good(s, 'Aloe on: soothes and moisturizes');
        nextStep(s);
      } else if (onArm && s.step === 'cool') info(s, 'Cool it first');
      return;
    case 'bottle':
      if (near(p, FACE, 50)) {
        if (s.step === 'hydrate') {
          s.drank = true;
          it.used = true;
          sfx(s, 'drop', 0.6);
          good(s, 'Water in: sunburn dehydrates you');
          nextStep(s);
        } else info(s, 'Good idea, but treat the skin first');
      }
      return;
    case 'brush':
      return;
    default:
      return;
  }
}

export function tickSim(s: Sim, dt: number, playing: boolean) {
  s.t += dt;
  s.splash = s.water ? 1 : Math.max(0, s.splash - dt * 3);
  if (!playing) return;
  const c = s.cfg;
  if (s.step === 'stop' && s.fire > 0) {
    s.fire = Math.min(1.3, s.fire + dt * (s.down >= 1 ? 0.02 : 0.05));
    s.heat = Math.min(1, s.heat + dt * 0.02);
  }
  if (s.step === 'cool' && s.water) {
    s.coolS += dt * ((c.coolMin * 60) / (COOL_REAL_S * (c.coolMin / 20)));
    s.heat = Math.max(0.15, s.heat - dt * 0.09);
    if (c.child && !s.blanket && !s.warmWarned && s.coolS > c.coolMin * 30) {
      s.warmWarned = true;
      mistake(s, 'He is shivering. Keep the rest of a child warm while you cool the burn.');
    }
    if (coolDone(s)) {
      s.water = false;
      s.held = null;
      sfx(s, 'correct', 0.7);
      good(s, `${c.coolMin} minutes of cooling done`);
      nextStep(s);
    }
  } else if (s.step === 'cool') {
    s.heat = Math.min(0.9, s.heat + dt * 0.02);
  }
}

export const STEP_COPY: Record<StepId, { title: string; hint: string }> = {
  stop: { title: 'Stop the burning', hint: 'Drag him DOWN to drop, then swipe to roll' },
  brush: { title: 'Brush it off', hint: 'Drag the brush over the powder until it is gone' },
  power: { title: 'Power off', hint: 'Cut the power before you touch him' },
  find: { title: 'Entry and exit', hint: 'Tap the burn where current went in, and where it came out' },
  shade: { title: 'Out of the sun', hint: 'Drag him into the shade' },
  strip: { title: 'Remove', hint: 'Drag jewelry and loose clothing off. Not stuck fabric' },
  cool: { title: 'Cool', hint: 'Hold the tap to run cool water over it' },
  size: { title: 'Size it up', hint: 'Lay his palm on the burn, then decide' },
  cover: { title: 'Cover', hint: 'Drag the cling film along the burn' },
  soothe: { title: 'Soothe', hint: 'Drag aloe onto the burned skin' },
  hydrate: { title: 'Hydrate', hint: 'Drag the water bottle to his face' },
  won: { title: 'Burn treated', hint: '' },
};

export function liveHint(s: Sim) {
  if (s.step === 'size') return s.measured ? 'Home care, or medical help?' : 'Drag his palm onto the burn to size it';
  if (s.step === 'cool' && s.cfg.source === 'chemical') return 'Hold the tap: flush it for 20+ minutes';
  if (s.step === 'cool' && s.cfg.source === 'sun') return 'Hold the tap: cool shower for 10 minutes';
  if (s.step === 'cool' && s.cfg.child && !s.blanket) return 'Hold the tap to cool. Keep him warm too';
  return STEP_COPY[s.step].hint;
}

export function coolClock(s: Sim) {
  const m = Math.floor(s.coolS / 60);
  const sec = Math.floor(s.coolS % 60);
  return `${m}:${String(sec).padStart(2, '0')}`;
}
