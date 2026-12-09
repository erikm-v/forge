import { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Polygon, Rect, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import { haptic, loop, play, stopLoops } from '@/src/audio/sfx';
import { BriefCard, GameRoot, HintBar, ResultCard, Toast, useToast } from '../shared/GameShell';
import { clamp, dist, useGameLoop } from '../shared/scene';
import type { GameResult } from '../types';
import { findVariant } from '../variants';
import { BITS, BitArt, DrillArt, Gauge, OUT, ReasonInset, ScrewArt, TriggerArt, isTwist, type BitId, type ScrewState } from './art';
import { useMultiTouch, type TouchPt } from './useMultiTouch';
import { Board, DUST, PANEL, Panel, PlugArt, TRAY, ToolArt, Tray, type PanelId, type ToolId } from './variantArt';
import { drillVariants, type DrillMaterial, type DrillVariant } from './variants';

type Props = { title: string; instruction: string; variant?: string; onComplete: (r: GameResult) => void };
type Stage = 'bit' | 'pilot' | 'swap' | 'drive' | 'done';
type HoleState = 'todo' | 'good' | 'deep' | 'skip';
type Drag =
  | { kind: 'bit'; id: BitId; touch: string; x: number; y: number }
  | { kind: 'screw' | 'plug'; touch: string; x: number; y: number }
  | { kind: 'tool'; id: ToolId; touch: string; x: number; y: number };
/** glossary keys (src/lib/glossary) for each bit and work material */
const BIT_KEY: Record<BitId, string> = {
  b16: 'bit-b16',
  b8: 'bit-b8',
  b4: 'bit-b4',
  drv: 'bit-drv',
  mas: 'masonry',
  hss: 'bit-hss',
  spear: 'bit-spear',
  cs: 'countersink',
};
const MATERIAL_KEY: Record<DrillMaterial, string> = {
  pine: 'wood-pine',
  oak: 'wood-oak',
  deck: 'wood-deck',
  brick: 'brick-wall',
  steel: 'steel-plate',
  tile: 'bath-tile',
  drywall: 'drywall',
};
type FailWhy = '' | 'strip' | 'pipe' | 'crack' | 'time';

// ---- scene geometry (viewBox units) ----
const VW = 400;
const VH = 500;
const PLATE_TOP = 270;
const WOOD_TOP = 280;
const WOOD_BOT = 372;
const BASE_HOLES = [110, 185, 260];
const X_MIN = 70;
const X_MAX = 284;

// pilot hole: depth measured from the top of the bracket (base values; variants override per pass)
const T = 58;
const TOL = 5;
const MAXD = 88;
const BORE_RATE = 42; // units/s at full speed
const ALIGN = 7;

// screws: d = 0 (standing in the hole) … 1 (head flush)
const PROUD = 52;
const SCREW_ALIGN = 9;

// controls
const TRIG_X = 370;
const TRIG_TOP = 130;
const TRAVEL = 220;
const DOCK_Y = 392;
const SLOT_X4 = [36, 80, 124, 172];
const BIT_TOP = 404;
const BOX = { x: 204, y: 402, w: 128, h: 82 };
const PLUG_COL = 92;

const headTop = (d: number) => PLATE_TOP - (1 - d) * PROUD;
const inRect = (p: { x: number; y: number }, r: { x: number; y: number; w: number; h: number }) =>
  p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

type Pass = { bit: BitId; T: number; tol: number; deep: number; max: number; rate: number };

/** Variant knobs with base defaults filled in. No variant = the original lesson game. */
function resolve(v: DrillVariant | undefined) {
  const holes = v?.holes ?? BASE_HOLES;
  const pilotT = v?.depth ?? T;
  const passes: Pass[] = [{ bit: v?.pilotBit ?? 'b8', T: pilotT, tol: TOL, deep: pilotT + 9, max: MAXD, rate: 1 }];
  if (v?.countersink) passes.push({ bit: 'cs', T: 12, tol: 3, deep: 18, max: 30, rate: 0.35 });
  const dock = [...(v?.dock ?? (['b16', 'b8', 'b4'] as BitId[])), 'drv' as BitId];
  const slotX = dock.length <= 4 ? dock.map((_, k) => (k === dock.length - 1 ? SLOT_X4[3] : SLOT_X4[k])) : dock.map((_, k) => 26 + k * 38);
  const [flushLo, flushHi, strip] = v?.flush ?? [0.97, 1.03, 1.07];
  const tool: ToolId | null = v?.pipe || v?.stud ? 'scanner' : v?.heat ? 'oil' : v?.tape ? 'tape' : v?.battery !== undefined ? 'battery' : null;
  const panel: PanelId | null = v?.hammer ? 'hammer' : v?.clutch ? 'clutch' : v?.battery !== undefined ? 'battery' : v?.heat ? 'heat' : v?.timeLimit ? 'timer' : null;
  const material: DrillMaterial = v?.material ?? 'pine';
  return {
    v,
    holes,
    required: v?.required ?? holes.length,
    passes,
    slots: dock.map((id, k) => ({ id, x: slotX[k] })),
    flushLo,
    flushHi,
    strip,
    driveRate: v?.driveRate ?? 0.6,
    rate: v?.rate ?? 1,
    material,
    tool,
    panel,
    plateColor: v?.plateColor ?? '#A9B6C2',
    upright: !v?.plateColor,
  };
}
type Cfg = ReturnType<typeof resolve>;

function fresh(C: Cfg) {
  const n = C.holes.length;
  const no = () => C.holes.map(() => false);
  const zero = () => C.holes.map(() => 0);
  return {
    stage: 'bit' as Stage,
    bit: null as BitId | null,
    drillX: 200,
    baseX: 200,
    walk: 0,
    walkDir: 1,
    lift: 1,
    drillTouch: null as string | null,
    grabDX: 0,
    grabY: 0,
    lockHole: -1,
    trigTouch: null as string | null,
    trigStartY: 0,
    trigIn: 0,
    space: false,
    speed: 0,
    pass: 0,
    hole: zero(),
    sink: zero(),
    drilled: no(),
    holeState: C.holes.map(() => 'todo') as HoleState[],
    flags: C.holes.map(() => ({ deep: false, walk: false, wobble: false })),
    screwD: zero(),
    screwState: C.holes.map(() => 'none') as ScrewState[],
    screwsLeft: C.required,
    drag: null as Drag | null,
    reason: null as { id: BitId; age: number } | null,
    wrongPicks: 0,
    wrongSet: [] as BitId[],
    dust: [] as { x: number; y: number; vx: number; vy: number; life: number; c?: string }[],
    burst: null as { text: string; color: string; age: number } | null,
    t: 0,
    sparkCd: 0,
    toastCd: {} as Record<string, number>,
    camOut: false,
    endIn: -1,
    failed: false,
    // ---- variant state (inert in the base game) ----
    failWhy: '' as FailWhy,
    hammer: C.v?.hammer === 'off', // tile starts in hammer mode: switch it off
    clutch: 3,
    slipCd: 0,
    battery: C.v?.battery ?? 1,
    heat: 0,
    blued: false,
    timeLeft: C.v?.timeLimit ?? 0,
    hazard: C.v?.pipe || C.v?.stud ? Math.floor(Math.random() * n) : -1,
    seen: false,
    scanCd: 0,
    plugged: no(),
    plugsLeft: C.v?.plugs ? C.required : 0,
    taped: no(),
    oiled: no(),
    over: 0,
    noHam: 0,
    minor: { nohammer: false, burn: false, nogrip: false },
  };
}

export function DrillGame({ title, instruction, variant, onComplete }: Props) {
  const C = useMemo(() => resolve(findVariant(drillVariants, variant)), [variant]);
  const V = C.v;
  const HOLES = C.holes;
  const S = useRef(fresh(C));
  const [phase, setPhase] = useState<'brief' | 'play' | 'done'>('brief');
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const { toast, show } = useToast();

  const say = (key: string, text: string, tone: 'good' | 'bad' | 'info' = 'info', cd = 1.6) => {
    const s = S.current;
    if ((s.toastCd[key] ?? 0) > s.t) return;
    s.toastCd[key] = s.t + cd;
    show(text, tone);
  };
  const burst = (text: string, color: string) => {
    S.current.burst = { text, color, age: 0 };
  };
  const bad = (text: string) => {
    play('wrong');
    haptic('error');
    burst(text, colors.red);
  };
  const P = () => C.passes[S.current.pass];
  const depthArr = () => (S.current.pass === 1 ? S.current.sink : S.current.hole);
  const fail = (why: FailWhy) => {
    const s = S.current;
    if (s.endIn >= 0) return;
    s.failed = true;
    s.failWhy = why;
    s.endIn = 1.4;
    play('fail', 0.8);
  };

  useEffect(() => () => stopLoops(), []);

  // Space = full trigger on web keyboards
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const down = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === ' ') {
        if (phaseRef.current === 'play') e.preventDefault();
        S.current.space = true;
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === ' ') S.current.space = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  // ---- derived geometry ----
  const bitLen = () => (S.current.bit ? BITS[S.current.bit].len : 74);
  const holeAt = (x: number, tol: number, pred: (i: number) => boolean) => {
    let best = -1;
    let bd = tol;
    HOLES.forEach((hx, i) => {
      const d = Math.abs(hx - x);
      if (d <= bd && pred(i)) {
        best = i;
        bd = d;
      }
    });
    return best;
  };
  const alignedTarget = () => {
    const s = S.current;
    if (s.lockHole >= 0) return s.lockHole;
    if (s.bit === P().bit && s.stage === 'pilot') return holeAt(s.drillX, ALIGN, (i) => s.holeState[i] === 'todo');
    if (s.bit === 'drv') return holeAt(s.drillX, SCREW_ALIGN, (i) => s.screwState[i] !== 'none');
    return -1;
  };
  const tipY = () => {
    const s = S.current;
    let base = PLATE_TOP;
    if (s.lockHole >= 0) base = PLATE_TOP + depthArr()[s.lockHole];
    else if (s.bit === 'drv') {
      const i = holeAt(s.drillX, SCREW_ALIGN, (k) => s.screwState[k] !== 'none');
      if (i >= 0) base = headTop(s.screwD[i]) + 2;
    }
    return base - s.lift * 18;
  };
  const drillBox = () => {
    const tip = tipY();
    const chuckTop = tip - bitLen() - 18;
    const bodyTop = chuckTop - 46;
    return { x0: S.current.drillX - 30, x1: S.current.drillX + 62, y0: bodyTop - 10, y1: chuckTop + 40, chuck: { x: S.current.drillX, y: chuckTop + 18 } };
  };

  const scanHit = (d: { x: number; y: number }) => {
    const h = S.current.hazard;
    return h >= 0 && d.y > PLATE_TOP - 110 && d.y < WOOD_BOT + 20 && Math.abs(d.x - HOLES[h]) < 16;
  };

  // ---- actions ----
  const wrongBitMsg = (id: BitId) => {
    const want = P().bit;
    if (want === 'cs') return 'Grab the countersink cone.';
    if (id === 'cs') return 'Countersink comes after the pilots.';
    if (C.material === 'brick') return 'Brick needs the masonry bit.';
    if (C.material === 'tile') return 'Tile needs the spear-point tile bit.';
    if (C.material === 'steel') return 'Steel needs the metal (HSS) bit.';
    return id === 'mas' ? 'Masonry bits are for brick.' : id === 'hss' ? 'That’s a metal bit.' : 'Tile bit is for tile.';
  };

  const installBit = (id: BitId) => {
    const s = S.current;
    if (s.stage === 'bit') {
      const want = P().bit;
      if (id === 'drv') {
        play('wrong', 0.7);
        say('drv', s.pass ? 'Countersink first.' : 'That drives screws. Pilot holes first.', 'bad');
        return;
      }
      if (s.pass === 0 && isTwist(id) && isTwist(want)) s.reason = { id, age: 0 };
      if (id === want) {
        s.bit = id;
        s.stage = 'pilot';
        play('clunk');
        play('correct', 0.7);
        haptic('success');
        say('bitok', s.pass ? 'Countersink in. Cone each hole.' : `Locked in. Now drill ${C.required} pilots.`, 'good');
      } else {
        if (isTwist(id) && isTwist(want)) bad(BITS[id].d < BITS[want].d ? 'TOO THIN' : 'TOO FAT');
        else {
          bad('WRONG BIT');
          say('wrongbit', wrongBitMsg(id), 'bad', 2.2);
        }
        if (!s.wrongSet.includes(id)) {
          s.wrongSet.push(id);
          s.wrongPicks += 1;
        }
      }
      return;
    }
    if (s.stage === 'swap' && id === 'drv') {
      s.bit = 'drv';
      s.stage = 'drive';
      play('clunk');
      play('correct', 0.7);
      haptic('success');
      say('drvok', 'Driver in. Drop screws in the holes.', 'good');
      return;
    }
    play('wrong', 0.6);
    if (s.stage === 'swap') say('needdrv', 'Grab the + driver bit.', 'bad');
    else say('busy', 'Finish this step first.', 'info');
  };

  /** nearest drilled hole to a drop point, or -1 */
  const dropHole = (p: { x: number; y: number }, pred: (k: number) => boolean) =>
    p.y < PLATE_TOP - 110 || p.y > PLATE_TOP + 50 ? -1 : holeAt(p.x, 22, pred);

  const placePlug = (p: { x: number; y: number }) => {
    const s = S.current;
    const i = dropHole(p, (k) => s.drilled[k] && !s.plugged[k] && s.screwState[k] === 'none');
    if (i < 0) return false;
    if (V?.plugs === 'hollow' && i === s.hazard) {
      bad('STUD!');
      say('studplug', 'Solid stud here. Screw straight in.', 'bad', 2.2);
      return true;
    }
    s.plugged[i] = true;
    s.plugsLeft -= 1;
    play('tap');
    play('thud', 0.5);
    haptic('light');
    return true;
  };

  const dropTool = (id: ToolId, p: { x: number; y: number }) => {
    const s = S.current;
    if (id === 'battery') {
      const b = drillBox();
      if (dist(p, b.chuck) < 60 || (p.x >= b.x0 && p.x <= b.x1 && p.y >= b.y0 && p.y <= b.y1 + 30)) {
        s.battery = 1;
        play('clunk');
        play('correct', 0.6);
        haptic('success');
        burst('FULL POWER', colors.green);
        return;
      }
    } else if (id === 'tape' || id === 'oil') {
      const i = dropHole(p, (k) => s.holeState[k] === 'todo' && s.pass === 0 && !(id === 'tape' ? s.taped : s.oiled)[k]);
      if (i >= 0) {
        (id === 'tape' ? s.taped : s.oiled)[i] = true;
        play(id === 'tape' ? 'tap' : 'drop');
        haptic('light');
        return;
      }
    }
    play('drop', 0.4);
  };

  const placeScrew = (p: { x: number; y: number }) => {
    const s = S.current;
    const i = dropHole(p, (k) => s.screwState[k] === 'none' && s.drilled[k]);
    if (i < 0) return false;
    if (V?.plugs === 'all' && !s.plugged[i]) {
      bad('NO PLUG');
      say('plugfirst', 'Brick won’t grip a screw. Plug it first.', 'bad', 2.2);
      return true;
    }
    s.screwState[i] = 'placed';
    s.screwD[i] = 0;
    s.screwsLeft -= 1;
    play('drop');
    play('tap', 0.6);
    haptic('light');
    return true;
  };

  const finishHole = (i: number) => {
    const s = S.current;
    const pass = P();
    const deep = depthArr()[i] > pass.T + pass.tol;
    s.holeState[i] = deep ? 'deep' : 'good';
    if (s.pass === 0) s.drilled[i] = true;
    s.lockHole = -1;
    s.baseX = s.drillX;
    s.walk = 0;
    play('whoosh', 0.6);
    if (deep) {
      say('deepres', 'Too deep. Watch the blue tape.', 'bad');
    } else {
      play('correct');
      haptic('success');
      burst('PERFECT', colors.green);
    }
    const done = s.holeState.filter((h) => h === 'good' || h === 'deep').length;
    const need = s.pass === 0 ? C.required : s.drilled.filter(Boolean).length;
    if (done >= need) {
      if (s.pass + 1 < C.passes.length) {
        s.pass += 1;
        s.stage = 'bit';
        s.holeState = s.drilled.map((d) => (d ? 'todo' : 'skip'));
        setTimeout(() => {
          play('step', 0.7);
          say('csnext', 'Pilots done! Now the countersink.', 'good', 3);
        }, 500);
      } else {
        s.stage = 'swap';
        setTimeout(() => {
          play('step', 0.7);
          say('swap', V?.plugs === 'all' ? 'Holes done! Plug them, then swap bits.' : 'Pilots done! Swap to the driver.', 'good', 3);
        }, 500);
      }
    }
  };

  const strip = (i: number, text: string, tip: string) => {
    const s = S.current;
    if (s.screwState[i] !== 'placed') return;
    s.screwState[i] = 'stripped';
    play('snap');
    bad(text);
    say('strip', tip, 'bad', 2.5);
    checkEnd();
  };

  const gradeScrew = (i: number) => {
    const s = S.current;
    const d = s.screwD[i];
    if (d <= C.flushHi) {
      s.screwState[i] = 'flush';
      play('correct');
      haptic('success');
      burst('FLUSH!', colors.green);
    } else {
      s.screwState[i] = 'sunk';
      play('thud', 0.7);
      burst('A BIT DEEP', colors.gold);
    }
    checkEnd();
  };

  const checkEnd = () => {
    const s = S.current;
    const stripped = s.screwState.filter((x) => x === 'stripped').length;
    if (stripped >= 2) {
      s.failed = true;
      s.endIn = 1.1;
      s.failWhy = 'strip';
    } else if (s.screwState.filter((x) => x === 'flush' || x === 'sunk' || x === 'stripped').length >= C.required) {
      s.endIn = 1.1;
    }
  };

  // ---- input ----
  const onDown = (p: TouchPt) => {
    const s = S.current;
    if (phaseRef.current !== 'play' || s.endIn >= 0) return;
    // variant widgets: mode switch / clutch ring
    if (C.panel && inRect(p, PANEL)) {
      if (C.panel === 'hammer') {
        s.hammer = !s.hammer;
        play('clunk', 0.7);
        haptic('light');
      } else if (C.panel === 'clutch') {
        s.clutch = clamp(s.clutch + (p.x < PANEL.x + PANEL.w / 2 ? -1 : 1), 1, 12);
        play('ratchet', 0.5);
        haptic('light');
      }
      return;
    }
    if (C.tool && !s.drag && inRect(p, TRAY)) {
      s.drag = { kind: 'tool', id: C.tool, touch: p.id, x: p.x, y: p.y };
      play('pickup', 0.6);
      return;
    }
    // trigger column
    if (p.x >= TRIG_X - 28 && p.y >= TRIG_TOP - 30 && p.y <= TRIG_TOP + TRAVEL + 90) {
      if (s.trigTouch) return;
      s.trigTouch = p.id;
      s.trigStartY = p.y;
      s.trigIn = 0;
      if (!s.bit) say('nobit', 'Put a bit in the drill first.', 'info');
      return;
    }
    // dock: bits and screws
    if (p.y >= DOCK_Y - 6 && !s.drag) {
      for (const slot of C.slots) {
        if (slot.id === s.bit) continue;
        if (Math.abs(p.x - slot.x) < 21 && p.y < BIT_TOP + BITS[slot.id].len + 14) {
          s.drag = { kind: 'bit', id: slot.id, touch: p.id, x: p.x, y: p.y };
          play('pickup', 0.6);
          return;
        }
      }
      if (V?.plugs && p.x >= BOX.x + PLUG_COL && p.x <= BOX.x + BOX.w && p.y >= BOX.y - 6) {
        if (!s.drilled.some(Boolean)) say('pluglater', 'Plugs go in drilled holes.', 'info');
        else if (s.plugsLeft > 0) {
          s.drag = { kind: 'plug', touch: p.id, x: p.x, y: p.y };
          play('pickup', 0.6);
        }
        return;
      }
      if (p.x >= BOX.x && p.x <= BOX.x + BOX.w && p.y >= BOX.y - 6) {
        if (s.stage !== 'swap' && s.stage !== 'drive') {
          say('screwlater', 'Screws come after the pilot holes.', 'info');
          return;
        }
        if (s.screwsLeft > 0) {
          s.drag = { kind: 'screw', touch: p.id, x: p.x, y: p.y };
          play('pickup', 0.6);
        }
        return;
      }
    }
    // the drill itself
    const b = drillBox();
    if (!s.drillTouch && p.x >= b.x0 && p.x <= b.x1 && p.y >= b.y0 && p.y <= b.y1) {
      s.drillTouch = p.id;
      s.grabDX = p.x - s.drillX;
      s.grabY = p.y;
      s.baseX = s.drillX;
      s.walk = 0;
      play('pickup', 0.4);
    }
  };

  const onMove = (p: TouchPt) => {
    const s = S.current;
    if (p.id === s.trigTouch) {
      s.trigIn = clamp((p.y - s.trigStartY) / TRAVEL, 0, 1);
      return;
    }
    if (s.drag && p.id === s.drag.touch) {
      s.drag.x = p.x;
      s.drag.y = p.y;
      return;
    }
    if (p.id === s.drillTouch) {
      const fx = p.x - s.grabDX;
      if (s.lockHole >= 0) {
        const i = s.lockHole;
        const dx = fx - s.drillX;
        const up = s.grabY - p.y;
        if (up > 45 || (Math.abs(dx) > 26 && s.speed < 0.08)) {
          s.lockHole = -1;
          s.baseX = clamp(fx, X_MIN, X_MAX);
          s.walk = 0;
          s.drillX = s.baseX;
          play('whoosh', 0.4);
        } else if (Math.abs(dx) > 20 && s.speed >= 0.08 && !s.flags[i].wobble) {
          s.flags[i].wobble = true;
          bad('WOBBLE!');
          say('wobble', 'Keep the drill straight while it cuts.', 'bad');
        }
        return;
      }
      s.baseX = clamp(fx, X_MIN, X_MAX);
      s.drillX = clamp(s.baseX + s.walk, X_MIN, X_MAX);
    }
  };

  const onUp = (p: TouchPt) => {
    const s = S.current;
    if (p.id === s.trigTouch) {
      s.trigTouch = null;
      s.trigIn = 0;
      return;
    }
    if (s.drag && p.id === s.drag.touch) {
      const d = s.drag;
      s.drag = null;
      if (d.kind === 'bit') {
        const b = drillBox();
        const near = dist(p, b.chuck) < 48 || (p.x >= b.x0 && p.x <= b.x1 && p.y >= b.y0 && p.y <= b.y1);
        if (near) installBit(d.id);
        else play('drop', 0.5);
      } else if (d.kind === 'tool') {
        dropTool(d.id, p);
      } else if (d.kind === 'plug') {
        if (!placePlug(p)) {
          play('drop', 0.5);
          say('plugmiss', 'Push it into a drilled hole.', 'info');
        }
      } else if (!placeScrew(p)) {
        play('drop', 0.5);
        say('screwmiss', 'Drop it right on a pilot hole.', 'info');
      }
      return;
    }
    if (p.id === s.drillTouch) {
      s.drillTouch = null;
      if (s.lockHole < 0) {
        // settle onto a nearby mark or screw (the drill finds the dimple)
        const target =
          s.stage === 'pilot'
            ? holeAt(s.drillX, 12, (i) => s.holeState[i] === 'todo')
            : s.bit === 'drv'
              ? holeAt(s.drillX, 13, (i) => s.screwState[i] === 'placed')
              : -1;
        if (target >= 0) {
          s.drillX = HOLES[target];
          play('clunk', 0.5);
        } else play('thud', 0.4);
        s.baseX = s.drillX;
        s.walk = 0;
      }
    }
  };

  // ---- glossary: what is under this point? Reads the live drill, dock and hole state ----
  const infoAt = (p: { x: number; y: number }): string | null => {
    if (phaseRef.current !== 'play') return null;
    const s = S.current;
    if (C.panel && inRect(p, PANEL)) {
      return { hammer: 'hammer-mode', clutch: 'clutch-ring', battery: 'drill-battery', heat: 'bit-heat', timer: null }[C.panel];
    }
    if (C.tool && inRect(p, TRAY) && s.drag?.kind !== 'tool') {
      return { scanner: 'wall-scanner', oil: 'cutting-oil', tape: 'masking-tape', battery: 'drill-battery' }[C.tool];
    }
    if (p.x >= TRIG_X - 28 && p.y >= TRIG_TOP - 30 && p.y <= TRIG_TOP + TRAVEL + 90) return 'trigger';
    // the drill, its chuck, the bit in it and the tape on that bit
    const b = drillBox();
    const tp = tipY();
    if (s.bit) {
      const len = BITS[s.bit].len;
      if (Math.abs(p.x - s.drillX) < 9 && p.y >= tp - len && p.y <= tp + 4) {
        if (s.bit === P().bit && Math.abs(p.y - (tp - P().T)) < 7) return 'depth-tape';
        return BIT_KEY[s.bit];
      }
    }
    if (Math.abs(p.x - s.drillX) < 16 && p.y >= b.chuck.y - 20 && p.y <= b.chuck.y + 2) return 'chuck';
    if (inRect(p, { x: b.x0, y: b.y0, w: b.x1 - b.x0, h: b.y1 - b.y0 })) return 'drill';
    // dock: bits, screws, plugs
    if (p.y >= DOCK_Y - 6) {
      for (const slot of C.slots) {
        // (a tap starts a drag of that bit, so the slot counts as occupied unless the bit is in the chuck)
        if (slot.id !== s.bit && Math.abs(p.x - slot.x) < 21) return BIT_KEY[slot.id];
      }
      if (V?.plugs && p.x >= BOX.x + PLUG_COL && p.x <= BOX.x + BOX.w && p.y >= BOX.y - 6) return 'anchor';
      if (p.x >= BOX.x && p.x <= BOX.x + BOX.w && p.y >= BOX.y - 6) return 'screw';
      return null;
    }
    // depth gauge on the left
    if (p.x >= 10 && p.x <= 42 && p.y >= 78 && p.y <= 260) return 'depth-gauge';
    // hidden things revealed by the scanner
    if (V?.pipe && (s.seen || s.failWhy === 'pipe') && s.hazard >= 0 && Math.hypot(p.x - HOLES[s.hazard], p.y - (WOOD_TOP + 32)) < 15) return 'water-pipe';
    if (V?.stud && (s.seen || phase === 'done') && s.hazard >= 0 && Math.abs(p.x - HOLES[s.hazard]) < 28 && p.y >= WOOD_TOP + 16 && p.y <= WOOD_BOT) return 'stud';
    // per-hole items: screws, plugs, tape, oil, marks, countersinks, pilot holes
    for (let i = 0; i < HOLES.length; i++) {
      const hx = HOLES[i];
      const dx = Math.abs(p.x - hx);
      if (s.screwState[i] !== 'none' && dx < 12 && p.y >= headTop(s.screwD[i]) - 8 && p.y <= headTop(s.screwD[i]) + 70) return 'screw';
      if (s.plugged[i] && dx < 10 && p.y >= PLATE_TOP - 4 && p.y <= PLATE_TOP + 38) return 'anchor';
      if (s.taped[i] && s.holeState[i] === 'todo' && dx < 14 && p.y >= PLATE_TOP - 6 && p.y <= PLATE_TOP + 8) return 'masking-tape';
      if (s.oiled[i] && dx < 12 && p.y >= PLATE_TOP - 10 && p.y <= PLATE_TOP + 2) return 'cutting-oil';
      if (s.stage === 'pilot' && s.holeState[i] === 'todo' && dx < 12 && p.y >= PLATE_TOP - 28 && p.y <= PLATE_TOP - 2) return 'target-mark';
      if (s.sink[i] > 0.5 && dx < s.sink[i] * 0.8 + 3 && p.y >= PLATE_TOP && p.y <= PLATE_TOP + s.sink[i] + 3) return 'countersink';
      if (s.hole[i] > 10 && dx < 7 && p.y >= WOOD_TOP - 2 && p.y <= WOOD_TOP + s.hole[i] - 8) return 'pilot-hole';
    }
    // the bracket (metal plate) and the work surface
    if (p.x >= 60 && p.x <= 318 && p.y >= PLATE_TOP - 3 && p.y <= WOOD_TOP + 1) return 'bracket';
    if (C.upright && p.x >= 306 && p.x <= 320 && p.y >= 170 && p.y <= PLATE_TOP) return 'bracket';
    if (p.x >= 0 && p.x <= 336 && p.y >= WOOD_TOP && p.y <= WOOD_BOT) return MATERIAL_KEY[C.material];
    return null;
  };

  const { bind, size } = useMultiTouch(VW, VH, { onDown, onMove, onUp, info: infoAt }, phase === 'play');

  // ---- simulation ----
  useGameLoop((dt) => {
    const s = S.current;
    s.t += dt;
    if (s.burst) {
      s.burst.age += dt;
      if (s.burst.age > 1.1) s.burst = null;
    }
    if (s.reason) {
      s.reason.age += dt;
      if (s.reason.age > 2.4) s.reason = null;
    }
    s.sparkCd = Math.max(0, s.sparkCd - dt);
    s.dust = s.dust
      .map((q) => ({ ...q, x: q.x + q.vx * dt, y: q.y + q.vy * dt, vy: q.vy + 300 * dt, life: q.life - dt }))
      .filter((q) => q.life > 0);

    const playing = phaseRef.current === 'play' && s.endIn < 0;
    const input = playing ? Math.max(s.trigIn, s.space ? 1 : 0) : 0;
    // battery variant: power fades as the pack empties
    const power = V?.battery === undefined ? 1 : s.battery <= 0 ? 0 : s.battery < 0.25 ? 0.3 + (0.7 * s.battery) / 0.25 : 1;
    const target = s.bit ? input * power : 0;
    const wasStill = s.speed === 0;
    s.speed += (target - s.speed) * Math.min(1, (target > s.speed ? 9 : 5) * dt);
    if (target === 0 && s.speed < 0.015) s.speed = 0;
    if (wasStill && s.speed > 0) s.walkDir = Math.random() < 0.5 ? -1 : 1;
    loop('motor', s.speed > 0.02 ? 0.18 + 0.7 * s.speed : 0);
    if (playing && V?.battery !== undefined) {
      s.battery = Math.max(0, s.battery - s.speed * 0.085 * dt);
      if (s.battery <= 0 && input > 0 && s.bit) say('dead', 'Battery dead. Drag a fresh pack onto the drill.', 'bad', 2.5);
      else if (s.battery < 0.25 && s.speed > 0.1) say('low', 'Power fading. Swap the pack.', 'info', 3);
    }
    if (playing && V?.timeLimit) {
      s.timeLeft -= dt;
      if (s.timeLeft <= 0) {
        s.timeLeft = 0;
        bad('TIME!');
        fail('time');
      }
    }
    // scanner sweep
    s.scanCd = Math.max(0, s.scanCd - dt);
    if (s.drag?.kind === 'tool' && s.drag.id === 'scanner' && scanHit(s.drag)) {
      s.seen = true;
      if (s.scanCd <= 0) {
        play('beep', 0.7);
        haptic('light');
        s.scanCd = 0.28;
      }
    }

    const aligned = alignedTarget();
    const liftTarget = s.drillTouch && aligned < 0 ? 1 : s.bit ? 0 : 1;
    s.lift += (liftTarget - s.lift) * Math.min(1, 14 * dt);

    const spinning = s.speed > 0.08;
    const onSurface = s.lift < 0.35;
    const pass = P();
    let cutting = false;

    if (playing && s.stage === 'pilot' && s.bit === pass.bit) {
      const D = depthArr();
      // material / variant effects while the bit is cutting hole i; returns the bore multiplier
      const cut = (i: number) => {
        cutting = true;
        let m = C.rate * pass.rate;
        if (V?.hammer === 'on' && !s.hammer) {
          m *= 0.12;
          s.noHam += dt;
          if (Math.random() < 12 * dt) s.dust.push({ x: HOLES[i] + (Math.random() - 0.5) * 10, y: PLATE_TOP - 4, vx: (Math.random() - 0.5) * 30, vy: -40, life: 0.9, c: '#8A8F96' });
          if (s.noHam > 0.8 && !s.minor.nohammer) {
            s.minor.nohammer = true;
            bad('NO HAMMER');
          }
          say('ham', 'Brick barely cuts. Tap HAMMER mode.', 'bad', 2.5);
        }
        if (V?.hammer === 'off' && s.hammer) {
          play('snap');
          bad('CRACKED!');
          say('crack', 'Hammer mode cracks tile.', 'bad', 3);
          fail('crack');
          s.flags[i].walk = true;
          return 0;
        }
        if (V?.heat) {
          s.heat = Math.min(1.2, s.heat + dt * Math.max(0, s.speed * 1.5 - 0.3) * (s.oiled[i] ? 0.3 : 1));
          if (s.heat >= 1 && !s.blued) {
            s.blued = true;
            s.minor.burn = true;
            bad('BIT BURNT');
            say('burn', 'Too hot! Oil the mark and slow down.', 'bad', 3);
          }
          if (s.heat > 0.7) say('hot', 'Bit is overheating. Ease off.', 'bad', 2);
          if (s.blued) m *= 0.4;
        }
        if (V?.pipe && i === s.hazard && D[i] > 30) {
          play('snap');
          bad('WATER PIPE!');
          for (let k = 0; k < 30; k++) s.dust.push({ x: HOLES[i], y: PLATE_TOP - 2, vx: (Math.random() - 0.5) * 220, vy: -120 - Math.random() * 160, life: 1.2, c: colors.blue });
          fail('pipe');
          return 0;
        }
        return m;
      };
      if (s.lockHole >= 0) {
        const i = s.lockHole;
        if (spinning) {
          D[i] = Math.min(pass.max, D[i] + s.speed * BORE_RATE * cut(i) * dt);
          if (Math.random() < s.speed * 35 * dt) spawnDust(s, HOLES[i], DUST[C.material]);
        }
        if (!s.flags[i].deep && D[i] > pass.deep) {
          s.flags[i].deep = true;
          bad('TOO DEEP');
        }
        if (s.endIn < 0 && s.speed === 0 && input === 0 && D[i] >= pass.T - pass.tol) finishHole(i);
      } else if (spinning && onSurface) {
        const i = holeAt(s.drillX, ALIGN, (k) => s.holeState[k] === 'todo');
        if (i >= 0) {
          // a fast start makes the tip skate before it bites (glazed tile: unless it's taped)
          const skate = V?.tape ? (s.taped[i] ? 0.4 : 0.12) : 0.45;
          if (D[i] < 6 && s.speed > skate) {
            s.walk += s.walkDir * (s.speed - skate) * 60 * dt;
            s.drillX = clamp(s.baseX + s.walk, X_MIN, X_MAX);
            if (Math.abs(s.drillX - HOLES[i]) > ALIGN && D[i] > 0.5 && !s.flags[i].walk) {
              s.flags[i].walk = true;
              bad(V?.tape ? 'SKATED' : 'BIT WALKED');
              say('walk', V?.tape && !s.taped[i] ? 'Tape the mark so the bit can’t skate.' : 'Start slow so the tip bites on the mark.', 'bad', 2.5);
            }
          }
          D[i] += s.speed * BORE_RATE * dt * 0.7 * cut(i);
          if (Math.random() < s.speed * 20 * dt) spawnDust(s, HOLES[i], DUST[C.material]);
          if (D[i] > 6) {
            s.lockHole = i;
            s.walk = 0;
            s.baseX = s.drillX;
            play('thud', 0.4);
          }
        } else {
          const j = holeAt(s.drillX, 22, (k) => s.holeState[k] === 'todo' && D[k] > 0.5);
          if (j >= 0 && !s.flags[j].walk) {
            s.flags[j].walk = true;
            bad(V?.tape ? 'SKATED' : 'BIT WALKED');
            say('walk', V?.tape && !s.taped[j] ? 'Tape the mark so the bit can’t skate.' : 'Start slow so the tip bites on the mark.', 'bad', 2.5);
          } else {
            say('align', 'Line the bit up on a ▼ mark.', 'info');
          }
          if (s.sparkCd <= 0) {
            play('spark', 0.35);
            s.sparkCd = 0.3;
          }
        }
      }
    }
    if (V?.heat && !cutting) s.heat = Math.max(0, s.heat - 0.35 * dt);

    s.slipCd = Math.max(0, s.slipCd - dt);
    if (playing && s.bit === 'drv' && s.stage === 'drive') {
      const i = holeAt(s.drillX, SCREW_ALIGN, (k) => s.screwState[k] !== 'none');
      const engaged = i >= 0 && onSurface && s.screwState[i] === 'placed';
      if (engaged && spinning) {
        s.camOut = false;
        // clutch ring: the drive slips once the screw needs more torque than the setting
        const cap = V?.clutch ? 1 + (s.clutch - V.clutch) * 0.05 : Infinity;
        if (s.screwD[i] >= cap) {
          if (s.slipCd <= 0) {
            play('ratchet', 0.8);
            haptic('light');
            s.slipCd = 0.13;
          }
          if (s.screwD[i] < C.flushLo) say('proud', 'Clutch slips early. Turn it up.', 'info', 2.5);
        } else {
          s.screwD[i] = Math.min(cap, s.screwD[i] + s.speed * C.driveRate * dt * (s.screwD[i] > 0.8 ? 0.72 : 1));
          if (Math.random() < s.speed * 10 * dt) spawnDust(s, HOLES[i], DUST[C.material]);
        }
        if (V?.maxDrive && s.speed > V.maxDrive) {
          s.over += dt;
          if (s.over > 0.25) strip(i, 'TOO FAST', 'Soft brass. Stay under the red line.');
        } else s.over = 0;
        if (V?.plugs === 'hollow' && i !== s.hazard && !s.plugged[i] && s.screwD[i] > 0.45) {
          s.minor.nogrip = true;
          strip(i, 'NO GRIP', 'Hollow wall: plug the hole first.');
        }
        if (s.screwD[i] > C.strip) strip(i, 'STRIPPED!', 'Ease off the trigger near flush.');
      }
      if (engaged && s.speed === 0 && input === 0 && s.screwD[i] >= C.flushLo) gradeScrew(i);
      if (spinning && onSurface && i < 0 && s.sparkCd <= 0) {
        play('spark', 0.3);
        s.sparkCd = 0.35;
        say('nohead', 'Seat the driver on a screw head.', 'info');
      }
      if (spinning && s.drillTouch && i >= 0 && Math.abs(s.drillX - HOLES[i]) > 5 && !s.camOut) {
        s.camOut = true;
        play('ratchet', 0.7);
      }
    }

    if (s.endIn >= 0) {
      s.endIn -= dt;
      if (s.endIn < 0) {
        stopLoops();
        setPhase('done');
      }
    }
  }, phase !== 'done');

  const restart = () => {
    stopLoops();
    S.current = fresh(C);
    setPhase('play');
  };

  // ---- render ----
  const s = S.current;
  const tip = tipY();
  const aligned = alignedTarget();
  const pass = P();
  const nP = C.passes.length;
  const N = C.required;
  const holesDone = s.holeState.filter((h) => h === 'good' || h === 'deep').length;
  const holesNeed = s.pass === 0 ? N : s.drilled.filter(Boolean).length;
  const screwsDone = s.screwState.filter((x) => x === 'flush' || x === 'sunk' || x === 'stripped').length;
  const stripped = s.screwState.filter((x) => x === 'stripped').length;
  const minor =
    s.flags.reduce((n, f) => n + (f.deep ? 1 : 0) + (f.walk ? 1 : 0) + (f.wobble ? 1 : 0), 0) +
    s.screwState.filter((x) => x === 'sunk').length +
    (s.minor.nohammer ? 1 : 0) +
    (s.minor.burn ? 1 : 0);
  const stars = s.failed ? 0 : clamp(3 - Math.min(1, s.wrongPicks) - stripped - (minor >= 2 ? 1 : 0), 1, 3);
  const webKey = Platform.OS === 'web' ? ' (or hold Space)' : '';
  const dead = V?.battery !== undefined && s.battery <= 0;
  const unplugged = V?.plugs === 'all' && s.drilled.some((d, k) => d && !s.plugged[k] && s.screwState[k] === 'none');

  let hintTitle = s.pass ? 'Pick the countersink' : 'Pick the pilot bit';
  let hint = 'Drag a bit up into the drill chuck';
  let step = s.pass * 2;
  if (s.stage === 'pilot') {
    step = s.pass * 2 + 1;
    hintTitle = s.pass ? `Countersink ${holesDone}/${holesNeed}` : `Drill pilot holes ${holesDone}/${N}`;
    if (s.lockHole >= 0) hint = s.pass ? 'Stop when the blue collar meets the wood' : 'Stop when the blue tape meets the metal';
    else if (C.tool === 'scanner' && !s.seen) hint = 'Sweep the yellow scanner over the marks';
    else if (dead) hint = 'Drag the fresh pack onto the drill';
    else if (V?.hammer && s.hammer !== (V.hammer === 'on')) hint = V.hammer === 'on' ? 'Tap the switch to HAMMER' : 'Tap the switch to DRILL mode';
    else if (V?.tape && aligned >= 0 && !s.taped[aligned]) hint = 'Drag tape onto the mark first';
    else if (V?.heat && aligned >= 0 && !s.oiled[aligned]) hint = 'Drop cutting oil on the mark first';
    else if (aligned < 0) hint = 'Drag the drill onto a ▼ mark';
    else hint = V?.heat ? 'Low speed: keep the heat out of the red' : `Pull the red trigger down${webKey}. Start slow`;
  } else if (s.stage === 'swap') {
    step = nP * 2;
    hintTitle = unplugged ? 'Plug the holes' : 'Swap to the driver';
    hint = unplugged ? 'Drag yellow plugs into each hole' : 'Drag the + bit into the chuck';
  } else if (s.stage === 'drive' || s.stage === 'done') {
    step = nP * 2 + 1;
    hintTitle = `Drive screws ${screwsDone}/${N}`;
    const anyPlaced = s.screwState.some((x) => x === 'placed');
    if (dead) hint = 'Drag the fresh pack onto the drill';
    else if (!anyPlaced && unplugged) hint = 'Plug a hole, then drop a screw in';
    else if (!anyPlaced && s.screwsLeft > 0) hint = 'Drag a screw onto a pilot hole';
    else if (aligned < 0) hint = 'Put the driver on a screw head';
    else if (V?.clutch) hint = 'Full trigger is fine. Clutch clicks = stop';
    else if (V?.maxDrive) hint = 'Gentle! Stay under the red line';
    else hint = 'Fast to start, feather to flush';
  }

  // gauge
  const gaugeHole = s.lockHole >= 0 ? s.lockHole : s.stage === 'pilot' ? aligned : -1;
  const gaugeScrew = s.bit === 'drv' && aligned >= 0 ? aligned : -1;

  const pegCols = Math.ceil(VW / 31) + 1;
  const bitInChuck = s.bit;
  const ready = !!s.bit && phase === 'play';
  const bob = Math.sin(s.t * 5) * 3;
  const trayGlow =
    C.tool === 'scanner'
      ? s.stage === 'pilot' && !s.seen
      : C.tool === 'battery'
        ? s.battery < 0.25
        : s.stage === 'pilot' && s.pass === 0 && aligned >= 0 && !(C.tool === 'tape' ? s.taped : s.oiled)[aligned];

  return (
    <GameRoot bg="#3A2E22">
      <HintBar title={hintTitle} hint={hint} step={step} total={nP * 2 + 2} accent={colors.gold} />
      <View {...bind} accessibilityLabel={instruction} style={[styles.scene, bind.style]}>
        {size.w > 0 && (
          <Svg width={size.w} height={size.h} viewBox={`0 0 ${VW} ${VH}`}>
            {/* workshop wall */}
            <Rect x={0} y={0} width={VW} height={VH} fill="#6E5236" />
            {Array.from({ length: pegCols }, (_, cx) =>
              Array.from({ length: 9 }, (_, cy) => <Circle key={`${cx}-${cy}`} cx={16 + cx * 31} cy={14 + cy * 28} r={3} fill="#4E3824" />),
            )}

            {/* work surface, cross-section */}
            <Board
              material={C.material}
              top={WOOD_TOP}
              bot={WOOD_BOT}
              stud={V?.stud && (s.seen || phase === 'done') ? HOLES[s.hazard] : undefined}
              pipe={V?.pipe && (s.seen || s.failWhy === 'pipe') ? HOLES[s.hazard] : undefined}
              tileCrack={s.failWhy === 'crack' ? [s.drillX] : undefined}
            />
            {/* depth tape reference line inside the wood */}
            {s.stage === 'pilot' &&
              HOLES.map((hx, i) =>
                s.holeState[i] === 'todo' ? (
                  <Line key={`ref${i}`} x1={hx - 9} y1={PLATE_TOP + pass.T} x2={hx + 9} y2={PLATE_TOP + pass.T} stroke={colors.blue} strokeWidth={2} strokeDasharray="3 3" opacity={0.7} />
                ) : null,
              )}
            {/* pilot holes as drilled */}
            {HOLES.map((hx, i) =>
              s.hole[i] > 10 ? (
                <Rect
                  key={`h${i}`}
                  x={hx - 3}
                  y={WOOD_TOP}
                  width={6}
                  height={s.hole[i] - 10}
                  fill={C.material === 'steel' ? '#3A4652' : s.flags[i].wobble ? '#5A3A1A' : '#7A4E22'}
                  rx={s.flags[i].wobble ? 3 : 0}
                />
              ) : null,
            )}

            {/* bracket */}
            <Rect x={60} y={PLATE_TOP} width={258} height={WOOD_TOP - PLATE_TOP} fill={C.plateColor} stroke={OUT} strokeWidth={3} />
            {C.upright && <Rect x={308} y={170} width={10} height={PLATE_TOP - 170} fill={C.plateColor} stroke={OUT} strokeWidth={3} />}
            <Line x1={64} y1={PLATE_TOP + 3} x2={304} y2={PLATE_TOP + 3} stroke="#FFFFFF" strokeWidth={2} opacity={0.5} />
            {HOLES.map((hx) => (
              <Rect key={`bh${hx}`} x={hx - 5} y={PLATE_TOP + 1.5} width={10} height={7} fill="#3A4652" />
            ))}
            {HOLES.map((hx, i) =>
              s.sink[i] > 0.5 ? (
                <Polygon key={`cs${i}`} points={`${hx - s.sink[i] * 0.8},${PLATE_TOP} ${hx + s.sink[i] * 0.8},${PLATE_TOP} ${hx},${PLATE_TOP + s.sink[i]}`} fill="#5A3A1A" stroke={OUT} strokeWidth={1.5} />
              ) : null,
            )}
            {HOLES.map((hx, i) => (s.plugged[i] ? <PlugArt key={`pl${i}`} x={hx} top={PLATE_TOP} /> : null))}
            {HOLES.map((hx, i) =>
              s.taped[i] && s.holeState[i] === 'todo' ? <Rect key={`tp${i}`} x={hx - 13} y={PLATE_TOP - 3} width={26} height={9} fill="#E9D7A4" stroke={OUT} strokeWidth={1.5} opacity={0.9} /> : null,
            )}
            {HOLES.map((hx, i) => (s.oiled[i] ? <Path key={`oil${i}`} d={`M${hx - 10},${PLATE_TOP + 1} Q${hx},${PLATE_TOP - 9} ${hx + 10},${PLATE_TOP + 1} Z`} fill="#4A3A10" opacity={0.85} /> : null))}

            {/* target marks */}
            {phase === 'play' &&
              s.stage === 'pilot' &&
              HOLES.map((hx, i) =>
                V?.pipe && s.seen && i === s.hazard && s.holeState[i] === 'todo' ? (
                  <Path
                    key={`m${i}`}
                    d={`M${hx - 8},${PLATE_TOP - 26} l16,16 M${hx + 8},${PLATE_TOP - 26} l-16,16`}
                    stroke={colors.red}
                    strokeWidth={5}
                    strokeLinecap="round"
                  />
                ) : s.holeState[i] === 'todo' && s.lockHole !== i ? (
                  <Polygon
                    key={`m${i}`}
                    points={`${hx - 7},${PLATE_TOP - 16 + bob} ${hx + 7},${PLATE_TOP - 16 + bob} ${hx},${PLATE_TOP - 6 + bob}`}
                    fill={aligned === i ? colors.green : colors.gold}
                    stroke={OUT}
                    strokeWidth={2}
                  />
                ) : s.holeState[i] === 'good' || s.holeState[i] === 'deep' ? (
                  <Circle key={`m${i}`} cx={hx} cy={PLATE_TOP - 12} r={5} fill={s.holeState[i] === 'good' ? colors.green : colors.gold} stroke={OUT} strokeWidth={2} />
                ) : null,
              )}
            {s.drag?.kind === 'screw' &&
              HOLES.map((hx, i) =>
                s.screwState[i] === 'none' ? (
                  <Rect
                    key={`st${i}`}
                    x={hx - 16}
                    y={PLATE_TOP - 70}
                    width={32}
                    height={76}
                    rx={10}
                    fill="none"
                    stroke={Math.abs(s.drag!.x - hx) < 22 ? colors.green : colors.gold}
                    strokeWidth={2.5}
                    strokeDasharray="5 4"
                  />
                ) : null,
              )}

            {/* screws */}
            {HOLES.map((hx, i) =>
              s.screwState[i] !== 'none' ? (
                <ScrewArt
                  key={`s${i}`}
                  x={hx}
                  headTop={headTop(s.screwD[i])}
                  state={s.screwState[i]}
                  spinning={aligned === i && s.speed > 0.08 && s.screwState[i] === 'placed'}
                  t={s.t}
                />
              ) : null,
            )}

            {/* depth gauge */}
            {gaugeScrew >= 0 ? (
              <Gauge x={26} y={110} h={140} value={s.screwD[gaugeScrew]} max={1.15} lo={C.flushLo} hi={C.flushHi} bad={C.strip} icon="screw" />
            ) : (
              <Gauge
                x={26}
                y={110}
                h={140}
                value={gaugeHole >= 0 ? depthArr()[gaugeHole] : 0}
                max={pass.max}
                lo={pass.T - pass.tol}
                hi={pass.T + pass.tol}
                bad={pass.deep}
                icon="bit"
              />
            )}

            {/* drill */}
            <DrillArt
              x={s.drillX}
              tipY={tip}
              bit={bitInChuck}
              spin={s.speed}
              trig={Math.max(s.trigIn, s.space ? 1 : 0)}
              t={s.t}
              held={!!s.drillTouch}
              tape={bitInChuck === pass.bit ? pass.T : undefined}
              tint={V?.heat && bitInChuck === pass.bit ? (s.blued ? '#4F7FC4' : s.heat > 0.7 ? '#E07A3A' : s.heat > 0.4 ? '#E0B070' : undefined) : undefined}
            />
            {phase === 'play' && s.stage === 'bit' && !s.drag && (
              <Circle cx={s.drillX} cy={tip - 74 + bob} r={13} fill="none" stroke={colors.gold} strokeWidth={2.5} strokeDasharray="4 4" />
            )}

            {s.dust.map((q, k) => (
              <Rect key={k} x={q.x} y={q.y} width={3} height={3} fill={q.c ?? DUST[C.material]} />
            ))}

            {/* dock: bit holder and screw box */}
            <Rect x={6} y={DOCK_Y} width={330} height={VH - DOCK_Y - 6} rx={14} fill="#1B2229" stroke={OUT} strokeWidth={3} />
            {C.slots.map((slot) => {
              const glow = phase === 'play' && ((s.stage === 'bit' && slot.id !== 'drv') || (s.stage === 'swap' && slot.id === 'drv' && !unplugged));
              const gone = slot.id === s.bit || (s.drag?.kind === 'bit' && s.drag.id === slot.id);
              return (
                <G key={slot.id}>
                  <Rect x={slot.x - 19} y={BIT_TOP - 8} width={38} height={86} rx={8} fill={glow ? '#2A3440' : '#161C22'} stroke={glow ? colors.gold : '#2E3944'} strokeWidth={2} />
                  {!gone && <BitArt x={slot.x} top={BIT_TOP} id={slot.id} />}
                  <SvgText x={slot.x} y={VH - 12} fontSize={C.slots.length > 4 || BITS[slot.id].label.length > 4 ? 8.5 : 10} fontFamily={fonts.brand} fill="#9AA6B2" textAnchor="middle">
                    {BITS[slot.id].label}
                  </SvgText>
                </G>
              );
            })}
            <Rect
              x={BOX.x}
              y={BOX.y}
              width={BOX.w}
              height={BOX.h}
              rx={8}
              fill="#2A1F14"
              stroke={phase === 'play' && (s.stage === 'swap' || s.stage === 'drive') && (s.screwsLeft > 0 || s.plugsLeft > 0) ? colors.gold : '#2E3944'}
              strokeWidth={2}
            />
            {Array.from({ length: s.screwsLeft - (s.drag?.kind === 'screw' ? 1 : 0) }, (_, k) => (
              <G key={k} transform={`translate(${BOX.x + 16},${BOX.y + 18 + k * Math.min(24, 56 / Math.max(1, N - 1))}) rotate(-90)`}>
                <ScrewArt x={0} headTop={0} state="placed" spinning={false} t={0} />
              </G>
            ))}
            {V?.plugs && (
              <G>
                <Line x1={BOX.x + PLUG_COL - 4} y1={BOX.y + 6} x2={BOX.x + PLUG_COL - 4} y2={BOX.y + BOX.h - 6} stroke="#4A3A28" strokeWidth={2} />
                {Array.from({ length: s.plugsLeft - (s.drag?.kind === 'plug' ? 1 : 0) }, (_, k) => (
                  <G key={`pb${k}`} transform={`translate(${BOX.x + PLUG_COL + 8 + (k % 2) * 14},${BOX.y + 10 + Math.floor(k / 2) * 24}) rotate(0)`}>
                    <PlugArt x={0} top={0} len={18} />
                  </G>
                ))}
              </G>
            )}

            {/* trigger */}
            <TriggerArt
              x={TRIG_X}
              top={TRIG_TOP}
              travel={TRAVEL}
              input={Math.max(s.trigIn, s.space ? 1 : 0)}
              speed={s.speed}
              active={!!s.trigTouch || s.space}
              ready={ready}
              t={s.t}
              limit={V?.maxDrive && s.bit === 'drv' ? V.maxDrive : undefined}
            />
            {C.tool && <Tray tool={C.tool} has={!(s.drag?.kind === 'tool')} glow={phase === 'play' && trayGlow} />}
            {C.panel && <Panel kind={C.panel} hammer={s.hammer} clutch={s.clutch} battery={s.battery} heat={s.heat} blued={s.blued} time={s.timeLeft} t={s.t} />}

            {/* dragged item follows the finger */}
            {s.drag?.kind === 'bit' && (
              <G opacity={0.95}>
                <BitArt x={s.drag.x} top={s.drag.y - 20} id={s.drag.id} />
              </G>
            )}
            {s.drag?.kind === 'screw' && <ScrewArt x={s.drag.x} headTop={s.drag.y - 20} state="placed" spinning={false} t={0} />}
            {s.drag?.kind === 'plug' && <PlugArt x={s.drag.x} top={s.drag.y - 18} />}
            {s.drag?.kind === 'tool' && (
              <ToolArt
                id={s.drag.id}
                x={s.drag.x}
                y={s.drag.y - 8}
                lit={s.drag.id === 'scanner' ? (scanHit(s.drag) ? (V?.pipe ? 'bad' : 'good') : null) : undefined}
              />
            )}

            {s.reason && <ReasonInset id={s.reason.id} cx={200} cy={60} want={C.passes[0].bit} screw={V?.screw} />}

            {s.burst && (
              <G
                transform={`translate(${190},${s.reason ? 140 : 70}) scale(${s.burst.age < 0.12 ? s.burst.age / 0.12 : 1})`}
                opacity={s.burst.age > 0.8 ? Math.max(0, 1 - (s.burst.age - 0.8) / 0.3) : 1}
              >
                <Polygon
                  points={Array.from({ length: 16 }, (_, k) => {
                    const a = (Math.PI * 2 * k) / 16;
                    const r = k % 2 ? 0.72 : 1;
                    return `${Math.cos(a) * r * 80},${Math.sin(a) * r * 32}`;
                  }).join(' ')}
                  fill={s.burst.color}
                  stroke={OUT}
                  strokeWidth={3}
                />
                <SvgText x={0} y={7} fontSize={19} fontFamily={fonts.brand} fill="#FFFFFF" stroke={OUT} strokeWidth={1} textAnchor="middle">
                  {s.burst.text}
                </SvgText>
              </G>
            )}
          </Svg>
        )}
        <Toast toast={toast} />
      </View>

      {phase === 'brief' && (
        <BriefCard
          kicker={title.toUpperCase()}
          title={V ? V.blurb : 'Pilot, then drive'}
          accent={colors.gold}
          visual={<BriefVisual bit={C.passes[0].bit} material={C.material} plate={C.plateColor} tool={C.tool} />}
          bullets={V?.bullets ?? ['Drag the right bit into the chuck', 'Drag the drill onto a mark, pull the trigger', 'Stop at the blue tape. Feather to flush']}
          cta="Grab the drill"
          onStart={() => {
            play('tap');
            setPhase('play');
          }}
        />
      )}

      {phase === 'done' && (
        <ResultCard
          success={!s.failed}
          title={s.failed ? FAIL_TITLE[s.failWhy] : 'Bracket mounted'}
          stars={stars}
          visual={<ResultVisual holes={HOLES} depths={s.screwD} states={s.screwState} showNone={!V} plate={C.plateColor} material={C.material} />}
          notes={variantNotes(s, V) ?? resultNotes(s.failed, s.wrongPicks, stripped, s.flags, s.screwState)}
          onDone={() => onComplete({ stars, score: Math.round((stars / 3) * 100) })}
          onRetry={restart}
        />
      )}
    </GameRoot>
  );
}

