import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Line, Path } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import { fx, play, preloadSfx, stopLoops } from '@/src/audio/sfx';
import { BriefCard, GameRoot, HintBar, ResultCard, Toast, useToast } from '../shared/GameShell';
import { useGameLoop, useSceneDrag } from '../shared/scene';
import { findVariant } from '../variants';
import type { GameResult } from '../types';
import { cprVariants } from './variants';
import {
  aw,
  chapterIndex,
  chapters,
  down,
  freshSim,
  fw,
  handTarget,
  INF,
  move,
  quality,
  STAND,
  sw,
  tick,
  tiltRange,
  UI,
  up,
  VBH,
  VBW,
  type Sim,
  type Step,
} from './cprSim';
import { AedBox, AirwayInset, BystanderHand, CradledBaby, DepthGauge, FloorBg, FloorBody, HandsTop, InfantArm, InfantBg, Pad, Phone, RatePanel, StandScene, SwapButton, T, Towel } from './art';
import { CprDemo } from './CprDemo';

type Props = { variant?: string; title: string; instruction: string; onComplete: (r: GameResult) => void };

const COPY: Record<Step, { title: string; hint: string }> = {
  assess: { title: 'Choking?', hint: 'Tap the head to ask "Are you choking?"' },
  lean: { title: 'Lean forward', hint: 'Drag the shoulders forward, supporting the chest' },
  blows: { title: 'Back blows', hint: '5 firm blows with the heel of your hand' },
  fist: { title: 'Place your fist', hint: 'Drag your fist to the right spot' },
  thrusts: { title: 'Thrusts', hint: 'Swipe from the fist: quick, hard thrusts' },
  lower: { title: 'He collapsed', hint: 'Drag him down: lower him to the floor' },
  check: { title: 'Check', hint: 'Tap the shoulders and shout "Are you OK?"' },
  call: { title: 'Call', hint: 'Tap the phone: 911 on speaker' },
  hands: { title: 'Hand position', hint: 'Drag your hands onto the chest' },
  compress: { title: 'Compressions', hint: 'Press down and release. Hard, fast, full recoil' },
  airway: { title: 'Open the airway', hint: 'Drag the head up in the panel: head tilt, chin lift' },
  breaths: { title: 'Rescue breaths', hint: 'Hold on the mouth: 1 second, watch the chest rise' },
  aedOn: { title: 'AED', hint: 'Turn it on' },
  aedBare: { title: 'Bare the chest', hint: 'Drag the shirt up off the chest' },
  aedDry: { title: 'Dry the chest', hint: 'Wipe the chest with the towel' },
  aedPads: { title: 'Pads', hint: 'Drag each pad where its picture shows' },
  aedPlug: { title: 'Connect', hint: 'Plug the pad cable into the AED' },
  aedAnalyze: { title: 'Analyzing', hint: 'Hands off. Nobody touches the patient' },
  aedShock: { title: 'Shock advised', hint: 'Make sure everyone is clear, then shock' },
  infPlace: { title: 'Baby choking', hint: 'Drag the baby face down onto your forearm' },
  infTilt: { title: 'Head down', hint: 'Drag your hand down: head lower than chest' },
  infSlaps: { title: 'Back slaps', hint: '5 firm slaps with the heel of your hand' },
  infTurn: { title: 'Turn over', hint: 'Swipe the baby to turn, supporting the head' },
  infFingers: { title: 'Thrust position', hint: 'Drag your thumbs onto the chest' },
  infThrusts: { title: 'Chest thrusts', hint: 'Press down and release, 5 times' },
  infRemove: { title: 'Look in the mouth', hint: 'You can see it: tap it to sweep it out' },
  done: { title: 'Help is here', hint: '' },
};

