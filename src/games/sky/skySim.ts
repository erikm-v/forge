import type { SfxName } from '@/src/audio/sfx';
import type { Pt } from '../shared/scene';
import type { SkyPart, SkyVariant, SunRound } from './variants';

/* ------------------------------------------------------------------ constants */
export const VBW = 400;
export const VBH = 560;
const D2R = Math.PI / 180;
const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
/** horizon line in the night-sky scene */
export const HORIZON_Y = 470;
/** sun scene: ground disc centre and ring radius */
export const SUN_C: Pt = { x: 200, y: 290 };
export const RING_R = 140;
/** marks within this many units of the tip snap onto it */
const SNAP = 22;
/** how far apart (degrees) an answer may be and still count */
const ARROW_TOL = 20;
const SUN_TOL = 20;

export type Stage = 'place' | 'mark1' | 'wait' | 'mark2' | 'line' | 'arrow' | 'pointers' | 'extend' | 'polaris' | 'horizon' | 'sun' | 'won';

export const PART_STAGES: Record<SkyPart, Stage[]> = {
  shadow: ['place', 'mark1', 'wait', 'mark2', 'line', 'arrow'],
  stars: ['pointers', 'extend', 'polaris', 'horizon'],
  sun: ['sun'],
};

export type Ev =
  | { type: 'sfx'; name: SfxName; vol?: number }
  | { type: 'mistake'; text: string }
  | { type: 'fail'; text: string }
  | { type: 'info'; text: string }
  | { type: 'good'; text: string }
  | { type: 'advance'; stage: Stage };

/* ------------------------------------------------------------------ star catalogue (J2000, RA hours, Dec degrees) */
export type Group = 'dipper' | 'udipper' | 'cas' | 'bright' | 'crux' | 'cen' | 'false' | 'bg';
export type Star = { id: string; name: string; ra: number; dec: number; mag: number; g: Group };

const NORTH_STARS: Star[] = [
  { id: 'dubhe', name: 'Dubhe', ra: 11.062, dec: 61.75, mag: 1.8, g: 'dipper' },
  { id: 'merak', name: 'Merak', ra: 11.031, dec: 56.38, mag: 2.4, g: 'dipper' },
  { id: 'phecda', name: 'Phecda', ra: 11.897, dec: 53.69, mag: 2.4, g: 'dipper' },
  { id: 'megrez', name: 'Megrez', ra: 12.257, dec: 57.03, mag: 3.3, g: 'dipper' },
  { id: 'alioth', name: 'Alioth', ra: 12.9, dec: 55.96, mag: 1.8, g: 'dipper' },
  { id: 'mizar', name: 'Mizar', ra: 13.399, dec: 54.93, mag: 2.2, g: 'dipper' },
  { id: 'alkaid', name: 'Alkaid', ra: 13.792, dec: 49.31, mag: 1.9, g: 'dipper' },
  { id: 'polaris', name: 'Polaris', ra: 2.53, dec: 89.26, mag: 2.0, g: 'udipper' },
  { id: 'yildun', name: 'Yildun', ra: 17.537, dec: 86.59, mag: 4.4, g: 'udipper' },
  { id: 'epsumi', name: 'Epsilon UMi', ra: 16.766, dec: 82.04, mag: 4.2, g: 'udipper' },
  { id: 'zetumi', name: 'Zeta UMi', ra: 15.734, dec: 77.79, mag: 4.3, g: 'udipper' },
  { id: 'etaumi', name: 'Eta UMi', ra: 16.292, dec: 75.76, mag: 4.9, g: 'udipper' },
  { id: 'kochab', name: 'Kochab', ra: 14.845, dec: 74.16, mag: 2.1, g: 'udipper' },
  { id: 'pherkad', name: 'Pherkad', ra: 15.345, dec: 71.83, mag: 3.0, g: 'udipper' },
  { id: 'caph', name: 'Caph', ra: 0.153, dec: 59.15, mag: 2.3, g: 'cas' },
  { id: 'schedar', name: 'Schedar', ra: 0.675, dec: 56.54, mag: 2.2, g: 'cas' },
  { id: 'gamcas', name: 'Gamma Cas', ra: 0.945, dec: 60.72, mag: 2.2, g: 'cas' },
  { id: 'ruchbah', name: 'Ruchbah', ra: 1.43, dec: 60.24, mag: 2.7, g: 'cas' },
  { id: 'segin', name: 'Segin', ra: 1.907, dec: 63.67, mag: 3.4, g: 'cas' },
  { id: 'capella', name: 'Capella', ra: 5.278, dec: 46.0, mag: 0.1, g: 'bright' },
  { id: 'vega', name: 'Vega', ra: 18.616, dec: 38.78, mag: 0.0, g: 'bright' },
  { id: 'deneb', name: 'Deneb', ra: 20.69, dec: 45.28, mag: 1.3, g: 'bright' },
  { id: 'mirfak', name: 'Mirfak', ra: 3.405, dec: 49.86, mag: 1.8, g: 'bright' },
];

