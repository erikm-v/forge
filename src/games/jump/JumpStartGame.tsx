import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { G, Path, Rect } from 'react-native-svg';
import { fx, haptic, loop, play, stopLoops } from '@/src/audio/sfx';
import { colors, fonts } from '@/src/theme';
import { BriefCard, GameRoot, HintBar, ResultCard, Toast, useToast } from '../shared/GameShell';
import { Rope, smoothPath } from '../shared/rope';
import { Cable } from '../shared/cable';
import { RotaryTracker, clamp, dist, useGameLoop, useSceneDrag, type Pt } from '../shared/scene';
import type { GameResult } from '../types';
import { findVariant } from '../variants';
import { BriefVisual, CABLE, CarArt, ClampArt, OUT, SparkArt } from './art';
import {
  CAR_H,
  CAR_W,
  CLAMPS,
  KEY_MAX,
  KEY_ON,
  KEY_START,
  PACK,
  REV,
  SEG,
  SEQ,
  VB,
  isMinus,
  isPlus,
  isRedClamp,
  makeLayout,
  moveDonor,
  type CarId,
  type ClampId,
  type Hazard,
  type Layout,
  type Mode,
  type TargetId,
} from './layout';
import {
  BrushArt,
  CapArt,
  CapOpen,
  Crust,
  Darkness,
  Decoys,
  Frost,
  HeatBar,
  HybridBay,
  LeakBattery,
  PackArt,
  PhoneArt,
  TorchArt,
  TrunkBay,
} from './variantArt';
import { jumpVariants, type JumpVariant } from './variants';

type Props = {
  title: string;
  instruction: string;
  variant?: string;
  onComplete: (r: GameResult) => void;
};
type RopeName = 'red' | 'black';
type PropId = 'brush' | 'torch' | 'phone';
type JV = Partial<JumpVariant>;
type Held =
  | null
  | { kind: 'rope'; rope: RopeName; i: number; off: Pt; to?: Pt }
  | { kind: 'key'; car: CarId; base: number; tr: RotaryTracker }
  | { kind: 'prop'; id: PropId; off: Pt; last: Pt; scrub: number }
  | { kind: 'cap'; t: TargetId; start: Pt }
  | {
      kind: 'seat';
      c: ClampId;
      t: TargetId;
      wig: number;
      last: Pt;
      told: boolean;
    }
  | { kind: 'car'; off: Pt; bumped: boolean }
  | { kind: 'call' };

type World = {
  mode: Mode;
  L: Layout;
  n: number;
  red: Cable;
  black: Cable;
  attach: Record<ClampId, TargetId | null>;
  /** clamps bolted to a jump pack: never move */
  fixed: ClampId[];
  held: Held;
  ang: Record<CarId, number>;
  donorRunning: boolean;
  donorCrank: number;
  deadRunning: boolean;
  crankT: number;
  crankWarned: boolean;
  weakTold: boolean;
  clicked: boolean;
  charge: number;
  spark: { p: Pt; t: number; big: boolean } | null;
  stepMiss: Record<string, number>;
  t: number;
  ended: boolean;
  // variant state
  capOpen: Partial<Record<TargetId, boolean>>;
  crust: Partial<Record<TargetId, number>>;
  props: Partial<Record<PropId, Pt>>;
  heat: number;
  coughs: number;
  timeLeft: number;
  looseT: TargetId | null;
  looseOn: boolean;
  looseUsed: boolean;
  clickT: number;
  flickT: number;
  callT: number;
};

const SUBTLE: Record<string, string> = {
  c0: 'Tip: red goes on the dead battery + first',
  c1: 'Tip: other red end → donor battery +',
  c2: 'Tip: black → donor battery −',
  c3: 'Tip: last black → bare metal on the dead engine',
  start: 'Tip: start the donor car first',
  crank: 'Tip: wait for a full charge, crank in bursts',
  d0: 'Tip: last on, first off',
  d1: 'Tip: last on, first off',
  d2: 'Tip: last on, first off',
  d3: 'Tip: last on, first off',
};

const HAZARD_MSG: Record<Hazard['kind'], string> = {
  paint: 'Red on the car body shorts + to ground. Huge sparks.',
  fuel: 'Sparks next to a fuel line. That is how car fires start.',
  hv: 'Orange cables are high voltage. Never clamp a hybrid pack.',
};

