import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { fx, loop, play, preloadSfx, stopLoops } from '@/src/audio/sfx';
import { colors, fonts } from '@/src/theme';
import { BriefCard, GameRoot, HintBar, ResultCard, Toast, useToast } from '../shared/GameShell';
import { useGameLoop, useSceneDrag, type Pt } from '../shared/scene';
import type { GameResult } from '../types';
import { findVariant } from '../variants';
import { coalFill, FoodArt, OUT, ZonesDemo } from './art';
import { zonesVariants } from './variants';
import {
  band,
  BLADE_H,
  BLOCK,
  binC,
  brushGrip,
  BRUSH_W,
  burnerX,
  chimHandle,
  chimLocal,
  chimPivot,
  CHIM_H,
  CHIM_W,
  coalsInBowl,
  CX,
  drag,
  fireLevel,
  FOOD_INFO,
  freshSim,
  gasHot,
  grab,
  GRATE_Y,
  GROUND_Y,
  knobLevel,
  knobPt,
  LID_RY,
  lidGrab,
  lidSeated,
  PAN_H,
  PAN_W,
  panSlot,
  preheatNeed,
  rakeGrip,
  rakeTop,
  release,
  SEAT_Y,
  tick,
  topVentPt,
  TRAY_Y,
  VBH,
  VBW,
  ventKnob,
  zoneAt,
  zoneX,
  type Ev,
  type Sim,
  type Stage,
} from './zonesSim';

type Props = { variant?: string; title: string; instruction: string; onComplete: (r: GameResult) => void };

const TITLES: Record<Stage, string> = {
  dump: 'Dump coals',
  rake: 'Bank coals',
  grate: 'Set up',
  lid: 'Lid on',
  preheat: 'Preheat',
  brush: 'Brush',
  load: 'Load up',
  light: 'Light it',
  won: 'Ready',
};

const ACCENT = colors.red;
const STEEL = '#2A2F37';
const ENAMEL = '#1F242B';

function hintFor(s: Sim): string {
  const [lo, hi] = band(s);
  switch (s.stage) {
    case 'dump':
      return 'Tip it over the HOT side';
    case 'rake':
      return s.v?.three ? 'Hot pile, thin middle' : 'All coals to the HOT side';
    case 'grate':
      return s.v?.lowSlow ? 'Pan cool side, then grate' : 'Grate on, bottom vent open';
    case 'lid':
      return 'Top vent over COOL side';
    case 'preheat':
      return `Hold ${lo}-${hi}° for ${preheatNeed(s)} min`;
    case 'brush':
      return 'Scrub the grate clean';
    case 'load':
      if (s.items.every((it) => it.st === 'placed')) return 'Lid down: oven mode';
      return s.v?.three ? 'Each food to its zone' : 'Thick: cool. Thin: hot';
    case 'light':
      return s.lidY < SEAT_Y - 60 ? 'Hot side burners HIGH' : 'Lid UP, then light';
    default:
      return '';
  }
}

const FOOD_KEY: Record<string, string> = {
  burger: 'food-patty',
  thinSteak: 'food-steak',
  thickSteak: 'food-thick-steak',
  chicken: 'food-chicken',
  sausage: 'food-sausage',
  veg: 'food-veg',
  brisket: 'food-brisket',
  ribs: 'food-ribs',
  roast: 'food-roast',
};

function segD(p: Pt, a: Pt, b: Pt) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const l2 = dx * dx + dy * dy || 1;
  const u = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2));
  return Math.hypot(p.x - (a.x + dx * u), p.y - (a.y + dy * u));
}

