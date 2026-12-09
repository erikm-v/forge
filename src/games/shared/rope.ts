import type { Pt } from './scene';

/**
 * Verlet rope / cable. Particles joined by distance constraints. Top-down "on a table"
 * by default (no gravity, high friction) so the rope stays where you put it; set
 * `gravity` for hanging cables.
 */
export type RopeOpts = {
  segLen: number;
  /** velocity retained per frame (0..1). 0.8 = lies on a table, 0.98 = swings */
  damping?: number;
  gravity?: number;
  iterations?: number;
  /** keep particles inside this rect */
  bounds?: { x0: number; y0: number; x1: number; y1: number };
  /** bending stiffness 0..1: resists sharp kinks so loops stay open like real rope */
  stiffness?: number;
  /** cap on per-frame particle travel (kills explosions when constraints fight); 0 = off */
  maxSpeed?: number;
  /** how far the held particle may travel towards the finger per frame; 0 = unlimited */
  maxHoldStep?: number;
  /** table friction: a particle that would move less than this per frame stays put (0 = off) */
  staticFriction?: number;
};

export class Rope {
  x: Float32Array;
  y: Float32Array;
  px: Float32Array;
  py: Float32Array;
  pinned: Uint8Array;
  rest: Float32Array;
  n: number;
  private sx: Float32Array;
  private sy: Float32Array;
  opts: Required<Omit<RopeOpts, 'bounds'>> & { bounds?: RopeOpts['bounds'] };
  /** index currently held by a finger, or -1 */
  held = -1;
  holdTarget: Pt = { x: 0, y: 0 };
  /** extra pairwise joins (e.g. a crossing that has been locked) */
  joins: { a: number; b: number }[] = [];

  constructor(points: Pt[], opts: RopeOpts) {
    this.n = points.length;
    this.x = new Float32Array(this.n);
    this.y = new Float32Array(this.n);
    this.px = new Float32Array(this.n);
    this.py = new Float32Array(this.n);
    this.pinned = new Uint8Array(this.n);
    this.rest = new Float32Array(Math.max(0, this.n - 1));
    this.sx = new Float32Array(this.n);
    this.sy = new Float32Array(this.n);
    points.forEach((p, i) => {
      this.x[i] = this.px[i] = p.x;
      this.y[i] = this.py[i] = p.y;
    });
    this.rest.fill(opts.segLen);
    this.opts = { damping: 0.8, gravity: 0, iterations: 18, stiffness: 0, maxSpeed: 0, maxHoldStep: 0, staticFriction: 0, ...opts };
  }

  /** Straight line of n points from a towards b, segLen apart (can fold back with `bend`). */
  static line(a: Pt, dir: Pt, n: number, segLen: number): Pt[] {
    const m = Math.hypot(dir.x, dir.y) || 1;
    return Array.from({ length: n }, (_, i) => ({ x: a.x + (dir.x / m) * segLen * i, y: a.y + (dir.y / m) * segLen * i }));
  }

  /** Follows a polyline path, resampled at segLen. */
  static along(path: Pt[], n: number, segLen: number): Pt[] {
    const out: Pt[] = [path[0]];
    let seg = 0;
    let t = 0;
    let cur = path[0];
    while (out.length < n) {
      let need = segLen;
      while (need > 0) {
        if (seg >= path.length - 1) {
          const a = path[path.length - 2] ?? path[0];
          const b = path[path.length - 1];
          const m = Math.hypot(b.x - a.x, b.y - a.y) || 1;
          cur = { x: cur.x + ((b.x - a.x) / m) * need, y: cur.y + ((b.y - a.y) / m) * need };
          need = 0;
          break;
        }
        const a = path[seg];
        const b = path[seg + 1];
        const L = Math.hypot(b.x - a.x, b.y - a.y);
        const left = L * (1 - t);
        if (left >= need) {
          t += need / L;
          cur = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
          need = 0;
        } else {
          need -= left;
          seg++;
          t = 0;
          cur = path[seg];
        }
      }
      out.push(cur);
    }
    return out;
  }

  p(i: number): Pt {
    return { x: this.x[i], y: this.y[i] };
  }

  points(): Pt[] {
    const out: Pt[] = new Array(this.n);
    for (let i = 0; i < this.n; i++) out[i] = { x: this.x[i], y: this.y[i] };
    return out;
  }

  pin(i: number, at?: Pt) {
    this.pinned[i] = 1;
    if (at) this.place(i, at);
  }

  unpin(i: number) {
    this.pinned[i] = 0;
  }

  place(i: number, at: Pt) {
    this.x[i] = this.px[i] = at.x;
    this.y[i] = this.py[i] = at.y;
  }

  /** Nearest particle to p within radius (optionally limited to a set of indices). */
  nearest(p: Pt, radius: number, only?: (i: number) => boolean) {
    let best = -1;
    let bd = radius;
    for (let i = 0; i < this.n; i++) {
      if (only && !only(i)) continue;
      const d = Math.hypot(this.x[i] - p.x, this.y[i] - p.y);
      if (d < bd) {
        bd = d;
        best = i;
      }
    }
    return best;
  }

