/**
 * Procedural topographic map engine (pure, no React). Shared by the topo, compass and bearing games.
 *
 * A map is built from a hand-placed MapSpec (peaks, ridges, springs, lake, cliff, trails) plus a seed
 * for the noise, so every variant has a realistic but repeatable landscape:
 *   elevation field -> streams traced downhill -> valleys carved along them (contour V's point upstream)
 *   -> contour lines at a fixed interval with every 5th an index line -> forest tint, road, trails
 *   (least-effort paths), buildings, summit spot heights and the saddle between the two main peaks.
 * Map units: 1 unit = `mPerU` meters on the ground (10 by default). Elevation is stored in meters.
 */

export type Pt = { x: number; y: number };
type XY = [number, number];

// ------------------------------------------------------------------ seeded random + noise

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2(ix: number, iy: number, seed: number) {
  let h = (ix * 374761393 + iy * 668265263 + seed * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function valueNoise(x: number, y: number, seed: number) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy, seed);
  const b = hash2(ix + 1, iy, seed);
  const c = hash2(ix, iy + 1, seed);
  const d = hash2(ix + 1, iy + 1, seed);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

/** fractal noise in roughly -0.5..0.5 */
export function fbm(x: number, y: number, seed: number, oct = 4) {
  let s = 0;
  let amp = 0.5;
  let f = 1;
  for (let o = 0; o < oct; o++) {
    s += (valueNoise(x * f, y * f, seed + o * 31) - 0.5) * amp;
    amp *= 0.5;
    f *= 2.03;
  }
  return s;
}

// ------------------------------------------------------------------ spec

export type PeakSpec = { x: number; y: number; h: number; r: number; elong?: number; ang?: number };
export type TrailEnd = XY | { peak: number } | { road: number } | { trail: number; at: number };

export type MapSpec = {
  seed: number;
  /** map size in units */
  w: number;
  h: number;
  /** meters on the ground per map unit */
  mPerU: number;
  /** base elevation (m) at the map origin */
  base: number;
  /** regional slope, meters per unit in x and y */
  tilt?: XY;
  peaks: PeakSpec[];
  /** elongated high ground joining two points (makes ridges and saddles) */
  ridges?: { a: XY; b: XY; h: number; r: number }[];
  /** stream sources; each is traced downhill */
  springs?: XY[];
  /** depression that holds a lake; `outlet` traces a stream out of its lowest rim */
  lake?: { x: number; y: number; r: number; depth: number; outlet?: boolean };
  /** a step in the ground: higher on the left of a->b looking from a to b */
  cliff?: { a: XY; b: XY; h: number };
  /** noise amplitude in meters (base 22) */
  rugged?: number;
  /** forest coverage threshold, -0.2 (lots) .. 0.2 (little) */
  forest?: number;
  /** above this (m) trees thin out */
  treeline?: number;
  /** display elevations in feet (USGS style) */
  imperial?: boolean;
  /** contour interval in display units (default 20 m / 40 ft) */
  interval?: number;
  /** road from the left edge (y0) to the right edge (y1) */
  road?: { y0: number; y1: number };
  trails?: { name: string; from: TrailEnd; to: TrailEnd; steep?: number }[];
  buildings?: XY[];
  /** grid line spacing in units (1 km = 100 at 10 m/unit) */
  gridEvery?: number;
};

export type ContourLevel = { z: number; index: boolean; lines: Pt[][]; d: string };
export type Peak = { x: number; y: number; z: number; label: number };

export type TopoMap = {
  spec: MapSpec;
  w: number;
  h: number;
  cell: number;
  gw: number;
  gh: number;
  /** elevation in meters at grid nodes */
  E: Float32Array;
  /** forest field at grid nodes (>0 = forest) */
  F: Float32Array;
  /** elevation display unit */
  unit: 'm' | 'ft';
  interval: number;
  levels: ContourLevel[];
  /** each stream ordered spring -> mouth (downstream last) */
  streams: Pt[][];
  lake: Pt[] | null;
  lakeLevel: number;
  forest: Pt[][];
  forestD: string;
  road: Pt[];
  trails: { name: string; pts: Pt[] }[];
  buildings: Pt[];
  peaks: Peak[];
  saddle: (Pt & { z: number }) | null;
  cliff: Pt[] | null;
  /** min / max elevation in display units */
  zMin: number;
  zMax: number;
};

export const FT = 3.28084;

// ------------------------------------------------------------------ geometry helpers

export const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);

/** distance from p to segment ab, plus the param along it */
export function segDist(p: Pt, a: Pt, b: Pt) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const L2 = dx * dx + dy * dy || 1e-9;
  let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / L2;
  t = Math.max(0, Math.min(1, t));
  const qx = a.x + dx * t;
  const qy = a.y + dy * t;
  return { d: Math.hypot(p.x - qx, p.y - qy), t, q: { x: qx, y: qy } };
}

