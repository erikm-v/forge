import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { G, Rect } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import { fx, play, preloadSfx } from '@/src/audio/sfx';
import { BriefCard, GameRoot, HintBar, ResultCard, Toast, useToast } from '../shared/GameShell';
import { useGameLoop, useSceneDrag, type Pt } from '../shared/scene';
import { findVariant } from '../variants';
import type { GameResult } from '../types';
import { plungerVariants } from './variants';
import { TANK, TRAP, VBH, VBW, copy, down, freshSim, move, rackPos, stars, tick, up, type Sim, type ToolId } from './sim';
import { DoubleScene, Rack, SinkScene, TankScene, ToiletScene, ToolIcon, TrapScene, TubScene } from './art';
import { PlungerDemo } from './PlungerDemo';

type Props = { variant?: string; title: string; instruction: string; onComplete: (r: GameResult) => void };

const TOOL_INFO: Partial<Record<ToolId, string>> = {
  cup: 'hf-cup-plunger',
  flange: 'hf-flange-plunger',
  auger: 'hf-drain-snake',
  closet: 'hf-toilet-auger',
  zip: 'hf-zip-tool',
};

export function PlungerGame({ variant, title, instruction, onComplete }: Props) {
  const vr = findVariant(plungerVariants, variant);
  const sim = useRef<Sim>(freshSim(vr));
  const [phase, setPhase] = useState<'brief' | 'play' | 'won' | 'failed'>('brief');
  const [failText, setFailText] = useState('');
  const { toast, show } = useToast();
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const lastSec = useRef(0);
  const [, setSec] = useState(0);

  useEffect(() => {
    preloadSfx(['pickup', 'drop', 'step', 'wrong', 'clunk', 'creak', 'thud', 'whoosh', 'ratchet', 'tap', 'correct', 'beep', 'win', 'fail']);
  }, []);

  const toastCd = useRef(0);
  const say = (text: string, tone: 'good' | 'bad' | 'info', force = false) => {
    if (toastCd.current > 0 && !force) return;
    toastCd.current = 1.2;
    show(text, tone, tone === 'bad' ? 2600 : 2000);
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
    for (const id of s.rack) {
      const r = rackPos(s, id);
      if (Math.abs(p.x - r.x) < 32 && Math.abs(p.y - r.y) < 36) return TOOL_INFO[id] ?? null;
    }
    if (s.scene === 'tank') {
      if (Math.abs(p.x - TANK.ovfX) < 12 && p.y > TANK.ovfTop && p.y < TANK.y + TANK.h) return 'hf-overflow-tube';
      if (Math.abs(p.x - TANK.fillX) < 12 && p.y > 160 && p.y < TANK.y + TANK.h) return 'hf-fill-valve';
    }
    if (s.scene === 'trap' && (Math.hypot(p.x - TRAP.nutA.x, p.y - TRAP.nutA.y) < 22 || Math.hypot(p.x - TRAP.nutB.x, p.y - TRAP.nutB.y) < 22)) return 'hf-slip-nut';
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
    if (vr?.timeLimit) {
      const sec = Math.ceil(sim.current.timeLeft);
      if (sec !== lastSec.current) {
        lastSec.current = sec;
        setSec(sec);
        if (sec <= 10 && sec > 0 && phaseRef.current === 'play') play('beep', 0.4);
      }
    }
  }, phase !== 'brief');

  const restart = () => {
    sim.current = freshSim(vr);
    phaseRef.current = 'play';
    setPhase('play');
  };

  const s = sim.current;
  if (__DEV__) (globalThis as { __forgePlunger?: unknown }).__forgePlunger = { sim: s };
  const t = s.t;
  const c = copy(s);
  const st = stars(s);
  const heldTool = s.held?.kind === 'tool' ? s.held : null;
  const oldFl = s.held?.kind === 'oldFlapper' ? s.held : null;
  const gunk = s.held?.kind === 'gunk' ? s.held : null;

  return (
    <GameRoot bg="#151B21">
      <HintBar
        title={`${s.idx + 1}/${s.jobs.length} · ${c.title}`}
        hint={phase === 'play' ? c.hint : ''}
        step={s.idx}
        total={s.jobs.length}
        tone={s.resolved ? 'good' : s.job === 'overflow' && !s.cleared ? 'warn' : 'normal'}
        accent="#A98BF5"
        right={
          phase === 'play' ? (
            <View style={styles.right}>
              {!!vr?.timeLimit && <Text style={[styles.timer, s.timeLeft <= 20 && { color: colors.red }]}>{Math.ceil(s.timeLeft)}s</Text>}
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
            <Rect x={-800} y={-800} width={VBW + 1600} height={VBH + 1600} fill="#151B21" />
            {s.scene === 'sink' && <SinkScene s={s} t={t} />}
            {s.scene === 'double' && <DoubleScene s={s} t={t} />}
            {s.scene === 'toilet' && <ToiletScene s={s} t={t} />}
            {s.scene === 'tank' && <TankScene s={s} t={t} />}
            {s.scene === 'tub' && <TubScene s={s} t={t} />}
            {s.scene === 'trap' && <TrapScene s={s} t={t} />}
            <Rack s={s} held={heldTool?.id ?? null} />
            {heldTool && <ToolIcon id={heldTool.id} x={heldTool.x} y={heldTool.y} s={1.25} />}
            {oldFl && <ToolIcon id="flapperNew" x={oldFl.x} y={oldFl.y} s={1.1} />}
            {gunk && (
              <G>
                <Rect x={gunk.x - 14} y={gunk.y - 9} width={28} height={18} rx={9} fill="#6A4A2A" stroke="#0C1014" strokeWidth={2} />
              </G>
            )}
          </Svg>
        )}
        <Toast toast={toast} />
      </View>

      {phase === 'brief' && (
        <BriefCard
          kicker={vr ? `CLOGS · ${vr.tag.toUpperCase()}` : 'HOME · PLUMBING'}
          title={vr?.title ?? title}
          accent="#A98BF5"
          visual={<PlungerDemo />}
          bullets={
            vr?.bullets
              ? [...vr.bullets.slice(0, 2), 'Drag tools from the rack onto the job']
              : ['Drag the right plunger from the rack onto the drain', 'Drag its handle: gentle first push, then firm strokes', instruction || 'Never flush a clogged toilet']
          }
          cta="Start"
          onStart={restart}
        />
      )}
      {phase === 'won' && (
        <ResultCard
          success
          title="Flowing again"
          stars={st}
          notes={[s.mistakes === 0 ? 'No wrong moves.' : `${s.mistakes} wrong move${s.mistakes === 1 ? '' : 's'}.`, vr?.winNote ?? 'Right plunger, sealed openings, gentle then firm. Never chemicals.']}
          visual={<PlungerDemo done />}
          onDone={() => onComplete({ stars: st, score: Math.round((st / 3) * 100) })}
          onRetry={restart}
        />
      )}
      {phase === 'failed' && (
        <ResultCard success={false} title="Mess" stars={0} notes={[failText]} visual={<PlungerDemo />} onDone={() => onComplete({ stars: 0, score: 0 })} onRetry={restart} />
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