  grab(i: number, p: Pt) {
    this.held = i;
    this.holdTarget = { ...p };
  }

  drag(p: Pt) {
    this.holdTarget = { ...p };
  }

  release() {
    this.held = -1;
  }

  /** Total stretch beyond rest length, in units (0 when slack). */
  tension(from = 0, to = this.n - 1) {
    let s = 0;
    for (let i = from; i < to; i++) {
      const d = Math.hypot(this.x[i + 1] - this.x[i], this.y[i + 1] - this.y[i]);
      s += Math.max(0, d - this.rest[i]);
    }
    return s;
  }

  length(from = 0, to = this.n - 1) {
    let s = 0;
    for (let i = from; i < to; i++) s += Math.hypot(this.x[i + 1] - this.x[i], this.y[i + 1] - this.y[i]);
    return s;
  }

  /** Integrate + satisfy constraints. `extra` runs inside each iteration (for custom constraints). */
  step(dt: number, extra?: () => void) {
    const { damping, gravity, iterations, bounds, maxSpeed, maxHoldStep, staticFriction } = this.opts;
    this.sx.set(this.x);
    this.sy.set(this.y);
    const k = Math.min(1, dt * 60);
    const damp = Math.pow(damping, k);
    let goal = this.holdTarget;
    if (this.held >= 0 && maxHoldStep > 0) {
      // the finger can teleport between frames; the rope follows at a bounded speed
      const h = this.held;
      const dx = goal.x - this.x[h];
      const dy = goal.y - this.y[h];
      const d = Math.hypot(dx, dy);
      if (d > maxHoldStep) goal = { x: this.x[h] + (dx / d) * maxHoldStep, y: this.y[h] + (dy / d) * maxHoldStep };
    }
    for (let i = 0; i < this.n; i++) {
      if (this.pinned[i] || i === this.held) {
        this.px[i] = this.x[i];
        this.py[i] = this.y[i];
        continue;
      }
      let vx = (this.x[i] - this.px[i]) * damp;
      let vy = (this.y[i] - this.py[i]) * damp;
      if (maxSpeed > 0) {
        const v = Math.hypot(vx, vy);
        if (v > maxSpeed) {
          vx *= maxSpeed / v;
          vy *= maxSpeed / v;
        }
      }
      this.px[i] = this.x[i];
      this.py[i] = this.y[i];
      this.x[i] += vx;
      this.y[i] += vy + gravity * dt * dt;
    }
    for (let it = 0; it < iterations; it++) {
      if (this.held >= 0) {
        // finger drags firmly but not infinitely fast (avoids tunnelling spikes)
        const h = this.held;
        this.x[h] += (goal.x - this.x[h]) * 0.6;
        this.y[h] += (goal.y - this.y[h]) * 0.6;
      }
      for (let i = 0; i < this.n - 1; i++) this.solve(i, i + 1, this.rest[i]);
      if (this.opts.stiffness > 0) {
        // min-distance between i and i+2: allows curves (down to ~70° per joint), blocks hairpins
        for (let i = 0; i < this.n - 2; i++) {
          const min = (this.rest[i] + this.rest[i + 1]) * 0.82;
          const dx = this.x[i + 2] - this.x[i];
          const dy = this.y[i + 2] - this.y[i];
          const d = Math.hypot(dx, dy);
          if (d < min) this.solve(i, i + 2, d + (min - d) * this.opts.stiffness);
        }
      }
      for (const j of this.joins) this.solve(j.a, j.b, 0);
      extra?.();
      if (bounds) {
        for (let i = 0; i < this.n; i++) {
          this.x[i] = Math.max(bounds.x0, Math.min(bounds.x1, this.x[i]));
          this.y[i] = Math.max(bounds.y0, Math.min(bounds.y1, this.y[i]));
        }
      }
    }
    if (staticFriction > 0) {
      // small residual corrections from competing constraints would otherwise make a rope
      // that's lying still creep across the table; friction holds it
      for (let i = 0; i < this.n; i++) {
        if (i === this.held) continue;
        const dx = this.x[i] - this.sx[i];
        const dy = this.y[i] - this.sy[i];
        if (dx * dx + dy * dy < staticFriction * staticFriction) {
          this.x[i] = this.px[i] = this.sx[i];
          this.y[i] = this.py[i] = this.sy[i];
        }
      }
    }
  }

  private inv(i: number) {
    return this.pinned[i] || i === this.held ? 0 : 1;
  }

  solve(a: number, b: number, rest: number) {
    const dx = this.x[b] - this.x[a];
    const dy = this.y[b] - this.y[a];
    const d = Math.hypot(dx, dy) || 1e-6;
    const wa = this.inv(a);
    const wb = this.inv(b);
    const w = wa + wb;
    if (w === 0) return;
    const diff = (d - rest) / d / w;
    this.x[a] += dx * diff * wa;
    this.y[a] += dy * diff * wa;
    this.x[b] -= dx * diff * wb;
    this.y[b] -= dy * diff * wb;
  }