function spawnDust(s: ReturnType<typeof fresh>, x: number, c?: string) {
  s.dust.push({ x: x + (Math.random() - 0.5) * 14, y: PLATE_TOP - 2, vx: (Math.random() - 0.5) * 130, vy: -60 - Math.random() * 90, life: 0.7, c });
  if (s.dust.length > 60) s.dust.shift();
}

const FAIL_TITLE: Record<FailWhy, string> = {
  '': 'Bracket wobbles',
  strip: 'Bracket wobbles',
  pipe: 'Burst pipe!',
  crack: 'Tile cracked',
  time: 'Out of time',
};

/** Variant-specific result lines; undefined falls back to the base notes. */
function variantNotes(s: ReturnType<typeof fresh>, V: DrillVariant | undefined): string[] | undefined {
  if (!V) return undefined;
  if (s.failWhy === 'pipe') return ['You drilled into the water pipe.', 'Scan first; skip the red ✕ mark.'];
  if (s.failWhy === 'crack') return ['Hammer mode shatters tile.', 'Tile: DRILL mode, tape, slow start.'];
  if (s.failWhy === 'time') return ['The clock beat you.', 'Pilot all, then drive all: fewer bit swaps.'];
  if (s.failed && s.minor.nogrip) return ['Screws spin loose in hollow drywall.', 'Plug every hole that isn’t on the stud.'];
  if (s.failed && V.maxDrive) return ['Soft brass heads stripped.', 'Keep the trigger under the red line.'];
  if (s.failed && V.clutch) return ['Clutch set too high: it stripped.', 'Raise the clutch one click at a time.'];
  if (s.failed) return undefined;
  const notes: string[] = [];
  if (s.minor.nohammer) notes.push('Brick needs HAMMER mode.');
  if (s.minor.burn) notes.push('Oil + low speed keeps a metal bit sharp.');
  if (s.minor.nogrip) notes.push('Off-stud holes need a plug.');
  if (V.tape && s.flags.some((f) => f.walk)) notes.push('Tape stops the bit skating on glaze.');
  if (V.timeLimit && !notes.length) notes.push(`Done with ${Math.ceil(s.timeLeft)} s to spare.`);
  return notes.length ? notes.slice(0, 3) : undefined;
}

