import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, Line, LinearGradient, Path, Polygon, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { GlossaryText } from '@/src/components/Glossary';
import { BriefCard, GameRoot, HintBar, ResultCard, Toast, useToast } from '../shared/GameShell';
import { clamp, dist, useGameLoop, useSceneDrag, type Pt } from '../shared/scene';
import { findVariant } from '../variants';
import { fx, haptic, loop, play, stopLoops } from '@/src/audio/sfx';
import { colors, fonts } from '@/src/theme';
import type { GameResult } from '../types';
import { BriefVisual, crustColor, DonenessChart, OUT, SliceArt, STEAK_T, ThermoArt } from './art';
import { ItemArt, LidDome, paintFor, ToolArt, VariantBrief, type ToolId } from './foodArt';
import { foodFor, goalFor, newItem, RELEASE, type Food, type Item } from './foods';
import { grillVariants, type GrillVariant } from './variants';

type Props = { title: string; instruction: string; variant?: string; onComplete: (r: GameResult) => void };
type Phase = 'brief' | 'cook' | 'done';
type Side = 0 | 1;
type EndReason = 'plated' | 'burnt' | 'overcooked' | 'time' | 'water';

const VB_W = 400;
const VB_H = 400;
const G_BACK_Y = 110;
const G_FRONT_Y = 265;
const BOARD = { x: 208, y: 304, w: 182, h: 90 };
const BOARD_C = { x: BOARD.x + BOARD.w / 2, y: BOARD.y + 34 };
const THERMO_REST = { x: 58, y: 318 };
const PROBE_LEN = 72;
const LIFT = 20;
const FLIP_DUR = 0.5;
const FLICK_MS = 340;
const OPT: [number, number] = [0.55, 0.85];
const BURNT = 1.0;
const CRUST_MAX = 1.3;
const PULL: [number, number] = [52, 54];
const SIDE = ['A', 'B'];
const AMBIENT = 22;
const TOOL_L = { x: 46, y: 42 };
const TOOL_R = { x: 354, y: 42 };
const OIL_BINS = 10;
const VENT_X: [number, number] = [178, 360];
const PRESS_WINDOW = 8;

/** Heat at a grate x position: coals heaped on the left, falls off across the middle. */
function heatAt(x: number) {
  const k = clamp((x - 140) / 110, 0, 1);
  return 0.1 + 0.9 * (1 - k * k * (3 - 2 * k));
}

type Smoke = { x: number; y: number; life: number; s: number; dark: boolean };
type Tool = { id: ToolId; rest: Pt; x: number; y: number; held: boolean };
type Sim = {
  t: number;
  items: Item[];
  /** index of the item in the tongs, -1 = none */
  hold: number;
  hx: number;
  hy: number;
  preview: number;
  focus: number;
  flare: { x: number; y: number; k: number; age: number } | null;
  flareCount: number;
  flareExposure: number;
  pause: number;
  tutorial: boolean;
  th: { held: boolean; x: number; y: number; reading: number; inT: number; stable: boolean; last: number | null };
  smoke: Smoke[];
  /** variant state */
  fire: number;
  vent: number;
  gust: number;
  gustT: number;
  tools: Tool[];
  lid: boolean;
  oiled: boolean[];
  firstPlate: number | null;
};

/** Board spot for item i of n. */
function slot(i: number, n: number, f: Food): Pt {
  if (n === 1) return BOARD_C;
  const cols = f.kind === 'corn' ? 1 : n === 4 ? 2 : n;
  const rows = Math.ceil(n / cols);
  const c = i % cols;
  const r = Math.floor(i / cols);
  return { x: BOARD.x + (BOARD.w * (c + 0.5)) / cols - (f.kind === 'corn' ? 8 : 0), y: rows === 1 ? BOARD.y + 34 : BOARD.y + 18 + (r * (BOARD.h - 30)) / (rows - 1) };
}

function freshSim(v: GrillVariant | undefined, f: Food): Sim {
  const n = v?.count ?? 1;
  const tools: Tool[] = [];
  const addTool = (id: ToolId, rest: Pt) => tools.push({ id, rest, x: rest.x, y: rest.y, held: false });
  if (v?.press) addTool('press', TOOL_L);
  if (v?.oil) addTool('rag', TOOL_L);
  if (v?.greaseFire) {
    addTool('water', TOOL_L);
    addTool('lid', TOOL_R);
  }
  return {
    t: 0,
    items: Array.from({ length: n }, (_, i) => {
      const p = slot(i, n, f);
      return newItem(f, goalFor(v, f, i), p.x, p.y);
    }),
    hold: -1,
    hx: BOARD_C.x,
    hy: BOARD_C.y,
    preview: 0,
    focus: 0,
    flare: null,
    flareCount: 0,
    flareExposure: 0,
    pause: 0,
    tutorial: false,
    th: { held: false, x: THERMO_REST.x, y: THERMO_REST.y, reading: AMBIENT, inT: 0, stable: false, last: null },
    smoke: [],
    fire: v?.vents ? 0.55 : 1,
    vent: 0.2,
    gust: 0,
    gustT: 12,
    tools,
    lid: false,
    oiled: Array.from({ length: OIL_BINS }, () => false),
    firstPlate: null,
  };
}

const TOOL_KEY: Record<ToolId, string> = { press: 'smash-press', rag: 'oil-rag', water: 'water-bottle', lid: 'lid' };
const FOOD_KEY: Record<string, string> = { steak: 'food-steak', thick: 'food-tomahawk', patty: 'food-patty', thigh: 'food-chicken', sausage: 'food-sausage', corn: 'food-corn', fish: 'food-fish' };
const foodKey = (kind: string, fatty: boolean) => (kind === 'steak' && fatty ? 'food-ribeye' : (FOOD_KEY[kind] ?? 'food-steak'));

function hitItem(p: Pt, it: Item, f: Food, k: number, extraOy = 0) {
  const dx = (p.x - it.sx) / (f.hit.rx * k);
  const dy = (p.y - (it.sy + extraOy + f.hit.oy * k)) / (f.hit.ry * k);
  return dx * dx + dy * dy <= 1;
}

const oilBin = (x: number) => clamp(Math.floor(((x - 15) / 370) * OIL_BINS), 0, OIL_BINS - 1);
function isOiled(s: Sim, x: number) {
  return [x - 36, x, x + 36].every((px) => s.oiled[oilBin(px)]);
}
/** Fish face lets go of the bars once crisp enough (and stays free after that). */
function released(s: Sim, it: Item) {
  if (it.freed & (1 << it.down)) return true;
  const ok = it.crust[it.down] >= RELEASE[it.down][isOiled(s, it.sx) ? 0 : 1];
  if (ok) it.freed |= 1 << it.down;
  return ok;
}

type Result = {
  fail: string | null;
  stars: number;
  notes: string[];
  pulled: number;
  rested: number;
  crust: [number, number];
  soot: [number, number];
  grey: number;
  rests: number[];
};

function grade(s: Sim, reason: EndReason): Result {
  const it = s.items[0];
  const carry = 2.5 + 2 * it.heatEma;
  const pulled = it.core;
  const rested = pulled + carry;
  const crust = it.crust as [number, number];
  const soot = it.soot as [number, number];
  const crustOk = crust.every((c) => c >= OPT[0] - 0.02 && c <= OPT[1] + 0.05);
  const charred = Math.max(...crust) > BURNT || Math.max(...soot) > 0.35;
  const coreOk = rested >= 54.5 && rested <= 58;
  let fail: string | null = null;
  if (reason === 'burnt' || Math.max(...crust) > 1.2) fail = 'Burnt to a crisp';
  else if (reason === 'overcooked' || rested > 66) fail = 'Overcooked — grey all through';
  else if (rested < 46) fail = 'Raw and cold inside';
  const notes: string[] = [`Pulled ${pulled.toFixed(0)}° → rested ${rested.toFixed(0)}°C (+${carry.toFixed(0)}° carryover)`];
  if (crustOk) notes.push('Both sides golden-brown');
  else {
    const bad = crust.map((c, i) => (c < OPT[0] ? `${SIDE[i]} pale` : c > OPT[1] + 0.05 ? `${SIDE[i]} too dark` : null)).filter(Boolean);
    notes.push(`Crust: ${bad.join(', ')}`);
  }
  if (Math.max(...soot) > 0.35) notes.push('Sooty — get off flare-ups faster');
  else if (!coreOk) notes.push(rested < 54.5 ? 'Underdone — pull at 52–54°C' : 'Overshot — pull at 52–54°C');
  else if (crustOk) notes.push('Juicy medium-rare. Textbook.');
  const stars = Math.max(1, Number(coreOk) + Number(crustOk) + Number(!charred));
  return { fail, stars, notes: notes.slice(0, 3), pulled, rested, crust: [...crust], soot: [...soot], grey: clamp(it.directTime / 45, 0, 1), rests: [rested] };
}

const restedOf = (it: Item, f: Food) => it.core + f.carry[0] + f.carry[1] * it.heatEma;
const rawOf = (it: Item, f: Food, v: GrillVariant) => (v.goals ? it.goal.target[0] - 8 : f.raw);
const overOf = (it: Item, f: Food, v: GrillVariant) => (v.goals ? it.goal.target[1] + 10 : f.overcook);
const pullText = (g: Item['goal']) => `${g.pull[0]}–${g.pull[1]}°C`;

