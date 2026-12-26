/**
 * Map-to-ground bearing logic (pure, no React).
 * Map phase: lay the compass edge A->B, turn the bezel so the orienting lines run map-north, read, then
 * correct for declination (and aim off on aim-off legs). Ground phase: walk the bearing through forest/fog
 * by sighting intermediate trees, using catching features, handrails and aiming off.
 */
import { PRESETS, type PresetId } from '../topo/map/presets';
import { buildMap, crossLine, dist, isForest, lineLength, mulberry32, nearestOnLine, pointAlong, pointInPoly, segDist, segIntersect, type Pt, type TopoMap } from '../topo/map/terrain';
import type { BearingVariant } from './variants';

export const norm = (a: number) => ((a % 360) + 360) % 360;
export const adiff = (a: number, b: number) => ((((a - b) % 360) + 540) % 360) - 180;
export const brgOf = (a: Pt, b: Pt) => norm((Math.atan2(b.x - a.x, -(b.y - a.y)) * 180) / Math.PI);

export type LegKind = 'point' | 'aimoff';
export type Leg = {
  kind: LegKind;
  a: Pt;
  b: Pt;
  aName: string;
  bName: string;
  /** feature just beyond B (point legs) or the line J sits on (aim-off legs) */
  line: Pt[] | null;
  lineName: string;
};

export type Ev = { type: 'good' | 'bad' | 'info'; text: string } | { type: 'next' } | { type: 'won' };

/** compass housing radius in map units (plate is ~4R long) */
export const PR = 22;
const HW = PR * 1.18;
const FRONT = PR * 2.45;
const BACK = PR * 1.5;
export const HANDLE = { u: 0, v: -(BACK + 9) };

export type Tree = { x: number; y: number; r: number; rock: boolean };

export type Sim = {
  m: TopoMap;
  t: number;
  decl: number;
  legs: Leg[];
  li: number;
  stage: 'align' | 'adjust' | 'walk' | 'handrail';
  // map phase
  plate: { x: number; y: number; rot: number };
  bezel: number;
  grid: number | null;
  aimSide: number;
  // walk phase
  pos: Pt;
  heading: number;
  needle: number;
  needleV: number;
  walking: { from: Pt; to: Pt; k: number; len: number; then?: 'arrive' | 'stop' } | null;
  walked: number;
  vis: number;
  rail: { line: Pt[]; at: number; dir: number; goal: number; wrongTurned: boolean } | null;
  caught: boolean;
  trail: Pt[];
  mistakes: number;
  ev: Ev[];
};

const lm = (s: Sim) => s.legs[s.li];

// ------------------------------------------------------------------ leg planning on the generated map

function clearPath(m: TopoMap, a: Pt, b: Pt, allow: Pt[][] = []) {
  const lines = [...m.streams, ...m.trails.map((t) => t.pts), m.road].filter((l) => l.length > 1 && !allow.includes(l));
  for (const l of lines) if (crossLine(a, b, l)) return false;
  if (m.lake) {
    for (let k = 0; k <= 20; k++) if (pointInPoly({ x: a.x + ((b.x - a.x) * k) / 20, y: a.y + ((b.y - a.y) * k) / 20 }, m.lake)) return false;
  }
  if (m.cliff && segIntersect(a, b, m.cliff[0], m.cliff[1])) return false;
  return true;
}
const inside = (m: TopoMap, p: Pt, pad = 22) => p.x > pad && p.y > pad && p.x < m.w - pad && p.y < m.h - pad;

