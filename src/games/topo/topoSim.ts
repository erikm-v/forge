/**
 * Map-reading game logic (pure, no React). Builds a task list from a generated topo map and grades the
 * player's taps, traces and readings against the real terrain.
 */
import { MAP_H, MAP_W, PRESETS } from './map/presets';
import { buildMap, dist, indexLabels, lineLength, mulberry32, nearestOnLine, pointAlong, profile, segDist, sliceLine, slopeAt, trailGrades, zAt, type Pt, type TopoMap } from './map/terrain';
import type { TopoVariant } from './variants';

export type TaskKind = 'summit' | 'highest' | 'saddle' | 'steep' | 'flow' | 'elevation' | 'measure' | 'profile' | 'cliff';

export type Ev =
  | { type: 'good'; text: string }
  | { type: 'bad'; text: string }
  | { type: 'info'; text: string }
  | { type: 'next' }
  | { type: 'won' };

export type Flash = { x: number; y: number; r: number; good: boolean; t0: number };

export type Sim = {
  m: TopoMap;
  t: number;
  tasks: TaskKind[];
  i: number;
  mistakes: number;
  ev: Ev[];
  flashes: Flash[];
  /** which target to reveal after a task is solved */
  reveal: { kind: TaskKind; t0: number } | null;
  // task data
  summit: Pt & { z: number };
  saddle: Pt & { z: number };
  steep: { trail: Pt[]; ok: Pt[]; max: number };
  flow: { line: Pt[]; down: boolean; at: Pt; ang: number }[];
  elev: { p: Pt; z: number; guess: number; step: number };
  measure: { line: Pt[]; total: number; traced: number; tracing: boolean; phase: 'trace' | 'read'; guess: number; step: number; unit: 'km' | 'mi'; true: number };
  prof: { p: Pt; q: Pt; cards: number[][]; correct: number; lo: number; hi: number; wrongPicked: number[] };
  cliff: Pt[] | null;
};

const fmt = (n: number) => Math.round(n).toLocaleString('en-US');

export function taskTitle(s: Sim, k: TaskKind): { short: string; title: string; hint: string } {
  const u = s.m.unit;
  switch (k) {
    case 'summit':
      return { short: 'Summit', title: `Tap the ${fmt(s.summit.z)} ${u} summit.`, hint: 'Summits are a ▲ with a spot height, inside the smallest closed ring.' };
    case 'highest':
      return { short: 'Highest point', title: 'Tap the highest summit.', hint: 'No spot heights here. Read the index numbers and count rings up.' };
    case 'saddle':
      return { short: 'Saddle', title: 'Tap the saddle between the two big summits.', hint: 'The low pass on the ridge: contours pinch into an hourglass.' };
    case 'steep':
      return { short: 'Steepest stretch', title: 'Tap the steepest part of the highlighted trail.', hint: 'Steep = contour lines crossing the trail closest together.' };
    case 'flow':
      return { short: 'Stream flow', title: 'Set every stream arrow downstream, then Check.', hint: 'Contour V\u2019s point upstream (uphill). Water flows the other way.' };
    case 'elevation':
      return { short: 'Elevation', title: `How high is X? Nearest ${s.elev.step} ${u}.`, hint: `Start at a labelled index line and count ${s.m.interval} ${u} per line.` };
    case 'measure':
      return s.measure.phase === 'trace'
        ? { short: 'Measure', title: 'Lay the string along the trail from A to B.', hint: 'Drag the red bead along every bend.' }
        : { short: 'Read the scale', title: `How long is the string? Nearest 0.1 ${s.measure.unit}.`, hint: 'Each row is one full scale-bar length.' };
    case 'profile':
      return { short: 'Profile', title: 'Tap the side view that matches P → Q.', hint: 'Walk the red line from P: up, down, where are the summits?' };
    case 'cliff':
      return { short: 'Cliff', title: 'Tap the cliff band.', hint: 'No symbol: find where many lines merge almost into one.' };
  }
}

