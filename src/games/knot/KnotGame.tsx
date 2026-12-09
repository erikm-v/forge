import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, G, Path, Pattern, Rect, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import type { KnotChallenge } from '@/src/modules/types';
import { fx, play, preloadSfx, stopLoops } from '@/src/audio/sfx';
import { BriefCard, GameRoot, HintBar, ResultCard, Toast, useToast } from '../shared/GameShell';
import { smoothPath } from '../shared/rope';
import { RopeStrand } from '../shared/RopeStrand';
import { useGameLoop, useSceneDrag } from '../shared/scene';
import { ANCHOR, drag, eyeHandle, freshSim, grab, guidePts, handle, holeOutline, LOOP_RANGE, loopSize, release, ROPE_W, shape, STAGES, tailReady, tickSim, VBH, VBW, type Sim, type Stage } from './knotSim';
import type { Pt } from '../shared/scene';
import { findVariant } from '../variants';
import { knotVariants } from './variants';
import type { GameResult } from '../types';
import { BowlineDemo } from './BowlineDemo';

type Props = { challenge: KnotChallenge; onComplete: (r: GameResult) => void };

const COPY: Record<Stage, { title: string; hint: string }> = {
  hole: { title: '1 · Make the hole', hint: 'Drag the rope up over itself' },
  up: { title: '2 · Up the hole', hint: 'Bring the end UP through it' },
  tree: { title: '3 · Around the tree', hint: 'Round the back of the tree' },
  down: { title: '4 · Back down', hint: 'DOWN through the hole again' },
  set: { title: '5 · Set it', hint: 'Pull the end, then the loop' },
  won: { title: 'Bowline tied', hint: '' },
};

const OUT = '#0C1014';
const ROPE = '#E8C07A';
const ROPE_HI = '#F7E0B0';