function findAimoff(m: TopoMap, from: Pt, fromName: string): Leg | null {
  const cands: { p: Pt; line: Pt[]; name: string; score: number }[] = [];
  if (m.trails.length > 1) cands.push({ p: m.trails[1].pts[0], line: m.trails[0].pts, name: 'Trail junction', score: 3 });
  for (const t of m.trails) {
    const L = lineLength(t.pts);
    for (let s = 10; s < L - 10; s += 6) cands.push({ p: pointAlong(t.pts, s), line: t.pts, name: 'Signpost', score: 0 });
  }
  let leg2: Leg | null = null;
  const sorted = cands
    .map((c) => ({ ...c, d: dist(c.p, from) }))
    .filter((c) => c.d > 40 && c.d < 84)
    .sort((a, b) => b.score - a.score || Math.abs(a.d - 70) - Math.abs(b.d - 70));
  for (const c of sorted) {
    if (!inside(m, c.p, 14)) continue;
    // approach must cross no other line before reaching the target line
    const stop = { x: c.p.x + (from.x - c.p.x) * 0.06, y: c.p.y + (from.y - c.p.y) * 0.06 };
    if (!clearPath(m, from, stop, [c.line])) continue;
    if (crossLine(from, stop, c.line)) continue;
    // the trail should run across the approach (so aiming off makes sense)
    const nr = nearestOnLine(c.p, c.line);
    const tp = pointAlong(c.line, nr.along);
    const ang = Math.abs(adiff((tp.ang * 180) / Math.PI + 90, brgOf(from, c.p)));
    const cross = Math.min(ang, 180 - ang);
    if (cross < 30) continue;
    // aim-off lines either side must hit the trail too
    const okSide = [-12, 12].every((off) => {
      const b = norm(brgOf(from, c.p) + off);
      const far = { x: from.x + Math.sin((b * Math.PI) / 180) * c.d * 1.6, y: from.y - Math.cos((b * Math.PI) / 180) * c.d * 1.6 };
      return !!crossLine(from, far, c.line);
    });
    if (!okSide) continue;
    leg2 = { kind: 'aimoff', a: from, b: c.p, aName: fromName, bName: c.name, line: c.line, lineName: 'trail' };
    break;
  }
  return leg2;
}

export function planLegs(m: TopoMap, n: number, seed: number): Leg[] {
  const r = mulberry32(seed);
  const legs: Leg[] = [];
  // ---- leg 1: point target with a stream just beyond it as the catching feature
  const streams = m.streams.filter((s) => lineLength(s) > 60).sort((a, b) => lineLength(b) - lineLength(a));
  let leg1: Leg | null = null;
  for (let tries = 0; tries < 700 && !leg1; tries++) {
    const S = streams[tries % Math.max(1, streams.length)];
    if (!S) break;
    const L = lineLength(S);
    const p = pointAlong(S, L * (0.15 + r() * 0.7));
    const side = r() > 0.5 ? 1 : -1;
    const nx = -Math.sin(p.ang) * side;
    const ny = Math.cos(p.ang) * side;
    const skew = (r() - 0.5) * 0.8;
    const ux = nx * Math.cos(skew) - ny * Math.sin(skew);
    const uy = nx * Math.sin(skew) + ny * Math.cos(skew);
    const B = { x: p.x + ux * 7, y: p.y + uy * 7 };
    const len = 62 + r() * 16;
    const A = { x: B.x + ux * len, y: B.y + uy * len };
    if (!inside(m, A) || !inside(m, B)) continue;
    if (!clearPath(m, A, B)) continue;
    // the stream must really be beyond B along the line of travel
    const beyond = { x: B.x - ux * 30, y: B.y - uy * 30 };
    if (!crossLine(B, beyond, S)) continue;
    if (m.peaks.some((pk) => dist(pk, B) < 10 || dist(pk, A) < 10)) continue;
    if (n >= 2 && tries < 600 && !findAimoff(m, B, 'Spring')) continue;
    leg1 = { kind: 'point', a: A, b: B, aName: 'Boulder', bName: 'Spring', line: S, lineName: 'stream' };
  }
  if (!leg1) {
    leg1 = { kind: 'point', a: { x: 100, y: 330 }, b: { x: 150, y: 270 }, aName: 'Boulder', bName: 'Spring', line: null, lineName: '' };
  }
  legs.push(leg1);
  if (n < 2) return legs;

  // ---- leg 2: aim off to a trail junction (or a signpost) on a trail
  const leg2 = findAimoff(m, leg1.b, leg1.bName);
  if (leg2) legs.push(leg2);
  if (n < 3 || !leg2) return legs;

  // ---- leg 3: to a building (cabin) or a lake shore
  const f3 = leg2.b;
  const targets: { p: Pt; name: string }[] = [...m.buildings.map((b) => ({ p: b, name: 'Cabin' }))];
  if (m.lake) for (let k = 0; k < m.lake.length; k += 6) targets.push({ p: m.lake[k], name: 'Lake shore' });
  for (const pk of m.peaks) targets.push({ p: pk, name: 'Summit' });
  for (const st of m.streams) for (let k = 4; k < st.length; k += 8) targets.push({ p: st[k], name: 'Stream bend' });
  for (const tg of targets.sort(() => r() - 0.5)) {
    const d = dist(tg.p, f3);
    if (d < 35 || d > 90 || !inside(m, tg.p, 14)) continue;
    const near = { x: tg.p.x + (f3.x - tg.p.x) * 0.08, y: tg.p.y + (f3.y - tg.p.y) * 0.08 };
    const start = { x: f3.x + (tg.p.x - f3.x) * 0.06, y: f3.y + (tg.p.y - f3.y) * 0.06 };
    if (!clearPath(m, start, near)) continue;
    legs.push({ kind: 'point', a: f3, b: tg.p, aName: leg2.bName, bName: tg.name, line: null, lineName: '' });
    break;
  }
  return legs;
}

