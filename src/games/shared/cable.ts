import type { Pt } from './scene';

export type CableOpts = {
  segLen: number;
  bounds?: { x0: number; y0: number; x1: number; y1: number };
  /** 0..1: how much a pulled section straightens out behind the hand (cold, stiff leads) */
  stiffness?: number;
};

/**
 * Kinematic cable — no physics integration at all, so nothing can jitter, creep, whip or
 * snap. The held point goes exactly where the finger is; the rest of the cable only moves
 * when a section is pulled taut, and then it follows the hand like a lead being dragged
 * across the ground (follow-the-leader). Slack sections stay exactly where they were put.
 * Pinned points never move; a hand pulling between pins is limited to the cable's reach.
 */
export class Cable {
  x: Float32Array;
  y: Float32Array;
  pinned: Uint8Array;
  n: number;
  held = -1;
  opts: CableOpts;

  constructor(points: Pt[], opts: CableOpts) {
    this.n = points.length;
    this.x = new Float32Array(this.n);
    this.y = new Float32Array(this.n);
    this.pinned = new Uint8Array(this.n);
    points.forEach((p, i) => {
      this.x[i] = p.x;
      this.y[i] = p.y;
    });
    this.opts = opts;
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
    if (at) this.place(i, at);
    this.pinned[i] = 1;
  }

  unpin(i: number) {
    this.pinned[i] = 0;
  }

  /** Put point i somewhere and let the cable follow. */
  place(i: number, at: Pt) {
    const was = this.pinned[i];
    this.pinned[i] = 0;
    this.moveTo(i, at);
    this.pinned[i] = was;
  }

  grab(i: number, p: Pt) {
    this.held = i;
    this.moveTo(i, p);
  }

  drag(p: Pt) {
    if (this.held >= 0) this.moveTo(this.held, p);
  }

  release() {
    this.held = -1;
  }

  /** Nothing to integrate — kept so callers can tick it like the old rope. */
  step(dt: number) {
    void dt;
  }

  private clampBounds(p: Pt): Pt {
    const B = this.opts.bounds;
    if (!B) return p;
    return { x: Math.max(B.x0, Math.min(B.x1, p.x)), y: Math.max(B.y0, Math.min(B.y1, p.y)) };
  }

  /** Nearest pinned point on each side of i (or -1). */
  private pinsAround(i: number) {
    let lo = -1;
    let hi = -1;
    for (let k = i - 1; k >= 0; k--)
      if (this.pinned[k]) {
        lo = k;
        break;
      }
    for (let k = i + 1; k < this.n; k++)
      if (this.pinned[k]) {
        hi = k;
        break;
      }
    return { lo, hi };
  }

  private moveTo(i: number, target: Pt) {
    if (this.pinned[i]) return;
    const L = this.opts.segLen;
    let q = this.clampBounds(target);
    // a hand between pins can only reach as far as the cable allows
    const { lo, hi } = this.pinsAround(i);
    for (let pass = 0; pass < 3; pass++) {
      for (const k of [lo, hi]) {
        if (k < 0) continue;
        const max = Math.abs(i - k) * L * 0.985;
        const a = this.p(k);
        const d = Math.hypot(q.x - a.x, q.y - a.y);
        if (d > max) q = { x: a.x + ((q.x - a.x) / d) * max, y: a.y + ((q.y - a.y) / d) * max };
      }
    }
    this.x[i] = q.x;
    this.y[i] = q.y;
    // pull taut sections along behind the hand, outwards in both directions
    this.follow(i, 1, hi);
    this.follow(i, -1, lo);
    // a section between the hand and a pin: settle it from the pin's side as well
    if (hi >= 0) {
      this.follow(hi, -1, i);
      this.follow(i, 1, hi);
    }
    if (lo >= 0) {
      this.follow(lo, 1, i);
      this.follow(i, -1, lo);
    }
  }

  /** Follow-the-leader from `from` in direction `dir`, stopping before index `stop` (or the end). */
  private follow(from: number, dir: 1 | -1, stop: number) {
    const L = this.opts.segLen;
    const st = this.opts.stiffness ?? 0;
    const end = stop >= 0 ? stop : dir > 0 ? this.n : -1;
    for (let k = from + dir; k !== end && k >= 0 && k < this.n; k += dir) {
      if (this.pinned[k]) break;
      const px = this.x[k - dir];
      const py = this.y[k - dir];
      const dx = this.x[k] - px;
      const dy = this.y[k] - py;
      const d = Math.hypot(dx, dy);
      if (d <= L) break; // slack from here on: the rest stays where it lies
      let tx = px + (dx / d) * L;
      let ty = py + (dy / d) * L;
      if (st > 0) {
        // stiff leads carry on in the direction of the segment before (less kinking)
        const b = k - 2 * dir;
        if (b >= 0 && b < this.n) {
          const ux = px - this.x[b];
          const uy = py - this.y[b];
          const um = Math.hypot(ux, uy) || 1;
          tx += (px + (ux / um) * L - tx) * st * 0.5;
          ty += (py + (uy / um) * L - ty) * st * 0.5;
        }
      }
      const q = this.clampBounds({ x: tx, y: ty });
      this.x[k] = q.x;
      this.y[k] = q.y;
    }
  }
}