function makeWorld(mode: Mode, V: JV): World {
  const L = makeLayout(mode, V);
  const n = L.npts;
  const bounds = { x0: 6, y0: 6, x1: L.w - 6, y1: L.h - 6 };
  const mk = (pts: Pt[]) =>
    new Cable(pts, {
      segLen: SEG,
      bounds,
      ...(V.stiff ? { stiffness: V.stiff } : {}),
    });
  const attach: Record<ClampId, TargetId | null> = {
    R0: null,
    R1: null,
    B0: null,
    B1: null,
  };
  const fixed: ClampId[] = [];
  let red: Cable;
  let black: Cable;
  if (V.pack) {
    // leads start at the pack terminals and coil out from there
    const from = (t: Pt, coil: Pt[]) => Rope.along([t, ...[...coil].reverse()], n, SEG).reverse();
    red = mk(from(L.targets.donorP!, L.redCoil));
    black = mk(from(L.targets.donorN!, L.blackCoil));
    red.pin(n - 1, L.targets.donorP);
    black.pin(n - 1, L.targets.donorN);
    attach.R1 = 'donorP';
    attach.B1 = 'donorN';
    fixed.push('R1', 'B1');
  } else {
    red = mk(Rope.along(L.redCoil, n, SEG));
    black = mk(Rope.along(L.blackCoil, n, SEG));
  }
  const props: World['props'] = {};
  if (V.crust) props.brush = L.spare[0];
  if (V.night) props.torch = L.spare[1];
  if (V.leaking) props.phone = L.spare[0];
  const crust: World['crust'] = {};
  V.crust?.forEach((t) => (crust[t] = 1));
  return {
    mode,
    L,
    n,
    red,
    black,
    attach,
    fixed,
    held: null,
    ang: { dead: 0, donor: 0 },
    donorRunning: false,
    donorCrank: 0,
    deadRunning: false,
    crankT: 0,
    crankWarned: false,
    weakTold: false,
    clicked: false,
    charge: 0,
    spark: null,
    stepMiss: {},
    t: 0,
    ended: false,
    capOpen: {},
    crust,
    props,
    heat: 0,
    coughs: 0,
    timeLeft: V.timeLimit ?? 0,
    looseT: V.loose ? (Math.random() < 0.5 ? 'deadP' : 'ground') : null,
    looseOn: false,
    looseUsed: false,
    clickT: 0,
    flickT: 0,
    callT: 0,
  };
}

const ropeOf = (w: World, c: ClampId) => (isRedClamp(c) ? w.red : w.black);
const idxOf = (w: World, c: ClampId) => (c[1] === '0' ? 0 : w.n - 1);
const clampAt = (w: World, rope: RopeName, i: number): ClampId | null =>
  i === 0 ? (rope === 'red' ? 'R0' : 'B0') : i === w.n - 1 ? (rope === 'red' ? 'R1' : 'B1') : null;
const occupant = (w: World, t: TargetId) => CLAMPS.find((c) => w.attach[c] === t) ?? null;
const attachedCount = (w: World) => SEQ.filter((t) => occupant(w, t)).length;
const movableOn = (w: World) => CLAMPS.filter((c) => w.attach[c] && !w.fixed.includes(c)).length;
const isLinked = (w: World) => SEQ.every((t) => occupant(w, t));
const capClosed = (w: World, t: TargetId) => w.L.caps.some((c) => c.t === t) && !w.capOpen[t];

function clampPose(w: World, c: ClampId) {
  const r = ropeOf(w, c);
  const i = idxOf(w, c);
  const j = i === 0 ? 1 : w.n - 2;
  const p = r.p(i);
  const q = r.p(j);
  const m = Math.hypot(p.x - q.x, p.y - q.y) || 1;
  return { p, dir: { x: (p.x - q.x) / m, y: (p.y - q.y) / m } };
}

function stepKey(w: World) {
  const n = attachedCount(w);
  if (w.deadRunning) return `d${4 - n}`;
  if (n < 4) return `c${n}`;
  if (!w.donorRunning) return 'start';
  return 'crank';
}

function stage(w: World) {
  if (w.deadRunning) return 3;
  if (!isLinked(w)) return 0;
  if (!w.donorRunning) return 1;
  return 2;
}

function orderMsg(tgt: TargetId, expected: TargetId) {
  if (tgt === 'donorP' && expected === 'deadP') return 'Start with the dead battery';
  if ((tgt === 'donorN' || tgt === 'ground') && (expected === 'deadP' || expected === 'donorP')) return 'Both reds go on before any black';
  if (tgt === 'ground' && expected === 'donorN') return 'Black on the donor first — ground is last';
  return 'Wrong order';
}

function disconnectMsg(tgt: TargetId, w: World) {
  const blacksOn = !!occupant(w, 'ground') || !!occupant(w, 'donorN');
  if ((tgt === 'deadP' || tgt === 'donorP') && blacksOn) return 'Blacks come off before reds';
  if (tgt === 'donorN') return 'Ground clamp comes off first';
  if (tgt === 'deadP') return 'Donor red comes off before dead red';
  return 'Reverse order — last on, first off';
}

const NONE: JV = {};

