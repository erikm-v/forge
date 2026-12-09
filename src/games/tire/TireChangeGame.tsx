import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Polygon, Rect, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import { fx, haptic, loop, play, preloadSfx, stopLoops } from '@/src/audio/sfx';
import { BriefCard, GameRoot, HintBar, ResultCard, Toast, useToast } from '../shared/GameShell';
import { RotaryTracker, clamp, dist, useGameLoop, useSceneDrag, type Pt } from '../shared/scene';
import { findVariant } from '../variants';
import type { GameResult } from '../types';
import {
  ArcArrow,
  Board,
  BriefVisual,
  CarBody,
  CarTop,
  ChockSide,
  ChockTop,
  Darkness,
  FootPump,
  Hub,
  LockKey,
  Nut,
  OUT,
  Rain,
  ScissorJack,
  SideWheel,
  SprayCan,
  TorchKnob,
  TorqueGauge,
  WheelFace,
  Wrench,
  pulse,
} from './tireArt';
import { tireVariants, type TireVariant } from './variants';

type Props = { title: string; instruction: string; variant?: string; onComplete: (r: GameResult) => void };

/* ───────────── layout (viewBox units) ───────────── */
const VB_W = 360;
const VB_H = 540;
const TAU = Math.PI * 2;

// side view
const GY = 420;
const FW = { x: 95, y: 380 };
const RW = { x: 275, y: 380 };
const SWR = 40;
const NOTCH_F = 152;
const NOTCH_R = 218;
const JACK_KIT = { x: 66, y: 486 };
const CRANK = { x: 296, y: 478 };
const CRANK_R = 40;
const JACK_MIN = 30;
const JACK_CONTACT = 48;
const NOTCH_K = (RW.x - NOTCH_F) / (RW.x - FW.x); // how much of the front lift reaches the notch
const LIFT_MAX = 34;
const JACK_MAX = JACK_CONTACT + NOTCH_K * LIFT_MAX;
const LIFT_OK = 22;
const FLAT_SAG = 4;
const CRANK_RATE = 2.0; // jack height per radian of crank

// top view
const TOP_WHEELS = [
  { x: 118, y: 145 },
  { x: 242, y: 145 },
  { x: 118, y: 325 },
  { x: 242, y: 325 },
];
const CHOCK_KIT = { x: 180, y: 476 };
const CHOCK_KIT2 = [
  { x: 158, y: 476 },
  { x: 202, y: 476 },
];

// wheel close-up
const WX = 180;
const WY0 = 228;
const WR = 112;
const RIM = 74;
const LUG_R = 48;
const W_GROUND = WY0 + WR;
const LIFT_ZOOM = 2.4;
const TRAY = [
  { x: 38, y: 428 },
  { x: 70, y: 428 },
  { x: 102, y: 428 },
  { x: 54, y: 470 },
  { x: 86, y: 470 },
];
const TRAY6 = [
  { x: 38, y: 428 },
  { x: 70, y: 428 },
  { x: 102, y: 428 },
  { x: 38, y: 470 },
  { x: 70, y: 470 },
  { x: 102, y: 470 },
];
const FLAT_SLOT = { x: 190, y: 452 };
const SPARE_SLOT = { x: 298, y: 452 };
const SLOT_SCALE = 0.36;
const GAUGE = { x: 62, y: 74, r: 42 };

// lug work tuning
const CRACK_ANGLE = Math.PI / 2;
const T_LO = 0.72;
const T_HI = 0.88;
const T_RED = 1.0;

// variant props
const TOOL_SLOT = { x: 314, y: 72 };
const BOARD_KIT = { x: 205, y: 488 };
const SINK_FAIL = 14;
const PUMP = { x: 312, y: 330 };
const CHUCK_KIT = { x: 246, y: 374 };
const VALVE = { x: SPARE_SLOT.x, y: SPARE_SLOT.y - 25 };
const PSI_LO = 57;
const PSI_HI = 63;
const PSI_RED = 66;
const PSI_MAX = 70;
const PSI_GAUGE = { x: 298, y: 74, r: 42 };
const DONUT_R = 92;
const LIGHT_R = 100;
const KNOB_OFF = LIGHT_R * 0.7;
const SOAK_WAIT = 1.4;
const BIND_AT = 2.2;
const RUST = '#A8643A';

/* ───────────── steps ───────────── */
type ViewK = 'top' | 'side' | 'wheel';
type StepKey = 'chock' | 'crack' | 'jack' | 'raise' | 'remove' | 'pull' | 'pump' | 'spare' | 'thread' | 'lower' | 'torque';
type StepDef = { key: StepKey; view: ViewK; title: string; hint: string };
const BASE_STEPS: StepDef[] = [
  { key: 'chock', view: 'top', title: 'Chock a wheel', hint: 'Block the wheel diagonal from the flat' },
  { key: 'crack', view: 'wheel', title: 'Crack the lugs', hint: 'Wrench on a nut, swing it counter-clockwise' },
  { key: 'jack', view: 'side', title: 'Place the jack', hint: 'Under the jack notch beside the flat' },
  { key: 'raise', view: 'side', title: 'Raise the car', hint: 'Crank clockwise until the gap goes green' },
  { key: 'remove', view: 'wheel', title: 'Spin the lugs off', hint: 'Counter-clockwise, about two turns each' },
  { key: 'pull', view: 'wheel', title: 'Pull the flat', hint: 'Drag the wheel off the studs' },
  { key: 'spare', view: 'wheel', title: 'Mount the spare', hint: 'Drag it on, twist to line up, tap PUSH' },
  { key: 'thread', view: 'wheel', title: 'Thread the lugs', hint: 'Drop a nut on a stud, spin it clockwise' },
  { key: 'lower', view: 'side', title: 'Lower the car', hint: 'Crank counter-clockwise, then pull the jack' },
  { key: 'torque', view: 'wheel', title: 'Torque in a star', hint: 'Clockwise to green. Skip one nut each time' },
];

function buildSteps(v: TireVariant): StepDef[] {
  const o: Partial<Record<StepKey, Partial<StepDef>>> = {};
  if (v.slope) o.chock = { title: 'Chock the rear', hint: 'Both rear wheels, on the downhill side' };
  if (v.seized) o.crack = { hint: 'Spray a nut, let it soak, swing slowly' };
  if (v.lockNut) o.crack = { hint: 'Key on the lock nut first, then swing' };
  if (v.gravel) o.jack = { title: 'Board, then jack', hint: 'Board under the notch, jack on top' };
  if (v.lugTurns === 1) o.remove = { hint: 'Counter-clockwise, one turn each' };
  if (v.lugs && v.lugs % 2 === 0) o.torque = { title: 'Torque criss-cross', hint: 'Clockwise to green. Opposite nut next' };
  if (v.donut) o.spare = { title: 'Mount the donut' };
  const out = BASE_STEPS.map((st) => ({ ...st, ...o[st.key] }));
  if (v.donut) {
    out.splice(
      out.findIndex((st) => st.key === 'spare'),
      0,
      { key: 'pump', view: 'wheel', title: 'Pump the donut', hint: 'Hose on the valve, pump to the green' },
    );
  }
  return out;
}

const NOV: TireVariant = { id: '', title: '', blurb: '', tag: '', difficulty: 1 };
const LIGHT_HOME: Record<ViewK, Pt> = { top: { x: 180, y: 440 }, side: { x: 80, y: 440 }, wheel: { x: 70, y: 430 } };

type NutState = 'tight' | 'falling' | 'tray' | 'threaded' | 'snug' | 'torqued';
type NutT = {
  stud: number;
  state: NutState;
  crack: number;
  cracked: boolean;
  extra: number;
  loosen: number;
  thread: number;
  torque: number;
  spin: number;
  fall: number;
  clicks: number;
  starChecked: boolean;
  over: boolean;
  green: boolean;
  drag: Pt | null;
  rust: boolean;
  soak: number;
  soakedAt: number;
  cross: boolean;
  bind: number;
  forced: boolean;
};

type Drag =
  | { k: 'none' }
  | { k: 'chock'; i: number }
  | { k: 'jack' }
  | { k: 'crank' }
  | { k: 'flat'; ox: number; oy: number }
  | { k: 'spare' }
  | { k: 'spareRot' }
  | { k: 'nut'; i: number }
  | { k: 'wrench'; i: number; cw: number; ccw: number; warned: boolean }
  | { k: 'hand'; i: number; cw: number; ccw: number; warned: boolean }
  | { k: 'board' }
  | { k: 'spray' }
  | { k: 'key' }
  | { k: 'chuck' }
  | { k: 'pedal' }
  | { k: 'light'; ox: number; oy: number };

function makeNut(i: number, rust: boolean): NutT {
  return {
    stud: i,
    state: 'tight',
    crack: 0,
    cracked: false,
    extra: 0,
    loosen: 0,
    thread: 0,
    torque: 0,
    spin: Math.random() * TAU,
    fall: 0,
    clicks: 0,
    starChecked: false,
    over: false,
    green: false,
    drag: null,
    rust,
    soak: 0,
    soakedAt: -1,
    cross: false,
    bind: 0,
    forced: false,
  };
}

