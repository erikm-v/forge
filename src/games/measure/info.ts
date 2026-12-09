import type { Pt } from '../shared/scene';
import { dist } from '../shared/scene';
import {
  CU_Y,
  FE,
  K,
  NE,
  OBY0,
  OBY1,
  RE,
  SAW_ICON,
  SQ_ICON,
  TPL_Y0,
  TPL_Y1,
  VBW,
  boardEnd,
  bx,
  casePos,
  onSquare,
  ov,
  ovs,
  sawInTray,
  sqInTray,
  tplLen,
  type St,
} from './sim';

const within = (p: Pt, x0: number, y0: number, x1: number, y1: number) => p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1;

/** What is under this point (viewBox units)? Reads the live positions of tape, saw, square and marks. */
export function measureInfo(s: St, p: Pt): string | null {
  const c = s.c;
  // ---------------- overview strip (whole board, tiny)
  if (p.y < CU_Y) {
    if (within(p, 4, 2, 240, 28) && p.y < 28) return c.template ? 'old-shelf' : c.targets.length > 1 ? 'kerf' : 'cut-list';
    if (!c.template) {
      const cp = casePos(s);
      if (Math.abs(p.x - cp.x) < 22 && Math.abs(p.y - cp.y) < 24) return 'tape-measure';
      if (s.hooked && within(p, ov(s, s.z) - 6, OBY0 - 6, ov(s, s.z) + 6, OBY1)) return 'tape-hook';
    } else {
      if (within(p, ov(s, 0) - 12, TPL_Y0 - 6, ov(s, 0) + 2, OBY1 + 6)) return 'stop-block';
      if (within(p, ov(s, s.m) - 6, TPL_Y0 - 8, ov(s, s.m + tplLen(s)) + 6, TPL_Y1 + 8)) return 'old-shelf';
    }
    const lensW = (VBW / K) * ovs(s);
    if (within(p, ov(s, s.vx) - lensW / 2 - 4, OBY0 - 16, ov(s, s.vx) + lensW / 2 + 4, OBY1 + 16) && (p.y < OBY0 || p.y > OBY1)) return 'loupe';
    if (within(p, ov(s, 0), OBY0, ov(s, boardEnd(s)), OBY1)) return 'board';
    return null;
  }

  // ---------------- close-up
  const X = (b: number) => bx(s, b);
  // saw (handle or blade)
  if (s.saw.on) {
    const sx = X(s.saw.b);
    const onHandle = Math.abs(p.x - sx) < 28 && Math.abs(p.y - (s.saw.hy + 8)) < 44;
    const onBlade = Math.abs(p.x - sx) < 14 && p.y < s.saw.hy && p.y > CU_Y;
    if (onHandle || onBlade) return 'saw';
  }
  if (sawInTray(s) && dist(p, SAW_ICON) < 36) return 'saw';
  // speed square: the fence lip first
  if (s.sq.on && !sqInTray(s)) {
    if (onSquare(s, p, true)) return 'square-fence';
    if (onSquare(s, p)) return 'speed-square';
  }
  if (sqInTray(s) && dist(p, SQ_ICON) < 34) return 'speed-square';
  // kerf cuts already sawn
  for (const cut of s.cuts) {
    if (within(p, X(cut.lineB) - c.kerf * K, FE, X(cut.lineB) + c.kerf * K, NE)) return 'kerf';
  }
  // pencil marks
  const near = (q: { b: number; y: number }) => Math.hypot(X(q.b) - p.x, q.y - p.y) < 11;
  for (let i = s.strokes.length - 1; i >= 0; i--) {
    const k = s.strokes[i];
    if (!k.pts.length || k.kind === 'stray') continue;
    if (k.pts.some(near)) return k.kind === 'v' ? 'v-mark' : k.kind === 'x' ? 'waste-side' : 'cut-line';
  }
  // tolerance gauge after the final measure
  if (s.stage !== 'won' && s.verifyT >= 0 && within(p, 70, CU_Y + 26 - 14, 290, CU_Y + 26 + 40)) return 'tolerance';
  // old shelf + stop block (template variant)
  if (c.template) {
    if (within(p, X(0) - 34, FE - 50, X(0), NE)) return 'stop-block';
    if (within(p, X(s.m), FE - 44, X(s.m + tplLen(s)), FE - 2)) return 'old-shelf';
  }
  // tape: hook, case, blade
  if (!c.template && s.hooked) {
    if (within(p, X(s.z) - 12, FE - 8, X(s.z) + 5, RE + 6)) return 'tape-hook';
    if (within(p, X(s.m) + 40, FE - 52, X(s.m) + 80, FE - 36)) return 'tape-lock';
    if (within(p, X(s.m) - 4, FE - 40, X(s.m) + 330, RE + 46)) return 'tape-measure';
    if (within(p, X(Math.max(0, s.z)), FE - 2, X(s.m), RE)) return 'tape-ticks';
  }
  // the board itself (and knots in it)
  if (within(p, X(0), FE, X(boardEnd(s)), NE)) {
    for (const b of [180, 455, 690, 905]) {
      if (Math.hypot(X(b) - p.x, FE + 70 + (b % 3) * 70 - p.y) < 13) return 'knot';
    }
    return 'board';
  }
  return null;
}
