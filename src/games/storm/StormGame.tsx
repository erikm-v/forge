import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { G, Rect } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import { fx, play, preloadSfx } from '@/src/audio/sfx';
import { BriefCard, GameRoot, HintBar, ResultCard, Toast, useToast } from '../shared/GameShell';
import { useGameLoop, useSceneDrag, type Pt } from '../shared/scene';
import { findVariant } from '../variants';
import type { GameResult } from '../types';
import { BASE_OPTS, stormVariants } from './variants';
import * as S from './stormSim';
import {
  Bandana,
  Bolt,
  CampBg,
  CareIcon,
  Chip,
  Doll,
  DOLL,
  FilterKit,
  GearIcon,
  Ghost,
  HikerArt,
  Meter,
  OUT,
  Partner,
  PotArt,
  Ruler,
  SIGN_SPOTS,
  Sky,
  SourceArt,
  StormCloud,
  StoveArt,
  TerrainArt,
  Txt,
} from './art';
import { StormDemo } from './StormDemo';

type Props = { variant?: string; title: string; instruction: string; onComplete: (r: GameResult) => void };

const CHIP_Y = 572;
const TILE = (i: number) => ({ x: 44 + (i % 5) * 78, y: 506 + Math.floor(i / 5) * 66 });
const SLOTS: S.Slot[] = ['hat', 'shell', 'mid', 'base', 'hands'];
const SLOT_ROW = (i: number) => ({ x: 272, y: 162 + i * 46 });
const mmss = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;

type Drag =
  | { kind: 'hiker'; i: number; x0: number; moved: number }
  | { kind: 'marker' }
  | { kind: 'pot' }
  | { kind: 'bandana' }
  | { kind: 'pump' }
  | { kind: 'tab' }
  | { kind: 'gear'; id: S.GearId }
  | { kind: 'care'; id: S.CareId }
  | null;

