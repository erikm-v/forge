import type { Pt } from '../shared/scene';
import { Rotor, bad, baseSim, good, info, sfx, stepDone, winRun, type BaseSim, type Hud } from '../caulk/simCore';
import type { DoorVariant } from './variants';

/** Swap a dead bulb: switch off, let it cool, (open the dome), unscrew, pick a safe bulb, snug it, test. */

export const SWITCH: Pt = { x: 52, y: 230 };
export const BULB: Pt = { x: 200, y: 202 };
export const DOME: Pt = { x: 200, y: 206 };
export const CLOCK: Pt = { x: 340, y: 300 };
export const BULB_TURNS = 2.5;

export type Cand = { label: string; sub: string; watts: number; led: boolean; base: 'E26' | 'E12'; enclosed: boolean; ok: boolean; why: string };
export type BStage = 'switch' | 'cool' | 'dome' | 'unscrew' | 'choose' | 'screw' | 'domeback' | 'test';

export type BulbSim = BaseSim & {
  enclosed: boolean;
  max: number;
  stages: BStage[];
  si: number;
  on: boolean;
  heat: number;
  waitHeld: boolean;
  minutes: number;
  domeA: number;
  domeOff: boolean;
  bulbBack: number;
  bulbIn: boolean;
  bulbRot: number;
  extra: number;
  tightWarned: boolean;
  burnWarned: boolean;
  cands: Cand[];
  chosen: number;
  drag: { i: number; x: number; y: number } | null;
  turning: { what: 'bulb' | 'dome'; r: Rotor; wrong: number } | null;
  lit: number;
};

export const candPos = (i: number): Pt => ({ x: 56 + i * 96, y: 420 });

export function freshBulb(vr?: DoorVariant): BulbSim {
  const enclosed = !!vr?.enclosed;
  const max = enclosed ? 40 : 60;
  const cands: Cand[] = enclosed
    ? [
        { label: '60 W', sub: 'incandescent', watts: 60, led: false, base: 'E26', enclosed: true, ok: false, why: '60 W is over this fixture\u2019s 40 W max. Excess heat cooks the socket and wiring.' },
        { label: 'LED 9 W', sub: '60 W equiv.', watts: 9, led: true, base: 'E26', enclosed: false, ok: false, why: 'Box says not for enclosed fixtures. Trapped heat kills it early.' },
        { label: 'LED 9 W', sub: 'enclosed OK', watts: 9, led: true, base: 'E26', enclosed: true, ok: true, why: '' },
        { label: 'LED 4 W', sub: 'E12 candle', watts: 4, led: true, base: 'E12', enclosed: true, ok: false, why: 'Wrong base: an E12 candelabra bulb will not fit a standard E26 socket.' },
      ]
    : [
        { label: '100 W', sub: 'incandescent', watts: 100, led: false, base: 'E26', enclosed: true, ok: false, why: '100 W is over the 60 W max on the socket. It can overheat the fixture and wiring.' },
        { label: 'LED 4 W', sub: 'E12 candle', watts: 4, led: true, base: 'E12', enclosed: true, ok: false, why: 'Wrong base: an E12 candelabra bulb will not fit a standard E26 socket.' },
        { label: 'LED 9 W', sub: '60 W equiv.', watts: 9, led: true, base: 'E26', enclosed: false, ok: true, why: '' },
        { label: 'LED 14 W', sub: '100 W equiv.', watts: 14, led: true, base: 'E26', enclosed: false, ok: true, why: '' },
      ];
  const stages: BStage[] = enclosed ? ['switch', 'cool', 'dome', 'unscrew', 'choose', 'screw', 'domeback', 'test'] : ['switch', 'cool', 'unscrew', 'choose', 'screw', 'test'];
  return {
    ...baseSim(),
    enclosed,
    max,
    stages,
    si: 0,
    on: true,
    heat: 1,
    waitHeld: false,
    minutes: 0,
    domeA: 0,
    domeOff: false,
    bulbBack: 0,
    bulbIn: true,
    bulbRot: 0,
    extra: 0,
    tightWarned: false,
    burnWarned: false,
    cands,
    chosen: -1,
    drag: null,
    turning: null,
    lit: 0,
  };
}