const SOUTH_STARS: Star[] = [
  { id: 'acrux', name: 'Acrux', ra: 12.443, dec: -63.1, mag: 0.8, g: 'crux' },
  { id: 'gacrux', name: 'Gacrux', ra: 12.519, dec: -57.11, mag: 1.6, g: 'crux' },
  { id: 'mimosa', name: 'Mimosa', ra: 12.795, dec: -59.69, mag: 1.3, g: 'crux' },
  { id: 'deltacru', name: 'Delta Crucis', ra: 12.252, dec: -58.75, mag: 2.8, g: 'crux' },
  { id: 'epscru', name: 'Epsilon Crucis', ra: 12.356, dec: -60.4, mag: 3.6, g: 'crux' },
  { id: 'alphacen', name: 'Alpha Centauri', ra: 14.66, dec: -60.83, mag: -0.1, g: 'cen' },
  { id: 'hadar', name: 'Hadar (Beta Cen)', ra: 14.064, dec: -60.37, mag: 0.6, g: 'cen' },
  { id: 'avior', name: 'Avior', ra: 8.375, dec: -59.51, mag: 1.9, g: 'false' },
  { id: 'aspidiske', name: 'Aspidiske', ra: 9.285, dec: -59.28, mag: 2.2, g: 'false' },
  { id: 'deltavel', name: 'Delta Velorum', ra: 8.745, dec: -54.71, mag: 2.0, g: 'false' },
  { id: 'kappavel', name: 'Kappa Velorum', ra: 9.368, dec: -55.01, mag: 2.5, g: 'false' },
  { id: 'canopus', name: 'Canopus', ra: 6.399, dec: -52.7, mag: -0.7, g: 'bright' },
  { id: 'achernar', name: 'Achernar', ra: 1.629, dec: -57.24, mag: 0.5, g: 'bright' },
  { id: 'sigoct', name: 'Sigma Octantis', ra: 21.146, dec: -88.96, mag: 5.4, g: 'bg' },
];

export const LINES_N: [string, string][] = [
  ['dubhe', 'merak'],
  ['merak', 'phecda'],
  ['phecda', 'megrez'],
  ['megrez', 'dubhe'],
  ['megrez', 'alioth'],
  ['alioth', 'mizar'],
  ['mizar', 'alkaid'],
  ['polaris', 'yildun'],
  ['yildun', 'epsumi'],
  ['epsumi', 'zetumi'],
  ['zetumi', 'kochab'],
  ['kochab', 'pherkad'],
  ['pherkad', 'etaumi'],
  ['etaumi', 'zetumi'],
  ['caph', 'schedar'],
  ['schedar', 'gamcas'],
  ['gamcas', 'ruchbah'],
  ['ruchbah', 'segin'],
];
export const LINES_S: [string, string][] = [
  ['gacrux', 'acrux'],
  ['deltacru', 'mimosa'],
];

/* ------------------------------------------------------------------ sim */
export type Canopy = { x: number; y: number; r: number };
export type Cloud = { x: number; y: number; r: number; vx: number };

export type Held =
  | { kind: 'stone'; p: Pt }
  | { kind: 'line'; from: 0 | 1; p: Pt }
  | { kind: 'arrow' }
  | { kind: 'ruler' }
  | { kind: 'flag' }
  | { kind: 'ring'; last: number }
  | null;

export type Sim = {
  v: SkyVariant | undefined;
  south: boolean;
  lat: number;
  guides: boolean;
  maxMistakes: number;
  parts: SkyPart[];
  partIdx: number;
  stage: Stage;
  t: number;
  mistakes: number;
  ev: Ev[];
  held: Held;
  /* shadow stick */
  R: number;
  dec: number;
  hour: number;
  hourTarget: number;
  L: number;
  stick: Pt | null;
  stones: Pt[];
  lineDone: boolean;
  arrowC: Pt;
  arrow: number;
  canopies: Canopy[];
  shadowDone: boolean;
  /* night sky */
  stars: Star[];
  pos: Record<string, Pt>;
  vis: Record<string, boolean>;
  lst: number;
  poleX: number;
  poleY: number;
  k: number;
  selected: string[];
  method: 'dipper' | 'cas' | 'crux' | null;
  ruler: number;
  rulerSet: boolean;
  poleMark: Pt | null;
  flagX: number;
  flagSet: boolean;
  starsDone: boolean;
  clouds: Cloud[];
  /** extra skyline height (units) from a ridge */
  hill: number;
  /* sun */
  rounds: SunRound[];
  round: number;
  sunR: number;
  ring: number;
  sunDone: boolean[];
  /** brief success flash 0..1 */
  flash: number;
  /** seconds left showing a solved step before moving on */
  reveal: number;
  afterReveal: 'part' | 'round' | null;
};

let seed = 1;
const rnd = () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};
export const norm360 = (a: number) => ((a % 360) + 360) % 360;
export const angDiff = (a: number, b: number) => {
  const d = norm360(a - b);
  return d > 180 ? d - 360 : d;
};
/** screen angle (deg clockwise from up) to a unit vector */
export const dirVec = (deg: number): Pt => ({ x: Math.sin(deg * D2R), y: -Math.cos(deg * D2R) });
export const vecAng = (dx: number, dy: number) => norm360(Math.atan2(dx, -dy) / D2R);
const COMPASS = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'];
export const compassName = (az: number) => COMPASS[Math.round(norm360(az) / 45) % 8];

