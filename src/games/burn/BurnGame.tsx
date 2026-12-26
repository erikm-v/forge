import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { G } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import { fx, play, preloadSfx } from '@/src/audio/sfx';
import { BriefCard, GameRoot, HintBar, ResultCard, Toast, useToast } from '../shared/GameShell';
import { useGameLoop, useSceneDrag, type Pt } from '../shared/scene';
import { findVariant } from '../variants';
import type { GameResult } from '../types';
import { burnVariants } from './variants';
import { STEP_COPY, VBH, VBW, drag, freshSim, grab, liveHint, release, tickSim, usesArmView, type ItemId, type Sim, type StepId } from './burnSim';
import { ArmView, BurningMan, DecideButtons, FaceBadge, HeatPanel, KitTray, PalmTemplate, ShockedMan, SunScene } from './art';
import { BurnDemo } from './BurnDemo';

type Props = { variant?: string; title: string; instruction: string; onComplete: (r: GameResult) => void };

const ITEM_KEY: Partial<Record<ItemId, string>> = { film: 'fa-cling-film', palm: 'fa-palm-rule' };

export function BurnGame({ variant, title, instruction, onComplete }: Props) {
  const vr = findVariant(burnVariants, variant);
  const sim = useRef<Sim>(freshSim(vr));
  const [phase, setPhase] = useState<'brief' | 'play' | 'won' | 'failed'>('brief');
  const [failText, setFailText] = useState('');
  const [, setStep] = useState<StepId>(sim.current.step);
  const { toast, show } = useToast();
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  useEffect(() => {
    preloadSfx(['pickup', 'drop', 'step', 'wrong', 'correct', 'tap', 'thud', 'clunk', 'whoosh', 'win', 'fail']);
  }, []);

  const toastCd = useRef(0);
  const toastOnce = (text: string, tone: 'good' | 'bad' | 'info', force = false) => {
    if (toastCd.current > 0 && !force) return;
    toastCd.current = tone === 'bad' ? 2.2 : 1.3;
    show(text, tone, tone === 'bad' ? 2800 : 1800);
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
    if (s.step === 'size' && Math.hypot(p.x - s.palm.x, p.y - s.palm.y) < 40) return 'fa-palm-rule';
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
  }, phase !== 'brief');

  const restart = () => {
    sim.current = freshSim(vr);
    setStep(sim.current.step);
    phaseRef.current = 'play';
    setPhase('play');
  };

  const s = sim.current;
  if (__DEV__) (globalThis as { __forgeBurn?: unknown }).__forgeBurn = { sim: s };
  const pulse = 0.5 + 0.5 * Math.sin(s.t * 5);
  const playing = phase === 'play';
  const stepIdx = Math.max(0, s.steps.indexOf(s.step === 'won' ? s.steps[s.steps.length - 1] : s.step));
  const copy = STEP_COPY[s.step];
  const stars = Math.max(1, 3 - s.mistakes);
  const held = s.held?.kind === 'item' && s.held.id !== 'palm' ? s.held.id : null;
  const arm = usesArmView(s);

  return (
    <GameRoot bg="#151B21">
      <HintBar
        title={`${stepIdx + 1} · ${copy.title}`}
        hint={playing ? liveHint(s) : ''}
        step={stepIdx}
        total={s.steps.length}
        accent={colors.orange}
        right={
          playing ? (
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
            {arm ? (
              <G>
                <ArmView s={s} pulse={pulse} />
                <KitTray items={s.items} held={held} />
                {s.step === 'size' && <PalmTemplate s={s} pulse={pulse} active={playing && !s.measured && s.held?.kind !== 'item'} />}
                {s.step === 'size' && s.measured && !s.decided && <DecideButtons pulse={pulse} />}
                <HeatPanel s={s} />
                <FaceBadge s={s} />
              </G>
            ) : s.cfg.source === 'electrical' ? (
              <ShockedMan s={s} pulse={pulse} />
            ) : s.cfg.source === 'sun' ? (
              <SunScene s={s} pulse={pulse} />
            ) : (
              <BurningMan s={s} pulse={pulse} />
            )}
          </Svg>
        )}
        <Toast toast={toast} />
      </View>

      {phase === 'brief' && (
        <BriefCard
          kicker={vr ? `BURNS · ${vr.tag.toUpperCase()}` : 'FIRST AID · BURNS'}
          title={vr?.title ?? title}
          accent={colors.orange}
          visual={<BurnDemo />}
          bullets={vr?.bullets ? [...vr.bullets.slice(0, 2), 'No ice, butter or toothpaste'] : ['Stop the burning: stop, drop, roll', 'Jewelry off, then cool running water 20 min', instruction || 'Size it with his palm, then cover loosely']}
          cta="Treat it"
          onStart={restart}
        />
      )}
      {phase === 'won' && (
        <ResultCard
          success
          title="Burn treated"
          stars={stars}
          notes={[s.mistakes === 0 ? 'No myths, no shortcuts.' : `${s.mistakes} mistake${s.mistakes === 1 ? '' : 's'}.`, vr?.winNote ?? 'Stop, cool 20 minutes, cover loosely, get help if it is big or deep.']}
          visual={<BurnDemo done />}
          onDone={() => onComplete({ stars, score: Math.round((stars / 3) * 100) })}
          onRetry={restart}
        />
      )}
      {phase === 'failed' && (
        <ResultCard
          success={false}
          title="Not this time"
          stars={0}
          notes={[failText, 'Safety first. Then cool running water, 20 minutes.']}
          visual={<BurnDemo />}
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
  reset: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.surfaceHi, borderWidth: 2, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  resetText: { fontFamily: fonts.black, fontSize: 22, color: colors.text, marginTop: -2 },
});