  /** Pull the point at fractional index s (between floor(s) and floor(s)+1) towards target with stiffness k; returns correction applied. */
  pullAt(s: number, target: Pt, k = 1): Pt {
    const i = Math.max(0, Math.min(this.n - 2, Math.floor(s)));
    const t = Math.max(0, Math.min(1, s - i));
    const cx = this.x[i] + (this.x[i + 1] - this.x[i]) * t;
    const cy = this.y[i] + (this.y[i + 1] - this.y[i]) * t;
    const ex = (target.x - cx) * k;
    const ey = (target.y - cy) * k;
    const wa = this.inv(i) * (1 - t);
    const wb = this.inv(i + 1) * t;
    const w = wa * wa + wb * wb;
    if (w < 1e-6) return { x: 0, y: 0 };
    this.x[i] += (ex * wa) / w;
    this.y[i] += (ey * wa) / w;
    this.x[i + 1] += (ex * wb) / w;
    this.y[i + 1] += (ey * wb) / w;
    return { x: ex, y: ey };
  }

  /** Closest fractional index to p, searching segments [from, to). */
  closestS(p: Pt, from: number, to: number) {
    let best = from;
    let bd = Infinity;
    const lo = Math.max(0, Math.floor(from));
    const hi = Math.min(this.n - 1, Math.ceil(to));
    for (let i = lo; i < hi; i++) {
      const ax = this.x[i];
      const ay = this.y[i];
      const bx = this.x[i + 1];
      const by = this.y[i + 1];
      const L2 = (bx - ax) ** 2 + (by - ay) ** 2 || 1e-6;
      const t = Math.max(0, Math.min(1, ((p.x - ax) * (bx - ax) + (p.y - ay) * (by - ay)) / L2));
      const d = Math.hypot(ax + (bx - ax) * t - p.x, ay + (by - ay) * t - p.y);
      if (d < bd) {
        bd = d;
        best = i + t;
      }
    }
    return { s: best, d: bd };
  }
}

/** Smooth SVG path through points (Catmull-Rom → cubic Bézier). */
export function smoothPath(pts: Pt[], from = 0, to = pts.length - 1) {
  if (to - from < 1) return '';
  const P = (i: number) => pts[Math.max(from, Math.min(to, i))];
  let d = `M${P(from).x.toFixed(2)},${P(from).y.toFixed(2)}`;
  for (let i = from; i < to; i++) {
    const p0 = P(i - 1);
    const p1 = P(i);
    const p2 = P(i + 1);
    const p3 = P(i + 2);
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C${c1x.toFixed(2)},${c1y.toFixed(2)} ${c2x.toFixed(2)},${c2y.toFixed(2)} ${p2.x.toFixed(2)},${p2.y.toFixed(2)}`;
  }
  return d;
}

/** Resample the rope to even spacing so the curve has no kinks where differently-spaced parts meet. */
export function evenRope(src: Pt[], zIn: number[], step = 4): { pts: Pt[]; z: number[] } {
  const cum = [0];
  for (let i = 1; i < src.length; i++) cum.push(cum[i - 1] + Math.hypot(src[i].x - src[i - 1].x, src[i].y - src[i - 1].y));
  const L = cum[cum.length - 1];
  const n = Math.max(2, Math.round(L / step) + 1);
  const pts: Pt[] = [];
  const z: number[] = [];
  let j = 0;
  for (let k = 0; k < n; k++) {
    const s = (L * k) / (n - 1);
    while (j < src.length - 2 && cum[j + 1] < s) j++;
    const seg = cum[j + 1] - cum[j] || 1;
    const t = Math.max(0, Math.min(1, (s - cum[j]) / seg));
    pts.push({ x: src[j].x + (src[j + 1].x - src[j].x) * t, y: src[j].y + (src[j + 1].y - src[j].y) * t });
    z.push(t < 0.5 ? zIn[j] : zIn[j + 1]);
  }
  return { pts, z };
}

/** Smooth curve over pts[from..to], with tangents taken from the whole rope so pieces line up exactly. */
export function curveSeg(pts: Pt[], from: number, to: number) {
  if (to - from < 1) return '';
  const P = (i: number) => pts[Math.max(0, Math.min(pts.length - 1, i))];
  let d = `M${P(from).x.toFixed(2)},${P(from).y.toFixed(2)}`;
  for (let i = from; i < to; i++) {
    const p0 = P(i - 1);
    const p1 = P(i);
    const p2 = P(i + 1);
    const p3 = P(i + 2);
    d += ` C${(p1.x + (p2.x - p0.x) / 6).toFixed(2)},${(p1.y + (p2.y - p0.y) / 6).toFixed(2)} ${(p2.x - (p3.x - p1.x) / 6).toFixed(2)},${(p2.y - (p3.y - p1.y) / 6).toFixed(2)} ${p2.x.toFixed(2)},${p2.y.toFixed(2)}`;
  }
  return d;
}