// ------------------------------------------------------------------ sim

export function freshSim(vr?: BearingVariant): Sim {
  const pid: PresetId = vr?.map ?? 'GRANITE';
  const m = buildMap(PRESETS[pid]);
  const legs = planLegs(m, vr?.legs ?? 2, PRESETS[pid].seed * 13 + (vr?.legSeed ?? 0));
  const s: Sim = {
    m,
    t: 0,
    decl: vr?.decl ?? -10,
    legs,
    li: 0,
    stage: 'align',
    plate: { x: 0, y: 0, rot: 0 },
    bezel: 0,
    grid: null,
    aimSide: 0,
    pos: legs[0].a,
    heading: 0,
    needle: 0,
    needleV: 0,
    walking: null,
    walked: 0,
    vis: vr?.vis ?? 11,
    rail: null,
    caught: false,
    trail: [],
    mistakes: 0,
    ev: [],
  };
  resetPlate(s);
  return s;
}

function resetPlate(s: Sim) {
  const L = lm(s);
  // start the compass beside the route, square to the map, so the player has to do the work
  const mid = { x: (L.a.x + L.b.x) / 2, y: (L.a.y + L.b.y) / 2 };
  s.plate = { x: Math.max(40, Math.min(s.m.w - 40, mid.x + (mid.x < s.m.w / 2 ? 60 : -60))), y: Math.max(70, Math.min(s.m.h - 50, mid.y)), rot: 0 };
  s.bezel = 0;
  s.grid = null;
  s.aimSide = 0;
}

/** plate-local coordinates: u to the right, v toward the travel arrow */
export function toPlate(s: Sim, p: Pt) {
  const a = (s.plate.rot * Math.PI) / 180;
  const dx = p.x - s.plate.x;
  const dy = p.y - s.plate.y;
  return { u: dx * Math.cos(a) + dy * Math.sin(a), v: dx * Math.sin(a) - dy * Math.cos(a) };
}
export function fromPlate(s: Sim, u: number, v: number): Pt {
  const a = (s.plate.rot * Math.PI) / 180;
  return { x: s.plate.x + u * Math.cos(a) + v * Math.sin(a), y: s.plate.y + u * Math.sin(a) - v * Math.cos(a) };
}
export const onPlate = (s: Sim, p: Pt) => {
  const q = toPlate(s, p);
  return Math.abs(q.u) <= HW && q.v <= FRONT && q.v >= -BACK;
};
export const onRing = (s: Sim, p: Pt) => {
  const d = dist(p, s.plate);
  return d > PR * 0.5 && d < PR * 1.15;
};
export const onHandle = (s: Sim, p: Pt) => dist(p, fromPlate(s, HANDLE.u, HANDLE.v)) < 11;

export const legBearing = (s: Sim) => brgOf(lm(s).a, lm(s).b);
export const magTarget = (s: Sim) => norm(legBearing(s) - s.decl);

function bad(s: Sim, text: string) {
  s.mistakes++;
  s.ev.push({ type: 'bad', text });
}
function info(s: Sim, text: string) {
  s.ev.push({ type: 'info', text });
}
function good(s: Sim, text: string) {
  s.ev.push({ type: 'good', text });
}

const fmt = (a: number) => `${String(Math.round(norm(a)) % 360).padStart(3, '0')}°`;

