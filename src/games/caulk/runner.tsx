import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import { fx, play, preloadSfx } from '@/src/audio/sfx';
import { BriefCard, GameRoot, HintBar, ResultCard, Toast, useToast } from '../shared/GameShell';
import { useGameLoop, useSceneDrag } from '../shared/scene';
import type { GameResult } from '../types';
import { VBW, VBH, type BaseSim, type SceneDef } from './simCore';

export * from './simCore';

/**
 * Shared runner for the hands-on home-repair games (caulk, faucet, door, bulb, alarm).
 * A scene is a pure sim (state + down/move/up/tick) plus an SVG art component; the runner
 * owns the brief -> play -> result flow, toasts, mistakes, timer and scoring.
 */

export type RunnerMeta = {
  kicker: string;
  title: string;
  bullets: string[];
  demo: (done: boolean) => ReactNode;
  cta: string;
  winTitle: string;
  failTitle: string;
  winNote: string;
  failNote: string;
  timeLimit?: number;
  maxMistakes?: number;
  accent?: string;
  /** dev hook name for automated tests */
  hook?: string;
};

export function SceneRunner<S extends BaseSim>({ def, meta, onComplete }: { def: SceneDef<S>; meta: RunnerMeta; onComplete: (r: GameResult) => void }) {
  const sim = useRef<S>(def.fresh());
  const [phase, setPhase] = useState<'brief' | 'play' | 'won' | 'failed'>('brief');
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const [failText, setFailText] = useState('');
  const clock = useRef(meta.timeLimit ?? 0);
  const [timeLeft, setTimeLeft] = useState(meta.timeLimit ?? 0);
  const { toast, show } = useToast();
  const toastCd = useRef(0);
  const t0 = useRef(0);

  useEffect(() => {
    preloadSfx(['pickup', 'drop', 'step', 'wrong', 'whoosh', 'clunk', 'creak', 'snap', 'tap', 'ratchet', 'correct', 'thud', 'win', 'fail', 'beep', 'crank']);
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
      if (phaseRef.current !== 'play') break;
      if (e.type === 'sfx') play(e.name, e.vol ?? 1);
      else if (e.type === 'bad') {
        if (meta.maxMistakes !== undefined && s.mistakes > meta.maxMistakes) {
          fail(`${e.text} One strike and you're out.`);
          return;
        }
        fx.bad();
        toastCd.current = 2.2;
        show(e.text, 'bad', 2400);
      } else if (e.type === 'good') {
        toastCd.current = 1.2;
        show(e.text, 'good');
      } else if (e.type === 'info') {
        if (toastCd.current > 0) continue;
        toastCd.current = 1.4;
        show(e.text, 'info', 1800);
      } else if (e.type === 'fail') fail(e.text);
      else if (e.type === 'step') fx.step();
      else if (e.type === 'win') {
        phaseRef.current = 'won';
        setPhase('won');
      }
    }
  };

  const { bind, size, fit } = useSceneDrag(
    VBW,
    VBH,
    {
      info: def.info ? (p) => def.info!(sim.current, p) : undefined,
      onDown: (p) => {
        const ok = def.down(sim.current, p);
        drain();
        return ok;
      },
      onMove: (p) => {
        def.move(sim.current, p);
        drain();
      },
      onUp: (p) => {
        def.up(sim.current, p);
        drain();
      },
    },
    phase === 'play',
  );

  useGameLoop((dt) => {
    t0.current += dt;
    toastCd.current = Math.max(0, toastCd.current - dt);
    if (phaseRef.current !== 'play') return;
    const s = sim.current;
    s.t += dt;
    def.tick(s, dt);
    drain();
    if (meta.timeLimit && phaseRef.current === 'play') {
      const before = Math.ceil(clock.current);
      clock.current = Math.max(0, clock.current - dt);
      const now = Math.ceil(clock.current);
      if (now !== before) {
        setTimeLeft(now);
        if (now <= 5 && now > 0) play('beep', 0.4);
      }
      if (clock.current <= 0) fail('Out of time. Rushing a repair is how leaks happen. Try again.');
    }
  }, phase === 'play');

  const restart = () => {
    sim.current = def.fresh();
    clock.current = meta.timeLimit ?? 0;
    setTimeLeft(clock.current);
    phaseRef.current = 'play';
    setPhase('play');
  };

  const s = sim.current;
  if (__DEV__ && meta.hook) {
    (globalThis as Record<string, unknown>)[meta.hook] = { sim: s, fit: { s: fit.s, ox: fit.ox, oy: fit.oy } };
  }
  const hud = def.hud(s);
  const pulse = 0.5 + 0.5 * Math.sin(t0.current * 5);
  const score = Math.max(10, Math.min(100, Math.round(s.quality * 100 - s.mistakes * 10)));
  const stars = score >= 85 ? 3 : score >= 60 ? 2 : 1;
  const accent = meta.accent ?? colors.orange;
  const Art = def.Art;

  return (
    <GameRoot bg={def.bg ?? '#151B21'}>
      <HintBar
        title={phase === 'play' ? hud.title : meta.title}
        hint={phase === 'play' ? hud.hint : ''}
        step={hud.step}
        total={hud.total}
        tone={hud.warn && phase === 'play' ? 'warn' : 'normal'}
        accent={accent}
        right={
          phase === 'play' ? (
            <View style={styles.right}>
              {!!meta.timeLimit && <Text style={[styles.timer, timeLeft <= 10 && { color: colors.red }]}>{timeLeft}s</Text>}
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
            <Art s={s} pulse={pulse} />
          </Svg>
        )}
        <Toast toast={toast} />
      </View>
      {phase === 'brief' && (
        <BriefCard kicker={meta.kicker} title={meta.title} accent={accent} visual={meta.demo(false)} bullets={meta.bullets.slice(0, 3)} cta={meta.cta} onStart={restart} />
      )}
      {phase === 'won' && (
        <ResultCard
          success
          title={meta.winTitle}
          stars={stars}
          notes={[s.mistakes === 0 ? `Score ${score}. Zero mistakes.` : `Score ${score}. ${s.mistakes} mistake${s.mistakes === 1 ? '' : 's'}.`, meta.winNote]}
          visual={meta.demo(true)}
          onDone={() => onComplete({ score, stars })}
          onRetry={restart}
        />
      )}
      {phase === 'failed' && (
        <ResultCard success={false} title={meta.failTitle} stars={0} notes={[failText, meta.failNote]} visual={meta.demo(false)} onDone={() => onComplete({ score: 0, stars: 0 })} onRetry={restart} />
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