export function StormGame({ variant, title, instruction, onComplete }: Props) {
  const vr = findVariant(stormVariants, variant);
  const opts: S.Opts = { ...BASE_OPTS, ...vr?.opts };
  const sim = useRef<S.Sim>(S.freshSim(opts));
  const [phase, setPhase] = useState<'brief' | 'play' | 'won' | 'failed'>('brief');
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const [failText, setFailText] = useState('');
  const { toast, show } = useToast();
  const drag = useRef<Drag>(null);
  const hover = useRef<Pt>({ x: 0, y: 0 });

  useEffect(() => {
    preloadSfx(['pickup', 'drop', 'tap', 'correct', 'wrong', 'thud', 'whoosh', 'beep', 'step', 'clunk', 'spark', 'win', 'fail']);
  }, []);

  const fail = (text: string) => {
    if (phaseRef.current !== 'play') return;
    phaseRef.current = 'failed';
    setFailText(text);
    setPhase('failed');
  };

  const drain = () => {
    const s = sim.current;
    const evs = s.ev;
    s.ev = [];
    for (const e of evs) {
      if (e.type === 'sfx') play(e.name, e.vol ?? 1);
      else if (e.type === 'thunder') {
        play('thud', e.big ? 1 : 0.5);
        if (e.big) play('snap', 0.6);
      } else if (e.type === 'mistake') {
        s.mistakes++;
        if (s.mistakes > (opts.maxMistakes ?? 6)) {
          fail(`${e.text}. Too many mistakes for the trip.`);
          return;
        }
        fx.bad();
        show(e.text, 'bad', 2400);
      } else if (e.type === 'fail') {
        fail(e.text);
        return;
      } else if (e.type === 'info') show(e.text, 'info', 2400);
      else if (e.type === 'good') show(e.text, 'good', 1900);
      else if (e.type === 'phase') fx.step();
      else if (e.type === 'won' && phaseRef.current === 'play') {
        phaseRef.current = 'won';
        setPhase('won');
      }
    }
  };

  const ph = () => S.curPhase(sim.current);

  const onDown = (p: Pt): boolean => {
    const s = sim.current;
    hover.current = p;
    if (s.between > 0) return false;
    const P = ph();
    if (P === 'lightning') {
      const L = s.L;
      if (L.logging && Math.abs(p.y - S.RULER.y) < 40 && p.x > S.RULER.x0 - 24 && p.x < S.RULER.x1 + 24) {
        drag.current = { kind: 'marker' };
        L.marker = Math.round(S.rulerV(opts, p.x) * 2) / 2;
        return true;
      }
      if (L.passed && Math.abs(p.x - 200) < 90 && Math.abs(p.y - CHIP_Y) < 26) {
        S.resume(L, s.ev);
        drain();
        return false;
      }
      const i = S.hikerAt(L, p);
      if (i >= 0) {
        drag.current = { kind: 'hiker', i, x0: p.x, moved: 0 };
        L.held = i;
        L.ghost = L.hikers[i].x;
        play('pickup', 0.5);
        return true;
      }
      return false;
    }
    if (P === 'water') {
      const W = s.W;
      if ((W.step === 'collect' || W.step === 'stove') && S.potHit(W, p)) {
        drag.current = { kind: 'pot' };
        W.pot.held = true;
        play('pickup', 0.6);
        return true;
      }
      if (W.step === 'prefilter' && Math.abs(p.x - W.bandana.x) < 30 && Math.abs(p.y - W.bandana.y) < 26) {
        drag.current = { kind: 'bandana' };
        W.bandana.held = true;
        return true;
      }
      if (W.step === 'pump' && Math.abs(p.x - S.PUMP.x) < 40 && p.y > S.PUMP.y - 24 && p.y < S.PUMP.y + S.PUMP.travel + 24) {
        drag.current = { kind: 'pump' };
        return true;
      }
      if (W.step === 'tab' && Math.abs(p.x - W.tab.x) < 26 && Math.abs(p.y - W.tab.y) < 20) {
        drag.current = { kind: 'tab' };
        W.tab.held = true;
        return true;
      }
      // chips
      if (Math.abs(p.y - CHIP_Y) < 26) {
        const chips = waterChips();
        for (const c of chips) if (Math.abs(p.x - c.x) < c.w / 2) {
          c.act();
          drain();
          return false;
        }
      }
      if (W.step === 'light' && Math.abs(p.x - S.STOVE.x) < 46 && Math.abs(p.y - S.STOVE.y) < 34) {
        S.lightStove(W, s.ev);
        drain();
      }
      return false;
    }
    // cold
    const C = s.C;
    if (C.stage === 'dress') {
      for (let i = 0; i < S.TRAY.length; i++) {
        const tl = TILE(i);
        if (Math.abs(p.x - tl.x) < 36 && Math.abs(p.y - tl.y) < 30) {
          drag.current = { kind: 'gear', id: S.TRAY[i] };
          C.held = { id: S.TRAY[i], x: p.x, y: p.y, from: 'tray' };
          play('pickup', 0.5);
          return true;
        }
      }
      for (let i = 0; i < SLOTS.length; i++) {
        const r = SLOT_ROW(i);
        if (Math.abs(p.x - r.x) < 50 && Math.abs(p.y - r.y) < 20 && C.worn[SLOTS[i]]) {
          S.strip(C, SLOTS[i]);
          play('tap', 0.6);
          return false;
        }
      }
      return false;
    }
    if (C.stage === 'signs') {
      for (const k of Object.keys(SIGN_SPOTS) as (keyof typeof SIGN_SPOTS)[]) {
        const sp = SIGN_SPOTS[k];
        if (Math.hypot(p.x - sp.x, p.y - sp.y) < sp.r) {
          S.tapSign(C, k, s.ev);
          drain();
          return false;
        }
      }
      return false;
    }
    if (C.stage === 'care') {
      for (let i = 0; i < S.CARE.length; i++) {
        const tl = TILE(i);
        if (Math.abs(p.x - tl.x) < 36 && Math.abs(p.y - tl.y) < 30 && !C.care[S.CARE[i].id]) {
          drag.current = { kind: 'care', id: S.CARE[i].id };
          C.held = { id: S.CARE[i].id, x: p.x, y: p.y, from: 'tray' };
          return true;
        }
      }
    }
    return false;
  };

  const onMove = (p: Pt) => {
    const s = sim.current;
    const d = drag.current;
    hover.current = p;
    if (!d) return;
    if (d.kind === 'marker') s.L.marker = Math.round(S.rulerV(opts, p.x) * 2) / 2;
    else if (d.kind === 'hiker') {
      d.moved = Math.max(d.moved, Math.abs(p.x - d.x0));
      s.L.ghost = Math.max(S.X_MIN, Math.min(S.X_MAX, p.x));
    } else if (d.kind === 'pot') {
      s.W.pot.x = p.x;
      s.W.pot.y = p.y;
    } else if (d.kind === 'bandana') {
      s.W.bandana.x = p.x;
      s.W.bandana.y = p.y;
    } else if (d.kind === 'pump') S.pumpMove(s.W, (p.y - S.PUMP.y) / S.PUMP.travel);
    else if (d.kind === 'tab') {
      s.W.tab.x = p.x;
      s.W.tab.y = p.y;
    } else if ((d.kind === 'gear' || d.kind === 'care') && s.C.held) {
      s.C.held.x = p.x;
      s.C.held.y = p.y;
    }
  };

  const onUp = () => {
    const s = sim.current;
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (d.kind === 'marker') S.logDistance(s.L, opts, s.ev);
    else if (d.kind === 'hiker') {
      const h = s.L.hikers[d.i];
      if (d.moved < 8) {
        if (Math.abs(h.x - h.tx) < 1 && !h.inCar) {
          h.crouch = !h.crouch;
          play('tap', 0.6);
        }
      } else {
        h.tx = s.L.ghost;
        play('drop', 0.5);
      }
      s.L.held = -1;
      s.L.ghost = -1;
    } else if (d.kind === 'pot') S.dropPot(s.W, opts, s.ev);
    else if (d.kind === 'bandana') S.dropBandana(s.W, s.ev);
    else if (d.kind === 'tab') S.dropTab(s.W, s.ev);
    else if (d.kind === 'gear' && s.C.held) {
      const { x, y } = s.C.held;
      if (x > DOLL.x - 80 && x < DOLL.x + 80 && y > DOLL.y - 10 && y < DOLL.y + 270) S.wear(s.C, d.id, s.ev);
      s.C.held = null;
    } else if (d.kind === 'care' && s.C.held) {
      const { x, y } = s.C.held;
      if (x > 40 && x < 320 && y > 180 && y < 430) S.giveCare(s.C, d.id, s.ev);
      s.C.held = null;
    }
    drain();
  };

  const waterChips = () => {
    const s = sim.current;
    const W = s.W;
    const out: { x: number; w: number; label: string; color: string; act: () => void; pulse?: boolean; dim?: boolean }[] = [];
    if (W.step === 'light') out.push({ x: 200, w: 160, label: 'LIGHT STOVE', color: colors.orange, act: () => S.lightStove(W, s.ev), pulse: true });
    if (W.step === 'boil' || W.step === 'off') {
      out.push({ x: 108, w: 168, label: W.timer === null ? 'START TIMER' : `BOIL ${mmss(W.timer)}`, color: W.timer === null ? colors.gold : '#2E3944', act: () => S.startTimer(W, opts, s.ev), dim: W.timer !== null });
      out.push({ x: 296, w: 168, label: 'FLAME OFF', color: colors.blue, act: () => S.flameOff(W, opts, s.ev) });
    }
    if (W.step === 'wait') out.push({ x: 200, w: 160, label: 'DRINK', color: colors.green, act: () => S.drink(W, s.ev), pulse: W.waitT >= S.TAB_WAIT });
    return out;
  };

  const info = (p: Pt): string | null => {
    const s = sim.current;
    const P = ph();
    if (P === 'lightning') {
      if (Math.abs(p.y - S.RULER.y) < 30) return 'flash-to-bang';
      const z = S.zoneAt(s.L.tr, p.x);
      const gy = S.groundY(s.L.tr, p.x);
      if (p.y > gy - 100 && p.y < gy + 30 && !opts.night) return `storm-${z.kind}`;
    }
    if (P === 'water') {
      if (Math.abs(p.y - S.STOVE.y) < 30 && Math.abs(p.x - S.STOVE.x) < 40) return 'rolling-boil';
    }
    if (P === 'cold' && s.C.stage === 'dress') {
      for (let i = 0; i < S.TRAY.length; i++) {
        const tl = TILE(i);
        if (Math.abs(p.x - tl.x) < 36 && Math.abs(p.y - tl.y) < 30) return `gear-${S.TRAY[i]}`;
      }
    }
    return null;
  };

  const { bind, size } = useSceneDrag(S.VBW, S.VBH, { info, onDown, onMove, onUp }, phase === 'play');

  useGameLoop((dt) => {
    if (phaseRef.current !== 'play') return;
    S.tickSim(sim.current, dt);
    drain();
  }, phase === 'play');

  const restart = () => {
    sim.current = S.freshSim(opts);
    drag.current = null;
    phaseRef.current = 'play';
    setPhase('play');
  };

  const s = sim.current;
  if (__DEV__ || (globalThis as { __forgeTest?: boolean }).__forgeTest) {
    (globalThis as { __forgeStorm?: unknown }).__forgeStorm = { sim: s, S, TILE, SLOT_ROW, CHIP_Y, DOLL };
  }
  const P = S.curPhase(s);
  const t = s.rt;
  const pulse = 0.5 + 0.5 * Math.sin(t * 5);
  const fs = S.finalScore(s);

  // ---------------------------------------------------------------- hint text
  let hintTitle = '';
  let hint = '';
  if (P === 'lightning') {
    const L = s.L;
    hintTitle = 'Lightning';
    hint = L.logging
      ? `Drag ▼ to the distance: seconds ÷ ${opts.units === 'mi' ? '5 = miles' : '3 = km'}`
      : L.passed
        ? 'Wait 30 min after the last thunder, then RESUME'
        : L.flashes.some((f) => f.heard)
          ? 'Drag hikers to safer ground. Spread out. Tap = crouch'
          : 'Watch the sky. Count flash to bang';
  } else if (P === 'water') {
    const W = s.W;
    hintTitle = 'Safe water';
    const H: Record<string, string> = {
      collect: 'Drag the pot to the best water source',
      stove: 'Put the pot on the stove',
      light: 'Light the stove',
      boil: W.timer === null ? 'START TIMER at a rolling boil' : 'Hold the boil, then FLAME OFF',
      off: `Boil ${S.needBoil(opts.elev) / 60} min here, then FLAME OFF`,
      prefilter: 'Strain it: drag the bandana over the pot',
      pump: 'Pump the handle down and up',
      tab: 'Drop a tablet in the clean bottle',
      wait: 'Wait the label time, then DRINK',
      done: 'Done',
    };
    hint = H[W.step];
  } else {
    const C = s.C;
    hintTitle = C.stage === 'dress' ? 'Layer up' : 'Hypothermia';
    hint = C.stage === 'dress' ? 'Drag layers on. Tap a worn layer to take it off' : C.stage === 'signs' ? 'Tap each warning sign on your partner' : 'Drag the right care onto them. Shelter first';
  }

  // ---------------------------------------------------------------- scenes
  const lightningScene = () => {
    const L = s.L;
    const d = S.stormD(opts, L.t);
    const free = L.hikers.filter((h) => !h.inCar);
    const lastF = L.flashes[L.flashes.length - 1];
    const stopped = (h: S.Hiker) => Math.abs(h.x - h.tx) < 1;
    const inCar = L.hikers.filter((h) => h.inCar).length;
    return (
      <G>
        <Sky night={opts.night} flash={L.flashFx} t={t} />
        <StormCloud d={d} t={t} night={opts.night} />
        <G transform={`translate(${L.shake * Math.sin(t * 60) * 3} 0)`}>
          {L.bolt && <Bolt {...L.bolt} />}
          <TerrainArt tr={L.tr} night={opts.night && L.flashFx < 0.3} labels={!opts.night || L.flashFx > 0.3} t={t} />
          {inCar > 0 && L.tr.car !== undefined && (
            <Txt x={L.tr.car} y={S.groundY(L.tr, L.tr.car) - 44} s={12} c={colors.green}>
              {`${inCar} in car`}
            </Txt>
          )}
          {L.hikers.map((h, i) => {
            const bunched = !h.inCar && free.some((o) => o !== h && Math.abs(o.x - h.x) < S.SPACING);
            return <HikerArt key={i} h={h} tr={L.tr} t={t} held={L.held === i} ring={stopped(h) && L.flashes.some((f) => f.heard)} bunched={bunched} />;
          })}
          {L.ghost >= 0 && <Ghost x={L.ghost} tr={L.tr} />}
          {opts.night && <Rect x={-800} y={-800} width={2000} height={2000} fill="#05070A" opacity={Math.max(0, 0.45 - L.flashFx * 0.6)} />}
        </G>
        {/* HUD */}
        <Rect x={8} y={8} width={186} height={84} rx={14} fill="#0E1317" stroke={L.count && !L.count.done ? colors.gold : '#2E3944'} strokeWidth={3} />
        <Txt x={20} y={28} s={11} c={colors.textDim} a="start">
          FLASH → BANG
        </Txt>
        <Txt x={101} y={66} s={30} c={L.count && !L.count.done ? colors.gold : '#FFFFFF'}>
          {L.count ? `${Math.floor(L.count.shown)} s` : '– s'}
        </Txt>
        <Txt x={101} y={84} s={11} c={colors.textDim}>
          {lastF && lastF.logged && L.count?.done ? `≈ ${S.distIn(opts, lastF.d).toFixed(1)} ${opts.units}` : L.count && !L.count.done ? 'counting…' : ''}
        </Txt>
        <Rect x={202} y={8} width={190} height={84} rx={14} fill="#0E1317" stroke="#2E3944" strokeWidth={3} />
        <Txt x={214} y={28} s={11} c={colors.textDim} a="start">
          STORM
        </Txt>
        <Txt x={297} y={58} s={17} c={L.passed ? colors.green : L.over ? colors.red : colors.gold}>
          {L.passed ? 'MOVING OFF' : L.over ? 'OVERHEAD' : L.flashes.length ? 'COMING' : 'BUILDING'}
        </Txt>
        <Txt x={297} y={82} s={12} c={colors.textDim}>
          {L.lastThunder > 0 ? `last thunder ${Math.floor((L.t - L.lastThunder) / 60)} min ago` : 'no thunder yet'}
        </Txt>
        <Ruler max={S.rulerMax(opts)} unit={opts.units} marker={L.marker} active={!!L.logging} pulse={pulse} />
        {L.passed ? (
          <Chip x={200} y={CHIP_Y} w={180} label="RESUME HIKE" color={colors.green} pulse={(L.t - L.lastThunder) / 60 >= 30 ? pulse : 0} />
        ) : (
          <Txt x={200} y={CHIP_Y + 4} s={12} c={colors.textDim}>
            {L.flashes.some((f) => f.heard) ? 'Low, dense forest or a car. Never the tallest thing.' : ''}
          </Txt>
        )}
      </G>
    );
  };

  const waterScene = () => {
    const W = s.W;
    const stage = S.boilStage(W, opts);
    const filter = opts.water === 'filter';
    return (
      <G>
        <CampBg elev={opts.elev} />
        {W.sources.map((src) => (
          <G key={src.id}>
            <SourceArt x0={src.x0} x1={src.x1} y={src.y} kind={src.id} t={t} />
            <Txt x={(src.x0 + src.x1) / 2} y={src.y + 52} s={11} c="#F2E2C8">
              {src.label}
            </Txt>
          </G>
        ))}
        {!filter && <StoveArt lit={W.lit} t={t} active={W.step === 'stove' && W.pot.held} />}
        {filter && <FilterKit pumpY={W.pumpY} pump={W.pump} step={W.step} tab={W.tab} t={t} waitT={W.waitT} />}
        {filter && W.step === 'prefilter' && <Bandana x={W.bandana.x} y={W.bandana.y} />}
        <PotArt x={W.pot.x} y={W.pot.y} full={W.pot.full} stage={W.lit ? stage : 0} dirty={W.pot.dirty} t={t} held={W.pot.held} />
        {/* boil panel */}
        {!filter && (
          <G>
            <Rect x={8} y={18} width={200} height={70} rx={14} fill="#0E1317" stroke={W.timer !== null ? colors.gold : '#2E3944'} strokeWidth={3} />
            <Txt x={20} y={38} s={11} c={colors.textDim} a="start">
              {['STILL', 'TINY BUBBLES', 'SIMMER', 'ROLLING BOIL'][W.lit ? stage : 0]}
            </Txt>
            <Txt x={108} y={74} s={26} c={W.timer !== null ? colors.gold : '#FFFFFF'}>
              {W.timer !== null ? `${mmss(W.timer)} / ${mmss(S.needBoil(opts.elev))}` : `${Math.round(W.temp)}°C`}
            </Txt>
          </G>
        )}
        {waterChips().map((c) => (
          <Chip key={c.label} x={c.x} y={CHIP_Y} w={c.w} label={c.label} color={c.color} pulse={c.pulse ? pulse : 0} dim={c.dim} />
        ))}
      </G>
    );
  };

  const coldScene = () => {
    const C = s.C;
    const segs = S.SEGS[opts.cold];
    const seg = segs[Math.min(C.seg, segs.length - 1)];
    const held = C.held;
    return (
      <G>
        <Rect x={-800} y={-800} width={2000} height={2000} fill={seg.rain ? '#3E4A56' : '#56697A'} />
        <Rect x={-800} y={440} width={2000} height={800} fill="#3E5238" />
        {seg.rain &&
          C.stage === 'dress' &&
          Array.from({ length: 30 }, (_, i) => {
            const ph = (t * 1.6 + i * 0.173) % 1;
            const x = (i * 53) % 420;
            return <Rect key={i} x={x - ph * 20} y={ph * 460} width={2} height={12} fill="#BFD4E8" opacity={0.5} />;
          })}
        {seg.wind &&
          C.stage === 'dress' &&
          [0, 1, 2].map((i) => {
            const x = ((t * 160 + i * 140) % 520) - 60;
            return <Rect key={`w${i}`} x={x} y={150 + i * 90} width={60} height={3} rx={1.5} fill="#E8EEF2" opacity={0.5} />;
          })}
        {/* weather panel */}
        <Rect x={8} y={8} width={384} height={96} rx={14} fill="#0E1317" stroke="#2E3944" strokeWidth={3} />
        {C.stage === 'dress' ? (
          <G>
            <Txt x={20} y={32} s={15} a="start">
              {seg.label}
            </Txt>
            <Txt x={20} y={62} s={24} c={seg.temp <= 3 ? '#8FD0FF' : '#FFFFFF'} a="start">
              {`${seg.temp}°C / ${Math.round((seg.temp * 9) / 5 + 32)}°F`}
            </Txt>
            <Txt x={380} y={32} s={12} c={colors.textDim} a="end">
              {[seg.climb ? 'CLIMBING' : 'RESTING', seg.wind ? 'WINDY' : '', seg.rain ? 'RAIN' : 'DRY'].filter(Boolean).join(' · ')}
            </Txt>
            <Rect x={20} y={80} width={360} height={10} rx={5} fill="#2E3944" />
            <Rect x={20} y={80} width={360 * Math.min(1, (C.seg + C.segT / seg.dur) / segs.length)} height={10} rx={5} fill={colors.orange} />
          </G>
        ) : (
          <G>
            <Txt x={20} y={36} s={15} a="start">
              Camp, 3°C, wet and windy
            </Txt>
            <Txt x={20} y={66} s={13} c={colors.textDim} a="start" w="700">
              {C.stage === 'signs' ? `Signs found: ${Object.values(C.signs).filter(Boolean).length} / 3` : `Care given: ${['tent', 'dry', 'bag', 'drink'].filter((k) => C.care[k as S.CareId]).length} / 4`}
            </Txt>
          </G>
        )}
        {C.stage === 'dress' ? (
          <G>
            <Doll worn={C.worn} wet={C.wet} warmth={C.warmth} t={t} />
            {SLOTS.map((sl, i) => {
              const r = SLOT_ROW(i);
              const id = C.worn[sl];
              return (
                <G key={sl}>
                  <Rect x={r.x - 50} y={r.y - 18} width={100} height={36} rx={10} fill={id ? '#1B2229' : 'rgba(27,34,41,0.5)'} stroke={id ? colors.border : '#2E3944'} strokeWidth={2} />
                  <Txt x={r.x - 42} y={r.y - 4} s={9} c={colors.textMute} a="start">
                    {sl.toUpperCase()}
                  </Txt>
                  <Txt x={r.x - 42} y={r.y + 11} s={11} c={id ? colors.text : colors.textMute} a="start">
                    {id ? `${S.GEAR[id].name} ✕` : '—'}
                  </Txt>
                </G>
              );
            })}
            <Meter x={350} y={140} h={220} v={C.warmth} label="WARM" band={[38, 72]} color={C.warmth < 32 ? '#5AB4FF' : C.warmth > 72 ? colors.red : colors.green} />
            <Meter x={382} y={140} h={220} v={C.wet} label="WET" color="#5AA8E0" />
            {S.TRAY.map((id, i) => {
              const tl = TILE(i);
              const on = Object.values(C.worn).includes(id);
              return (
                <G key={id} opacity={on ? 0.45 : 1}>
                  <Rect x={tl.x - 36} y={tl.y - 30} width={72} height={60} rx={10} fill="#1B2229" stroke={on ? colors.green : '#3C4A57'} strokeWidth={2} />
                  <GearIcon id={id} x={tl.x} y={tl.y - 6} s={0.9} />
                  <Txt x={tl.x} y={tl.y + 24} s={10} c={colors.textDim}>
                    {S.GEAR[id].name}
                  </Txt>
                </G>
              );
            })}
            {held && <GearIcon id={held.id as S.GearId} x={held.x} y={held.y - 20} s={1.4} />}
          </G>
        ) : (
          <G>
            <Partner t={t} signs={C.signs} care={C.care} />
            {C.stage === 'signs' &&
              (Object.keys(SIGN_SPOTS) as (keyof typeof SIGN_SPOTS)[]).map((k) =>
                C.signs[k] ? null : <Rect key={k} x={SIGN_SPOTS[k].x - 6} y={SIGN_SPOTS[k].y - 6} width={12} height={12} rx={6} fill="#FFFFFF" opacity={0.2 + 0.25 * pulse} />,
              )}
            {C.stage === 'care' &&
              S.CARE.map((c, i) => {
                const tl = TILE(i);
                const given = C.care[c.id];
                return (
                  <G key={c.id} opacity={given ? 0.35 : 1}>
                    <Rect x={tl.x - 36} y={tl.y - 30} width={72} height={60} rx={10} fill="#1B2229" stroke={given ? colors.green : '#3C4A57'} strokeWidth={2} />
                    <CareIcon id={c.id} x={tl.x} y={tl.y - 6} />
                    <Txt x={tl.x} y={tl.y + 24} s={10} c={colors.textDim}>
                      {c.name}
                    </Txt>
                  </G>
                );
              })}
            {held && <CareIcon id={held.id} x={held.x} y={held.y - 20} />}
          </G>
        )}
      </G>
    );
  };

  return (
    <GameRoot bg="#151B21">
      <HintBar
        title={hintTitle}
        hint={phase === 'play' ? hint : ''}
        step={Math.min(s.phase, opts.phases.length - 1)}
        total={opts.phases.length}
        accent={colors.blue}
        right={
          phase === 'play' ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Restart" onPress={restart} style={styles.reset} hitSlop={8}>
              <Text style={styles.resetText}>↺</Text>
            </Pressable>
          ) : null
        }
      />
      <View style={styles.scene} {...bind}>
        {size.w > 0 && (
          <Svg width={size.w} height={size.h} viewBox={`0 0 ${S.VBW} ${S.VBH}`}>
            {P === 'lightning' ? lightningScene() : P === 'water' ? waterScene() : coldScene()}
            {s.between > 0 && (
              <G>
                <Rect x={60} y={270} width={280} height={60} rx={18} fill={colors.green} stroke={OUT} strokeWidth={3} />
                <Txt x={200} y={307} s={20} c={OUT}>
                  {P === 'lightning' ? 'Storm survived!' : P === 'water' ? 'Water is safe!' : 'Warm and dry!'}
                </Txt>
              </G>
            )}
          </Svg>
        )}
        <Toast toast={toast} />
      </View>

      {phase === 'brief' && (
        <BriefCard
          kicker={vr ? `WEATHER · ${vr.tag.toUpperCase()}` : 'BACKCOUNTRY · WEATHER'}
          title={vr?.title ?? title}
          accent={colors.blue}
          visual={<StormDemo />}
          bullets={
            vr?.bullets
              ? [...vr.bullets.slice(0, 2), 'Wait 30 min after the last thunder']
              : ['Flash-to-bang: 3 s per km. Get low, spread out', 'Boil 1 min (3 min above 2,000 m)', instruction || 'Wicking base, warm mid, shell. No cotton']
          }
          cta="Hit the trail"
          onStart={restart}
        />
      )}
      {phase === 'won' && (
        <ResultCard
          success
          title="Back safe"
          stars={fs.stars}
          notes={[s.mistakes === 0 ? `Score ${fs.score}. Clean trip.` : `Score ${fs.score}. ${s.mistakes} mistake${s.mistakes === 1 ? '' : 's'}.`, vr?.winNote ?? 'Get low, treat every drop, layer before you sweat or shiver.']}
          visual={<StormDemo done />}
          onDone={() => onComplete({ score: fs.score, stars: fs.stars })}
          onRetry={restart}
        />
      )}
      {phase === 'failed' && (
        <ResultCard
          success={false}
          title="Trip over"
          stars={0}
          notes={[failText]}
          visual={<StormDemo />}
          onDone={() => onComplete({ stars: 0, score: 0 })}
          onRetry={restart}
        />
      )}
    </GameRoot>
  );
}

const styles = StyleSheet.create({
  scene: { flex: 1, minHeight: 0, width: '100%', position: 'relative' },
  reset: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.surfaceHi, borderWidth: 2, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  resetText: { fontFamily: fonts.black, fontSize: 22, color: colors.text, marginTop: -2 },
});
