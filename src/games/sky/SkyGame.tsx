import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import { ChunkyButton } from '@/src/components/ChunkyButton';
import { fx, play, preloadSfx } from '@/src/audio/sfx';
import { BriefCard, GameRoot, HintBar, ResultCard, Toast, useToast } from '../shared/GameShell';
import { useGameLoop, useSceneDrag } from '../shared/scene';
import { findVariant } from '../variants';
import type { GameResult } from '../types';
import { skyVariants } from './variants';
import { canWait, doLock, doWait, down, freshSim, lockLabel, move, part, PART_STAGES, stageHint, tickSim, up, VBH, VBW, waiting, type Sim } from './skySim';
import { ShadowScene, SkyScene, SunScene } from './art';
import { SkyDemo } from './SkyDemo';

type Props = { variant?: string; title: string; instruction: string; onComplete: (r: GameResult) => void };

export function SkyGame({ variant, title, instruction, onComplete }: Props) {
  const vr = findVariant(skyVariants, variant);
  const sim = useRef<Sim>(freshSim(vr));
  const [phase, setPhase] = useState<'brief' | 'play' | 'won' | 'failed'>('brief');
  const [failText, setFailText] = useState('');
  const [timeLeft, setTimeLeft] = useState(vr?.timeLimit ?? 0);
  const clock = useRef(vr?.timeLimit ?? 0);
  const { toast, show } = useToast();
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  useEffect(() => {
    preloadSfx(['pickup', 'drop', 'tap', 'wrong', 'correct', 'thud', 'ratchet', 'step', 'win', 'fail', 'beep']);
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
      else if (e.type === 'mistake') {
        fx.bad();
        show(e.text, 'bad', 2600);
      } else if (e.type === 'fail') fail(e.text);
      else if (e.type === 'info') show(e.text, 'info', 2000);
      else if (e.type === 'good') show(e.text, 'good', 1800);
      else if (e.type === 'advance') {
        if (e.stage === 'won') {
          phaseRef.current = 'won';
          setPhase('won');
        } else fx.step();
      }
    }
  };

  const { bind, size, fit } = useSceneDrag(
    VBW,
    VBH,
    {
      onDown: (p) => {
        const ok = down(sim.current, p);
        drain();
        return ok;
      },
      onMove: (p) => {
        move(sim.current, p);
        drain();
      },
      onUp: () => {
        up(sim.current);
        drain();
      },
    },
    phase === 'play',
  );

  useGameLoop((dt) => {
    const s = sim.current;
    if (phaseRef.current === 'brief') return;
    tickSim(s, dt, phaseRef.current === 'play');
    drain();
    if (vr?.timeLimit && phaseRef.current === 'play') {
      const before = Math.ceil(clock.current);
      clock.current = Math.max(0, clock.current - dt);
      const now = Math.ceil(clock.current);
      if (now !== before) {
        setTimeLeft(now);
        if (now <= 5 && now > 0) play('beep', 0.4);
      }
      if (clock.current <= 0) fail('Out of time. Clouds rolled in before you were oriented');
    }
  }, phase !== 'brief');

  const restart = () => {
    sim.current = freshSim(vr);
    clock.current = vr?.timeLimit ?? 0;
    setTimeLeft(clock.current);
    phaseRef.current = 'play';
    setPhase('play');
  };

  const s = sim.current;
  if (__DEV__) {
    (globalThis as { __forgeSky?: unknown }).__forgeSky = { sim: s, fit: { s: fit.s, ox: fit.ox, oy: fit.oy } };
  }
  const t = s.t;
  const pulse = 0.5 + 0.5 * Math.sin(t * 5);
  const p = part(s);
  // progress pips: one per stage across all parts
  const partStages = PART_STAGES[p];
  const stageIdx = s.stage === 'won' ? partStages.length - 1 : Math.max(0, partStages.indexOf(s.stage));
  const copy = stageHint(s);
  const lock = lockLabel(s);
  const showWait = s.stage === 'wait' || s.stage === 'mark2';
  const held = s.held;
  const heldStone = held?.kind === 'stone' ? held.p : null;
  const linePreview = held?.kind === 'line' ? { a: s.stones[held.from], b: held.p } : null;
  const stars = Math.max(1, 3 - Math.ceil(s.mistakes / 2));
  const night = p === 'stars';

  return (
    <GameRoot bg={night ? '#050A18' : '#2E3B1E'}>
      <HintBar
        title={copy.title}
        hint={phase === 'play' ? copy.hint : ''}
        step={p === 'sun' ? Math.min(s.round, s.rounds.length - 1) : stageIdx}
        total={p === 'sun' ? s.rounds.length : partStages.length}
        accent="#6E8BFF"
        right={
          phase === 'play' ? (
            <View style={styles.right}>
              {!!vr?.timeLimit && <Text style={[styles.timer, timeLeft <= 15 && { color: colors.red }]}>{timeLeft}s</Text>}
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
            {p === 'shadow' && <ShadowScene s={s} pulse={pulse} heldStone={heldStone} linePreview={linePreview} />}
            {p === 'stars' && <SkyScene s={s} pulse={pulse} />}
            {p === 'sun' && <SunScene s={s} pulse={pulse} />}
          </Svg>
        )}
        <Toast toast={toast} />
      </View>
      {phase === 'play' && (showWait || lock) ? (
        <View style={styles.actions}>
          {showWait && (
            <ChunkyButton
              label={waiting(s) ? 'Waiting…' : s.stage === 'mark2' ? 'Wait 15 more' : 'Wait 15 min'}
              variant="blue"
              size="md"
              disabled={!canWait(s)}
              onPress={() => {
                doWait(sim.current);
                drain();
              }}
              style={{ flex: 1 }}
            />
          )}
          {lock && (
            <ChunkyButton
              label={lock}
              variant="green"
              size="md"
              disabled={s.reveal > 0}
              onPress={() => {
                doLock(sim.current);
                drain();
              }}
              style={{ flex: 1 }}
            />
          )}
        </View>
      ) : null}

      {phase === 'brief' && (
        <BriefCard
          kicker={vr ? `SUN & STARS · ${vr.tag.toUpperCase()}` : 'NAVIGATE · NO COMPASS'}
          title={vr?.title ?? title}
          accent="#6E8BFF"
          visual={<SkyDemo />}
          bullets={
            vr?.bullets
              ? [...vr.bullets.slice(0, 2), 'Moss lies. Sun and stars do not']
              : ['Shadow stick: first mark west, second east', 'Big Dipper pointers x5 to Polaris, drop to north', instruction || 'Midday sun is due south (northern half)']
          }
          cta="Find north"
          onStart={restart}
        />
      )}
      {phase === 'won' && (
        <ResultCard
          success
          title="Oriented without a compass"
          stars={stars}
          notes={[s.mistakes === 0 ? 'Zero wrong calls.' : `${s.mistakes} wrong call${s.mistakes === 1 ? '' : 's'}.`, vr?.winNote ?? 'Shadow tips move west to east. Polaris marks north. Noon sun sits south.']}
          visual={<SkyDemo done />}
          onDone={() => onComplete({ stars, score: Math.round((stars / 3) * 100) })}
          onRetry={restart}
        />
      )}
      {phase === 'failed' && (
        <ResultCard
          success={false}
          title="Still turned around"
          stars={0}
          notes={[failText, 'First mark west. Pointers x5 to Polaris. Noon sun: south.']}
          visual={<SkyDemo />}
          onDone={() => onComplete({ stars: 0, score: 0 })}
          onRetry={restart}
        />
      )}
    </GameRoot>
  );
}

const styles = StyleSheet.create({
  scene: { flex: 1, minHeight: 0, width: '100%', position: 'relative' },
  actions: { flexDirection: 'row', gap: 10, paddingHorizontal: 12, paddingBottom: 10, paddingTop: 4, maxWidth: 520, width: '100%', alignSelf: 'center' },
  right: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  timer: { fontFamily: fonts.brand, fontSize: 20, color: colors.text, minWidth: 44, textAlign: 'right' },
  reset: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.surfaceHi, borderWidth: 2, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  resetText: { fontFamily: fonts.black, fontSize: 22, color: colors.text, marginTop: -2 },
});