/** step 1: compass edge on A->B, orienting lines on map north -> read the grid bearing */
export function readBearing(s: Sim) {
  const L = lm(s);
  const qa = toPlate(s, L.a);
  const qb = toPlate(s, L.b);
  const edgeL = Math.abs(qa.u + HW) < 6 && Math.abs(qb.u + HW) < 6;
  const edgeR = Math.abs(qa.u - HW) < 6 && Math.abs(qb.u - HW) < 6;
  const brg = legBearing(s);
  if (!edgeL && !edgeR) {
    if (Math.abs(adiff(s.plate.rot, brg + 180)) < 8) return bad(s, 'Travel arrow points from B back to A. It must point toward where you\u2019re going.');
    return info(s, `Lay a long edge of the compass from ${L.aName} to ${L.bName}.`);
  }
  if (qb.v < qa.v) return bad(s, 'Travel arrow points from B back to A. Flip the compass.');
  if (Math.abs(adiff(s.plate.rot, brg)) > 3) return info(s, 'Edge isn\u2019t on both points. Rotate the plate a touch.');
  const arrow = adiff(s.plate.rot - s.bezel, 0);
  if (Math.abs(arrow + 180) < 10 || Math.abs(arrow - 180) < 10) return bad(s, 'Orienting arrow points to map SOUTH. Turn the bezel so it points to the top of the map.');
  if (Math.abs(arrow) > 3) return info(s, 'Turn the bezel until the orienting lines run along the blue north lines.');
  s.grid = norm(s.bezel);
  s.stage = 'adjust';
  good(s, `Map bearing: ${fmt(s.grid)}. Now correct for declination.`);
  s.ev.push({ type: 'next' });
}

/** step 2: declination (and aim-off) -> lock in the magnetic bearing */
export function lockBearing(s: Sim) {
  const L = lm(s);
  const want = magTarget(s);
  const off = adiff(s.bezel, want);
  const wrongWay = adiff(s.bezel, norm(legBearing(s) + s.decl));
  const dir = s.decl >= 0 ? 'E' : 'W';
  const d = Math.abs(s.decl);
  if (L.kind === 'point') {
    if (Math.abs(off) <= 2) {
      startWalk(s);
      good(s, `Set ${fmt(s.bezel)} magnetic. Go!`);
      return;
    }
    if (s.decl !== 0 && Math.abs(adiff(s.bezel, legBearing(s))) <= 2) return bad(s, `That\u2019s still the map bearing. Declination ${d}° ${dir}: ${s.decl > 0 ? 'subtract it (east is least)' : 'add it (west is best)'}.`);
    if (s.decl !== 0 && Math.abs(wrongWay) <= 2) return bad(s, s.decl > 0 ? 'Wrong way: east is least, so subtract.' : 'Wrong way: west is best, so add.');
    return bad(s, `Map ${fmt(legBearing(s))} ${s.decl > 0 ? '−' : '+'} ${d}° = ?`);
  }
  // aim-off leg
  if (Math.abs(off) < 4) return info(s, 'Dead on? If you miss, you won\u2019t know which way to turn. Aim off 5–15°.');
  if (Math.abs(off) > 16) {
    if (s.decl !== 0 && Math.abs(wrongWay) <= 3) return bad(s, s.decl > 0 ? 'Declination went the wrong way: east is least.' : 'Declination went the wrong way: west is best.');
    return bad(s, 'Too far off. Aim off only 5–15° from your corrected bearing.');
  }
  s.aimSide = off > 0 ? 1 : -1;
  startWalk(s);
  good(s, `Aimed off ${Math.round(Math.abs(off))}° ${off > 0 ? 'right' : 'left'}. At the trail, turn ${off > 0 ? 'left' : 'right'}.`);
}

function startWalk(s: Sim) {
  s.stage = 'walk';
  s.pos = { ...lm(s).a };
  s.heading = norm(s.bezel + s.decl + 40);
  s.needle = -(s.heading - s.decl);
  s.needleV = 0;
  s.walked = 0;
  s.caught = false;
  s.rail = null;
  s.trail = [{ ...s.pos }];
  s.ev.push({ type: 'next' });
}

/** how far off the sight line a stepping-stone target may be */
export const aimTol = (s: Sim) => (s.vis < 7 ? 18 : 12);
export const shedErr = (s: Sim) => adiff(s.needle, -s.bezel);
export const inShed = (s: Sim) => Math.abs(shedErr(s)) <= 5 && Math.abs(s.needleV) < 25;