export function ZonesGame({ variant, title, onComplete }: Props) {
  const vr = findVariant(zonesVariants, variant);
  const mirror = !!vr?.hotRight;
  const mir = (p: Pt): Pt => (mirror ? { x: VBW - p.x, y: p.y } : p);
  const mx = (x: number) => (mirror ? VBW - x : x);
  const sim = useRef<Sim>(freshSim(vr));
  const [phase, setPhase] = useState<'brief' | 'play' | 'won' | 'failed'>('brief');
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const [failText, setFailText] = useState('');
  const clock = useRef(vr?.timeLimit ?? 0);
  const [timeLeft, setTimeLeft] = useState(vr?.timeLimit ?? 0);
  const { toast, show } = useToast();
  const toastCd = useRef(0);

  useEffect(() => {
    preloadSfx(['pickup', 'drop', 'step', 'wrong', 'clunk', 'thud', 'creak', 'whoosh', 'ratchet', 'tap', 'sizzle', 'spark', 'flare', 'beep']);
    return () => stopLoops();
  }, []);

  const toastOnce = (text: string, tone: 'good' | 'bad' | 'info') => {
    if (toastCd.current > 0 && tone === 'info') return;
    toastCd.current = 1.6;
    show(text, tone, tone === 'bad' ? 2200 : 1600);
  };

  const fail = (text: string) => {
    if (phaseRef.current !== 'play') return;
    sim.current.held = null;
    phaseRef.current = 'failed';
    setFailText(text);
    setPhase('failed');
    stopLoops();
  };

  const mistakeLog = useRef<string[]>([]);
  const mistake = (text: string) => {
    const s = sim.current;
    s.mistakes++;
    mistakeLog.current.push(text);
    if (vr?.maxMistakes !== undefined && s.mistakes > vr.maxMistakes) {
      fail(`Too many mistakes. Last one: ${text}`);
      return;
    }
    fx.bad();
    toastOnce(text, 'bad');
  };

  const handle = (events: Ev[]) => {
    for (const e of events) {
      if (phaseRef.current !== 'play' && e.type !== 'sfx') continue;
      if (e.type === 'sfx') play(e.name, e.vol);
      else if (e.type === 'mistake') mistake(e.text);
      else if (e.type === 'info') toastOnce(e.text, 'info');
      else if (e.type === 'good') toastOnce(e.text, 'good');
      else if (e.type === 'fail') fail(e.text);
      else if (e.type === 'advance') {
        if (e.stage === 'won') {
          phaseRef.current = 'won';
          setPhase('won');
          stopLoops();
        } else {
          fx.step();
          if (e.stage === 'rake') show('Chimney dumped', 'good');
          else if (e.stage === 'grate') show('Hot side, cool side', 'good');
          else if (e.stage === 'preheat') show(sim.current.gas ? 'Burning. Lid down to preheat' : 'Vents set. Preheating', 'good');
          else if (e.stage === 'brush') show('Preheated', 'good');
          else if (e.stage === 'load') show('Clean grate', 'good');
        }
      }
    }
  };

  /** glossary key of whatever is under a point (hover / quick tap), using the live positions */
  const info = (pt: Pt): string | null => {
    const s = sim.current;
    const g = s.g;
    const p = mir(pt);
    if (vr?.timeLimit && pt.x < 72 && pt.y < 40) return 'countdown';
    if (s.lidY > 0 && s.lidY > -LID_RY - 20 && Math.hypot(pt.x - mx(CX + g.R * 0.41), pt.y - (s.lidY - 50)) < 30) return 'lid-dial';
    if (s.gas) {
      for (let i = 0; i < 4; i++) {
        const k = knobPt(s, i);
        if (Math.hypot(p.x - k.x, p.y - k.y) < 28 || (Math.abs(p.x - k.x) < 20 && Math.abs(p.y - (k.y + 30)) < 8)) return 'gas-knob';
      }
    } else if (s.lidY > -40 && Math.hypot(p.x - topVentPt(s).x, p.y - topVentPt(s).y) < 22) return 'top-vent';
    if (!s.gas && Math.abs(p.y - g.ventY) < 20 && p.x > g.ventX0 - 34 && p.x < g.ventX1 + 34) return 'bottom-vent';
    if (s.lidY > -LID_RY - 20 && p.y < s.lidY + 6 && p.y > s.lidY - LID_RY && ((p.x - CX) / g.R) ** 2 + ((p.y - s.lidY) / LID_RY) ** 2 < 1) return 'lid';
    if (s.chim.on && s.chim.x > -70) {
      const c = chimLocal(s, CHIM_W / 2, CHIM_H / 2);
      if (Math.hypot(p.x - c.x, p.y - c.y) < 40 || Math.hypot(p.x - chimHandle(s).x, p.y - chimHandle(s).y) < 22) return 'chimney';
    }
    if (s.rake.on && s.rake.x < 420 && (segD(p, { x: s.rake.x, y: s.rake.y - BLADE_H }, rakeTop(s)) < 16 || Math.hypot(p.x - s.rake.x, p.y - s.rake.y + BLADE_H / 2) < 18)) return 'coal-rake';
    if (s.brush.on && s.brush.x < 420 && (Math.hypot(p.x - s.brush.x, p.y - s.brush.y + 8) < 28 || segD(p, { x: s.brush.x + 16, y: s.brush.y - 14 }, brushGrip(s)) < 14)) return 'wire-brush';
    if (vr?.lowSlow && s.pan.on && Math.abs(p.x - s.pan.x) < PAN_W / 2 + 8 && p.y > s.pan.y - PAN_H - 8 && p.y < s.pan.y + 10) return 'water-pan';
    for (let i = s.items.length - 1; i >= 0; i--) {
      const it = s.items[i];
      if (it.st === 'held') continue;
      const w = (FOOD_INFO[it.id].w * it.scale) / 2 + 6;
      if (Math.abs(p.x - it.x) < w && Math.abs(p.y - it.y) < 26) return FOOD_KEY[it.id];
      if (s.stage === 'load' && it.st === 'tray' && Math.abs(p.x - it.home.x) < 34 && Math.abs(p.y - (TRAY_Y + 42 + s.trayOff)) < 8) return FOOD_KEY[it.id];
    }
    const zoneKey = (x: number) => {
      const z = zoneAt(g, x);
      return z === 'hot' ? 'direct-heat' : z === 'cool' ? 'indirect-heat' : 'medium-zone';
    };
    if (guides && !s.gas && (s.stage === 'dump' || s.stage === 'rake') && Math.abs(p.y - (g.floorY + 18)) < 10) return zoneKey(p.x);
    if (guides && s.stage === 'load' && Math.abs(p.y - (GRATE_Y + 18)) < 10) return zoneKey(p.x);
    if (s.grate.on && Math.abs(p.y - s.grate.y) < 14 && Math.abs(p.x - s.grate.x) < g.R) return 'grate';
    if (s.gas) {
      const bot = SEAT_Y + 104;
      for (let i = 0; i < 4; i++) if (Math.abs(p.x - burnerX(s, i)) < 28 && p.y > bot - 28 && p.y < bot - 8) return 'burner';
      if (p.y > SEAT_Y + 26 && p.y < SEAT_Y + 52 && Math.abs(p.x - CX) < g.R - 30) return 'flavorizer';
      return null;
    }
    if (p.x > BLOCK.x0 && p.x < BLOCK.x1 && p.y > BLOCK.y0 && p.y < BLOCK.y1) return 'cinder-block';
    for (const c of s.coals) if (c.st !== 'chim' && Math.hypot(p.x - c.x, p.y - c.y) < g.r * 1.1) return 'coals';
    if (p.y > SEAT_Y && p.y < SEAT_Y + g.ry && ((p.x - CX) / g.R) ** 2 + ((p.y - SEAT_Y) / g.ry) ** 2 < 1) return 'kettle';
    return null;
  };

  const { bind, size } = useSceneDrag(
    VBW,
    VBH,
    {
      info,
      onDown: (p) => {
        const r = grab(sim.current, mir(p));
        if (r === 'ok') {
          play('pickup', 0.35);
          return true;
        }
        if (r !== 'none') toastOnce(r.info, 'info');
        return false;
      },
      onMove: (p) => {
        const ev: Ev[] = [];
        drag(sim.current, mir(p), ev);
        handle(ev);
      },
      onUp: () => {
        const ev: Ev[] = [];
        release(sim.current, ev);
        handle(ev);
      },
    },
    phase === 'play',
  );

  useGameLoop((dt) => {
    toastCd.current = Math.max(0, toastCd.current - dt);
    if (phaseRef.current === 'brief') return;
    const s = sim.current;
    const live = phaseRef.current === 'play';
    handle(tick(s, dt, live));
    if (live) {
      // ambient fire sound: burners hiss, coals crackle under a shut lid
      const lvl = s.gas ? s.knobs.reduce((a, k) => a + knobLevel(k), 0) / 4 : coalsInBowl(s) > 0 ? fireLevel(s) * 0.5 : 0;
      loop('flare', lvl * 0.12);
      const sizz = s.items.some((it) => it.st === 'placed' && it.zone === 'hot') ? 0.18 : 0;
      loop('sizzle', sizz);
    }
    if (vr?.timeLimit && live) {
      const before = Math.ceil(clock.current);
      clock.current = Math.max(0, clock.current - dt);
      const now = Math.ceil(clock.current);
      if (now !== before) {
        setTimeLeft(now);
        if (now <= 5 && now > 0) play('beep', 0.4);
      }
      if (clock.current <= 0) fail('Out of time: guests are hungry');
    }
  }, phase !== 'brief');

  const restart = () => {
    sim.current = freshSim(vr);
    mistakeLog.current = [];
    clock.current = vr?.timeLimit ?? 0;
    setTimeLeft(clock.current);
    phaseRef.current = 'play';
    setPhase('play');
  };

  const s = sim.current;
  const g = s.g;
  const t = s.t;
  const guides = !vr?.noGuides;
  const [zA, zB] = zoneX(g);

  if (__DEV__) {
    (globalThis as { __forgeZones?: unknown }).__forgeZones = {
      s,
      phase: phaseRef.current,
      pts: () => ({
        stage: s.stage,
        mistakes: s.mistakes,
        T: s.T,
        lidMin: s.lidMin,
        band: band(s),
        need: preheatNeed(s),
        chimBody: mir({ x: s.chim.x, y: s.chim.y - CHIM_H / 2 }),
        chimHandle: mir(chimHandle(s)),
        chimPivot: mir(chimPivot(s)),
        chimLeft: s.chim.left,
        rakeBlade: mir({ x: s.rake.x, y: s.rake.y - BLADE_H / 2 }),
        rakeBottom: mir({ x: s.rake.x, y: s.rake.y }),
        rakeGrip: mir(rakeGrip(s)),
        rakeInside: s.rake.inside,
        bins: s.bins.map((b, i) => ({ x: mx(binC(g, i)), n: b.length })),
        floorY: g.floorY,
        R: g.R,
        r: g.r,
        lh: g.lh,
        zone: [mx(zA), mx(zB)],
        hotEnd: g.hotEnd,
        coolStart: g.coolStart,
        grate: mir({ x: s.grate.x, y: s.grate.y }),
        grateSeated: s.grate.seated,
        vent: s.vent,
        ventKnob: mir(ventKnob(s)),
        ventX: [mx(g.ventX0), mx(g.ventX1)],
        lidY: s.lidY,
        lidGrab: mir(lidGrab(s)),
        lidOn: s.lidOn,
        topVent: mir(topVentPt(s)),
        brush: mir({ x: s.brush.x, y: s.brush.y - 8 }),
        dirt: s.dirt.map((d, i) => ({ x: mx(s.dirtX[i]), d })),
        items: s.items.map((it) => ({ id: it.id, zone: it.zone, st: it.st, p: mir({ x: it.x, y: it.y }) })),
        slots: s.slots.map((sl) => ({ zone: sl.zone, x: mx(sl.x), taken: sl.taken })),
        pan: mir({ x: s.pan.x, y: s.pan.y - PAN_H / 2 }),
        panPlaced: s.pan.placed,
        panSlot: mir(panSlot(s)),
        knobs: [0, 1, 2, 3].map((i) => ({ p: mir(knobPt(s, i)), a: s.knobs[i] })),
        held: s.held?.k ?? null,
      }),
    };
  }

  const stageIdx = s.stages.indexOf(s.stage === 'won' ? s.stages[s.stages.length - 1] : s.stage);
  const stars = Math.max(1, 3 - s.mistakes);
  const [lo, hi] = band(s);
  const lidVisible = s.lidY > -LID_RY - 20;
  const coalHeat = Math.min(1, 0.45 + 0.6 * (s.gas ? 0 : 0.1 + 0.9 * s.vent) * (s.lidOn ? 1 : 0.85));
  const pulse = 0.5 + 0.5 * Math.sin(t * 5);
  const ringAt = (p: Pt, key: string) => (
    <Circle key={key} cx={p.x} cy={p.y} r={14 + pulse * 7} fill="none" stroke="#FFFFFF" strokeWidth={3} opacity={0.75 - pulse * 0.4} />
  );

  // ----- guide rings (canonical) -----
  const rings: Pt[] = [];
  if (guides && phase === 'play' && !s.held) {
    if (s.stage === 'dump' && s.chim.left > 0) rings.push(chimPivot(s).x > g.binX0 - 10 && chimPivot(s).x < zA ? chimHandle(s) : { x: s.chim.x, y: s.chim.y - CHIM_H / 2 });
    if (s.stage === 'rake' && !s.rake.inside && s.rake.path.length === 0) rings.push(rakeGrip(s));
    if (s.stage === 'grate') {
      if (!s.grate.seated && s.grate.path.length === 0 && (!vr?.lowSlow || s.pan.placed)) rings.push({ x: CX, y: s.grate.y + 2 });
      if (vr?.lowSlow && !s.pan.placed && s.pan.path.length === 0) rings.push({ x: s.pan.x, y: s.pan.y - PAN_H / 2 });
      if (s.vent < 0.9) rings.push(ventKnob(s));
    }
    if (s.stage === 'lid' && s.lidDest === null) rings.push(Math.cos(s.theta) > 0.3 ? lidGrab(s) : topVentPt(s));
    if (s.stage === 'brush' && s.brush.path.length === 0 && s.dirt.every((d) => d > 0.99)) rings.push({ x: s.brush.x, y: s.brush.y - 8 });
    if (s.stage === 'light') {
      if (s.lidY >= SEAT_Y - 60) rings.push(lidGrab(s));
      else [0, 1].forEach((i) => knobLevel(s.knobs[i]) < 0.85 && rings.push(knobPt(s, i)));
    }
  }

  const preheatDone = s.lidMin >= preheatNeed(s);

  return (
    <GameRoot bg="#151B24">
      <HintBar
        title={`${stageIdx + 1} · ${TITLES[s.stage]}`}
        hint={hintFor(s)}
        step={stageIdx}
        total={s.stages.length}
        accent={ACCENT}
        right={
          phase === 'play' ? (
            <View style={styles.right}>
              <Pressable accessibilityRole="button" accessibilityLabel="Restart" onPress={restart} style={styles.reset} hitSlop={8}>
                <Text style={styles.resetText}>↺</Text>
              </Pressable>
            </View>
          ) : null
        }
      />
      <View style={styles.scene} {...bind}>
        {size.w > 0 && (
          <Svg width={size.w} height={size.h} viewBox={`0 0 ${VBW} ${VBH}`}>
            <G transform={mirror ? `translate(${VBW} 0) scale(-1 1)` : undefined}>
              {/* backdrop: fence + patio (oversized so letterboxing never shows) */}
              <Rect x={-800} y={-600} width={VBW + 1600} height={GROUND_Y + 600} fill="#1A212B" />
              {Array.from({ length: 30 }, (_, i) => (
                <Rect key={i} x={-600 + i * 52} y={-600} width={48} height={GROUND_Y + 560} fill="#1E2631" />
              ))}
              <Rect x={-800} y={GROUND_Y - 40} width={VBW + 1600} height={800} fill="#2A2420" />
              <Line x1={-800} y1={GROUND_Y - 40} x2={VBW + 800} y2={GROUND_Y - 40} stroke={OUT} strokeWidth={3} />
              {Array.from({ length: 24 }, (_, i) => (
                <Line key={i} x1={-560 + i * 70} y1={GROUND_Y - 40} x2={-600 + i * 70} y2={VBH + 200} stroke="#221D1A" strokeWidth={2} />
              ))}

              {/* wind streaks / snow */}
              {!!vr?.wind &&
                [0, 1, 2, 3, 4].map((i) => {
                  const x = ((t * 160 + i * 97) % 520) - 80;
                  const y = 40 + i * 44;
                  return <Path key={i} d={`M${x},${y} q20,-6 40,0 t40,0`} stroke="#9AA6B2" strokeWidth={2} fill="none" opacity={0.35} strokeLinecap="round" />;
                })}
              {vr?.ambient !== undefined && vr.ambient < 5 &&
                Array.from({ length: 14 }, (_, i) => {
                  const x = (i * 53 + Math.sin(t * 0.7 + i) * 10 + 400) % 380;
                  const y = (t * 22 + i * 61) % (GROUND_Y - 40);
                  return <Circle key={i} cx={x} cy={y} r={1.8} fill="#E8F0F8" opacity={0.6} />;
                })}

              {/* cinder block for the chimney */}
              {!s.gas && (
                <G>
                  <Rect x={BLOCK.x0} y={BLOCK.y0} width={BLOCK.x1 - BLOCK.x0} height={BLOCK.y1 - BLOCK.y0} rx={3} fill="#6B6F75" stroke={OUT} strokeWidth={3} />
                  <Rect x={BLOCK.x0 + 10} y={BLOCK.y0 + 10} width={24} height={20} rx={2} fill="#4A4E54" />
                  <Rect x={BLOCK.x0 + 48} y={BLOCK.y0 + 10} width={24} height={20} rx={2} fill="#4A4E54" />
                  <Rect x={BLOCK.x0 + 22} y={BLOCK.y1} width={40} height={GROUND_Y - 40 - BLOCK.y1} fill="#3E4248" stroke={OUT} strokeWidth={3} />
                </G>
              )}

              {s.gas ? <GasBody s={s} /> : <KettleBody s={s} />}

              {/* water pan in the bowl */}
              {vr?.lowSlow && s.pan.placed && s.held?.k !== 'pan' && s.pan.path.length === 0 && <Pan x={s.pan.x} y={s.pan.y} />}

              {/* coals */}
              {!s.gas &&
                s.coals
                  .filter((c) => c.st !== 'chim')
                  .sort((a, b) => b.y - a.y)
                  .map((c) => (
                    <G key={c.id}>
                      <Circle cx={c.x} cy={c.y} r={g.r * 1.02} fill="#5A5450" stroke={OUT} strokeWidth={1.6} />
                      <Circle cx={c.x + g.r * 0.1} cy={c.y + g.r * 0.12} r={g.r * 0.72} fill={coalFill(c.st === 'spill' ? 0.9 : coalHeat, c.ph, t)} />
                      <Circle cx={c.x - g.r * 0.35} cy={c.y - g.r * 0.38} r={g.r * 0.34} fill="#C9C3BC" opacity={0.55} />
                    </G>
                  ))}

              {/* heat shimmer over the hot side while the lid is off */}
              {!s.lidOn && coalsInBowl(s) + (s.gas ? 1 : 0) > 0 && s.stage !== 'dump' &&
                [0, 1, 2].map((i) => {
                  const ph = (t * 0.7 + i / 3) % 1;
                  const x = (s.gas ? CX - 80 : (g.binX0 + zA) / 2) - 30 + i * 30;
                  const y = SEAT_Y - 6 - ph * 60;
                  return <Path key={i} d={`M${x},${y} q6,-8 0,-16 t0,-16`} stroke="#FFB347" strokeWidth={2.5} fill="none" opacity={(1 - ph) * 0.45} strokeLinecap="round" />;
                })}

              {/* cooking grate */}
              {s.grate.on && <Grate s={s} />}

              {/* food on the grate */}
              {s.items
                .filter((it) => it.st === 'placed' || (it.st === 'glide' && it.slot >= 0))
                .map((it, i) => (
                  <FoodArt key={`p${i}`} id={it.id} x={it.x} y={it.y} s={it.scale} uid={`zf-p-${it.id}-${i}`} />
                ))}

              {/* lid */}
              {lidVisible && <Lid s={s} />}

              {/* airflow guide: in the bottom, up through the coals, across, out the top vent */}
              {guides && !s.gas && lidSeated(s) && (s.stage === 'lid' || s.stage === 'preheat') && (
                <Path
                  d={`M${CX - 6},${g.ventY + 10} L${(g.binX0 + zA) / 2},${g.floorY - 30} C${(g.binX0 + zA) / 2 - 10},${s.lidY - 95} ${topVentPt(s).x - 70},${s.lidY - 118} ${topVentPt(s).x},${topVentPt(s).y + 6}`}
                  stroke="#FFFFFF"
                  strokeWidth={3}
                  strokeDasharray="9 9"
                  strokeDashoffset={-((t * 40) % 18)}
                  fill="none"
                  opacity={0.6}
                  strokeLinecap="round"
                />
              )}

              {/* chimney */}
              {s.chim.on && s.chim.x > -70 && <Chimney s={s} />}

              {/* rake */}
              {s.rake.on && s.rake.x < 420 && <Rake s={s} />}

              {/* brush */}
              {s.brush.on && s.brush.x < 420 && <Brush s={s} />}

              {/* water pan (loose) */}
              {vr?.lowSlow && s.pan.on && !(s.pan.placed && s.held?.k !== 'pan' && s.pan.path.length === 0) && <Pan x={s.pan.x} y={s.pan.y} />}

              {/* tray */}
              {s.trayOff < 119 && (
                <G>
                  <Rect x={8} y={TRAY_Y + 12 + s.trayOff} width={VBW - 16} height={18} rx={6} fill="#8A5A34" stroke={OUT} strokeWidth={3} />
                  <Line x1={20} y1={TRAY_Y + 20 + s.trayOff} x2={VBW - 20} y2={TRAY_Y + 20 + s.trayOff} stroke="#6E4628" strokeWidth={2} />
                </G>
              )}
              {s.items
                .filter((it) => !(it.st === 'placed' || (it.st === 'glide' && it.slot >= 0)) && it.st !== 'held')
                .map((it) => (
                  <FoodArt key={`t${it.id}${it.home.x}`} id={it.id} x={it.x} y={it.y} s={it.scale} uid={`zf-t-${it.id}-${it.home.x}`} />
                ))}
              {s.held?.k === 'item' && (
                <G>
                  <Ellipse cx={s.items[s.held.i].x} cy={s.items[s.held.i].y + 16} rx={26} ry={6} fill={OUT} opacity={0.3} />
                  <FoodArt id={s.items[s.held.i].id} x={s.items[s.held.i].x} y={s.items[s.held.i].y - 4} s={s.items[s.held.i].scale * 1.08} uid="zf-held" />
                </G>
              )}

              {rings.map((p, i) => ringAt(p, `r${i}`))}
            </G>

            {/* ----- text overlay (never mirrored) ----- */}
            {guides && (s.stage === 'dump' || s.stage === 'rake') && !s.gas && (
              <G>
                <Line x1={mx(zA)} y1={g.floorY + 2} x2={mx(zA)} y2={SEAT_Y + 4} stroke="#FFFFFF" strokeWidth={2} strokeDasharray="5 6" opacity={0.5} />
                {zB !== zA && <Line x1={mx(zB)} y1={g.floorY + 2} x2={mx(zB)} y2={SEAT_Y + 4} stroke="#FFFFFF" strokeWidth={2} strokeDasharray="5 6" opacity={0.5} />}
                <ZoneLabels s={s} mx={mx} y={g.floorY + 22} />
              </G>
            )}
            {guides && s.stage === 'load' && <ZoneLabels s={s} mx={mx} y={GRATE_Y + 22} />}
            {!s.gas && (s.stage === 'grate' || s.stage === 'lid' || s.stage === 'preheat') && (
              <G>
                <SvgText x={mx(g.ventX0) + (mirror ? 10 : -10)} y={g.ventY + 4} fontSize={9} fontFamily={fonts.heavy} fill={colors.textDim} textAnchor={mirror ? 'start' : 'end'}>
                  SHUT
                </SvgText>
                <SvgText x={mx(g.ventX1) + (mirror ? -10 : 10)} y={g.ventY + 4} fontSize={9} fontFamily={fonts.heavy} fill={s.vent > 0.9 ? colors.green : colors.textDim} textAnchor={mirror ? 'end' : 'start'}>
                  OPEN
                </SvgText>
                <SvgText x={CX} y={g.ventY + 26} fontSize={9} fontFamily={fonts.heavy} fill={colors.textDim} textAnchor="middle">
                  {`BOTTOM VENT ${Math.round(s.vent * 100)}%`}
                </SvgText>
              </G>
            )}
            {s.gas && <KnobLabels s={s} mx={mx} />}
            {!!vr?.timeLimit && phase === 'play' && (
              <G>
                <Rect x={8} y={8} width={60} height={28} rx={10} fill={OUT} stroke={timeLeft <= 10 ? colors.red : '#3A424C'} strokeWidth={2} />
                <SvgText x={38} y={28} fontSize={16} fontFamily={fonts.brand} fill={timeLeft <= 10 ? colors.red : colors.text} textAnchor="middle">
                  {`${timeLeft}s`}
                </SvgText>
              </G>
            )}
            {lidVisible && s.lidY > 0 && <Dial s={s} guides={guides} preheatDone={preheatDone} lo={lo} hi={hi} cx={mx(CX + g.R * 0.41)} right={mirror} />}
            {s.stage === 'load' &&
              s.items.map((it, i) =>
                it.st === 'tray' ? (
                  <SvgText key={i} x={mx(it.home.x)} y={TRAY_Y + 46 + s.trayOff} fontSize={9} fontFamily={fonts.heavy} fill={colors.text} textAnchor="middle">
                    {FOOD_INFO[it.id].label}
                  </SvgText>
                ) : null,
              )}
          </Svg>
        )}
        <Toast toast={toast} />
      </View>

      {phase === 'brief' && (
        <BriefCard
          kicker={vr ? `FIRE ZONES · ${vr.tag.toUpperCase()}` : 'GRILL'}
          title={vr?.title ?? title}
          accent={ACCENT}
          visual={<ZonesDemo gas={!!vr?.gas} three={!!vr?.three} mirror={mirror} />}
          bullets={
            vr?.bullets
              ? [...vr.bullets, vr.gas ? 'Preheat lid down, then load by zone' : 'Lid down to preheat. Peeking costs heat'].slice(0, 3)
              : ['Dump the coals, rake them all to one side', 'Vents open, top vent over the cool side', 'Lid down 10 min, then load by zone']
          }
          cta="Fire it up"
          onStart={restart}
        />
      )}
      {phase === 'won' && (
        <ResultCard
          success
          title="Two zones, ready to cook"
          stars={stars}
          notes={
            s.mistakes === 0
              ? ['Clean setup, no mistakes.', 'Sear hot, finish cool, lid down for thick cuts.']
              : [`${s.mistakes} mistake${s.mistakes === 1 ? '' : 's'}:`, ...Array.from(new Set(mistakeLog.current)).slice(0, 3)]
          }
          visual={<ZonesDemo gas={!!vr?.gas} three={!!vr?.three} mirror={mirror} height={170} clipKey="r" />}
          onDone={() => onComplete({ stars, score: Math.round((stars / 3) * 100) })}
          onRetry={restart}
        />
      )}
      {phase === 'failed' && (
        <ResultCard
          success={false}
          title="Setup failed"
          stars={0}
          notes={[failText]}
          onDone={() => onComplete({ stars: 0, score: 0 })}
          onRetry={restart}
        />
      )}
    </GameRoot>
  );
}