/** sun altitude/azimuth (degrees; azimuth clockwise from true north) */
export function sunAt(latSigned: number, dec: number, hour: number) {
  const H = (hour - 12) * 15 * D2R;
  const p = latSigned * D2R;
  const d = dec * D2R;
  const alt = Math.asin(Math.sin(p) * Math.sin(d) + Math.cos(p) * Math.cos(d) * Math.cos(H));
  const az = Math.atan2(-Math.cos(d) * Math.sin(H), Math.sin(d) * Math.cos(p) - Math.cos(d) * Math.cos(H) * Math.sin(p));
  return { alt: alt / D2R, az: norm360(az / D2R) };
}

/** sun position for a round ('rise'/'set' use the sunrise azimuth formula) */
export function roundSun(s: Sim, r: SunRound) {
  const latS = s.south ? -s.lat : s.lat;
  if (r.when === 'rise' || r.when === 'set') {
    const c = Math.max(-1, Math.min(1, Math.sin(r.dec * D2R) / Math.cos(s.lat * D2R)));
    const az = Math.acos(c) / D2R;
    return { alt: 0, az: r.when === 'rise' ? az : 360 - az };
  }
  return sunAt(latS, r.dec, r.when);
}

const CANOPIES: Canopy[] = [
  { x: 30, y: 400, r: 62 },
  { x: 378, y: 470, r: 66 },
  { x: 50, y: 110, r: 80 },
  { x: 350, y: 120, r: 78 },
  { x: 205, y: 18, r: 64 },
  { x: 380, y: 300, r: 48 },
];

export function inCanopy(s: Sim, p: Pt) {
  return s.canopies.some((c) => dist(p, c) < c.r);
}

/** world (east, north) metres-ish to screen offset using the scene rotation R */
function toScreen(s: Sim, e: number, n: number): Pt {
  const r = s.R * D2R;
  return { x: e * Math.cos(r) + n * Math.sin(r), y: e * Math.sin(r) - n * Math.cos(r) };
}

/** shadow tip offset (screen) from the stick base at a given solar hour, or null if the sun is down */
export function shadowOffset(s: Sim, hour: number): Pt | null {
  const sun = sunAt(s.south ? -s.lat : s.lat, s.dec, hour);
  if (sun.alt < 3) return null;
  const len = s.L / Math.tan(sun.alt * D2R);
  return toScreen(s, -Math.sin(sun.az * D2R) * len, -Math.cos(sun.az * D2R) * len);
}
export function tipAt(s: Sim, hour: number): Pt | null {
  if (!s.stick) return null;
  const o = shadowOffset(s, hour);
  return o ? { x: s.stick.x + o.x, y: s.stick.y + o.y } : null;
}
/** screen direction toward the sun (deg) */
export function sunScreenAng(s: Sim) {
  const sun = sunAt(s.south ? -s.lat : s.lat, s.dec, s.hour);
  return norm360(sun.az + s.R);
}

