import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { G, Rect } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import { fx, play, preloadSfx } from '@/src/audio/sfx';
import { BriefCard, GameRoot, HintBar, ResultCard, Toast, useToast } from '../shared/GameShell';
import { useGameLoop, useSceneDrag, type Pt } from '../shared/scene';
import { findVariant } from '../variants';
import type { GameResult } from '../types';
import { tourniquetVariants } from './variants';
import { STEP_COPY, VBH, VBW, drag, freshSim, grab, liveHint, release, tickSim, woundPt, type ItemId, type Sim, type StepId } from './tqSim';
import { BloodMeter, FaceBadge, KitTray, LimbArt, NoseScene, Ring } from './art';
import { TourniquetDemo } from './TourniquetDemo';

type Props = { variant?: string; title: string; instruction: string; onComplete: (r: GameResult) => void };

const ITEM_KEY: Partial<Record<ItemId, string>> = { tq: 'fa-tourniquet', gauze: 'fa-dressing', roll: 'fa-dressing', bandage: 'fa-dressing', cloth: 'fa-tourniquet', stick: 'fa-windlass' };

function activeItem(s: Sim): ItemId | null {
  const st = s.step;
  if (st === 'gloves') return 'gloves';
  if (st === 'expose') return 'shears';
  if (st === 'control') {
    if (s.cfg.improvised) return s.tqs.length === 0 ? 'cloth' : s.tqs[0].phase !== 'placed' && !s.stickOn ? 'stick' : null;
    if (s.tqs.length === 0 || (s.cfg.second && s.tqs.length === 1 && s.tqs[0].phase === 'locked')) return 'tq';
    return null;
  }
  if (st === 'time') return 'marker';
  if (st === 'pressure') return s.gauze === 0 || s.sat >= 1 ? 'gauze' : null;
  if (st === 'rinse') return 'water';
  if (st === 'cover') return 'bandage';
  if (st === 'pad') return 'roll';
  if (st === 'pack') return 'gauze';
  return null;
}

