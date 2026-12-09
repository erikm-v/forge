import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Path, Rect, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import { fx, loop, play, preloadSfx, stopLoops } from '@/src/audio/sfx';
import { LessonVisual } from '@/src/components/lesson/LessonVisual';
import { BriefCard, GameRoot, HintBar, ResultCard, Toast, useToast } from '../shared/GameShell';
import { smoothPath } from '../shared/rope';
import { useGameLoop, useSceneDrag, type Pt } from '../shared/scene';
import { findVariant } from '../variants';
import type { GameResult } from '../types';
import { hitchVariants } from './variants';
import {
  AXIS_U,
  band,
  CLOVE_STAGES,
  cloveInfo,
  cloveT,
  decoyPts,
  camFor,
  CX,
  drag,
  flyPoint,
  freshSim,
  GROUND,
  grab,
  guide,
  handle,
  hitchHandle,
  isCloveScene,
  isThread,
  release,
  ROPE_W,
  shape,
  STAKE,
  STAND_DIR,
  standHandle,
  TAIL_PULL_DIR,
  TARP_G,
  TAUT_STAGES,
  tautInfo,
  tautT,
  tension,
  tickSim,
  VBH,
  VBW,
  type Sim,
  type Stage,
} from './hitchSim';
import { Backdrop, OUT, Pole, Rain, Stake, Tarp, Tent, T_GROUND } from './art';
import { LayeredRope } from './LayeredRope';

type Props = { variant?: string; title: string; instruction: string; onComplete: (r: GameResult) => void };

const COPY: Record<Stage, { title: string; hint: string }> = {
  'c-wrap1': { title: 'Clove: Wrap', hint: 'Round the pole and behind it' },
  'c-cross': { title: 'Clove: Cross', hint: 'Diagonal OVER the standing part' },
  'c-wrap2': { title: 'Clove: Wrap', hint: 'Round again, the same way' },
  'c-tuck': { title: 'Clove: Tuck', hint: 'End UNDER the X, out the far side' },
  'c-snug': { title: 'Clove: Snug', hint: 'Pull both ends apart' },
  'c-done': { title: 'Clove: Set', hint: 'Now the guy line' },
  't-round': { title: 'Taut: Stake', hint: 'Round the stake and back up' },
  't-in1': { title: 'Taut: Inside', hint: 'Wrap down toward the stake' },
  't-in2': { title: 'Taut: Inside', hint: 'Second wrap, same way round' },
  't-out': { title: 'Taut: Outside', hint: 'Cross up, wrap above, tuck' },
  't-snug': { title: 'Taut: Snug', hint: 'Pull the end to tighten' },
  't-slide': { title: 'Taut: Slide', hint: 'Slide the hitch up till taut' },
  won: { title: 'Pitched', hint: '' },
};

const ROPE_C = { color: '#E8C07A', hi: '#F7E0B0' };
const GUY_C = { color: '#FF8A3D', hi: '#FFC594' };
const WET_C = { color: '#C9733A', hi: '#E2A070' };

