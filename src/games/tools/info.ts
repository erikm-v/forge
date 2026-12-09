import { dist, type Pt } from '../shared/scene';
import {
  BOARD,
  JOB_TOP,
  MM_PX,
  NAIL,
  NUT,
  NUT_S,
  PEG_H,
  POST,
  SCREW,
  SHELF,
  CLUTCH,
  driveHeadTop,
  hitTool,
  job,
  nailLen,
  nailTop,
  nutMM,
  pilotBand,
  postTop,
  screwHead,
  screwHeadTop,
  screwLen,
  shelfAngle,
  toLocal,
  type Sim,
  type ToolId,
} from './sim';

/** glossary key for each tool on the pegboard */
const TOOL_KEY: Record<ToolId, string> = {
  ph1: 'sd-ph1',
  ph2: 'sd-ph2',
  ph2s: 'sd-ph2s',
  flat: 'sd-flat',
  t25: 'sd-t25',
  knife: 'utility-knife',
  pliers: 'pliers',
  hammer: 'claw-hammer',
  tape: 'tape-measure',
  level: 'spirit-level',
  w10: 'w-10',
  w12: 'w-12',
  w13: 'w-13',
  w17: 'w-17',
  wi12: 'w-i12',
  wi916: 'w-i916',
  ratchet: 'ratchet',
  drill: 'drill',
  driver: 'driver',
  impact: 'impact-driver',
};

const within = (p: Pt, x0: number, y0: number, x1: number, y1: number) => p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1;

/** What is under this point (viewBox units)? Uses the current tool poses and job geometry. */
export function toolsInfo(s: Sim, p: Pt): string | null {
  const j = job(s);
  const isDrive = j === 'drive' && s.phase !== 'pick' && s.using === 'driver';
  const tool = (state: 'held' | 'use' | 'peg') => {
    for (let i = s.tools.length - 1; i >= 0; i--) {
      const t = s.tools[i];
      if (t.state === state && hitTool(p, t.id, t.pose, 2)) return TOOL_KEY[t.id];
    }
    return null;
  };
  // topmost first: held tool, clutch dial, tool in use, pegboard tools
  const held = tool('held');
  if (held) return held;
  if (isDrive && dist(p, CLUTCH) < CLUTCH.r + 4) return 'clutch-ring';
  const use = tool('use');
  if (use) return use;
  const peg = tool('peg');
  if (peg) return peg;
  if (p.y < PEG_H) return 'pegboard';
  if (p.y < JOB_TOP) return null;

  // the workpiece for the current job
  switch (j) {
    case 'level': {
      if (s.vr?.plumb) {
        const top = postTop(s);
        const a = Math.atan2(top.y - POST.y, top.x - POST.x) + Math.PI / 2;
        const l = toLocal(p, { x: POST.x, y: POST.y, a, s: 1 });
        return within(l, -18, -POST.len - 4, 18, 26) ? 'fence-post' : null;
      }
      const l = toLocal(p, { x: SHELF.x, y: SHELF.y, a: shelfAngle(s), s: 1 });
      if (within(l, -18, -14, SHELF.len + 4, 14)) return 'shelf';
      if (within(p, SHELF.x - 18, SHELF.y - 14, SHELF.x + 52, SHELF.y + 72)) return 'bracket';
      return null;
    }
    case 'screw': {
      if (within(p, SCREW.dial.x - 36, SCREW.dial.y - SCREW.dialR - 22, SCREW.dial.x + 36, SCREW.dial.y - SCREW.dialR - 4)) return 'closeup';
      if (dist(p, SCREW.dial) < SCREW.dialR + 6) return screwHead(s) === 't25' ? 'torx' : 'phillips';
      if (within(p, SCREW.x - 14, screwHeadTop(s) - 8, SCREW.x + 14, SCREW.top + 44)) return 'screw';
      if (within(p, 66, SCREW.top - 12, 134, SCREW.top + 2)) return 'hinge';
      return null;
    }
    case 'nut': {
      const R = nutMM(s) * MM_PX * NUT_S;
      const d = dist(p, NUT);
      if (d < R + 6) return 'nut';
      if (s.vr?.seized && d < R + 16) return 'seized';
      return null;
    }
    case 'nail': {
      const top = nailTop(s);
      if (within(p, NAIL.x - 12, top - 8, NAIL.x + 12, top + nailLen(s))) return 'nail';
      return null;
    }
    case 'pilot':
    case 'drive': {
      if (j === 'pilot') {
        const [lo, hi] = pilotBand(s);
        if (within(p, NAIL.x + 6, BOARD.top + lo - 4, NAIL.x + 56, BOARD.top + hi + 4)) return 'depth-band';
        if (within(p, NAIL.x - 14, BOARD.top - 16, NAIL.x + 14, BOARD.top + 2)) return 'v-mark';
      } else {
        const top = driveHeadTop(s);
        if (within(p, NAIL.x - 14, top - 8, NAIL.x + 14, top + screwLen(s))) return 'screw';
      }
      return null;
    }
  }
  return null;
}
