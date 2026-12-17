/**
 * Compass-in-the-field logic (pure, no React).
 * The player stands in a clearing. `heading` is the true bearing the body faces (heading-up view).
 * Declination `decl` (+ east) means magnetic = true - decl. The needle points at magnetic north, plus any
 * deflection from nearby metal. Red-in-the-shed when the needle lies inside the orienting arrow.
 */
import type { CompassVariant } from './variants';

export const norm = (a: number) => ((a % 360) + 360) % 360;
export const adiff = (a: number, b: number) => ((((a - b) % 360) + 540) % 360) - 180;

export type LandmarkKind = 'tower' | 'barn' | 'peak' | 'cabin' | 'mast' | 'pine' | 'lake' | 'cairn';
export type Landmark = { id: LandmarkKind; name: string; brg: number; far: number };

export type Task =
  | { kind: 'take'; target: LandmarkKind }
  | { kind: 'face'; mag: number; target?: LandmarkKind }
  | { kind: 'back'; out: number; from: LandmarkKind }
  | { kind: 'declSet'; tru: number; target?: LandmarkKind }
  | { kind: 'toTrue'; target: LandmarkKind }
  | { kind: 'screw' }
  | { kind: 'faceTrue'; tru: number; target?: LandmarkKind };

export type Ev = { type: 'good' | 'bad' | 'info'; text: string } | { type: 'next' } | { type: 'won' };

export type MetalItem = { id: 'phone' | 'knife'; x: number; y: number; packed: boolean };

export type Sim = {
  t: number;
  decl: number;
  heading: number;
  bezel: number;
  screw: number;
  needle: number;
  needleV: number;
  tasks: Task[];
  i: number;
  /** sub-step for two-part tasks (toTrue: 0 take, 1 convert) */
  sub: number;
  taken: number | null;
  guess: number;
  mistakes: number;
  ev: Ev[];
  landmarks: Landmark[];
  metal: MetalItem[];
  /** where the compass housing sits (scene units) for metal distance */
  cx: number;
  cy: number;
  damping: number;
  shake: number;
  /** last result to show briefly */
  shown: { text: string; t0: number } | null;
};

export const COMPASS_C = { x: 180, y: 432 };

export function landmarksFor(decl: number): Landmark[] {
  // bearings are TRUE; tasks are written so magnetic values come out round
  return [
    { id: 'tower', name: 'Fire tower', brg: norm(62 + decl), far: 0.55 },
    { id: 'peak', name: 'Bald Peak', brg: norm(12 + decl), far: 1 },
    { id: 'mast', name: 'Radio mast', brg: norm(128 + decl), far: 0.8 },
    { id: 'lake', name: 'Lake', brg: norm(165 + decl), far: 0.3 },
    { id: 'barn', name: 'Red barn', brg: norm(215 + decl), far: 0.4 },
    { id: 'pine', name: 'Lone pine', brg: norm(250 + decl), far: 0.25 },
    { id: 'cabin', name: 'Cabin', brg: 300, far: 0.45 },
    { id: 'cairn', name: 'Cairn', brg: norm(338 + decl), far: 0.2 },
  ];
}

export function freshSim(vr?: CompassVariant): Sim {
  const decl = vr?.decl ?? 8;
  const tasks: Task[] = vr?.tasks ?? [
    { kind: 'take', target: 'tower' },
    { kind: 'face', mag: 215, target: 'barn' },
    { kind: 'back', out: 62, from: 'tower' },
    { kind: 'declSet', tru: 300, target: 'cabin' },
    { kind: 'toTrue', target: 'peak' },
  ];
  const heading = vr?.startHeading ?? 160;
  return {
    t: 0,
    decl,
    heading,
    bezel: 0,
    screw: 0,
    needle: -(heading - decl),
    needleV: 0,
    tasks,
    i: 0,
    sub: 0,
    taken: null,
    guess: 0,
    mistakes: 0,
    ev: [],
    landmarks: landmarksFor(decl),
    metal: vr?.metal
      ? [
          { id: 'phone', x: COMPASS_C.x + 62, y: COMPASS_C.y + 40, packed: false },
          { id: 'knife', x: COMPASS_C.x - 70, y: COMPASS_C.y + 52, packed: false },
        ]
      : [],
    cx: COMPASS_C.x,
    cy: COMPASS_C.y,
    damping: vr?.shaky ? 1.6 : 5,
    shake: vr?.shaky ? 1 : 0,
    shown: null,
  };
}

