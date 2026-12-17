import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Rect } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import { fx, play, preloadSfx } from '@/src/audio/sfx';
import { BriefCard, GameRoot, HintBar, ResultCard, Toast, useToast } from '../shared/GameShell';
import { useGameLoop, useSceneDrag, type Pt } from '../shared/scene';
import { findVariant } from '../variants';
import type { GameResult } from '../types';
import { sceneVariants } from './variants';
import {
  AED_BOX,
  CHEST,
  COPY,
  PHONE_BODY,
  REC_T,
  SH_L,
  SH_R,
  TASK_AED,
  TASK_CALL,
  TOUCH_SPOT,
  VBH,
  VBW,
  aedHint,
  chestRise,
  dangerHint,
  drag,
  freshSim,
  grab,
  recHint,
  release,
  sendHint,
  tickSim,
  type Sim,
  type Stage,
} from './sceneSim';
import { AedIcon, AedUnit, AirwayInset, BodyTop, BreathTimer, HandsIcon, Knees, PersonTop, PhoneIcon, Pill, RateGauge, SideView, SiteView, Target, Token, ToucherHand } from './art';
import { SceneDemo } from './SceneDemo';

type Props = { variant?: string; title: string; instruction: string; onComplete: (r: GameResult) => void };

const GROUND: Record<string, string> = { road: '#4C6A3A', workshop: '#5B5F63', garage: '#6A6E72', yard: '#4C6E36', lot: '#3B3F44' };