export function freshSim(v: SkyVariant | undefined): Sim {
  seed = 1 + Math.floor(Math.random() * 100000);
  const south = !!v?.south;
  const lat = v?.lat ?? 40;
  const dec = v?.dec ?? 0;
  const startHour = v?.startHour ?? 10;
  const sun0 = sunAt(south ? -lat : lat, dec, startHour);
  const len1 = 1 / Math.tan(sun0.alt * D2R);
  const shadowAz = norm360(sun0.az + 180);
  const R = norm360(-shadowAz + (rnd() * 50 - 25));
  const k = lat > 50 ? 4.4 : 5.4;
  const stars = [...(south ? SOUTH_STARS : NORTH_STARS)];
  // faint background stars (deterministic per run)
  for (let i = 0; i < 120; i++) {
    const d = 32 + Math.pow(rnd(), 0.8) * 57;
    stars.push({ id: `bg${i}`, name: '', ra: rnd() * 24, dec: south ? -d : d, mag: 3.9 + rnd() * 1.7, g: 'bg' });
  }
  const parts = v?.parts ?? ['shadow', 'stars', 'sun'];
  const s: Sim = {
    v,
    south,
    lat,
    guides: !v?.noGuides,
    maxMistakes: v?.maxMistakes ?? 5,
    parts,
    partIdx: 0,
    stage: PART_STAGES[parts[0]][0],
    t: 0,
    mistakes: 0,
    ev: [],
    held: null,
    R,
    dec,
    hour: startHour,
    hourTarget: startHour,
    L: 200 / len1,
    stick: null,
    stones: [],
    lineDone: false,
    arrowC: { x: 200, y: 300 },
    arrow: 0,
    canopies: CANOPIES,
    shadowDone: false,
    stars,
    pos: {},
    vis: {},
    lst: v?.lst ?? (south ? 10 + rnd() * 5 : 9 + rnd() * 6),
    poleX: 200 + (rnd() * 90 - 45),
    poleY: HORIZON_Y - lat * k,
    k,
    selected: [],
    method: null,
    ruler: 0,
    rulerSet: false,
    poleMark: null,
    flagX: 60 + rnd() * 40,
    flagSet: false,
    starsDone: false,
    clouds: [],
    hill: (v?.hills ?? 0) * k,
    rounds: v?.sunRounds ?? (south
      ? [
          { when: 12, dec: 0, label: 'Mar 20 · solar noon · 34°S' },
          { when: 'set', dec: 0, label: 'Mar 20 · sunset · 34°S' },
        ]
      : [
          { when: 12, dec: 0, label: 'Mar 20 · solar noon · 40°N' },
          { when: 16.5, dec: 0, label: 'Mar 20 · 4:30 pm solar · 40°N' },
        ]),
    round: 0,
    sunR: 0,
    ring: 0,
    sunDone: [],
    flash: 0,
    reveal: 0,
    afterReveal: null,
  };
  // keep the stars you need on screen: re-roll the hour and pan until they fit
  const need = south ? ['acrux', 'gacrux'] : ['dubhe', 'merak', 'gamcas', 'polaris'];
  const inView = (id: string) => {
    const q = s.pos[id];
    return q.x > 26 && q.x < VBW - 26 && q.y > 50 && (q.y < HORIZON_Y - 40 || !s.vis[id]);
  };
  for (let i = 0; i < 40; i++) {
    starPositions(s);
    if (need.every(inView)) break;
    if (v?.lst === undefined) s.lst = south ? 10 + rnd() * 5 : 9 + rnd() * 6;
    s.poleX = 200 + (rnd() * 90 - 45);
  }
  s.flagX = s.poleX > 200 ? 50 + rnd() * 40 : VBW - 50 - rnd() * 40;
  starPositions(s);
  if (v?.clouds) {
    const anchor = ['alioth', 'dubhe', 'schedar'].map((id) => s.pos[id]).filter(Boolean);
    s.clouds = [
      { x: anchor[0].x, y: anchor[0].y, r: 52, vx: 7 },
      { x: anchor[1].x - 20, y: anchor[1].y + 10, r: 44, vx: 7 },
      { x: anchor[2].x + 60, y: anchor[2].y - 10, r: 50, vx: 7 },
      { x: -120, y: 260, r: 60, vx: 7 },
    ];
    starPositions(s);
  }
  initRound(s);
  return s;
}

function initRound(s: Sim) {
  s.sunR = rnd() * 360;
  s.ring = norm360(s.sunR + 70 + rnd() * 220);
}

/* ------------------------------------------------------------------ star field */
/** skyline height (units above the horizon line) at x: spruce tips, plus a ridge in some variants */
export function treeAt(x: number, hill = 0) {
  return 14 + 11 * Math.abs(Math.sin(x * 0.071)) + 9 * Math.abs(Math.sin(x * 0.023 + 1.3)) + hill * (0.8 + 0.2 * Math.sin(x * 0.017 + 0.4));
}

export function starPositions(s: Sim) {
  for (const st of s.stars) {
    const H = (s.lst - st.ra) * 15 * D2R;
    const r = (90 - Math.abs(st.dec)) * s.k;
    const x = s.south ? s.poleX + r * Math.sin(H) : s.poleX - r * Math.sin(H);
    const y = s.poleY - r * Math.cos(H);
    const p = s.pos[st.id];
    if (p) {
      p.x = x;
      p.y = y;
    } else s.pos[st.id] = { x, y };
    let vis = y < HORIZON_Y - treeAt(x, s.hill) - 3;
    if (vis) for (const c of s.clouds) if (dist({ x, y }, c) < c.r) vis = false;
    s.vis[st.id] = vis;
  }
}


/** the ruler: base star and unit gap (screen) for the current method */
export function rulerGeom(s: Sim) {
  if (s.method === 'dipper') {
    const a = s.pos.merak;
    const b = s.pos.dubhe;
    const gap = dist(a, b);
    return { base: b, u: { x: (b.x - a.x) / gap, y: (b.y - a.y) / gap }, gap, target: s.pos.polaris, mult: 5.3 };
  }
  if (s.method === 'crux') {
    const a = s.pos.gacrux;
    const b = s.pos.acrux;
    const gap = dist(a, b);
    return { base: b, u: { x: (b.x - a.x) / gap, y: (b.y - a.y) / gap }, gap, target: { x: s.poleX, y: s.poleY }, mult: 4.5 };
  }
  return null;
}

/** north (or south) point target x on the horizon */
export function horizonTarget(s: Sim) {
  return s.south ? s.poleX : s.pos.polaris.x;
}

/* ------------------------------------------------------------------ helpers */
function emit(s: Sim, e: Ev) {
  s.ev.push(e);
}
function mistake(s: Sim, text: string) {
  s.mistakes++;
  emit(s, { type: 'mistake', text });
  if (s.mistakes > s.maxMistakes) emit(s, { type: 'fail', text: `Too many wrong calls. ${text}` });
}
function setStage(s: Sim, st: Stage) {
  s.stage = st;
  emit(s, { type: 'advance', stage: st });
}
function nextPart(s: Sim) {
  s.reveal = 1.8;
  s.afterReveal = 'part';
  s.flash = 1;
}
function doNextPart(s: Sim) {
  s.partIdx++;
  s.flash = 1;
  if (s.partIdx >= s.parts.length) {
    setStage(s, 'won');
    return;
  }
  setStage(s, PART_STAGES[s.parts[s.partIdx]][0]);
}