/** nearest point on a polyline: distance, point, segment index, and distance along the line */
export function nearestOnLine(p: Pt, line: Pt[]) {
  let best = { d: Infinity, q: line[0] ?? { x: 0, y: 0 }, i: 0, along: 0 };
  let acc = 0;
  for (let i = 0; i < line.length - 1; i++) {
    const r = segDist(p, line[i], line[i + 1]);
    const L = dist(line[i], line[i + 1]);
    if (r.d < best.d) best = { d: r.d, q: r.q, i, along: acc + r.t * L };
    acc += L;
  }
  return best;
}

export function lineLength(line: Pt[]) {
  let s = 0;
  for (let i = 1; i < line.length; i++) s += dist(line[i - 1], line[i]);
  return s;
}

/** point at distance `s` along a polyline */
export function pointAlong(line: Pt[], s: number): Pt & { ang: number } {
  let acc = 0;
  for (let i = 1; i < line.length; i++) {
    const L = dist(line[i - 1], line[i]);
    if (acc + L >= s || i === line.length - 1) {
      const k = L ? Math.max(0, Math.min(1, (s - acc) / L)) : 0;
      return {
        x: line[i - 1].x + (line[i].x - line[i - 1].x) * k,
        y: line[i - 1].y + (line[i].y - line[i - 1].y) * k,
        ang: Math.atan2(line[i].y - line[i - 1].y, line[i].x - line[i - 1].x),
      };
    }
    acc += L;
  }
  const p = line[0] ?? { x: 0, y: 0 };
  return { ...p, ang: 0 };
}

/** sub-polyline between distances s0 < s1 */
export function sliceLine(line: Pt[], s0: number, s1: number): Pt[] {
  const out: Pt[] = [pointAlong(line, s0)];
  let acc = 0;
  for (let i = 1; i < line.length; i++) {
    acc += dist(line[i - 1], line[i]);
    if (acc > s0 && acc < s1) out.push(line[i]);
  }
  out.push(pointAlong(line, s1));
  return out.map((p) => ({ x: p.x, y: p.y }));
}

export function segIntersect(a: Pt, b: Pt, c: Pt, d: Pt) {
  const rx = b.x - a.x;
  const ry = b.y - a.y;
  const sx = d.x - c.x;
  const sy = d.y - c.y;
  const den = rx * sy - ry * sx;
  if (Math.abs(den) < 1e-9) return null;
  const t = ((c.x - a.x) * sy - (c.y - a.y) * sx) / den;
  const u = ((c.x - a.x) * ry - (c.y - a.y) * rx) / den;
  if (t < 0 || t > 1 || u < 0 || u > 1) return null;
  return { t, u, p: { x: a.x + rx * t, y: a.y + ry * t } };
}

/** first crossing of segment ab with a polyline (smallest t), or null */
export function crossLine(a: Pt, b: Pt, line: Pt[]) {
  let best: { t: number; p: Pt; i: number } | null = null;
  for (let i = 0; i < line.length - 1; i++) {
    const r = segIntersect(a, b, line[i], line[i + 1]);
    if (r && (!best || r.t < best.t)) best = { t: r.t, p: r.p, i };
  }
  return best;
}

export function pointInPoly(p: Pt, poly: Pt[]) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i];
    const b = poly[j];
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

function chaikin(pts: Pt[], iters = 2): Pt[] {
  let p = pts;
  for (let k = 0; k < iters; k++) {
    if (p.length < 3) return p;
    const out: Pt[] = [p[0]];
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[i];
      const b = p[i + 1];
      out.push({ x: a.x * 0.75 + b.x * 0.25, y: a.y * 0.75 + b.y * 0.25 });
      out.push({ x: a.x * 0.25 + b.x * 0.75, y: a.y * 0.25 + b.y * 0.75 });
    }
    out.push(p[p.length - 1]);
    p = out;
  }
  return p;
}