export const bstage = (s: BulbSim) => s.stages[s.si];
const near = (a: Pt, b: Pt, r: number) => Math.hypot(a.x - b.x, a.y - b.y) < r;
function advance(s: BulbSim) {
  s.si = Math.min(s.stages.length - 1, s.si + 1);
  stepDone(s);
  sfx(s, 'correct', 0.5);
}

export function bulbDown(s: BulbSim, p: Pt): boolean {
  if (s.done) return false;
  const st = bstage(s);
  if (near(p, SWITCH, 34)) {
    if (st === 'test') {
      s.on = true;
      sfx(s, 'tap');
      return true;
    }
    if (s.on) {
      s.on = false;
      sfx(s, 'tap');
      if (st === 'switch') advance(s);
      return true;
    }
    info(s, 'Leave it off until the new bulb is in.');
    return true;
  }
  if (near(p, CLOCK, 36)) {
    if (st === 'cool') {
      s.waitHeld = true;
      return true;
    }
    info(s, 'Nothing to wait for.');
    return true;
  }
  if (st === 'choose') {
    for (let i = 0; i < s.cands.length; i++) {
      if (near(p, candPos(i), 42)) {
        s.drag = { i, x: p.x, y: p.y };
        sfx(s, 'pickup');
        return true;
      }
    }
  }
  if (st === 'domeback' && near(p, DOME, 70)) {
    s.domeOff = false;
    const r = new Rotor();
    r.start(p, DOME);
    s.turning = { what: 'dome', r, wrong: 0 };
    return true;
  }
  const domeOn = s.enclosed && !s.domeOff;
  if (domeOn && near(p, DOME, 70)) {
    if (s.on) {
      bad(s, 'Switch it off first. Never work on a live fixture.');
      return true;
    }
    if (st === 'cool' && s.heat > 0.3) {
      info(s, 'The glass is still hot. Give it time.');
      return true;
    }
    const r = new Rotor();
    r.start(p, DOME);
    s.turning = { what: 'dome', r, wrong: 0 };
    return true;
  }
  if (near(p, BULB, 46) && (s.bulbIn || st === 'screw')) {
    if (s.on && st !== 'test') {
      bad(s, 'The switch is on: live socket. Switch off before touching the bulb.');
      return true;
    }
    if (s.heat > 0.3 && st !== 'screw') {
      if (!s.burnWarned) {
        s.burnWarned = true;
        bad(s, 'Ouch. A bulb that was just on is hot enough to burn. Let it cool.');
      } else info(s, 'Still hot. Wait for it to cool.');
      return true;
    }
    if (st === 'unscrew' || st === 'screw') {
      const r = new Rotor();
      r.start(p, BULB);
      s.turning = { what: 'bulb', r, wrong: 0 };
      return true;
    }
  }
  return false;
}

export function bulbMove(s: BulbSim, p: Pt) {
  if (s.done) return;
  if (s.drag) {
    s.drag.x = p.x;
    s.drag.y = p.y;
    return;
  }
  const tn = s.turning;
  if (!tn) return;
  const c = tn.what === 'dome' ? DOME : BULB;
  const d = tn.r.move(p, c, 10);
  if (!d) return;
  const st = bstage(s);
  if (tn.what === 'dome') {
    const loosen = st !== 'domeback';
    const useful = loosen ? -d : d;
    if (useful < 0) {
      tn.wrong += -useful;
      if (tn.wrong > 1) {
        tn.wrong = 0;
        info(s, loosen ? 'Counter-clockwise to loosen.' : 'Clockwise to tighten.');
      }
      return;
    }
    s.domeA += useful;
    if (s.domeA > Math.PI * 0.6) {
      s.domeA = 0;
      s.turning = null;
      sfx(s, 'clunk', 0.6);
      if (loosen) {
        s.domeOff = true;
        if (st === 'dome') advance(s);
      } else {
        s.domeOff = false;
        advance(s);
      }
    }
    return;
  }
  s.bulbRot += d;
  const turns = d / (Math.PI * 2);
  if (st === 'unscrew') {
    if (turns > 0) {
      tn.wrong += turns;
      if (tn.wrong > 0.25) {
        tn.wrong = 0;
        info(s, 'Lefty-loosey: counter-clockwise.');
      }
      return;
    }
    s.bulbBack -= turns;
    if (Math.random() < Math.abs(turns) * 4) sfx(s, 'ratchet', 0.2);
    if (s.bulbBack >= BULB_TURNS) {
      s.bulbIn = false;
      s.turning = null;
      sfx(s, 'pickup');
      advance(s);
    }
    return;
  }
  if (st === 'screw') {
    if (s.bulbBack > 0) {
      s.bulbBack = Math.min(BULB_TURNS + 0.5, s.bulbBack - turns);
      if (s.bulbBack <= 0) {
        s.extra = -s.bulbBack;
        s.bulbBack = 0;
        sfx(s, 'clunk', 0.5);
      }
    } else {
      s.extra = Math.max(0, s.extra + turns);
      if (s.extra > 0.45 && !s.tightWarned) {
        s.tightWarned = true;
        bad(s, 'Too tight. Hand-snug only: cranking it can crack the glass or flatten the socket tab.');
      }
    }
  }
}