// ---------------- art pieces (canonical coords) ----------------

function KettleBody({ s }: { s: Sim }) {
  const g = s.g;
  const bot = SEAT_Y + g.ry;
  const legTop = SEAT_Y + g.ry * 0.7;
  const fy = GROUND_Y - 40;
  const open = s.vent;
  return (
    <G>
      {/* legs + ash pan */}
      <Line x1={CX} y1={bot} x2={CX} y2={fy - 4} stroke="#14181D" strokeWidth={9} strokeLinecap="round" />
      <Line x1={CX - g.R * 0.55} y1={legTop} x2={CX - g.R * 0.82} y2={fy + 2} stroke={OUT} strokeWidth={11} strokeLinecap="round" />
      <Line x1={CX - g.R * 0.55} y1={legTop} x2={CX - g.R * 0.82} y2={fy + 2} stroke="#3A424C" strokeWidth={6} strokeLinecap="round" />
      <Line x1={CX + g.R * 0.55} y1={legTop} x2={CX + g.R * 0.82} y2={fy + 2} stroke={OUT} strokeWidth={11} strokeLinecap="round" />
      <Line x1={CX + g.R * 0.55} y1={legTop} x2={CX + g.R * 0.82} y2={fy + 2} stroke="#3A424C" strokeWidth={6} strokeLinecap="round" />
      <Circle cx={CX - g.R * 0.82} cy={fy + 4} r={10} fill="#3A424C" stroke={OUT} strokeWidth={3} />
      <Circle cx={CX + g.R * 0.82} cy={fy + 4} r={10} fill="#3A424C" stroke={OUT} strokeWidth={3} />
      <Ellipse cx={CX} cy={bot + 70} rx={g.R * 0.5} ry={8} fill="#2A2F37" stroke={OUT} strokeWidth={3} />

      {/* bowl shell + cut-away interior */}
      <Path d={`M${CX - g.R},${SEAT_Y} A${g.R},${g.ry} 0 0 0 ${CX + g.R},${SEAT_Y} Z`} fill={ENAMEL} stroke={OUT} strokeWidth={3.5} />
      <Path d={`M${CX - g.R + 8},${SEAT_Y} A${g.R - 8},${g.ry - 8} 0 0 0 ${CX + g.R - 8},${SEAT_Y} Z`} fill="#2B3139" />
      <Path d={`M${CX - g.half - 6},${g.floorY + 3} L${CX + g.half + 6},${g.floorY + 3}`} stroke="#14181D" strokeWidth={0} />
      {/* fire glow on the hot side */}
      {coalsInBowl(s) > 0 && (
        <Path
          d={`M${g.binX0},${g.floorY} L${zoneX(g)[0]},${g.floorY} L${zoneX(g)[0]},${SEAT_Y + 6} L${CX - g.R + 14},${SEAT_Y + 6} Z`}
          fill="#FF7A1A"
          opacity={0.05 + 0.12 * Math.min(1, fireLevel(s))}
        />
      )}
      {/* charcoal grate */}
      <Line x1={g.binX0 - 6} y1={g.floorY + 3} x2={g.binX0 + g.nb * g.bw + 6} y2={g.floorY + 3} stroke="#8A99A8" strokeWidth={3} strokeLinecap="round" />
      {Array.from({ length: g.nb + 1 }, (_, i) => (
        <Circle key={i} cx={g.binX0 + i * g.bw} cy={g.floorY + 3} r={2} fill="#5D6B78" />
      ))}
      {/* rim + side handles */}
      <Rect x={CX - g.R - 4} y={SEAT_Y - 3} width={g.R * 2 + 8} height={7} rx={3} fill="#3A424C" stroke={OUT} strokeWidth={2.5} />
      <Path d={`M${CX - g.R - 2},${SEAT_Y + 10} q-14,2 -14,14 q0,6 6,6`} stroke={OUT} strokeWidth={6} fill="none" strokeLinecap="round" />
      <Path d={`M${CX + g.R + 2},${SEAT_Y + 10} q14,2 14,14 q0,6 -6,6`} stroke={OUT} strokeWidth={6} fill="none" strokeLinecap="round" />
      {/* bottom vent: blades open with the lever */}
      <Ellipse cx={CX} cy={bot - 2} rx={30} ry={6} fill="#3A424C" stroke={OUT} strokeWidth={2.5} />
      {[-16, 0, 16].map((dx) => (
        <Rect key={dx} x={CX + dx - 1 - 5 * open} y={bot - 4} width={2 + 10 * open} height={4} rx={1} fill={open > 0.05 ? '#FF9A3C' : OUT} opacity={0.3 + 0.7 * open} />
      ))}
      <Line x1={g.ventX0} y1={g.ventY} x2={g.ventX1} y2={g.ventY} stroke={OUT} strokeWidth={6} strokeLinecap="round" />
      <Line x1={g.ventX0} y1={g.ventY} x2={g.ventX1} y2={g.ventY} stroke="#4A5562" strokeWidth={3} strokeLinecap="round" />
      <Line x1={CX} y1={bot} x2={ventKnob(s).x} y2={g.ventY} stroke="#8A99A8" strokeWidth={3} />
      <Circle cx={ventKnob(s).x} cy={g.ventY} r={9} fill={open > 0.9 ? colors.green : '#C9D3DC'} stroke={OUT} strokeWidth={2.5} />
    </G>
  );
}

