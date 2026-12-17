import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Rect } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import { fx, play, preloadSfx } from '@/src/audio/sfx';
import { BriefCard, GameRoot, HintBar, ResultCard, Toast, useToast } from '../shared/GameShell';
import { useGameLoop, useSceneDrag, type Pt } from '../shared/scene';
import { findVariant } from '../variants';
import type { GameResult } from '../types';
import { shutoffVariants } from './variants';
import { SPOTS, VBH, VBW, copy, down, freshSim, helpAt, move, mx, phoneOutside, spotAt, stars, tick, up, type Sim, type Spot } from './sim';
import { CloseUp, DmgMeter, House, HouseLabels, Person, Txt } from './art';
import { ShutoffDemo } from './ShutoffDemo';

type Props = { variant?: string; title: string; instruction: string; onComplete: (r: GameResult) => void };

const INFO: Partial<Record<Spot, string>> = {
  main: 'hf-water-main',
  meter: 'hf-water-meter',
  curb: 'hf-curb-stop',
  heaterValve: 'hf-heater-inlet',
  panel: 'hf-breaker-panel',
  toilet: 'hf-fixture-shutoff',
};

export function ShutoffGame({ variant, title, instruction, onComplete }: Props) {
  const vr = findVariant(shutoffVariants, variant);
  const sim = useRef<Sim>(freshSim(vr));
  const [phase, setPhase] = useState<'brief' | 'play' | 'won' | 'failed'>('brief');
  const [failText, setFailText] = useState('');
  const { toast, show } = useToast();
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  useEffect(() => {
    preloadSfx(['pickup', 'drop', 'step', 'wrong', 'clunk', 'creak', 'snap', 'ratchet', 'correct', 'beep', 'whoosh', 'win', 'fail']);
  }, []);

  const toastCd = useRef(0);
  const say = (text: string, tone: 'good' | 'bad' | 'info', force = false) => {
    if (toastCd.current > 0 && !force) return;
    toastCd.current = 1.2;
    show(text, tone, tone === 'bad' ? 2600 : 1900);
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
      } else if (e.type === 'info') say(e.text, 'info');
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
    if (s.close) return null;
    const k = spotAt(s, p);
    return k && (k === 'meter' || k === 'curb' || k === 'panel') ? (INFO[k] ?? null) : null;
  };

  const { bind, size, fit } = useSceneDrag(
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
  if (__DEV__) {
    (globalThis as { __forgeShutoff?: unknown }).__forgeShutoff = { sim: s, fit: { s: fit.s, ox: fit.ox, oy: fit.oy }, spots: SPOTS };
  }
  const t = s.t;
  const pulse = 0.5 + 0.5 * Math.sin(t * 5);
  const X = (x: number) => mx(s, x);
  const c = copy(s);
  const help = phase === 'play' ? helpAt(s) : null;
  const st = stars(s);
  const mirror = !!vr?.mirror;
  const held = s.held;
  const heldPerson = held?.kind === 'person' ? held.i : -1;

  return (
    <GameRoot bg="#151B21">
      <HintBar
        title={`${s.idx + 1}/${s.incidents.length} · ${c.title}`}
        hint={phase === 'play' ? c.hint : ''}
        step={s.idx}
        total={s.incidents.length}
        tone={phase === 'play' && !s.resolved && s.dmg > 0.6 ? 'warn' : s.resolved ? 'good' : 'normal'}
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
            <Rect x={-800} y={-800} width={VBW + 1600} height={800 + 390} fill={vr?.dark ? '#0E131A' : '#1C2836'} />
            <G transform={mirror ? `translate(${VBW} 0) scale(-1 1)` : undefined}>
              <House s={s} t={t} />
              {s.inc === 'gas' &&
                s.people.map((q, i) => (i === heldPerson ? null : <Person key={q.id} x={q.x} y={q.y} kid={q.id === 'kid'} t={t} />))}
            </G>
            <HouseLabels s={s} X={X} />
            {phoneOutside(s) && !s.called && (
              <G>
                <Circle cx={X(SPOTS.phoneOut.x)} cy={SPOTS.phoneOut.y} r={22 + pulse * 4} fill={colors.green} opacity={0.25} />
                <Rect x={X(SPOTS.phoneOut.x) - 10} y={SPOTS.phoneOut.y - 16} width={20} height={32} rx={4} fill="#2A2F35" stroke="#0C1014" strokeWidth={2.5} />
                <Rect x={X(SPOTS.phoneOut.x) - 7} y={SPOTS.phoneOut.y - 12} width={14} height={20} fill={colors.green} />
                <Txt x={X(SPOTS.phoneOut.x)} y={SPOTS.phoneOut.y - 24} text="CALL" size={11} color={colors.green} />
              </G>
            )}
            {vr?.dark && !s.close && (
              <G pointerEvents="none">
                <Circle cx={s.light.x} cy={s.light.y} r={80 + 900} fill="none" stroke="#05070A" strokeWidth={1800} opacity={0.95} />
                <Circle cx={s.light.x} cy={s.light.y} r={80} fill="none" stroke="#05070A" strokeWidth={26} opacity={0.5} />
              </G>
            )}
            {heldPerson >= 0 && (
              <G transform={mirror ? `translate(${VBW} 0) scale(-1 1)` : undefined}>
                <Person x={s.people[heldPerson].x} y={s.people[heldPerson].y} kid={s.people[heldPerson].id === 'kid'} lift t={t} />
              </G>
            )}
            {help && <Circle cx={help.x} cy={help.y} r={22 + pulse * 7} fill="none" stroke="#FFFFFF" strokeWidth={3} opacity={0.75 - pulse * 0.4} />}
            {phase === 'play' && <DmgMeter s={s} x={110} y={8} w={180} />}
            <CloseUp s={s} t={t} />
          </Svg>
        )}
        <Toast toast={toast} />
      </View>

      {phase === 'brief' && (
        <BriefCard
          kicker={vr ? `SHUTOFFS · ${vr.tag.toUpperCase()}` : 'HOME · EMERGENCIES'}
          title={vr?.title ?? title}
          accent="#A98BF5"
          visual={<ShutoffDemo />}
          bullets={
            vr?.bullets
              ? [...vr.bullets.slice(0, 2), 'Tap valves to open a close-up']
              : ['Tap a valve to zoom in, then turn it by dragging around it', 'Wheel: clockwise. Lever: across the pipe', instruction || 'Gas smell: touch nothing, get out, call outside']
          }
          cta="Start"
          onStart={restart}
        />
      )}
      {phase === 'won' && (
        <ResultCard
          success
          title="House saved"
          stars={st}
          notes={[s.mistakes === 0 ? 'No wrong moves.' : `${s.mistakes} wrong move${s.mistakes === 1 ? '' : 's'}.`, vr?.winNote ?? 'Know your main, your fixture stops, and when to just get out.']}
          visual={<ShutoffDemo done />}
          onDone={() => onComplete({ stars: st, score: Math.round((st / 3) * 100) })}
          onRetry={restart}
        />
      )}
      {phase === 'failed' && (
        <ResultCard
          success={false}
          title="That went badly"
          stars={0}
          notes={[failText]}
          visual={<ShutoffDemo />}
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
