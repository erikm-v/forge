import { bad, baseSim, failRun, good, info, sfx, stepDone, winRun, type BaseSim, type Hud } from './simCore';
import type { Pt } from '../shared/scene';
import type { CaulkVariant } from './variants';

/** Recaulk a joint: strip, clean, dry, tape, load, cut nozzle, bead, tool, untape, cure. Pure sim. */

export const JY = 300;
export const JX0 = 30;
export const N = 34;
export const SEG = 10;
export const JX1 = JX0 + N * SEG;
/** tool tip sits this far above the finger so you can see what you are doing */
export const TIP_DY = -44;
/** ideal gun speed in viewBox px / s (bead = 1.0 at this speed) */
export const V0 = 60;
/** working time before the bead skins over (game seconds) */
export const SKIN = 50;
export const CURE_H = 24;

export type ToolId = 'knife' | 'scraper' | 'cleaner' | 'tape' | 'gun' | 'cup' | 'finger' | 'clock';
export const SLOTS: Record<ToolId, Pt> = {
  knife: { x: 55, y: 530 },
  scraper: { x: 145, y: 530 },
  cleaner: { x: 235, y: 530 },
  tape: { x: 325, y: 530 },
  gun: { x: 55, y: 600 },
  cup: { x: 145, y: 600 },
  finger: { x: 235, y: 600 },
  clock: { x: 325, y: 600 },
};
export const WATER: Pt = { x: 335, y: 110 };

export type Stage = 'cut' | 'scrape' | 'clean' | 'dry' | 'tape' | 'load' | 'nozzle' | 'bead' | 'tool' | 'untape' | 'cure';
const ORDER: Stage[] = ['cut', 'scrape', 'clean', 'dry', 'tape', 'load', 'nozzle', 'bead', 'tool', 'untape', 'cure'];
const GROUP: Record<Stage, number> = { cut: 0, scrape: 0, clean: 1, dry: 1, tape: 2, load: 3, nozzle: 3, bead: 4, tool: 4, untape: 5, cure: 5 };

export type Strip = { side: 'top' | 'bot'; y: number; x0: number; x1: number; peel: number; grabbed: boolean; torn: boolean };

/** Nozzle panel geometry (load / nozzle stages) */
export const NZ = { y: 200, base: 90, tip: 340, d0: 34, d1: 4, pxPerIn: 64 };
export const nozzleD = (x: number) => NZ.d0 + ((NZ.d1 - NZ.d0) * (x - NZ.base)) / (NZ.tip - NZ.base);
export const xForIn = (inch: number) => NZ.base + ((NZ.d0 - inch * NZ.pxPerIn) / (NZ.d0 - NZ.d1)) * (NZ.tip - NZ.base);
export const WIRE: Pt = { x: 360, y: 262 };
export const GUN_SLOT: Pt = { x: 120, y: 160 };
export const TUBES: Pt[] = [
  { x: 290, y: 130 },
  { x: 290, y: 205 },
];

export type JointSim = BaseSim & {
  vr?: CaulkVariant;
  spot: 'tub' | 'kitchen' | 'window';
  stage: Stage;
  gapIn: number;
  gapPx: number;
  old: number[];
  scored: boolean[];
  residue: number[];
  mildew: { x: number; y: number; k: number }[];
  weeps: number[];
  wet: number;
  hours: number;
  strips: Strip[];
  lay: { side: 'top' | 'bot'; sumY: number; n: number; x0: number; x1: number } | null;
  /** which tube is correct (index into TUBES), loaded? */
  goodTube: number;
  tube: { i: number; x: number; y: number } | null;
  loaded: boolean;
  nozzleX: number;
  hole: number;
  cutPath: Pt[];
  pierced: boolean;
  wire: Pt | null;
  bead: number[];
  tooled: number[];
  fingerWet: number;
  dryWarned: boolean;
  flow: number;
  speed: number;
  smear: number;
  smearWarned: boolean;
  weepWarned: boolean;
  blobWarned: boolean;
  skinT: number;
  cureH: number;
  held: ToolId | null;
  hp: Pt;
  tip: Pt;
  prevTip: Pt;
  tickTip: Pt;
  clockHeld: boolean;
  waterOn: number;
  freshTubes: number;
};