export function TourniquetGame({ variant, title, instruction, onComplete }: Props) {
  const vr = findVariant(tourniquetVariants, variant);
  const sim = useRef<Sim>(freshSim(vr));
  const [phase, setPhase] = useState<'brief' | 'play' | 'won' | 'failed'>('brief');
  const [failText, setFailText] = useState('');
  const [timeLeft, setTimeLeft] = useState(vr?.timeLimit ?? 0);
  const clock = useRef(vr?.timeLimit ?? 0);
  const [, setStep] = useState<StepId>(sim.current.step);
  const { toast, show } = useToast();
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  useEffect(() => {
    preloadSfx(['pickup', 'drop', 'step', 'wrong', 'correct', 'tap', 'snap', 'ratchet', 'creak', 'clunk', 'whoosh', 'win', 'fail']);
  }, []);

  const toastCd = useRef(0);
  const toastOnce = (text: string, tone: 'good' | 'bad' | 'info', force = false) => {
    if (toastCd.current > 0 && !force) return;
    toastCd.current = tone === 'bad' ? 2.2 : 1.3;
    show(text, tone, tone === 'bad' ? 2600 : 1700);
  };

  const fail = (text: string) => {
    if (phaseRef.current !== 'play') return;
    sim.current.held = null;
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
      else if (e.type === 'mistake') {
        if (vr?.maxMistakes !== undefined && s.mistakes > vr.maxMistakes) {
          fail(e.text);
          return;
        }
        fx.bad();
        toastOnce(e.text, 'bad', true);
      } else if (e.type === 'fail') {
        fail(e.text);
        return;
      } else if (e.type === 'info') toastOnce(e.text, 'info');
      else if (e.type === 'good') toastOnce(e.text, 'good', true);
      else if (e.type === 'step') {
        setStep(e.step);
        if (e.step === 'won') {
          phaseRef.current = 'won';
          setPhase('won');
        } else fx.step();
      }
    }
  };

  const info = (p: Pt): string | null => {
    const s = sim.current;
    for (const it of s.items) if (!it.used && Math.hypot(p.x - it.home.x, p.y - it.home.y) < 32) return ITEM_KEY[it.id] ?? null;
    if (s.cfg.kind !== 'nose' && Math.hypot(p.x - woundPt(s).x, p.y - woundPt(s).y) < 30) return 'fa-direct-pressure';
    return null;
  };

  const { bind, size } = useSceneDrag(
    VBW,
    VBH,
    {
      info,
      onDown: (p) => {
        const ok = grab(sim.current, p);
        drain();
        return ok;
      },
      onMove: (p) => {
        drag(sim.current, p);
        drain();
      },
      onUp: () => {
        release(sim.current);
        drain();
      },
    },
    phase === 'play',
  );

  useGameLoop((dt) => {
    toastCd.current = Math.max(0, toastCd.current - dt);
    if (phaseRef.current === 'brief') return;
    tickSim(sim.current, dt, phaseRef.current === 'play');
    drain();
    if (vr?.timeLimit && phaseRef.current === 'play') {
      const before = Math.ceil(clock.current);
      clock.current = Math.max(0, clock.current - dt);
      const now = Math.ceil(clock.current);
      if (now !== before) setTimeLeft(now);
      if (clock.current <= 0) fail('Out of time.');
    }
  }, phase !== 'brief');

  const restart = () => {
    sim.current = freshSim(vr);
    clock.current = vr?.timeLimit ?? 0;
    setTimeLeft(clock.current);
    setStep(sim.current.step);
    phaseRef.current = 'play';
    setPhase('play');
  };

  const s = sim.current;
  if (__DEV__) (globalThis as { __forgeTq?: unknown }).__forgeTq = { sim: s };
  const pulse = 0.5 + 0.5 * Math.sin(s.t * 5);
  const playing = phase === 'play';
  const stepIdx = Math.max(0, s.steps.indexOf(s.step === 'won' ? s.steps[s.steps.length - 1] : s.step));
  const copy = STEP_COPY[s.step];
  const stars = Math.max(1, 3 - s.mistakes - (s.lost > 0.66 ? 1 : 0));
  const held = s.held?.kind === 'item' ? s.held.id : null;
  const act = playing ? activeItem(s) : null;
  const nose = s.cfg.kind === 'nose';
  const pressRing = playing && !nose && s.held?.kind !== 'stack' && ((s.step === 'pressure' && s.gauze > 0 && s.sat < 1) || (s.cfg.kind === 'groin' && s.step === 'pressure'));

  return (
    <GameRoot bg="#151B21">
      <HintBar
        title={`${stepIdx + 1} · ${copy.title}`}
        hint={playing ? liveHint(s) : ''}
        step={stepIdx}
        total={s.steps.length}
        tone={s.lost > 0.66 && playing ? 'warn' : 'normal'}
        accent={colors.red}
        right={
          playing ? (
            <View style={styles.right}>
              {!!vr?.timeLimit && <Text style={styles.timer}>{timeLeft}s</Text>}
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
            {nose ? (
              <NoseScene s={s} pulse={pulse} />
            ) : (
              <G>
                <Rect x={-800} y={-800} width={VBW + 1600} height={VBH + 1600} fill="#2A3138" />
                <LimbArt s={s} pulse={pulse} />
                {pressRing && <Ring x={woundPt(s).x} y={woundPt(s).y} r={38} pulse={pulse} />}
                <KitTray items={s.items} held={held} activeId={act} pulse={pulse} />
                <FaceBadge lost={s.lost} pain={s.pain} />
              </G>
            )}
            <BloodMeter lost={s.lost} />
          </Svg>
        )}
        <Toast toast={toast} />
      </View>

      {phase === 'brief' && (
        <BriefCard
          kicker={vr ? `BLEEDING · ${vr.tag.toUpperCase()}` : 'FIRST AID · BLEEDING'}
          title={vr?.title ?? title}
          accent={colors.red}
          visual={<TourniquetDemo />}
          bullets={vr?.bullets ? [...vr.bullets.slice(0, 2), 'Watch the blood-loss meter'] : ['Gloves on, cut the clothing away', 'Pumping and pressure fails? Tourniquet 2-3 in above', instruction || 'Twist until it stops, lock it, write the time']}
          cta="Stop the bleed"
          onStart={restart}
        />
      )}
      {phase === 'won' && (
        <ResultCard
          success
          title="Bleeding controlled"
          stars={stars}
          notes={[s.mistakes === 0 ? `Clean work. Blood lost: ${Math.round(s.lost * 100)}% of the danger line.` : `${s.mistakes} mistake${s.mistakes === 1 ? '' : 's'}. Blood lost: ${Math.round(s.lost * 100)}%.`, vr?.winNote ?? 'Tight until it stops, lock it, note the time, never loosen.']}
          visual={<TourniquetDemo done />}
          onDone={() => onComplete({ stars, score: Math.round((stars / 3) * 100) })}
          onRetry={restart}
        />
      )}
      {phase === 'failed' && (
        <ResultCard
          success={false}
          title="Lost too much"
          stars={0}
          notes={[failText, 'Pressure first for most bleeds. Pumping limb bleed: tourniquet, fast.']}
          visual={<TourniquetDemo />}
          onDone={() => onComplete({ stars: 0, score: 0 })}
          onRetry={restart}
        />
      )}
    </GameRoot>
  );
}

const styles = StyleSheet.create({
  scene: { flex: 1, minHeight: 0, width: '100%', position: 'relative' },
  right: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  timer: { fontFamily: fonts.brand, fontSize: 20, color: colors.text, minWidth: 40, textAlign: 'right' },
  reset: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.surfaceHi, borderWidth: 2, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  resetText: { fontFamily: fonts.black, fontSize: 22, color: colors.text, marginTop: -2 },
});