function GasBody({ s }: { s: Sim }) {
  const g = s.g;
  const R = g.R;
  const bot = SEAT_Y + 104;
  const fy = GROUND_Y - 40;
  return (
    <G>
      {/* cart */}
      <Rect x={CX - R + 16} y={bot + 50} width={2 * R - 32} height={fy - bot - 54} rx={6} fill="#2A2F37" stroke={OUT} strokeWidth={3} />
      <Line x1={CX} y1={bot + 58} x2={CX} y2={fy - 10} stroke={OUT} strokeWidth={2.5} />
      <Circle cx={CX - 12} cy={bot + 100} r={3.5} fill="#8A99A8" />
      <Circle cx={CX + 12} cy={bot + 100} r={3.5} fill="#8A99A8" />
      <Circle cx={CX - R + 34} cy={fy + 2} r={10} fill="#3A424C" stroke={OUT} strokeWidth={3} />
      <Circle cx={CX + R - 34} cy={fy + 2} r={10} fill="#3A424C" stroke={OUT} strokeWidth={3} />
      {/* firebox */}
      <Path d={`M${CX - R},${SEAT_Y} L${CX + R},${SEAT_Y} L${CX + R - 22},${bot} L${CX - R + 22},${bot} Z`} fill={ENAMEL} stroke={OUT} strokeWidth={3.5} />
      <Path d={`M${CX - R + 8},${SEAT_Y + 4} L${CX + R - 8},${SEAT_Y + 4} L${CX + R - 26},${bot - 6} L${CX - R + 26},${bot - 6} Z`} fill="#2B3139" />
      {/* flavorizer bars */}
      {Array.from({ length: 7 }, (_, i) => {
        const x = CX - R + 40 + i * ((2 * R - 80) / 6);
        return <Path key={i} d={`M${x - 12},${SEAT_Y + 46} L${x},${SEAT_Y + 34} L${x + 12},${SEAT_Y + 46}`} stroke="#8A99A8" strokeWidth={3} fill="none" strokeLinejoin="round" />;
      })}
      {/* burners + flames */}
      {[0, 1, 2, 3].map((i) => {
        const x = burnerX(s, i);
        const lv = knobLevel(s.knobs[i]);
        const y = bot - 18;
        return (
          <G key={i}>
            {lv > 0 &&
              [-18, -9, 0, 9, 18].map((fx2, k) => {
                const h = 8 + lv * 18 + 3 * Math.sin(s.t * 11 + k * 1.7 + i);
                return (
                  <G key={fx2}>
                    <Path d={`M${x + fx2 - 4},${y} Q${x + fx2},${y - h * 1.2} ${x + fx2 + 4},${y} Z`} fill="#3A9EE8" opacity={0.9} />
                    {lv > 0.7 && <Path d={`M${x + fx2 - 2},${y - h * 0.5} Q${x + fx2},${y - h * 1.25} ${x + fx2 + 2},${y - h * 0.5} Z`} fill="#FFB347" opacity={0.8} />}
                  </G>
                );
              })}
            <Rect x={x - 26} y={y} width={52} height={7} rx={3.5} fill="#5D6B78" stroke={OUT} strokeWidth={2} />
            {s.ignite[i] > 0 && <Circle cx={x} cy={y - 10} r={10 + 50 * (s.ignite[i] > 1 ? 1 : 1 - s.ignite[i]) * (s.ignite[i] > 1 ? 1.6 : 0.4)} fill="#FFB347" opacity={Math.min(0.8, s.ignite[i] * 0.7)} />}
          </G>
        );
      })}
      {/* rim */}
      <Rect x={CX - R - 4} y={SEAT_Y - 3} width={R * 2 + 8} height={7} rx={3} fill="#3A424C" stroke={OUT} strokeWidth={2.5} />
      {/* control panel + knobs */}
      <Rect x={CX - R + 4} y={bot} width={2 * R - 8} height={52} rx={8} fill="#3A424C" stroke={OUT} strokeWidth={3} />
      {[0, 1, 2, 3].map((i) => {
        const p = knobPt(s, i);
        const a = (s.knobs[i] * Math.PI) / 180;
        const lit = s.knobs[i] >= 25;
        return (
          <G key={i}>
            <Circle cx={p.x} cy={p.y} r={18} fill={lit ? (gasHot(i) ? '#FF7A1A' : '#F0524F') : '#C9D3DC'} stroke={OUT} strokeWidth={3} />
            <Line x1={p.x} y1={p.y} x2={p.x + Math.sin(a) * 14} y2={p.y - Math.cos(a) * 14} stroke={OUT} strokeWidth={4} strokeLinecap="round" />
          </G>
        );
      })}
    </G>
  );
}