export function freshJoint(vr?: CaulkVariant): JointSim {
  const spot = vr?.spot ?? 'tub';
  const g16 = vr?.gap ?? 2;
  const mildew: JointSim['mildew'] = [];
  if (spot !== 'window') {
    const base = [70, 190, 320];
    const extra = vr?.mildew ?? 0;
    for (const x of base) mildew.push({ x, y: JY - 4, k: 1 });
    for (let i = 0; i < extra; i++) mildew.push({ x: 50 + ((i * 53) % 300), y: JY + (i % 2 ? 7 : -9), k: 1 });
  }
  return {
    ...baseSim(),
    vr,
    spot,
    stage: 'cut',
    gapIn: g16 / 16,
    gapPx: g16 * 3,
    old: Array(N).fill(1),
    scored: Array(N).fill(false),
    residue: Array(N).fill(0),
    mildew,
    weeps: spot === 'window' ? [8, 25] : [],
    wet: 0,
    hours: 0,
    strips: [],
    lay: null,
    goodTube: spot === 'window' ? 1 : 0,
    tube: null,
    loaded: false,
    nozzleX: NZ.tip,
    hole: 0,
    cutPath: [],
    pierced: false,
    wire: null,
    bead: Array(N).fill(0),
    tooled: Array(N).fill(0),
    fingerWet: 0,
    dryWarned: false,
    flow: 0,
    speed: 0,
    smear: 0,
    smearWarned: false,
    weepWarned: false,
    blobWarned: false,
    skinT: 0,
    cureH: 0,
    held: null,
    hp: { x: 0, y: 0 },
    tip: { x: 0, y: 0 },
    prevTip: { x: 0, y: 0 },
    tickTip: { x: 0, y: 0 },
    clockHeld: false,
    waterOn: 0,
    freshTubes: 0,
  };
}

const segOf = (x: number) => Math.floor((x - JX0) / SEG);
const near = (a: Pt, b: Pt, r: number) => Math.hypot(a.x - b.x, a.y - b.y) < r;
const stageIdx = (s: JointSim) => ORDER.indexOf(s.stage);
const before = (s: JointSim, st: Stage) => stageIdx(s) < ORDER.indexOf(st);

function advance(s: JointSim, st: Stage) {
  s.stage = st;
  stepDone(s);
  sfx(s, 'correct', 0.6);
  if (st === 'clean') {
    for (let i = 0; i < N; i++) s.residue[i] = Math.max(s.residue[i], 0.75);
  }
  if (st === 'dry') s.wet = 1;
}

/** overlap (px) of [a,b] with segment i */
function overlap(i: number, a: number, b: number) {
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  const s0 = JX0 + i * SEG;
  return Math.max(0, Math.min(hi, s0 + SEG) - Math.max(lo, s0));
}

function sweep(a: Pt, b: Pt, fn: (i: number, ov: number) => void) {
  const lo = Math.max(0, segOf(Math.min(a.x, b.x)));
  const hi = Math.min(N - 1, segOf(Math.max(a.x, b.x)));
  for (let i = lo; i <= hi; i++) {
    const ov = overlap(i, a.x, b.x);
    if (ov > 0) fn(i, ov);
  }
}

export const coverage = (s: JointSim) => {
  let ok = 0;
  let n = 0;
  for (let i = 0; i < N; i++) {
    if (s.weeps.includes(i)) continue;
    n++;
    if (s.bead[i] >= 0.6) ok++;
  }
  return ok / n;
};

function tapeValid(s: JointSim, st: Strip): string | null {
  const half = 7;
  const inner = st.side === 'top' ? JY - (st.y + half) : st.y - half - JY;
  const span = (st.x1 - st.x0) / (JX1 - JX0);
  if (span < 0.85) return 'Run the tape the full length of the joint.';
  if (inner < s.gapPx / 2 + 1) return 'Tape is on the joint. Caulk must touch both surfaces. Re-lay it.';
  if (inner > s.gapPx / 2 + 14) return 'Too far from the joint: you get a wide smeared bead. Re-lay it closer.';
  return null;
}

/* ---------------- input ---------------- */

