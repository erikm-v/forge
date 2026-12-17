import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Rect } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import { fx, play, preloadSfx } from '@/src/audio/sfx';
import { BriefCard, GameRoot, HintBar, ResultCard, Toast, useToast } from '../shared/GameShell';
import { useGameLoop, useSceneDrag, type Pt } from '../shared/scene';
import { findVariant } from '../variants';
import type { GameResult } from '../types';
import { breakerVariants } from './variants';
import { PANEL, VBH, VBW, copy, down, freshSim, move, stars, tick, up, type Sim } from './sim';
import { DevLabelled, OutletPop, PanelArt, Plan } from './art';
import { BreakerDemo } from './BreakerDemo';

type Props = { variant?: string; title: string; instruction: string; onComplete: (r: GameResult) => void };

const DEV_INFO: Record<string, string> = { heater: 'hf-space-heater', strip: 'hf-power-strip' };

export function BreakerGame({ variant, title, instruction, onComplete }: Props) {
  const vr = findVariant(breakerVariants, variant);
  const sim = useRef<Sim>(freshSim(vr));
  const [phase, setPhase] = useState<'brief' | 'play' | 'won' | 'failed'>('brief');
  const [failText, setFailText] = useState('');
  const { toast, show } = useToast();
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  useEffect(() => {
    preloadSfx(['pickup', 'drop', 'step', 'wrong', 'clunk', 'snap', 'spark', 'tap', 'correct', 'beep', 'win', 'fail']);
  }, []);

  const toastCd = useRef(0);
  const say = (text: string, tone: 'good' | 'bad' | 'info', force = false) => {
    if (toastCd.current > 0 && !force) return;
    toastCd.current = 1.2;
    show(text, tone, tone === 'info' ? 2400 : 2600);
  };

  const drain = () => {
    const s = sim.current;
    const evs = s.ev;
    s.ev = [];
    for (const e of evs) {
      if (e.type === 'sfx') play(e.name, e.vol ?? 1);
      else if (e.type === 'mistake') {
        fx.bad();
        say(e.text, 'bad', true);
      } else if (e.type === 'fail') {
        if (phaseRef.current !== 'play') continue;
        phaseRef.current = 'failed';
        setFailText(e.text);
        setPhase('failed');
      } else if (e.type === 'info') say(e.text, 'info', true);
      else if (e.type === 'good') say(e.text, 'good', true);
      else if (e.type === 'next') fx.step();
      else if (e.type === 'won') {
        phaseRef.current = 'won';
        setPhase('won');
      }
    }
  };

  const info = (p: Pt): string | null => {
    const s = sim.current;
    if (s.pop) return null;
    if (p.y > PANEL.y) return null;
    for (const o of s.outlets) if (Math.hypot(p.x - o.x, p.y - o.y) < 12) return o.gfci ? 'hf-gfci' : null;
    for (const d of s.devices) if (Math.abs(p.x - d.x) < 18 && Math.abs(p.y - d.y) < 18) return DEV_INFO[d.kind] ?? null;
    return null;
  };

  const { bind, size } = useSceneDrag(
    VBW,
    VBH,
    {
      info,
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
    toastCd.current = Math.max(0, toastCd.current - dt);
    if (phaseRef.current === 'brief') return;
    tick(sim.current, dt, phaseRef.current === 'play');
    drain();
  }, phase !== 'brief');

  const restart = () => {
    sim.current = freshSim(vr);
    phaseRef.current = 'play';
    setPhase('play');
  };

  const s = sim.current;
  if (__DEV__) (globalThis as { __forgeBreaker?: unknown }).__forgeBreaker = { sim: s };
  const t = s.t;
  const c = copy(s);
  const st = stars(s);
  const heldDev = s.held?.kind === 'device' && s.held.moved ? s.held.i : -1;

  return (
    <GameRoot bg="#151B21">
      <HintBar
        title={`${s.idx + 1}/${s.problems.length} · ${c.title}`}
        hint={phase === 'play' ? c.hint : ''}
        step={s.idx}
        total={s.problems.length}
        tone={s.resolved ? 'good' : s.prob === 'burning' ? 'warn' : 'normal'}
        accent="#A98BF5"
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
          <Svg width={size.w} height={size.h} viewBox={`0 0 ${VBW} ${VBH}`}>
            <Rect x={-800} y={-800} width={VBW + 1600} height={VBH + 1600} fill="#151B21" />
            <Plan s={s} t={t} heldDev={heldDev} />
            <PanelArt s={s} t={t} />
            {vr?.dark && (
              <G pointerEvents="none">
                <Circle cx={s.light.x} cy={s.light.y} r={66 + 900} fill="none" stroke="#05070A" strokeWidth={1800} opacity={0.94} />
                <Circle cx={s.light.x} cy={s.light.y} r={66} fill="none" stroke="#05070A" strokeWidth={22} opacity={0.5} />
                <Plan s={s} t={t} heldDev={heldDev} />
              </G>
            )}
            {heldDev >= 0 && <DevLabelled s={s} i={heldDev} t={t} lift />}
            <OutletPop s={s} />
          </Svg>
        )}
        <Toast toast={toast} />
      </View>

      {phase === 'brief' && (
        <BriefCard
          kicker={vr ? `BREAKERS · ${vr.tag.toUpperCase()}` : 'HOME · ELECTRICAL'}
          title={vr?.title ?? title}
          accent="#A98BF5"
          visual={<BreakerDemo />}
          bullets={
            vr?.bullets
              ? [...vr.bullets.slice(0, 2), 'Drag handles and plugs. Tap outlets']
              : ['Drag a breaker handle: tripped ones sit in the middle', 'Drag plugs to move loads. Tap outlets to inspect', instruction || 'Add up the watts before you reset']
          }
          cta="Start"
          onStart={restart}
        />
      )}
      {phase === 'won' && (
        <ResultCard
          success
          title="Power restored"
          stars={st}
          notes={[s.mistakes === 0 ? 'No wrong moves.' : `${s.mistakes} wrong move${s.mistakes === 1 ? '' : 's'}.`, vr?.winNote ?? 'Off then on, add the watts, test the GFCI, and call a pro for shorts.']}
          visual={<BreakerDemo done />}
          onDone={() => onComplete({ stars: st, score: Math.round((st / 3) * 100) })}
          onRetry={restart}
        />
      )}
      {phase === 'failed' && (
        <ResultCard success={false} title="Unsafe" stars={0} notes={[failText]} visual={<BreakerDemo />} onDone={() => onComplete({ stars: 0, score: 0 })} onRetry={restart} />
      )}
    </GameRoot>
  );
}

const styles = StyleSheet.create({
  scene: { flex: 1, minHeight: 0, width: '100%', position: 'relative' },
  reset: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.surfaceHi, borderWidth: 2, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  resetText: { fontFamily: fonts.black, fontSize: 22, color: colors.text, marginTop: -2 },
});