function gradeVariant(s: Sim, v: GrillVariant, f: Food, reason: EndReason): Result {
  const items = s.items;
  const rests = items.map((it) => restedOf(it, f));
  const allCrust = items.flatMap((it) => it.crust);
  const inBand = (it: Item, i: number) => it.crust[i] >= f.opt[i][0] - 0.02 && it.crust[i] <= f.opt[i][1] + 0.05;
  const faceOk = items.flatMap((it) => it.crust.map((_, i) => inBand(it, i)));
  const crustOk = faceOk.every(Boolean);
  const coreOk = !f.core || items.every((it, i) => rests[i] >= it.goal.target[0] && rests[i] <= it.goal.target[1]);
  let fail: string | null = null;
  if (reason === 'water') fail = 'Water + grease = fireball!';
  else if (reason === 'time') fail = 'Out of time';
  else if (reason === 'burnt' || Math.max(...allCrust) > 1.2) fail = 'Burnt to a crisp';
  else if (f.core && (reason === 'overcooked' || items.some((it, i) => rests[i] > it.goal.target[1] + 8))) fail = 'Overcooked — dry all through';
  else if (f.core && items.some((it, i) => rests[i] < rawOf(it, f, v))) fail = f.unsafe ? 'Undercooked — not safe to eat' : 'Raw and cold inside';

  const extras: string[] = [];
  if (items.some((it) => Math.max(...it.soot) > 0.35)) extras.push('Sooty — get off flare-ups faster');
  const splits = items.filter((it) => it.split).length;
  if (splits) extras.push(`${splits} split — too long on the hottest coals`);
  if (items.some((it) => it.torn > 0)) extras.push('Skin tore — wait till it lets go');
  if (f.kind === 'patty') {
    if (items.some((it) => it.presses > 1)) extras.push('Pressed twice — juice squeezed out');
    else if (items.some((it) => it.presses === 0)) extras.push('Never smashed — thick and grey');
    else if (items.some((it) => it.pressLate)) extras.push('Smashed late — smash right away');
  }
  if (v.maxFlips !== undefined) {
    const most = Math.max(...items.map((it) => it.flips));
    if (most > v.maxFlips) extras.push(`Flipped ${most}× — once is enough`);
  }
  if (f.kind === 'thick' && items[0].directTime > 26) extras.push('Thick grey band — sear last, and fast');
  if (v.serveWithin && items.length > 1) {
    const ts = items.map((it) => it.platedAt);
    const gap = Math.max(...ts) - Math.min(...ts);
    if (reason === 'plated' && gap > v.serveWithin) extras.push(`Plates ${gap.toFixed(0)}s apart — a guest waited`);
  }
  const charred = Math.max(...allCrust) > 1.0;
  const stars = Math.max(1, Number(coreOk) + Number(crustOk) + Number(extras.length === 0 && !charred));

  const notes: string[] = [];
  if (f.core) {
    if (items.length === 1) notes.push(`Pulled ${items[0].core.toFixed(0)}° → rested ${rests[0].toFixed(0)}°C`);
    else notes.push(`Rested ${items.map((it, i) => `${it.goal.label ? it.goal.label + ' ' : ''}${rests[i].toFixed(0)}°`).join(' · ')}`);
  } else notes.push(`${faceOk.filter(Boolean).length}/${faceOk.length} sides charred right`);
  if (crustOk) notes.push(f.kind === 'fish' ? 'Skin crisp, flesh just kissed' : 'Even colour all round');
  else {
    const pale = items.reduce((a, it) => a + it.crust.filter((c, i) => c < f.opt[i][0] - 0.02).length, 0);
    const dark = items.reduce((a, it) => a + it.crust.filter((c, i) => c > f.opt[i][1] + 0.05).length, 0);
    notes.push(['Crust:', pale ? `${pale} side${pale > 1 ? 's' : ''} pale` : '', pale && dark ? '·' : '', dark ? `${dark} too dark` : ''].filter(Boolean).join(' '));
  }
  if (extras.length) notes.push(extras[0]);
  else if (!coreOk) notes.push(`Aim to pull at ${items.map((it) => pullText(it.goal)).join(' / ')}`);
  else if (crustOk && v.win) notes.push(v.win);
  const it0 = items[0];
  return {
    fail,
    stars,
    notes: notes.slice(0, 3),
    pulled: it0.core,
    rested: rests[0],
    crust: [it0.crust[0], it0.crust[f.faces === 4 ? 2 : 1]],
    soot: [it0.soot[0], it0.soot[1]],
    grey: clamp(it0.directTime / 45, 0, 1),
    rests,
  };
}

type Hint = { title: string; hint: string; step: number; tone: 'normal' | 'warn' | 'good' };

function computeHint(s: Sim, fingerOverBoard: boolean): Hint {
  const it = s.items[0];
  const held = s.hold === 0;
  const down = it.down;
  const heat = heatAt(it.sx);
  const pos = held ? { x: s.hx, y: s.hy } : { x: it.sx, y: it.sy };
  const seared = it.crust[0] >= OPT[0] && it.crust[1] >= OPT[0];
  const step = !seared ? (it.crust[0] >= OPT[0] || it.crust[1] >= OPT[0] ? 1 : 0) : heat > 0.45 ? 2 : s.th.last === null || s.th.last < 50 ? 3 : 4;
  if (s.flare && Math.abs(pos.x - s.flare.x) < 60) return { title: 'Flare-up!', hint: 'Drag the steak to the cool side', step, tone: 'warn' };
  if (s.th.held) {
    if (s.th.stable)
      return {
        title: `Core ${s.th.last}°C`,
        hint: s.th.last !== null && s.th.last >= PULL[0] ? 'Pull it — drag the steak to the board' : 'Not yet — keep finishing on the cool side',
        step,
        tone: 'good',
      };
    return { title: 'Probe', hint: 'Push the tip into the steak and hold', step, tone: 'normal' };
  }
  if (held) {
    if (fingerOverBoard && it.grilled) return { title: 'Plate it?', hint: 'Let go on the board to finish the cook', step, tone: 'normal' };
    return { title: 'Lifted', hint: 'Off the grate = not cooking', step, tone: 'normal' };
  }
  if (it.where === 'board') return { title: 'Start the sear', hint: 'Drag the steak onto the hot side', step: 0, tone: 'normal' };
  if (!seared) {
    if (it.crust[down] >= OPT[0]) {
      if (it.crust[down] > OPT[1] - 0.05)
        return {
          title: 'Flip now!',
          hint: `Side ${SIDE[down]} is going dark — flick up`,
          step,
          tone: 'warn',
        };
      return { title: 'Flip it', hint: 'Quick flick UP on the steak', step, tone: 'normal' };
    }
    if (heat < 0.6)
      return {
        title: `Sear side ${SIDE[down]}`,
        hint: 'Move it over the hot coals',
        step,
        tone: 'normal',
      };
    return {
      title: `Sear side ${SIDE[down]}`,
      hint: 'Hold here till golden-brown',
      step,
      tone: 'normal',
    };
  }
  if (heat > 0.45) return { title: 'Finish cool', hint: 'Move to the cool side to finish', step, tone: 'normal' };
  if (s.th.last === null || s.th.last < 48) return { title: 'Probe it', hint: 'Drag the thermometer into the steak', step, tone: 'normal' };
  if (s.th.last < PULL[0])
    return {
      title: 'Almost',
      hint: `Last read ${s.th.last}° — probe again soon`,
      step,
      tone: 'normal',
    };
  return { title: 'Plate it', hint: 'At 52–54°C drag it to the board', step: 4, tone: 'good' };
}