export const part = (s: Sim): SkyPart => s.parts[Math.min(s.partIdx, s.parts.length - 1)];
export const waiting = (s: Sim) => Math.abs(s.hourTarget - s.hour) > 1e-4;

/* ------------------------------------------------------------------ buttons */
export function canWait(s: Sim) {
  return (s.stage === 'wait' || s.stage === 'mark2') && !waiting(s) && s.hour < s.hourTarget + 1e-6 && s.hourTarget - (s.v?.startHour ?? 10) < 1.5;
}
export function doWait(s: Sim) {
  if (s.stage === 'mark1' || s.stage === 'place') {
    emit(s, { type: 'info', text: 'Mark the first shadow tip before you wait' });
    return;
  }
  if (!canWait(s)) return;
  s.hourTarget += 0.25;
  emit(s, { type: 'sfx', name: 'ratchet', vol: 0.5 });
}

export function lockLabel(s: Sim): string | null {
  if (s.stage === 'arrow') return 'Lock north';
  if (s.stage === 'horizon') return s.south ? 'Lock south' : 'Lock north';
  if (s.stage === 'sun') return 'Lock directions';
  return null;
}

export function doLock(s: Sim) {
  if (s.reveal > 0) return;
  if (s.stage === 'arrow') return lockArrow(s);
  if (s.stage === 'horizon') return lockHorizon(s);
  if (s.stage === 'sun') return lockSun(s);
}

function lockArrow(s: Sim) {
  const [a, b] = s.stones;
  const north = vecAng(b.y - a.y, -(b.x - a.x));
  const err = Math.abs(angDiff(s.arrow, north));
  if (err <= ARROW_TOL) {
    emit(s, { type: 'good', text: 'North! First mark west, second east, face square to the line' });
    emit(s, { type: 'sfx', name: 'correct' });
    s.shadowDone = true;
    nextPart(s);
    return;
  }
  const west = vecAng(a.x - b.x, a.y - b.y);
  if (err >= 160) mistake(s, 'That is south. Stand with the first mark on your LEFT: you face north');
  else if (Math.abs(angDiff(s.arrow, west)) <= 25) mistake(s, 'That points west: the FIRST mark is always west');
  else if (Math.abs(err - 90) <= 25) mistake(s, 'That runs along the line (east-west). North is square to it');
  else mistake(s, 'Not quite. North is at right angles to the line, first mark on your left');
}

function lockHorizon(s: Sim) {
  const tx = horizonTarget(s);
  const tol = 4.5 * s.k;
  if (Math.abs(s.flagX - tx) <= tol) {
    s.flagX = tx;
    s.flagSet = true;
    s.starsDone = true;
    emit(s, { type: 'good', text: s.south ? 'South! Straight below the pole point' : 'North! Straight below Polaris' });
    emit(s, { type: 'sfx', name: 'correct' });
    nextPart(s);
    return;
  }
  mistake(s, s.south ? 'South is straight DOWN from the pole point to the horizon' : 'North is straight DOWN from Polaris to the horizon');
}

function lockSun(s: Sim) {
  const r = s.rounds[s.round];
  const sun = roundSun(s, r);
  const err = angDiff(s.ring, s.sunR);
  if (Math.abs(err) <= SUN_TOL) {
    s.sunDone.push(true);
    emit(s, { type: 'good', text: `Right: the sun is ${compassName(sun.az)} (${Math.round(sun.az)}°)` });
    emit(s, { type: 'sfx', name: 'correct' });
    s.ring = s.sunR;
    if (s.round + 1 >= s.rounds.length) {
      nextPart(s);
      return;
    }
    s.reveal = 1.6;
    s.afterReveal = 'round';
    s.flash = 1;
    return;
  }
  // where the player's ring says the sun is
  const said = norm360(sun.az + s.sunR - s.ring);
  const saidName = compassName(said);
  let why: string;
  const hemiN = !s.south;
  if (r.when === 'rise' || r.when === 'set') {
    if (Math.abs(r.dec) > 5) {
      const side = (r.dec > 0) === hemiN ? (hemiN ? 'north' : 'south') : hemiN ? 'south' : 'north';
      why = `You put the sun ${saidName}. In this season it ${r.when === 'rise' ? 'rises' : 'sets'} ${side} of ${r.when === 'rise' ? 'east' : 'west'}`;
    } else why = `You put the sun ${saidName}. Near the equinox it ${r.when === 'rise' ? 'rises due east' : 'sets due west'}`;
  } else if (r.when === 12) {
    why = `You put the sun ${saidName}. At solar noon it is due ${hemiN ? 'SOUTH' : 'NORTH'} here`;
  } else {
    why = `You put the sun ${saidName}. ${r.when > 12 ? 'Afternoon sun is past south, swinging west' : 'Morning sun is between east and south'}`;
    if (s.south) why = `You put the sun ${saidName}. ${r.when > 12 ? 'Afternoon sun swings from north to west' : 'Morning sun is between east and north'}`;
  }
  mistake(s, why);
}