function KnobLabels({ s, mx }: { s: Sim; mx: (x: number) => number }) {
  return (
    <G>
      {[0, 1, 2, 3].map((i) => {
        const p = knobPt(s, i);
        const lv = knobLevel(s.knobs[i]);
        const txt = lv === 0 ? 'OFF' : lv >= 0.85 ? 'HIGH' : lv >= 0.55 ? 'MED' : 'LOW';
        return (
          <SvgText key={i} x={mx(p.x)} y={p.y + 32} fontSize={9} fontFamily={fonts.heavy} fill={lv === 0 ? colors.textDim : '#FFB347'} textAnchor="middle">
            {txt}
          </SvgText>
        );
      })}
    </G>
  );
}

function Grate({ s }: { s: Sim }) {
  const g = s.g;
  const w = g.gx1 - g.gx0;
  const x0 = s.grate.x - w / 2;
  const y = s.grate.y;
  const seated = s.grate.seated && s.grate.path.length === 0;
  const hot = seated && s.grateT > 120 ? Math.min(1, (s.grateT - 120) / 90) : 0;
  const rods = Math.round(w / 12);
  return (
    <G>
      {!seated && <Rect x={x0 - 8} y={y - 4} width={w + 16} height={12} rx={6} fill={OUT} opacity={0.2} />}
      <Rect x={x0} y={y} width={w} height={5} rx={2} fill="#8A99A8" stroke={OUT} strokeWidth={2} />
      {hot > 0 && <Rect x={x0} y={y} width={(s.gas ? CX : zoneX(g)[0]) - x0} height={5} fill="#FF7A1A" opacity={0.55 * hot} />}
      {Array.from({ length: rods + 1 }, (_, i) => (
        <Circle key={i} cx={x0 + (i * w) / rods} cy={y + 2.5} r={2.2} fill="#5D6B78" stroke={OUT} strokeWidth={1} />
      ))}
      <Path d={`M${x0 + 6},${y} q0,-10 10,-10 q10,0 10,10`} stroke={OUT} strokeWidth={3} fill="none" />
      <Path d={`M${x0 + w - 26},${y} q0,-10 10,-10 q10,0 10,10`} stroke={OUT} strokeWidth={3} fill="none" />
      {/* baked-on gunk */}
      {s.dirt.map((d, i) =>
        d > 0.02 ? (
          <G key={i} opacity={Math.min(1, d * 1.4)}>
            <Ellipse cx={s.dirtX[i] - (s.grate.x - CX) * 0} cy={y - 1} rx={6 + 6 * d} ry={2.5 + 2.5 * d} fill="#2A1A10" stroke={OUT} strokeWidth={1} />
            <Circle cx={s.dirtX[i] + 4} cy={y - 3} r={1.6 + d} fill="#4A2E1A" />
          </G>
        ) : null,
      )}
    </G>
  );
}