function makeState(variant?: TireVariant) {
  const v = variant ?? NOV;
  const N = v.lugs ?? 5;
  const nChocks = v.slope ? 2 : 1;
  const steps = buildSteps(v);
  return {
    v,
    N,
    steps,
    band: v.torqueBand ?? ([T_LO, T_HI, T_RED] as [number, number, number]),
    crackA: CRACK_ANGLE * (v.crackMult ?? 1),
    removeA: TAU * (v.lugTurns ?? 2),
    threadA: TAU * (v.lugTurns ?? 2),
    t: 0,
    step: 0,
    fade: 1,
    advAt: 0,
    mistakes: 0,
    notes: [] as string[],
    drag: { k: 'none' } as Drag,
    tracker: new RotaryTracker(),
    // chock
    chocks: nChocks === 1 ? [{ ...CHOCK_KIT }] : CHOCK_KIT2.map((c) => ({ ...c })),
    chockOn: Array.from({ length: nChocks }, () => -1),
    flashWheel: null as number | null,
    flashUntil: 0,
    // jack
    jackPos: { ...JACK_KIT } as Pt,
    jackPlaced: false,
    jackRemoved: false,
    jackH: JACK_MIN,
    crankA: -Math.PI / 2,
    crankAcc: 0,
    creakAt: 0,
    flashSill: false,
    flashNotch: null as number | null,
    downToast: false,
    // gravel
    board: 'kit' as 'kit' | 'drag' | 'placed',
    boardPos: { ...BOARD_KIT } as Pt,
    sink: 0,
    flashBoard: false,
    // wheel
    nuts: Array.from({ length: N }, (_, i) => makeNut(i, !!v.seized)),
    wrench: -1,
    wrenchAng: 0,
    flat: 'on' as 'on' | 'drag' | 'aside',
    flatPos: { x: WX, y: WY0 } as Pt,
    spare: 'slot' as 'slot' | 'drag' | 'hover' | 'seated',
    sparePos: { ...SPARE_SLOT } as Pt,
    spareRot: 0.35 + Math.random() * 0.45,
    airTorqueWarned: false,
    lastTorqued: -1,
    loosenWarned: false,
    // slipping wrench
    speed: 0,
    lastMoveAt: 0,
    // seized
    sprayPos: { ...TOOL_SLOT } as Pt,
    spraying: false,
    // lock nut
    lockIdx: v.lockNut ? Math.floor(Math.random() * N) : -1,
    keyOn: false,
    keyPos: { ...TOOL_SLOT } as Pt,
    keyWarned: false,
    flashKey: false,
    // donut
    psi: 26 + Math.floor(Math.random() * 8),
    chuckOn: false,
    chuckPos: { ...CHUCK_KIT } as Pt,
    pedal: 0,
    pedalArmed: true,
    psiWarned: false,
    // cross-thread
    crossLeft: v.crossThread ? 1 : 0,
    bindCreak: 0,
    // night
    light: { ...LIGHT_HOME[steps[0].view] } as Pt,
    // timer
    penalty: 0,
    beepAt: 99,
    finishLeft: 0,
  };
}
type State = ReturnType<typeof makeState>;

/* ───────────── geometry helpers ───────────── */
const liftOf = (g: State) => Math.max(0, g.jackH - JACK_CONTACT) / NOTCH_K;
const wheelY = (g: State) => WY0 - liftOf(g) * LIFT_ZOOM;
const studPos = (g: State, s: number): Pt => {
  const a = -Math.PI / 2 + (s * TAU) / g.N;
  return { x: WX + Math.cos(a) * LUG_R, y: wheelY(g) + Math.sin(a) * LUG_R };
};
const trayPos = (g: State, i: number): Pt => (g.N === 5 ? TRAY[i] : TRAY6[i]);
const nutPos = (g: State, i: number): Pt => {
  const n = g.nuts[i];
  if (n.drag) return n.drag;
  if (n.state === 'tray') return trayPos(g, i);
  if (n.state === 'falling') {
    const a = studPos(g, n.stud);
    const b = trayPos(g, i);
    const k = n.fall;
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k - Math.sin(k * Math.PI) * 60 };
  }
  return studPos(g, n.stud);
};
const adjacent = (a: number, b: number, N: number) => {
  const d = (a - b + N) % N;
  return d === 1 || d === N - 1;
};
/** Torque order check: odd lug counts skip one; even counts go criss-cross (opposite nut right after). */
const starBad = (g: State, i: number) => {
  if (g.lastTorqued < 0) return false;
  const a = g.nuts[g.lastTorqued].stud;
  const b = g.nuts[i].stud;
  if (g.N % 2) return adjacent(a, b, g.N);
  const opp = (a + g.N / 2) % g.N;
  const oppNut = g.nuts.find((m) => m.stud === opp);
  const done = g.nuts.filter((m) => m.state === 'torqued').length;
  return done % 2 === 1 && !!oppNut && oppNut.state !== 'torqued' && b !== opp;
};
const alignErr = (rot: number, N: number) => {
  const seg = TAU / N;
  let e = rot % seg;
  if (e > seg / 2) e -= seg;
  if (e < -seg / 2) e += seg;
  return e;
};
const soakReady = (g: State, n: NutT) => !n.rust || (n.soakedAt >= 0 && g.t - n.soakedAt >= SOAK_WAIT);
const knobPos = (g: State): Pt => ({ x: g.light.x + KNOB_OFF, y: g.light.y + KNOB_OFF });
const pedalTip = (pedal: number): Pt => {
  const a = -0.55 + pedal * 0.5;
  return { x: PUMP.x + 22 - Math.cos(a) * 52, y: PUMP.y + Math.sin(a) * 52 };
};
const psiVal = (psi: number) => (psi / PSI_MAX) * 1.15;