function variantHint(s: Sim, v: GrillVariant, f: Food, heatOf: (x: number) => number, fingerOverBoard: boolean): Hint {
  const items = s.items;
  const step = items.filter((it) => it.where === 'plated').length;
  const H = (title: string, hint: string, tone: Hint['tone'] = 'normal'): Hint => ({ title, hint, step, tone });
  const roll = f.faces === 4;
  const noun = f.name;
  if (v.greaseFire && s.flare && !s.lid) return H('Grease fire!', 'Drag the LID onto the grill. No water!', 'warn');
  if (s.lid) return s.flare ? H('Smothering…', 'No air, no fire — wait a moment') : H('Fire’s out', 'Drag the lid off to reach the food', 'good');
  const posOf = (i: number) => (s.hold === i ? { x: s.hx, y: s.hy } : { x: items[i].sx, y: items[i].sy });
  if (s.flare && items.some((it, i) => it.where === 'grate' && Math.abs(posOf(i).x - s.flare!.x) < 60)) return H('Flare-up!', `Drag the ${noun} to the cool side`, 'warn');
  if (v.timeLimit && v.timeLimit - s.t < 12) return H('Hurry!', `${Math.ceil(v.timeLimit - s.t)}s left — plate it`, 'warn');
  if (v.vents) {
    if (s.fire < 0.7) return H('Fire’s dying', 'Slide the VENT open for more air', 'warn');
    if (s.fire > 1.15) return H('Too hot!', 'Close the VENT a bit', 'warn');
  }
  if (f.kind === 'sausage') {
    const hot = items.findIndex((it) => it.where === 'grate' && !it.split && it.pEma > 0.7);
    if (hot >= 0) return H('About to split!', 'Move it off the hottest coals', 'warn');
  }
  if (f.kind === 'patty') {
    const ball = items.find((it) => it.where === 'grate' && it.presses === 0);
    if (ball) return H('Smash it now!', 'Drag the PRESS onto the ball', ball.grateT > PRESS_WINDOW * 0.6 ? 'warn' : 'normal');
  }
  if (s.th.held) {
    const it = items[s.focus];
    if (s.th.stable && s.th.last !== null) {
      const ready = s.th.last >= it.goal.pull[0];
      return H(`Core ${s.th.last}°C`, ready ? 'Pull it — drag it to the board' : `Not yet — pull at ${pullText(it.goal)}`, 'good');
    }
    return H('Probe', `Push the tip into the ${noun} and hold`);
  }
  if (s.hold >= 0) {
    if (fingerOverBoard && items[s.hold].grilled) return H('Plate it?', 'Let go on the board to serve');
    return H('Lifted', 'Off the grate = not cooking');
  }
  if (v.oil && !s.oiled.some(Boolean) && items.some((it) => !it.grilled)) return H('Oil the grate', 'Rub the RAG over the hot bars first');
  if (f.kind === 'fish') {
    const it = items[0];
    if (it.where === 'grate' && !released(s, it)) return H('Don’t touch it', 'It lets go once the skin is crisp');
  }
  // focus item: the one last touched, or the first one still to serve
  let fi = s.focus;
  if (items[fi].where === 'plated')
    fi = Math.max(
      0,
      items.findIndex((it) => it.where !== 'plated'),
    );
  const it = items[fi];
  const tag = items.length > 1 ? (it.goal.label ? `${it.goal.label}: ` : `#${fi + 1}: `) : '';
  const heat = heatOf(it.sx);
  const down = it.down;
  const fname = f.faceNames[down];
  const seared = it.crust.every((c, i) => c >= f.opt[i][0]);
  if (it.where === 'board') {
    if (f.kind === 'thick') return H('Start it cool', 'Drag it onto the COOL side first');
    if (f.kind === 'fish') return H('Skin side down', 'Lay it on the oiled HOT bars');
    return H(`${tag}Start it`, `Drag the ${noun} onto the hot side`);
  }
  if (f.kind === 'thick' && !it.crust.some((c) => c >= 0.3) && it.core < 39) {
    if (heat > 0.45) return H('Too early to sear', 'Wet surface — move it to the COOL side', 'warn');
    return H('Low and slow', s.th.last === null ? 'Probe it — sear at 40°C' : `Core ${s.th.last}° — sear at 40°C`);
  }
  if (!seared) {
    const lo = f.opt[down][0];
    const hi = f.opt[down][1];
    if (it.crust[down] >= lo) {
      if (it.crust[down] > hi - 0.05) return H(`${tag}${roll ? 'Roll' : 'Flip'} now!`, `That side is going dark — flick up`, 'warn');
      if (f.kind === 'fish' && down === 1) return H('Flesh kissed', 'Finish it on the cool side');
      return H(`${tag}${roll ? 'Roll it' : 'Flip it'}`, roll ? 'Quick flick UP turns it a quarter' : `Quick flick UP on the ${noun}`);
    }
    if (heat < 0.6) return H(`${tag}Sear ${roll ? 'the next side' : `side ${fname}`}`, f.kind === 'sausage' ? 'Move it towards the coals' : 'Move it over the hot coals');
    return H(`${tag}Sear ${roll ? 'this side' : `side ${fname}`}`, f.kind === 'corn' ? 'Hold till charred in spots' : 'Hold here till golden-brown');
  }
  if (!f.core) return H(`${tag}Done`, 'Drag it to the board', 'good');
  if (heat > 0.45 && f.kind !== 'patty') return H(`${tag}Finish cool`, 'Move to the cool side to finish');
  const read = it.read;
  if (read === null || read < it.goal.pull[0] - 4) return H(`${tag}Probe it`, `Drag the thermometer into the ${noun}`);
  if (read < it.goal.pull[0]) return H(`${tag}Almost`, `Last read ${read}° — probe again soon`);
  return H(`${tag}Plate it`, `At ${pullText(it.goal)} drag it to the board`, 'good');
}