/* ------------------------------------------------------------------ pointer input */
export function down(s: Sim, p: Pt): boolean {
  if (waiting(s) || s.reveal > 0) return false;
  switch (s.stage) {
    case 'place':
      placeStick(s, p);
      return false;
    case 'mark1':
    case 'mark2':
      s.held = { kind: 'stone', p: { ...p } };
      emit(s, { type: 'sfx', name: 'pickup', vol: 0.6 });
      return true;
    case 'wait':
      emit(s, { type: 'info', text: 'Tap "Wait 15 min" and watch the shadow creep' });
      return false;
    case 'line': {
      const i = s.stones.findIndex((st) => dist(st, p) < 30);
      if (i < 0) {
        emit(s, { type: 'info', text: 'Start on a stone, drag to the other one' });
        return false;
      }
      s.held = { kind: 'line', from: i as 0 | 1, p: { ...p } };
      return true;
    }
    case 'arrow':
      s.held = { kind: 'arrow' };
      aimArrow(s, p);
      return true;
    case 'pointers':
    case 'polaris':
      tapStar(s, p);
      return false;
    case 'extend':
      s.held = { kind: 'ruler' };
      moveRuler(s, p);
      return true;
    case 'horizon':
      s.held = { kind: 'flag' };
      s.flagX = Math.max(10, Math.min(VBW - 10, p.x));
      return true;
    case 'sun': {
      if (dist(p, SUN_C) > RING_R + 70) return false;
      s.held = { kind: 'ring', last: vecAng(p.x - SUN_C.x, p.y - SUN_C.y) };
      return true;
    }
  }
  return false;
}

export function move(s: Sim, p: Pt) {
  const h = s.held;
  if (!h) return;
  if (h.kind === 'stone' || h.kind === 'line') {
    h.p.x = p.x;
    h.p.y = p.y;
  } else if (h.kind === 'arrow') aimArrow(s, p);
  else if (h.kind === 'ruler') moveRuler(s, p);
  else if (h.kind === 'flag') s.flagX = Math.max(10, Math.min(VBW - 10, p.x));
  else if (h.kind === 'ring') {
    if (dist(p, SUN_C) < 18) return;
    const a = vecAng(p.x - SUN_C.x, p.y - SUN_C.y);
    s.ring = norm360(s.ring + angDiff(a, h.last));
    h.last = a;
  }
}

export function up(s: Sim) {
  const h = s.held;
  s.held = null;
  if (!h) return;
  if (h.kind === 'stone') dropStone(s, h.p);
  else if (h.kind === 'line') {
    const other = s.stones[1 - h.from];
    if (dist(h.p, other) < 32) {
      s.lineDone = true;
      s.arrowC = { x: (s.stones[0].x + s.stones[1].x) / 2, y: (s.stones[0].y + s.stones[1].y) / 2 };
      const a = s.stones[0];
      const b = s.stones[1];
      const north = vecAng(b.y - a.y, -(b.x - a.x));
      s.arrow = norm360(north + 90 + rnd() * 150);
      emit(s, { type: 'sfx', name: 'step' });
      emit(s, { type: 'good', text: 'East-west line scratched in' });
      setStage(s, 'arrow');
    } else emit(s, { type: 'info', text: 'Drag all the way to the other stone' });
  } else if (h.kind === 'ruler') releaseRuler(s);
  else if (h.kind === 'ring') emit(s, { type: 'sfx', name: 'tap', vol: 0.4 });
}

function placeStick(s: Sim, p: Pt) {
  if (inCanopy(s, p)) {
    mistake(s, 'Tree shade: no shadow to read. Use open, sunlit ground');
    return;
  }
  if (p.x < 40 || p.x > VBW - 40 || p.y > VBH - 30) return;
  const o = shadowOffset(s, s.hour);
  if (!o) return;
  const tip = { x: p.x + o.x, y: p.y + o.y };
  const tip2 = { x: p.x + o.x * 1.05, y: p.y + o.y * 1.05 };
  if (tip.x < 14 || tip.x > VBW - 14 || tip.y < 14 || tip.y > VBH - 14) {
    emit(s, { type: 'info', text: 'Leave room for the shadow to fall on open ground' });
    return;
  }
  if (inCanopy(s, tip) || inCanopy(s, tip2)) {
    mistake(s, 'The shadow tip would land in tree shade, invisible. Move into the open');
    return;
  }
  s.stick = { ...p };
  emit(s, { type: 'sfx', name: 'thud' });
  setStage(s, 'mark1');
}