function Lid({ s }: { s: Sim }) {
  const g = s.g;
  const y = s.lidY;
  const R = g.R;
  const vp = topVentPt(s);
  const rot = 90 - (s.theta * 180) / Math.PI;
  return (
    <G>
      <Path d={`M${CX - R},${y} A${R},${LID_RY} 0 0 1 ${CX + R},${y} Z`} fill={STEEL} stroke={OUT} strokeWidth={3.5} />
      <Path d={`M${CX - R * 0.72},${y - LID_RY * 0.55} A${R * 0.8},${LID_RY * 0.8} 0 0 1 ${CX - R * 0.1},${y - LID_RY * 0.93}`} stroke="#4A5562" strokeWidth={4} fill="none" strokeLinecap="round" />
      <Rect x={CX - R - 4} y={y - 5} width={R * 2 + 8} height={9} rx={4} fill="#3A424C" stroke={OUT} strokeWidth={2.5} />
      {/* handle */}
      <Rect x={CX - 86} y={y - 22} width={56} height={10} rx={5} fill="#B0302E" stroke={OUT} strokeWidth={2.5} />
      {/* top vent (charcoal) + smoke when the lid is down */}
      {!s.gas && (
        <G>
          <G transform={`translate(${vp.x} ${vp.y}) rotate(${rot})`}>
            <Rect x={-16} y={-7} width={32} height={10} rx={4} fill="#8A99A8" stroke={OUT} strokeWidth={2.5} />
            {[-8, 0, 8].map((dx) => (
              <Rect key={dx} x={dx - 2} y={-5} width={4} height={6} rx={1} fill={OUT} />
            ))}
          </G>
          {lidSeated(s) &&
            [0, 1, 2].map((i) => {
              const ph = (s.t * 0.5 + i / 3) % 1;
              const drift = (s.v?.wind ?? 0) * 40 * ph;
              return <Circle key={i} cx={vp.x + Math.sin(s.t * 1.3 + i) * 4 + drift + ph * 10} cy={vp.y - 10 - ph * 46} r={5 + ph * 9} fill="#C9D3DC" opacity={(1 - ph) * 0.3} />;
            })}
        </G>
      )}
    </G>
  );
}