/** trees and rocks around a point (deterministic) */
export function treesNear(m: TopoMap, c: Pt, R: number, out: Tree[] = []) {
  out.length = 0;
  const cs = 1.3;
  const i0 = Math.floor((c.x - R) / cs);
  const i1 = Math.ceil((c.x + R) / cs);
  const j0 = Math.floor((c.y - R) / cs);
  const j1 = Math.ceil((c.y + R) / cs);
  for (let j = j0; j <= j1; j++)
    for (let i = i0; i <= i1; i++) {
      let h = (i * 73856093) ^ (j * 19349663);
      h = Math.imul(h ^ (h >>> 13), 1274126177);
      const u = ((h >>> 0) % 10000) / 10000;
      const v = (((h >>> 8) >>> 0) % 10000) / 10000;
      const w = (((h >>> 16) >>> 0) % 10000) / 10000;
      const x = (i + 0.15 + v * 0.7) * cs;
      const y = (j + 0.15 + w * 0.7) * cs;
      if ((x - c.x) ** 2 + (y - c.y) ** 2 > R * R) continue;
      if (x < 0 || y < 0 || x > m.w || y > m.h) continue;
      const f = isForest(m, x, y);
      const rock = f ? u > 0.975 : u > 0.9;
      if (!rock && u > (f ? 0.5 : 0.14)) continue;
      if (m.lake && pointInPoly({ x, y }, m.lake)) continue;
      // keep trails and streams clear
      out.push({ x, y, r: rock ? 0.45 : 0.32 + w * 0.3, rock });
    }
  return out.filter((tr) => ![...m.streams, ...m.trails.map((t) => t.pts), m.road].some((l) => l.length > 1 && nearestOnLine(tr, l).d < 0.8));
}

/** tap in the ground view (world point) */
export function tapGround(s: Sim, p: Pt) {
  if (s.stage !== 'walk' || s.walking) return;
  const L = lm(s);
  // the target itself?
  if (dist(p, L.b) < 1.6 && dist(s.pos, L.b) < s.vis) {
    walkTo(s, L.b, 'arrive');
    return;
  }
  const trees = treesNear(s.m, s.pos, s.vis);
  let best: Tree | null = null;
  let bd = 1.1;
  for (const tr of trees) {
    const d = dist(tr, p);
    if (d < bd) {
      bd = d;
      best = tr;
    }
  }
  if (!best) return info(s, 'Tap a tree or rock that sits on your line.');
  const dd = dist(best, s.pos);
  if (dd < 1.5) return info(s, 'Pick something further ahead.');
  if (!inShed(s)) return info(s, 'Red isn\u2019t in the shed: face your bearing before you pick a target.');
  const b = brgOf(s.pos, best);
  if (Math.abs(adiff(b, s.heading)) > aimTol(s)) return bad(s, 'That tree is well off your line. Pick one on the sight line.');
  const stop = { x: best.x + ((s.pos.x - best.x) / dd) * 0.7, y: best.y + ((s.pos.y - best.y) / dd) * 0.7 };
  walkTo(s, stop, 'stop');
}

/** no good target in view: walk a short stretch on the bearing, with a little drift */
export function paceOn(s: Sim) {
  if (s.stage !== 'walk' || s.walking) return;
  if (!inShed(s)) return info(s, 'Red isn\u2019t in the shed: face your bearing first.');
  const drift = Math.sin(s.t * 7.3 + s.walked) * 4;
  const a = ((s.heading + drift) * Math.PI) / 180;
  const d = Math.min(3, s.vis * 0.6);
  walkTo(s, { x: s.pos.x + Math.sin(a) * d, y: s.pos.y - Math.cos(a) * d }, 'stop');
}

function walkTo(s: Sim, to: Pt, then: 'arrive' | 'stop') {
  s.walking = { from: { ...s.pos }, to, k: 0, len: dist(s.pos, to), then };
}

/** pick a direction along the handrail (+1 / -1 along the line) */
export function followRail(s: Sim, dir: number) {
  if (!s.rail || s.walking) return;
  s.rail.dir = dir;
}