export function jointDown(s: JointSim, p: Pt): boolean {
  if (s.done) return false;
  // overlay panels
  if (s.stage === 'load') {
    for (let i = 0; i < TUBES.length; i++) {
      if (Math.abs(p.x - TUBES[i].x) < 80 && Math.abs(p.y - TUBES[i].y) < 26) {
        s.tube = { i, x: p.x, y: p.y };
        sfx(s, 'pickup');
        return true;
      }
    }
  }
  if (s.stage === 'nozzle' && s.hole > 0 && !s.pierced && near(p, s.wire ?? WIRE, 30)) {
    s.wire = { x: p.x, y: p.y };
    sfx(s, 'pickup');
    return true;
  }
  // water control
  if (near(p, WATER, 34)) {
    if (s.stage === 'cure') {
      if (s.cureH >= CURE_H) {
        s.waterOn = 0.01;
        sfx(s, 'whoosh');
        good(s, 'Cured and watertight.');
      } else {
        failRun(s, `Water at ${Math.floor(s.cureH)} h. The caulk was not cured, so it washed out and the joint leaks. Wait the label's cure time (often 24 h).`);
      }
    } else if (!before(s, 'bead')) {
      failRun(s, 'Water on fresh caulk washes it out. Keep water off until it cures.');
    } else info(s, 'Keep the water off while you work.');
    return true;
  }
  // tool slots
  for (const id of Object.keys(SLOTS) as ToolId[]) {
    if (!near(p, SLOTS[id], 38)) continue;
    if (id === 'clock') {
      if (s.stage === 'dry' || s.stage === 'cure') {
        s.clockHeld = true;
        sfx(s, 'tap');
        return true;
      }
      info(s, 'Nothing to wait for yet.');
      return true;
    }
    if (!pickCheck(s, id)) return true;
    s.held = id;
    s.hp = { ...p };
    s.tip = { x: p.x, y: p.y + TIP_DY };
    s.prevTip = { ...s.tip };
    s.tickTip = { ...s.tip };
    s.cutPath = [];
    if (id === 'tape' && s.stage === 'tape') {
      const side = s.strips.some((x) => x.side === 'top') ? 'bot' : 'top';
      s.lay = { side, sumY: 0, n: 0, x0: Infinity, x1: -Infinity };
    }
    sfx(s, 'pickup');
    return true;
  }
  // tape tabs
  if (s.stage === 'untape') {
    for (const st of s.strips) {
      if (st.peel >= 1) continue;
      const tx = st.x0 + (st.x1 - st.x0) * st.peel;
      if (near(p, { x: tx, y: st.y }, 30)) {
        st.grabbed = true;
        s.hp = { ...p };
        sfx(s, 'pickup');
        return true;
      }
    }
  }
  return false;
}

/** is it sensible to pick this tool now? Mistakes cost points, harmless ones just nudge. */
function pickCheck(s: JointSim, id: ToolId): boolean {
  const st = s.stage;
  if (id === 'knife') {
    if (st === 'cut' || st === 'nozzle') return true;
    info(s, st === 'load' ? 'Load the tube into the gun first.' : 'The knife is done for now.');
    return false;
  }
  if (id === 'scraper') {
    if (st === 'scrape') return true;
    info(s, st === 'cut' ? 'Score both edges with the knife first.' : 'The old caulk is already out.');
    return false;
  }
  if (id === 'cleaner') {
    if (st === 'clean') return true;
    info(s, before(s, 'clean') ? 'Strip the old caulk out first.' : 'Already clean.');
    return false;
  }
  if (id === 'tape') {
    if (st === 'tape') return true;
    if (st === 'dry') {
      bad(s, 'Tape and caulk will not stick to a wet joint. Let it dry fully.');
      return false;
    }
    info(s, before(s, 'tape') ? 'Strip and clean the joint first.' : 'Tape is already on.');
    return false;
  }
  if (id === 'gun') {
    if (st === 'bead') return true;
    if (st === 'cut' || st === 'scrape') bad(s, 'New caulk will not stick to old caulk. Strip it all out first.');
    else if (st === 'clean') bad(s, 'Caulk over mildew and soap scum peels off. Clean first.');
    else if (st === 'dry') bad(s, 'Caulk will not bond to a wet joint. Let it dry fully.');
    else if (st === 'tape') info(s, 'Tape both edges first for clean lines.');
    else if (st === 'load' || st === 'nozzle') info(s, 'Load and cut the nozzle first.');
    else info(s, 'The bead is done. Tool it.');
    return false;
  }
  if (id === 'cup' || id === 'finger') {
    if (st === 'tool') return true;
    info(s, before(s, 'tool') ? 'That is for smoothing the bead later.' : 'Already smoothed.');
    return false;
  }
  return false;
}