function hintFor(s: Sim): string {
  const st = s.step;
  if (st === 'assess' && s.coughT > 0) return 'Coughing hard. Watch. Tap the head to ask';
  if (st === 'blows') return `${s.blows} / 5. Heel of hand, firm`;
  if (st === 'thrusts') return s.c.patient === 'pregnant' ? `${s.thrusts} / 5. Swipe straight back toward you` : `${s.thrusts} / 5. Swipe in and up, like a J`;
  if (st === 'infSlaps') return `${s.blows} / 5. Heel of hand, firm but controlled`;
  if (st === 'infThrusts') return `${s.thrusts} / 5. About 4 cm (1.5 in), release fully`;
  if (st === 'compress') {
    if (s.swapT > 0) return 'Swapping places...';
    if (s.aed.shocked && s.comps < 3) return 'Shock delivered: back on the chest NOW';
    if (s.v?.tired && !s.swapped && s.clock >= 120) return 'Two minutes: tap SWAP';
    return s.v?.blind ? `${s.comps} / ${s.setTarget}. No meters: trust your beat` : `${s.comps} / ${s.setTarget}. Drag down to push, release fully`;
  }
  if (st === 'breaths') return `Breath ${Math.min(2, s.breaths + 1)} of 2: hold about 1 second`;
  if (st === 'airway' && s.mouthObj && s.tilt >= tiltRange(s)[0]) return 'You can see it: drag it out of the mouth';
  if (st === 'airway' && s.c.patient === 'infant') return 'Drag up in the panel: neutral sniffing position only';
  if (st === 'aedPads') return 'Upper right chest and lower left side, bare skin';
  if (st === 'hands' && s.c.patient === 'infant') return 'Two thumbs onto the chest';
  if (st === 'hands' && s.c.patient === 'child') return 'Heel of one hand onto the chest';
  return COPY[st].hint;
}

function aedPrompt(s: Sim): string {
  if (s.aed.here <= 0) return '';
  switch (s.step) {
    case 'aedOn':
      return 'Press the power button';
    case 'aedBare':
      return 'Expose the chest. Apply pads.';
    case 'aedDry':
      return 'Chest must be dry';
    case 'aedPads':
      return 'Apply pads as shown on pads';
    case 'aedPlug':
      return 'Plug in connector';
    case 'aedAnalyze':
      return s.bystander > 0 ? 'Motion detected. Stand clear!' : 'Analyzing. Do not touch patient';
    case 'aedShock':
      return s.aed.charge < 1 ? 'Shock advised. Charging...' : s.bystander > 0 ? 'Stand clear!' : 'Press the flashing button';
    case 'compress':
      return s.comps < 6 ? (s.v?.noShock ? 'No shock advised. Start CPR' : 'Shock delivered. Start CPR') : 'Continue CPR';
    default:
      return '';
  }
}

