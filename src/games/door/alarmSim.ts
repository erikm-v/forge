import type { Pt } from '../shared/scene';
import { Rotor, bad, baseSim, good, info, sfx, stepDone, winRun, type BaseSim, type Hud } from '../caulk/simCore';
import type { DoorVariant } from './variants';

/**
 * Smoke & CO alarms. Part 1: place them in a two-story house (US / NFPA 72 + 720 guidance).
 * Part 2: press-and-hold test, find the chirper, twist it off, swap the battery, read the date,
 * replace a unit older than 10 years, re-test. Pure sim.
 */

export const YEAR = 2026;
export type RoomId = 'br1' | 'hall' | 'br2' | 'kitchen' | 'living' | 'basement';
export type Room = { id: RoomId; name: string; x0: number; x1: number; y0: number; y1: number; level: 0 | 1 | 2 };
export const ROOMS: Room[] = [
  { id: 'br1', name: 'Bedroom', x0: 20, x1: 140, y0: 50, y1: 146, level: 2 },
  { id: 'hall', name: 'Hall', x0: 140, x1: 260, y0: 50, y1: 146, level: 2 },
  { id: 'br2', name: 'Bedroom', x0: 260, x1: 380, y0: 50, y1: 146, level: 2 },
  { id: 'kitchen', name: 'Kitchen', x0: 20, x1: 170, y0: 146, y1: 250, level: 1 },
  { id: 'living', name: 'Living room', x0: 170, x1: 380, y0: 146, y1: 250, level: 1 },
  { id: 'basement', name: 'Basement', x0: 20, x1: 380, y0: 250, y1: 346, level: 0 },
];
export const BIN_SMOKE: Pt = { x: 110, y: 440 };
export const BIN_CO: Pt = { x: 290, y: 440 };

export type Placed = { kind: 'smoke' | 'co'; room: RoomId; x: number; y: number };

export type Unit = { name: string; x: number; y: number; year: number; battery: 'ok' | 'low' | 'none'; removed: boolean; testOk: boolean; seenDate: boolean; tw: number; replaced: boolean };
export const UNIT_R = 44;
export const BACK = { x: 140, y: 420 };
export const BAT_SLOT: Pt = { x: 150, y: 420 };
export const BIN_BAT: Pt = { x: 300, y: 380 };
export const BIN_NEW: Pt = { x: 300, y: 460 };

export type AlarmSim = BaseSim & {
  parts: ('place' | 'maintain')[];
  part: 'place' | 'maintain';
  placed: Placed[];
  smokeLeft: number;
  coLeft: number;
  drag: { kind: 'smoke' | 'co' | 'bat' | 'oldbat' | 'new'; x: number; y: number } | null;
  units: Unit[];
  hold: { i: number; t: number } | null;
  twist: { i: number; r: Rotor } | null;
  open: number;
  chirpT: number;
  chirpFlash: number;
  beepFlash: number[];
  beepT: number;
};

export function freshAlarm(vr?: DoorVariant): AlarmSim {
  const parts = vr?.alarmParts ?? ['place', 'maintain'];
  return {
    ...baseSim(),
    parts,
    part: parts[0],
    placed: [],
    smokeLeft: 5,
    coLeft: 3,
    drag: null,
    units: [
      { name: 'Bedroom 1', x: 80, y: 170, year: 2014, battery: 'ok', removed: false, testOk: false, seenDate: false, tw: 0, replaced: false },
      { name: 'Hall', x: 200, y: 170, year: 2022, battery: 'ok', removed: false, testOk: false, seenDate: false, tw: 0, replaced: false },
      { name: 'Bedroom 2', x: 320, y: 170, year: 2019, battery: 'low', removed: false, testOk: false, seenDate: false, tw: 0, replaced: false },
    ],
    hold: null,
    twist: null,
    open: -1,
    chirpT: 0,
    chirpFlash: 0,
    beepFlash: [0, 0, 0],
    beepT: 0,
  };
}

const near = (a: Pt, b: Pt, r: number) => Math.hypot(a.x - b.x, a.y - b.y) < r;
export const roomAt = (p: Pt) => ROOMS.find((r) => p.x >= r.x0 && p.x < r.x1 && p.y >= r.y0 && p.y < r.y1);
export const unitOk = (u: Unit) => u.year >= YEAR - 10 && u.battery === 'ok' && !u.removed && u.testOk;

function needs(s: AlarmSim) {
  const has = (k: 'smoke' | 'co', r: RoomId) => s.placed.some((p) => p.kind === k && p.room === r);
  return {
    smoke: (['br1', 'br2', 'hall', 'living', 'basement'] as RoomId[]).filter((r) => !has('smoke', r)),
    co: (['hall', 'living', 'basement'] as RoomId[]).filter((r) => !has('co', r)),
  };
}

/* ---------------- input ---------------- */