export function HitchGame({ variant, title, instruction, onComplete }: Props) {
  void instruction;
  const vr = findVariant(hitchVariants, variant);
  const mir = (p: Pt): Pt => (vr?.mirror ? { x: VBW - p.x, y: p.y } : p);
  /** camera (eases between stages; never moves while you hold the rope) */
  const cam = useRef(camFor('c-wrap1'));
  const camAt = (): Pt => mir({ x: cam.current.x, y: cam.current.y });
  /** canonical scene point -> viewBox point on screen */
  const toScreen = (q: Pt): Pt => {
    const m = mir(q);
    const c = camAt();
    return { x: (m.x - c.x) * cam.current.z + VBW / 2, y: (m.y - c.y) * cam.current.z + VBH / 2 };
  };
  const toCanon = (p: Pt): Pt => {
    const c = camAt();
    return mir({ x: (p.x - VBW / 2) / cam.current.z + c.x, y: (p.y - VBH / 2) / cam.current.z + c.y });
  };
  const camMoving = () => {
    const t = camFor(sim.current.stage);
    return Math.abs(t.z - cam.current.z) > 0.01 || Math.abs(t.x - cam.current.x) > 0.5 || Math.abs(t.y - cam.current.y) > 0.5;
  };
  const sim = useRef<Sim>(freshSim(vr));
  const [phase, setPhase] = useState<'brief' | 'play' | 'won' | 'failed'>('brief');
  const [failText, setFailText] = useState('');
  const [timeLeft, setTimeLeft] = useState(vr?.timeLimit ?? 0);
  const clock = useRef(vr?.timeLimit ?? 0);
  const [stage, setStage] = useState<Stage>('c-wrap1');
  const { toast, show } = useToast();
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  useEffect(() => {
    preloadSfx(['pickup', 'drop', 'step', 'wrong', 'creak', 'whoosh', 'win', 'thud', 'snap', 'beep', 'correct']);
    return () => stopLoops();
  }, []);

  const toastCd = useRef(0);
  const toastOnce = (text: string, tone: 'good' | 'bad' | 'info') => {
    if (toastCd.current > 0) return;
    toastCd.current = 1.6;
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
      fail(vr.maxMistakes === 0 ? `${text}. One shot, run over` : 'Too many wrong wraps');
      return;
    }
    fx.bad();
    toastCd.current = 0;
    toastOnce(text, 'bad');
  };

  const advance = (next: Stage) => {
    setStage(next);
    if (next === 'won') {
      phaseRef.current = 'won';
      setPhase('won');
      return;
    }
    fx.step();
  };

  /** glossary key of whatever is under a screen point (uses live positions and the current camera) */
  const infoAt = (p: Pt): string | null => {
    const sm = sim.current;
    const clv = isCloveScene(sm.stage);
    const guidesOn = !vr?.noGuides && phaseRef.current === 'play';
    const near = (q: Pt, r: number) => Math.hypot(p.x - q.x, p.y - q.y) <= r;
    const inBox = (c: Pt, w: number, h: number) => Math.abs(p.x - c.x) <= w / 2 && Math.abs(p.y - c.y) <= h / 2;
    const lab = (c: Pt, text: string) => inBox(c, text.length * 7 + 16, 20);
    const tInfo = tautInfo(sm);
    const tauNow = tension(sm);
    const bdNow = band(sm);
    // meters and labels sit on top of the scene
    if (sm.stage === 'c-snug' || sm.stage === 't-snug') {
      if (p.x > 30 && p.x < VBW - 30 && p.y > VBH - 48 && p.y < VBH - 12) return 'kn-snug';
    }
    if ((sm.stage === 't-slide' || sm.stage === 'won') && !clv && p.x > 30 && p.x < VBW - 30 && p.y > VBH - 48 && p.y < VBH - 12) return 'kn-tension';
    if (guidesOn) {
      if (clv && (sm.stage === 'c-cross' || sm.stage === 'c-wrap1') && lab(clampX(toScreen({ x: TARP_G.x + 40, y: TARP_G.y - 30 }), 60), 'STANDING PART')) return 'standing-part';
      if (clv && (sm.stage === 'c-wrap2' || sm.stage === 'c-tuck')) {
        const xa = cloveInfo(sm).xAt;
        if (lab(toScreen({ x: xa.x - 26, y: xa.y - 22 }), 'X')) return 'kn-cross';
      }
      if (!clv && sm.stage === 't-slide' && lab(clampX(toScreen({ x: tInfo.fly.x + 70, y: tInfo.fly.y - 24 }), 50), tauNow >= bdNow.lo && tauNow <= bdNow.hi ? 'TAUT' : tauNow > bdNow.hi ? 'TOO TIGHT' : 'SAGGY')) return 'kn-tension';
    }
    // the rope's ends
    if (sm.stage !== 'won' && sm.stage !== 'c-done') {
      if (sm.stage === 'c-snug' && near(toScreen(standHandle(sm)), 24)) return 'standing-part';
      if (near(toScreen(handle(sm)), 24)) return 'tail';
    }
    const c = toCanon(p);
    const z = cam.current.z;
    if (clv) {
      const pwNow = cloveInfo(sm).pw;
      if (Math.hypot(c.x - TARP_G.x, c.y - TARP_G.y) < 14) return 'kn-grommet';
      const ropeNear = shape(sm).pts.some((q) => near(toScreen(q), 12));
      if (ropeNear) return Math.abs(c.x - CX) <= pwNow + 14 ? 'clove-hitch' : 'ridgeline';
      const top = (vr?.poleR ?? 0) > 30 ? -40 : 38;
      if (Math.abs(c.x - CX) <= pwNow + 3 && c.y >= top && c.y <= GROUND + 14) return 'spar';
      // tarp: the triangle left of its corner grommet
      const dx = TARP_G.x + 700;
      const t1 = (c.x + 700) / dx;
      if (c.x <= TARP_G.x && t1 >= 0 && c.y >= -200 + t1 * (TARP_G.y + 200) && c.y <= 600 + t1 * (TARP_G.y - 600)) return 'kn-tarp';
      return null;
    }
    const hc = toScreen(tInfo.center);
    if (sm.stage !== 't-round' && near(hc, 22 * z)) return 'taut-line';
    if (shape(sm).pts.some((q) => near(toScreen(q), 12))) return 'guy-line';
    if (near(toScreen(flyPoint(sm)), 14 * z)) return 'kn-guy-point';
    // stake: a slanted peg ending at the rope
    const topY = STAKE.y - 34;
    const lean = vr?.sand ? Math.max(0, tauNow - 0.85) * 0.5 : 0;
    const dxs = 0.16 + lean;
    const a = { x: STAKE.x + (STAKE.y - topY) * dxs, y: topY };
    const b = { x: STAKE.x - (T_GROUND + 20 - STAKE.y) * dxs, y: T_GROUND + 20 };
    const ab = { x: b.x - a.x, y: b.y - a.y };
    const u = Math.max(0, Math.min(1, ((c.x - a.x) * ab.x + (c.y - a.y) * ab.y) / (ab.x * ab.x + ab.y * ab.y)));
    if (Math.hypot(c.x - (a.x + ab.x * u), c.y - (a.y + ab.y * u)) <= 13) return 'stake';
    // tent: triangle from the left ground corner up to the peak and down to the right
    const f = tInfo.fly;
    const L = { x: f.x - 170, y: T_GROUND };
    const R = { x: f.x + 58, y: T_GROUND };
    const sgn = (p1: Pt, p2: Pt, p3: Pt) => (p1.x - p3.x) * (p2.y - p3.y) - (p2.x - p3.x) * (p1.y - p3.y);
    const d1 = sgn(c, L, f);
    const d2 = sgn(c, f, R);
    const d3 = sgn(c, R, L);
    if (!((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0))) return 'kn-tent';
    return null;
  };

  const { bind, size } = useSceneDrag(
    VBW,
    VBH,
    {
      info: infoAt,
      onDown: (p) => {
        if (camMoving()) return false;
        const r = grab(sim.current, toCanon(p));
        if (r === 'ok') {
          play('pickup', 0.5);
          return true;
        }
        if (r === 'rope') {
          const st = sim.current.stage;
          toastOnce(st === 'c-snug' ? 'Grab an end of the rope' : st === 't-slide' ? 'Grab the hitch itself' : 'Grab the loose end', 'info');
        }
        return false;
      },
      onMove: (p) => drag(sim.current, toCanon(p)),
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
    {
      const tg = camFor(sm.stage);
      const c = cam.current;
      const k = Math.min(1, dt * 4.5);
      const nz = Math.abs(tg.z - c.z) < 0.002 ? tg.z : c.z + (tg.z - c.z) * k;
      const nx = Math.abs(tg.x - c.x) < 0.05 ? tg.x : c.x + (tg.x - c.x) * k;
      const ny = Math.abs(tg.y - c.y) < 0.05 ? tg.y : c.y + (tg.y - c.y) * k;
      cam.current = { z: nz, x: nx, y: ny };
    }
    for (const e of events) {
      if (e.type === 'advance') advance(e.stage);
      else if (e.type === 'mistake') mistake(e.text);
      else if (e.type === 'info') toastOnce(e.text, 'info');
      else if (e.type === 'good') {
        play('correct', 0.6);
        toastCd.current = 0;
        toastOnce(e.text, 'good');
      } else if (e.type === 'fail') fail(e.text);
      else play(e.name, e.vol);
    }
    if (vr?.rain) loop('sizzle', phaseRef.current === 'play' ? 0.12 : 0);
    if (vr?.timeLimit && phaseRef.current === 'play') {
      const before = Math.ceil(clock.current);
      clock.current = Math.max(0, clock.current - dt);
      const now = Math.ceil(clock.current);
      if (now !== before) {
        setTimeLeft(now);
        if (now <= 5 && now > 0) play('beep', 0.4);
      }
      if (clock.current <= 0) fail('Out of time. The storm hit first');
    }
  }, phase !== 'brief');

  const restart = () => {
    sim.current = freshSim(vr);
    cam.current = camFor('c-wrap1');
    clock.current = vr?.timeLimit ?? 0;
    setTimeLeft(clock.current);
    setStage('c-wrap1');
    phaseRef.current = 'play';
    setPhase('play');
  };

  const s = sim.current;
  const clove = isCloveScene(s.stage);
  const tip = handle(s);
  if (__DEV__)
    (globalThis as { __forgeHitch?: unknown }).__forgeHitch = {
      sim: s,
      guide: () => (guide(s)?.pts ?? []).map(toScreen),
      handle: () => toScreen(handle(s)),
      stand: () => toScreen(standHandle(s)),
      camMoving,
      decoy: () => decoyPts(s).map(toScreen),
      standDir: () => (vr?.mirror ? { x: -STAND_DIR.x, y: STAND_DIR.y } : STAND_DIR),
      tailDir: () => (vr?.mirror ? { x: -TAIL_PULL_DIR.x, y: TAIL_PULL_DIR.y } : TAIL_PULL_DIR),
      hitch: () => toScreen(hitchHandle(s)),
      up: () => (vr?.mirror ? { x: AXIS_U.x, y: -AXIS_U.y } : { x: -AXIS_U.x, y: -AXIS_U.y }),
      tension: () => tension(s),
      sig: () => shape(s).pts.reduce((a, q, i) => a + q.x * (i % 7) + q.y * (i % 5), 0),
      band: () => band(s),
    };
  const t = Date.now() / 1000;
  const sh = shape(s);
  const pulse = 0.5 + 0.5 * Math.sin(t * 5);
  const dash = -((t * 40) % 24);
  const guides = !vr?.noGuides;
  const g = phase === 'play' && guides ? guide(s) : null;
  // guide split into the parts in front (bright) and behind (dim)
  const guideRuns: { pts: Pt[]; back: boolean }[] = [];
  if (g && g.pts.length > 1) {
    let cur: Pt[] = [g.pts[0]];
    let back = g.z[0] < 0;
    for (let i = 1; i < g.pts.length; i++) {
      const b = g.z[i] < 0;
      cur.push(g.pts[i]);
      if (b !== back) {
        guideRuns.push({ pts: cur, back });
        cur = [g.pts[i]];
        back = b;
      }
    }
    if (cur.length > 1) guideRuns.push({ pts: cur, back });
  }
  const holding = !!s.held;
  const showGrab = phase === 'play' && guides && !holding && isThread(s.stage) && !s.rewind;
  const copy = COPY[stage];
  const steps = clove ? CLOVE_STAGES : TAUT_STAGES;
  const stepIdx = s.stage === 'c-done' ? CLOVE_STAGES.length : s.stage === 'won' ? TAUT_STAGES.length : steps.indexOf(s.stage);
  const stars = Math.max(1, 3 - s.mistakes);
  const wet = !!vr?.rain && s.stretchTarget > 0;
  const guyC = wet ? WET_C : GUY_C;
  const ci = cloveInfo(s);
  const ti = tautInfo(s);
  const tau = tension(s);
  const bd = band(s);
  const sceneOpacity = s.stage === 'c-done' ? Math.max(0, 1 - Math.max(0, s.swapT - 0.85) / 0.45) : clove ? 1 : s.fadeT;
  const cm = camAt();
  const camT = `translate(${VBW / 2},${VBH / 2}) scale(${cam.current.z}) translate(${-cm.x},${-cm.y})`;
  const mirT = vr?.mirror ? `translate(${VBW},0) scale(-1,1)` : undefined;
  const light = s.held === 'stand' ? standHandle(s) : s.held === 'hitch' ? hitchHandle(s) : tip;
  const gust = vr?.wind ? Math.sin(s.time * 0.9) * (0.6 + 0.4 * Math.sin(s.time * 2.3)) : 0;

  /** a pulsing grab ring with an arrow pointing the pull direction */
  const iz = 1 / cam.current.z;
  const pullRing = (p: Pt, dir0: Pt, active: boolean, len0 = 34) => {
    const dir = { x: dir0.x * iz, y: dir0.y * iz };
    const len = len0;
    return (
    <G>
      <Circle cx={p.x} cy={p.y} r={(active ? 17 : 14 + pulse * 4) * iz} fill="rgba(255,255,255,0.12)" stroke="#FFFFFF" strokeWidth={2.5 * iz} strokeDasharray={`${4 * iz} ${4 * iz}`} />
      {!active && guides && (
        <Path
          d={`M${p.x + dir.x * 24},${p.y + dir.y * 24} L${p.x + dir.x * (24 + len + pulse * 6)},${p.y + dir.y * (24 + len + pulse * 6)} m${-dir.x * 9 - dir.y * 7},${-dir.y * 9 + dir.x * 7} l${dir.x * 9 + dir.y * 7},${dir.y * 9 - dir.x * 7} l${-dir.x * 9 + dir.y * 7},${-dir.y * 9 - dir.x * 7}`}
          stroke="#FFFFFF"
          strokeWidth={3 * iz}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={0.85}
        />
      )}
    </G>
    );
  };

  const meter = (label: string, v: number, lo?: number, hi?: number) => {
    const W = VBW - 60;
    const x0 = 30;
    const y = VBH - 30;
    const sx = (k: number) => x0 + Math.max(0, Math.min(1, k)) * W;
    return (
      <G>
        <Rect x={x0} y={y} width={W} height={14} rx={7} fill={OUT} />
        {lo !== undefined && hi !== undefined && <Rect x={sx(lo)} y={y} width={sx(hi) - sx(lo)} height={14} rx={7} fill={colors.green} opacity={0.55} />}
        {lo === undefined && <Rect x={x0 + 3} y={y + 3} width={Math.max(0, (W - 6) * Math.min(1, v))} height={8} rx={4} fill={colors.green} />}
        {lo !== undefined && <Rect x={sx(v) - 3} y={y - 4} width={6} height={22} rx={3} fill={v > (hi ?? 9) ? colors.red : '#FFFFFF'} stroke={OUT} strokeWidth={2} />}
        <SvgText x={VBW / 2} y={y - 7} fontSize={11} fontFamily={fonts.heavy} fill="#FFFFFF" textAnchor="middle">
          {label}
        </SvgText>
      </G>
    );
  };

  // tension shown on a 0..1.25 scale so "too tight" has room
  const tScale = (v: number) => v / 1.25;

  return (
    <GameRoot bg="#1B2733">
      <HintBar
        title={copy.title}
        hint={copy.hint}
        step={stepIdx}
        total={steps.length}
        accent={colors.green}
        right={
          phase === 'play' ? (
            <View style={styles.right}>
              {!!vr?.timeLimit && <Text style={[styles.timer, timeLeft <= 5 && { color: colors.red }]}>{timeLeft}s</Text>}
              <Pressable accessibilityRole="button" accessibilityLabel="Start over" onPress={restart} style={styles.reset} hitSlop={8}>
                <Text style={styles.resetText}>↺</Text>
              </Pressable>
            </View>
          ) : null
        }
      />
      <View style={styles.scene} {...bind}>
        {size.w > 0 && (
          <Svg width={size.w} height={size.h} viewBox={`0 0 ${VBW} ${VBH}`}>
            <G opacity={sceneOpacity}>
              <G transform={camT}>
              <G transform={mirT}>
                {clove ? (
                  <G>
                    <Backdrop />
                    <Tarp g={TARP_G} />
                    <LayeredRope pts={sh.pts} z={sh.z} pass="back" width={ROPE_W} {...ROPE_C} />
                    <Pole cx={CX} pw={ci.pw} tree={(vr?.poleR ?? 0) > 30} />
                    <LayeredRope pts={sh.pts} z={sh.z} pass="front" width={ROPE_W} {...ROPE_C} />
                  </G>
                ) : (
                  <G>
                    <Backdrop ground={T_GROUND} sand={!!vr?.sand} />
                    <Tent f={ti.fly} taut={tau} flap={vr?.wind ? gust * 10 * Math.max(0, 1 - tau) : 0} />
                    <LayeredRope pts={sh.pts} z={sh.z} pass="back" width={ROPE_W - 1} {...guyC} />
                    <Stake at={STAKE} lean={vr?.sand ? Math.max(0, tau - 0.85) * 0.5 : 0} sand={!!vr?.sand} />
                    <LayeredRope pts={sh.pts} z={sh.z} pass="front" width={ROPE_W - 1} {...guyC} />
                  </G>
                )}

                {/* guide: the path to follow (dim where it goes behind) */}
                {guideRuns.map((r, i) => (
                  <Path
                    key={i}
                    d={smoothPath(r.pts)}
                    stroke="#FFFFFF"
                    strokeWidth={(r.back ? 3 : 4) * iz}
                    strokeLinejoin="round"
                    strokeDasharray={r.back ? `${5 * iz} ${7 * iz}` : `${10 * iz} ${8 * iz}`}
                    strokeDashoffset={dash * iz}
                    fill="none"
                    strokeLinecap="round"
                    opacity={r.back ? 0.4 : 0.85}
                  />
                ))}

                {/* working end */}
                {phase === 'play' && isThread(s.stage) && (
                  <G>
                    {showGrab && <Circle cx={tip.x} cy={tip.y} r={(16 + pulse * 8) * iz} fill="none" stroke="#FFFFFF" strokeWidth={3 * iz} opacity={0.8 - pulse * 0.4} />}
                    <Circle cx={tip.x} cy={tip.y} r={(s.held ? 17 : 13) * iz} fill="rgba(255,255,255,0.14)" stroke="#FFFFFF" strokeWidth={2 * iz} strokeDasharray={`${4 * iz} ${4 * iz}`} />
                  </G>
                )}

                {/* snug / slide handles */}
                {phase === 'play' && s.stage === 'c-snug' && (
                  <G>
                    {s.endPull < 39 && pullRing(tip, { x: 1, y: 0 }, s.held === 'end')}
                    {s.standPull < 29 && pullRing(standHandle(s), STAND_DIR, s.held === 'stand', 26)}
                  </G>
                )}
                {phase === 'play' && s.stage === 't-snug' && pullRing(tip, TAIL_PULL_DIR, s.held === 'end')}
                {phase === 'play' && s.stage === 't-slide' && pullRing(hitchHandle(s), { x: -AXIS_U.x, y: -AXIS_U.y }, s.held === 'hitch', 44)}

                {/* dark: one pool of light around what you're working */}
                {vr?.dark && (
                  <G pointerEvents="none">
                    <Circle cx={light.x} cy={light.y} r={78 + 700} fill="none" stroke="#05070A" strokeWidth={1400} opacity={0.96} />
                    <Circle cx={light.x} cy={light.y} r={78} fill="none" stroke="#05070A" strokeWidth={26} opacity={0.6} />
                  </G>
                )}
              </G>
              </G>

              {/* labels (unmirrored text) */}
              {guides && phase === 'play' && clove && (s.stage === 'c-cross' || s.stage === 'c-wrap1') && (
                <Label p={clampX(toScreen({ x: TARP_G.x + 40, y: TARP_G.y - 30 }), 60)} text="STANDING PART" />
              )}
              {guides && phase === 'play' && clove && (s.stage === 'c-wrap2' || s.stage === 'c-tuck') && <Label p={toScreen({ x: ci.xAt.x - 26, y: ci.xAt.y - 22 })} text="X" />}
              {guides && phase === 'play' && !clove && (s.stage === 't-in1' || s.stage === 't-in2') && (
                <Label p={clampX(toScreen(tautInfo(s).toward), 60)} text="TOWARD STAKE" />
              )}
              {guides && phase === 'play' && s.stage === 't-slide' && <Label p={clampX(toScreen({ x: ti.fly.x + 70, y: ti.fly.y - 24 }), 50)} text={tau >= bd.lo && tau <= bd.hi ? 'TAUT' : tau > bd.hi ? 'TOO TIGHT' : 'SAGGY'} tone={tau >= bd.lo && tau <= bd.hi ? 'good' : tau > bd.hi ? 'bad' : 'info'} />}

              {s.stage === 'c-snug' && meter('SNUG', cloveT(s))}
              {s.stage === 't-snug' && meter('SNUG', tautT(s))}
              {(s.stage === 't-slide' || s.stage === 'won') && !clove && meter('LINE TENSION', tScale(tau), tScale(bd.lo), tScale(bd.hi))}
            </G>
            {vr?.rain && !clove && <Rain t={t} />}
          </Svg>
        )}
        <Toast toast={toast} />
      </View>

      {phase === 'brief' && (
        <BriefCard
          kicker={vr ? `HITCHES · ${vr.tag.toUpperCase()}` : 'HITCHES'}
          title={vr?.title ?? title}
          accent={colors.green}
          visual={
            <View style={styles.demos}>
              <LessonVisual id="cloveHitch" size={150} />
              <LessonVisual id="tautLine" size={150} />
            </View>
          }
          bullets={[...(vr?.bullets?.slice(0, 1) ?? ['Drag the rope end yourself']), 'Clove: wrap, cross, wrap, tuck', 'Taut-line: 2 in, 1 out, slide to tension']}
          cta="Pitch it"
          onStart={restart}
        />
      )}

      {phase === 'won' && (
        <ResultCard
          success
          title="Guy line pitched"
          stars={stars}
          notes={[s.mistakes === 0 ? 'Both hitches clean, first try.' : `${s.mistakes} wrong move${s.mistakes === 1 ? '' : 's'}.`, 'Camp knots, camp jobs. People or loads need rated gear.']}
          visual={<LessonVisual id="ratedGear" size={220} />}
          onDone={() => onComplete({ stars, score: Math.round((stars / 3) * 100) })}
          onRetry={restart}
        />
      )}
      {phase === 'failed' && (
        <ResultCard
          success={false}
          title="Hitch failed"
          stars={0}
          notes={[failText]}
          visual={<LessonVisual id={clove ? 'cloveHitch' : 'tautLine'} size={220} />}
          onDone={() => onComplete({ stars: 0, score: 0 })}
          onRetry={restart}
        />
      )}
    </GameRoot>
  );
}