export function CprGame({ variant, title, instruction, onComplete }: Props) {
  const vr = findVariant(cprVariants, variant);
  const sim = useRef<Sim>(freshSim(vr));
  const [phase, setPhase] = useState<'brief' | 'play' | 'won' | 'failed'>('brief');
  const [failText, setFailText] = useState('');
  const { toast, show } = useToast();
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const toastCd = useRef(0);
  const guides = !vr?.blind;

  useEffect(() => {
    preloadSfx(['pickup', 'drop', 'tap', 'thud', 'whoosh', 'beep', 'clunk', 'spark', 'snap', 'wrong', 'step', 'correct']);
    return () => stopLoops();
  }, []);

  const fail = (text: string) => {
    if (phaseRef.current !== 'play') return;
    phaseRef.current = 'failed';
    setFailText(text);
    setPhase('failed');
  };

  const flush = () => {
    const s = sim.current;
    const evs = s.ev;
    s.ev = [];
    for (const e of evs) {
      switch (e.t) {
        case 'sfx':
          play(e.name, e.vol ?? 1);
          break;
        case 'step':
          fx.step();
          break;
        case 'good':
          show(e.text, 'good', 1800);
          toastCd.current = 1.2;
          break;
        case 'info':
          show(e.text, 'info', 2200);
          toastCd.current = 1.6;
          break;
        case 'coach':
          if (toastCd.current > 0.6) break;
          show(e.text, 'info', 1800);
          toastCd.current = 1.4;
          break;
        case 'bad':
          fx.bad();
          show(e.text, 'bad', 2200);
          toastCd.current = 1.8;
          if (vr?.maxMistakes !== undefined && s.mistakes > vr.maxMistakes) fail(e.text);
          break;
        case 'fail':
          fail(e.text);
          break;
        case 'won':
          if (phaseRef.current === 'play') {
            phaseRef.current = 'won';
            setTimeout(() => setPhase('won'), 1100);
          }
          break;
      }
    }
  };

  const { bind, size, fit } = useSceneDrag(
    VBW,
    VBH,
    {
      onDown: (p) => {
        const ok = down(sim.current, p);
        flush();
        return ok;
      },
      onMove: (p) => {
        move(sim.current, p);
        flush();
      },
      onUp: (p) => {
        up(sim.current, p);
        flush();
      },
    },
    phase === 'play',
  );

  useGameLoop((dt) => {
    toastCd.current = Math.max(0, toastCd.current - dt);
    if (phaseRef.current === 'brief') return;
    tick(sim.current, dt, phaseRef.current === 'play');
    flush();
  }, phase !== 'brief');

  const restart = () => {
    sim.current = freshSim(vr);
    phaseRef.current = 'play';
    setPhase('play');
  };

  const s = sim.current;
  if (__DEV__) {
    (globalThis as { __forgeCpr?: unknown }).__forgeCpr = {
      sim: s,
      fit: { s: fit.s, ox: fit.ox, oy: fit.oy },
      targets: () => ({
        step: s.step,
        head: sw(s, STAND.head),
        shoulder: sw(s, STAND.shoulder),
        blades: sw(s, STAND.blades),
        abdomen: sw(s, STAND.abdomen),
        sternum: sw(s, STAND.sternum),
        fist: s.fist,
        fistHome: UI.fistHome,
        floorShoulder: fw(s, { x: 140, y: 214 }),
        floorHead: fw(s, { x: 200, y: 140 }),
        phone: UI.phone,
        handsHome: UI.handsHome,
        hands: handTarget(s),
        inset: UI.inset,
        power: UI.aedPower,
        shock: UI.aedShock,
        socket: UI.aedSocket,
        plug: UI.plugHome,
        padHome: UI.padHome,
        padR: fw(s, { x: 160, y: 236 }),
        padL: fw(s, { x: 266, y: 314 }),
        towel: s.towel,
        bystander: s.bystander > 0 ? UI.bystander : null,
        swap: UI.swap,
        baby: s.baby,
        armHand: aw(s, { x: 230, y: 0 }),
        infBlades: aw(s, INF.blades),
        infChest: aw(s, INF.chest),
        infMouth: aw(s, INF.mouth),
        infBody: aw(s, { x: 140, y: -30 }),
        infOn: aw(s, { x: 140, y: -24 }),
      }),
    };
  }

  const t = s.t;
  const pulse = 0.5 + 0.5 * Math.sin(t * 5);
  const chs = chapters(s);
  const ci = Math.min(chs.length - 1, chapterIndex(s));
  const copy = COPY[s.step];
  const blue = s.mode === 'stand' ? (s.step === 'assess' && s.coughT > 0 ? 0 : Math.min(0.7, (t - 3.6) * 0.02)) : 0.35;
  const held = s.held;
  const infant = s.c.patient === 'infant';
  const child = s.c.patient === 'child';
  const floorKind = infant ? 'home' : child ? 'pool' : vr?.id === 'gym-collapse' || vr?.tired ? 'gym' : vr?.blind ? 'home' : 'tile';
  const showMeters = s.mode === 'floor' && (s.step === 'compress' || s.step === 'airway' || s.step === 'breaths') || s.step === 'infThrusts';
  const showInset = s.mode === 'floor' && (s.step === 'airway' || s.step === 'breaths');
  const aedOn = s.c.plan.includes('aed') && s.aed.here > 0;
  const plugAt = s.aed.plugged ? UI.aedSocket : held?.k === 'plug' ? { x: held.x, y: held.y } : UI.plugHome;
  const quality100 = Math.round(quality(s) * 100);
  const stars = Math.max(1, (quality(s) >= 0.8 ? 3 : quality(s) >= 0.6 ? 2 : 1) - (s.mistakes >= 3 ? 1 : 0));
  const score = Math.max(0, Math.min(100, Math.round(quality(s) * 75 + Math.max(0, 25 - s.mistakes * 8))));
  const demoMode = s.c.start === 'collapse' ? 'cpr' : s.c.start === 'infantChoke' ? 'infant' : 'choke';
  const pip = s.step === 'done' ? chs.length : ci;

  return (
    <GameRoot bg="#151B21">
      <HintBar
        title={`${Math.min(chs.length, ci + 1)} · ${copy.title}`}
        hint={phase === 'play' ? hintFor(s) : ''}
        step={pip}
        total={chs.length}
        tone={s.step === 'aedAnalyze' || s.step === 'aedShock' ? 'warn' : 'normal'}
        accent={colors.red}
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
            {s.mode === 'stand' && (
              <G>
                <StandScene
                  lean={s.lean}
                  lowerK={s.lowerK}
                  coughing={s.step === 'assess' && s.coughT > 0}
                  t={t}
                  blue={blue}
                  pregnant={s.c.patient === 'pregnant'}
                  fist={s.step === 'thrusts' || s.step === 'fist' ? s.fist : null}
                  heldFist={held?.k === 'fist' ? { x: held.x, y: held.y } : null}
                  hit={{ k: s.hitAnim, at: s.hitAt, fist: s.step === 'thrusts' || (s.step === 'blows' && s.thrusts > 0 && s.blows === 0) }}
                  objFly={s.objFly}
                  cleared={s.step === 'done'}
                  guides={guides}
                />
                {s.step === 'fist' && held?.k !== 'fist' && (
                  <G>
                    <Circle cx={UI.fistHome.x} cy={UI.fistHome.y} r={34 + pulse * 4} fill="rgba(255,201,60,0.12)" stroke={colors.gold} strokeWidth={2.5} strokeDasharray="6 4" />
                    <Circle cx={UI.fistHome.x} cy={UI.fistHome.y} r={16} fill="#C0855E" stroke="#0C1014" strokeWidth={2.5} />
                    <T x={UI.fistHome.x} y={UI.fistHome.y + 52} text="YOUR FIST" size={12} color={colors.gold} />
                  </G>
                )}
                {s.step === 'thrusts' && s.fist && (
                  <Path
                    d={s.c.patient === 'pregnant' ? `M${s.fist.x - 18} ${s.fist.y + 30} l-34 0 m8 -7 l-8 7 l8 7` : `M${s.fist.x - 14} ${s.fist.y + 34} q-22 -6 -26 -40 m-7 8 l7 -8 l7 8`}
                    stroke="#FFFFFF"
                    strokeWidth={3}
                    fill="none"
                    opacity={guides ? 0.35 + pulse * 0.3 : 0}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}
              </G>
            )}

            {s.mode === 'floor' && (
              <G>
                <FloorBg kind={floorKind} />
                <FloorBody
                  scale={s.c.scale}
                  infant={infant}
                  shirt={s.aed.shirt}
                  wet={s.aed.wet}
                  rise={s.chestRise}
                  depth={s.depth}
                  tilt={s.tilt}
                  guides={guides && (s.step === 'hands' || s.step === 'aedPads')}
                  pale={0.45}
                  shirtColor={child ? '#E0603A' : infant ? '#F2EEE8' : vr?.id === 'mall-aed' ? '#6A8A3A' : undefined}
                />
                {s.step === 'check' && guides && (
                  <Circle cx={fw(s, { x: 200, y: 214 }).x} cy={fw(s, { x: 200, y: 214 }).y} r={90 * s.c.scale + pulse * 6} fill="none" stroke={colors.gold} strokeWidth={2} opacity={0.35} strokeDasharray="6 6" />
                )}
                {s.aed.pads.map((p, i) =>
                  p ? (
                    <G key={i}>
                      <Line x1={p.x} y1={p.y + 18} x2={plugAt.x} y2={plugAt.y} stroke="#1B2229" strokeWidth={4} />
                      <Pad x={p.x} y={p.y} i={i} onBody />
                    </G>
                  ) : null,
                )}
                {s.hands && (s.step === 'compress' || s.step === 'done') && (
                  <HandsTop x={s.hands.x} y={s.hands.y} depth={s.depth} infant={infant} child={child} />
                )}
                {s.step === 'hands' && held?.k !== 'hands' && (
                  <G>
                    <Circle cx={UI.handsHome.x} cy={UI.handsHome.y} r={40 + pulse * 4} fill="rgba(255,201,60,0.12)" stroke={colors.gold} strokeWidth={2.5} strokeDasharray="6 4" />
                    <HandsTop x={UI.handsHome.x} y={UI.handsHome.y} depth={0} infant={infant} child={child} ghost />
                    <T x={UI.handsHome.x} y={UI.handsHome.y + 58} text={infant ? 'THUMBS' : 'HANDS'} size={12} color={colors.gold} />
                  </G>
                )}
                {(s.step === 'call' || s.called) && <Phone called={s.called} pulse={pulse} active={s.step === 'call'} />}
                {aedOn && (
                  <AedBox
                    here={s.aed.here}
                    on={s.aed.on}
                    charge={s.aed.charge}
                    shockReady={s.step === 'aedShock' && s.aed.charge >= 1}
                    flash={s.aed.flash}
                    prompt={aedPrompt(s)}
                    padsOut={[!!s.aed.pads[0] || (held?.k === 'pad' && held.i === 0), !!s.aed.pads[1] || (held?.k === 'pad' && held.i === 1)]}
                    plugged={s.aed.plugged}
                  />
                )}
                {aedOn && (s.step === 'aedPlug' || s.aed.pads.some(Boolean)) && (
                  <G>
                    <Circle cx={plugAt.x} cy={plugAt.y} r={9} fill="#5D6B78" stroke="#0C1014" strokeWidth={2.5} />
                    {s.step === 'aedPlug' && held?.k !== 'plug' && <Circle cx={plugAt.x} cy={plugAt.y} r={18 + pulse * 4} fill="none" stroke={colors.gold} strokeWidth={2} />}
                  </G>
                )}
                {s.step === 'aedOn' && s.aed.here >= 1 && <Circle cx={UI.aedPower.x} cy={UI.aedPower.y} r={20 + pulse * 5} fill="none" stroke={colors.gold} strokeWidth={3} />}
                {s.step === 'aedDry' && <Towel x={s.towel.x} y={s.towel.y} />}
                {s.v?.tired && (s.step === 'compress' || s.step === 'airway' || s.step === 'breaths') && <SwapButton clock={s.clock} swapped={s.swapped} pulse={pulse} />}
                <BystanderHand k={s.bystander} />
                {showMeters && (
                  <G>
                    <DepthGauge depth={s.depth} band={s.c.band} ok={s.c.ok} last={s.lastDepth} blind={!guides} />
                    <RatePanel rate={s.rate} count={s.comps} target={s.setTarget} blind={!guides} grade={s.lastGrade} />
                  </G>
                )}
                {showInset && <AirwayInset tilt={s.tilt} range={tiltRange(s)} obj={s.mouthObj} rise={s.chestRise} holding={s.breathHold} infant={infant} />}
                {held?.k === 'hands' && <HandsTop x={held.x} y={held.y} depth={0} infant={infant} child={child} ghost />}
                {held?.k === 'pad' && <Pad x={held.x} y={held.y} i={held.i} />}
                {held?.k === 'obj' && <Circle cx={held.x} cy={held.y} r={8} fill="#8A5A30" stroke="#0C1014" strokeWidth={2} />}
                {s.swapT > 0 && <T x={200} y={300} text="SWAP" size={34} color={colors.gold} />}
                {s.step === 'done' && <T x={200} y={600} text="Paramedics take over" size={18} color={colors.green} />}
              </G>
            )}

            {s.mode === 'infant' && (
              <G>
                <InfantBg />
                <InfantArm
                  angle={s.armAngle}
                  babyOn={s.babyOn}
                  faceDown={s.faceDown}
                  depth={s.step === 'infThrusts' ? s.depth : 0}
                  blue={s.step === 'done' ? 0 : 0.45}
                  mouthObj={s.mouthObj}
                  cry={s.step === 'done'}
                  guides={guides}
                  fingers={!!s.fingers}
                />
                {s.baby && <CradledBaby x={s.baby.x} y={s.baby.y} blue={0.45} />}
                {s.step === 'infPlace' && guides && held?.k !== 'baby' && (
                  <Circle cx={aw(s, { x: 140, y: -24 }).x} cy={aw(s, { x: 140, y: -24 }).y} r={60 + pulse * 5} fill="none" stroke={colors.gold} strokeWidth={2} strokeDasharray="6 5" opacity={0.6} />
                )}
                {s.step === 'infTilt' && (
                  <Path
                    d={`M${aw(s, { x: 214, y: 24 }).x} ${aw(s, { x: 214, y: 24 }).y} l0 44 m-8 -8 l8 8 l8 -8`}
                    stroke="#FFFFFF"
                    strokeWidth={3}
                    fill="none"
                    opacity={0.4 + pulse * 0.4}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}
                {s.hitAnim > 0 && (
                  <G opacity={s.hitAnim}>
                    <Circle cx={s.hitAt.x} cy={s.hitAt.y - 12} r={12} fill="#C0855E" stroke="#0C1014" strokeWidth={2.5} />
                  </G>
                )}
                {s.step === 'infFingers' && held?.k !== 'hands' && (
                  <G>
                    <Circle cx={UI.handsHome.x} cy={UI.handsHome.y} r={40 + pulse * 4} fill="rgba(255,201,60,0.12)" stroke={colors.gold} strokeWidth={2.5} strokeDasharray="6 4" />
                    <HandsTop x={UI.handsHome.x} y={UI.handsHome.y} depth={0} infant ghost />
                    <T x={UI.handsHome.x} y={UI.handsHome.y + 58} text="THUMBS" size={12} color={colors.gold} />
                  </G>
                )}
                {held?.k === 'hands' && s.mode === 'infant' && <HandsTop x={held.x} y={held.y} depth={0} infant ghost />}
                {s.step === 'infThrusts' && <DepthGauge depth={s.depth} band={[3.6, 4.4]} ok={[2.6, 5.2]} last={s.lastDepth} blind={!guides} />}
                <T x={200} y={96} text={s.step === 'done' ? 'Crying = breathing' : `Round ${s.round}`} size={16} color={s.step === 'done' ? colors.green : colors.textDim} />
              </G>
            )}
          </Svg>
        )}
        <Toast toast={toast} />
      </View>

      {phase === 'brief' && (
        <BriefCard
          kicker={vr ? `CPR · ${vr.tag.toUpperCase()}` : 'FIRST AID · CHOKING & CPR'}
          title={vr?.title ?? title}
          accent={colors.red}
          visual={<CprDemo mode={demoMode} />}
          bullets={
            vr?.bullets
              ? [...vr.bullets.slice(0, 2), 'Drag down to compress, release fully']
              : ['Coughing? Let him. Silent? 5 back blows, 5 thrusts', 'Collapses? Call 911, 30 compressions : 2 breaths', instruction || 'AED arrives: pads on, stand clear, shock']
          }
          cta="Start"
          onStart={restart}
        />
      )}
      {phase === 'won' && (
        <ResultCard
          success
          title={s.total ? 'You kept the blood moving' : 'Airway cleared'}
          stars={s.total ? stars : Math.max(1, 3 - s.mistakes)}
          notes={[
            s.total ? `${quality100}% of ${s.total} compressions on target. ${s.mistakes} mistake${s.mistakes === 1 ? '' : 's'}.` : s.mistakes === 0 ? 'Zero mistakes.' : `${s.mistakes} mistake${s.mistakes === 1 ? '' : 's'}.`,
            vr?.winNote ?? 'Cough? Wait. Silent? Blows and thrusts. Down? CPR and the AED.',
          ]}
          onDone={() => onComplete({ stars: s.total ? stars : Math.max(1, 3 - s.mistakes), score: s.total ? score : Math.max(40, 100 - s.mistakes * 20) })}
          onRetry={restart}
        />
      )}
      {phase === 'failed' && (
        <ResultCard
          success={false}
          title="Not this time"
          stars={0}
          notes={[failText, 'At least 5 cm deep, 100 to 120 a minute, full recoil.']}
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