export function GrillGame({ title, instruction, variant, onComplete }: Props) {
  const V = findVariant(grillVariants, variant);
  const F = foodFor(V);
  const K = V?.scale ?? 1;
  const hasProbe = !!F.core;
  const S = useRef<Sim>(freshSim(V, F));
  const [phase, setPhase] = useState<Phase>('brief');
  const phaseRef = useRef<Phase>('brief');
  const result = useRef<Result | null>(null);
  const { toast, show } = useToast();
  const showRef = useRef(show);
  showRef.current = show;
  const drag = useRef<{ mode: 'none' | 'pending' | 'drag' | 'thermo' | 'tool' | 'vent'; t0: number; p0: Pt; off: Pt; tool: number }>({
    mode: 'none',
    t0: 0,
    p0: { x: 0, y: 0 },
    off: { x: 0, y: 0 },
    tool: -1,
  });
  const anim = useRef(0);

  const heatOf = (x: number) => heatAt(x) * S.current.fire * (V?.heat ?? 1);

  const go = (p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  };

  useEffect(() => () => stopLoops(), []);

  const endCook = (reason: EndReason) => {
    if (phaseRef.current !== 'cook') return;
    const s = S.current;
    s.hold = -1;
    s.th.held = false;
    drag.current.mode = 'none';
    result.current = V ? gradeVariant(s, V, F, reason) : grade(s, reason);
    loop('sizzle', 0);
    loop('flare', 0);
    stopLoops();
    if (reason === 'plated') play('thud', 0.8);
    go('done');
  };

  const step = (dt: number, time: number) => {
    anim.current = time;
    if (phaseRef.current !== 'cook') return;
    const s = S.current;
    const items = s.items;

    // flip / roll animation
    for (const it of items) {
      if (it.flip < 0) continue;
      it.flip += dt / (F.faces === 4 ? 0.32 : FLIP_DUR);
      if (it.flip >= 1) {
        it.flip = -1;
        it.down = (it.down + 1) % F.faces;
        it.flips++;
        play('drop', 0.5);
        haptic('light');
      }
    }

    const paused = s.pause > 0;
    if (paused) s.pause = Math.max(0, s.pause - dt);
    const onGrate = (i: number) => items[i].where === 'grate' && s.hold !== i && items[i].flip < 0;
    const posOf = (i: number) => (s.hold === i ? { x: s.hx, y: s.hy } : { x: items[i].sx, y: items[i].sy });

    // charcoal kettle: vent sets the air, coals burn down, gusts spike it
    if (V?.vents && !paused) {
      const fuel = Math.max(0.7, 1 - s.t * 0.004);
      s.gustT -= dt;
      if (s.gustT <= 0) {
        s.gust = 3.5;
        s.gustT = 10 + Math.random() * 6;
        play('whoosh', 0.6);
        showRef.current('Gust!', 'info', 900);
      }
      s.gust = Math.max(0, s.gust - dt);
      const target = (0.3 + s.vent) * fuel + (s.gust > 0 ? 0.42 : 0);
      s.fire += ((target - s.fire) * dt) / 2.5;
    }

    let sizzle = 0;
    if (!paused) {
      s.t += dt;
      items.forEach((it, i) => {
        if (it.where === 'plated') return;
        const heat = heatOf(it.sx);
        const d = it.down;
        if (onGrate(i)) {
          let cr = F.crustRate * Math.pow(heat, 1.6);
          if (F.kind === 'thick') {
            cr *= 0.35 + 1.05 * it.dry;
            it.dry = Math.min(1, it.dry + dt / 45);
          }
          if (F.kind === 'patty' && it.presses === 0) cr *= 0.45;
          if (s.lid) cr *= 0.7;
          it.crust[d] += cr * dt;
          if (F.core) {
            let rate = F.core.base + heat * F.core.heat;
            if (F.kind === 'patty' && it.presses === 0) rate *= 0.35;
            if (s.lid) rate *= 1.35;
            it.core += rate * dt;
          }
          it.heatEma += ((heat - it.heatEma) * dt) / 15;
          if (heat > 0.5) it.directTime += dt;
          it.grateT += dt;
          if (F.kind === 'sausage') {
            it.pEma += ((heat - it.pEma) * dt) / 6;
            if (it.pEma > 0.86 && !it.split) {
              it.split = true;
              play('snap', 0.9);
              haptic('warning');
              showRef.current('Split! Too hot', 'bad', 1200);
            }
          }
          sizzle = Math.max(sizzle, (0.15 + 0.75 * heat) * (s.lid ? 0.5 : 1));
        } else {
          if (it.grilled) it.core += 0.05 * dt;
          it.pEma += ((0 - it.pEma) * dt) / 6;
        }
      });

      // flare-ups: dripping fat over hot coals ignites
      if (s.flare) {
        const f = s.flare;
        f.age += dt;
        const ext = V?.greaseFire ? Math.min(170, 60 + 22 * f.age) : 60;
        let anyOver = false;
        items.forEach((it, i) => {
          if (it.where === 'plated') return;
          const pos = posOf(i);
          const over = it.where === 'grate' && Math.abs(pos.x - f.x) < ext && pos.y < 285;
          if (!over) return;
          anyOver = true;
          const d = it.down;
          if (s.lid) return;
          if (onGrate(i)) {
            it.crust[d] += 0.2 * f.k * dt;
            it.soot[d] += 0.3 * f.k * dt;
            s.flareExposure += f.k * dt;
          } else {
            it.soot[d] += 0.08 * f.k * dt;
          }
        });
        if (V?.greaseFire) {
          if (s.lid) f.k -= dt * 0.9;
          else f.k = Math.min(1, f.k + dt * 0.5);
        } else if (anyOver) f.k = Math.min(1, f.k + dt * 2.5);
        else f.k -= dt;
        if (f.k <= 0) {
          s.flare = null;
          if (s.tutorial) {
            s.tutorial = false;
            fx.good();
            showRef.current('Flames starved — nice!', 'good');
          } else if (V?.greaseFire) {
            fx.good();
            showRef.current('Smothered — nice!', 'good');
          }
        }
      } else if (F.flareMul > 0 && !s.lid) {
        for (let i = 0; i < items.length; i++) {
          const it = items[i];
          const heat = heatOf(it.sx);
          if (!(onGrate(i) && heat > 0.55)) continue;
          const forced = s.flareCount === 0 && it.directTime > 6.5 && F.flareMul >= 1;
          const random = s.flareCount > 0 && Math.random() < 0.09 * heat * heat * dt * F.flareMul;
          if (!forced && !random) continue;
          s.flare = { x: it.sx, y: it.sy + STEAK_T + 14, k: 0.3, age: 0 };
          s.flareCount++;
          haptic('warning');
          play('whoosh', 0.7);
          if (s.flareCount === 1 && !V) {
            s.pause = 4;
            s.tutorial = true;
            s.flare.k = 1;
          } else {
            showRef.current(V?.greaseFire ? 'Grease fire! Lid on!' : 'Flare-up!', 'bad', 1200);
          }
          break;
        }
      }

      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        if (it.where === 'plated') continue;
        if (F.core && it.core > (V ? overOf(it, F, V) : 68)) {
          showRef.current('Overcooked!', 'bad');
          endCook('overcooked');
          return;
        }
        if (Math.max(...it.crust) > 1.25) {
          endCook('burnt');
          return;
        }
      }
      if (V?.timeLimit && s.t >= V.timeLimit) {
        showRef.current('Time!', 'bad');
        endCook('time');
        return;
      }
    }

    // thermometer
    const th = s.th;
    if (th.held) {
      const tip = { x: th.x, y: th.y + PROBE_LEN };
      const idx = s.lid ? -1 : items.findIndex((it, i) => it.where !== 'plated' && s.hold !== i && it.flip < 0 && hitItem(tip, it, F, K));
      if (idx >= 0) {
        const it = items[idx];
        if (th.inT === 0) play('tap', 0.5);
        th.inT += dt;
        th.reading += (it.core - th.reading) * Math.min(1, dt * 4.5);
        if (th.inT > 0.7) {
          if (!th.stable) {
            th.stable = true;
            play('beep', 0.8);
            haptic('light');
          }
          th.last = Math.round(it.core);
          it.read = th.last;
          s.focus = idx;
        }
      } else {
        th.inT = 0;
        th.stable = false;
        th.reading += (AMBIENT - th.reading) * Math.min(1, dt * 1.5);
      }
    }

    // smoke
    items.forEach((it, i) => {
      if (!onGrate(i)) return;
      const heat = heatOf(it.sx);
      if (Math.random() < ((1.5 + 9 * heat) * dt) / Math.sqrt(items.length))
        s.smoke.push({ x: it.sx + (Math.random() - 0.5) * 80 * K, y: it.sy - 8, life: 1.6, s: 5 + Math.random() * 6, dark: false });
    });
    if (s.flare && Math.random() < 16 * s.flare.k * dt)
      s.smoke.push({ x: s.flare.x + (Math.random() - 0.5) * 70, y: s.flare.y - 40, life: 1.4, s: 7 + Math.random() * 7, dark: true });
    for (const p of s.smoke) {
      p.y -= 34 * dt;
      p.x += Math.sin(p.y * 0.06) * 10 * dt;
      p.s += 5 * dt;
      p.life -= dt;
    }
    s.smoke = s.smoke.filter((p) => p.life > 0 && p.y > -20).slice(-50);

    // sound
    loop('sizzle', sizzle * (paused ? 0.6 : 1));
    loop('flare', s.flare ? 0.95 * s.flare.k * (s.lid ? 0.4 : 1) : 0);
  };

  useGameLoop(step, phase === 'cook');

  const plate = (i: number) => {
    const s = S.current;
    const it = s.items[i];
    const p = slot(i, s.items.length, F);
    it.sx = p.x;
    it.sy = p.y;
    it.where = 'plated';
    it.platedAt = s.t;
    if (s.firstPlate === null) s.firstPlate = s.t;
    if (s.items.every((x) => x.where === 'plated')) {
      endCook('plated');
      return;
    }
    play('thud', 0.6);
    haptic('medium');
    const next = s.items.findIndex((x) => x.where !== 'plated');
    if (next >= 0) s.focus = next;
  };

  const pressAt = (p: Pt) => {
    const s = S.current;
    const i = s.items.findIndex((it) => it.where !== 'plated' && hitItem(p, it, F, K));
    if (i < 0) return;
    const it = s.items[i];
    s.focus = i;
    if (it.where !== 'grate') {
      showRef.current('Smash it on the hot griddle', 'info');
      return;
    }
    it.presses++;
    play('thud', 0.9);
    haptic('heavy');
    if (it.presses > 1) {
      play('snap', 0.7);
      showRef.current('Never press twice — juice lost!', 'bad');
    } else if (it.grateT > PRESS_WINDOW) {
      it.pressLate = true;
      showRef.current('Late smash — crust suffers', 'bad');
    } else showRef.current('Smashed!', 'good', 900);
  };

  const onDown = (p: Pt) => {
    if (phaseRef.current !== 'cook') return false;
    const s = S.current;
    const th = s.th;
    const g = drag.current;
    const onThermo = hasProbe && !s.lid && (dist(p, { x: th.x, y: th.y }) < 46 || (Math.abs(p.x - th.x) < 18 && p.y > th.y && p.y < th.y + PROBE_LEN + 6));
    if (onThermo) {
      g.mode = 'thermo';
      g.off = { x: th.x - p.x, y: th.y - p.y };
      th.held = true;
      th.inT = 0;
      th.stable = false;
      play('pickup', 0.5);
      return true;
    }
    for (let i = 0; i < s.tools.length; i++) {
      const tl = s.tools[i];
      const grab = tl.id === 'lid' && s.lid ? p.y > 60 && p.y < G_FRONT_Y + 10 && p.x > 15 && p.x < 385 : dist(p, tl) < 36;
      if (!grab) continue;
      if (tl.id === 'lid' && s.lid) {
        s.lid = false;
        tl.x = p.x;
        tl.y = p.y;
        play('creak', 0.6);
      } else play('pickup', 0.5);
      tl.held = true;
      g.mode = 'tool';
      g.tool = i;
      g.off = { x: tl.x - p.x, y: tl.y - p.y };
      return true;
    }
    if (V?.vents && p.y < 76 && p.x > VENT_X[0] - 24) {
      g.mode = 'vent';
      s.vent = clamp((p.x - VENT_X[0]) / (VENT_X[1] - VENT_X[0]), 0, 1);
      play('ratchet', 0.4);
      return true;
    }
    let pick = -1;
    s.items.forEach((it, i) => {
      if (it.where === 'plated' || it.flip >= 0 || !hitItem(p, it, F, K, 4)) return;
      if (pick < 0 || it.sy > s.items[pick].sy) pick = i;
    });
    if (pick >= 0) {
      const it = s.items[pick];
      g.mode = 'pending';
      g.t0 = Date.now();
      g.p0 = p;
      g.off = { x: it.sx - p.x, y: it.sy - p.y };
      s.hold = pick;
      s.focus = pick;
      s.hx = it.sx;
      s.hy = it.sy;
      s.preview = 0;
      if (s.pause > 0) s.pause = 0;
      play('pickup', 0.5);
      haptic('light');
      return true;
    }
    return false;
  };

  /** Fish: moving it before it lets go tears the skin. */
  const tearCheck = (it: Item) => {
    const s = S.current;
    if (F.kind !== 'fish' || it.where !== 'grate' || released(s, it)) return;
    it.torn++;
    it.crust[it.down] *= 0.6;
    play('snap', 0.8);
    haptic('warning');
    showRef.current('Stuck! The skin tore', 'bad');
  };

  const onMove = (p: Pt) => {
    const s = S.current;
    const g = drag.current;
    if (g.mode === 'thermo') {
      s.th.x = clamp(p.x + g.off.x, 30, VB_W - 30);
      s.th.y = clamp(p.y + g.off.y, 20, VB_H - PROBE_LEN);
      return;
    }
    if (g.mode === 'tool') {
      const tl = s.tools[g.tool];
      tl.x = clamp(p.x + g.off.x, 20, VB_W - 20);
      tl.y = clamp(p.y + g.off.y, 16, VB_H - 20);
      if (tl.id === 'rag' && tl.y > G_BACK_Y && tl.y < G_FRONT_Y) {
        const b = oilBin(tl.x);
        if (!s.oiled[b]) {
          s.oiled[b] = true;
          play('step', 0.4);
        }
      }
      return;
    }
    if (g.mode === 'vent') {
      s.vent = clamp((p.x - VENT_X[0]) / (VENT_X[1] - VENT_X[0]), 0, 1);
      return;
    }
    if (g.mode !== 'pending' && g.mode !== 'drag') return;
    const it = s.items[s.hold];
    if (!it) return;
    if (g.mode === 'pending') {
      const dx = p.x - g.p0.x;
      const dy = p.y - g.p0.y;
      const el = Date.now() - g.t0;
      s.preview = clamp(-dy / 30, 0, 1) * 0.2;
      if (el < FLICK_MS && dy < -28 && Math.abs(dx) < -dy) {
        // flick up = flip (or roll) in place
        g.mode = 'none';
        s.hold = -1;
        tearCheck(it);
        it.flip = F.faces === 4 ? 0 : s.preview;
        s.preview = 0;
        play('whoosh', 0.8);
        haptic('medium');
        return;
      }
      if (el >= FLICK_MS || Math.hypot(dx, dy) > 40) {
        g.mode = 'drag';
        s.preview = 0;
        tearCheck(it);
      }
    }
    s.hx = clamp(p.x + g.off.x, 50, VB_W - 50);
    s.hy = clamp(p.y + g.off.y, 120, VB_H - 40);
  };

  const onUp = () => {
    const s = S.current;
    const g = drag.current;
    const mode = g.mode;
    g.mode = 'none';
    if (mode === 'thermo') {
      s.th.held = false;
      s.th.x = THERMO_REST.x;
      s.th.y = THERMO_REST.y;
      s.th.inT = 0;
      s.th.stable = false;
      s.th.reading = AMBIENT;
      play('drop', 0.4);
      return;
    }
    if (mode === 'tool') {
      const tl = s.tools[g.tool];
      tl.held = false;
      const overGrill = tl.y < G_FRONT_Y + 26 && tl.x > 15 && tl.x < 385 && tl.y > 70;
      if (tl.id === 'water' && overGrill) {
        play('whoosh', 1);
        play('spark', 1);
        haptic('error');
        endCook('water');
        return;
      }
      if (tl.id === 'lid' && overGrill) {
        s.lid = true;
        play('clunk', 0.9);
        haptic('heavy');
        tl.x = tl.rest.x;
        tl.y = tl.rest.y;
        return;
      }
      if (tl.id === 'press') pressAt({ x: tl.x, y: tl.y + 12 });
      tl.x = tl.rest.x;
      tl.y = tl.rest.y;
      play('drop', 0.4);
      return;
    }
    if (mode !== 'pending' && mode !== 'drag') return;
    const i = s.hold;
    const it = s.items[i];
    s.hold = -1;
    s.preview = 0;
    if (!it) return;
    const home = slot(i, s.items.length, F);
    const overBoard = s.hx > BOARD.x - 10 && s.hy > BOARD.y - 20;
    if (overBoard) {
      if (it.grilled) {
        if (V) plate(i);
        else {
          it.sx = BOARD_C.x;
          it.sy = BOARD_C.y;
          it.where = 'board';
          endCook('plated');
        }
        return;
      }
      it.sx = home.x;
      it.sy = home.y;
      it.where = 'board';
      play('drop', 0.5);
      return;
    }
    if ((s.hy < 290 || it.where === 'grate') && !s.lid) {
      it.where = 'grate';
      it.grilled = true;
      it.sx = clamp(s.hx, F.grateX[0], F.grateX[1]);
      it.sy = clamp(s.hy, F.grateY[0], F.grateY[1]);
      play('drop', 0.5);
      if (heatOf(it.sx) > 0.4) play('snap', 0.3);
      haptic('light');
      return;
    }
    if (s.lid && it.where !== 'grate') showRef.current('Lid’s on', 'info', 900);
    it.sx = home.x;
    it.sy = home.y;
    it.where = 'board';
    play('drop', 0.5);
  };

  /** glossary key of whatever is under a point (hover / quick tap), using the live positions */
  const info = (p: Pt): string | null => {
    const s = S.current;
    const th = s.th;
    if (hasProbe && !s.lid && (dist(p, { x: th.x, y: th.y }) < 40 || (Math.abs(p.x - th.x) < 14 && p.y > th.y && p.y < th.y + PROBE_LEN + 4))) return 'thermometer';
    for (const tl of s.tools) {
      if (tl.id === 'lid' && s.lid) continue;
      if (dist(p, tl) < 34) return TOOL_KEY[tl.id];
    }
    if (V?.vents) {
      if (p.y < 76 && p.x > VENT_X[0] - 24) return 'vent';
      if (p.y < 56 && p.x < 152) return 'fire-gauge';
    }
    if (p.y < 62 && p.x > 312 && p.x < 388 && (V?.timeLimit || (V?.serveWithin && s.firstPlate !== null))) return 'countdown';
    if (s.lid && p.y > 60 && p.y < G_FRONT_Y + 10 && p.x > 15 && p.x < 385) return 'lid';
    if (s.flare && dist(p, { x: s.flare.x, y: s.flare.y }) < 26) return 'flare-up';
    let pick = -1;
    s.items.forEach((it, i) => {
      if (s.lid && it.where === 'grate') return;
      if (!hitItem(p, it, F, K, 4)) return;
      if (pick < 0 || it.sy > s.items[pick].sy) pick = i;
    });
    if (pick >= 0) {
      const it = s.items[pick];
      if (F.kind === 'patty' && it.where === 'grate' && it.presses === 0 && Math.abs(dist(p, { x: it.sx, y: it.sy + 6 }) - 30) < 5) return 'smash-window';
      return foodKey(F.kind, !!V?.greaseFire);
    }
    if (V?.vents && p.y < 76) return null;
    if (p.y >= 70 && p.y <= 92) {
      if (p.x > 40 && p.x < 180) return 'direct-heat';
      if (p.x > 200 && p.x < 370) return 'indirect-heat';
    }
    if (hasProbe && Math.abs(p.x - THERMO_REST.x) < 14 && p.y > THERMO_REST.y + 40 && p.y < THERMO_REST.y + 84) return 'thermometer';
    if (p.x > BOARD.x && p.x < BOARD.x + BOARD.w && p.y > BOARD.y && p.y < BOARD.y + BOARD.h) return 'cutting-board';
    if (p.x > 106 && p.x < 198 && p.y > 308 && p.y < 380) return 'target-card';
    if (p.y > G_FRONT_Y - 2 && p.y < G_FRONT_Y + 28 && p.x > 15 && p.x < 385) return 'grease-tray';
    for (const c of COALS) if (dist(p, c) < c.r + 5) return 'coals';
    if (p.y > G_BACK_Y && p.y < G_FRONT_Y) {
      const k = (p.y - G_BACK_Y) / (G_FRONT_Y - G_BACK_Y);
      if (p.x > 50 - 35 * k && p.x < 350 + 35 * k) return 'grate';
    }
    return null;
  };

  const { bind, size } = useSceneDrag(VB_W, VB_H, { onDown, onMove, onUp, info }, phase === 'cook');

  const restart = () => {
    S.current = freshSim(V, F);
    result.current = null;
    drag.current.mode = 'none';
    go('cook');
  };

  const s = S.current;
  const t = anim.current;
  const items = s.items;
  const held = s.hold >= 0 ? items[s.hold] : null;
  const focusIdx =
    items[s.focus]?.where === 'plated'
      ? Math.max(
          0,
          items.findIndex((it) => it.where !== 'plated'),
        )
      : s.focus;
  const fit = held ?? items[focusIdx];
  const onGrateR = (it: Item, i: number) => it.where === 'grate' && s.hold !== i && it.flip < 0;
  const fingerOverBoard = !!held && s.hx > BOARD.x - 10 && s.hy > BOARD.y - 20;
  const hint = V ? variantHint(s, V, F, heatOf, fingerOverBoard) : computeHint(s, fingerOverBoard);
  const th = s.th;
  const thReading = th.held ? `${Math.round(th.reading)}°` : th.last !== null ? `${th.last}°` : '--';
  const f = s.flare;
  const flareExt = f && V?.greaseFire ? Math.min(170, 60 + 22 * f.age) / 60 : 1;
  const fireGlow = clamp(s.fire, 0.3, 1.3);
  const plated = items.filter((it) => it.where === 'plated').length;
  const goalPull = fit.goal.pull;
  const card = V?.card ?? ['PULL AT', '52–54°', 'rests up to 56°'];

  const flames = (front: boolean) =>
    f
      ? (front ? [-40, -14, 14, 40] : [-52, -30, -8, 14, 36, 54]).map((ox0, i) => {
          const ox = ox0 * flareExt;
          const h = f.k * (front ? 26 + 10 * Math.sin(t * 19 + i * 2) : 62 + 22 * Math.sin(t * 15 + i * 1.3));
          const w = (front ? 9 : 13) * Math.sqrt(flareExt);
          const bx = f.x + ox;
          const by = f.y;
          return (
            <G key={`${front}${ox0}`}>
              <Path
                d={`M${bx - w},${by} Q${bx - w * 0.7},${by - h * 0.55} ${bx + Math.sin(t * 11 + i) * 4},${by - h} Q${bx + w * 0.7},${by - h * 0.55} ${bx + w},${by} Z`}
                fill="#FF3B1E"
                opacity={0.92}
              />
              <Path
                d={`M${bx - w * 0.55},${by} Q${bx - w * 0.35},${by - h * 0.35} ${bx},${by - h * 0.62} Q${bx + w * 0.35},${by - h * 0.35} ${bx + w * 0.55},${by} Z`}
                fill="#FFC93C"
              />
            </G>
          );
        })
      : null;

  const itemNode = (it: Item, i: number, x: number, y: number, isHeld: boolean) => (
    <ItemArt
      it={it}
      f={F}
      x={x}
      y={y}
      flip={it.flip >= 0 ? it.flip : isHeld && s.preview > 0.02 && F.faces === 2 ? s.preview : -1}
      glow={onGrateR(it, i) ? heatOf(it.sx) : 0}
      t={t}
      id={V ? `grillItem${i}` : 'grillSteakClip'}
      scale={K}
      label={items.length > 1 ? it.goal.label || undefined : undefined}
    />
  );

  /** Multi-item tag: one swatch per face + last probe reading. */
  const itemTag = (it: Item, i: number) => {
    if (!V || items.length < 2 || it.where !== 'grate' || s.hold === i) return null;
    const paint = paintFor(F.kind);
    const w = F.faces * 11 + (it.read !== null ? 30 : 0) + 8;
    const x0 = it.sx - w / 2;
    const y0 = it.sy - F.hit.ry * K - (F.faces === 4 ? 14 : 22);
    return (
      <G key={`tag${i}`}>
        <Rect x={x0} y={y0} width={w} height={14} rx={7} fill="rgba(12,16,20,0.82)" stroke={i === focusIdx ? '#FFFFFF' : OUT} strokeWidth={1.5} />
        {it.crust.map((c, fI) => {
          const ok = c >= F.opt[fI][0] - 0.02 && c <= F.opt[fI][1] + 0.05;
          const bad = c > F.opt[fI][1] + 0.05;
          return (
            <Rect
              key={fI}
              x={x0 + 5 + fI * 11}
              y={y0 + 3}
              width={8}
              height={8}
              rx={2}
              fill={paint(fI, c)}
              stroke={ok ? colors.green : bad ? colors.red : fI === it.down ? colors.orange : '#55606B'}
              strokeWidth={1.6}
            />
          );
        })}
        {it.read !== null && (
          <SvgText
            x={x0 + 8 + F.faces * 11 + 12}
            y={y0 + 11}
            fontSize={9.5}
            fontFamily={fonts.heavy}
            fill={it.read >= it.goal.pull[0] ? colors.green : colors.text}
            textAnchor="middle"
          >
            {it.read}°
          </SvgText>
        )}
      </G>
    );
  };

  const drawOrder = items.map((it, i) => ({ it, i })).sort((a, b) => a.it.sy - b.it.sy);
  const toolRest = s.tools.filter((tl) => !tl.held && !(tl.id === 'lid' && s.lid));
  const toolHeld = s.tools.find((tl) => tl.held);
  const ventOn = !!V?.vents;
  const timeLeft = V?.timeLimit ? Math.max(0, V.timeLimit - s.t) : null;
  const serveLeft = V?.serveWithin && s.firstPlate !== null ? V.serveWithin - (s.t - s.firstPlate) : null;
  const chip = timeLeft !== null ? { k: 'TIME', v: timeLeft, warn: timeLeft < 12 } : serveLeft !== null ? { k: 'SERVE', v: Math.max(0, serveLeft), warn: serveLeft < 6 } : null;

  return (
    <GameRoot>
      <HintBar
        title={phase === 'cook' ? hint.title : title}
        hint={phase === 'cook' ? hint.hint : instruction}
        step={hint.step}
        total={V ? items.length : 5}
        tone={phase === 'cook' ? hint.tone : 'normal'}
        accent={colors.red}
      />
      <View {...bind} style={[styles.scene, bind.style]}>
        {size.w > 0 && (
          <Svg width={size.w} height={size.h} viewBox={`0 0 ${VB_W} ${VB_H}`}>
            <Defs>
              <LinearGradient id="grillHeat" x1="0" y1="0" x2={VB_W} y2="0" gradientUnits="userSpaceOnUse">
                <Stop offset="0" stopColor="#FF6A1A" stopOpacity={0.75} />
                <Stop offset="0.35" stopColor="#FF7A1A" stopOpacity={0.65} />
                <Stop offset="0.5" stopColor="#FF7A1A" stopOpacity={0.3} />
                <Stop offset="0.63" stopColor="#3A2A20" stopOpacity={0.1} />
                <Stop offset="1" stopColor="#1A1E24" stopOpacity={0.05} />
              </LinearGradient>
            </Defs>
            {/* backdrop + deck */}
            <Rect x={0} y={0} width={VB_W} height={VB_H} fill="#151A20" />
            <Rect x={0} y={292} width={VB_W} height={VB_H - 292} fill="#2B2219" />
            {[312, 336, 360, 384].map((y) => (
              <Line key={y} x1={0} y1={y} x2={VB_W} y2={y} stroke="#211A13" strokeWidth={2} />
            ))}

            {/* zone labels */}
            <SvgText x={110} y={86} fontSize={14} fontFamily={fonts.heavy} fill="#FFB347" textAnchor="middle">
              {F.kind === 'patty' ? 'HOT · GRIDDLE' : 'HOT · DIRECT'}
            </SvgText>
            <SvgText x={292} y={86} fontSize={14} fontFamily={fonts.heavy} fill="#7FB8E8" textAnchor="middle">
              COOL · INDIRECT
            </SvgText>

            {/* grill back lip + firebox */}
            <Polygon points={`50,${G_BACK_Y} 50,96 350,96 350,${G_BACK_Y}`} fill="#22272E" stroke={OUT} strokeWidth={3} />
            <Polygon points={`50,${G_BACK_Y} 350,${G_BACK_Y} 385,${G_FRONT_Y} 15,${G_FRONT_Y}`} fill="#121518" />
            <Polygon
              points={`50,${G_BACK_Y} 350,${G_BACK_Y} 385,${G_FRONT_Y} 15,${G_FRONT_Y}`}
              fill="url(#grillHeat)"
              opacity={(0.85 + 0.15 * Math.sin(t * 3)) * (V ? clamp(fireGlow * (V.heat ?? 1), 0.35, 1.2) : 1)}
            />
            {/* coals heaped on the hot side */}
            {COALS.map((c, i) => {
              const flick = Math.floor(t * 2.5 + i * 0.61) % 4;
              const cols = fireGlow < 0.75 ? ['#B0302E', '#7A2A1E', '#FF7A1A', '#5A2418'] : ['#FF3B1E', '#FF7A1A', '#FFC93C', '#B0302E'];
              return <Circle key={i} cx={c.x} cy={c.y} r={c.r} fill={cols[flick]} stroke="#2A0E08" strokeWidth={2} opacity={0.95} />;
            })}

            {flames(false)}

            {/* grate */}
            {Array.from({ length: 16 }, (_, i) => {
              const bx = 50 + (i * 300) / 15;
              const fx2 = 15 + (i * 370) / 15;
              return (
                <G key={i}>
                  <Line x1={bx + 1} y1={G_BACK_Y + 2} x2={fx2 + 1} y2={G_FRONT_Y + 2} stroke={OUT} strokeWidth={4.5} />
                  <Line x1={bx} y1={G_BACK_Y} x2={fx2} y2={G_FRONT_Y} stroke="#6E7C89" strokeWidth={3} />
                  {V?.oil && s.oiled[oilBin((bx + fx2) / 2)] && <Line x1={bx - 1} y1={G_BACK_Y} x2={fx2 - 1} y2={G_FRONT_Y} stroke="#FFE08A" strokeWidth={2.4} opacity={0.9} />}
                </G>
              );
            })}
            <Polygon points={`50,${G_BACK_Y} 350,${G_BACK_Y} 385,${G_FRONT_Y} 15,${G_FRONT_Y}`} fill="none" stroke={OUT} strokeWidth={4} />
            {F.kind === 'patty' && (
              <G>
                <Polygon points={`56,118 196,118 204,258 24,258`} fill="#2B3036" opacity={0.9} stroke={OUT} strokeWidth={3} />
                <Polygon points={`56,118 196,118 204,258 24,258`} fill="#FF6A1A" opacity={0.12 + 0.04 * Math.sin(t * 3)} />
                <Polygon points={`64,124 120,124 100,170 50,170`} fill="#FFFFFF" opacity={0.05} />
              </G>
            )}
            {/* front face */}
            <Rect x={15} y={G_FRONT_Y} width={370} height={26} fill="#2A2F37" stroke={OUT} strokeWidth={3} />
            <Rect x={170} y={G_FRONT_Y + 8} width={60} height={9} rx={4} fill="#454E58" stroke={OUT} strokeWidth={2} />

            {/* cutting board */}
            <Rect x={BOARD.x} y={BOARD.y} width={BOARD.w} height={BOARD.h} rx={14} fill={fingerOverBoard && held?.grilled ? '#D9A55C' : '#B98447'} stroke={OUT} strokeWidth={3} />
            <Rect x={BOARD.x + 8} y={BOARD.y + 8} width={BOARD.w - 16} height={BOARD.h - 16} rx={10} fill="none" stroke="#8E5F2C" strokeWidth={2} />
            {items.length === 1 && items[0].where !== 'board' && items[0].where !== 'plated' && (
              <SvgText x={BOARD_C.x} y={BOARD.y + BOARD.h / 2 + 6} fontSize={15} fontFamily={fonts.heavy} fill="#7A4E22" textAnchor="middle">
                {items[0].grilled ? 'PLATE HERE' : 'BOARD'}
              </SvgText>
            )}

            {/* thermometer holder + target note */}
            {hasProbe && <Rect x={THERMO_REST.x - 11} y={THERMO_REST.y + 42} width={22} height={40} rx={5} fill="#3A444E" stroke={OUT} strokeWidth={2.5} />}
            <G transform="rotate(-4 152 344)">
              <Rect x={108} y={312} width={88} height={64} rx={6} fill="#F2E6C8" stroke={OUT} strokeWidth={2.5} />
              <SvgText x={152} y={330} fontSize={card[0].length > 9 ? 8.5 : 10} fontFamily={fonts.heavy} fill="#6B5A3A" textAnchor="middle">
                {card[0]}
              </SvgText>
              <SvgText x={152} y={352} fontSize={card[1].length > 7 ? 13 : 19} fontFamily={fonts.brand} fill={colors.redShadow} textAnchor="middle">
                {card[1]}
              </SvgText>
              <SvgText x={152} y={368} fontSize={card[2].length > 15 ? 8 : 9} fontFamily={fonts.bold} fill="#6B5A3A" textAnchor="middle">
                {card[2]}
              </SvgText>
            </G>

            {/* food resting on grate / board */}
            {drawOrder.map(({ it, i }) =>
              s.hold === i ? null : (
                <G key={i}>
                  {F.kind === 'patty' && it.where === 'grate' && it.presses === 0 && (
                    <Circle
                      cx={it.sx}
                      cy={it.sy + 6}
                      r={30}
                      fill="none"
                      stroke={it.grateT > PRESS_WINDOW ? colors.red : colors.gold}
                      strokeWidth={4}
                      strokeDasharray={`${Math.max(0, 1 - it.grateT / PRESS_WINDOW) * 188} 200`}
                      transform={`rotate(-90 ${it.sx} ${it.sy + 6})`}
                    />
                  )}
                  {itemNode(it, i, it.sx, it.sy, false)}
                  {F.kind === 'fish' && it.where === 'grate' && it.flip < 0 && released(s, it) && (
                    <Path
                      d={`M${it.sx - 58},${it.sy + 24} Q${it.sx},${it.sy + 44} ${it.sx + 58},${it.sy + 24}`}
                      fill="none"
                      stroke={colors.green}
                      strokeWidth={3}
                      strokeDasharray="7 5"
                      opacity={0.6 + 0.3 * Math.sin(t * 6)}
                    />
                  )}
                </G>
              ),
            )}

            {flames(true)}

            {/* smoke */}
            {s.smoke.map((p, i) => (
              <Circle key={i} cx={p.x} cy={p.y} r={p.s} fill={p.dark ? '#2A2624' : '#C9C4BC'} opacity={Math.min(p.dark ? 0.6 : 0.35, p.life / 1.6)} />
            ))}

            {/* lid closed over the grill */}
            {s.lid && (
              <G>
                <LidDome x={200} y={G_FRONT_Y + 4} w={190} h={150} />
                <SvgText x={200} y={200} fontSize={14} fontFamily={fonts.heavy} fill="#9AA6B2" textAnchor="middle">
                  LID ON · drag to open
                </SvgText>
              </G>
            )}

            {items.map((it, i) => (s.lid && it.where === 'grate' ? null : itemTag(it, i)))}

            {/* food held in the tongs */}
            {held && (
              <G>
                <Ellipse cx={s.hx} cy={s.hy + STEAK_T + 8} rx={52 * K} ry={11} fill={OUT} opacity={0.3} />
                {itemNode(held, s.hold, s.hx, s.hy - LIFT, true)}
                <Path
                  d={`M${s.hx - 8},${s.hy - LIFT - 60} L${s.hx - 4},${s.hy - LIFT - 8} M${s.hx + 8},${s.hy - LIFT - 60} L${s.hx + 4},${s.hy - LIFT - 8}`}
                  stroke={OUT}
                  strokeWidth={7}
                  strokeLinecap="round"
                />
                <Path
                  d={`M${s.hx - 8},${s.hy - LIFT - 60} L${s.hx - 4},${s.hy - LIFT - 8} M${s.hx + 8},${s.hy - LIFT - 60} L${s.hx + 4},${s.hy - LIFT - 8}`}
                  stroke="#B8C4CF"
                  strokeWidth={3.5}
                  strokeLinecap="round"
                />
              </G>
            )}

            {/* top strip: tools, vent, clocks */}
            {toolRest.map((tl) => (
              <ToolArt key={tl.id} id={tl.id} x={tl.x} y={tl.y} active={false} />
            ))}
            {ventOn && (
              <G>
                <SvgText x={16} y={22} fontSize={11} fontFamily={fonts.heavy} fill={colors.textDim}>
                  FIRE
                </SvgText>
                <Rect x={16} y={30} width={130} height={16} rx={5} fill="#0A0D10" stroke={OUT} strokeWidth={2} />
                <Rect
                  x={16}
                  y={30}
                  width={(clamp(s.fire, 0.2, 1.4) - 0.2) * (130 / 1.2)}
                  height={16}
                  rx={5}
                  fill={s.fire > 1.15 ? colors.red : s.fire < 0.7 ? '#7A5A3A' : colors.orange}
                />
                <Rect x={16 + (0.85 - 0.2) * (130 / 1.2)} y={28} width={0.25 * (130 / 1.2)} height={20} rx={3} fill="none" stroke={colors.green} strokeWidth={2.5} />
                <SvgText x={VENT_X[0] - 8} y={22} fontSize={11} fontFamily={fonts.heavy} fill={colors.textDim}>
                  VENT
                </SvgText>
                <SvgText x={VENT_X[0]} y={64} fontSize={9} fontFamily={fonts.bold} fill={colors.textMute} textAnchor="middle">
                  shut
                </SvgText>
                <SvgText x={VENT_X[1]} y={64} fontSize={9} fontFamily={fonts.bold} fill={colors.textMute} textAnchor="middle">
                  open
                </SvgText>
                <Rect x={VENT_X[0]} y={34} width={VENT_X[1] - VENT_X[0]} height={8} rx={4} fill="#2A2F37" stroke={OUT} strokeWidth={2} />
                <Rect x={VENT_X[0]} y={34} width={s.vent * (VENT_X[1] - VENT_X[0])} height={8} rx={4} fill="#7FB8E8" />
                <Circle cx={VENT_X[0] + s.vent * (VENT_X[1] - VENT_X[0])} cy={38} r={13} fill="#C9D3DC" stroke={OUT} strokeWidth={3} />
                {s.gust > 0 &&
                  [0, 1, 2].map((k) => {
                    const gx = ((t * 260 + k * 140) % 460) - 30;
                    return <Path key={k} d={`M${gx},${60 + k * 9} q20,-6 40,0 t40,0`} stroke="#C9D3DC" strokeWidth={2} fill="none" opacity={0.5} />;
                  })}
              </G>
            )}
            {chip && (
              <G>
                <Rect x={312} y={12} width={76} height={50} rx={10} fill={chip.warn ? colors.redBg : '#0C1014'} stroke={chip.warn ? colors.red : '#3C4A57'} strokeWidth={2.5} />
                <SvgText x={350} y={28} fontSize={10} fontFamily={fonts.heavy} fill={colors.textDim} textAnchor="middle">
                  {chip.k}
                </SvgText>
                <SvgText x={350} y={53} fontSize={22} fontFamily={fonts.brand} fill={chip.warn ? colors.red : colors.text} textAnchor="middle">
                  {`0:${String(Math.ceil(chip.v)).padStart(2, '0')}`}
                </SvgText>
              </G>
            )}

            {/* flare-up tutorial callout */}
            {s.tutorial && f && (
              <G>
                <Rect x={20} y={8} width={360} height={66} rx={12} fill={colors.red} stroke={OUT} strokeWidth={3} />
                <SvgText x={200} y={32} fontSize={17} fontFamily={fonts.brand} fill="#FFFFFF" textAnchor="middle">
                  FLARE-UP! Fat is burning
                </SvgText>
                <SvgText x={200} y={51} fontSize={13} fontFamily={fonts.heavy} fill="#FFFFFF" textAnchor="middle">
                  Move the steak off the flames
                </SvgText>
                <SvgText x={200} y={66} fontSize={10.5} fontFamily={fonts.bold} fill="#FFE1DC" textAnchor="middle">
                  Flames coat it in soot and char the crust
                </SvgText>
                <G opacity={0.75 + 0.25 * Math.sin(t * 10)} transform={`translate(${Math.sin(t * 6) * 6} 0)`}>
                  <Rect
                    x={Math.min(items[0].sx + 30, 200)}
                    y={items[0].sy - 62}
                    width={330 - Math.min(items[0].sx + 30, 200)}
                    height={18}
                    fill={colors.red}
                    stroke={OUT}
                    strokeWidth={3}
                  />
                  <Polygon
                    points={`326,${items[0].sy - 80} 368,${items[0].sy - 53} 326,${items[0].sy - 26}`}
                    fill={colors.red}
                    stroke={OUT}
                    strokeWidth={3}
                    strokeLinejoin="round"
                  />
                </G>
              </G>
            )}

            {/* dragged tool */}
            {toolHeld && <ToolArt id={toolHeld.id} x={toolHeld.x} y={toolHeld.y} active />}

            {/* thermometer (always on top) */}
            {hasProbe && <ThermoArt x={th.x} y={th.y} len={PROBE_LEN} reading={thReading} stable={th.stable} active={th.held} />}
            {th.held && th.inT > 0 && !th.stable && (
              <Circle cx={th.x + 30} cy={th.y - 22} r={6} fill="none" stroke="#FFFFFF" strokeWidth={2.5} strokeDasharray={`${(th.inT / 0.7) * 38} 40`} />
            )}
          </Svg>
        )}
        <Toast toast={toast} />
      </View>

      {/* HUD */}
      <View style={styles.hud}>
        <View style={styles.crustBox}>
          <View style={styles.crustHead}>
            <GlossaryText style={styles.hudLabel} numberOfLines={1} where="top">
              {V && items.length > 1 ? `${fit.goal.label || `#${items.indexOf(fit) + 1}`}` : F.kind === 'corn' ? 'CHAR' : 'CRUST'}
            </GlossaryText>
            <View style={styles.legend}>
              <View style={[styles.legendSw, { borderColor: colors.green, backgroundColor: paintFor(F.kind)(0, 0.7) }]} />
              <Text style={[styles.legendText, { color: colors.green }]}>{F.kind === 'corn' ? 'charred' : 'golden-brown'}</Text>
              <View style={[styles.legendSw, { borderColor: colors.red, backgroundColor: crustColor(1.15) }]} />
              <Text style={[styles.legendText, { color: colors.red }]}>burnt</Text>
            </View>
          </View>
          {F.faces === 4 ? (
            <View style={styles.rollRow}>
              {fit.crust.map((c, fI) => (
                <View key={fI} style={{ flex: 1, gap: 2 }}>
                  <Track value={c} opt={F.opt[fI]} paint={(v) => paintFor(F.kind)(fI, v)} active={fI === fit.down} />
                  <Text style={[styles.sideState, { textAlign: 'center' }, fI === fit.down && { color: colors.orange }]}>{fI === fit.down ? '▼ DOWN' : `side ${fI + 1}`}</Text>
                </View>
              ))}
            </View>
          ) : (
            ([0, 1] as Side[]).map((side) => (
              <CrustRow
                key={side}
                name={V ? F.faceNames[side] : SIDE[side]}
                value={fit.crust[side]}
                isDown={side === fit.down}
                cooking={side === fit.down && onGrateR(fit, items.indexOf(fit))}
                opt={V ? F.opt[side] : OPT}
                paint={V ? (v) => paintFor(F.kind)(side, v) : crustColor}
              />
            ))
          )}
        </View>
        <View style={styles.probeBox}>
          {hasProbe ? (
            <>
              <GlossaryText style={styles.hudLabel} where="top">PROBE</GlossaryText>
              <Text
                style={[
                  styles.probeBig,
                  {
                    color:
                      th.last !== null && th.last >= goalPull[0] && th.last <= goalPull[1] ? colors.green : th.last !== null && th.last > goalPull[1] ? colors.red : colors.text,
                  },
                ]}
              >
                {th.last !== null ? `${th.last}°` : '--'}
              </Text>
              <Text style={styles.probeSub}>{goalPull[1] > 100 ? '' : goalPull[1] - goalPull[0] > 6 ? `pull ${goalPull[0]}+` : `pull ${goalPull[0]}–${goalPull[1]}`}</Text>
            </>
          ) : (
            <>
              <GlossaryText style={styles.hudLabel} where="top">PLATED</GlossaryText>
              <Text style={styles.probeBig}>{`${plated}/${items.length}`}</Text>
            </>
          )}
        </View>
      </View>

      {phase === 'brief' &&
        (V ? (
          <BriefCard
            kicker={`ARCADE · ${V.tag.toUpperCase()}`}
            title={title}
            visual={<VariantBrief v={V} f={F} />}
            bullets={V.bullets ?? [V.blurb]}
            cta="Light the grill"
            onStart={() => {
              S.current = freshSim(V, F);
              go('cook');
            }}
            accent={colors.red}
          />
        ) : (
          <BriefCard
            kicker="FIRE · TWO-ZONE GRILL"
            title={title}
            visual={<BriefVisual />}
            bullets={['Sear both sides on HOT — flick up to flip', 'Flames? Drag the steak to the COOL side', 'Finish cool, probe, plate at 52–54°C']}
            cta="Light the grill"
            onStart={() => {
              S.current = freshSim(V, F);
              go('cook');
            }}
            accent={colors.red}
          />
        ))}

      {phase === 'done' && result.current && (
        <ResultCard
          success={!result.current.fail}
          title={result.current.fail ?? (V ? 'Served!' : 'Plated!')}
          stars={result.current.stars}
          notes={result.current.notes}
          visual={
            V && F.kind !== 'steak' && F.kind !== 'thick' ? (
              <ResultRow items={items} f={F} rests={result.current.rests} />
            ) : (
              <View style={{ alignItems: 'center', padding: 8, width: '100%' }}>
                {items.map((it, i) => (
                  <View key={i} style={{ alignItems: 'center' }}>
                    {!!it.goal.label && items.length > 1 && <Text style={styles.sliceTag}>{it.goal.label}</Text>}
                    <SliceArt
                      crust={[it.crust[0], it.crust[1]]}
                      soot={[it.soot[0], it.soot[1]]}
                      core={result.current!.rests[i] ?? result.current!.rested}
                      grey={clamp(it.directTime / (F.kind === 'thick' ? 60 : 45), 0, 1)}
                    />
                  </View>
                ))}
                {items.length === 1 && <DonenessChart marker={result.current.rested} goal={false} />}
              </View>
            )
          }
          onDone={() => onComplete({ stars: result.current!.stars, score: Math.round((result.current!.stars / 3) * 100) })}
          onRetry={restart}
        />
      )}
    </GameRoot>
  );
}