function resultNotes(
  failed: boolean,
  wrongPicks: number,
  stripped: number,
  flags: { deep: boolean; walk: boolean; wobble: boolean }[],
  screws: ScrewState[],
) {
  if (failed) return ['Two stripped screws won’t hold.', 'Let off the trigger as the head nears the metal.'];
  const notes: string[] = [];
  if (wrongPicks) notes.push('Pilot bit ≈ the screw’s core, not its threads.');
  if (flags.some((f) => f.deep)) notes.push('Tape on the bit = stop line.');
  if (flags.some((f) => f.walk)) notes.push('Start slow so the bit bites on the mark.');
  if (flags.some((f) => f.wobble)) notes.push('Keep the drill straight while it cuts.');
  if (stripped) notes.push('Feather the trigger for the last turns.');
  else if (screws.some((x) => x === 'sunk')) notes.push('Close! Ease off a touch earlier.');
  if (!notes.length) notes.push('Clean pilots, flush heads. Pro work.');
  return notes.slice(0, 3);
}

const BOARD_FILL: Record<DrillMaterial, string> = {
  pine: '#D79A55',
  oak: '#9C6436',
  deck: '#B9834E',
  brick: '#B5523B',
  steel: '#7D8995',
  tile: '#EAF3F6',
  drywall: '#ECE8E0',
};

