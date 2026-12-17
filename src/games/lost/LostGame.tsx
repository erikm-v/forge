import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import { fx, play, preloadSfx } from '@/src/audio/sfx';
import { BriefCard, GameRoot, HintBar, ResultCard, Toast, useToast } from '../shared/GameShell';
import { useGameLoop, useSceneDrag, type Pt } from '../shared/scene';
import { findVariant } from '../variants';
import type { GameResult } from '../types';
import { lostVariants } from './variants';
import { bars, BOULDERS, CREEK, distToPath, down, freshSim, MAP_H, move, phoneAction, STAGE_COPY, stageIndex, tickSim, up, VBH, VBW, type Sim } from './lostSim';
import { LostScene } from './art';
import { LostDemo } from './LostDemo';

type Props = { variant?: string; title: string; instruction: string; onComplete: (r: GameResult) => void };

export function LostGame({ variant, title, instruction, onComplete }: Props) {
  const vr = findVariant(lostVariants, variant);
  const sim = useRef<Sim>(freshSim(vr));
  const [phase, setPhase] = useState<'brief' | 'play' | 'won' | 'failed'>('brief');
  const [failText, setFailText] = useState('');
  const { toast, show } = useToast();
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const whistleT = useRef(0);

  useEffect(() => {
    preloadSfx(['pickup', 'drop', 'tap', 'wrong', 'correct', 'thud', 'whoosh', 'step', 'beep', 'win', 'fail']);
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
        show(e.text, 'bad', 2800);
      } else if (e.type === 'fail') fail(e.text);
      else if (e.type === 'info') show(e.text, 'info', 2200);
      else if (e.type === 'good') show(e.text, 'good', 2000);
      else if (e.type === 'advance') {
        if (e.stage === 'won') {
          phaseRef.current = 'won';
          setPhase('won');
        } else fx.step();
      }
    }
  };

  const info = (p: Pt): string | null => {
    if (p.y >= MAP_H) return null;
    if (p.y > 340 && distToPath(p, CREEK) < 34) return 'nv-drainage';
    if (BOULDERS.some((b) => Math.hypot(b.x - p.x, b.y - p.y) < 16)) return 'nv-lee';
    return null;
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
    const s = sim.current;
    if (phaseRef.current === 'brief') return;
    tickSim(s, dt, phaseRef.current === 'play');
    // whistle tone while held
    if (s.held?.kind === 'whistle') {
      whistleT.current -= dt;
      if (whistleT.current <= 0) {
        play('beep', 0.9);
        whistleT.current = 0.22;
      }
    } else whistleT.current = 0;
    drain();
  }, phase !== 'brief');

  const restart = () => {
    sim.current = freshSim(vr);
    phaseRef.current = 'play';
    setPhase('play');
  };

  const s = sim.current;
  if (__DEV__) {
    (globalThis as { __forgeLost?: unknown }).__forgeLost = { sim: s, fit: { s: fit.s, ox: fit.ox, oy: fit.oy } };
  }
  const pulse = 0.5 + 0.5 * Math.sin(s.t * 5);
  const copy = STAGE_COPY[s.stage];
  const stars = Math.max(1, 3 - Math.ceil(s.mistakes / 2));
  const phoneDo = (a: 'call' | 'text' | 'airplane' | 'close') => {
    phoneAction(sim.current, a);
    play('tap', 0.6);
    drain();
  };
  const b = bars(s);

  return (
    <GameRoot bg="#0B1013">
      <HintBar
        title={copy.title}
        hint={phase === 'play' ? copy.hint : ''}
        step={stageIndex(s)}
        total={s.stages.length}
        accent="#6E8BFF"
        tone={s.darkMin - s.min < 20 && s.stage !== 'rescue' ? 'warn' : 'normal'}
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
            <LostScene s={s} pulse={pulse} />
          </Svg>
        )}
        <Toast toast={toast} />
      </View>
      {phase === 'play' && s.phoneOpen && (
        <View style={styles.phoneWrap} pointerEvents="box-none">
          <View style={styles.phone}>
            <View style={styles.phoneTop}>
              <Text style={styles.phoneStat}>{s.airplane ? 'Airplane' : b === 0 ? 'No service' : `${'|'.repeat(b)} ${b} bar${b > 1 ? 's' : ''}`}</Text>
              <Text style={[styles.phoneStat, s.battery < 10 && { color: colors.red }]}>{Math.ceil(s.battery)}%</Text>
            </View>
            <Text style={styles.phoneMsg} numberOfLines={3}>
              {s.phoneMsg || (s.battery <= 0 ? 'Dead.' : 'Emergency: 911')}
            </Text>
            <View style={styles.phoneRow}>
              <PhoneBtn label="Call 911" onPress={() => phoneDo('call')} disabled={s.battery <= 0} />
              <PhoneBtn label="Text 911" onPress={() => phoneDo('text')} disabled={s.battery <= 0} />
            </View>
            <View style={styles.phoneRow}>
              <PhoneBtn label={s.airplane ? 'Airplane: ON' : 'Airplane: off'} onPress={() => phoneDo('airplane')} disabled={s.battery <= 0} on={s.airplane} />
              <PhoneBtn label="Close" onPress={() => phoneDo('close')} />
            </View>
          </View>
        </View>
      )}

      {phase === 'brief' && (
        <BriefCard
          kicker={vr ? `LOST · ${vr.tag.toUpperCase()}` : 'NAVIGATE · LOST'}
          title={vr?.title ?? title}
          accent="#6E8BFF"
          visual={<LostDemo />}
          bullets={
            vr?.bullets
              ? [...vr.bullets.slice(0, 2), 'STOP first: Stop, Think, Observe, Plan']
              : ['STOP: Stop, Think, Observe, Plan', 'Someone has your plan: stay put, get visible', instruction || 'Shelter before dark. Answer searchers: 3 blasts']
          }
          cta="I'm lost"
          onStart={restart}
        />
      )}
      {phase === 'won' && (
        <ResultCard
          success
          title={s.noPlan ? 'Back on the trail' : 'Found'}
          stars={stars}
          notes={[s.mistakes === 0 ? 'No risky calls.' : `${s.mistakes} risky call${s.mistakes === 1 ? '' : 's'}.`, vr?.winNote ?? 'Stopped, stayed put, got visible, sheltered, answered with three blasts.']}
          visual={<LostDemo done />}
          onDone={() => onComplete({ stars, score: Math.round((stars / 3) * 100) })}
          onRetry={restart}
        />
      )}
      {phase === 'failed' && (
        <ResultCard
          success={false}
          title="Not found yet"
          stars={0}
          notes={[failText, 'STOP. Stay put if someone knows. Be big, bright and loud.']}
          visual={<LostDemo />}
          onDone={() => onComplete({ stars: 0, score: 0 })}
          onRetry={restart}
        />
      )}
    </GameRoot>
  );
}