export function TireChangeGame({ title, variant, onComplete }: Props) {
  const V = findVariant(tireVariants, variant);
  const S = useRef<State>(makeState(V));
  const [phase, setPhase] = useState<'brief' | 'play' | 'won' | 'lost'>('brief');
  const { toast, show } = useToast();

  useEffect(() => {
    preloadSfx(['ratchet', 'clunk', 'crank', 'drop', 'thud', 'snap', 'pickup', 'creak', 'correct', 'wrong', 'step']);
    return () => stopLoops();
  }, []);

  const g = S.current;
  const steps = g.steps;
  const step: StepKey = steps[Math.min(g.step, steps.length - 1)].key;
  const view = steps[Math.min(g.step, steps.length - 1)].view;

  useGameLoop(
    (dt) => {
      const s = S.current;
      if (phase === 'won' || phase === 'lost') return;
      s.t += dt;
      if (s.fade < 1) s.fade = Math.min(1, s.fade + dt / 0.35);
      if (s.flashUntil && s.t > s.flashUntil) {
        s.flashUntil = 0;
        s.flashWheel = null;
        s.flashSill = false;
        s.flashNotch = null;
        s.flashBoard = false;
        s.flashKey = false;
      }
      s.speed *= Math.pow(0.03, dt);
      s.nuts.forEach((n) => {
        if (n.state !== 'falling') return;
        n.fall = Math.min(1, n.fall + dt / 0.45);
        if (n.fall >= 1) {
          n.state = 'tray';
          play('drop', 0.7);
        }
      });
      // penetrating spray: soak the nut under the mist
      if (s.v.seized) {
        let hitting = false;
        if (s.drag.k === 'spray') {
          const mist = { x: s.sprayPos.x - 30, y: s.sprayPos.y - 34 };
          s.nuts.forEach((n) => {
            if (!n.rust || n.soakedAt >= 0 || n.state !== 'tight') return;
            if (dist(mist, studPos(s, n.stud)) < 26) {
              hitting = true;
              n.soak = Math.min(1, n.soak + dt / 0.8);
              if (n.soak >= 1) {
                n.soakedAt = s.t;
                play('tap', 0.6);
              }
            }
          });
        }
        s.spraying = hitting;
        loop('sizzle', hitting ? 0.3 : 0);
      }
      // foot pump springs back up
      if (s.drag.k !== 'pedal' && s.pedal > 0) {
        s.pedal = Math.max(0, s.pedal - dt * 5);
        if (s.pedal < 0.2) s.pedalArmed = true;
      }
      // time attack
      if (phase === 'play' && s.v.timeLimit) {
        const left = s.v.timeLimit - s.t - s.penalty;
        if (left <= 10 && Math.ceil(left) < s.beepAt) {
          s.beepAt = Math.ceil(left);
          play('beep', 0.5);
        }
        if (left <= 0) {
          s.drag = { k: 'none' };
          stopLoops();
          setPhase('lost');
          return;
        }
      }
      if (s.advAt > 0 && s.t >= s.advAt) {
        s.advAt = 0;
        const prevView = s.steps[s.step].view;
        s.step += 1;
        s.wrench = -1;
        s.keyWarned = false;
        if (s.step >= s.steps.length) {
          s.finishLeft = s.v.timeLimit ? Math.max(0, s.v.timeLimit - s.t - s.penalty) : 0;
          setPhase('won');
          return;
        }
        const nv = s.steps[s.step].view;
        if (nv !== prevView) {
          s.fade = 0;
          s.light = { ...LIGHT_HOME[nv] };
        }
      }
    },
    phase !== 'won' && phase !== 'lost',
  );

  /* ───────────── feedback helpers ───────────── */
  const mistake = (msg: string) => {
    const s = S.current;
    s.mistakes += 1;
    if (s.v.timeLimit) s.penalty += 5;
    if (!s.notes.includes(msg)) s.notes.push(msg);
    fx.bad();
    show(s.v.timeLimit ? `${msg} (-5s)` : msg, 'bad', 2000);
  };
  const advance = (delay = 0.7) => {
    const s = S.current;
    s.advAt = s.t + delay;
    fx.step();
  };
  const flash = (fn: (s: State) => void) => {
    const s = S.current;
    fn(s);
    s.flashUntil = s.t + 0.7;
  };

  /* ───────────── input ───────────── */
  const tryFitWrench = (p: Pt, eligible: (n: NutT) => boolean): boolean => {
    const s = S.current;
    let best = -1;
    let bd = 28;
    s.nuts.forEach((n, i) => {
      if (n.state === 'falling' || n.state === 'tray' || !eligible(n)) return;
      const d = dist(p, studPos(s, n.stud));
      if (d < bd) {
        bd = d;
        best = i;
      }
    });
    let target = -1;
    if (best >= 0 && best !== s.wrench) {
      target = best;
      s.wrench = best;
      const sp = studPos(s, s.nuts[best].stud);
      s.wrenchAng = Math.atan2(sp.y - wheelY(s), sp.x - WX);
      play('snap', 0.6);
      haptic('light');
    } else if (s.wrench >= 0 && eligible(s.nuts[s.wrench]) && dist(p, studPos(s, s.nuts[s.wrench].stud)) < 130) {
      target = s.wrench;
    }
    if (target < 0) return false;
    s.drag = { k: 'wrench', i: target, cw: 0, ccw: 0, warned: false };
    s.speed = 0;
    s.lastMoveAt = Date.now();
    s.tracker.end();
    s.tracker.total = 0;
    s.tracker.move(p, studPos(s, s.nuts[target].stud), 14);
    return true;
  };

  const onDown = (p: Pt): boolean => {
    const s = S.current;
    if (s.advAt > 0 || s.fade < 0.7 || s.step >= s.steps.length) return false;
    const k = s.steps[s.step].key;
    const lift = liftOf(s);

    if (s.v.night) {
      const kp = knobPos(s);
      if (dist(p, kp) < 26) {
        s.drag = { k: 'light', ox: p.x - s.light.x, oy: p.y - s.light.y };
        play('tap', 0.4);
        return true;
      }
      if (dist(p, s.light) > LIGHT_R) return false;
    }

    if (k === 'chock') {
      for (let i = 0; i < s.chocks.length; i++) {
        if (s.chockOn[i] < 0 && dist(p, s.chocks[i]) < (s.chocks.length > 1 ? 24 : 46)) {
          s.drag = { k: 'chock', i };
          play('pickup', 0.6);
          return true;
        }
      }
      return false;
    }
    if (k === 'jack') {
      if (s.v.gravel && s.board !== 'placed' && dist(p, s.boardPos) < 40 && Math.abs(p.y - s.boardPos.y) < 22) {
        s.board = 'drag';
        s.drag = { k: 'board' };
        play('pickup', 0.6);
        return true;
      }
      if (dist(p, s.jackPos) < 50) {
        s.drag = { k: 'jack' };
        play('pickup', 0.6);
        return true;
      }
      return false;
    }
    if (k === 'raise' || k === 'lower') {
      if (dist(p, CRANK) < CRANK_R + 22 && !s.jackRemoved) {
        s.drag = { k: 'crank' };
        s.tracker.end();
        s.tracker.move(p, CRANK, 10);
        return true;
      }
      if (k === 'lower' && Math.abs(p.x - NOTCH_F) < 44 && p.y > GY - s.jackH - 16 && p.y < GY + 12) {
        if (lift > 0 || s.jackH > JACK_CONTACT - 3) {
          show('Lower it all the way first', 'info');
          play('wrong', 0.5);
          return false;
        }
        s.drag = { k: 'jack' };
        s.jackPos = { x: NOTCH_F, y: GY - 20 };
        play('pickup', 0.6);
        return true;
      }
      return false;
    }
    if ((k === 'crack' || k === 'remove' || k === 'torque') && s.lockIdx >= 0 && !s.keyOn && dist(p, s.keyPos) < 28) {
      s.drag = { k: 'key' };
      play('pickup', 0.6);
      return true;
    }
    if (k === 'crack' && s.v.seized && dist(p, s.sprayPos) < 30) {
      s.drag = { k: 'spray' };
      play('pickup', 0.6);
      return true;
    }
    if (k === 'crack') return tryFitWrench(p, (n) => n.state === 'tight');
    if (k === 'remove') return tryFitWrench(p, (n) => n.state === 'tight');
    if (k === 'torque') return tryFitWrench(p, (n) => n.state === 'snug');
    if (k === 'pull') {
      if (dist(p, { x: WX, y: wheelY(s) }) < WR + 6) {
        if (lift < FLAT_SAG + 2) {
          show("Tire's still on the ground", 'bad');
          return false;
        }
        s.flat = 'drag';
        s.drag = { k: 'flat', ox: p.x - WX, oy: p.y - wheelY(s) };
        play('pickup', 0.7);
        return true;
      }
      return false;
    }
    if (k === 'pump') {
      if (!s.chuckOn && dist(p, s.chuckPos) < 26) {
        s.drag = { k: 'chuck' };
        play('pickup', 0.6);
        return true;
      }
      if (dist(p, pedalTip(s.pedal)) < 30) {
        s.drag = { k: 'pedal' };
        return true;
      }
      if (s.chuckOn && dist(p, VALVE) < 24) {
        // bleed
        s.psi = Math.max(0, s.psi - 2);
        play('whoosh', 0.35);
        checkPsi(s);
        return false;
      }
      return false;
    }
    if (k === 'spare') {
      const hub = { x: WX, y: wheelY(s) };
      if (s.spare === 'slot' && dist(p, SPARE_SLOT) < 52) {
        s.spare = 'drag';
        s.drag = { k: 'spare' };
        s.sparePos = p;
        play('pickup', 0.7);
        return true;
      }
      if (s.spare === 'hover') {
        if (dist(p, hub) < 30) {
          if (Math.abs(alignErr(s.spareRot, s.N)) < 0.05) {
            s.spare = 'seated';
            s.spareRot = 0;
            play('thud', 0.9);
            haptic('heavy');
            advance(0.6);
          } else {
            show('Line up the holes first', 'info');
            play('wrong', 0.5);
          }
          return false;
        }
        if (dist(p, hub) < WR + 24) {
          s.drag = { k: 'spareRot' };
          s.tracker.end();
          s.tracker.move(p, hub, 30);
          return true;
        }
      }
      return false;
    }
    if (k === 'thread') {
      for (let i = 0; i < s.N; i++) {
        const n = s.nuts[i];
        if (n.state === 'tray' && dist(p, trayPos(s, i)) < 24) {
          n.drag = { ...p };
          s.drag = { k: 'nut', i };
          play('pickup', 0.5);
          return true;
        }
      }
      let best = -1;
      let bd = 30;
      s.nuts.forEach((n, i) => {
        if (n.state !== 'threaded' && n.state !== 'snug') return;
        const d = dist(p, studPos(s, n.stud));
        if (d < bd) {
          bd = d;
          best = i;
        }
      });
      if (best >= 0) {
        s.drag = { k: 'hand', i: best, cw: 0, ccw: 0, warned: false };
        s.tracker.end();
        s.tracker.move(p, studPos(s, s.nuts[best].stud), 12);
        return true;
      }
      return false;
    }
    return false;
  };

  const checkPsi = (s: State) => {
    if (s.psi > PSI_HI) {
      if (s.psi > PSI_RED && !s.psiWarned) {
        s.psiWarned = true;
        mistake('Way over! Tap the valve to bleed');
      } else show('Over 60. Tap the valve to bleed', 'info');
    }
    if (s.psi >= PSI_LO && s.psi <= PSI_HI && s.advAt === 0) {
      play('correct', 0.6);
      show('60 psi. Max 80 km/h on a donut', 'good', 2200);
      advance(1.2);
    }
  };

  const slipWrench = (s: State) => {
    s.drag = { k: 'none' };
    s.wrench = -1;
    s.speed = 0;
    play('clunk', 0.9);
    haptic('heavy');
    mistake('Slipped! Slower, steadier turns');
  };

  const onWrenchMove = (s: State, k: StepKey, d: number, i: number) => {
    const n = s.nuts[i];
    const dr = s.drag as Extract<Drag, { k: 'wrench' }>;
    if (d > 0) dr.cw += d;
    else dr.ccw -= d;
    // locking nut: the plain socket just spins on it
    if (i === s.lockIdx && !s.keyOn) {
      s.wrenchAng += d;
      if (Math.abs(s.tracker.total) > 0.6 && !dr.warned) {
        dr.warned = true;
        flash((st) => {
          st.flashKey = true;
        });
        if (!s.keyWarned) {
          s.keyWarned = true;
          mistake('Lock nut! Socket just spins. Fit the key');
        } else show('Fit the key first', 'info');
      }
      return;
    }
    if (k === 'crack') {
      if (d < 0) {
        if (!n.cracked) {
          if (!soakReady(s, n)) {
            if (Math.abs(s.tracker.total) > 0.5 && !dr.warned) {
              dr.warned = true;
              play('creak', 0.8);
              show(n.soakedAt >= 0 ? 'Let it soak a moment' : 'Rusted solid. Spray it first', 'info');
            }
            return;
          }
          const applied = d * 0.45;
          n.crack -= applied;
          s.wrenchAng += applied;
          n.spin += applied * 0.15;
          const c = Math.floor(n.crack / (Math.PI / 12));
          if (c > n.clicks) {
            n.clicks = c;
            play('ratchet', 0.55);
            haptic('light');
          }
          if (n.crack >= s.crackA) {
            n.cracked = true;
            play('clunk', 1);
            haptic('heavy');
            if (s.nuts.every((m) => m.cracked)) {
              show('All cracked. Leave them on.', 'good');
              advance(0.8);
            }
          }
        } else if (n.extra < Math.PI / 3) {
          n.extra -= d;
          s.wrenchAng += d;
          n.spin += d;
        }
      } else if (dr.cw > 0.35 && !dr.warned) {
        dr.warned = true;
        mistake('Lefty-loosey! Counter-clockwise loosens');
      }
      return;
    }
    if (k === 'remove') {
      if (d < 0) {
        n.loosen -= d;
        s.wrenchAng += d;
        n.spin += d;
        const c = Math.floor(n.loosen / (Math.PI / 6));
        if (c > n.clicks) {
          n.clicks = c;
          play('ratchet', 0.45);
        }
        if (n.loosen >= s.removeA) {
          n.state = 'falling';
          n.fall = 0;
          s.wrench = -1;
          s.drag = { k: 'none' };
          if (i === s.lockIdx) {
            s.keyOn = false;
            s.keyPos = { ...TOOL_SLOT };
          }
          play('snap', 0.8);
          haptic('medium');
          if (s.nuts.every((m) => m.state !== 'tight')) advance(0.9);
        }
      } else {
        if (n.loosen > 0) {
          n.loosen = Math.max(0, n.loosen - d);
          s.wrenchAng += d;
          n.spin += d;
        }
        if (dr.cw > 0.5 && !dr.warned) {
          dr.warned = true;
          mistake('Lefty-loosey! Counter-clockwise removes');
        }
      }
      return;
    }
    if (k === 'torque') {
      if (d > 0) {
        if (!n.starChecked) {
          n.starChecked = true;
          if (starBad(s, i)) mistake(s.N % 2 ? 'Star pattern: skip one' : 'Criss-cross: opposite nut next');
        }
        n.torque += d * 0.6;
        s.wrenchAng += d;
        n.spin += d * 0.1;
        const c = Math.floor(n.torque / 0.1);
        if (c > n.clicks) {
          n.clicks = c;
          play('ratchet', 0.4);
        }
        if (!n.green && n.torque >= s.band[0]) {
          n.green = true;
          play('snap', 1);
          haptic('medium');
        }
        if (n.torque > s.band[2] && !n.over) {
          n.over = true;
          n.torque = Math.min(n.torque, 1.08);
          mistake('Over-torqued! Stop at the click');
          finishTorque(s, i);
        }
      } else if (dr.ccw > 0.5 && !dr.warned) {
        dr.warned = true;
        show('Righty-tighty: turn clockwise', 'info');
      }
    }
  };

  const finishTorque = (s: State, i: number) => {
    const n = s.nuts[i];
    n.state = 'torqued';
    s.lastTorqued = i;
    s.wrench = -1;
    s.drag = { k: 'none' };
    if (!n.over) play('correct', 0.5);
    if (s.nuts.every((m) => m.state === 'torqued')) advance(1.0);
  };

  const resetToJack = (s: State) => {
    s.step = s.steps.findIndex((st) => st.key === 'jack');
    s.jackPlaced = false;
    s.jackPos = { ...JACK_KIT };
    s.jackH = JACK_MIN;
    s.sink = 0;
    s.drag = { k: 'none' };
    flash((st) => {
      st.flashBoard = true;
    });
  };

  const onMove = (p: Pt) => {
    const s = S.current;
    const k = s.steps[Math.min(s.step, s.steps.length - 1)].key;
    const dr = s.drag;
    switch (dr.k) {
      case 'light':
        s.light = { x: clamp(p.x - dr.ox, 20, VB_W - 20 - KNOB_OFF), y: clamp(p.y - dr.oy, 20, VB_H - 20 - KNOB_OFF) };
        return;
      case 'chock':
        s.chocks[dr.i] = p;
        return;
      case 'board':
        s.boardPos = p;
        return;
      case 'spray':
        s.sprayPos = p;
        return;
      case 'key':
        s.keyPos = p;
        return;
      case 'chuck':
        s.chuckPos = p;
        return;
      case 'pedal': {
        s.pedal = clamp((p.y - (PUMP.y - 30)) / 26, 0, 1);
        if (s.pedal < 0.2) s.pedalArmed = true;
        if (s.pedal > 0.9 && s.pedalArmed) {
          s.pedalArmed = false;
          if (!s.chuckOn) {
            play('whoosh', 0.25);
            show('Hose on the valve first', 'info');
            return;
          }
          s.psi += 5 + Math.random() * 3;
          play('whoosh', 0.6);
          haptic('light');
          checkPsi(s);
        }
        return;
      }
      case 'jack':
        s.jackPos = p;
        return;
      case 'flat':
        s.flatPos = { x: p.x - dr.ox, y: p.y - dr.oy };
        return;
      case 'spare':
        s.sparePos = p;
        return;
      case 'nut':
        s.nuts[dr.i].drag = { ...p };
        return;
      case 'spareRot': {
        const d = s.tracker.move(p, { x: WX, y: wheelY(s) }, 30);
        s.spareRot += d;
        return;
      }
      case 'crank': {
        const d = s.tracker.move(p, CRANK, 10);
        if (!d) return;
        if (k === 'raise' && s.v.gravel && s.board !== 'placed') {
          // no board: the jack screws itself into the gravel
          const ns = clamp(s.sink + d * 1.4, 0, SINK_FAIL);
          if (ns === s.sink) return;
          s.sink = ns;
          s.crankA += d;
          s.crankAcc += Math.abs(d);
          if (s.crankAcc >= Math.PI / 6) {
            s.crankAcc = 0;
            play('crank', 0.55);
            play('creak', 0.3);
          }
          if (s.sink >= SINK_FAIL) {
            play('thud', 0.9);
            haptic('heavy');
            mistake('Jack sank in the gravel! Board first');
            resetToJack(s);
          }
          return;
        }
        const prevH = s.jackH;
        const prevLift = liftOf(s);
        const nh = clamp(prevH + d * CRANK_RATE, JACK_MIN, JACK_MAX);
        if (nh === prevH) return; // jammed at an end stop: handle won't turn
        s.jackH = nh;
        s.crankA += d;
        s.crankAcc += Math.abs(d);
        if (s.crankAcc >= Math.PI / 6) {
          s.crankAcc = 0;
          play('crank', 0.55);
        }
        if (prevH < JACK_CONTACT && nh >= JACK_CONTACT) {
          play('clunk', 0.7);
          haptic('medium');
        }
        if (nh >= JACK_MAX && prevH < JACK_MAX) {
          play('clunk', 0.6);
          show('Jack is maxed out', 'info');
        }
        const lift = liftOf(s);
        if (Math.abs(lift - s.creakAt) > 6) {
          s.creakAt = lift;
          if (lift > 0) play('creak', 0.35);
        }
        if (k === 'raise' && prevLift < LIFT_OK && lift >= LIFT_OK) {
          play('correct', 0.5);
          haptic('success');
        }
        if (k === 'lower' && lift <= 0 && nh < JACK_CONTACT - 3 && !s.downToast) {
          s.downToast = true;
          play('thud', 0.8);
          show('Car is down. Pull the jack out', 'good');
        }
        return;
      }
      case 'wrench': {
        const n = s.nuts[dr.i];
        const d = s.tracker.move(p, studPos(s, n.stud), 14);
        if (!d) return;
        if (s.v.slipSpeed && (s.v.rain || k === 'crack')) {
          const now = Date.now();
          const dtm = clamp((now - s.lastMoveAt) / 1000, 0.008, 0.1);
          s.lastMoveAt = now;
          s.speed = s.speed * 0.7 + (Math.abs(d) / dtm) * 0.3;
          if (s.speed > s.v.slipSpeed) {
            slipWrench(s);
            return;
          }
        }
        onWrenchMove(s, k, d, dr.i);
        return;
      }
      case 'hand': {
        const n = s.nuts[dr.i];
        const d = s.tracker.move(p, studPos(s, n.stud), 12);
        if (!d) return;
        if (d > 0) {
          dr.cw += d;
          if (n.state === 'threaded') {
            if (n.cross && n.thread >= BIND_AT) {
              // crooked nut binds: it will not go further
              n.bind += d;
              s.bindCreak += d;
              if (s.bindCreak > 0.5) {
                s.bindCreak = 0;
                play('creak', 0.6);
              }
              if (!dr.warned) {
                dr.warned = true;
                show('Binding! Crooked. Back it out', 'info');
              }
              if (n.bind > 1.4 && !n.forced) {
                n.forced = true;
                mistake('Forcing it strips the stud!');
              }
              return;
            }
            n.thread += d;
            n.spin += d;
            const c = Math.floor(n.thread / (Math.PI / 3));
            if (c > n.clicks) {
              n.clicks = c;
              play('tap', 0.45);
            }
            if (n.thread >= s.threadA) {
              n.state = 'snug';
              n.clicks = 0;
              play('snap', 0.8);
              haptic('medium');
              dr.cw = 0;
              if (s.nuts.every((m) => m.state === 'snug')) {
                show('All snug. Torque comes later', 'good');
                advance(0.8);
              }
            }
          } else if (n.state === 'snug' && dr.cw > 0.7 && !s.airTorqueWarned) {
            s.airTorqueWarned = true;
            mistake('Car is up: wheel spins. Torque after lowering');
          }
        } else {
          dr.ccw -= d;
          if (n.state === 'threaded') {
            n.thread = Math.max(0, n.thread + d);
            n.spin += d;
            if (n.cross) n.bind = 0;
            if (n.cross && n.thread <= 0 && dr.ccw > 0.4) {
              // backed all the way out: nut drops to the tray, start again
              n.cross = false;
              n.state = 'falling';
              n.fall = 0;
              s.drag = { k: 'none' };
              play('snap', 0.6);
              show('Off. Start it straight this time', 'good');
              return;
            }
          }
          if (dr.ccw > 0.6 && !dr.warned && !n.cross) {
            dr.warned = true;
            show('Righty-tighty: turn clockwise', 'info');
          }
        }
        return;
      }
      default:
        return;
    }
  };

  const onUp = (p: Pt) => {
    const s = S.current;
    const k = s.steps[Math.min(s.step, s.steps.length - 1)].key;
    const dr = s.drag;
    s.drag = { k: 'none' };
    s.tracker.end();
    switch (dr.k) {
      case 'chock': {
        const kit = s.chocks.length === 1 ? CHOCK_KIT : CHOCK_KIT2[dr.i];
        let best = -1;
        let bd = 60;
        TOP_WHEELS.forEach((w, i) => {
          const d = dist(p, w);
          if (d < bd) {
            bd = d;
            best = i;
          }
        });
        if (best < 0 || s.chockOn.includes(best)) {
          s.chocks[dr.i] = { ...kit };
          play('drop', 0.4);
          return;
        }
        const valid = s.v.slope ? [2, 3] : [3];
        if (valid.includes(best)) {
          const w = TOP_WHEELS[best];
          if (s.v.slope && p.y > w.y) {
            flash((st) => {
              st.flashWheel = best;
            });
            s.chocks[dr.i] = { ...kit };
            mistake('Uphill side! It rolls the other way');
            return;
          }
          s.chockOn[dr.i] = best;
          s.chocks[dr.i] = { x: w.x, y: w.y + (s.v.slope ? -44 : 44) };
          play('thud', 0.8);
          fx.good();
          if (s.chockOn.every((c) => c >= 0)) advance(0.8);
          return;
        }
        flash((st) => {
          st.flashWheel = best;
        });
        s.chocks[dr.i] = { ...kit };
        mistake(
          best === 0
            ? "That's the flat. Chock the diagonal corner"
            : s.v.slope
              ? 'Chock the rear wheels'
              : 'Chock the corner diagonal from the flat',
        );
        return;
      }
      case 'board': {
        if (Math.abs(p.x - NOTCH_F) < 34 && p.y > 360 && p.y < GY + 40) {
          s.board = 'placed';
          s.boardPos = { x: NOTCH_F, y: GY - 4 };
          play('thud', 0.7);
          haptic('medium');
        } else {
          s.board = 'kit';
          s.boardPos = { ...BOARD_KIT };
          play('drop', 0.4);
        }
        return;
      }
      case 'spray':
        s.sprayPos = { ...TOOL_SLOT };
        play('drop', 0.4);
        return;
      case 'key': {
        const ln = s.nuts[s.lockIdx];
        const onStud = ln.state !== 'tray' && ln.state !== 'falling';
        if (onStud && dist(p, studPos(s, ln.stud)) < 30) {
          s.keyOn = true;
          play('snap', 0.8);
          haptic('light');
          return;
        }
        const other = s.nuts.some((m, i) => i !== s.lockIdx && m.state !== 'tray' && m.state !== 'falling' && dist(p, studPos(s, m.stud)) < 26);
        if (other) show("Key only fits the lock nut", 'info');
        s.keyPos = { ...TOOL_SLOT };
        play('drop', 0.4);
        return;
      }
      case 'chuck': {
        if (dist(p, VALVE) < 26) {
          s.chuckOn = true;
          s.chuckPos = { ...VALVE };
          play('snap', 0.8);
          haptic('light');
        } else {
          s.chuckPos = { ...CHUCK_KIT };
          play('drop', 0.4);
        }
        return;
      }
      case 'jack': {
        if (k === 'lower') {
          const under = p.x > 30 && p.x < 335 && p.y < GY + 16;
          if (under) {
            s.jackPos = { x: NOTCH_F, y: GY };
            play('drop', 0.4);
            return;
          }
          s.jackRemoved = true;
          s.jackPos = { ...JACK_KIT };
          play('drop', 0.7);
          fx.good();
          advance(0.8);
          return;
        }
        const under = p.y > 330 && p.y < GY + 24 && p.x > 30 && p.x < 335;
        if (!under) {
          s.jackPos = { ...JACK_KIT };
          play('drop', 0.4);
          return;
        }
        if (Math.abs(p.x - NOTCH_F) <= 15) {
          s.jackPlaced = true;
          s.jackPos = { x: NOTCH_F, y: GY };
          s.jackH = JACK_MIN;
          play('clunk', 0.8);
          fx.good();
          advance(0.6);
          return;
        }
        s.jackPos = { ...JACK_KIT };
        if (Math.abs(p.x - NOTCH_R) <= 14) {
          flash((st) => {
            st.flashNotch = 1;
          });
          mistake('Wrong end. Jack right beside the flat');
        } else if (p.x > NOTCH_F + 8 && p.x < NOTCH_R - 8) {
          flash((st) => {
            st.flashSill = true;
          });
          mistake("Plastic sill: it'll crack. Use the notch");
        } else {
          mistake('Not a jack point. Find the notch');
        }
        return;
      }
      case 'crank': {
        if (k === 'raise') {
          const lift = liftOf(s);
          if (lift >= LIFT_OK) advance(0.5);
          else if (lift > 0 && lift <= FLAT_SAG + 2) show('Tire still touching. Keep cranking', 'info');
          else if (lift > 0) show('More gap: the spare is taller', 'info');
        }
        return;
      }
      case 'flat': {
        const hub = { x: WX, y: wheelY(s) };
        if (dist(s.flatPos, hub) > 100) {
          s.flat = 'aside';
          play('thud', 0.8);
          haptic('medium');
          advance(0.6);
        } else {
          s.flat = 'on';
          s.flatPos = { x: WX, y: WY0 };
          play('drop', 0.4);
        }
        return;
      }
      case 'spare': {
        const hub = { x: WX, y: wheelY(s) };
        if (dist(p, hub) < 80) {
          s.spare = 'hover';
          play('clunk', 0.5);
        } else {
          s.spare = 'slot';
          s.sparePos = { ...SPARE_SLOT };
          play('drop', 0.4);
        }
        return;
      }
      case 'spareRot': {
        const e = alignErr(s.spareRot, s.N);
        if (Math.abs(e) < 0.13) {
          s.spareRot -= e;
          play('snap', 0.7);
          haptic('light');
        }
        return;
      }
      case 'nut': {
        const n = s.nuts[dr.i];
        n.drag = null;
        let best = -1;
        let bd = 32;
        for (let st = 0; st < s.N; st++) {
          if (s.nuts.some((m) => m.stud === st && (m.state === 'threaded' || m.state === 'snug'))) continue;
          const d = dist(p, studPos(s, st));
          if (d < bd) {
            bd = d;
            best = st;
          }
        }
        if (best >= 0) {
          n.stud = best;
          n.state = 'threaded';
          n.thread = 0;
          n.clicks = 0;
          if (s.crossLeft > 0) {
            s.crossLeft -= 1;
            n.cross = true;
            n.bind = 0;
          }
          play('snap', 0.5);
        } else play('drop', 0.4);
        return;
      }
      case 'wrench': {
        if (k === 'torque') {
          const n = s.nuts[dr.i];
          if (n.state === 'snug' && n.torque >= s.band[0]) finishTorque(s, dr.i);
        }
        return;
      }
      default:
        return;
    }
  };

  /** glossary key of whatever sits under a point (viewBox units), using current positions */
  const glossAt = (p: Pt): string | null => {
    const s = S.current;
    const cur = s.steps[Math.min(s.step, s.steps.length - 1)];
    const k = cur.key;
    const lift = liftOf(s);
    if (cur.view === 'top') {
      for (let i = 0; i < s.chocks.length; i++) if (dist(p, s.chocks[i]) < (s.chocks.length > 1 ? 26 : 40)) return 'chock';
      if (s.v.slope && p.x > 296 && p.y > 110 && p.y < 230) return 'downhill';
      if (TOP_WHEELS.some((w) => dist(p, w) < 40)) return 'wheel-tire';
      return null;
    }
    if (cur.view === 'side') {
      if (s.v.slope && p.x < 130 && p.y > 20 && p.y < 60) return 'downhill';
      if ((k === 'raise' || k === 'lower') && p.x < 48 && p.y > GY - 70 && p.y < GY + 4) return 'lift-gap';
      if (!s.jackRemoved && s.jackPlaced && s.drag.k !== 'jack' && dist(p, CRANK) < CRANK_R + 12) return 'jack-crank';
      if (s.v.gravel && s.board !== 'placed' && dist(p, s.boardPos) < 44) return 'jack-board';
      if (!s.jackRemoved) {
        if (s.jackPlaced && s.drag.k !== 'jack') {
          if (Math.abs(p.x - NOTCH_F) < 34 && p.y > GY - s.jackH - 6 && p.y < GY + 14) return 'jack';
        } else if (dist(p, s.jackPos) < 44) return 'jack';
      } else if (dist(p, JACK_KIT) < 44) return 'jack';
      if (s.v.gravel && s.board === 'placed' && dist(p, { x: NOTCH_F, y: GY }) < 40) return 'jack-board';
      if (s.chockOn.some((c) => c >= 0) && dist(p, { x: s.v.slope ? RW.x - 46 : RW.x + 46, y: GY - 10 }) < 28) return 'chock';
      if (dist(p, { x: NOTCH_F, y: GY - Math.max(JACK_CONTACT, s.jackH) - 4 }) < 18) return 'jack-notch';
      const swapped = s.spare === 'seated';
      const fr = swapped && s.v.donut ? SWR * 0.85 : SWR;
      const a = Math.asin(clamp(lift / (RW.x - FW.x), 0, 1));
      const cx = FW.x - RW.x;
      const cy = FW.y + SWR - fr - RW.y;
      const front = { x: RW.x + cx * Math.cos(a) - cy * Math.sin(a), y: RW.y + cx * Math.sin(a) + cy * Math.cos(a) };
      if (dist(p, front) < fr + 4) return swapped ? 'wheel-tire' : 'flat-tire';
      if (dist(p, RW) < SWR + 4) return 'wheel-tire';
      return null;
    }
    // wheel close-up
    const wy = wheelY(s);
    const hub = { x: WX, y: wy };
    const keyStep = k === 'crack' || k === 'remove' || k === 'torque';
    if (s.v.night && dist(p, knobPos(s)) < 26) return 'torch';
    if (s.wrench >= 0) {
      const wn = s.nuts[s.wrench];
      if (wn && wn.state !== 'falling' && wn.state !== 'tray' && dist(p, studPos(s, wn.stud)) < 46) return 'wheel-brace';
    }
    if (s.lockIdx >= 0 && !s.keyOn && keyStep && dist(p, s.keyPos) < 28) return 'lock-key';
    if (s.v.seized && k === 'crack' && dist(p, s.sprayPos) < 30) return 'penetrating-oil';
    if (k === 'torque' && dist(p, GAUGE) < GAUGE.r + 6) return 'torque-gauge';
    if (k === 'pump') {
      if (dist(p, PSI_GAUGE) < PSI_GAUGE.r + 6) return 'psi-gauge';
      if (dist(p, pedalTip(s.pedal)) < 34) return 'foot-pump';
      if (!s.chuckOn && dist(p, s.chuckPos) < 22) return 'pump-chuck';
      if (dist(p, VALVE) < 20) return s.chuckOn ? 'pump-chuck' : 'tire-valve';
    }
    for (let i = 0; i < s.N; i++) {
      if (dist(p, nutPos(s, i)) < (s.nuts[i].drag ? 20 : 17)) return i === s.lockIdx ? 'lock-nut' : 'lug-nut';
    }
    const onHub = s.flat === 'on' || s.spare === 'hover' || s.spare === 'seated';
    if (onHub) {
      for (let i = 0; i < s.N; i++) if (dist(p, studPos(s, i)) < 12) return 'wheel-stud';
    }
    if (s.flat === 'drag' && dist(p, s.flatPos) < WR * 0.5) return 'flat-tire';
    if (s.spare === 'drag' && dist(p, s.sparePos) < WR * 0.5) return s.v.donut ? 'donut-spare' : 'spare';
    if (s.spare === 'slot' && dist(p, SPARE_SLOT) < WR * SLOT_SCALE + 6) return s.v.donut ? 'donut-spare' : 'spare';
    if (s.flat === 'aside' && dist(p, FLAT_SLOT) < WR * SLOT_SCALE + 6) return 'flat-tire';
    if (s.spare === 'hover' || s.spare === 'seated') {
      if (dist(p, hub) < WR) return s.v.donut ? 'donut-spare' : 'spare';
    }
    if (s.flat === 'on' && dist(p, hub) < WR) return 'flat-tire';
    if (!onHub && dist(p, hub) < RIM) {
      for (let i = 0; i < s.N; i++) if (dist(p, studPos(s, i)) < 14) return 'wheel-stud';
      return 'hub';
    }
    return null;
  };

  const playing = phase === 'play';
  const { bind, size } = useSceneDrag(VB_W, VB_H, { onDown, onMove, onUp, info: glossAt }, playing);

  const start = () => {
    S.current = makeState(V);
    setPhase('play');
  };

  /* ───────────── render ───────────── */
  const t = g.t;
  const pu = pulse(t);
  const lift = liftOf(g);
  const v = g.v;

  const renderTop = () => {
    const kitDone = g.chockOn.every((c) => c >= 0);
    return (
      <G>
        <Rect x={0} y={0} width={VB_W} height={VB_H} fill="#2C343C" />
        <Line x1={60} y1={0} x2={60} y2={430} stroke="#F2E6B8" strokeWidth={4} strokeDasharray="22 18" opacity={0.5} />
        <CarTop wheels={TOP_WHEELS} flashWheel={g.flashWheel} />
        {v.slope ? (
          <G>
            {[0, 1, 2].map((i) => {
              const y = 150 + i * 44;
              return (
                <Polygon
                  key={i}
                  points={`${322},${y - 16} ${340},${y + 4} ${304},${y + 4}`}
                  fill={colors.gold}
                  stroke={OUT}
                  strokeWidth={2}
                  opacity={0.35 + 0.65 * pulse(t - i * 0.4, 5)}
                />
              );
            })}
            <SvgText x={322} y={124} fontSize={10} fontFamily={fonts.heavy} fill={colors.gold} textAnchor="middle">
              DOWNHILL
            </SvgText>
          </G>
        ) : null}
        {/* kit tray */}
        <Rect x={130} y={440} width={100} height={74} rx={14} fill={colors.bgDeep} stroke={kitDone ? colors.border : colors.orange} strokeWidth={3} opacity={kitDone ? 0.6 : 0.6 + 0.4 * pu} />
        {g.chocks.map((c, i) => (
          <ChockTop key={i} x={c.x} y={c.y} s={(g.drag.k === 'chock' && g.drag.i === i ? 1.15 : 1) * (g.chocks.length > 1 ? 0.9 : 1)} />
        ))}
      </G>
    );
  };

  const renderSide = () => {
    const deg = (Math.asin(clamp(lift / (RW.x - FW.x), 0, 1)) * 180) / Math.PI;
    const showJack = !g.jackRemoved;
    const jackDragging = g.drag.k === 'jack';
    const swapped = g.spare === 'seated';
    const gap = Math.max(0, lift - (swapped ? 0 : FLAT_SAG));
    const gapOk = lift >= LIFT_OK;
    const jackFree = step === 'lower' && lift <= 0 && g.jackH < JACK_CONTACT - 3;
    const fr = swapped && v.donut ? SWR * 0.85 : SWR;
    const ground = v.gravel ? '#6B5E4E' : '#3A444E';
    return (
      <G>
        <Rect x={0} y={0} width={VB_W} height={GY} fill="#24303A" />
        <Rect x={0} y={GY} width={VB_W} height={VB_H - GY} fill={ground} />
        {v.gravel
          ? Array.from({ length: 70 }, (_, i) => (
              <Circle key={i} cx={(i * 53.3) % VB_W} cy={GY + 6 + ((i * 29.7) % 22)} r={2 + (i % 3)} fill={i % 2 ? '#8A7B66' : '#544A3D'} />
            ))
          : null}
        <Line x1={0} y1={GY} x2={VB_W} y2={GY} stroke={OUT} strokeWidth={3} />
        {v.slope ? (
          <G>
            <Polygon points="20,40 40,28 40,52" fill={colors.gold} stroke={OUT} strokeWidth={2} />
            <SvgText x={46} y={45} fontSize={11} fontFamily={fonts.heavy} fill={colors.gold}>
              DOWNHILL
            </SvgText>
          </G>
        ) : null}
        {/* chock at the rear wheel */}
        {g.chockOn.some((c) => c >= 0) ? <ChockSide x={v.slope ? RW.x - 46 : RW.x + 46} y={GY} s={0.9} flip={v.slope} /> : null}
        <SideWheel x={RW.x} y={RW.y} r={SWR} />
        <G transform={`rotate(${deg}, ${RW.x}, ${RW.y})`}>
          <SideWheel x={FW.x} y={FW.y + SWR - fr} r={fr} flat={!swapped} squash={swapped ? 0 : clamp(1 - lift / FLAT_SAG, 0, 1)} />
          <CarBody notchF={NOTCH_F} notchR={NOTCH_R} flashSill={g.flashSill} flashNotch={g.flashNotch} />
        </G>
        {/* gap gauge */}
        {(step === 'raise' || step === 'lower') && (
          <G>
            <Line x1={40} y1={GY - LIFT_OK} x2={150} y2={GY - LIFT_OK} stroke={colors.green} strokeWidth={2} strokeDasharray="6 5" opacity={0.8} />
            <Rect x={22} y={GY - Math.max(gap, 0)} width={12} height={Math.max(gap, 0.5)} fill={gapOk ? colors.green : colors.red} stroke={OUT} strokeWidth={1.5} />
            <SvgText x={28} y={GY - LIFT_OK - 8} fontSize={10} fontFamily={fonts.heavy} fill={gapOk ? colors.green : colors.textDim} textAnchor="middle">
              GAP
            </SvgText>
          </G>
        )}
        {/* jack kit */}
        <Rect x={18} y={448} width={96} height={68} rx={14} fill={colors.bgDeep} stroke={step === 'jack' && !jackDragging ? colors.orange : colors.border} strokeWidth={3} opacity={step === 'jack' ? 0.6 + 0.4 * pu : 0.7} />
        {/* board (gravel) */}
        {v.gravel && g.board !== 'drag' ? (
          <G>
            {g.board === 'kit' && step === 'jack' ? (
              <Rect x={BOARD_KIT.x - 48} y={BOARD_KIT.y - 22} width={96} height={44} rx={12} fill="none" stroke={g.flashBoard ? colors.red : colors.orange} strokeWidth={3} opacity={g.flashBoard ? 1 : 0.4 + 0.5 * pu} />
            ) : null}
            <Board x={g.boardPos.x} y={g.boardPos.y} />
          </G>
        ) : null}
        {/* crank */}
        {g.jackPlaced && showJack && !jackDragging && (
          <G>
            <Line x1={NOTCH_F + 30} y1={GY - 6 - Math.max(4, (g.jackH - 12) / 2)} x2={CRANK.x} y2={CRANK.y} stroke={OUT} strokeWidth={6} />
            <Line x1={NOTCH_F + 30} y1={GY - 6 - Math.max(4, (g.jackH - 12) / 2)} x2={CRANK.x} y2={CRANK.y} stroke="#9AA6B2" strokeWidth={3} />
            <Circle cx={CRANK.x} cy={CRANK.y} r={CRANK_R} fill="#2A333C" stroke={OUT} strokeWidth={3} />
            <Line x1={CRANK.x} y1={CRANK.y} x2={CRANK.x + Math.cos(g.crankA) * 30} y2={CRANK.y + Math.sin(g.crankA) * 30} stroke="#9AA6B2" strokeWidth={6} strokeLinecap="round" />
            <Circle cx={CRANK.x} cy={CRANK.y} r={6} fill="#9AA6B2" stroke={OUT} strokeWidth={2} />
            <Circle cx={CRANK.x + Math.cos(g.crankA) * 30} cy={CRANK.y + Math.sin(g.crankA) * 30} r={12} fill={colors.orange} stroke={OUT} strokeWidth={3} />
            {(step === 'raise' && !gapOk) || (step === 'lower' && !jackFree) ? (
              <ArcArrow cx={CRANK.x} cy={CRANK.y} r={CRANK_R + 12} dir={step === 'raise' ? 1 : -1} t={t} opacity={g.drag.k === 'crank' ? 0.35 : 0.9} />
            ) : null}
          </G>
        )}
        {showJack &&
          (g.jackPlaced && !jackDragging ? (
            <ScissorJack x={NOTCH_F} gy={GY + g.sink} h={g.jackH} />
          ) : (
            <ScissorJack x={g.jackPos.x} gy={g.jackPos.y + 15} h={JACK_MIN} ghost={jackDragging} />
          ))}
        {g.sink > 0 ? <Rect x={NOTCH_F - 34} y={GY + 1} width={68} height={g.sink + 2} fill={ground} /> : null}
        {g.jackRemoved ? <ScissorJack x={JACK_KIT.x} gy={JACK_KIT.y + 15} h={JACK_MIN} /> : null}
        {jackFree && !jackDragging && !g.jackRemoved ? (
          <Line x1={NOTCH_F - 20} y1={GY + 30} x2={JACK_KIT.x + 30} y2={JACK_KIT.y} stroke={colors.gold} strokeWidth={4} strokeDasharray="8 6" strokeDashoffset={t * 30} opacity={0.6 + 0.4 * pu} />
        ) : null}
        {g.board === 'drag' ? <Board x={g.boardPos.x} y={g.boardPos.y} /> : null}
      </G>
    );
  };

  const renderWheel = () => {
    const N = g.N;
    const wy = wheelY(g);
    const hub = { x: WX, y: wy };
    const studs = Array.from({ length: N }, (_, i) => studPos(g, i));
    const flatOnHub = g.flat === 'on';
    const squash = clamp(1 - lift / FLAT_SAG, 0, 1);
    const aligned = g.spare === 'hover' && Math.abs(alignErr(g.spareRot, N)) < 0.05;
    const wrenchN = g.wrench >= 0 ? g.nuts[g.wrench] : null;
    const activeNut = g.drag.k === 'wrench' || g.drag.k === 'hand' ? g.drag.i : -1;
    const torqueNut = step === 'torque' ? (wrenchN ? g.wrench : g.lastTorqued) : -1;
    const spareR = v.donut ? DONUT_R : WR;
    const keyStep = step === 'crack' || step === 'remove' || step === 'torque';

    const nutColor = (n: NutT) => {
      if (step === 'crack' && n.cracked) return colors.green;
      if (step === 'crack' && n.rust) return soakReady(g, n) ? '#8FB7D6' : RUST;
      if (n.state === 'torqued') return n.over ? colors.red : colors.green;
      if (n.state === 'snug' && step === 'thread') return '#9FD86A';
      if (n.cross && n.thread >= BIND_AT) return '#E39A8E';
      return '#C9D0D6';
    };
    const nutScale = (n: NutT) => {
      if (step === 'remove' && n.state === 'tight') return 12 + (n.loosen / g.removeA) * 4;
      if (n.state === 'threaded') return 15 - (Math.min(n.thread, n.cross ? BIND_AT : 99) / g.threadA) * 3;
      return 12;
    };

    const spareScale = g.spare === 'drag' ? clamp(1 - (dist(g.sparePos, hub) - 40) / 260, SLOT_SCALE, 1) : g.spare === 'slot' ? SLOT_SCALE : 1;
    const flatScale = g.flat === 'drag' ? clamp(1 - (dist(g.flatPos, hub) - 40) / 260, SLOT_SCALE, 1) : g.flat === 'aside' ? SLOT_SCALE : 1;

    const nutsOnWheel = g.nuts.map((n, i) => ({ n, i })).filter(({ n }) => n.state !== 'tray' && n.state !== 'falling' && !n.drag);
    const warn = v.slipSpeed && g.drag.k === 'wrench' ? clamp((g.speed / v.slipSpeed - 0.55) / 0.4, 0, 1) : 0;
    const lockN = g.lockIdx >= 0 ? g.nuts[g.lockIdx] : null;
    const lockOnStud = !!lockN && lockN.state !== 'tray' && lockN.state !== 'falling' && !lockN.drag;

    return (
      <G>
        {/* backdrop */}
        <Rect x={0} y={0} width={VB_W} height={VB_H} fill="#24303A" />
        <Rect x={0} y={wy - WR - 150} width={VB_W} height={WR + 150 + 70} fill={colors.blue} stroke={OUT} strokeWidth={4} />
        <Circle cx={WX} cy={wy} r={WR + 16} fill="#0E1318" stroke={OUT} strokeWidth={4} />
        <Rect x={0} y={W_GROUND} width={VB_W} height={VB_H - W_GROUND} fill="#3A444E" />
        <Line x1={0} y1={W_GROUND} x2={VB_W} y2={W_GROUND} stroke={OUT} strokeWidth={3} />
        <Rect x={0} y={384} width={VB_W} height={VB_H - 384} fill="#2C343C" />

        {/* kit row */}
        <Rect x={12} y={402} width={116} height={92} rx={14} fill={colors.bgDeep} stroke={step === 'thread' ? colors.orange : colors.border} strokeWidth={3} opacity={step === 'thread' ? 0.6 + 0.4 * pu : 0.8} />
        {studs.map((_, i) => (
          <Circle key={i} cx={trayPos(g, i).x} cy={trayPos(g, i).y} r={10} fill="#161B20" />
        ))}
        <Circle cx={FLAT_SLOT.x} cy={FLAT_SLOT.y} r={WR * SLOT_SCALE + 4} fill="none" stroke={step === 'pull' ? colors.gold : colors.border} strokeWidth={3} strokeDasharray="7 6" opacity={step === 'pull' ? 0.5 + 0.5 * pu : 0.6} />
        <Circle cx={SPARE_SLOT.x} cy={SPARE_SLOT.y} r={WR * SLOT_SCALE + 4} fill="none" stroke={step === 'spare' && g.spare === 'slot' ? colors.orange : colors.border} strokeWidth={3} strokeDasharray="7 6" opacity={step === 'spare' && g.spare === 'slot' ? 0.5 + 0.5 * pu : 0.6} />

        {/* hub (visible when no wheel seated) */}
        <Hub cx={WX} cy={wy} lugR={LUG_R} studs={studs} />

        {/* flat */}
        {g.flat === 'on' && <WheelFace cx={WX} cy={wy} R={WR} rimR={RIM} lugR={LUG_R} rot={0} flat squash={squash} lugs={N} />}
        {g.flat === 'aside' && <WheelFace cx={FLAT_SLOT.x} cy={FLAT_SLOT.y} R={WR} rimR={RIM} lugR={LUG_R} rot={0.4} flat squash={0} scale={SLOT_SCALE} lugs={N} />}

        {/* spare */}
        {(g.spare === 'slot' || g.spare === 'hover' || g.spare === 'seated') && (
          <WheelFace
            cx={g.spare === 'slot' ? SPARE_SLOT.x : WX}
            cy={g.spare === 'slot' ? SPARE_SLOT.y : wy}
            R={spareR}
            rimR={RIM}
            lugR={LUG_R}
            rot={g.spareRot}
            flat={false}
            squash={0}
            scale={g.spare === 'hover' ? 1.03 : spareScale}
            holeGlow={aligned ? colors.green : undefined}
            opacity={g.spare === 'hover' ? 0.93 : 1}
            lugs={N}
            donut={v.donut}
          />
        )}

        {/* donut pump */}
        {step === 'pump' && (
          <G>
            <Circle cx={VALVE.x} cy={VALVE.y} r={g.chuckOn ? 6 : 6 + 3 * pu} fill="#2A2F37" stroke={g.chuckOn ? OUT : colors.gold} strokeWidth={2.5} />
            <Path
              d={`M${PUMP.x - 20},${PUMP.y + 8} C${PUMP.x - 40},${PUMP.y + 60} ${g.chuckPos.x + 30},${g.chuckPos.y + 40} ${g.chuckPos.x},${g.chuckPos.y + 8}`}
              stroke={OUT}
              strokeWidth={5}
              fill="none"
            />
            <FootPump x={PUMP.x} y={PUMP.y} pedal={g.pedal} />
            {g.chuckOn && g.drag.k !== 'pedal' ? (
              <G opacity={0.4 + 0.5 * pu}>
                <Polygon points={`${pedalTip(0).x - 9},${pedalTip(0).y - 22} ${pedalTip(0).x + 9},${pedalTip(0).y - 22} ${pedalTip(0).x},${pedalTip(0).y - 10}`} fill={colors.gold} />
              </G>
            ) : null}
            <Circle cx={g.chuckPos.x} cy={g.chuckPos.y} r={9} fill={colors.gold} stroke={OUT} strokeWidth={2.5} />
            {!g.chuckOn && g.drag.k !== 'chuck' ? (
              <Line x1={g.chuckPos.x + 8} y1={g.chuckPos.y + 10} x2={VALVE.x - 12} y2={VALVE.y - 8} stroke={colors.gold} strokeWidth={3} strokeDasharray="6 5" strokeDashoffset={-t * 30} opacity={0.5 + 0.5 * pu} />
            ) : null}
            <TorqueGauge cx={PSI_GAUGE.x} cy={PSI_GAUGE.y} r={PSI_GAUGE.r} value={g.chuckOn ? psiVal(g.psi) : 0} lo={psiVal(PSI_LO)} hi={psiVal(PSI_HI)} redAt={psiVal(PSI_RED)} label="PSI" />
          </G>
        )}

        {/* studs poke through the wheel */}
        {(flatOnHub || g.spare === 'seated' || g.spare === 'hover') &&
          studs.map((s, i) => <Circle key={i} cx={s.x} cy={s.y} r={6} fill="#D9B44A" stroke={OUT} strokeWidth={2} />)}

        {/* spare alignment marker + push */}
        {g.spare === 'hover' && (
          <G>
            <Line x1={WX} y1={wy - RIM - 14} x2={WX} y2={wy - spareR - 22} stroke={aligned ? colors.green : colors.gold} strokeWidth={4} />
            <Circle cx={WX} cy={wy} r={aligned ? 24 + 4 * pu : 22} fill={aligned ? colors.green : '#2A2F37'} stroke={OUT} strokeWidth={3} />
            <SvgText x={WX} y={wy + 4} fontSize={10} fontFamily={fonts.black} fill={aligned ? OUT : colors.textDim} textAnchor="middle">
              PUSH
            </SvgText>
            {!aligned && g.drag.k !== 'spareRot' ? <ArcArrow cx={WX} cy={wy} r={RIM + 22} dir={1} t={t} opacity={0.7} /> : null}
          </G>
        )}

        {/* nuts on studs */}
        {nutsOnWheel.map(({ n, i }) => {
          const p = studPos(g, n.stud);
          let ring: string | undefined;
          if (step === 'thread' && n.state === 'threaded') ring = n.cross && n.thread >= BIND_AT ? colors.red : colors.gold;
          if (step === 'torque' && n.state === 'snug' && n.green && i === activeNut) ring = colors.green;
          const bound = n.cross && n.thread >= BIND_AT && n.state === 'threaded';
          return (
            <G key={i}>
              <Nut x={p.x + (bound ? 3 : 0)} y={p.y - (bound ? 2 : 0)} r={nutScale(n)} spin={n.spin} color={nutColor(n)} ring={ring} lock={i === g.lockIdx} />
              {step === 'crack' && n.rust && !n.cracked && n.soak > 0 && !soakReady(g, n) ? (
                <Circle
                  cx={p.x}
                  cy={p.y}
                  r={19}
                  fill="none"
                  stroke={n.soakedAt >= 0 ? colors.green : '#7FC4FF'}
                  strokeWidth={4}
                  strokeDasharray={`${(n.soakedAt >= 0 ? (t - n.soakedAt) / SOAK_WAIT : n.soak) * TAU * 19} 999`}
                  transform={`rotate(-90 ${p.x} ${p.y})`}
                />
              ) : null}
              {bound && activeNut !== i ? <ArcArrow cx={p.x} cy={p.y} r={26} dir={-1} t={t} width={3} color={colors.red} /> : null}
            </G>
          );
        })}

        {/* empty stud targets while threading */}
        {step === 'thread' &&
          g.drag.k === 'nut' &&
          studs.map((s, st) =>
            g.nuts.some((m) => m.stud === st && (m.state === 'threaded' || m.state === 'snug')) ? null : (
              <Circle key={st} cx={s.x} cy={s.y} r={14 + 4 * pu} fill="none" stroke={colors.gold} strokeWidth={3} />
            ),
          )}

        {/* tray + falling nuts */}
        {g.nuts.map((n, i) =>
          n.state === 'tray' || n.state === 'falling' || n.drag ? (
            <Nut key={`t${i}`} x={nutPos(g, i).x} y={nutPos(g, i).y} r={n.drag ? 14 : 11} spin={n.spin} lock={i === g.lockIdx} />
          ) : null,
        )}

        {/* dragged wheels on top */}
        {g.flat === 'drag' && <WheelFace cx={g.flatPos.x} cy={g.flatPos.y} R={WR} rimR={RIM} lugR={LUG_R} rot={0} flat squash={0} scale={flatScale} lugs={N} />}
        {g.spare === 'drag' && (
          <WheelFace cx={g.sparePos.x} cy={g.sparePos.y} R={spareR} rimR={RIM} lugR={LUG_R} rot={g.spareRot} flat={false} squash={0} scale={spareScale} lugs={N} donut={v.donut} />
        )}

        {/* rotation guides */}
        {(step === 'crack' || step === 'remove') && wrenchN && activeNut < 0 && (
          <ArcArrow cx={studPos(g, wrenchN.stud).x} cy={studPos(g, wrenchN.stud).y} r={40} dir={-1} t={t} width={3} />
        )}
        {(step === 'crack' || step === 'remove') && !wrenchN && g.advAt === 0 && <ArcArrow cx={WX} cy={wy} r={RIM + 18} dir={-1} t={t} opacity={0.55} />}
        {step === 'thread' &&
          activeNut < 0 &&
          g.nuts.map((n, i) =>
            n.state === 'threaded' && !(n.cross && n.thread >= BIND_AT) ? <ArcArrow key={`a${i}`} cx={studPos(g, n.stud).x} cy={studPos(g, n.stud).y} r={26} dir={1} t={t} width={3} /> : null,
          )}
        {step === 'torque' && wrenchN && activeNut < 0 && (
          <ArcArrow cx={studPos(g, wrenchN.stud).x} cy={studPos(g, wrenchN.stud).y} r={40} dir={1} t={t} width={3} />
        )}
        {step === 'pull' && g.flat === 'on' && (
          <Line x1={WX + 40} y1={wy + 60} x2={FLAT_SLOT.x} y2={FLAT_SLOT.y - 50} stroke={colors.gold} strokeWidth={4} strokeDasharray="8 6" strokeDashoffset={-t * 30} opacity={0.5 + 0.5 * pu} />
        )}

        {/* lock key on the nut */}
        {g.keyOn && lockOnStud && lockN ? <LockKey x={studPos(g, lockN.stud).x} y={studPos(g, lockN.stud).y} /> : null}

        {/* wrench */}
        {wrenchN && wrenchN.state !== 'falling' && wrenchN.state !== 'tray' && (
          <Wrench x={studPos(g, wrenchN.stud).x} y={studPos(g, wrenchN.stud).y} ang={g.wrenchAng} hot={g.drag.k === 'wrench'} warn={warn} />
        )}

        {/* crack progress ring on the active nut */}
        {step === 'crack' && wrenchN && !wrenchN.cracked && soakReady(g, wrenchN) && (
          <Circle
            cx={studPos(g, wrenchN.stud).x}
            cy={studPos(g, wrenchN.stud).y}
            r={24}
            fill="none"
            stroke={colors.orange}
            strokeWidth={4}
            strokeDasharray={`${(wrenchN.crack / g.crackA) * TAU * 24} 999`}
            transform={`rotate(-90 ${studPos(g, wrenchN.stud).x} ${studPos(g, wrenchN.stud).y})`}
          />
        )}

        {/* tool slot: spray can / lock key */}
        {(v.seized && step === 'crack') || (lockN && keyStep && !g.keyOn) ? (
          <Circle cx={TOOL_SLOT.x} cy={TOOL_SLOT.y} r={30} fill={colors.bgDeep} stroke={g.flashKey ? colors.red : colors.orange} strokeWidth={3} strokeDasharray="7 6" opacity={g.flashKey ? 1 : 0.5 + 0.4 * pu} />
        ) : null}
        {v.seized && step === 'crack' ? <SprayCan x={g.sprayPos.x} y={g.sprayPos.y} spraying={g.spraying || g.drag.k === 'spray'} s={0.9} /> : null}
        {lockN && keyStep && !g.keyOn ? <LockKey x={g.keyPos.x} y={g.keyPos.y} /> : null}

        {/* torque gauge */}
        {step === 'torque' && (
          <TorqueGauge cx={GAUGE.x} cy={GAUGE.y} r={GAUGE.r} value={torqueNut >= 0 ? g.nuts[torqueNut].torque : 0} lo={g.band[0]} hi={g.band[1]} redAt={g.band[2]} />
        )}
      </G>
    );
  };

  const stepIdx = Math.min(g.step, steps.length - 1);
  const info = steps[stepIdx];
  const done = g.mistakes;
  const timed = !!v.timeLimit;
  const left = timed ? (phase === 'won' ? g.finishLeft : Math.max(0, (v.timeLimit ?? 0) - g.t - g.penalty)) : 0;
  const baseStars = done === 0 ? 3 : done <= 2 ? 2 : 1;
  const stars = timed && left < 15 ? Math.max(1, baseStars - 1) : baseStars;
  const score = clamp(Math.max(35, 100 - done * 12) + (timed ? Math.round(left / 3) : 0), 0, 100);
  const winNotes = [
    ...(timed ? [`${Math.ceil(left)}s left on the clock`] : []),
    ...(v.donut ? ['Donut on: 80 km/h max, fix the real tire soon'] : []),
    ...(done === 0 ? [V ? 'Clean change. No mistakes.' : 'Clean change. Star-torqued.'] : g.notes.slice(0, 3)),
  ];

  const clock = timed ? (
    <View style={[styles.clock, left <= 10 && { borderColor: colors.red }]}>
      <Text style={[styles.clockText, left <= 10 && { color: colors.red }]}>{Math.ceil(left)}</Text>
    </View>
  ) : undefined;

  const kn = knobPos(g);

  return (
    <GameRoot>
      <HintBar
        title={phase === 'brief' ? title : info.title}
        hint={phase === 'brief' ? undefined : info.hint}
        step={stepIdx}
        total={steps.length}
        accent={colors.blue}
        right={clock}
      />
      <View {...bind} style={[styles.scene, bind.style]}>
        {size.w > 0 && size.h > 0 && (
          <Svg width={size.w} height={size.h} viewBox={`0 0 ${VB_W} ${VB_H}`}>
            <G opacity={g.fade}>
              {view === 'top' ? renderTop() : view === 'side' ? renderSide() : renderWheel()}
              {v.rain ? <Rain w={VB_W} h={VB_H} t={t} /> : null}
              {v.night ? (
                <G>
                  <Darkness w={VB_W} h={VB_H} cx={g.light.x} cy={g.light.y} r={LIGHT_R} />
                  <TorchKnob x={kn.x} y={kn.y} t={t} />
                  {view === 'wheel' && step === 'torque' ? (
                    <TorqueGauge cx={GAUGE.x} cy={GAUGE.y} r={GAUGE.r} value={g.wrench >= 0 ? g.nuts[g.wrench].torque : g.lastTorqued >= 0 ? g.nuts[g.lastTorqued].torque : 0} lo={g.band[0]} hi={g.band[1]} redAt={g.band[2]} />
                  ) : null}
                </G>
              ) : null}
            </G>
          </Svg>
        )}
        <Toast toast={toast} />
      </View>

      {phase === 'brief' && (
        <BriefCard
          kicker={V ? `ARCADE · ${V.tag.toUpperCase()}` : 'ROADSIDE'}
          title={title}
          visual={<BriefVisual t={t} lugs={g.N} />}
          bullets={
            V?.brief ?? [
              'Chock, then crack the lugs while the car is down',
              'Jack at the notch, crank it up, swap the wheel',
              'Lower it, then torque in a star: 1-3-5-2-4',
            ]
          }
          cta="Change the tire"
          onStart={start}
          accent={colors.blue}
        />
      )}
      {phase === 'won' && (
        <ResultCard success title="Rolling again" stars={stars} notes={winNotes} onDone={() => onComplete({ stars, score })} onRetry={start} />
      )}
      {phase === 'lost' && <ResultCard success={false} title="Out of time" stars={0} notes={['Pit crews move fast: no wasted swings.', ...g.notes.slice(0, 2)]} onDone={start} onRetry={start} />}
    </GameRoot>
  );
}

const styles = StyleSheet.create({
  scene: { flex: 1, minHeight: 0, position: 'relative', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  clock: { minWidth: 46, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10, borderWidth: 2, borderColor: colors.gold, alignItems: 'center' },
  clockText: { fontFamily: fonts.black, fontSize: 18, color: colors.gold },
});