function dropStone(s: Sim, p: Pt) {
  const tip = tipAt(s, s.hour);
  if (!tip || !s.stick) return;
  const d = dist(p, tip);
  if (d <= SNAP) {
    if (s.stage === 'mark2' && dist(tip, s.stones[0]) < 14) {
      emit(s, { type: 'info', text: 'Too close to the first stone to read a line. Wait longer' });
      return;
    }
    s.stones.push({ ...tip });
    emit(s, { type: 'sfx', name: 'drop' });
    if (s.stage === 'mark1') {
      emit(s, { type: 'good', text: 'First tip marked' });
      setStage(s, 'wait');
    } else {
      emit(s, { type: 'good', text: 'Second tip marked' });
      setStage(s, 'line');
    }
    return;
  }
  if (s.stage === 'mark2' && dist(p, s.stones[0]) < 16) {
    emit(s, { type: 'info', text: 'That is the old tip. Mark where the shadow ends NOW' });
    return;
  }
  if (dist(p, s.stick) < 24) mistake(s, 'That is the stick. Mark the TIP of the shadow');
  else mistake(s, 'Mark the very tip of the shadow, where the dark line ends');
}

function aimArrow(s: Sim, p: Pt) {
  if (dist(p, s.arrowC) < 10) return;
  s.arrow = vecAng(p.x - s.arrowC.x, p.y - s.arrowC.y);
}

function tapStar(s: Sim, p: Pt) {
  // nearest visible named star, brighter stars win ties
  let best: Star | null = null;
  let bestD = 1e9;
  for (const st of s.stars) {
    if (st.g === 'bg' || !s.vis[st.id]) continue;
    const d = dist(p, s.pos[st.id]) - (3 - st.mag) * 1.5;
    if (d < bestD) {
      bestD = d;
      best = st;
    }
  }
  if (!best || dist(p, s.pos[best.id]) > 24) {
    // a tap on a star hidden by cloud
    for (const st of s.stars) {
      if (st.g !== 'bg' && !s.vis[st.id] && dist(p, s.pos[st.id]) < 20 && s.pos[st.id].y < HORIZON_Y - treeAt(s.pos[st.id].x, s.hill)) {
        emit(s, { type: 'info', text: 'Behind cloud. Wait for a gap or use another constellation' });
        return;
      }
    }
    return;
  }
  const id = best.id;
  emit(s, { type: 'sfx', name: 'tap', vol: 0.6 });
  if (s.stage === 'pointers') return tapPointer(s, best);
  // polaris stage
  if (id === 'polaris') {
    s.selected.push('polaris');
    emit(s, { type: 'good', text: 'Polaris: it barely moves while the sky turns' });
    emit(s, { type: 'sfx', name: 'correct' });
    setStage(s, 'horizon');
    return;
  }
  if (id === 'kochab') mistake(s, 'Kochab, in the Little Dipper bowl. Polaris is the handle tip, alone');
  else if (best.g === 'bright') mistake(s, `${best.name} is brighter than Polaris. The North Star is only medium-bright`);
  else if (s.method === 'dipper') mistake(s, `Not Polaris. Follow the pointer line about 5 gaps out`);
  else mistake(s, 'Not Polaris. It sits about halfway between the W and the Dipper, alone');
}

function tapPointer(s: Sim, st: Star) {
  const id = st.id;
  if (s.south) {
    if (id === 'acrux' || id === 'gacrux') {
      if (!s.selected.includes(id)) s.selected.push(id);
      if (s.selected.includes('acrux') && s.selected.includes('gacrux')) {
        s.method = 'crux';
        emit(s, { type: 'good', text: 'Long axis of the Southern Cross found' });
        setStage(s, 'extend');
      } else emit(s, { type: 'info', text: id === 'acrux' ? 'Acrux, the foot. Now the top star' : 'Gacrux, the top. Now the foot star' });
      return;
    }
    if (id === 'mimosa' || id === 'deltacru' || id === 'epscru') mistake(s, 'That is the short crossbar. Use the LONG axis: top star and foot star');
    else if (st.g === 'cen') {
      if (!s.selected.includes(id)) s.selected.push(id);
      emit(s, { type: 'info', text: 'A Pointer: they mark the REAL cross, just beside them' });
    } else if (st.g === 'false') mistake(s, 'The False Cross: bigger, dimmer, no pointer stars beside it');
    else mistake(s, `${st.name}: bright, but not in the Southern Cross`);
    return;
  }
  if (id === 'dubhe' || id === 'merak') {
    if (!s.selected.includes(id)) s.selected.push(id);
    if (s.selected.includes('dubhe') && s.selected.includes('merak')) {
      s.method = 'dipper';
      emit(s, { type: 'good', text: 'Pointer stars locked: Merak to Dubhe' });
      setStage(s, 'extend');
    } else emit(s, { type: 'info', text: 'One pointer. Now the other bowl-edge star' });
    return;
  }
  if (id === 'gamcas') {
    s.selected.push(id);
    s.method = 'cas';
    emit(s, { type: 'good', text: 'Middle of the W. Polaris lies where its point aims' });
    setStage(s, 'polaris');
    return;
  }
  if (st.g === 'dipper') mistake(s, 'In the Dipper, but not a pointer. Use the two bowl stars opposite the handle');
  else if (st.g === 'cas') mistake(s, 'Cassiopeia, yes. Use the MIDDLE star of the W');
  else if (id === 'polaris') emit(s, { type: 'info', text: 'Prove it first: find it from the Dipper pointers or the W' });
  else if (st.g === 'bright') mistake(s, `${st.name} is just a bright star. Find the Dipper (7 stars, a pan) or the W`);
  else mistake(s, 'Not a pointer. Find the Big Dipper bowl or Cassiopeia first');
}