function Dial({ s, guides, preheatDone, lo, hi, cx, right }: { s: Sim; guides: boolean; preheatDone: boolean; lo: number; hi: number; cx: number; right: boolean }) {
  const cy = s.lidY - 50;
  const r = 24;
  const ang = (T: number) => -2.2 + (Math.max(0, Math.min(350, T)) / 350) * 4.4;
  const pt = (a: number, rr: number) => ({ x: cx + Math.sin(a) * rr, y: cy - Math.cos(a) * rr });
  const a0 = pt(ang(lo), r - 4);
  const a1 = pt(ang(hi), r - 4);
  const needle = pt(ang(s.T), r - 6);
  const inBand = s.T >= lo && s.T <= hi;
  const showClock = s.stage === 'preheat';
  return (
    <G>
      <Circle cx={cx} cy={cy} r={r + 3} fill="#C9D3DC" stroke={OUT} strokeWidth={3} />
      <Circle cx={cx} cy={cy} r={r - 1} fill="#F2EEE8" />
      {guides && <Path d={`M${a0.x},${a0.y} A${r - 4},${r - 4} 0 0 1 ${a1.x},${a1.y}`} stroke={colors.green} strokeWidth={6} fill="none" />}
      <Line x1={cx} y1={cy} x2={needle.x} y2={needle.y} stroke={colors.red} strokeWidth={3} strokeLinecap="round" />
      <Circle cx={cx} cy={cy} r={3} fill={OUT} />
      <Rect x={cx - 26} y={cy + r + 6} width={52} height={17} rx={8} fill={OUT} stroke={inBand ? colors.green : '#3A424C'} strokeWidth={2} />
      <SvgText x={cx} y={cy + r + 19} fontSize={12} fontFamily={fonts.heavy} fill={inBand ? colors.green : '#F2EEE8'} textAnchor="middle">
        {`${Math.round(s.T)}°`}
      </SvgText>
      {showClock && (
        <G>
          <Rect x={right ? cx + 36 : cx - 98} y={cy - 12} width={62} height={24} rx={8} fill={OUT} stroke={preheatDone ? colors.green : '#3A424C'} strokeWidth={2} />
          <SvgText x={right ? cx + 67 : cx - 67} y={cy + 4} fontSize={11} fontFamily={fonts.heavy} fill={preheatDone ? colors.green : '#F2EEE8'} textAnchor="middle">
            {`${Math.min(preheatNeed(s), Math.floor(s.lidMin))}/${preheatNeed(s)} min`}
          </SvgText>
        </G>
      )}
    </G>
  );
}