const clampX = (p: Pt, half: number): Pt => ({ x: Math.max(half + 4, Math.min(VBW - half - 4, p.x)), y: p.y });

function Label({ p, text, tone = 'info' }: { p: Pt; text: string; tone?: 'info' | 'good' | 'bad' }) {
  const w = text.length * 7 + 16;
  const bg = tone === 'good' ? colors.green : tone === 'bad' ? colors.red : colors.gold;
  return (
    <G pointerEvents="none">
      <Rect x={p.x - w / 2} y={p.y - 10} width={w} height={20} rx={10} fill={bg} stroke={OUT} strokeWidth={2} />
      <SvgText x={p.x} y={p.y + 4} fontSize={10} fontFamily={fonts.heavy} fill={OUT} textAnchor="middle">
        {text}
      </SvgText>
    </G>
  );
}

const styles = StyleSheet.create({
  scene: { flex: 1, minHeight: 0, width: '100%', position: 'relative' },
  demos: { flexDirection: 'row', justifyContent: 'center', gap: 4, paddingVertical: 4 },
  right: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  timer: { fontFamily: fonts.brand, fontSize: 20, color: colors.text, minWidth: 40, textAlign: 'right' },
  reset: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.surfaceHi, borderWidth: 2, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  resetText: { fontFamily: fonts.black, fontSize: 22, color: colors.text, marginTop: -2 },
});