export function jointMove(s: JointSim, p: Pt) {
  if (s.done) return;
  if (s.tube) {
    s.tube.x = p.x;
    s.tube.y = p.y;
    return;
  }
  if (s.wire) {
    s.wire = { x: p.x, y: p.y };
    return;
  }
  const grabbed = s.strips.find((x) => x.grabbed);
  if (grabbed) {
    peelMove(s, grabbed, p);
    return;
  }
  if (!s.held) return;
  s.hp = { ...p };
  s.prevTip = s.tip;
  s.tip = { x: p.x, y: p.y + TIP_DY };
  const a = s.prevTip;
  const b = s.tip;
  const onJoint = (y: number, tol: number) => Math.abs(y - JY) < tol;
  const dx = Math.abs(b.x - a.x);
  const dist = Math.hypot(b.x - a.x, b.y - a.y);
  switch (s.held) {
    case 'knife':
      if (s.stage === 'cut' && onJoint(b.y, 12)) {
        sweep(a, b, (i) => {
          if (!s.scored[i]) {
            s.scored[i] = true;
            if (i % 4 === 0) sfx(s, 'tap', 0.25);
          }
        });
      }
      if (s.stage === 'nozzle' && Math.abs(b.y - NZ.y) < 70 && b.x > NZ.base - 10 && b.x < NZ.tip + 30) s.cutPath.push({ ...b });
      break;
    case 'scraper':
      if (onJoint(b.y, 14)) {
        let any = false;
        sweep(a, b, (i, ov) => {
          if (s.old[i] <= 0) return;
          s.old[i] = Math.max(0, s.old[i] - ov * (s.scored[i] ? 0.09 : 0.025));
          any = true;
        });
        if (any && Math.random() < 0.15) sfx(s, 'creak', 0.2);
      }
      break;
    case 'cleaner':
      if (onJoint(b.y, 26)) {
        const lo = Math.max(0, segOf(b.x - 20));
        const hi = Math.min(N - 1, segOf(b.x + 20));
        for (let i = lo; i <= hi; i++) s.residue[i] = Math.max(0, s.residue[i] - dist * 0.02);
        for (const m of s.mildew) if (Math.hypot(m.x - b.x, m.y - b.y) < 26) m.k = Math.max(0, m.k - dist * 0.012);
      }
      break;
    case 'tape':
      if (s.lay) {
        s.lay.sumY += b.y;
        s.lay.n++;
        s.lay.x0 = Math.min(s.lay.x0, b.x);
        s.lay.x1 = Math.max(s.lay.x1, b.x);
      }
      break;
    case 'finger':
      if (near(b, SLOTS.cup, 34) || near(p, SLOTS.cup, 30)) {
        if (s.fingerWet < 300) sfx(s, 'drop', 0.4);
        s.fingerWet = 520;
        s.dryWarned = false;
        break;
      }
      if (s.stage === 'tool' && onJoint(b.y, 14)) {
        sweep(a, b, (i) => {
          if (s.bead[i] < 0.45) return;
          if (s.fingerWet > 0) {
            if (s.tooled[i] !== 1) s.tooled[i] = 1;
          } else if (s.tooled[i] === 0) s.tooled[i] = 2;
        });
        if (s.fingerWet > 0) s.fingerWet = Math.max(0, s.fingerWet - dx);
        else if (!s.dryWarned) {
          s.dryWarned = true;
          bad(s, 'A dry finger drags and tears the caulk. Dip it in soapy water.');
        }
      }
      break;
    default:
      break;
  }
}

