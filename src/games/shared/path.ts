import type { Pt } from './scene';

/** Dense polyline through control points (uniform Catmull-Rom), roughly `step` units apart. */
export function catmull(ctrl: Pt[], step = 6): Pt[] {
  if (ctrl.length < 2) return ctrl.slice();
  const out: Pt[] = [ctrl[0]];
  const P = (i: number) => ctrl[Math.max(0, Math.min(ctrl.length - 1, i))];
  for (let i = 0; i < ctrl.length - 1; i++) {
    const p0 = P(i - 1);
    const p1 = P(i);
    const p2 = P(i + 1);
    const p3 = P(i + 2);
    const n = Math.max(2, Math.ceil(Math.hypot(p2.x - p1.x, p2.y - p1.y) / step));
    for (let k = 1; k <= n; k++) {
      const t = k / n;
      const t2 = t * t;
      const t3 = t2 * t;
      out.push({
        x: 0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
        y: 0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
      });
    }
  }
  return out;
}

export function polyLen(pts: Pt[]) {
  let L = 0;
  for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  return L;
}

/** Even arc-length resampling into exactly n points (first and last kept). */
export function resampleN(pts: Pt[], n: number): Pt[] {
  const t = new Track(pts);
  return Array.from({ length: n }, (_, i) => t.at((t.len * i) / (n - 1)));
}

/** A polyline you can sample by arc length and project a finger onto. */
export class Track {
  pts: Pt[];
  cum: number[];
  len: number;

  constructor(pts: Pt[]) {
    this.pts = pts;
    this.cum = [0];
    for (let i = 1; i < pts.length; i++) this.cum.push(this.cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
    this.len = this.cum[this.cum.length - 1];
  }

  private seg(s: number) {
    const c = this.cum;
    let lo = 0;
    let hi = c.length - 1;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (c[m] <= s) lo = m;
      else hi = m;
    }
    return lo;
  }

  at(s: number): Pt {
    const p = this.pts;
    if (p.length === 1 || s <= 0) return p[0];
    if (s >= this.len) return p[p.length - 1];
    const i = this.seg(s);
    const L = this.cum[i + 1] - this.cum[i] || 1;
    const t = (s - this.cum[i]) / L;
    return { x: p[i].x + (p[i + 1].x - p[i].x) * t, y: p[i].y + (p[i + 1].y - p[i].y) * t };
  }

  /** Points from the start up to arc length s (the last one interpolated). */
  upTo(s: number): Pt[] {
    if (s <= 0) return [this.pts[0]];
    if (s >= this.len) return this.pts.slice();
    const i = this.seg(s);
    return [...this.pts.slice(0, i + 1), this.at(s)];
  }

  /** Points from arc length s to the end. */
  from(s: number): Pt[] {
    if (s <= 0) return this.pts.slice();
    if (s >= this.len) return [this.pts[this.pts.length - 1]];
    const i = this.seg(s);
    return [this.at(s), ...this.pts.slice(i + 1)];
  }

  /**
   * Arc length of the point on the track nearest q, searching only within `win` of `s0`,
   * so the hand can't jump across a loop to another part of the track.
   */
  project(q: Pt, s0 = 0, win = Infinity): { s: number; d: number } {
    const p = this.pts;
    let best = { s: Math.max(0, Math.min(this.len, s0)), d: Infinity };
    for (let i = 0; i < p.length - 1; i++) {
      if (this.cum[i + 1] < s0 - win || this.cum[i] > s0 + win) continue;
      const ax = p[i].x;
      const ay = p[i].y;
      const vx = p[i + 1].x - ax;
      const vy = p[i + 1].y - ay;
      const L2 = vx * vx + vy * vy || 1;
      const t = Math.max(0, Math.min(1, ((q.x - ax) * vx + (q.y - ay) * vy) / L2));
      const d = Math.hypot(ax + vx * t - q.x, ay + vy * t - q.y);
      if (d < best.d) {
        const s = this.cum[i] + (this.cum[i + 1] - this.cum[i]) * t;
        best = { s: Math.max(s0 - win, Math.min(s0 + win, s)), d };
      }
    }
    return best;
  }
}