function ZoneLabels({ s, mx, y }: { s: Sim; mx: (x: number) => number; y: number }) {
  const g = s.g;
  const [a, b] = zoneX(g);
  const left = g.gx0;
  const right = g.gx1;
  const lab = (x: number, text: string, fill: string) => (
    <SvgText key={text} x={mx(x)} y={y} fontSize={11} fontFamily={fonts.heavy} fill={fill} textAnchor="middle" opacity={0.9}>
      {text}
    </SvgText>
  );
  return (
    <G>
      {lab((left + a) / 2 + 8, 'HOT', '#FFB347')}
      {b > a && lab((a + b) / 2, 'MED', colors.gold)}
      {lab((b + right) / 2 - 8, 'COOL', '#7FB8E8')}
    </G>
  );
}

function Chimney({ s }: { s: Sim }) {
  const P = chimPivot(s);
  const deg = (-s.chim.ang * 180) / Math.PI;
  const fill = s.chim.left / s.g.coals;
  const t = s.t;
  return (
    <G>
      {s.chim.left > 0 && s.chim.ang < 0.4 &&
        [0, 1].map((i) => {
          const ph = (t * 0.6 + i / 2) % 1;
          return <Circle key={i} cx={s.chim.x + Math.sin(t + i) * 5} cy={s.chim.y - CHIM_H - 10 - ph * 50} r={6 + ph * 10} fill="#C9D3DC" opacity={(1 - ph) * 0.25} />;
        })}
      <G transform={`translate(${P.x} ${P.y}) rotate(${deg})`}>
        {/* flames at the mouth */}
        {s.chim.left > 0 &&
          [8, 20, 32, 44].map((x, i) => {
            const h = 8 + 10 * fill + 4 * Math.sin(t * 9 + i * 2);
            return <Path key={x} d={`M${x - 6},2 Q${x},${-h} ${x + 6},2 Z`} fill={i % 2 ? '#FFC93C' : '#FF7A1A'} opacity={0.9} />;
          })}
        <Rect x={0} y={0} width={CHIM_W} height={CHIM_H} rx={4} fill="#8A99A8" stroke={OUT} strokeWidth={3} />
        {s.chim.left > 0 && <Rect x={3} y={2} width={CHIM_W - 6} height={8} rx={3} fill="#FF7A1A" />}
        {[0, 1, 2].map((r) =>
          [0, 1, 2].map((c) => (
            <Circle key={`${r}${c}`} cx={12 + c * 15} cy={CHIM_H - 28 + r * 9} r={2.6} fill={s.chim.left > 0 ? '#FF9A3C' : OUT} stroke={OUT} strokeWidth={1} />
          )),
        )}
        <Line x1={0} y1={CHIM_H * 0.62} x2={CHIM_W} y2={CHIM_H * 0.62} stroke="#5D6B78" strokeWidth={2} />
        {/* handle */}
        <Path d={`M${CHIM_W},${CHIM_H * 0.24} L${CHIM_W + 10},${CHIM_H * 0.24} L${CHIM_W + 10},${CHIM_H * 0.6} L${CHIM_W},${CHIM_H * 0.6}`} stroke={OUT} strokeWidth={3} fill="none" />
        <Rect x={CHIM_W + 8} y={CHIM_H * 0.2} width={16} height={CHIM_H * 0.44} rx={6} fill="#B48A5A" stroke={OUT} strokeWidth={2.5} />
      </G>
    </G>
  );
}

function Rake({ s }: { s: Sim }) {
  const top = rakeTop(s);
  const x = s.rake.x;
  const y = s.rake.y;
  return (
    <G>
      <Line x1={x} y1={y - BLADE_H + 4} x2={top.x} y2={top.y} stroke={OUT} strokeWidth={9} strokeLinecap="round" />
      <Line x1={x} y1={y - BLADE_H + 4} x2={top.x} y2={top.y} stroke="#B48A5A" strokeWidth={5} strokeLinecap="round" />
      <Rect x={x - 4} y={y - BLADE_H} width={8} height={BLADE_H} rx={2} fill="#8A99A8" stroke={OUT} strokeWidth={2.5} />
      <Rect x={top.x - 5} y={top.y - 4} width={10} height={16} rx={4} fill={OUT} transform={`rotate(22 ${top.x} ${top.y})`} />
    </G>
  );
}

function Brush({ s }: { s: Sim }) {
  const x = s.brush.x;
  const y = s.brush.y;
  const gp = brushGrip(s);
  return (
    <G>
      <Line x1={x + 12} y1={y - 14} x2={gp.x} y2={gp.y} stroke={OUT} strokeWidth={9} strokeLinecap="round" />
      <Line x1={x + 12} y1={y - 14} x2={gp.x} y2={gp.y} stroke="#B48A5A" strokeWidth={5} strokeLinecap="round" />
      <Rect x={x - BRUSH_W / 2} y={y - 16} width={BRUSH_W} height={10} rx={3} fill="#8A5A34" stroke={OUT} strokeWidth={2.5} />
      {Array.from({ length: 9 }, (_, i) => (
        <Line key={i} x1={x - BRUSH_W / 2 + 4 + i * ((BRUSH_W - 8) / 8)} y1={y - 6} x2={x - BRUSH_W / 2 + 4 + i * ((BRUSH_W - 8) / 8)} y2={y} stroke="#C9D3DC" strokeWidth={2} />
      ))}
    </G>
  );
}

function Pan({ x, y }: { x: number; y: number }) {
  return (
    <G>
      <Path d={`M${x - PAN_W / 2},${y - PAN_H} L${x + PAN_W / 2},${y - PAN_H} L${x + PAN_W / 2 - 6},${y} L${x - PAN_W / 2 + 6},${y} Z`} fill="#C9D3DC" stroke={OUT} strokeWidth={2.5} strokeLinejoin="round" />
      <Rect x={x - PAN_W / 2 + 4} y={y - PAN_H + 3} width={PAN_W - 8} height={5} rx={2} fill="#3A9EE8" />
    </G>
  );
}

const styles = StyleSheet.create({
  scene: { flex: 1, minHeight: 0, width: '100%', position: 'relative' },
  right: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  reset: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.surfaceHi, borderWidth: 2, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  resetText: { fontFamily: fonts.black, fontSize: 22, color: colors.text, marginTop: -2 },
});