function peelMove(s: JointSim, st: Strip, p: Pt) {
  const away = st.side === 'top' ? p.y < JY - 8 : p.y > JY + 8;
  const across = st.side === 'top' ? p.y > JY + 4 : p.y < JY - 4;
  if (across && !st.torn) {
    st.torn = true;
    bad(s, 'Pull the tape away from the bead, never across it. It smeared.');
  }
  const k = Math.max(st.peel, Math.min(1, (p.x - st.x0) / (st.x1 - st.x0)));
  if (k > st.peel && (away || st.torn)) {
    if (s.skinT > SKIN && !st.torn) {
      st.torn = true;
      bad(s, 'The caulk skinned over, so the tape tore its edge. Pull tape while wet.');
    }
    st.peel = k;
  } else if (!away && k > st.peel + 0.05) info(s, 'Peel back at an angle, away from the bead.');
  if (st.peel > 0.97) {
    st.peel = 1;
    st.grabbed = false;
    sfx(s, 'snap', 0.5);
  }
}

export function jointUp(s: JointSim) {
  if (s.done) return;
  s.clockHeld = false;
  if (s.tube) {
    const t = s.tube;
    s.tube = null;
    if (near(t, GUN_SLOT, 70)) {
      if (t.i === s.goodTube) {
        s.loaded = true;
        sfx(s, 'clunk');
        advance(s, 'nozzle');
      } else {
        bad(
          s,
          s.spot === 'window'
            ? 'Interior painter\u2019s caulk breaks down in sun and rain. Use an exterior-rated sealant.'
            : 'Painter\u2019s acrylic caulk is for dry trim. Wet areas need kitchen-and-bath silicone.',
        );
      }
    } else sfx(s, 'drop', 0.5);
    return;
  }
  if (s.wire) {
    const w = s.wire;
    s.wire = null;
    if (near(w, { x: s.nozzleX, y: NZ.y }, 26)) {
      s.pierced = true;
      sfx(s, 'snap');
      advance(s, 'bead');
    }
    return;
  }
  for (const st of s.strips) st.grabbed = false;
  if (!s.held) return;
  const id = s.held;
  s.held = null;
  if (id === 'tape' && s.lay) {
    const l = s.lay;
    s.lay = null;
    if (l.n < 4) return;
    const st: Strip = { side: l.side, y: l.sumY / l.n, x0: Math.max(JX0 - 12, l.x0), x1: Math.min(JX1 + 12, l.x1), peel: 0, grabbed: false, torn: false };
    const wrongSide = l.side === 'top' ? st.y > JY : st.y < JY;
    if (wrongSide) {
      info(s, l.side === 'top' ? 'First strip goes above the joint.' : 'Now the strip below the joint.');
      return;
    }
    const why = tapeValid(s, st);
    if (why) {
      if (why.startsWith('Run')) info(s, why);
      else bad(s, why);
      return;
    }
    s.strips.push(st);
    sfx(s, 'snap', 0.6);
    if (s.strips.length === 2) advance(s, 'load');
  }
  if (id === 'knife' && s.stage === 'nozzle') nozzleCut(s);
  if (id === 'gun' && s.stage === 'bead') {
    s.flow = 0;
    const cov = coverage(s);
    if (cov >= 0.92) {
      let blobs = 0;
      for (let i = 0; i < N; i++) if (s.bead[i] > 2.2) blobs++;
      if (blobs / N > 0.2 && !s.blobWarned) {
        s.blobWarned = true;
        bad(s, 'Too slow: fat blobs. Keep a steady pace next time.');
      }
      s.skinT = 0;
      advance(s, 'tool');
    } else if (cov > 0.05) info(s, 'Gaps left. Run another pass over the red spots.');
  }
}