export function alarmDown(s: AlarmSim, p: Pt): boolean {
  if (s.done) return false;
  if (s.part === 'place') {
    if (near(p, BIN_SMOKE, 56) && s.smokeLeft > 0) {
      s.drag = { kind: 'smoke', x: p.x, y: p.y };
      sfx(s, 'pickup');
      return true;
    }
    if (near(p, BIN_CO, 56) && s.coLeft > 0) {
      s.drag = { kind: 'co', x: p.x, y: p.y };
      sfx(s, 'pickup');
      return true;
    }
    return false;
  }
  // maintain
  if (s.open >= 0) {
    const u = s.units[s.open];
    if (u.battery !== 'none' && near(p, BAT_SLOT, 34) && !u.replaced) {
      s.drag = { kind: 'oldbat', x: p.x, y: p.y };
      sfx(s, 'pickup');
      return true;
    }
    if (near(p, BIN_BAT, 34)) {
      s.drag = { kind: 'bat', x: p.x, y: p.y };
      sfx(s, 'pickup');
      return true;
    }
    if (near(p, BIN_NEW, 34)) {
      s.drag = { kind: 'new', x: p.x, y: p.y };
      sfx(s, 'pickup');
      return true;
    }
  }
  for (let i = 0; i < s.units.length; i++) {
    const u = s.units[i];
    const d = Math.hypot(p.x - u.x, p.y - u.y);
    if (d > UNIT_R + 22) continue;
    if (!u.removed && d < 18) {
      s.hold = { i, t: 0 };
      return true;
    }
    if (s.open >= 0 && s.open !== i) {
      info(s, 'Finish the alarm you have down first.');
      return true;
    }
    const r = new Rotor();
    r.start(p, u);
    s.twist = { i, r };
    return true;
  }
  return false;
}

export function alarmMove(s: AlarmSim, p: Pt) {
  if (s.done) return;
  if (s.drag) {
    s.drag.x = p.x;
    s.drag.y = p.y;
    return;
  }
  if (s.hold) {
    const u = s.units[s.hold.i];
    if (!near(p, u, 30)) s.hold = null;
    return;
  }
  if (s.twist) {
    const u = s.units[s.twist.i];
    const d = s.twist.r.move(p, u, 12);
    if (!d) return;
    if (!u.removed) {
      u.tw = Math.min(0, u.tw + d);
      if (u.tw < -0.9) {
        u.removed = true;
        u.seenDate = true;
        u.tw = 0;
        u.testOk = false;
        s.open = s.twist.i;
        s.twist = null;
        sfx(s, 'clunk', 0.6);
        const age = YEAR - u.year;
        if (age > 10) info(s, `Made in ${u.year}: ${age} years old.`);
      } else if (d > 0.3) info(s, 'Twist counter-clockwise to take it off the base.');
    } else {
      u.tw = Math.max(0, u.tw + d);
      if (u.tw > 0.9) {
        u.tw = 0;
        s.twist = null;
        if (u.battery === 'none') {
          bad(s, 'No battery means no protection. Put a fresh one in first.');
          return;
        }
        if (u.year < YEAR - 10) bad(s, `It is from ${u.year}. Smoke alarms get replaced 10 years after the date on the back.`);
        u.removed = false;
        s.open = -1;
        sfx(s, 'clunk', 0.6);
        info(s, 'Back on the base. Test it.');
      }
    }
  }
}

export function alarmUp(s: AlarmSim) {
  if (s.done) return;
  s.hold = null;
  s.twist = null;
  const d = s.drag;
  if (!d) return;
  s.drag = null;
  if (d.kind === 'smoke' || d.kind === 'co') {
    placeDrop(s, d.kind, d);
    return;
  }
  const u = s.open >= 0 ? s.units[s.open] : null;
  if (!u) return;
  if (d.kind === 'oldbat') {
    if (!near(d, BAT_SLOT, 30)) {
      u.battery = 'none';
      sfx(s, 'drop', 0.5);
    }
    return;
  }
  if (d.kind === 'bat') {
    if (near(d, BAT_SLOT, 40)) {
      if (u.battery !== 'none') {
        info(s, 'Take the old battery out first.');
        return;
      }
      u.battery = 'ok';
      sfx(s, 'snap', 0.6);
      good(s, 'Fresh battery in. Twist it back on.');
    }
    return;
  }
  if (d.kind === 'new') {
    if (near(d, u, 70) || near(d, { x: BACK.x, y: BACK.y }, 70)) {
      if (u.year >= YEAR - 10) {
        bad(s, `This one is from ${u.year}, still inside 10 years. It just needs a battery if it chirps.`);
        return;
      }
      u.year = YEAR;
      u.battery = 'ok';
      u.replaced = true;
      u.removed = false;
      u.testOk = false;
      s.open = -1;
      sfx(s, 'clunk', 0.7);
      stepDone(s);
      good(s, 'New 10-year sealed alarm on the base. Test it.');
    }
  }
}