/** smooth SVG path through points (quadratic through midpoints) */
export function smoothD(pts: Pt[], closed = false) {
  if (pts.length < 2) return '';
  const f = (n: number) => n.toFixed(1);
  if (pts.length < 3) return `M${f(pts[0].x)} ${f(pts[0].y)}L${f(pts[1].x)} ${f(pts[1].y)}`;
  let d = `M${f(pts[0].x)} ${f(pts[0].y)}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i].x + pts[i + 1].x) / 2;
    const my = (pts[i].y + pts[i + 1].y) / 2;
    d += `Q${f(pts[i].x)} ${f(pts[i].y)} ${f(mx)} ${f(my)}`;
  }
  const l = pts[pts.length - 1];
  d += `L${f(l.x)} ${f(l.y)}`;
  return closed ? d + 'Z' : d;
}

export const lineD = (pts: Pt[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('');

// ------------------------------------------------------------------ marching squares

/**
 * Contours of a grid field at `level`, chained into polylines (closed loops repeat their first point).
 * Grid is gw x gh nodes, `cell` units apart.
 */
export function marching(G: ArrayLike<number>, gw: number, gh: number, cell: number, level: number): Pt[][] {
  const pts = new Map<number, Pt>();
  const segs: [number, number][] = [];
  const edgePt = (key: number) => {
    let p = pts.get(key);
    if (p) return key;
    const node = key >> 1;
    const i = node % gw;
    const j = (node - i) / gw;
    const a = G[node];
    const b = key & 1 ? G[node + gw] : G[node + 1];
    const k = Math.max(0, Math.min(1, (level - a) / (b - a || 1e-9)));
    p = key & 1 ? { x: i * cell, y: (j + k) * cell } : { x: (i + k) * cell, y: j * cell };
    pts.set(key, p);
    return key;
  };
  for (let j = 0; j < gh - 1; j++) {
    for (let i = 0; i < gw - 1; i++) {
      const n0 = j * gw + i;
      const v0 = G[n0];
      const v1 = G[n0 + 1];
      const v2 = G[n0 + gw + 1];
      const v3 = G[n0 + gw];
      const c = (v0 >= level ? 1 : 0) | (v1 >= level ? 2 : 0) | (v2 >= level ? 4 : 0) | (v3 >= level ? 8 : 0);
      if (c === 0 || c === 15) continue;
      const eT = n0 * 2;
      const eR = (n0 + 1) * 2 + 1;
      const eB = (n0 + gw) * 2;
      const eL = n0 * 2 + 1;
      const add = (a: number, b: number) => segs.push([edgePt(a), edgePt(b)]);
      switch (c) {
        case 1:
        case 14:
          add(eL, eT);
          break;
        case 2:
        case 13:
          add(eT, eR);
          break;
        case 3:
        case 12:
          add(eL, eR);
          break;
        case 4:
        case 11:
          add(eR, eB);
          break;
        case 6:
        case 9:
          add(eT, eB);
          break;
        case 7:
        case 8:
          add(eL, eB);
          break;
        case 5:
        case 10: {
          const mid = (v0 + v1 + v2 + v3) / 4 >= level;
          if ((c === 5) === mid) {
            add(eL, eT);
            add(eR, eB);
          } else {
            add(eT, eR);
            add(eL, eB);
          }
          break;
        }
      }
    }
  }
  const adj = new Map<number, number[]>();
  segs.forEach(([a, b], s) => {
    (adj.get(a) ?? adj.set(a, []).get(a)!).push(s);
    (adj.get(b) ?? adj.set(b, []).get(b)!).push(s);
  });
  const used = new Uint8Array(segs.length);
  const out: Pt[][] = [];
  const walk = (start: number, from: number) => {
    const keys: number[] = [];
    let cur = from;
    let s = start;
    for (;;) {
      const [a, b] = segs[s];
      const next = a === cur ? b : a;
      keys.push(next);
      const cand = adj.get(next)!.find((x) => !used[x]);
      if (cand === undefined) break;
      used[cand] = 1;
      cur = next;
      s = cand;
    }
    return keys;
  };
  for (let s = 0; s < segs.length; s++) {
    if (used[s]) continue;
    used[s] = 1;
    const [a, b] = segs[s];
    const fwd = walk(s, a); // a -> b -> ...
    // extend backwards from a
    const back: number[] = [];
    let cur = a;
    for (;;) {
      const cand = adj.get(cur)!.find((x) => !used[x]);
      if (cand === undefined) break;
      used[cand] = 1;
      const [p, q] = segs[cand];
      cur = p === cur ? q : p;
      back.push(cur);
    }
    const keys = [...back.reverse(), a, ...fwd];
    void b;
    out.push(keys.map((k) => pts.get(k)!));
  }
  return out;
}

// ------------------------------------------------------------------ build

function bilinear(G: ArrayLike<number>, gw: number, gh: number, cell: number, x: number, y: number) {
  const fx = Math.max(0, Math.min(gw - 1.001, x / cell));
  const fy = Math.max(0, Math.min(gh - 1.001, y / cell));
  const i = Math.floor(fx);
  const j = Math.floor(fy);
  const u = fx - i;
  const v = fy - j;
  const n = j * gw + i;
  return G[n] * (1 - u) * (1 - v) + G[n + 1] * u * (1 - v) + G[n + gw] * (1 - u) * v + G[n + gw + 1] * u * v;
}

/** elevation in meters at a map point */
export function elevAt(m: TopoMap, x: number, y: number) {
  return bilinear(m.E, m.gw, m.gh, m.cell, x, y);
}
/** elevation in display units (m or ft) */
export function zAt(m: TopoMap, x: number, y: number) {
  return elevAt(m, x, y) * (m.unit === 'ft' ? FT : 1);
}
export function isForest(m: TopoMap, x: number, y: number) {
  return bilinear(m.F, m.gw, m.gh, m.cell, x, y) > 0;
}
export function inLake(m: TopoMap, p: Pt) {
  return !!m.lake && pointInPoly(p, m.lake);
}
/** ground slope (rise over run, unitless) at a point */
export function slopeAt(m: TopoMap, x: number, y: number) {
  const e = 2;
  const gx = (elevAt(m, x + e, y) - elevAt(m, x - e, y)) / (2 * e * m.spec.mPerU);
  const gy = (elevAt(m, x, y + e) - elevAt(m, x, y - e)) / (2 * e * m.spec.mPerU);
  return Math.hypot(gx, gy);
}

/** A* least-cost path on the grid. cost(step) gets two node indices; Infinity blocks. */
function astar(gw: number, gh: number, cell: number, from: number, to: number, stepCost: (a: number, b: number, len: number) => number): number[] {
  const N = gw * gh;
  const g = new Float64Array(N).fill(Infinity);
  const came = new Int32Array(N).fill(-1);
  const closed = new Uint8Array(N);
  const heap: number[] = [];
  const f = new Float64Array(N).fill(Infinity);
  const tx = to % gw;
  const ty = (to - tx) / gw;
  const h = (n: number) => {
    const x = n % gw;
    const y = (n - x) / gw;
    return Math.hypot(x - tx, y - ty) * cell;
  };
  const push = (n: number) => {
    heap.push(n);
    let i = heap.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (f[heap[p]] <= f[heap[i]]) break;
      [heap[p], heap[i]] = [heap[i], heap[p]];
      i = p;
    }
  };
  const pop = () => {
    const top = heap[0];
    const last = heap.pop()!;
    if (heap.length) {
      heap[0] = last;
      let i = 0;
      for (;;) {
        const l = i * 2 + 1;
        const r = l + 1;
        let m = i;
        if (l < heap.length && f[heap[l]] < f[heap[m]]) m = l;
        if (r < heap.length && f[heap[r]] < f[heap[m]]) m = r;
        if (m === i) break;
        [heap[m], heap[i]] = [heap[i], heap[m]];
        i = m;
      }
    }
    return top;
  };
  g[from] = 0;
  f[from] = h(from);
  push(from);
  const D = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
    [2, 1],
    [2, -1],
    [-2, 1],
    [-2, -1],
    [1, 2],
    [1, -2],
    [-1, 2],
    [-1, -2],
  ];
  while (heap.length) {
    const n = pop();
    if (n === to) break;
    if (closed[n]) continue;
    closed[n] = 1;
    const x = n % gw;
    const y = (n - x) / gw;
    for (const [dx, dy] of D) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= gw || ny >= gh) continue;
      const m = ny * gw + nx;
      if (closed[m]) continue;
      const len = Math.hypot(dx, dy) * cell;
      const c = stepCost(n, m, len);
      if (!isFinite(c)) continue;
      const ng = g[n] + c;
      if (ng < g[m]) {
        g[m] = ng;
        came[m] = n;
        f[m] = ng + h(m);
        push(m);
      }
    }
  }
  const path: number[] = [];
  let c = to;
  if (came[c] < 0 && c !== from) return [from, to];
  while (c >= 0) {
    path.push(c);
    if (c === from) break;
    c = came[c];
  }
  return path.reverse();
}

const cache = new Map<string, TopoMap>();

/** Build (or fetch from cache) the map for a spec. Cheap enough to call on mount (~20-60 ms). */
export function buildMap(spec: MapSpec): TopoMap {
  const key = JSON.stringify(spec);
  const hit = cache.get(key);
  if (hit) return hit;
  const m = build(spec);
  cache.set(key, m);
  return m;
}

function build(spec: MapSpec): TopoMap {
  const cell = 4;
  const gw = Math.round(spec.w / cell) + 1;
  const gh = Math.round(spec.h / cell) + 1;
  const N = gw * gh;
  const E = new Float32Array(N);
  const rough = spec.rugged ?? 22;
  const [tx, ty] = spec.tilt ?? [0, 0];
  const seed = spec.seed;
  const ridges = spec.ridges ?? [];

  const field = (x: number, y: number) => {
    let z = spec.base + tx * x + ty * y;
    for (const p of spec.peaks) {
      const el = p.elong ?? 1;
      const a = ((p.ang ?? 0) * Math.PI) / 180;
      const dx = x - p.x;
      const dy = y - p.y;
      const u = (dx * Math.cos(a) + dy * Math.sin(a)) / el;
      const v = -dx * Math.sin(a) + dy * Math.cos(a);
      const d2 = (u * u + v * v) / (p.r * p.r);
      // flattened gaussian: rounder tops, steeper flanks than a pure bell
      z += p.h * Math.exp(-d2 * (1 + 0.25 * d2) * 0.9);
    }
    for (const r of ridges) {
      const sd = segDist({ x, y }, { x: r.a[0], y: r.a[1] }, { x: r.b[0], y: r.b[1] });
      z += r.h * Math.exp(-(sd.d * sd.d) / (r.r * r.r)) * (0.75 + 0.25 * Math.sin(sd.t * Math.PI));
    }
    if (spec.lake) {
      const L = spec.lake;
      const d2 = ((x - L.x) ** 2 + (y - L.y) ** 2) / (L.r * L.r * 2.2);
      z -= L.depth * Math.exp(-d2);
    }
    if (spec.cliff) {
      const C = spec.cliff;
      const a = { x: C.a[0], y: C.a[1] };
      const b = { x: C.b[0], y: C.b[1] };
      const sd = segDist({ x, y }, a, b);
      const len = dist(a, b);
      const side = (b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x); // <0 = left (screen coords)
      const sgn = side < 0 ? 1 : -1;
      // fade out past the ends
      const along = ((x - a.x) * (b.x - a.x) + (y - a.y) * (b.y - a.y)) / (len * len);
      const fade = Math.max(0, 1 - Math.max(0, Math.max(-along, along - 1)) * 5);
      const step = 1 / (1 + Math.exp((-sgn * sd.d) / 1.6));
      z += C.h * (step - 0.5) * fade * Math.exp(-((sd.d / 40) ** 2));
    }
    z += fbm(x / 70, y / 70, seed) * rough * 2 + fbm(x / 22, y / 22, seed + 7, 2) * rough * 0.35;
    return z;
  };
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) E[j * gw + i] = field(i * cell, j * cell);

  const sample = (x: number, y: number) => bilinear(E, gw, gh, cell, x, y);

  // lake level: lowest point on its rim circle
  let lake: Pt[] | null = null;
  let lakeLevel = -Infinity;
  if (spec.lake) {
    const L = spec.lake;
    let lo = Infinity;
    for (let k = 0; k < 48; k++) {
      const a = (k / 48) * Math.PI * 2;
      lo = Math.min(lo, sample(L.x + Math.cos(a) * L.r, L.y + Math.sin(a) * L.r));
    }
    lakeLevel = lo - 0.5;
  }

  // ---- streams: steepest descent from each spring
  const streams: Pt[][] = [];
  const trace = (sx: number, sy: number, minLen = 25, dir?: Pt) => {
    const pts: Pt[] = [{ x: sx, y: sy }];
    let x = sx;
    let y = sy;
    let vx = dir ? dir.x * 3 : 0;
    let vy = dir ? dir.y * 3 : 0;
    let stuck = 0;
    for (let k = 0; k < 900; k++) {
      const e = 1.5;
      const gx = sample(x + e, y) - sample(x - e, y);
      const gy = sample(x, y + e) - sample(x, y - e);
      const gl = Math.hypot(gx, gy) || 1e-6;
      vx = vx * 0.6 - (gx / gl) * 0.4;
      vy = vy * 0.6 - (gy / gl) * 0.4;
      const vl = Math.hypot(vx, vy) || 1e-6;
      const z0 = sample(x, y);
      x += (vx / vl) * 1.5;
      y += (vy / vl) * 1.5;
      if (sample(x, y) >= z0) stuck++;
      else stuck = 0;
      if (k > 40 && k % 10 === 0) {
        const back = pts[Math.max(0, pts.length - 16)];
        if (sample(back.x, back.y) - sample(x, y) < 1) break;
      }
      if (k % 2 === 0) pts.push({ x, y });
      if (x < 0 || y < 0 || x > spec.w || y > spec.h) break;
      if (spec.lake && sample(x, y) < lakeLevel && dist({ x, y }, spec.lake) < spec.lake.r * 1.6) break;
      if (stuck > 12) break;
      // confluence
      let joined = false;
      for (const s of streams) {
        if (s.length < 4) continue;
        const nr = nearestOnLine({ x, y }, s);
        if (nr.d < 2 && k > 10) {
          pts.push(nr.q);
          joined = true;
          break;
        }
      }
      if (joined) break;
    }
    if (pts.length * 3 >= minLen) streams.push(chaikin(pts, 1));
  };
  for (const [sx, sy] of spec.springs ?? []) trace(sx, sy);

  // carve valleys (V-shaped troughs deepening downstream) so contours bend upstream
  if (streams.length) {
    const carve = new Float32Array(N);
    for (const s of streams) {
      const total = lineLength(s);
      const W = 15;
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const q of s) {
        x0 = Math.min(x0, q.x); y0 = Math.min(y0, q.y); x1 = Math.max(x1, q.x); y1 = Math.max(y1, q.y);
      }
      for (let j = Math.max(0, Math.floor((y0 - W) / cell)); j < Math.min(gh, Math.ceil((y1 + W) / cell) + 1); j++) {
        for (let i = Math.max(0, Math.floor((x0 - W) / cell)); i < Math.min(gw, Math.ceil((x1 + W) / cell) + 1); i++) {
          const p = { x: i * cell, y: j * cell };
          const nr = nearestOnLine(p, s);
          if (nr.d >= W) continue;
          const sfrac = nr.along / total;
          const depth = 26 * Math.min(1, sfrac * 3 + 0.25);
          const k = Math.pow(1 - nr.d / W, 1.5);
          const n = j * gw + i;
          carve[n] = Math.max(carve[n], depth * k);
        }
      }
    }
    for (let n = 0; n < N; n++) E[n] -= carve[n];
  }

  if (spec.lake) {
    const L = spec.lake;
    // irregular shoreline radius
    const rAt = (a: number) => L.r * (1 + 0.55 * fbm(Math.cos(a) * 1.3 + 5, Math.sin(a) * 1.3 + 5, seed + 3, 2));
    let lo = Infinity;
    let la = 0;
    for (let k = 0; k < 72; k++) {
      const a = (k / 72) * Math.PI * 2;
      const z = sample(L.x + Math.cos(a) * rAt(a) * 1.15, L.y + Math.sin(a) * rAt(a) * 1.15);
      if (z < lo) {
        lo = z;
        la = a;
      }
    }
    // guarantee a closed basin inside the shoreline
    for (let j = 0; j < gh; j++)
      for (let i = 0; i < gw; i++) {
        const dx = i * cell - L.x;
        const dy = j * cell - L.y;
        const a = Math.atan2(dy, dx);
        const d = Math.hypot(dx, dy) / rAt(a);
        if (d < 1) E[j * gw + i] = Math.min(E[j * gw + i], lo - 2 - (1 - d) * 10);
      }
    lakeLevel = lo - 1;
    const loops = marching(E, gw, gh, cell, lakeLevel);
    let best: Pt[] | null = null;
    for (const lp of loops) {
      if (lp.length > 6 && pointInPoly(L, lp)) {
        if (!best || lp.length < best.length) best = lp;
      }
    }
    lake = best ? chaikin(best, 1) : null;
    // trim inflowing streams at the shore
    if (lake) {
      for (let si = 0; si < streams.length; si++) {
        const st = streams[si];
        const inIdx = st.findIndex((p, i) => i > 2 && pointInPoly(p, lake!));
        if (inIdx > 0) streams[si] = st.slice(0, inIdx + 1);
      }
    }
    // outlet: from the lowest point of the rim, downhill and away
    if (L.outlet && lake) {
      const sx = L.x + Math.cos(la) * rAt(la) * 1.2;
      const sy = L.y + Math.sin(la) * rAt(la) * 1.2;
      // route to the lowest point on the map edge, strongly avoiding climbs
      let target = 0;
      let tz = Infinity;
      for (let n = 0; n < N; n++) {
        const i = n % gw;
        const j = (n - i) / gw;
        if (i !== 0 && j !== 0 && i !== gw - 1 && j !== gh - 1) continue;
        if (E[n] < tz) {
          tz = E[n];
          target = n;
        }
      }
      const start = Math.round(sy / cell) * gw + Math.round(sx / cell);
      const lakeP = lake;
      const path = astar(gw, gh, cell, start, target, (a2, b2, len) => {
        const nb = { x: (b2 % gw) * cell, y: Math.floor(b2 / gw) * cell };
        if (pointInPoly(nb, lakeP)) return Infinity;
        return len + 60 * Math.max(0, E[b2] - E[a2]);
      });
      if (path.length > 3) {
        const st = chaikin(path.map((n) => ({ x: (n % gw) * cell, y: Math.floor(n / gw) * cell })), 2);
        streams.push(st);
        const shore = nearestOnLine({ x: sx, y: sy }, [...lake, lake[0]]).q;
        st.unshift({ x: shore.x, y: shore.y });
        const total = lineLength(st);
        for (let j = 0; j < gh; j++)
          for (let i = 0; i < gw; i++) {
            const p = { x: i * cell, y: j * cell };
            if (pointInPoly(p, lake)) continue;
            const nr = nearestOnLine(p, st);
            if (nr.d >= 13) continue;
            E[j * gw + i] -= 20 * Math.min(1, (nr.along / total) * 3 + 0.3) * Math.pow(1 - nr.d / 13, 1.5);
          }
      }
    }
  }

  const unit: 'm' | 'ft' = spec.imperial ? 'ft' : 'm';
  const k = spec.imperial ? FT : 1;
  const interval = spec.interval ?? (spec.imperial ? 40 : 20);
  const D = k === 1 ? E : E.map((v) => v * k);
  let lo = Infinity;
  let hi = -Infinity;
  for (let n = 0; n < N; n++) {
    lo = Math.min(lo, D[n]);
    hi = Math.max(hi, D[n]);
  }
  const levels: ContourLevel[] = [];
  for (let z = Math.ceil(lo / interval) * interval; z <= hi; z += interval) {
    const lines = marching(D, gw, gh, cell, z).filter((l) => l.length > 2);
    const index = Math.round(z / interval) % 5 === 0;
    levels.push({ z, index, lines, d: lines.map((l) => smoothD(l)).join('') });
  }

  // ---- forest: noise field, thinning above the treeline, padded so loops close
  const F = new Float32Array(N);
  const tl = spec.treeline ?? 9999;
  const thr = spec.forest ?? 0;
  for (let j = 0; j < gh; j++)
    for (let i = 0; i < gw; i++) {
      const n = j * gw + i;
      F[n] = fbm((i * cell) / 55, (j * cell) / 55, seed + 101, 3) + 0.04 - thr - Math.max(0, E[n] - tl) * 0.01;
    }
  if (lake) for (let n = 0; n < N; n++) if (pointInPoly({ x: (n % gw) * cell, y: Math.floor(n / gw) * cell }, lake)) F[n] = -1;
  const pw = gw + 2;
  const ph = gh + 2;
  const P = new Float32Array(pw * ph).fill(-1);
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) P[(j + 1) * pw + i + 1] = F[j * gw + i];
  const forest = marching(P, pw, ph, cell, 0)
    .filter((l) => l.length > 4)
    .map((l) => l.map((p) => ({ x: Math.max(0, Math.min(spec.w, p.x - cell)), y: Math.max(0, Math.min(spec.h, p.y - cell)) })));
  const forestD = forest.map((l) => smoothD(l, true)).join('');

  // ---- road + trails (least effort paths)
  const node = (x: number, y: number) => Math.round(Math.max(0, Math.min(gh - 1, y / cell))) * gw + Math.round(Math.max(0, Math.min(gw - 1, x / cell)));
  const nodePt = (n: number): Pt => ({ x: (n % gw) * cell, y: Math.floor(n / gw) * cell });
  const blocked = (n: number) => !!lake && pointInPoly(nodePt(n), lake);
  const cliffLine = spec.cliff ? [{ x: spec.cliff.a[0], y: spec.cliff.a[1] }, { x: spec.cliff.b[0], y: spec.cliff.b[1] }] : null;
  const pathCost = (k2: number) => (a: number, b: number, len: number) => {
    if (blocked(b)) return Infinity;
    if (cliffLine && segIntersect(nodePt(a), nodePt(b), cliffLine[0], cliffLine[1])) return Infinity;
    const g = (E[b] - E[a]) / (len * spec.mPerU);
    return len * (1 + k2 * g * g) + (k2 > 200 ? 0 : len * 0.02);
  };
  let road: Pt[] = [];
  if (spec.road) {
    const p = astar(gw, gh, cell, node(0, spec.road.y0), node(spec.w, spec.road.y1), pathCost(900));
    road = chaikin(p.map(nodePt), 3);
  }
  const peaks: Peak[] = spec.peaks.map((p) => {
    // climb to the true local max near the spec centre
    let n = node(p.x, p.y);
    for (let it = 0; it < 60; it++) {
      const x = n % gw;
      const y = (n - x) / gw;
      let best = n;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= gw || ny >= gh) continue;
          const m = ny * gw + nx;
          if (E[m] > E[best]) best = m;
        }
      if (best === n) break;
      n = best;
    }
    // sub-cell refine: sample a small neighbourhood
    const c = nodePt(n);
    let bx = c.x;
    let by = c.y;
    let bz = sample(c.x, c.y);
    for (let dy = -3; dy <= 3; dy++)
      for (let dx = -3; dx <= 3; dx++) {
        const z = sample(c.x + dx, c.y + dy);
        if (z > bz) {
          bz = z;
          bx = c.x + dx;
          by = c.y + dy;
        }
      }
    const zz = bz * k;
    return { x: bx, y: by, z: zz, label: Math.round(zz) };
  });
  const trails: { name: string; pts: Pt[] }[] = [];
  const endPt = (e: TrailEnd): Pt => {
    if (Array.isArray(e)) return { x: e[0], y: e[1] };
    if ('peak' in e) return peaks[e.peak];
    if ('road' in e) return pointAlong(road, lineLength(road) * e.road);
    const t = trails[e.trail];
    return pointAlong(t.pts, lineLength(t.pts) * e.at);
  };
  for (const t of spec.trails ?? []) {
    const a = endPt(t.from);
    const b = endPt(t.to);
    const p = astar(gw, gh, cell, node(a.x, a.y), node(b.x, b.y), pathCost(t.steep ?? 30));
    const pts = chaikin(p.map(nodePt), 2);
    pts[0] = { x: a.x, y: a.y };
    pts[pts.length - 1] = { x: b.x, y: b.y };
    trails.push({ name: t.name, pts });
  }

  // ---- saddle between the two main peaks: widest (max-min) path
  let saddle: (Pt & { z: number }) | null = null;
  if (peaks.length >= 2) {
    const s0 = node(peaks[0].x, peaks[0].y);
    const s1 = node(peaks[1].x, peaks[1].y);
    const best = new Float64Array(N).fill(-Infinity);
    const came = new Int32Array(N).fill(-1);
    const done = new Uint8Array(N);
    best[s0] = E[s0];
    // simple O(N log N) via sorted frontier array (binary heap on -best)
    const heap: number[] = [s0];
    const up = (i: number) => {
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (best[heap[p]] >= best[heap[i]]) break;
        [heap[p], heap[i]] = [heap[i], heap[p]];
        i = p;
      }
    };
    const pop = () => {
      const top = heap[0];
      const last = heap.pop()!;
      if (heap.length) {
        heap[0] = last;
        let i = 0;
        for (;;) {
          const l = i * 2 + 1;
          const r = l + 1;
          let m = i;
          if (l < heap.length && best[heap[l]] > best[heap[m]]) m = l;
          if (r < heap.length && best[heap[r]] > best[heap[m]]) m = r;
          if (m === i) break;
          [heap[m], heap[i]] = [heap[i], heap[m]];
          i = m;
        }
      }
      return top;
    };
    while (heap.length) {
      const n = pop();
      if (done[n]) continue;
      done[n] = 1;
      if (n === s1) break;
      const x = n % gw;
      const y = (n - x) / gw;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= gw || ny >= gh) continue;
          const m = ny * gw + nx;
          const v = Math.min(best[n], E[m]);
          if (v > best[m]) {
            best[m] = v;
            came[m] = n;
            heap.push(m);
            up(heap.length - 1);
          }
        }
    }
    let c = s1;
    let low = Infinity;
    let at = s1;
    while (c >= 0 && c !== s0) {
      if (E[c] < low) {
        low = E[c];
        at = c;
      }
      c = came[c];
    }
    if (isFinite(low)) {
      const p = nodePt(at);
      saddle = { x: p.x, y: p.y, z: low * k };
    }
  }

  const buildings = (spec.buildings ?? []).map(([x, y]) => ({ x, y }));
  return {
    spec,
    w: spec.w,
    h: spec.h,
    cell,
    gw,
    gh,
    E,
    F,
    unit,
    interval,
    levels,
    streams,
    lake,
    lakeLevel,
    forest,
    forestD,
    road,
    trails,
    buildings,
    peaks,
    saddle,
    cliff: cliffLine,
    zMin: lo,
    zMax: hi,
  };
}

/** Index contour labels: a few points along the longest index lines, angle kept upright. */
export function indexLabels(m: TopoMap) {
  const out: { x: number; y: number; ang: number; text: string }[] = [];
  for (const lv of m.levels) {
    if (!lv.index) continue;
    const lines = lv.lines.filter((l) => lineLength(l) > 50).sort((a, b) => lineLength(b) - lineLength(a));
    for (const l of lines.slice(0, 2)) {
      const L = lineLength(l);
      const fracs = L > 260 ? [0.3, 0.72] : [0.5];
      for (const f of fracs) {
        const p = pointAlong(l, L * f);
        if (p.x < 12 || p.x > m.w - 12 || p.y < 10 || p.y > m.h - 10) continue;
        let a = (p.ang * 180) / Math.PI;
        if (a > 90) a -= 180;
        if (a < -90) a += 180;
        if (out.some((o) => Math.hypot(o.x - p.x, o.y - p.y) < 30)) continue;
        out.push({ x: p.x, y: p.y, ang: a, text: `${lv.z}` });
      }
    }
  }
  return out;
}

/** Elevation profile (display units) along a straight line, n samples. */
export function profile(m: TopoMap, a: Pt, b: Pt, n = 40) {
  const out: number[] = [];
  for (let i = 0; i <= n; i++) out.push(zAt(m, a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n));
  return out;
}

/** Along-trail grade (display units per meter) between samples spaced `step` units, returned with positions. */
export function trailGrades(m: TopoMap, line: Pt[], step = 6) {
  const L = lineLength(line);
  const out: { s: number; p: Pt; grade: number }[] = [];
  for (let s = step / 2; s < L - step / 2; s += step / 2) {
    const a = pointAlong(line, s - step / 2);
    const b = pointAlong(line, s + step / 2);
    const g = Math.abs(elevAt(m, b.x, b.y) - elevAt(m, a.x, a.y)) / (step * m.spec.mPerU);
    out.push({ s, p: pointAlong(line, s), grade: g });
  }
  return out;
}