function BriefVisual({ bit, material, plate, tool }: { bit: BitId; material: DrillMaterial; plate: string; tool: ToolId | null }) {
  return (
    <Svg width={240} height={110} viewBox="0 0 240 110">
      <Rect x={0} y={0} width={240} height={110} fill="#6E5236" />
      <Rect x={0} y={74} width={240} height={36} fill={BOARD_FILL[material]} />
      <Rect x={20} y={68} width={200} height={6} fill={plate} stroke={OUT} strokeWidth={2} />
      {/* bit with tape */}
      <BitArt x={60} top={68 - 74 + 30} id={bit} tape={30} />
      {/* screw flush */}
      <ScrewArt x={130} headTop={68} state="flush" spinning={false} t={0} />
      {tool && <ToolArt id={tool} x={96} y={36} />}
      {/* trigger */}
      <Rect x={190} y={10} width={30} height={56} rx={10} fill="#161C22" stroke={OUT} strokeWidth={2} />
      <Rect x={195} y={30} width={20} height={20} rx={4} fill={colors.red} stroke={OUT} strokeWidth={2} />
      <Path d="M205,16 L205,26 M201,22 L205,27 L209,22" stroke={colors.gold} strokeWidth={2.5} fill="none" />
    </Svg>
  );
}

function ResultVisual({
  holes,
  depths,
  states,
  showNone,
  plate,
  material,
}: {
  holes: number[];
  depths: number[];
  states: ScrewState[];
  showNone: boolean;
  plate: string;
  material: DrillMaterial;
}) {
  return (
    <Svg width={240} height={110} viewBox="40 170 280 140">
      <Rect x={40} y={170} width={280} height={140} fill="#6E5236" />
      <Rect x={40} y={WOOD_TOP} width={280} height={40} fill={BOARD_FILL[material]} />
      <Rect x={60} y={PLATE_TOP} width={240} height={10} fill={plate} stroke={OUT} strokeWidth={2.5} />
      {holes.map((hx, i) =>
        showNone || states[i] !== 'none' ? (
          <ScrewArt key={hx} x={hx} headTop={headTop(states[i] === 'none' ? 0 : depths[i])} state={states[i]} spinning={false} t={0} />
        ) : null,
      )}
    </Svg>
  );
}

const styles = StyleSheet.create({
  scene: { flex: 1, minHeight: 0, width: '100%', alignItems: 'center', justifyContent: 'center', position: 'relative' },
});