function placeDrop(s: AlarmSim, kind: 'smoke' | 'co', p: Pt) {
  const room = roomAt(p);
  if (!room) {
    sfx(s, 'drop', 0.4);
    return;
  }
  const label = kind === 'smoke' ? 'smoke alarm' : 'CO alarm';
  if (s.placed.some((q) => q.kind === kind && q.room === room.id)) {
    info(s, `That room already has a ${label}.`);
    return;
  }
  const high = p.y < room.y0 + (room.y1 - room.y0) * 0.35;
  if (kind === 'smoke') {
    if (room.id === 'kitchen') {
      bad(s, 'Too close to the stove: cooking sets it off. Keep smoke alarms at least 10 ft from cooking appliances.');
      return;
    }
    if (!high) {
      bad(s, 'Smoke rises. Mount it on the ceiling or high on the wall, within 12 in of the ceiling.');
      return;
    }
  } else {
    if (room.id === 'br1' || room.id === 'br2') {
      info(s, 'Allowed, but codes want CO alarms in the hall outside the bedrooms. Try the hall.');
      return;
    }
    if (room.id === 'kitchen') {
      bad(s, 'Right next to the stove gives false alarms. Put the main-floor CO alarm in the living area.');
      return;
    }
    if (room.id === 'basement' && p.x > 290) {
      bad(s, 'Too close to the furnace. Manufacturers say keep CO alarms about 15 ft from fuel-burning appliances.');
      return;
    }
  }
  s.placed.push({ kind, room: room.id, x: p.x, y: kind === 'smoke' ? Math.min(p.y, room.y0 + 12) : p.y });
  if (kind === 'smoke') s.smokeLeft--;
  else s.coLeft--;
  sfx(s, 'clunk', 0.6);
  const n = needs(s);
  if (!n.smoke.length && !n.co.length) {
    good(s, 'Every bedroom, every level, outside the sleeping area.');
    stepDone(s);
    if (s.parts.includes('maintain')) s.part = 'maintain';
    else {
      s.quality = 1;
      winRun(s);
    }
  }
}

/* ---------------- tick ---------------- */

export function alarmTick(s: AlarmSim, dt: number) {
  if (s.done || s.part !== 'maintain') return;
  s.chirpT += dt;
  for (let i = 0; i < 3; i++) s.beepFlash[i] = Math.max(0, s.beepFlash[i] - dt);
  s.chirpFlash = Math.max(0, s.chirpFlash - dt);
  if (s.chirpT > 4) {
    s.chirpT = 0;
    if (s.units.some((u) => u.battery === 'low' && !u.removed)) {
      s.chirpFlash = 0.5;
      sfx(s, 'beep', 0.25);
    }
  }
  if (s.hold) {
    s.hold.t += dt;
    const u = s.units[s.hold.i];
    if (s.hold.t > 1.4) {
      const i = s.hold.i;
      s.hold = null;
      if (u.battery === 'ok') {
        u.testOk = true;
        s.beepFlash[i] = 1.4;
        sfx(s, 'beep', 0.9);
        good(s, u.year < YEAR - 10 ? 'Loud. But check its age.' : 'Loud and clear.');
      } else {
        s.chirpFlash = 0.4;
        sfx(s, 'beep', 0.2);
        info(s, 'Just a weak chirp: battery is dying.');
      }
    }
  }
  if (s.units.every(unitOk)) {
    s.quality = 1;
    winRun(s);
  }
}

/* ---------------- HUD ---------------- */

export function alarmHud(s: AlarmSim): Hud {
  const total = s.parts.length === 2 ? 3 : 2;
  const off = s.parts.length === 2 ? 1 : 0;
  if (s.part === 'place') {
    const n = needs(s);
    return { title: 'Place the alarms', hint: `${n.smoke.length} smoke and ${n.co.length} CO left. Drag them into the house`, step: 0, total };
  }
  const open = s.open >= 0 ? s.units[s.open] : null;
  let hint = 'Press and HOLD each TEST button';
  let title = 'Test every alarm';
  if (open) {
    title = 'Service it';
    if (open.year < YEAR - 10) hint = `MFD ${open.year}: over 10 years. Drag a new alarm up`;
    else if (open.battery === 'low') hint = 'Drag the old 9 V battery out';
    else if (open.battery === 'none') hint = 'Drag a fresh 9 V battery in';
    else hint = 'Twist it clockwise back onto the base';
  } else if (s.units.some((u) => !u.testOk && (u.battery === 'low' || u.replaced))) {
    hint = 'Chirper? Twist it counter-clockwise off the base';
  } else if (s.units.some((u) => u.testOk && u.year < YEAR - 10)) {
    title = 'Check the dates';
    hint = 'Twist alarms off and read the date on the back';
  }
  return { title, hint, step: off + (s.units.some((u) => u.seenDate) ? 1 : 0), total };
}

export function alarmInfo(s: AlarmSim, p: Pt): string | null {
  if (s.part === 'place' && near(p, BIN_CO, 50)) return 'hf-co-alarm';
  if (s.part === 'place' && near(p, BIN_SMOKE, 50)) return 'hf-smoke-alarm';
  return null;
}