function nozzleCut(s: JointSim) {
  const pts = s.cutPath;
  s.cutPath = [];
  let k = -1;
  for (let i = 1; i < pts.length; i++) if ((pts[i - 1].y - NZ.y) * (pts[i].y - NZ.y) <= 0) k = i;
  if (k < 0) return;
  const a = pts[Math.max(0, k - 4)];
  const b = pts[Math.min(pts.length - 1, k + 3)];
  const f = (NZ.y - pts[k - 1].y) / (pts[k].y - pts[k - 1].y || 1);
  const x = pts[k - 1].x + (pts[k].x - pts[k - 1].x) * f;
  if (x >= s.nozzleX - 3 || x < NZ.base + 4) {
    info(s, 'Cut across the nozzle tip.');
    return;
  }
  const ang = (Math.atan2(Math.abs(b.y - a.y), b.x - a.x) * 180) / Math.PI; // 0..180, 90 = square
  const okAng = Math.abs(ang - 45) <= 22 || Math.abs(ang - 135) <= 22;
  const d = nozzleD(x) / NZ.pxPerIn;
  sfx(s, 'snap', 0.7);
  const lo = s.gapIn * 0.8;
  const hi = s.gapIn * 2 + 0.01;
  if (d > hi) {
    s.nozzleX = NZ.tip;
    s.hole = 0;
    s.freshTubes++;
    bad(s, `A ${fmtIn(d)} hole for a ${fmtIn(s.gapIn)} gap lays a fat, messy bead. New tube. Start small.`);
    return;
  }
  s.nozzleX = x;
  s.hole = d;
  if (!okAng) bad(s, 'Cut the tip at about 45\u00b0, not square. A square cut leaves a lumpy bead.');
  if (d < lo) {
    info(s, `${fmtIn(d)} is too small for this gap. Trim a little more off.`);
    return;
  }
  good(s, `${fmtIn(d)} opening. Now pierce the seal.`);
}

export function fmtIn(d: number) {
  const n = Math.max(1, Math.round(d * 16));
  const g = (a: number, b: number): number => (b ? g(b, a % b) : a);
  const k = g(n, 16);
  return `${n / k}/${16 / k} in`;
}

/* ---------------- tick ---------------- */

export function jointTick(s: JointSim, dt: number) {
  if (s.done) return;
  if (s.waterOn > 0) {
    s.waterOn += dt;
    if (s.waterOn > 1.4) {
      s.quality = qualityOf(s);
      winRun(s);
    }
    return;
  }
  // stage checks
  if (s.stage === 'cut' && s.scored.filter(Boolean).length / N >= 0.92) advance(s, 'scrape');
  if (s.stage === 'scrape' && s.old.reduce((a, b) => a + b, 0) <= N * 0.03) {
    for (let i = 0; i < N; i++) s.old[i] = 0;
    advance(s, 'clean');
  }
  if (s.stage === 'clean' && Math.max(...s.residue) < 0.1 && s.mildew.every((m) => m.k < 0.1)) {
    good(s, 'Clean. Rinsed. Now let it dry.');
    advance(s, 'dry');
  }
  if (s.stage === 'tool' && !s.held) {
    let n = 0;
    let ok = 0;
    for (let i = 0; i < N; i++) {
      if (s.bead[i] < 0.45 || s.weeps.includes(i)) continue;
      n++;
      if (s.tooled[i]) ok++;
    }
    if (n > 0 && ok / n >= 0.92) {
      good(s, 'Smooth. Pull the tape now, while it is wet.');
      advance(s, 'untape');
    }
  }
  if (s.stage === 'untape' && s.strips.every((st) => st.peel >= 1)) advance(s, 'cure');
  if (s.clockHeld) {
    if (s.stage === 'dry') {
      s.wet = Math.max(0, s.wet - dt * 0.42);
      s.hours += dt * 1.6;
      if (s.wet <= 0) advance(s, 'tape');
    } else if (s.stage === 'cure') {
      s.cureH = Math.min(48, s.cureH + dt * 9);
    }
  }
  if (s.stage === 'tool' || s.stage === 'untape') s.skinT += dt;
  // gun flow and bead deposit
  if (s.held === 'gun' && s.stage === 'bead') {
    s.flow = Math.min(1, s.flow + dt * 5);
    const a = s.tickTip;
    const b = s.tip;
    const L = Math.abs(b.x - a.x);
    s.speed += (L / Math.max(dt, 1e-3) - s.speed) * Math.min(1, dt * 10);
    const total = s.flow * (V0 / SEG) * dt;
    if (Math.abs(b.y - JY) < 11 && b.x > JX0 - 4 && b.x < JX1 + 4) {
      if (L < 0.5) {
        const i = segOf(b.x);
        if (i >= 0 && i < N) s.bead[i] += total;
      } else {
        sweep(a, b, (i, ov) => {
          s.bead[i] += (total * ov) / L;
        });
      }
      for (const w of s.weeps) {
        if (s.bead[w] > 0.3 && !s.weepWarned) {
          s.weepWarned = true;
          bad(s, 'You sealed a weep hole. It lets water drain out of the frame. Lift off over them.');
        }
      }
    } else if (b.x > JX0 - 20 && b.x < JX1 + 20) {
      const onTape = s.strips.some((st) => Math.abs(b.y - st.y) < 9);
      if (!onTape) {
        s.smear += total;
        if (s.smear > 0.8 && !s.smearWarned) {
          s.smearWarned = true;
          bad(s, 'Off the joint: caulk smeared on the surface. Keep the tip in the gap.');
        }
      }
    }
  } else s.speed *= 0.8;
  s.tickTip = { ...s.tip };
}