export function freshSim(vr?: TopoVariant): Sim {
  const spec = PRESETS[vr?.map ?? 'GRANITE'];
  const m = buildMap(spec);
  const r = mulberry32(spec.seed * 7 + 3);
  const tasks: TaskKind[] = vr?.tasks ?? ['summit', 'saddle', 'flow', 'elevation', 'steep', 'measure', 'profile'];

  // highest summit
  const top = m.peaks.reduce((a, b) => (b.z > a.z ? b : a), m.peaks[0]);
  const saddle = m.saddle ?? { x: (m.peaks[0].x + m.peaks[1].x) / 2, y: (m.peaks[0].y + m.peaks[1].y) / 2, z: 0 };

  // steepest stretch of the main trail
  const trail = m.trails[0]?.pts ?? [];
  const grades = trailGrades(m, trail, 6);
  const gmax = Math.max(...grades.map((g) => g.grade));
  const ok = grades.filter((g) => g.grade >= gmax * 0.8).map((g) => g.p);

  // streams for the flow task: up to 3 of the longest
  const streams = m.streams.filter((st) => lineLength(st) > 40).sort((a, b) => lineLength(b) - lineLength(a)).slice(0, 3);
  const flow = streams.map((line, k) => {
    const L = lineLength(line);
    let at = pointAlong(line, L * (0.45 + 0.1 * k));
    for (const f of [0.35, 0.3, 0.6, 0.25, 0.7]) {
      if (at.x > 16 && at.x < MAP_W - 16 && at.y > 16 && at.y < MAP_H - 16) break;
      at = pointAlong(line, L * f);
    }
    const down = r() > 0.5;
    return { line, down, at: { x: at.x, y: at.y }, ang: at.ang };
  });
  if (flow.length && flow.every((f) => f.down)) flow[0].down = false;

  // spot to read an elevation: a readable slope, between two lines, away from labels and features
  const labels = indexLabels(m);
  const iv = m.interval;
  let elevP: Pt = { x: 180, y: 220 };
  for (let k = 0; k < 2000; k++) {
    const p = { x: 40 + r() * (MAP_W - 80), y: 40 + r() * (MAP_H - 100) };
    const sl = slopeAt(m, p.x, p.y);
    if (sl < 0.07 || sl > 0.28) continue;
    const z = zAt(m, p.x, p.y);
    const frac = (z / iv) % 1;
    if (frac < 0.38 || frac > 0.62) continue;
    if (m.peaks.some((pk) => dist(pk, p) < 30)) continue;
    if (labels.some((l) => dist(l, p) < 28)) continue;
    if (m.streams.some((st) => nearestOnLine(p, st).d < 12)) continue;
    if (m.trails.some((t) => nearestOnLine(p, t.pts).d < 8)) continue;
    if (m.lake && m.lake.some((q) => dist(q, p) < 18)) continue;
    // must not sit on an index line's neighbours only: need a non-index line either side within count of 1-4
    elevP = p;
    break;
  }
  const elevZ = zAt(m, elevP.x, elevP.y);
  const estep = iv / 2;
  // start the stepper on the nearest index value so the player has to count
  const elevStart = Math.round(elevZ / (iv * 5)) * iv * 5;

  // trail measurement A -> B: the bendy upper part of the trail, or all of it
  const mline = vr?.measureTrail !== undefined ? (m.trails[vr.measureTrail]?.pts ?? trail) : trail;
  const L = lineLength(mline);
  const s0 = vr?.measureAll ? 0 : Math.max(0, Math.min(L * 0.3, L - 180));
  const want = vr?.measureAll ? Math.min(L - 2, 330) : Math.min(L - 4 - s0, 175);
  const sub = sliceLine(mline, s0, s0 + want);
  const meters = want * m.spec.mPerU;
  const imperial = m.unit === 'ft';
  const trueD = imperial ? meters / 1609.34 : meters / 1000;

  // profile line: from low ground up over the main summit and a short way down the far side (asymmetric)
  const p1 = top;
  const lowDir = { x: m.w / 2 - p1.x, y: m.h - p1.y };
  const ll = Math.hypot(lowDir.x, lowDir.y) || 1;
  const P = { x: p1.x + (lowDir.x / ll) * 120, y: p1.y + (lowDir.y / ll) * 120 };
  const Q = { x: p1.x - (lowDir.x / ll) * 55, y: p1.y - (lowDir.y / ll) * 55 };
  const clampP = (p: Pt) => ({ x: Math.max(14, Math.min(MAP_W - 14, p.x)), y: Math.max(14, Math.min(MAP_H - 14, p.y)) });
  const PP = clampP(P);
  const QQ = clampP(Q);
  const good = profile(m, PP, QQ, 48);
  const rev = good.slice().reverse();
  // decoy: the same kind of line over the other summit
  const p0 = m.peaks.find((pk) => pk !== top) ?? top;
  const other = profile(m, clampP({ x: p0.x + (lowDir.x / ll) * 60, y: p0.y + (lowDir.y / ll) * 60 }), clampP({ x: p0.x - (lowDir.x / ll) * 110, y: p0.y - (lowDir.y / ll) * 110 }), 48);
  const order = [0, 1, 2].sort(() => r() - 0.5);
  const all = [good, rev, other];
  const cards = order.map((k) => all[k]);
  const correct = order.indexOf(0);
  const flat = cards.flat();

  return {
    m,
    t: 0,
    tasks,
    i: 0,
    mistakes: 0,
    ev: [],
    flashes: [],
    reveal: null,
    summit: { x: top.x, y: top.y, z: top.z },
    saddle,
    steep: { trail, ok, max: gmax },
    flow,
    elev: { p: elevP, z: elevZ, guess: elevStart, step: estep },
    measure: { line: sub, total: lineLength(sub), traced: 0, tracing: false, phase: 'trace', guess: 0.5, step: 0.1, unit: imperial ? 'mi' : 'km', true: trueD },
    prof: { p: PP, q: QQ, cards, correct, lo: Math.min(...flat), hi: Math.max(...flat), wrongPicked: [] },
    cliff: m.cliff,
  };
}