export function SceneGame({ variant, title, instruction, onComplete }: Props) {
  const vr = findVariant(sceneVariants, variant);
  const sim = useRef<Sim>(freshSim(vr));
  const [phase, setPhase] = useState<'brief' | 'play' | 'won' | 'failed'>('brief');
  const [failText, setFailText] = useState('');
  const [timeLeft, setTimeLeft] = useState(vr?.timeLimit ?? 0);
  const clock = useRef(vr?.timeLimit ?? 0);
  const [, setStage] = useState<Stage>('danger');
  const { toast, show } = useToast();
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  useEffect(() => {
    preloadSfx(['pickup', 'drop', 'step', 'wrong', 'correct', 'tap', 'thud', 'clunk', 'beep', 'spark', 'whoosh', 'ratchet', 'win', 'fail']);
  }, []);

  const toastCd = useRef(0);
  const toastOnce = (text: string, tone: 'good' | 'bad' | 'info', force = false) => {
    if (toastCd.current > 0 && !force) return;
    toastCd.current = tone === 'bad' ? 2.2 : 1.2;
    show(text, tone, tone === 'bad' ? 2600 : 1600);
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
      else if (e.type === 'advance') {
        setStage(e.stage);
        if (e.stage === 'won') {
          phaseRef.current = 'won';
          setPhase('won');
        } else fx.step();
      }
    }
  };

  const info = (p: Pt): string | null => {
    const s = sim.current;
    const st = s.stage;
    if (st === 'danger') {
      if (s.cfg.setting === 'road' && Math.hypot(p.x - s.tri.x, p.y - s.tri.y) < 30) return 'fa-warning-triangle';
      return null;
    }
    if (st === 'breathing') {
      if (Math.hypot(p.x - s.tok.cpr.x, p.y - s.tok.cpr.y) < 34) return 'fa-cpr';
      if (Math.hypot(p.x - s.tok.rec.x, p.y - s.tok.rec.y) < 34) return 'fa-recovery-position';
      return 'fa-agonal';
    }
    if (st === 'airway') return 'fa-head-tilt';
    if (st === 'aed' && p.x > AED_BOX.x) return 'fa-aed';
    if (st === 'send' && Math.hypot(p.x - TASK_AED.x, p.y - TASK_AED.y) < 30) return 'fa-aed';
    if (st === 'send' && Math.hypot(p.x - TASK_CALL.x, p.y - TASK_CALL.y) < 30) return 'fa-dispatcher';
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
    const playing = phaseRef.current === 'play';
    tickSim(sim.current, dt, playing);
    drain();
    if (vr?.timeLimit && phaseRef.current === 'play') {
      const before = Math.ceil(clock.current);
      clock.current = Math.max(0, clock.current - dt);
      const now = Math.ceil(clock.current);
      if (now !== before) {
        setTimeLeft(now);
        if (now <= 5 && now > 0) play('beep', 0.4);
      }
      if (clock.current <= 0) fail('Out of time. Every minute without CPR cuts survival');
    }
  }, phase !== 'brief');

  const restart = () => {
    sim.current = freshSim(vr);
    clock.current = vr?.timeLimit ?? 0;
    setTimeLeft(clock.current);
    setStage('danger');
    phaseRef.current = 'play';
    setPhase('play');
  };

  const s = sim.current;
  if (__DEV__) {
    (globalThis as { __forgeScene?: unknown }).__forgeScene = { sim: s };
  }
  const t = s.t;
  const pulse = 0.5 + 0.5 * Math.sin(t * 5);
  const playing = phase === 'play';
  const stage = s.stage;
  const viewStage: Stage = stage === 'won' ? (s.cfg.breath === 'normal' ? 'recovery' : 'cpr') : stage;
  const copy = COPY[stage];
  const idx = Math.max(0, s.stages.indexOf(viewStage));
  const hint = !playing
    ? ''
    : stage === 'danger'
      ? dangerHint(s)
      : stage === 'send'
        ? sendHint(s)
        : stage === 'aed'
          ? aedHint(s)
          : stage === 'recovery'
            ? recHint(s)
            : stage === 'cpr' && s.cprPhase === 'resume'
              ? 'Shock done: straight back to compressions'
              : stage === 'cpr' && !s.hands.placed
                ? 'Drag your hands to the right spot on his chest'
                : copy.hint;
  const stars = Math.max(1, 3 - s.mistakes);
  const side = viewStage === 'airway' || viewStage === 'breathing';
  const rise = viewStage === 'breathing' ? chestRise(s.cfg.breath, s.bt) : 0;
  const gasp = viewStage === 'breathing' && s.cfg.breath === 'agonal' && rise > 0.5;
  const beat = (t * 110) / 60;
  const metro = Math.max(0, 1 - (beat - Math.floor(beat)) * 4);

  const bodyView = (
    <G>
      <Rect x={-2000} y={-2000} width={4400} height={4400} fill={GROUND[s.cfg.setting]} />
      <Knees />
      <BodyTop s={s} compress={s.press} />
      {viewStage === 'response' && (
        <G>
          {playing && <Target x={SH_L.x} y={SH_L.y} r={26} pulse={pulse} />}
          {playing && <Target x={SH_R.x} y={SH_R.y} r={26} pulse={pulse} />}
          {s.shout > 0 && <Pill x={300} y={70} text="ARE YOU OK?!" color={OUT_C} bg={colors.gold} size={16} />}
          {s.taps > 0 && <Pill x={200} y={420} text={`Taps: ${Math.min(3, s.taps)} · no response`} size={13} />}
        </G>
      )}
      {viewStage === 'send' && (
        <G>
          <PhoneIcon x={TASK_CALL.x} y={TASK_CALL.y} label="CALL 911" done={s.called} />
          {s.cfg.aed && <AedIcon x={TASK_AED.x} y={TASK_AED.y} label="GET AED" done={s.aedSent} />}
          {!s.cfg.aed && <Pill x={TASK_AED.x + 6} y={TASK_AED.y} text="No AED here" size={12} color={colors.textDim} />}
          {s.bys.map((b, i) => {
            const target = b.task === 'call' ? TASK_CALL : b.task === 'aed' ? TASK_AED : null;
            const x = target ? target.x - b.gone * 120 : b.x;
            const y = target ? target.y : b.y;
            if (b.gone >= 1) return null;
            return (
              <G key={i} opacity={1 - b.gone}>
                {!b.task && playing && <Target x={b.x} y={b.y} r={26} pulse={pulse} color={b.color} />}
                <PersonTop x={x} y={y} color={b.color} s={1.15} label={i === 0 ? 'YELLOW' : 'BLUE'} />
              </G>
            );
          })}
          {(!s.called || s.selfCall) && <PhoneIcon x={PHONE_BODY.x} y={PHONE_BODY.y - 10} label={s.called ? 'ON SPEAKER' : 'YOUR PHONE'} done={s.called} />}
          {s.bys.length === 0 && !s.called && playing && <Target x={PHONE_BODY.x} y={PHONE_BODY.y - 10} r={30} pulse={pulse} />}
        </G>
      )}
      {(viewStage === 'cpr' || viewStage === 'aed') && (
        <G>
          {viewStage === 'cpr' && (
            <G>
              <RateGauge x={70} y={560} rate={s.rate} good={s.good} need={s.need} />
              <Circle cx={70} cy={600} r={5 + metro * 5} fill={colors.red} opacity={0.4 + metro * 0.6} />
            </G>
          )}
          {s.hands.placed ? (
            <G transform={`translate(${CHEST.x} ${CHEST.y}) scale(${1 - s.press * 0.12})`}>
              <HandsIcon x={0} y={0} s={1.25} />
            </G>
          ) : (
            viewStage === 'cpr' && (
              <G>
                {playing && s.held?.kind !== 'hands' && <Target x={s.hands.x} y={s.hands.y} r={34} pulse={pulse} color={colors.red} />}
                <Circle cx={s.hands.x} cy={s.hands.y} r={32} fill="#5A2224" stroke={OUT_C} strokeWidth={3} opacity={s.held?.kind === 'hands' ? 0.4 : 1} />
                <HandsIcon x={s.hands.x} y={s.hands.y} s={1.15} />
                {s.held?.kind !== 'hands' && <Pill x={s.hands.x} y={s.hands.y + 44} text="YOUR HANDS" size={12} />}
              </G>
            )
          )}
          {viewStage === 'aed' && (
            <G>
              <AedUnit s={s} pulse={pulse} />
              <ToucherHand on={s.toucher} />
              {s.toucher && playing && <Target x={TOUCH_SPOT.x} y={TOUCH_SPOT.y} r={22} pulse={pulse} color={colors.red} />}
            </G>
          )}
          {s.shockFlash > 0 && <Rect x={-2000} y={-2000} width={4400} height={4400} fill="#FFFFFF" opacity={s.shockFlash * 0.6} />}
        </G>
      )}
      {viewStage === 'recovery' && playing && s.recStep < 4 && (
        <G>
          {s.recStep === 0 && <Target x={REC_T.near.x} y={REC_T.near.y} r={REC_T.near.r - 6} pulse={pulse} color={colors.blue} />}
          {s.recStep === 1 && <Target x={REC_T.far.x} y={REC_T.far.y} r={REC_T.far.r - 4} pulse={pulse} color={colors.blue} />}
          {s.recStep === 2 && <Target x={REC_T.foot.x} y={REC_T.foot.y} r={REC_T.foot.r - 8} pulse={pulse} color={colors.blue} />}
        </G>
      )}
      {viewStage === 'recovery' && playing && s.recStep === 4 && <Target x={232} y={128} r={40} pulse={pulse} color={colors.blue} />}
    </G>
  );

  const sideView = (
    <G>
      <Rect x={-2000} y={-2000} width={4400} height={4400} fill="#262C33" />
      <SideView s={s} tilt={s.tilt} rise={rise} gasp={gasp} />
      <AirwayInset tilt={s.tilt} x={300} y={140} />
      {viewStage === 'airway' && playing && s.tilt < 0.62 && s.held?.kind !== 'chin' && <Target x={176} y={352} r={26} pulse={pulse} />}
      {viewStage === 'breathing' && (
        <G>
          <BreathTimer x={64} y={70} bt={s.bt} />
          <Token x={s.tok.cpr.x} y={s.tok.cpr.y} kind="cpr" pulse={pulse} active={playing && s.bt >= 5} />
          <Token x={s.tok.rec.x} y={s.tok.rec.y} kind="rec" pulse={pulse} active={playing && s.bt >= 5} />
        </G>
      )}
    </G>
  );

  return (
    <GameRoot bg="#151B21">
      <HintBar
        title={`${copy.letter} · ${copy.title}`}
        hint={hint}
        step={idx}
        total={s.stages.length}
        tone={stage === 'aed' && s.aedPhase === 'shock' ? 'warn' : 'normal'}
        accent={colors.red}
        right={
          playing ? (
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
            {viewStage === 'danger' ? <SiteView s={s} pulse={pulse} playing={playing} /> : side ? sideView : bodyView}
          </Svg>
        )}
        <Toast toast={toast} />
      </View>

      {phase === 'brief' && (
        <BriefCard
          kicker={vr ? `DRSABCD · ${vr.tag.toUpperCase()}` : 'FIRST AID · DRSABCD'}
          title={vr?.title ?? title}
          accent={colors.red}
          visual={<SceneDemo />}
          bullets={vr?.bullets ? [...vr.bullets.slice(0, 2), 'Work the plan: D R S A B C D'] : ['Make the scene safe before you go in', 'Tap, shout, send for 911 and an AED', instruction || 'Open the airway, watch 10 s, then act']}
          cta="Respond"
          onStart={restart}
        />
      )}
      {phase === 'won' && (
        <ResultCard
          success
          title="Handed over alive"
          stars={stars}
          notes={[s.mistakes === 0 ? 'Zero mistakes. Textbook response.' : `${s.mistakes} mistake${s.mistakes === 1 ? '' : 's'}.`, vr?.winNote ?? 'Danger, Response, Send, Airway, Breathing, CPR, Defib.']}
          visual={<SceneDemo done />}
          onDone={() => onComplete({ stars, score: Math.round((stars / 3) * 100) })}
          onRetry={restart}
        />
      )}
      {phase === 'failed' && (
        <ResultCard
          success={false}
          title="Not this time"
          stars={0}
          notes={[failText, 'Danger first, every time. Then work the plan.']}
          visual={<SceneDemo />}
          onDone={() => onComplete({ stars: 0, score: 0 })}
          onRetry={restart}
        />
      )}
    </GameRoot>
  );
}

const OUT_C = '#0C1014';

const styles = StyleSheet.create({
  scene: { flex: 1, minHeight: 0, width: '100%', position: 'relative' },
  right: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  timer: { fontFamily: fonts.brand, fontSize: 20, color: colors.text, minWidth: 40, textAlign: 'right' },
  reset: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.surfaceHi, borderWidth: 2, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  resetText: { fontFamily: fonts.black, fontSize: 22, color: colors.text, marginTop: -2 },
});