export function qualityOf(s: JointSim) {
  let gaps = 0;
  let blobs = 0;
  let rough = 0;
  let n = 0;
  for (let i = 0; i < N; i++) {
    if (s.weeps.includes(i)) continue;
    n++;
    if (s.bead[i] < 0.45) gaps++;
    else if (s.bead[i] > 2.2) blobs++;
    if (s.tooled[i] === 2) rough++;
  }
  let q = 1 - (0.6 * gaps) / n - (0.35 * blobs) / n - (0.25 * rough) / n;
  if (s.strips.some((st) => st.torn)) q -= 0.12;
  if (s.smearWarned) q -= 0.08;
  if (s.weepWarned) q -= 0.15;
  q -= s.freshTubes * 0.05;
  return Math.max(0.2, Math.min(1, q));
}

/* ---------------- HUD ---------------- */

const COPY: Record<Stage, { title: string; hint: string }> = {
  cut: { title: 'Score the old caulk', hint: 'Drag the utility knife along the joint' },
  scrape: { title: 'Scrape it out', hint: 'Drag the scraper along to lift the old bead' },
  clean: { title: 'Clean the joint', hint: 'Scrub residue and mildew with the cleaner' },
  dry: { title: 'Let it dry fully', hint: 'Hold the clock. Wet joints do not bond' },
  tape: { title: 'Tape the edges', hint: 'A strip just above the gap, then just below' },
  load: { title: 'Load the gun', hint: 'Drag the right tube into the caulk gun' },
  nozzle: { title: 'Cut the nozzle', hint: 'Swipe the knife across at 45\u00b0, sized to the gap' },
  bead: { title: 'Run the bead', hint: 'Hold the gun, trace the joint at a steady pace' },
  tool: { title: 'Tool the bead', hint: 'Wet your finger in the cup, then smooth it' },
  untape: { title: 'Pull the tape', hint: 'Drag each tab away from the bead while wet' },
  cure: { title: 'Let it cure', hint: 'Hold the clock to the cure time, then test' },
};

export function jointHud(s: JointSim): Hud {
  const c = COPY[s.stage];
  let hint = c.hint;
  if (s.stage === 'nozzle' && s.hole > 0 && !s.pierced) hint = 'Drag the wire into the tip to pierce the seal';
  if (s.stage === 'dry') hint = `Hold the clock: ${Math.round(s.wet * 100)}% wet`;
  if (s.stage === 'cure') hint = s.cureH >= CURE_H ? 'Cured. Turn on the water to test' : `Hold the clock: ${Math.floor(s.cureH)} h of ${CURE_H} h`;
  if (s.stage === 'tool' && s.held === 'finger' && s.fingerWet <= 0) hint = 'Finger is dry. Dip it in the soapy water';
  return { title: c.title, hint, step: GROUP[s.stage], total: 6, warn: s.stage === 'untape' && s.skinT > SKIN * 0.7 };
}

export function jointInfo(s: JointSim, p: Pt): string | null {
  if (near(p, SLOTS.tape, 34)) return 'hf-painters-tape';
  if (near(p, SLOTS.gun, 34)) return 'hf-caulk-gun';
  if (near(p, SLOTS.knife, 34)) return 'hf-utility-knife';
  if (s.weeps.length && Math.abs(p.y - JY) < 14 && s.weeps.some((w) => Math.abs(p.x - (JX0 + w * SEG + SEG / 2)) < 14)) return 'hf-weep-hole';
  if (Math.abs(p.y - JY) < 12 && p.x > JX0 && p.x < JX1) return 'hf-caulk';
  return null;
}