export const magHeading = (s: Sim) => norm(s.heading - s.decl);

/** needle deflection from metal near the housing, degrees */
export function deviation(s: Sim) {
  let d = 0;
  for (const m of s.metal) {
    if (m.packed) continue;
    const r = Math.hypot(m.x - s.cx, m.y - s.cy);
    const k = Math.max(0, 1 - r / 150);
    d += (m.id === 'phone' ? 34 : 22) * k * k;
  }
  return d;
}

/** target screen angle of the red needle in the heading-up view */
export const needleTarget = (s: Sim) => -magHeading(s) + deviation(s);
/** screen angle of the orienting arrow */
export const arrowAngle = (s: Sim) => -s.bezel + s.screw;
/** signed misalignment of needle vs orienting arrow (deg) */
export const shedErr = (s: Sim) => adiff(s.needle, arrowAngle(s));
export const settled = (s: Sim) => Math.abs(s.needleV) < 18 + s.shake * 6 && Math.abs(adiff(s.needle, needleTarget(s))) < 3 + s.shake * 2;

export function tick(s: Sim, dt: number) {
  s.t += dt;
  const target = needleTarget(s) + (s.shake ? Math.sin(s.t * 1.7) * 2.5 + Math.sin(s.t * 4.1) * 1.2 : 0);
  const err = adiff(target, s.needle);
  const k = 32;
  s.needleV += (k * err - s.damping * s.needleV) * dt;
  s.needle += s.needleV * dt;
  if (s.shown && s.t - s.shown.t0 > 2.4) s.shown = null;
}

export const curTask = (s: Sim): Task | null => s.tasks[s.i] ?? null;

const fmt = (a: number) => `${String(Math.round(norm(a)) % 360).padStart(3, '0')}°`;
const lm = (s: Sim, id: LandmarkKind) => s.landmarks.find((l) => l.id === id)!;

function wrong(s: Sim, text: string) {
  s.mistakes++;
  s.ev.push({ type: 'bad', text });
}
function hint(s: Sim, text: string) {
  s.ev.push({ type: 'info', text });
}
function solved(s: Sim, text: string) {
  s.ev.push({ type: 'good', text });
  s.shown = { text, t0: s.t };
  s.i++;
  s.sub = 0;
  s.taken = null;
  if (s.i >= s.tasks.length) s.ev.push({ type: 'won' });
  else s.ev.push({ type: 'next' });
}

const TOL_SHED = 4;
const TOL_AIM = 4;
const TOL_BRG = 5;

export function describe(s: Sim, t: Task): { short: string; title: string; hint: string; action: string } {
  const d = Math.abs(s.decl);
  const dir = s.decl >= 0 ? 'E' : 'W';
  switch (t.kind) {
    case 'take':
      return { short: 'Take a bearing', title: `Take a bearing to the ${lm(s, t.target).name.toLowerCase()}.`, hint: 'Aim the travel arrow at it, turn the bezel until red is in the shed, read the index.', action: 'Take bearing' };
    case 'face':
      return { short: 'Face a bearing', title: `Face ${fmt(t.mag)} (magnetic).`, hint: 'Set the bearing at the index, then turn your body until red is in the shed.', action: 'Walk' };
    case 'back':
      return { short: 'Back bearing', title: `You walked out on ${fmt(t.out)}. Face back home.`, hint: 'Back bearing: add or subtract 180°.', action: 'Walk' };
    case 'declSet':
      return { short: 'Declination', title: `Map bearing to the cabin: ${fmt(t.tru)} true. Declination ${d}° ${dir}. Face it.`, hint: 'Map to compass: subtract east, add west.', action: 'Walk' };
    case 'toTrue':
      return s.sub === 0
        ? { short: 'Bearing for the map', title: `Take a bearing to ${lm(s, t.target).name}.`, hint: 'Then convert it to a map (true) bearing.', action: 'Take bearing' }
        : { short: 'Convert to true', title: `You read ${fmt(s.taken ?? 0)} magnetic. Map (true) bearing?`, hint: `Compass to map: add east, subtract west (${d}° ${dir}).`, action: 'Check' };
    case 'screw':
      return { short: 'Set declination', title: `Set the declination screw to ${d}° ${dir}.`, hint: 'Then the bezel reads true bearings directly.', action: 'Set' };
    case 'faceTrue':
      return { short: 'Face a map bearing', title: `Face ${fmt(t.tru)} true (declination is set).`, hint: 'Dial it at the index, red in the shed.', action: 'Walk' };
  }
}