export function bulbUp(s: BulbSim) {
  if (s.done) return;
  s.waitHeld = false;
  if (s.turning) {
    s.turning = null;
    if (bstage(s) === 'screw' && s.bulbBack <= 0) advance(s);
    return;
  }
  if (s.drag) {
    const d = s.drag;
    s.drag = null;
    if (!near(d, BULB, 60)) {
      sfx(s, 'drop', 0.4);
      return;
    }
    const c = s.cands[d.i];
    if (!c.ok) {
      bad(s, c.why);
      return;
    }
    s.chosen = d.i;
    s.bulbIn = true;
    s.bulbBack = BULB_TURNS;
    s.extra = 0;
    sfx(s, 'clunk', 0.5);
    advance(s);
    if (c.watts > 9 && !s.enclosed) good(s, `${c.watts} W LED: well under the ${s.max} W max.`);
    else good(s, `LED: about ${c.watts} W real draw, well under ${s.max} W.`);
  }
}

export function bulbTick(s: BulbSim, dt: number) {
  if (s.done) return;
  if (!s.on && s.heat > 0) {
    const rate = s.waitHeld ? 0.45 : 0.02;
    s.heat = Math.max(0, s.heat - dt * rate);
    if (s.waitHeld) s.minutes += dt * 4;
  }
  if (bstage(s) === 'cool' && s.heat <= 0.3) {
    good(s, 'Cool to the touch.');
    advance(s);
  }
  if (bstage(s) === 'test' && s.on) {
    s.lit = Math.min(1, s.lit + dt * 2);
    if (s.lit >= 1) {
      s.quality = s.tightWarned ? 0.85 : 1;
      winRun(s);
    }
  }
}

const COPY: Record<BStage, { title: string; hint: string }> = {
  switch: { title: 'Power off', hint: 'Flip the wall switch off' },
  cool: { title: 'Let it cool', hint: 'Hold the clock. Hot glass burns' },
  dome: { title: 'Open the dome', hint: 'Twist the glass dome counter-clockwise' },
  unscrew: { title: 'Unscrew the bulb', hint: 'Circle counter-clockwise on the bulb' },
  choose: { title: 'Pick the bulb', hint: 'Read MAX on the socket. Drag a safe bulb up' },
  screw: { title: 'Screw it in', hint: 'Clockwise until snug. Then let go' },
  domeback: { title: 'Dome back on', hint: 'Twist the dome clockwise' },
  test: { title: 'Test it', hint: 'Flip the switch on' },
};

export function bulbHud(s: BulbSim): Hud {
  const st = bstage(s);
  return { title: COPY[st].title, hint: COPY[st].hint, step: s.si, total: s.stages.length };
}

export function bulbInfo(s: BulbSim, p: Pt): string | null {
  if (near(p, { x: BULB.x, y: BULB.y - 70 }, 24)) return 'hf-max-wattage';
  if (bstage(s) === 'choose' && s.cands.some((_, i) => near(p, candPos(i), 40))) return 'hf-led-equivalent';
  return null;
}