export const curTask = (s: Sim): TaskKind | null => s.tasks[s.i] ?? null;

function flash(s: Sim, p: Pt, good: boolean, r = 9) {
  s.flashes.push({ x: p.x, y: p.y, r, good, t0: s.t });
  if (s.flashes.length > 6) s.flashes.shift();
}

function wrong(s: Sim, text: string, p?: Pt) {
  s.mistakes++;
  if (p) flash(s, p, false);
  s.ev.push({ type: 'bad', text });
}

function solved(s: Sim, text: string, p?: Pt) {
  if (p) flash(s, p, true, 12);
  s.reveal = { kind: s.tasks[s.i], t0: s.t };
  s.ev.push({ type: 'good', text });
  s.i++;
  if (s.i >= s.tasks.length) s.ev.push({ type: 'won' });
  else s.ev.push({ type: 'next' });
}

const nearPeak = (s: Sim, p: Pt) => s.m.peaks.find((pk) => dist(pk, p) < 14);

/** a tap on the map (map units) */
export function tapMap(s: Sim, p: Pt) {
  const k = curTask(s);
  const u = s.m.unit;
  if (!k) return;
  if (k === 'summit' || k === 'highest') {
    const pk = s.m.peaks.find((q) => dist(q, p) < 14 || (k === 'summit' && p.x > q.x && p.x < q.x + 34 && Math.abs(p.y - q.y) < 8));
    if (pk && dist(pk, s.summit) < 1) return solved(s, `Summit: ${fmt(s.summit.z)} ${u}. Smallest closed ring.`, pk);
    if (pk) return wrong(s, k === 'highest' ? `That summit is lower (${fmt(pk.z)} ${u}). Count the rings.` : `That one is ${fmt(pk.z)} ${u}. Read the spot heights.`, p);
    return wrong(s, 'Summits sit inside the smallest closed ring.', p);
  }
  if (k === 'saddle') {
    if (dist(p, s.saddle) < 17) return solved(s, `Saddle at about ${fmt(s.saddle.z)} ${u}: lowest point between the summits.`, s.saddle);
    if (nearPeak(s, p)) return wrong(s, 'That\u2019s a summit (closed rings). A saddle is the dip between two.', p);
    return wrong(s, 'A saddle sits on the ridge between two summits.', p);
  }
  if (k === 'steep') {
    const on = nearestOnLine(p, s.steep.trail);
    if (on.d > 10) return wrong(s, 'Tap on the highlighted trail.', p);
    if (s.steep.ok.some((q) => dist(q, on.q) < 9)) return solved(s, 'Steepest: the lines crowd together there.', on.q);
    return wrong(s, 'Lines are wider apart there, so it\u2019s gentler.', on.q);
  }
  if (k === 'cliff' && s.cliff) {
    const sd = segDist(p, s.cliff[0], s.cliff[1]);
    if (sd.d < 11) return solved(s, 'Cliff: lines merge where the ground drops sheer.', sd.q);
    return wrong(s, 'Look for lines squeezed almost into one band.', p);
  }
  if (k === 'flow') {
    // tapping a stream arrow flips it
    for (const f of s.flow) {
      if (dist(f.at, p) < 13) {
        f.down = !f.down;
        s.ev.push({ type: 'info', text: '' });
        return;
      }
    }
  }
}