export function tick(s: Sim, dt: number) {
  s.t += dt;
  // needle
  const target = -(s.heading - s.decl);
  const err = adiff(target, s.needle);
  s.needleV += (32 * err - 5 * s.needleV) * dt;
  s.needle += s.needleV * dt;
  const L = lm(s);
  if (!L) return;
  if (s.walking) {
    const w = s.walking;
    const speed = 7; // units per second (fast-forward)
    const prev = { ...s.pos };
    w.k = Math.min(1, w.k + (speed * dt) / Math.max(0.01, w.len));
    s.pos = { x: w.from.x + (w.to.x - w.from.x) * w.k, y: w.from.y + (w.to.y - w.from.y) * w.k };
    s.walked += dist(prev, s.pos);
    // blocked by lake / cliff
    const inWater = !!s.m.lake && pointInPoly(s.pos, s.m.lake);
    const overCliff = !!s.m.cliff && !!segIntersect(prev, s.pos, s.m.cliff[0], s.m.cliff[1]);
    if (inWater || overCliff) {
      s.pos = prev;
      s.walking = null;
      bad(s, overCliff ? 'Cliff edge! Bunched contours on the map warned you. Pick a line around it.' : 'Lake ahead. Work around the shore.');
      return;
    }
    // catching feature / target line crossings
    if (L.line && !s.caught) {
      const hit = crossLine(prev, s.pos, L.line);
      if (hit) {
        s.pos = hit.p;
        s.walking = null;
        if (L.kind === 'point') {
          s.caught = true;
          bad(s, `You hit the ${L.lineName}: your catching feature. You overshot. ${L.bName} is behind you.`);
        } else {
          const nr = nearestOnLine(hit.p, L.line);
          const goal = nearestOnLine(L.b, L.line).along;
          s.rail = { line: L.line, at: nr.along, dir: 0, goal, wrongTurned: false };
          s.stage = 'handrail';
          good(s, 'On the trail. Which way to the junction?');
          s.ev.push({ type: 'next' });
        }
        return;
      }
    }
    if (w.k >= 1) {
      s.walking = null;
      s.trail.push({ ...s.pos });
      if (w.then === 'arrive') arrive(s);
    }
  }
  if (s.stage === 'handrail' && s.rail && s.rail.dir !== 0) {
    const r = s.rail;
    const step = 7 * dt * r.dir;
    const before = r.at;
    r.at = Math.max(0, Math.min(lineLength(r.line), r.at + step));
    const p = pointAlong(r.line, r.at);
    s.walked += Math.abs(r.at - before);
    s.pos = { x: p.x, y: p.y };
    s.heading = norm((p.ang * 180) / Math.PI + 90 + (r.dir < 0 ? 180 : 0));
    const toGoal = r.goal - r.at;
    if (Math.abs(toGoal) < 0.8) {
      s.rail = null;
      arrive(s);
      return;
    }
    // walked well past without finding it, or ran out of trail
    if ((Math.sign(toGoal) !== r.dir && Math.abs(toGoal) > 22) || r.at <= 0 || r.at >= lineLength(r.line)) {
      if (!r.wrongTurned) {
        r.wrongTurned = true;
        const side = s.aimSide > 0 ? 'right' : 'left';
        bad(s, `Wrong way. You aimed off to the ${side}, so the junction was to your ${s.aimSide > 0 ? 'left' : 'right'}. Turning back.`);
      }
      r.dir = Math.sign(toGoal) || 1;
    }
  }
}

function arrive(s: Sim) {
  const L = lm(s);
  s.pos = { ...L.b };
  good(s, `Reached the ${L.bName.toLowerCase()}. ${Math.round(s.walked * 10)} m walked.`);
  s.li++;
  if (s.li >= s.legs.length) {
    s.ev.push({ type: 'won' });
    return;
  }
  s.stage = 'align';
  resetPlate(s);
  s.ev.push({ type: 'next' });
}

/** world -> view helpers for the heading-up ground view are in the component; this checks the plate placement for tests */
export function idealPlate(s: Sim) {
  const L = lm(s);
  const brg = legBearing(s);
  const a = (brg * Math.PI) / 180;
  // left edge through A and B, A near the back of the plate
  const right = { x: Math.cos(a), y: Math.sin(a) };
  const fwd = { x: Math.sin(a), y: -Math.cos(a) };
  return { x: L.a.x + right.x * HW + fwd.x * (BACK - 4), y: L.a.y + right.y * HW + fwd.y * (BACK - 4), rot: brg };
}

export function score(s: Sim) {
  return Math.max(10, 100 - s.mistakes * 12);
}
export function starsOf(s: Sim) {
  return s.mistakes === 0 ? 3 : s.mistakes <= 2 ? 2 : 1;
}
export { segDist };