/** Result art for non-steak foods: each piece as plated + its rested core. */
function ResultRow({ items, f, rests }: { items: Item[]; f: Food; rests: number[] }) {
  const n = items.length;
  const w = 400;
  const sc = f.faces === 4 ? 1 : n > 2 ? 0.75 : 0.9;
  return (
    <View style={{ width: '100%', height: 120 }}>
      <Svg width="100%" height="100%" viewBox={`0 0 ${w} 120`}>
        {items.map((it, i) => {
          const x = (w * (i + 0.5)) / n;
          const y = 50;
          const ok = !f.core || (rests[i] >= it.goal.target[0] && rests[i] <= it.goal.target[1]);
          return (
            <G key={i}>
              <G transform={`translate(${x} ${y}) scale(${sc * (n > 3 ? 0.85 : 1)}) translate(${-x} ${-y})`}>
                <ItemArt it={{ ...it, down: f.faces === 4 ? it.down : 0, flip: -1 }} f={f} x={x} y={y} flip={-1} glow={0} t={0} id={`res${i}`} />
              </G>
              {f.core && (
                <G>
                  <Rect x={x - 24} y={92} width={48} height={22} rx={11} fill={ok ? colors.greenBg : colors.redBg} stroke={ok ? colors.green : colors.red} strokeWidth={2} />
                  <SvgText x={x} y={108} fontSize={13} fontFamily={fonts.heavy} fill={ok ? colors.green : colors.red} textAnchor="middle">
                    {`${rests[i].toFixed(0)}°`}
                  </SvgText>
                </G>
              )}
            </G>
          );
        })}
      </Svg>
    </View>
  );
}