export function JumpStartGame({ title, variant, onComplete }: Props) {
  const V: JV = useMemo(() => findVariant(jumpVariants, variant) ?? NONE, [variant]);
  const [phase, setPhase] = useState<'brief' | 'play' | 'won' | 'failed'>('brief');
  const [mode, setMode] = useState<Mode>('tall');
  const [mistakes, setMistakes] = useState(0);
  const [failMsg, setFailMsg] = useState('');
  const [failTitle, setFailTitle] = useState('Zapped');
  const { toast, show } = useToast();
  const W = useRef<World>(makeWorld('tall', V));
  const mistakesRef = useRef(0);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      stopLoops();
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const mistake = (msg: string) => {
    const w = W.current;
    const key = stepKey(w);
    w.stepMiss[key] = (w.stepMiss[key] ?? 0) + 1;
    mistakesRef.current += 1;
    setMistakes(mistakesRef.current);
    fx.bad();
    show(msg, 'bad', 2400);
  };

  const hardFail = (msg: string, at: Pt | null, heading = 'Zapped') => {
    const w = W.current;
    w.ended = true;
    w.held = null;
    w.red.release();
    w.black.release();
    if (at) {
      w.spark = { p: at, t: 0, big: true };
      play('spark');
    } else play('thud');
    haptic('error');
    stopLoops();
    setFailMsg(msg);
    setFailTitle(heading);
    timer.current = setTimeout(() => setPhase('failed'), 900);
  };

  /** Push a clamp end a little off the terminal it bounced from. */
  const bounce = (c: ClampId) => {
    const w = W.current;
    const r = ropeOf(w, c);
    const i = idxOf(w, c);
    const j = i === 0 ? 2 : w.n - 3;
    const p = r.p(i);
    const q = r.p(j);
    const m = Math.hypot(q.x - p.x, q.y - p.y) || 1;
    const off = { x: ((q.x - p.x) / m) * 28, y: ((q.y - p.y) / m) * 28 };
    // shift the end of the lead back as one piece (moving only the clamp folds it over itself)
    const dirn = i === 0 ? 1 : -1;
    for (let k = 3; k >= 0; k--) {
      const idx = i + dirn * k;
      const pk = r.p(idx);
      r.place(idx, { x: pk.x + off.x * (1 - k / 4), y: pk.y + off.y * (1 - k / 4) });
    }
  };

  const handleDrop = (c: ClampId) => {
    const w = W.current;
    const r = ropeOf(w, c);
    const i = idxOf(w, c);
    const p = r.p(i);
    let tgt: TargetId | null = null;
    let bd = 30;
    (Object.keys(w.L.targets) as TargetId[]).forEach((t) => {
      const d = dist(p, w.L.targets[t]!);
      if (d < bd) {
        bd = d;
        tgt = t;
      }
    });
    const red = isRedClamp(c);
    // hazards that are closer than any real target
    const hz = w.L.hazards.find((h) => dist(p, h.p) < h.r && (!tgt || dist(p, h.p) < bd));
    if (hz && !w.deadRunning) {
      if (hz.kind === 'paint' && !red) {
        bounce(c);
        mistake("Paint doesn't conduct — find bare metal");
        return;
      }
      hardFail(HAZARD_MSG[hz.kind], p, hz.kind === 'fuel' ? 'Fire risk' : 'Zapped');
      return;
    }
    if (!tgt) {
      play('drop', 0.5);
      return;
    }
    const t: TargetId = tgt;
    const at = w.L.targets[t]!;
    if (w.deadRunning) {
      // taking cables off: never clamp back on
      play('drop', 0.5);
      bounce(c);
      return;
    }
    if (occupant(w, t)) {
      play('drop', 0.5);
      bounce(c);
      show('Already clamped', 'info');
      return;
    }
    if (capClosed(w, t)) {
      bounce(c);
      mistake(V.leaking ? 'Lift the cover and look first' : 'Flip the cap open first');
      return;
    }
    if (V.leaking && (t === 'deadP' || t === 'deadN')) {
      hardFail('A cracked, leaking battery can explode when jumped. Call a tow.', at, 'Boom');
      return;
    }
    if (V.pack && w.donorRunning) {
      bounce(c);
      mistake('Switch the pack off before clamping');
      return;
    }
    if (red && isMinus(t)) {
      hardFail('Red on a − terminal is reversed polarity. It can blow fuses and fry the electronics.', at);
      return;
    }
    if (red && t === 'ground') {
      hardFail('Red on bare metal shorts the + side straight to the car body. Huge sparks.', at);
      return;
    }
    if (!red && isPlus(t)) {
      hardFail('Black on a + terminal is reversed polarity. It can blow fuses and fry the electronics.', at);
      return;
    }
    if (!red && t === 'deadN') {
      bounce(c);
      mistake('Spark near battery gas — use bare metal');
      return;
    }
    if ((w.crust[t] ?? 0) > 0.12) {
      bounce(c);
      mistake('Crust blocks contact — scrub it');
      return;
    }
    const expected = SEQ.find((s) => !occupant(w, s)) ?? 'ground';
    if (t !== expected) {
      bounce(c);
      mistake(orderMsg(t, expected));
      return;
    }
    w.attach[c] = t;
    r.pin(i, at);
    play('snap');
    haptic('medium');
    if (t === w.looseT && !w.looseUsed) {
      w.looseUsed = true;
      w.looseOn = true;
    }
    if (t === 'ground') {
      w.spark = { p: at, t: 0, big: false };
      play('spark', 0.8);
    }
    if (isLinked(w)) fx.good();
    else fx.step();
  };

  const onDown = (p: Pt) => {
    const w = W.current;
    if (phaseRef.current !== 'play' || w.ended) return false;
    // loose props (brush / torch / phone) sit on top
    for (const id of ['phone', 'brush', 'torch'] as PropId[]) {
      const q = w.props[id];
      if (!q || dist(p, q) > (id === 'phone' ? 32 : 24)) continue;
      if (id === 'phone') {
        if (V.leaking && !w.capOpen.deadP) {
          mistake('Check the battery first');
          return false;
        }
        w.held = { kind: 'call' };
        w.callT = 0;
        play('beep', 0.6);
        return true;
      }
      w.held = {
        kind: 'prop',
        id,
        off: { x: q.x - p.x, y: q.y - p.y },
        last: q,
        scrub: 0,
      };
      play('pickup', 0.6);
      return true;
    }
    // clamps (very close ones beat the keys)
    let best: ClampId | null = null;
    let bd = 34;
    for (const c of CLAMPS) {
      if (w.fixed.includes(c)) continue;
      const { p: cp, dir } = clampPose(w, c);
      const d = Math.min(dist(p, cp), dist(p, { x: cp.x - dir.x * 30, y: cp.y - dir.y * 30 }));
      if (d < bd) {
        bd = d;
        best = c;
      }
    }
    const grabClamp = (c: ClampId) => {
      const tgt = w.attach[c];
      const r = ropeOf(w, c);
      const i = idxOf(w, c);
      if (tgt) {
        if (w.deadRunning) {
          if (V.pack && w.donorRunning) {
            mistake('Switch the pack off first');
            return false;
          }
          const expected = REV.find((s) => occupant(w, s) && !w.fixed.includes(occupant(w, s)!));
          if (tgt !== expected) {
            mistake(disconnectMsg(tgt, w));
            return false;
          }
        } else if (V.loose) {
          // hold & wiggle in place; pull well away to take it off
          w.held = { kind: 'seat', c, t: tgt, wig: 0, last: p, told: false };
          play('tap', 0.5);
          return true;
        }
        w.attach[c] = null;
        if (tgt === w.looseT) w.looseOn = false;
        r.unpin(i);
        play('clunk', 0.5);
      }
      const cp = r.p(i);
      r.grab(i, cp);
      w.held = {
        kind: 'rope',
        rope: isRedClamp(c) ? 'red' : 'black',
        i,
        off: { x: cp.x - p.x, y: cp.y - p.y },
      };
      play('pickup');
      haptic('light');
      return true;
    };
    if (best && bd < 20) return grabClamp(best);
    // caps / covers
    for (const cap of w.L.caps) {
      if (w.capOpen[cap.t]) continue;
      const hit = cap.big ? Math.abs(p.x - cap.p.x) < 70 && Math.abs(p.y - cap.p.y) < 48 : dist(p, cap.p) < 26;
      if (hit) {
        w.held = { kind: 'cap', t: cap.t, start: p };
        play('tap', 0.4);
        return true;
      }
    }
    for (const car of ['dead', 'donor'] as CarId[]) {
      const k = w.L[car].key;
      if (V.pack && car === 'donor') {
        if (dist(p, k) < 28) {
          togglePack();
          return false;
        }
        continue;
      }
      if (dist(p, k) < 44) {
        const tr = new RotaryTracker();
        tr.start(p, k);
        w.held = { kind: 'key', car, base: w.ang[car], tr };
        play('tap', 0.4);
        return true;
      }
    }
    if (best) return grabClamp(best);
    // grab mid-cable to tidy it
    let rb: RopeName | null = null;
    let ri = -1;
    let rd = 24;
    for (const rn of ['red', 'black'] as RopeName[]) {
      const r = w[rn];
      for (let i = 1; i < w.n - 1; i++) {
        const d = dist(p, r.p(i));
        if (d < rd) {
          rd = d;
          rb = rn;
          ri = i;
        }
      }
    }
    if (rb) {
      const r = w[rb];
      r.grab(ri, p);
      w.held = { kind: 'rope', rope: rb, i: ri, off: { x: 0, y: 0 } };
      play('pickup', 0.4);
      return true;
    }
    // short leads: push the donor car closer
    const D = w.L.donor;
    if (w.L.donorRange && p.x > D.x && p.x < D.x + CAR_W && p.y > D.y && p.y < D.y + CAR_H) {
      if (w.donorRunning || occupant(w, 'donorP') || occupant(w, 'donorN')) {
        show('Unclamp and stop it before moving', 'info');
        return false;
      }
      w.held = {
        kind: 'car',
        off: { x: D.x - p.x, y: D.y - p.y },
        bumped: false,
      };
      play('tap', 0.4);
      return true;
    }
    return false;
  };

  const togglePack = () => {
    const w = W.current;
    if (!w.donorRunning) {
      if (!isLinked(w)) {
        mistake('Clamp up before powering on');
        return;
      }
      w.donorRunning = true;
      play('beep');
      fx.step();
      show('Pack on', 'good');
    } else {
      w.donorRunning = false;
      play('beep', 0.6);
      show('Pack off', 'info');
    }
  };

  const onMove = (p: Pt) => {
    const w = W.current;
    const h = w.held;
    if (!h || w.ended) return;
    if (h.kind === 'rope') {
      const r = w[h.rope];
      let q = { x: p.x + h.off.x, y: p.y + h.off.y };
      const other = h.i === 0 ? w.n - 1 : h.i === w.n - 1 ? 0 : -1;
      if (other >= 0 && r.pinned[other]) {
        const a = r.p(other);
        const d = dist(q, a);
        const max = (w.n - 1) * SEG * 0.96;
        if (d > max)
          q = {
            x: a.x + ((q.x - a.x) / d) * max,
            y: a.y + ((q.y - a.y) / d) * max,
          };
      }
      r.drag(q);
      h.to = q;
    } else if (h.kind === 'key') {
      const k = w.L[h.car].key;
      h.tr.move(p, k, 6);
      w.ang[h.car] = clamp(h.base + h.tr.total, 0, KEY_MAX);
    } else if (h.kind === 'prop') {
      const q = {
        x: clamp(p.x + h.off.x, 14, w.L.w - 14),
        y: clamp(p.y + h.off.y, 14, w.L.h - 14),
      };
      const moved = dist(q, h.last);
      h.last = q;
      w.props[h.id] = q;
      if (h.id === 'brush') {
        for (const t of Object.keys(w.crust) as TargetId[]) {
          const k = w.crust[t] ?? 0;
          if (k <= 0 || dist(q, w.L.targets[t]!) > 26) continue;
          w.crust[t] = Math.max(0, k - moved / 420);
          h.scrub += moved;
          if (h.scrub > 50) {
            h.scrub = 0;
            play('creak', 0.35);
          }
          if (w.crust[t] === 0) {
            play('correct');
            show('Shiny!', 'good');
          }
        }
      }
    } else if (h.kind === 'cap') {
      if (dist(p, h.start) > 30) {
        w.capOpen[h.t] = true;
        w.held = null;
        play('clunk');
        haptic('light');
      }
    } else if (h.kind === 'seat') {
      const tp = w.L.targets[h.t]!;
      const c = h.c;
      const r = ropeOf(w, c);
      const i = idxOf(w, c);
      if (dist(p, tp) > 48) {
        // pulled clean off
        w.attach[c] = null;
        if (h.t === w.looseT) w.looseOn = false;
        r.unpin(i);
        r.grab(i, p);
        w.held = {
          kind: 'rope',
          rope: isRedClamp(c) ? 'red' : 'black',
          i,
          off: { x: 0, y: 0 },
        };
        play('clunk', 0.5);
        return;
      }
      h.wig += dist(p, h.last);
      h.last = p;
      r.pin(i, {
        x: tp.x + clamp((p.x - tp.x) * 0.25, -6, 6),
        y: tp.y + clamp((p.y - tp.y) * 0.25, -6, 6),
      });
      if (h.wig > 160 && !h.told) {
        h.told = true;
        if (h.t === w.looseT && w.looseOn) {
          w.looseOn = false;
          play('snap');
          haptic('medium');
          show('Bit through — solid', 'good');
        } else {
          play('tap', 0.5);
          show('Feels solid', 'info');
        }
      }
    } else if (h.kind === 'car') {
      const R = w.L.donorRange!;
      const D = w.L.donor;
      let v = R.axis === 'y' ? p.y + h.off.y : p.x + h.off.x;
      if (v < R.min) {
        v = R.min;
        if (!h.bumped) {
          h.bumped = true;
          play('thud');
          haptic('error');
          mistake('Bumped! Cars must never touch');
        }
      }
      v = Math.min(R.max, v);
      if (R.axis === 'y') moveDonor(w.L, D.x, v);
      else moveDonor(w.L, v, D.y);
    }
  };

  const onUp = () => {
    const w = W.current;
    const h = w.held;
    w.held = null;
    if (!h || w.ended) return;
    if (h.kind === 'rope') {
      const r = w[h.rope];
      // a fast flick may leave the clamp trailing the finger: drop it where the finger let go
      if (h.to && (h.i === 0 || h.i === w.n - 1)) r.place(h.i, h.to);
      r.release();
      const c = clampAt(w, h.rope, h.i);
      if (c) handleDrop(c);
    } else if (h.kind === 'key') {
      h.tr.end();
      w.clicked = false;
    } else if (h.kind === 'seat') {
      ropeOf(w, h.c).pin(idxOf(w, h.c), w.L.targets[h.t]);
    } else if (h.kind === 'prop') {
      play('drop', 0.4);
    } else if (h.kind === 'call') {
      w.callT = 0;
    }
  };

  const win = () => {
    const w = W.current;
    w.ended = true;
    timer.current = setTimeout(() => {
      stopLoops();
      setPhase('won');
    }, 700);
  };

  const step = (dt: number) => {
    const w = W.current;
    if (w.spark) {
      w.spark.t += dt;
      if (w.spark.t > (w.spark.big ? 0.9 : 0.6)) w.spark = null;
    }
    if (phaseRef.current !== 'play') return;
    w.t += dt;
    w.red.step(dt);
    w.black.step(dt);
    if (w.ended) return;
    const h = w.held;
    const linked = isLinked(w);

    if (V.timeLimit) {
      w.timeLeft -= dt;
      if (w.timeLeft <= 0) {
        w.timeLeft = 0;
        hardFail("Out of time. Traffic doesn't wait.", null, 'Too slow');
        return;
      }
    }

    if (h?.kind === 'call') {
      w.callT += dt;
      if (w.callT >= 1.3) {
        w.held = null;
        play('correct');
        fx.good();
        show('Tow truck on the way', 'good');
        win();
        return;
      }
    }

    // keys spring back when let go
    (['dead', 'donor'] as CarId[]).forEach((car) => {
      if (h?.kind === 'key' && h.car === car) return;
      const run = car === 'dead' ? w.deadRunning : w.donorRunning;
      w.ang[car] += ((run ? KEY_ON : 0) - w.ang[car]) * Math.min(1, dt * 14);
    });

    // donor ignition
    let starterVol = 0;
    const donorTurn = h?.kind === 'key' && h.car === 'donor' && w.ang.donor >= KEY_START && !w.donorRunning;
    if (donorTurn) {
      if (!linked) {
        w.held = null;
        mistake('Hook up all 4 clamps before starting');
      } else {
        w.donorCrank += dt;
        starterVol = V.hybrid ? 0 : 0.8;
        if (w.donorCrank > 0.7) {
          w.donorRunning = true;
          w.donorCrank = 0;
          play(V.hybrid ? 'beep' : 'clunk');
          fx.step();
          show(V.hybrid ? 'Hybrid READY' : 'Donor running', 'good');
        }
      }
    } else w.donorCrank = 0;

    // dead car ignition
    const deadTurn = h?.kind === 'key' && h.car === 'dead' && w.ang.dead >= KEY_START && !w.deadRunning;
    if (deadTurn) {
      const powered = linked && w.donorRunning;
      if (V.heat) {
        w.heat += dt / 3.2;
        if (w.heat >= 1) {
          hardFail('Starter overheated. Crank a few seconds, then let it rest.', null, 'Cooked');
          return;
        }
      }
      if (!powered) {
        if (!w.clicked) {
          w.clicked = true;
          const key = stepKey(w);
          w.stepMiss[key] = (w.stepMiss[key] ?? 0) + 1;
          play('tap');
          haptic('light');
          show("Click… nothing. Battery's flat", 'info');
        }
      } else if (w.looseOn) {
        // bad contact: rapid clicking, no crank
        w.clickT -= dt;
        if (w.clickT <= 0) {
          w.clickT = 0.11;
          play('tap', 0.7);
        }
        if (!w.clicked) {
          w.clicked = true;
          w.stepMiss.crank = (w.stepMiss.crank ?? 0) + 1;
          show('Click-click-click… bad contact', 'info');
        }
      } else {
        w.crankT += dt;
        starterVol = 0.3 + 0.6 * w.charge;
        if (w.charge >= 0.98 && w.crankT >= 1.2) {
          if (w.coughs < (V.bursts ?? 1) - 1) {
            w.coughs += 1;
            w.charge = 0.55;
            w.held = null;
            play('thud');
            haptic('medium');
            show('It coughed… charge, then again', 'info');
          } else {
            w.deadRunning = true;
            w.crankT = 0;
            play('clunk');
            fx.good();
            show('It fired!', 'good');
          }
        } else {
          if (w.charge < 0.98) w.charge = Math.max(0, w.charge - dt * 0.06);
          if (w.crankT > 1.6 && !w.weakTold && w.charge < 0.98) {
            w.weakTold = true;
            show('Weak crank… needs more charge', 'info');
          }
          if (w.crankT > 5 && !w.crankWarned) {
            w.crankWarned = true;
            mistake('Crank in short bursts — let it rest');
          }
        }
      }
    } else {
      w.crankT = 0;
      w.weakTold = false;
      w.crankWarned = false;
      if (V.heat) w.heat = Math.max(0, w.heat - dt / 6);
    }

    if (linked && w.donorRunning && !w.deadRunning && !deadTurn && !w.looseOn)
      w.charge = Math.min(1, w.charge + dt / (V.chargeTime ?? 4.5));
    if (w.deadRunning) w.charge = 1;

    // loose clamp flickers while current tries to flow
    if (w.looseOn && w.donorRunning && w.looseT) {
      w.flickT -= dt;
      if (w.flickT <= 0) {
        w.flickT = 1.1 + Math.random() * 0.6;
        w.spark = { p: w.L.targets[w.looseT]!, t: 0, big: false };
        play('spark', 0.25);
      }
    }

    loop('starter', starterVol);
    loop('idle', (w.donorRunning && !V.pack && !V.hybrid ? 0.45 : 0) + (w.deadRunning ? 0.4 : 0));
    if (V.short) loop('motor', h?.kind === 'car' ? 0.5 : 0);

    // all cables off with the dead car running → done
    if (w.deadRunning && movableOn(w) === 0 && w.held?.kind !== 'rope' && !(V.pack && w.donorRunning)) win();
  };

  useGameLoop(step, phase === 'play' || !!W.current.spark);

  const vb = VB[mode];
  /** glossary key of whatever is under a point (viewBox units), from current positions */
  const info = (p: Pt): string | null => {
    const w = W.current;
    const L = w.L;
    const inBox = (x: number, y: number, bw: number, bh: number, pad = 0) => p.x >= x - pad && p.x <= x + bw + pad && p.y >= y - pad && p.y <= y + bh + pad;
    const torch = w.props.torch;
    if (torch) {
      if (dist(p, torch) < 24) return 'torch';
      if (dist(p, torch) > (w.L.mode === 'tall' ? 96 : 110)) return null;
    }
    if (w.props.phone && dist(p, w.props.phone) < 32) return 'tow-call';
    if (w.props.brush && dist(p, w.props.brush) < 24) return 'wire-brush';
    // clamps first, then caps/covers
    for (const c of CLAMPS) {
      const { p: cp, dir } = clampPose(w, c);
      if (Math.min(dist(p, cp), dist(p, { x: cp.x - dir.x * 22, y: cp.y - dir.y * 22 })) < 24) return isRedClamp(c) ? 'red-clamp' : 'black-clamp';
    }
    for (const cap of L.caps) {
      if (w.capOpen[cap.t]) continue;
      if (cap.big ? Math.abs(p.x - cap.p.x) < 70 && Math.abs(p.y - cap.p.y) < 48 : dist(p, cap.p) < 26) return cap.big ? 'battery-cover' : 'terminal-cap';
    }
    for (const t of Object.keys(w.crust) as TargetId[]) {
      if ((w.crust[t] ?? 0) > 0.02 && L.targets[t] && dist(p, L.targets[t]!) < 24) return 'corrosion';
    }
    for (const t of ['deadP', 'donorP', 'deadN', 'donorN', 'ground'] as TargetId[]) {
      const tp = L.targets[t];
      if (!tp || dist(p, tp) > 24) continue;
      if (t === 'ground') return V.decoys ? 'engine-hook' : 'bare-metal';
      if (t === 'deadP') return V.remote ? 'remote-post' : 'positive';
      if (t === 'donorP') return V.hybrid ? 'jump-terminal' : 'positive';
      if (t === 'donorN' && V.hybrid) return 'ground-bolt';
      return isPlus(t) ? 'positive' : 'negative';
    }
    for (const hz of L.hazards) {
      if (hz.kind === 'fuel' && dist(p, hz.p) < hz.r) return 'fuel-line';
    }
    for (const rn of ['red', 'black'] as RopeName[]) {
      for (let i = 1; i < w.n - 1; i++) if (dist(p, w[rn].p(i)) < 14) return 'jumper-cables';
    }
    const hv = L.hazards.find((h) => h.kind === 'hv');
    if (hv && dist(p, hv.p) < hv.r) return 'hybrid-hv';
    // ignition / pack button
    for (const car of ['dead', 'donor'] as CarId[]) {
      const k = L[car].key;
      if (V.pack && car === 'donor') {
        if (dist(p, k) < 26) return 'pack-power';
        continue;
      }
      if (dist(p, k) < 40) return 'ignition-key';
    }
    const D = L.dead;
    const N = L.donor;
    if (V.heat && inBox(D.x + 140, D.y + 128, 12, 64, 6)) return 'heat-bar';
    if (V.pack) {
      if (inBox(N.x, N.y, PACK.w, PACK.h + 20)) return 'jump-pack';
    } else if (inBox(N.x, N.y, CAR_W, CAR_H)) {
      const q = { x: p.x - N.x, y: p.y - N.y };
      const lb = (x: number, y: number, bw: number, bh: number) => q.x >= x && q.x <= x + bw && q.y >= y && q.y <= y + bh;
      if (V.hybrid) {
        if (lb(22, 32, 132, 88)) return 'hybrid-hv';
        if (lb(13, 156, 40, 40)) return 'fuse-box';
        if (lb(274, 148, 50, 42)) return 'ground-bolt';
      } else if (lb(26, 36, 124, 80)) return 'battery';
      if (!V.hybrid && lb(268, 150, 54, 38)) return 'coolant';
      if (lb(176, 30, 144, 118)) return 'engine';
      return 'donor';
    }
    if (inBox(D.x, D.y, CAR_W, CAR_H)) {
      const q = { x: p.x - D.x, y: p.y - D.y };
      const lb = (x: number, y: number, bw: number, bh: number) => q.x >= x && q.x <= x + bw && q.y >= y && q.y <= y + bh;
      if (lb(38, 90, 100, 18) || (V.remote && lb(32, 102, 62, 10))) return 'charge-meter';
      if (lb(26, 36, 124, 80)) return 'battery';
      if (V.remote && lb(194, 156, 60, 40)) return 'fuse-box';
      if (lb(268, 138, 58, 48)) return V.decoys ? 'painted-metal' : 'bare-metal';
      if (lb(176, 30, 144, 118)) return 'engine';
      return 'dead-car';
    }
    return null;
  };

  const { bind, size } = useSceneDrag(vb.w, vb.h, { onDown, onMove, onUp, info }, phase === 'play');

  // choose stacked / side-by-side from the scene's aspect while the brief is up
  const want: Mode = size.w > 0 ? (size.w > size.h * 1.1 ? 'wide' : 'tall') : mode;
  if (phase === 'brief' && want !== mode) setMode(want);
  if (phase === 'brief' && W.current.mode !== mode) W.current = makeWorld(mode, V);

  const start = () => {
    if (timer.current) clearTimeout(timer.current);
    stopLoops();
    setMode(want);
    W.current = makeWorld(want, V);
    mistakesRef.current = 0;
    setMistakes(0);
    setFailMsg('');
    setPhase('play');
    play('whoosh', 0.5);
  };

  const w = W.current;
  const st = stage(w);
  const key = stepKey(w);
  const tip = (w.stepMiss[key] ?? 0) >= 2 ? (V.tips?.[key] ?? SUBTLE[key]) : undefined;
  const TITLES = ['Hook up the cables', 'Cables on', 'Charging…', "It's running!"];
  const HINTS = [
    'Drag each clamp onto the right spot.',
    'What has to run first?',
    'Let it charge, then crank the dead car.',
    'Now take the cables off safely.',
  ];
  const stars = Math.max(1, 3 - mistakes);
  const heldRope = w.held?.kind === 'rope' ? w.held.rope : null;
  const heldClamp: ClampId | null = w.held?.kind === 'rope' ? clampAt(w, w.held.rope, w.held.i) : null;
  const heldProp = w.held?.kind === 'prop' ? w.held.id : null;

  const ropeOrder: RopeName[] = heldRope === 'red' ? ['black', 'red'] : ['red', 'black'];
  const torch = w.props.torch;
  const secs = Math.ceil(w.timeLeft);

  return (
    <GameRoot>
      <HintBar
        title={TITLES[st]}
        hint={tip ?? V.hints?.[st] ?? HINTS[st]}
        tone={tip ? 'warn' : st === 3 ? 'good' : 'normal'}
        step={st}
        total={4}
        accent="#3A9EE8"
        right={
          V.timeLimit ? (
            <Text style={[styles.clock, secs <= 15 && { color: colors.red }]}>
              {Math.floor(secs / 60)}:{String(secs % 60).padStart(2, '0')}
            </Text>
          ) : undefined
        }
      />
      <View {...bind} style={[styles.scene, bind.style]}>
        {size.w > 0 && (
          <Svg width={size.w} height={size.h} viewBox={`0 0 ${vb.w} ${vb.h}`}>
            <Rect x={0} y={0} width={vb.w} height={vb.h} fill="#2B333B" />
            {mode === 'tall' ? (
              <Path d={`M20,330 L340,330`} stroke="#39424B" strokeWidth={4} strokeDasharray="18 14" />
            ) : (
              <Path d={`M440,20 L440,230`} stroke="#39424B" strokeWidth={4} strokeDasharray="18 14" />
            )}
            <CarArt
              car={w.L.dead}
              dead
              running={w.deadRunning}
              t={w.t}
              charge={w.charge}
              keyAng={w.ang.dead}
              hideBattery={V.remote}
              painted={V.decoys}
            />
            {V.remote && <TrunkBay car={w.L.dead} charge={w.charge} />}
            {V.leaking && <LeakBattery car={w.L.dead} t={w.t} />}
            {V.decoys && <Decoys car={w.L.dead} />}
            {V.heat && <HeatBar car={w.L.dead} heat={w.heat} />}
            {V.pack ? (
              <PackArt car={w.L.donor} on={w.donorRunning} t={w.t} />
            ) : (
              <CarArt
                car={w.L.donor}
                dead={false}
                running={w.donorRunning && !V.hybrid}
                t={w.t + 1.3}
                charge={1}
                keyAng={w.ang.donor}
                hideBattery={V.hybrid}
                hideCoolant={V.hybrid}
              />
            )}
            {V.hybrid && <HybridBay car={w.L.donor} />}
            {V.frost && <Frost car={w.L.dead} />}
            {V.frost && <Frost car={w.L.donor} />}
            {(Object.keys(w.crust) as TargetId[]).map((t) => (
              <Crust key={t} p={w.L.targets[t]!} k={w.crust[t] ?? 0} />
            ))}
            {w.L.caps.map((cap) =>
              w.capOpen[cap.t] ? (
                cap.big ? null : (
                  <CapOpen key={cap.t} p={cap.p} />
                )
              ) : (
                <CapArt key={cap.t} cap={cap} car={cap.t.startsWith('dead') ? w.L.dead : w.L.donor} />
              ),
            )}
            {w.props.phone && <PhoneArt p={w.props.phone} k={w.held?.kind === 'call' ? Math.min(1, w.callT / 1.3) : 0} />}
            {ropeOrder.map((rn) => {
              const d = smoothPath(w[rn].points());
              const c = CABLE[rn];
              return (
                <G key={rn}>
                  <Path d={d} stroke={OUT} strokeWidth={11} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                  <Path d={d} stroke={c.main} strokeWidth={6.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                  <Path d={d} stroke={c.hi} strokeWidth={1.8} fill="none" strokeLinecap="round" opacity={0.55} />
                </G>
              );
            })}
            {CLAMPS.map((c) => {
              const { p, dir } = clampPose(w, c);
              return (
                <ClampArt
                  key={c}
                  p={p}
                  ang={Math.atan2(dir.y, dir.x)}
                  red={isRedClamp(c)}
                  attached={!!w.attach[c]}
                  held={heldClamp === c || (w.held?.kind === 'seat' && w.held.c === c)}
                />
              );
            })}
            {w.props.brush && <BrushArt p={w.props.brush} held={heldProp === 'brush'} />}
            {w.spark && <SparkArt p={w.spark.p} t={w.spark.t} big={w.spark.big} />}
            {torch && <Darkness w={vb.w} h={vb.h} p={torch} r={mode === 'tall' ? 96 : 110} />}
            {torch && <TorchArt p={torch} held={heldProp === 'torch'} />}
          </Svg>
        )}
        <Toast toast={toast} />
      </View>

      {phase === 'brief' && (
        <BriefCard
          kicker="CAR CARE · JUMP START"
          title={title}
          visual={V.pack || V.leaking ? undefined : <BriefVisual />}
          bullets={
            V.brief ?? [
              'Red: dead + → donor +. Black: donor − → bare metal.',
              'Start donor, let it charge, crank in short bursts.',
              'Unhook in reverse order.',
            ]
          }
          cta="Pop the hoods"
          onStart={start}
          accent="#3A9EE8"
        />
      )}
      {phase === 'won' && (
        <ResultCard
          success
          title={V.win ?? 'She fired up!'}
          stars={stars}
          notes={[
            mistakes === 0
              ? V.leaking
                ? 'Spotted it straight away.'
                : 'Textbook boost — clean order on and off.'
              : `${mistakes} slip${mistakes > 1 ? 's' : ''}. Order keeps sparks away from battery gas.`,
            V.winNote ?? 'Drive 20+ minutes so the battery recharges.',
          ]}
          onDone={() => onComplete({ stars, score: Math.max(40, 100 - mistakes * 15) })}
          onRetry={start}
        />
      )}
      {phase === 'failed' && (
        <ResultCard
          success={false}
          title={failTitle}
          stars={0}
          notes={failTitle === 'Zapped' ? [failMsg, 'Red = +, black = − or bare metal.'] : [failMsg]}
          onDone={start}
          onRetry={start}
        />
      )}
    </GameRoot>
  );
}

const styles = StyleSheet.create({
  scene: { flex: 1, minHeight: 0, position: 'relative', width: '100%' },
  clock: {
    fontFamily: fonts.black,
    fontSize: 18,
    color: colors.text,
    minWidth: 46,
    textAlign: 'right',
  },
});