function PhoneBtn({ label, onPress, disabled, on }: { label: string; onPress: () => void; disabled?: boolean; on?: boolean }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} disabled={disabled} style={[styles.pbtn, on && { backgroundColor: colors.green }, disabled && { opacity: 0.4 }]}>
      <Text style={[styles.pbtnText, on && { color: '#0C1014' }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scene: { flex: 1, minHeight: 0, width: '100%', position: 'relative' },
  reset: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.surfaceHi, borderWidth: 2, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  resetText: { fontFamily: fonts.black, fontSize: 22, color: colors.text, marginTop: -2 },
  phoneWrap: { position: 'absolute', top: 150, left: 0, right: 0, alignItems: 'center', zIndex: 30 },
  phone: { width: 250, backgroundColor: '#11161B', borderRadius: 22, borderWidth: 4, borderColor: '#2A333C', padding: 12, gap: 8 },
  phoneTop: { flexDirection: 'row', justifyContent: 'space-between' },
  phoneStat: { fontFamily: fonts.heavy, fontSize: 13, color: colors.textDim },
  phoneMsg: { fontFamily: fonts.bold, fontSize: 14, color: colors.text, minHeight: 54, lineHeight: 18 },
  phoneRow: { flexDirection: 'row', gap: 8 },
  pbtn: { flex: 1, backgroundColor: colors.surfaceHi, borderRadius: 12, paddingVertical: 10, alignItems: 'center', borderWidth: 2, borderColor: colors.border },
  pbtnText: { fontFamily: fonts.heavy, fontSize: 14, color: colors.text },
});