/** what is dead ahead (within 6 deg), for feedback */
function ahead(s: Sim) {
  return s.landmarks.find((l) => Math.abs(adiff(l.brg, s.heading)) < 6);
}

function shedCheck(s: Sim): boolean {
  if (!settled(s)) {
    hint(s, 'Let the needle settle. Hold still.');
    return false;
  }
  const dev = deviation(s);
  if (Math.abs(shedErr(s)) > TOL_SHED) {
    // white end in the shed is a valid back-bearing trick
    hint(s, 'Red needle isn\u2019t in the shed yet.');
    return false;
  }
  if (dev > 3) {
    wrong(s, `Metal next to the compass pulled the needle ${Math.round(dev)}° off. Move it away.`);
    return false;
  }
  return true;
}

export function act(s: Sim) {
  const t = curTask(s);
  if (!t) return;
  if (t.kind === 'take' || (t.kind === 'toTrue' && s.sub === 0)) {
    const L = lm(s, t.target);
    const aim = adiff(s.heading, L.brg);
    if (Math.abs(aim) > TOL_AIM) {
      const a = ahead(s);
      if (a) return wrong(s, `That\u2019s the ${a.name.toLowerCase()}. Aim the travel arrow at the ${L.name.toLowerCase()}.`);
      return hint(s, `Point the travel arrow at the ${L.name.toLowerCase()} first.`);
    }
    if (!settled(s)) return hint(s, 'Let the needle settle. Hold still.');
    if (Math.abs(adiff(s.needle, arrowAngle(s) + 180)) <= TOL_SHED) return wrong(s, 'That\u2019s the white end in the shed: 180° off. Red goes in the shed.');
    if (!shedCheck(s)) return;
    const truthMag = norm(L.brg - s.decl);
    if (Math.abs(adiff(norm(s.bezel), truthMag + (s.screw ? s.decl : 0))) > TOL_BRG) return wrong(s, 'Reading is off. Check the needle sits dead center in the shed.');
    if (t.kind === 'take') return solved(s, `${L.name}: ${fmt(s.bezel)}${s.screw ? ' true' : ' magnetic'}.`);
    s.taken = norm(s.bezel);
    s.guess = Math.round(norm(s.bezel));
    s.sub = 1;
    s.ev.push({ type: 'good', text: `Read ${fmt(s.bezel)} magnetic. Now convert.` });
    s.ev.push({ type: 'next' });
    return;
  }
  if (t.kind === 'toTrue') {
    const want = norm((s.taken ?? 0) + s.decl);
    if (Math.abs(adiff(s.guess, want)) <= 1) return solved(s, `${fmt(want)} true. Plot that on the map.`);
    const wrongWay = norm((s.taken ?? 0) - s.decl);
    if (Math.abs(adiff(s.guess, wrongWay)) <= 1) return wrong(s, s.decl > 0 ? 'Backwards. Compass to map: ADD east declination.' : 'Backwards. Compass to map: SUBTRACT west declination.');
    return wrong(s, `Magnetic ${fmt(s.taken ?? 0)} ${s.decl > 0 ? '+' : '−'} ${Math.abs(s.decl)}° = ?`);
  }
  if (t.kind === 'screw') {
    if (Math.abs(s.screw - s.decl) <= 1) return solved(s, `Declination set: ${Math.abs(s.decl)}° ${s.decl > 0 ? 'E' : 'W'}.`);
    if (Math.abs(s.screw + s.decl) <= 1) return wrong(s, s.decl > 0 ? 'Wrong side. East declination turns the arrow clockwise.' : 'Wrong side. West declination turns the arrow counter-clockwise.');
    return wrong(s, `Screw reads ${Math.abs(s.screw)}° ${s.screw >= 0 ? 'E' : 'W'}. Set ${Math.abs(s.decl)}° ${s.decl > 0 ? 'E' : 'W'}.`);
  }
  // facing tasks
  let wantMag = 0;
  if (t.kind === 'face') wantMag = t.mag;
  if (t.kind === 'back') wantMag = norm(t.out + 180);
  if (t.kind === 'declSet') wantMag = norm(t.tru - s.decl);
  if (t.kind === 'faceTrue') wantMag = norm(t.tru - s.decl);
  const hm = magHeading(s) - deviation(s) * 0; // what the body really faces (magnetic)
  // back bearing via white-in-the-shed with the outward bearing still set
  if (t.kind === 'back' && Math.abs(adiff(s.bezel, t.out)) <= 3 && settled(s) && Math.abs(adiff(s.needle, arrowAngle(s) + 180)) <= TOL_SHED && deviation(s) < 3) {
    return solved(s, `White in the shed: facing ${fmt(wantMag)}. Classic back-bearing trick.`);
  }
  if (!settled(s)) return hint(s, 'Let the needle settle. Hold still.');
  if (Math.abs(adiff(s.needle, arrowAngle(s) + 180)) <= TOL_SHED && t.kind !== 'back') return wrong(s, 'White end in the shed: you\u2019re facing 180° the wrong way.');
  if (Math.abs(shedErr(s)) > TOL_SHED) return hint(s, 'Turn your body until red is in the shed.');
  if (deviation(s) > 3) return wrong(s, `Metal next to the compass pulled the needle ${Math.round(deviation(s))}° off. Move it away.`);
  const set = t.kind === 'faceTrue' ? norm(s.bezel) : norm(s.bezel - s.screw);
  const target = t.kind === 'faceTrue' ? t.tru : wantMag;
  if (Math.abs(adiff(set, target)) > TOL_BRG || Math.abs(adiff(hm, wantMag)) > TOL_BRG) {
    if (t.kind === 'back' && Math.abs(adiff(set, t.out)) <= TOL_BRG) return wrong(s, `That\u2019s the way out. Back bearing: ${t.out} + 180 = ${fmt(wantMag)}.`);
    if (t.kind === 'declSet') {
      if (Math.abs(adiff(set, t.tru)) <= TOL_BRG) return wrong(s, `${fmt(t.tru)} is the map (true) bearing. ${s.decl > 0 ? 'East is least: subtract' : 'West is best: add'} ${Math.abs(s.decl)}°.`);
      if (Math.abs(adiff(set, norm(t.tru + s.decl))) <= TOL_BRG) return wrong(s, s.decl > 0 ? 'Wrong way. East is least: subtract it.' : 'Wrong way. West is best: add it.');
      return wrong(s, `Set ${fmt(t.tru)} ${s.decl > 0 ? '−' : '+'} ${Math.abs(s.decl)}° at the index.`);
    }
    return wrong(s, `Bezel reads ${fmt(set)}. Set ${fmt(target)} at the index line.`);
  }
  const a = ahead(s);
  solved(s, `Facing ${fmt(wantMag)}${s.screw ? ` (${fmt(norm(wantMag + s.decl))} true)` : ''}${a ? `: ${a.name.toLowerCase()} dead ahead` : ''}.`);
}

export function score(s: Sim) {
  return Math.max(10, 100 - s.mistakes * 12);
}
export function starsOf(s: Sim) {
  return s.mistakes === 0 ? 3 : s.mistakes <= 2 ? 2 : 1;
}