function Track({ value, opt, paint, active }: { value: number; opt: [number, number]; paint: (v: number) => string; active?: boolean }) {
  const solo = active !== undefined;
  const pct = (v: number) => `${(clamp(v, 0, CRUST_MAX) / CRUST_MAX) * 100}%` as const;
  return (
    <View style={[solo ? styles.trackSolo : styles.track, active && { borderColor: colors.orange }]}>
      {SEGS.map((sv, i) => (
        <View key={i} style={{ flex: 1, backgroundColor: paint(sv), opacity: sv <= value ? 1 : 0.22 }} />
      ))}
      <View style={[styles.burnt, { left: pct(BURNT) }]} />
      <View style={[styles.band, { left: pct(opt[0]), width: pct(opt[1] - opt[0]) }]} />
      <View style={[styles.marker, { left: pct(value) }]} />
    </View>
  );
}

function CrustRow({
  name,
  value,
  isDown,
  cooking,
  opt,
  paint,
}: {
  name: string;
  value: number;
  isDown: boolean;
  cooking: boolean;
  opt: [number, number];
  paint: (v: number) => string;
}) {
  return (
    <View style={styles.crustRow}>
      <View style={[styles.sideTag, name.length > 1 && { width: 112 }]}>
        <View style={[styles.sideLetter, name.length > 1 && styles.sideWord, cooking && { backgroundColor: colors.orange }]}>
          <Text style={[styles.sideLetterText, name.length > 1 && { fontSize: 8 }]}>{name}</Text>
        </View>
        <Text style={[styles.sideState, cooking && { color: colors.orange }]} numberOfLines={1}>
          {isDown ? (cooking ? '▼ COOKING' : '▼ DOWN') : '▲ UP'}
        </Text>
      </View>
      <Track value={value} opt={opt} paint={paint} />
    </View>
  );
}