function moveRuler(s: Sim, p: Pt) {
  const g = rulerGeom(s);
  if (!g) return;
  const along = (p.x - g.base.x) * g.u.x + (p.y - g.base.y) * g.u.y;
  s.ruler = Math.max(0, Math.min(g.gap * 8, along));
}

function releaseRuler(s: Sim) {
  const g = rulerGeom(s);
  if (!g) return;
  const mult = s.ruler / g.gap;
  const end = { x: g.base.x + g.u.x * s.ruler, y: g.base.y + g.u.y * s.ruler };
  if (dist(end, g.target) <= g.gap * 1.1) {
    s.rulerSet = true;
    emit(s, { type: 'sfx', name: 'correct' });
    if (s.method === 'crux') {
      s.poleMark = { ...g.target };
      emit(s, { type: 'good', text: 'About 4.5 cross-lengths: the south celestial pole' });
      setStage(s, 'horizon');
    } else {
      emit(s, { type: 'good', text: 'About 5 gaps out. Now tap Polaris' });
      setStage(s, 'polaris');
    }
    return;
  }
  const want = s.method === 'crux' ? 'about 4.5 lengths of the cross' : 'about 5 pointer gaps';
  if (mult < g.mult) mistake(s, `Too short (${mult.toFixed(1)}x). Go ${want}`);
  else mistake(s, `Too far (${mult.toFixed(1)}x). Go ${want}`);
  s.ruler = 0;
}

/* ------------------------------------------------------------------ tick */
export function tickSim(s: Sim, dt: number, playing: boolean) {
  s.t += dt;
  s.flash = Math.max(0, s.flash - dt * 1.2);
  if (!playing) return;
  if (s.reveal > 0) {
    s.reveal -= dt;
    if (s.reveal <= 0) {
      s.reveal = 0;
      const a = s.afterReveal;
      s.afterReveal = null;
      if (a === 'part') doNextPart(s);
      else if (a === 'round') {
        s.round++;
        initRound(s);
        emit(s, { type: 'advance', stage: 'sun' });
      }
    }
  }
  // shadow clock
  if (waiting(s)) {
    const step = Math.min(Math.abs(s.hourTarget - s.hour), (0.25 / 1.4) * dt);
    s.hour += Math.sign(s.hourTarget - s.hour) * step;
    if (!waiting(s)) {
      s.hour = s.hourTarget;
      if (s.stage === 'wait') {
        setStage(s, 'mark2');
        emit(s, { type: 'info', text: 'The shadow moved. Mark the new tip' });
      }
    }
  }
  // the sky turns
  if (part(s) === 'stars') {
    s.lst += dt * 0.035;
    for (const c of s.clouds) {
      c.x += c.vx * dt;
      if (c.x - c.r > VBW + 40) c.x = -c.r - 40;
    }
    starPositions(s);
  }
}

export const STAGE_COPY: Record<Stage, { title: string; hint: string }> = {
  place: { title: 'Shadow stick', hint: 'Tap open, sunlit ground to push the stick in' },
  mark1: { title: 'Mark the tip', hint: 'Drag a stone onto the tip of the shadow' },
  wait: { title: 'Wait', hint: 'Tap "Wait 15 min" and watch the shadow creep' },
  mark2: { title: 'Mark again', hint: 'Stone on the NEW tip (wait longer for a clearer line)' },
  line: { title: 'Scratch the line', hint: 'Drag from one stone to the other' },
  arrow: { title: 'Find north', hint: 'Drag to aim the arrow north, then lock it' },
  pointers: { title: 'Find the pointers', hint: 'Tap the Big Dipper pointer stars, or the middle of the W' },
  extend: { title: 'Measure out', hint: 'Drag along the pointer line about 5 gaps' },
  polaris: { title: 'Tap Polaris', hint: 'Medium-bright, alone, the sky turns around it' },
  horizon: { title: 'Drop to the horizon', hint: 'Drag the flag to straight below the star, then lock' },
  sun: { title: 'Read the sun', hint: 'Spin the ring so N points true north, then lock' },
  won: { title: 'Oriented', hint: '' },
};

export function stageHint(s: Sim): { title: string; hint: string } {
  const c = STAGE_COPY[s.stage];
  if (s.south) {
    if (s.stage === 'pointers') return { title: 'Find the Cross', hint: 'Tap the top and foot stars of the Southern Cross' };
    if (s.stage === 'extend') return { title: 'Measure out', hint: 'Drag from the foot along the long axis ~4.5 lengths' };
    if (s.stage === 'horizon') return { title: 'Drop to the horizon', hint: 'Flag straight below the pole point = south. Lock it' };
    if (s.stage === 'sun') return { title: 'Read the sun', hint: 'Spin the ring so N points true north, then lock' };
  }
  if (s.stage === 'polaris' && s.method === 'cas') return { title: 'Tap Polaris', hint: 'Where the W points, halfway to the Dipper, alone' };
  return c;
}