export function checkFlow(s: Sim) {
  const bad = s.flow.findIndex((f) => !f.down);
  if (bad >= 0) return wrong(s, `Stream ${bad + 1} is backwards. V\u2019s in the contours point upstream.`, s.flow[bad].at);
  solved(s, 'Right. Water runs downhill, away from the V tips.');
}

export function stepElev(s: Sim, d: number) {
  s.elev.guess = Math.max(0, s.elev.guess + d * s.elev.step);
}
export function checkElev(s: Sim) {
  const e = s.elev;
  const iv = s.m.interval;
  if (Math.abs(e.guess - e.z) <= iv * 0.6) return solved(s, `About ${fmt(e.z)} ${s.m.unit}. Good counting.`, e.p);
  const lo = Math.floor(e.z / iv) * iv;
  wrong(s, `X is between the ${fmt(lo)} and ${fmt(lo + iv)} lines.`, e.p);
}

// ---- trail measuring
export function traceStart(s: Sim, p: Pt) {
  const ms = s.measure;
  if (ms.phase !== 'trace') return false;
  const head = pointAlong(ms.line, ms.traced);
  if (dist(p, head) < 16) {
    ms.tracing = true;
    return true;
  }
  return false;
}
export function traceMove(s: Sim, p: Pt) {
  const ms = s.measure;
  if (!ms.tracing) return;
  // project the finger onto the trail just ahead of the string's head
  const win = sliceLine(ms.line, Math.max(0, ms.traced - 4), Math.min(ms.total, ms.traced + 26));
  const nr = nearestOnLine(p, win);
  if (nr.d > 14) {
    ms.tracing = false;
    s.ev.push({ type: 'bad', text: 'Keep the string on the trail\u2019s bends.' });
    return;
  }
  const along = Math.max(0, ms.traced - 4) + nr.along;
  if (along > ms.traced) ms.traced = Math.min(ms.total, along);
  if (ms.traced >= ms.total - 1.5) {
    ms.traced = ms.total;
    ms.tracing = false;
    ms.phase = 'read';
    ms.guess = ms.unit === 'km' ? 0.5 : 0.3;
    s.ev.push({ type: 'good', text: 'String laid. Now read it on the scale bar.' });
    s.ev.push({ type: 'next' });
  }
}
export function traceEnd(s: Sim) {
  s.measure.tracing = false;
}
export function stepDist(s: Sim, d: number) {
  s.measure.guess = Math.max(0, Math.round((s.measure.guess + d * s.measure.step) * 10) / 10);
}
export function checkDist(s: Sim) {
  const ms = s.measure;
  const err = Math.abs(ms.guess - ms.true) / ms.true;
  if (err <= 0.1) return solved(s, `Trail distance ≈ ${ms.true.toFixed(1)} ${ms.unit}. Within 10%.`);
  wrong(s, ms.guess < ms.true ? 'Too short. Count every full bar length of string.' : 'Too long. Line the string up from 0.');
}

export function pickProfile(s: Sim, k: number) {
  if (k === s.prof.correct) return solved(s, 'That\u2019s the ground from P to Q.');
  if (s.prof.wrongPicked.includes(k)) return;
  s.prof.wrongPicked.push(k);
  const kinds = ['', '', ''];
  void kinds;
  const c = s.prof.cards[k];
  const good = s.prof.cards[s.prof.correct];
  const mirrored = c.every((v, i) => Math.abs(v - good[good.length - 1 - i]) < 0.01);
  wrong(s, mirrored ? 'That\u2019s Q → P: the mirror image. Read from P.' : 'That line doesn\u2019t cross the two summits.');
}

export function tick(s: Sim, dt: number) {
  s.t += dt;
  s.flashes = s.flashes.filter((f) => s.t - f.t0 < 1.4);
}

export function score(s: Sim) {
  return Math.max(10, 100 - s.mistakes * 12);
}
export function stars(s: Sim) {
  return s.mistakes === 0 ? 3 : s.mistakes <= 2 ? 2 : 1;
}
