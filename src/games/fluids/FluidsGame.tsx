import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import { fx, loop, play, preloadSfx, stopLoops } from '@/src/audio/sfx';
import { BriefCard, GameRoot, HintBar, ResultCard, Toast, useToast } from '../shared/GameShell';
import { dist, useGameLoop, useSceneDrag, type Pt } from '../shared/scene';
import { findVariant } from '../variants';
import type { GameResult } from '../types';
import { BayView, FrontView, Legend } from './art';
import { hintFor } from './hints';
import { CALLOUT, FLUIDS, GAUGE, INSET, ITEM, LATCH, PIVOT, SLOT, STICK, VBH, VBW, capPos, dipHandle, doneCount, freshWorld, grab, hoodSpan, hoodY, leverHandle, move, release, rodTip, tick, type World } from './sim';
import { fluidsVariants } from './variants';

type Props = { variant?: string; title: string; instruction: string; onComplete: (r: GameResult) => void };

const STEPS = 6;

export function FluidsGame({ variant, title, onComplete }: Props) {
  const vr = findVariant(fluidsVariants, variant);
  const world = useRef<World>(freshWorld(vr));
  const [phase, setPhase] = useState<'brief' | 'play' | 'won' | 'failed'>('brief');
  const [failText, setFailText] = useState('');
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const { toast, show } = useToast();
  const toastCd = useRef(0);
  const lastInfo = useRef('');

  useEffect(() => {
    preloadSfx(['pickup', 'drop', 'tap', 'clunk', 'snap', 'ratchet', 'whoosh', 'creak', 'thud', 'beep', 'wrong', 'step', 'correct']);
    return () => stopLoops();
  }, []);

  const flush = () => {
    const w = world.current;
    const evs = w.ev;
    w.ev = [];
    for (const e of evs) {
      switch (e.t) {
        case 'sfx':
          play(e.name, e.vol ?? 1);
          break;
        case 'step':
          fx.step();
          break;
        case 'good':
          show(e.text, 'good');
          toastCd.current = 1.2;
          break;
        case 'info':
          if (toastCd.current > 0 && lastInfo.current === e.text) break;
          lastInfo.current = e.text;
          toastCd.current = 1.6;
          show(e.text, 'info');
          break;
        case 'bad':
          fx.bad();
          show(e.text, 'bad');
          toastCd.current = 1.6;
          break;
        case 'mistake': {
          const max = w.K.maxMistakes;
          if (max !== undefined && w.mistakes > max) {
            endFail(max === 0 ? 'One wrong move ends it' : 'Too many wrong moves');
            return;
          }
          fx.bad();
          show(e.text, 'bad', 1900);
          toastCd.current = 1.9;
          break;
        }
        case 'fail':
          endFail(e.text);
          return;
      }
    }
  };

  const endFail = (text: string) => {
    if (phaseRef.current !== 'play') return;
    world.current.ended = true;
    world.current.held = null;
    phaseRef.current = 'failed';
    setFailText(text);
    setPhase('failed');
    loop('sizzle', 0);
  };

  /** glossary key of whatever is under a point (viewBox units), from current positions */
  const glossAt = (p: Pt): string | null => {
    const w = world.current;
    const inR = (r: { x: number; y: number; w: number; h: number }, pad = 0) => p.x >= r.x - pad && p.x <= r.x + r.w + pad && p.y >= r.y - pad && p.y <= r.y + r.h + pad;
    if (w.K.dark && dist(p, w.pointer) > 100) return null;
    if (w.stage !== 'bay') {
      if (dist(p, leverHandle(w.lever)) < 34 || inR(INSET)) return 'release-lever';
      if (dist(p, { x: LATCH.x + w.latch * 24, y: LATCH.y }) < 28) return 'safety-latch';
      const rodHit = dist(p, rodTip(w.rod)) < 30;
      if (rodHit && (w.hood > 0.97 || w.stage === 'close')) return 'prop-rod';
      if (Math.abs(p.y - hoodY(w.hood)) < 30 && p.x > hoodSpan(w.hood).l && p.x < hoodSpan(w.hood).r) return 'hood';
      if (rodHit) return 'prop-rod';
      return null;
    }
    const L = w.L;
    const h = dipHandle(w);
    if (dist(p, h) < 26 || (w.dip.mode !== 'in' && Math.abs(p.x - h.x) < 14 && p.y > h.y && p.y < h.y + STICK)) return 'dipstick';
    if (w.funnelOn && dist(p, capPos(L, w.funnelOn)) < 24) return 'funnel';
    for (let i = w.order.length - 1; i >= 0; i--) {
      const id = w.order[i];
      const it = w.items[id]!;
      if (id === 'funnel' && w.funnelOn) continue;
      if (id === 'tag' && w.tagged) continue;
      const d = ITEM[id];
      if (p.x >= it.pos.x - d.w / 2 - 6 && p.x <= it.pos.x + d.w / 2 + 6 && p.y >= it.pos.y - d.h / 2 - 6 && p.y <= it.pos.y + d.h / 2 + 6) {
        if (id === 'oil') return 'oil';
        if (id === 'coolant') return w.K.decoy ? 'coolant-type' : 'coolant';
        if (id === 'green') return 'coolant-type';
        if (id === 'brake') return 'dot-4';
        if (id === 'washer') return 'washer-fluid';
        if (id === 'funnel') return 'funnel';
        if (id === 'tag') return 'mechanic-tag';
        return 'oil-pump';
      }
    }
    if (w.tagged && w.items.tag && dist(p, w.items.tag.pos) < 20) return 'mechanic-tag';
    for (const f of FLUIDS) {
      if (dist(p, w.caps[f].pos) < 26) return f === 'oil' ? 'oil-cap' : f === 'coolant' ? 'radiator-cap' : f === 'brake' ? 'brake-cap' : 'washer-cap';
    }
    if (dist(p, L.tube) < 20) return 'dipstick-tube';
    if (inR(L.tanks.washer, 4)) return 'washer-fluid';
    if (inR(L.tanks.coolant, 4) || inR(L.tanks.brake, 4)) return 'reservoir';
    if (inR(L.rag, 4)) return 'rag';
    if (inR(GAUGE, 4)) return 'temp-gauge';
    if (w.reading && w.dip.mode !== 'in' && w.dip.clean <= 0.5 && inR(CALLOUT)) return 'min-max';
    if (inR(L.battery)) return 'battery';
    if (inR(L.airbox)) return 'air-box';
    if (inR(L.engine)) return 'engine';
    return null;
  };

  const { bind, size } = useSceneDrag(
    VBW,
    VBH,
    {
      info: glossAt,
      onDown: (p) => {
        const ok = grab(world.current, p);
        flush();
        return ok;
      },
      onMove: (p) => {
        move(world.current, p);
        flush();
      },
      onUp: () => {
        release(world.current);
        flush();
      },
    },
    phase === 'play',
  );

  useGameLoop((dt) => {
    toastCd.current = Math.max(0, toastCd.current - dt);
    if (phaseRef.current === 'brief') return;
    const w = world.current;
    tick(w, dt, phaseRef.current === 'play');
    flush();
    loop('sizzle', w.pouring && phaseRef.current === 'play' ? 0.16 : 0);
    if (w.stage === 'won' && phaseRef.current === 'play') {
      phaseRef.current = 'won';
      setPhase('won');
    }
  }, phase !== 'brief');

  const restart = () => {
    world.current = freshWorld(vr);
    phaseRef.current = 'play';
    setPhase('play');
  };

  const w = world.current;
  const t = w.t;
  const h = hintFor(w);
  const stars = Math.max(1, 3 - w.mistakes);
  const timeLeft = Math.ceil(w.timeLeft);
  const pulse = 0.5 + 0.5 * Math.sin(t * 5);
  const sceneRef = bind.ref;

  if (__DEV__) {
    (globalThis as { __forgeFluids?: unknown }).__forgeFluids = {
      w,
      phase,
      hint: h,
      size,
      /** page coords for a viewBox point */
      toPage: (p: Pt) => {
        const el = sceneRef.current as { getBoundingClientRect?: () => { left: number; top: number } } | null;
        const r = el?.getBoundingClientRect?.() ?? { left: 0, top: 0 };
        const s = Math.min(size.w / VBW, size.h / VBH);
        const ox = (size.w - VBW * s) / 2;
        const oy = (size.h - VBH * s) / 2;
        return { x: r.left + ox + p.x * s, y: r.top + oy + p.y * s };
      },
      pts: () => ({
        lever: leverHandle(w.lever),
        latch: { x: LATCH.x + w.latch * 24, y: LATCH.y },
        hoodEdge: { x: 270, y: hoodY(w.hood) },
        rodTip: rodTip(w.rod),
        slot: SLOT,
        pivot: PIVOT,
        dip: dipHandle(w),
        tube: w.L.tube,
        rag: { x: w.L.rag.x + w.L.rag.w / 2, y: w.L.rag.y + w.L.rag.h / 2 },
        rest: w.L.rest,
        caps: Object.fromEntries(FLUIDS.map((f) => [f, { neck: capPos(w.L, f), pos: w.caps[f].pos, on: w.caps[f].on, open: w.caps[f].open }])),
        tanks: w.L.tanks,
        items: Object.fromEntries(w.order.map((id) => [id, { pos: w.items[id]!.pos, home: w.items[id]!.home, spout: ITEM[id].spout ?? null }])),
        callout: CALLOUT,
      }),
    };
  }

  const fade = w.fade;
  const light = w.pointer;

  return (
    <GameRoot bg="#161B21">
      <HintBar
        title={h.title}
        hint={h.hint}
        step={doneCount(w)}
        total={STEPS}
        accent={colors.blue}
        tone={w.temp > 0.4 && w.stage === 'bay' && h.title === 'Coolant' ? 'warn' : 'normal'}
        right={phase === 'play' && !!w.K.timeLimit ? <Text style={[styles.timer, timeLeft <= 10 && { color: colors.red }]}>{timeLeft}s</Text> : null}
      />
      <View style={styles.scene} {...bind}>
        {size.w > 0 && (
          <Svg width={size.w} height={size.h} viewBox={`0 0 ${VBW} ${VBH}`}>
            {fade < 1 && (
              <G opacity={1 - fade}>
                <FrontView w={w} t={t} />
              </G>
            )}
            {fade > 0 && (
              <G opacity={fade}>
                <BayView w={w} t={t} />
              </G>
            )}
            {/* where to act next */}
            {phase === 'play' && h.at && !w.held && fade === w.fadeTo && (
              <Circle cx={h.at.x} cy={h.at.y} r={20 + pulse * 7} fill="none" stroke="#FFFFFF" strokeWidth={3} opacity={0.75 - pulse * 0.4} />
            )}
            {w.K.dark && (
              <G pointerEvents="none">
                <Circle cx={light.x} cy={light.y} r={95 + 900} fill="none" stroke="#05070A" strokeWidth={1800} opacity={0.96} />
                <Circle cx={light.x} cy={light.y} r={95} fill="none" stroke="#05070A" strokeWidth={30} opacity={0.55} />
              </G>
            )}
          </Svg>
        )}
        <Toast toast={toast} />
      </View>

      {phase === 'brief' && (
        <BriefCard
          kicker={vr ? `FLUIDS · ${vr.tag.toUpperCase()}` : 'UNDER THE HOOD'}
          title={vr ? vr.title : title}
          accent={colors.blue}
          visual={<Legend width={300} height={150} plain={!!vr?.noSymbols} />}
          bullets={vr?.bullets ? [...vr.bullets, 'Pull, wipe, dip, read. Coolant only cold'] : ['Pop the hood and prop it yourself', 'Oil: pull, wipe, dip, read MIN to MAX', 'Never open coolant on a hot engine']}
          cta="Pop the hood"
          onStart={restart}
        />
      )}
      {phase === 'won' && (
        <ResultCard
          success
          title="Fluids checked"
          stars={stars}
          notes={[w.mistakes === 0 ? 'Clean check, no wrong moves.' : `${w.mistakes} wrong move${w.mistakes === 1 ? '' : 's'}.`, vr?.winNote ?? 'Oil between the marks, coolant only cold.']}
          visual={<Legend width={300} height={150} checked />}
          onDone={() => onComplete({ stars, score: Math.round((stars / 3) * 100) })}
          onRetry={restart}
        />
      )}
      {phase === 'failed' && (
        <ResultCard success={false} title="Check failed" stars={0} notes={[failText]} visual={<Legend width={300} height={150} />} onDone={() => onComplete({ stars: 0, score: 0 })} onRetry={restart} />
      )}
    </GameRoot>
  );
}

const styles = StyleSheet.create({
  scene: { flex: 1, minHeight: 0, width: '100%', position: 'relative' },
  timer: { fontFamily: fonts.brand, fontSize: 20, color: colors.text, minWidth: 44, textAlign: 'right' },
});