const SEGS = Array.from({ length: 26 }, (_, i) => ((i + 0.5) / 26) * CRUST_MAX);

/** Deterministic coal heap on the hot (left) side. */
const COALS = (() => {
  const out: { x: number; y: number; r: number }[] = [];
  let seed = 7;
  const rnd = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  for (let i = 0; i < 46; i++) {
    const y = 122 + rnd() * 136;
    const leftEdge = 50 + ((15 - 50) * (y - G_BACK_Y)) / (G_FRONT_Y - G_BACK_Y);
    const spread = 120 * Math.pow(rnd(), 1.4);
    out.push({ x: leftEdge + 14 + spread, y, r: 6 + rnd() * 5 });
  }
  return out.sort((a, b) => a.y - b.y);
})();

const styles = StyleSheet.create({
  scene: { flex: 1, minHeight: 0, width: '100%', position: 'relative', alignItems: 'center', justifyContent: 'center' },
  hud: { flexDirection: 'row', gap: 8, paddingHorizontal: 10, paddingTop: 4, paddingBottom: 8, width: '100%', maxWidth: 640, alignSelf: 'center' },
  crustBox: {
    flex: 1,
    minWidth: 0,
    backgroundColor: colors.bgDeep,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.border,
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 5,
  },
  crustHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  hudLabel: { fontFamily: fonts.heavy, fontSize: 11, letterSpacing: 1.5, color: colors.textDim },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 4, flexShrink: 1 },
  legendSw: { width: 12, height: 10, borderRadius: 2, borderWidth: 2 },
  legendText: { fontFamily: fonts.bold, fontSize: 10, marginRight: 4 },
  crustRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rollRow: { flexDirection: 'row', gap: 6 },
  sideTag: { flexDirection: 'row', alignItems: 'center', gap: 5, width: 92 },
  sideLetter: { width: 22, height: 22, borderRadius: 11, backgroundColor: colors.surfaceHi, borderWidth: 2, borderColor: OUT, alignItems: 'center', justifyContent: 'center' },
  sideWord: { width: 36 },
  sideLetterText: { fontFamily: fonts.black, fontSize: 12, color: colors.text },
  sideState: { fontFamily: fonts.heavy, fontSize: 10, color: colors.textMute, flexShrink: 1 },
  track: { flex: 1, height: 16, flexDirection: 'row', borderRadius: 5, borderWidth: 2, borderColor: OUT, overflow: 'hidden', backgroundColor: '#0A0D10' },
  trackSolo: { height: 16, alignSelf: 'stretch', flexDirection: 'row', borderRadius: 5, borderWidth: 2, borderColor: OUT, overflow: 'hidden', backgroundColor: '#0A0D10' },
  band: { position: 'absolute', top: 0, bottom: 0, borderWidth: 2, borderColor: colors.green, borderRadius: 3 },
  burnt: { position: 'absolute', top: 0, bottom: 0, right: 0, backgroundColor: 'rgba(240,82,79,0.35)' },
  marker: { position: 'absolute', top: 0, bottom: 0, width: 3, marginLeft: -1.5, backgroundColor: '#FFFFFF' },
  probeBox: {
    width: 88,
    backgroundColor: colors.bgDeep,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.border,
    paddingVertical: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  probeBig: { fontFamily: fonts.brand, fontSize: 24, lineHeight: 30, color: colors.text },
  sliceTag: { fontFamily: fonts.heavy, fontSize: 11, letterSpacing: 1.5, color: colors.textDim },
  probeSub: { fontFamily: fonts.bold, fontSize: 10, color: colors.textMute },
});