export function KnotGame({ challenge, onComplete }: Props) {
  const vr = findVariant(knotVariants, challenge.variant);
  /** the sim is built one way round; mirror variants flip it on screen (and flip the hand back) */
  const mir = (p: Pt): Pt => (vr?.mirror ? { x: VBW - p.x, y: p.y } : p);
  const sim = useRef<Sim>(freshSim(vr));
  const [phase, setPhase] = useState<'brief' | 'play' | 'won' | 'failed'>('brief');
  const [failText, setFailText] = useState('');
  const [timeLeft, setTimeLeft] = useState(vr?.timeLimit ?? 0);
  const clock = useRef(vr?.timeLimit ?? 0);
  const [stage, setStage] = useState<Stage>('hole');
  const { toast, show } = useToast();
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  useEffect(() => {
    preloadSfx(['pickup', 'drop', 'step', 'wrong', 'creak', 'whoosh', 'win']);
    return () => stopLoops();
  }, []);

  const toastCd = useRef(0);
  const toastOnce = (text: string, tone: 'good' | 'bad' | 'info') => {
    if (toastCd.current > 0) return;
    toastCd.current = 1.8;
    show(text, tone);
  };

  const fail = (text: string) => {
    if (phaseRef.current !== 'play') return;
    release(sim.current);
    phaseRef.current = 'failed';
    setFailText(text);
    setPhase('failed');
  };

  const mistake = (text: string) => {
    if (vr?.maxMistakes !== undefined && sim.current.mistakes > vr.maxMistakes) {
      fail(vr.maxMistakes === 0 ? 'Wrong move — one shot, no second chances' : 'Too many wrong moves');
      return;
    }
    fx.bad();
    toastCd.current = 0;
    toastOnce(text, 'bad');
  };

  const advance = (next: Stage) => {
    setStage(next);
    if (next === 'won') {
      setPhase('won');
      return;
    }
    fx.step();
    if (next === 'up') show('Rabbit hole made', 'good');
  };

  /** glossary key of whatever is under a screen point (uses the live rope, so moving parts are found) */
  const infoAt = (p: Pt): string | null => {
    const sm = sim.current;
    const near = (q: Pt, r: number) => Math.hypot(p.x - q.x, p.y - q.y) <= r;
    const hasBand = !!vr && (vr.loopMin !== undefined || vr.loopMax !== undefined);
    if (hasBand && loopSize(sm) !== null && sm.stage !== 'won' && p.y > VBH - 86 && p.y < VBH - 52) return 'kn-loop-size';
    if (sm.stage === 'set' && p.y > VBH - 46 && p.y < VBH - 14) return 'kn-tightness';
    const tipP = mir(handle(sm));
    // once the tail is through, the bottom of the loop is what you pull (it sits next to the end)
    if (sm.stage === 'set' && tailReady(sm) && near(mir(eyeHandle(sm)), 26)) return 'kn-loop';
    if (sm.stage === 'hole') {
      if (!vr?.noGuides && near(tipP, 24)) return 'kn-grab';
    } else if (sm.stage !== 'won' && near(tipP, 24)) return 'tail';
    if (sm.stage === 'set' && near(mir(eyeHandle(sm)), 26)) return 'kn-loop';
    const o = holeOutline(sm);
    if (sm.stage !== 'hole' && !vr?.noGuides) {
      const ta = mir(o.tree);
      const x0 = ta.x + (vr?.mirror ? -68 : 14);
      if (p.x >= x0 && p.x <= x0 + 54 && p.y >= ta.y - 40 && p.y <= ta.y - 22) return 'kn-tree';
    }
    if ((p.x >= 150 && p.x <= 210 && p.y <= 26) || near({ x: ANCHOR.x, y: ANCHOR.y - 6 }, 17)) return 'kn-post';
    const pts = shape(sm).pts.map(mir);
    let bi = -1;
    let bd = 14;
    pts.forEach((q, i) => {
      const dd = Math.hypot(p.x - q.x, p.y - q.y);
      if (dd < bd) {
        bd = dd;
        bi = i;
      }
    });
    if (bi >= 0) return bi / pts.length < 0.3 ? 'standing-part' : 'kn-rope';
    if (sm.stage !== 'hole') {
      const poly = o.poly.map(mir);
      let inside = false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        if (poly[i].y > p.y !== poly[j].y > p.y && p.x < ((poly[j].x - poly[i].x) * (p.y - poly[i].y)) / (poly[j].y - poly[i].y) + poly[i].x) inside = !inside;
      }
      if (inside) return 'kn-hole';
    }
    return null;
  };

  const { bind, size } = useSceneDrag(
    VBW,
    VBH,
    {
      info: infoAt,
      onDown: (p) => {
        const r = grab(sim.current, mir(p));
        if (r === 'ok') {
          play('pickup', 0.5);
          return true;
        }
        if (r === 'knot') toastOnce(sim.current.stage === 'hole' ? 'Grab the glowing spot' : sim.current.stage === 'set' ? 'Grab the end or the bottom of the loop' : 'Move the end — the rest follows', 'info');
        return false;
      },
      onMove: (p) => drag(sim.current, mir(p)),
      onUp: () => {
        if (sim.current.held) play('drop', 0.25);
        release(sim.current);
      },
    },
    phase === 'play',
  );

  useGameLoop((dt) => {
    const sm = sim.current;
    toastCd.current = Math.max(0, toastCd.current - dt);
    if (phaseRef.current === 'brief') return;
    const events = tickSim(sm, dt, phaseRef.current === 'play');
    for (const e of events) {
      if (e.type === 'advance') advance(e.stage);
      else if (e.type === 'mistake') mistake(e.text);
      else if (e.type === 'info') toastOnce(e.text, 'info');
      else if (e.type === 'fail') fail(e.text);
      else play(e.name, e.vol);
    }
    if (vr?.timeLimit && phaseRef.current === 'play') {
      const before = Math.ceil(clock.current);
      clock.current = Math.max(0, clock.current - dt);
      const now = Math.ceil(clock.current);
      if (now !== before) {
        setTimeLeft(now);
        if (now <= 5 && now > 0) play('beep', 0.4);
      }
      if (clock.current <= 0) fail('Out of time');
    }
  }, phase !== 'brief');

  const restart = () => {
    sim.current = freshSim(vr);
    clock.current = vr?.timeLimit ?? 0;
    setTimeLeft(clock.current);
    setStage('hole');
    phaseRef.current = 'play';
    setPhase('play');
  };

  const s = sim.current;
  // dev-only hook so automated browser tests can read the rope state
  if (__DEV__) (globalThis as { __forgeKnot?: unknown }).__forgeKnot = { sim: s, guide: () => (guidePts(s) ?? []).map(mir), handle: () => mir(handle(s)), eye: () => mir(eyeHandle(s)) };
  const t = Date.now() / 1000;
  const sh = shape(s);
  const ropePts = sh.pts.map(mir);

  const ho = holeOutline(s);
  const poly = ho.poly.map(mir);
  const c = s.stage !== 'hole' ? mir(ho.c) : null;
  const treeAt = mir(ho.tree);
  const tip = mir(handle(s));
  const eh = mir(eyeHandle(s));
  const dash = -((t * 40) % 24);
  const gp = phase === 'play' && !vr?.noGuides ? guidePts(s) : null;
  const guide = gp && gp.length > 1 ? smoothPath(gp.map(mir)) : null;
  const pulse = 0.5 + 0.5 * Math.sin(t * 5);
  const holding = !!s.held;
  const grabHint = phase === 'play' && !vr?.noGuides && s.stage === 'hole' && !holding ? tip : null;
  const pullHint = phase === 'play' && !vr?.noGuides && s.stage === 'set' && tailReady(s) && s.held !== 'eye';
  const copy = COPY[stage];
  const stars = Math.max(1, 3 - s.mistakes);
  const labels = !vr?.noGuides;
  const ls = loopSize(s);
  const loopBand = vr && (vr.loopMin !== undefined || vr.loopMax !== undefined) ? { lo: vr.loopMin ?? LOOP_RANGE.lo, hi: vr.loopMax ?? LOOP_RANGE.hi } : null;
  const span = LOOP_RANGE.hi - LOOP_RANGE.lo;
  const bandX = (v: number) => 20 + (Math.max(0, Math.min(span, v - LOOP_RANGE.lo)) / span) * (VBW - 40);
  const light = s.held === 'eye' ? eh : tip;

  return (
    <GameRoot bg="#1C1510">
      <HintBar
        title={copy.title}
        hint={copy.hint}
        step={STAGES.indexOf(stage)}
        total={STAGES.length}
        accent={colors.green}
        right={
          phase === 'play' ? (
            <View style={styles.right}>
              {!!vr?.timeLimit && <Text style={[styles.timer, timeLeft <= 5 && { color: colors.red }]}>{timeLeft}s</Text>}
            <Pressable accessibilityRole="button" accessibilityLabel="Reset rope" onPress={restart} style={styles.reset} hitSlop={8}>
              <Text style={styles.resetText}>↺</Text>
            </Pressable>
            </View>
          ) : null
        }
      />
      <View style={styles.scene} {...bind}>
        {size.w > 0 && (
          <Svg width={size.w} height={size.h} viewBox={`0 0 ${VBW} ${VBH}`}>
            <Defs>
              <Pattern id="grain" width={60} height={16} patternUnits="userSpaceOnUse">
                <Rect width={60} height={16} fill="#6B4A2E" />
                <Path d="M0,8 Q15,4 30,8 T60,8" stroke="#5C3E25" strokeWidth={2} fill="none" />
              </Pattern>
            </Defs>
            {/* table (oversized so letterboxing never shows) */}
            <Rect x={-600} y={-600} width={VBW + 1200} height={VBH + 1200} fill="url(#grain)" />
            {/* post + ring the standing part is tied to */}
            <Rect x={150} y={-20} width={60} height={46} rx={6} fill="#4A3321" stroke={OUT} strokeWidth={3} />
            <Circle cx={ANCHOR.x} cy={ANCHOR.y - 6} r={12} fill="none" stroke={OUT} strokeWidth={8} />
            <Circle cx={ANCHOR.x} cy={ANCHOR.y - 6} r={12} fill="none" stroke="#B8C2CC" strokeWidth={4} />

            {/* tree label on standing part */}
            {c && labels && (
              <G>
                <Rect x={treeAt.x + (vr?.mirror ? -68 : 14)} y={treeAt.y - 40} width={54} height={18} rx={9} fill={colors.green} stroke={OUT} strokeWidth={2} />
                <SvgText x={treeAt.x + (vr?.mirror ? -41 : 41)} y={treeAt.y - 27} fontSize={10} fontFamily={fonts.heavy} fill={OUT} textAnchor="middle">
                  TREE
                </SvgText>
              </G>
            )}

            {/* hole fill */}
            {c && (
              <Path d={smoothPath(poly) + ' Z'} fill={s.stage === 'up' || s.stage === 'down' ? `rgba(123,198,45,${0.18 + pulse * 0.2})` : 'rgba(0,0,0,0.25)'} />
            )}

            {/* rope, drawn in depth order */}
            <RopeStrand pts={ropePts} z={sh.z} width={ROPE_W} color={ROPE} hi={ROPE_HI} outline={OUT} />

            {/* guide: the path to follow */}
            {guide && (
              <G>
                <Path d={guide} stroke="#FFFFFF" strokeWidth={4} strokeLinejoin="round" strokeDasharray="10 8" strokeDashoffset={dash} fill="none" strokeLinecap="round" opacity={0.85} />
              </G>
            )}
            {c && labels && (s.stage === 'up' || s.stage === 'down') && (
              <SvgText x={c.x} y={c.y + 4} fontSize={10} fontFamily={fonts.heavy} fill="#FFFFFF" textAnchor="middle" opacity={0.9}>
                HOLE
              </SvgText>
            )}

            {/* grab hint for the first move */}
            {grabHint && (
              <G>
                <Circle cx={grabHint.x} cy={grabHint.y} r={14 + pulse * 8} fill="none" stroke="#FFFFFF" strokeWidth={3} opacity={0.8 - pulse * 0.4} />
                <SvgText x={grabHint.x + 24} y={grabHint.y + 4} fontSize={11} fontFamily={fonts.heavy} fill="#FFFFFF">
                  GRAB
                </SvgText>
              </G>
            )}

            {/* rabbit on the working end */}
            {s.stage !== 'hole' && s.stage !== 'won' && (
              <G transform={`translate(${tip.x},${tip.y})`}>
                <Circle r={s.held === 'end' ? 17 : 14} fill="rgba(255,255,255,0.12)" stroke="#FFFFFF" strokeWidth={2} strokeDasharray="4 4" />
                <G transform="translate(14,-18) scale(0.9)">
                  <Path d="M-4,-6 Q-6,-18 -2,-18 Q0,-12 -1,-6 Z" fill="#F2E6D8" stroke={OUT} strokeWidth={1.5} />
                  <Path d="M2,-6 Q2,-19 6,-17 Q6,-11 3,-6 Z" fill="#F2E6D8" stroke={OUT} strokeWidth={1.5} />
                  <Circle r={7} fill="#F2E6D8" stroke={OUT} strokeWidth={1.8} />
                  <Circle cx={-2.4} cy={-1} r={1.2} fill={OUT} />
                  <Circle cx={2.4} cy={-1} r={1.2} fill={OUT} />
                  <Circle cx={0} cy={2} r={1.2} fill="#F0A0A0" />
                </G>
              </G>
            )}

            {/* set: pull the loop down */}
            {(pullHint || s.held === 'eye') && (
              <G>
                <Circle cx={eh.x} cy={eh.y} r={s.held === 'eye' ? 17 : 14 + pulse * 4} fill="rgba(255,255,255,0.12)" stroke="#FFFFFF" strokeWidth={2.5} strokeDasharray="4 4" />
                {s.held !== 'eye' && <Path d={`M${eh.x},${eh.y + 22} l0,${18 + pulse * 8} m-8,-8 l8,8 l8,-8`} stroke="#FFFFFF" strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={0.85} />}
              </G>
            )}

            {/* darkness: one pool of light around what you're working */}
            {vr?.dark && (
              <G pointerEvents="none">
                <Circle cx={light.x} cy={light.y} r={70 + 700} fill="none" stroke="#05070A" strokeWidth={1400} opacity={0.97} />
                <Circle cx={light.x} cy={light.y} r={70} fill="none" stroke="#05070A" strokeWidth={24} opacity={0.6} />
                <Circle cx={ANCHOR.x} cy={ANCHOR.y - 6} r={4} fill="#B8C2CC" opacity={0.7} />
              </G>
            )}

            {/* loop size target */}
            {loopBand && ls !== null && s.stage !== 'won' && (
              <G>
                <Rect x={20} y={VBH - 72} width={VBW - 40} height={14} rx={7} fill={OUT} />
                <Rect x={bandX(loopBand.lo)} y={VBH - 72} width={bandX(loopBand.hi) - bandX(loopBand.lo)} height={14} rx={7} fill={colors.green} opacity={0.55} />
                <Rect x={bandX(ls) - 3} y={VBH - 76} width={6} height={22} rx={3} fill="#FFFFFF" stroke={OUT} strokeWidth={2} />
                <SvgText x={VBW / 2} y={VBH - 80} fontSize={11} fontFamily={fonts.heavy} fill="#FFFFFF" textAnchor="middle">
                  LOOP SIZE
                </SvgText>
              </G>
            )}

            {/* set meter */}
            {s.stage === 'set' && (
              <G>
                <Rect x={20} y={VBH - 34} width={VBW - 40} height={16} rx={8} fill={OUT} />
                <Rect x={23} y={VBH - 31} width={(VBW - 46) * s.setProgress} height={10} rx={5} fill={colors.green} />
                <SvgText x={VBW / 2} y={VBH - 40} fontSize={11} fontFamily={fonts.heavy} fill="#FFFFFF" textAnchor="middle">
                  TIGHTNESS
                </SvgText>
              </G>
            )}
          </Svg>
        )}
        <Toast toast={toast} />
      </View>

      {phase === 'brief' && (
        <BriefCard
          kicker={vr ? `BOWLINE · ${vr.tag.toUpperCase()}` : 'ROPE'}
          title={challenge.title}
          accent={colors.green}
          visual={<BowlineDemo width={300} height={220} />}
          bullets={
            vr
              ? [vr.twist, 'Up the hole, around the tree, back down', 'Pull the loop down to set it']
              : ['Drag the rope yourself — loop, pass, wrap', 'Up the hole, around the tree, back down', 'Pull the loop down to set it']
          }
          cta="Tie it"
          onStart={restart}
        />
      )}

      {phase === 'won' && (
        <ResultCard
          success
          title="Bowline set"
          stars={stars}
          notes={[s.mistakes === 0 ? 'Clean tie, first try.' : `${s.mistakes} wrong move${s.mistakes === 1 ? '' : 's'}.`, 'Fixed loop — it won’t slip or tighten.']}
          visual={<BowlineDemo width={300} height={200} finished />}
          onDone={() => onComplete({ stars, score: Math.round((stars / 3) * 100) })}
          onRetry={restart}
        />
      )}
      {phase === 'failed' && (
        <ResultCard
          success={false}
          title="Knot failed"
          stars={0}
          notes={[failText]}
          visual={<BowlineDemo width={300} height={200} />}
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
