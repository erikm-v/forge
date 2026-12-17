import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import { fx, play, preloadSfx, stopLoops } from '@/src/audio/sfx';
import { BriefCard, GameRoot, HintBar, ResultCard, Toast, useToast } from '../shared/GameShell';
import { useGameLoop, useSceneDrag } from '../shared/scene';
import { findVariant } from '../variants';
import type { GameResult } from '../types';
import { splintVariants } from './variants';
import {
  ANKLE_X,
  BODY,
  circOk,
  collarHand,
  down,
  ELEV,
  envMissing,
  freshSim,
  gearPos,
  LIMB_Y,
  limbOf,
  move,
  PHONE,
  phoneVisible,
  SHADE,
  TUB,
  up,
  tick,
  VBH,
  VBW,
  type Sim,
  type Step,
} from './splintSim';
import {
  Board,
  CollarScene,
  CsmCard,
  CsmTargets,
  ElevInset,
  EnvInside,
  EnvOutside,
  IceOn,
  ItemIcon,
  Limb,
  LimbBg,
  LyingPatient,
  PadUnder,
  PhoneIcon,
  SittingPatient,
  SlingArt,
  T,
  TempPanel,
  Tie,
  TrayBg,
  WrapArt,
} from './art';
import { SplintDemo } from './SplintDemo';

type Props = { variant?: string; title: string; instruction: string; onComplete: (r: GameResult) => void };

const TITLES: Record<Step, string> = {
  cover: 'Open wound',
  call: 'Call 911',
  csm1: 'Check beyond',
  pad: 'Pad',
  board: 'Splint',
  ties: 'Tie it',
  csm2: 'Recheck',
  sling: 'Sling',
  ice: 'Ice',
  icing: 'Icing',
  wrap: 'Compression',
  snug: 'Snug it',
  csmR: 'Check the toes',
  elevate: 'Elevate',
  cSling: 'Sling',
  cHeight: 'Arm height',
  cSwathe: 'Bind',
  cCsm: 'Check fingers',
  env: 'Environment',
  done: 'Done',
};

function stepList(s: Sim): Step[] {
  const a: Step[] = !s.limb
    ? []
    : s.limb === 'ankle'
      ? ['ice', 'icing', 'wrap', 'snug', 'csmR', 'elevate']
      : s.limb === 'collar'
        ? ['cSling', 'cHeight', 'cSwathe', 'cCsm']
        : [...(s.v?.open ? (['cover'] as Step[]) : []), ...(s.limb === 'leg' || s.v?.open ? (['call'] as Step[]) : []), 'csm1', 'pad', 'board', 'ties', 'csm2', ...(s.limb === 'forearm' ? (['sling'] as Step[]) : [])];
  return s.env ? [...a, 'env'] : a;
}

function hintFor(s: Sim): string {
  const g = s.limb === 'collar' ? 'fingers' : s.limb === 'forearm' ? 'fingers' : 'toes';
  switch (s.step) {
    case 'cover':
      return 'Bone through skin. Cover it with the sterile pad';
    case 'call':
      return 'Tap the phone: 911 for this break';
    case 'csm1':
      return `Check the ${g}: press the nail, touch the skin, tap a tip`;
    case 'pad':
      return 'Drag padding in: fill the hollows, support as found';
    case 'board':
      return 'Choose a splint and drag it along the limb';
    case 'ties': {
      const open = s.ties.length < 2 || s.ties.some((t) => t.tension < 0.4);
      return open ? 'Drag cravats on, then HOLD each to tighten' : 'Tie above and below the injury';
    }
    case 'csm2':
      if (s.checks.c === -1 || s.checks.s === -1 || s.checks.m === -1) return 'Too tight! Tap a tie to loosen it, then recheck';
      if (s.v?.swelling && s.checks.c === 1 && s.checks.s === 1 && s.checks.m === 1 && !s.swelled) return 'Good. Keep watching: injuries keep swelling';
      return `Recheck the ${g} beyond the splint`;
    case 'sling':
      return s.slung ? 'Keep watching the fingers...' : 'Drag the sling under the splinted arm';
    case 'ice':
      return s.iceWrapped ? 'Ice wrapped. Drag it onto the ankle' : 'Drag the ice pack onto the cloth first';
    case 'icing':
      return `${Math.floor(s.iceMin)} min. Drag it off at 15-20 min`;
    case 'wrap':
      return s.items.find((i) => i.id === 'wrap')?.used ? 'Drag from the toes toward the calf' : 'Drag the elastic wrap onto the foot';
    case 'snug':
      return 'Hold the wrap end to snug it: firm, not tight';
    case 'csmR':
      if (s.checks.c === -1) return 'Toes pale: tap the wrap to loosen it';
      return 'Check the toes: press the nail, touch, tap';
    case 'elevate':
      return 'Drag the foot up, above heart level';
    case 'cSling':
      return 'Drag the sling under his forearm';
    case 'cHeight':
      return 'Drag the hand up: wrist a bit above the elbow';
    case 'cSwathe':
      return 'Drag the wide band across arm and chest';
    case 'cCsm':
      return 'Check his fingers: press the nail, touch, tap';
    case 'env': {
      const miss = envMissing(s);
      if (s.nudgeT > 9 && miss.length) return `Next: ${miss[0]}`;
      if (s.env === 'heatEx') return s.inShade ? 'Cool him: drinks, cloth, gear off. Drag and tap' : 'Dizzy, sweaty, sick in the sun. Help him';
      if (s.env === 'hypo') return s.inShade ? 'Rewarm gently: drag gear onto him, tap wet clothes' : 'Soaked, shivering, slurring. Help him';
      return s.inShade ? 'Cool him FAST. Temperature is the clock' : 'Hot and confused in the sun. Act fast';
    }
    default:
      return '';
  }
}

function statusLines(s: Sim): string[] {
  if (s.env === 'heatEx') return s.recover > 0 ? ['Color coming back', 'Less dizzy'] : ['Heavy sweat, cool clammy skin', 'Dizzy, nauseous, alert'];
  if (s.env === 'stroke') return s.temp > 103 ? ['Hot, flushed, still sweating', 'Confused, stumbling'] : ['Cooling down', 'More alert'];
  if (s.env === 'strokePacks') return s.temp > 103 ? ['Hot, red, dry skin', 'Confused, slurring'] : ['Cooling down', 'More alert'];
  return s.temp < 95 ? ['Violent shivering', 'Slurred, clumsy, alert'] : ['Shivering steady', 'Speech clearer'];
}

export function SplintGame({ variant, title, instruction, onComplete }: Props) {
  const vr = findVariant(splintVariants, variant);
  const sim = useRef<Sim>(freshSim(vr));
  const [phase, setPhase] = useState<'brief' | 'play' | 'won' | 'failed'>('brief');
  const [failText, setFailText] = useState('');
  const { toast, show } = useToast();
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  useEffect(() => {
    preloadSfx(['pickup', 'drop', 'tap', 'creak', 'clunk', 'whoosh', 'beep', 'wrong', 'step', 'correct', 'thud']);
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
        case 'part':
          break;
        case 'good':
          show(e.text, 'good', 1900);
          break;
        case 'info':
          show(e.text, 'info', 2300);
          break;
        case 'bad':
          fx.bad();
          show(e.text, 'bad', 2400);
          if (vr?.maxMistakes !== undefined && s.mistakes > vr.maxMistakes) fail(e.text);
          break;
        case 'fail':
          fail(e.text);
          break;
        case 'won':
          if (phaseRef.current === 'play') {
            phaseRef.current = 'won';
            setTimeout(() => setPhase('won'), 1200);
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
  const g = limbOf(s);
  if (__DEV__) {
    (globalThis as { __forgeSplint?: unknown }).__forgeSplint = {
      sim: s,
      fit: { s: fit.s, ox: fit.ox, oy: fit.oy },
      targets: () => ({
        step: s.step,
        items: s.items.map((it) => ({ id: it.id, x: it.x, y: it.y, n: it.n, used: it.used })),
        g,
        limbY: LIMB_Y,
        ties: s.ties.map((t) => ({ ...t })),
        checks: { ...s.checks },
        phone: PHONE,
        ankleX: ANKLE_X,
        elev: ELEV,
        hand: collarHand(s),
        patient: s.patient,
        body: BODY,
        tub: TUB,
        gear: s.gear.map((n) => ({ n, ...gearPos(s, n) })),
        temp: s.temp,
        inShade: s.inShade,
      }),
    };
  }

  const t = s.t;
  const pulse = 0.5 + 0.5 * Math.sin(t * 5);
  const steps = stepList(s);
  const idx = s.step === 'done' ? steps.length : Math.max(0, steps.indexOf(s.step));
  const held = s.held;
  const heldItem = held?.k === 'item' ? s.items[held.i] : null;
  const checking = s.step === 'csm1' || s.step === 'csm2' || s.step === 'csmR' || s.step === 'cCsm';
  const pale = circOk(s) ? 0 : 0.6;
  const nailWhite = held?.k === 'nail' ? Math.min(1, s.nailHold / 0.5) : s.refill >= 0 && s.refill < s.refillDur ? 1 - s.refill / s.refillDur : 0;
  const stars = Math.max(1, 3 - s.mistakes);
  const score = Math.max(30, 100 - s.mistakes * 20);
  const limbMode = s.part === 'A' && (s.limb === 'forearm' || s.limb === 'leg' || s.limb === 'ankle');
  const collar = s.part === 'A' && s.limb === 'collar';
  const envMode = s.part === 'B';
  const leg = s.limb === 'leg' || s.limb === 'ankle';
  const ankle = s.limb === 'ankle';
  const demoMode = vr ? (vr.limb === 'ankle' ? 'rice' : vr.limb === 'collar' ? 'sling' : vr.limb ? 'splint' : vr.env === 'hypo' ? 'cold' : 'heat') : 'splint';
  const hand = collarHand(s);
  const csmPts = collar ? { nail: { x: hand.x - 18, y: hand.y - 10 }, skin: { x: hand.x + 10, y: hand.y + 4 }, tip: { x: hand.x - 26, y: hand.y + 8 } } : g;
  const hideItem = (id: string) => (id === 'ice' && s.iceOn) || (id === 'wrap' && s.items.find((i) => i.id === 'wrap')?.used);

  return (
    <GameRoot bg="#151B21">
      <HintBar
        title={`${envMode && s.limb ? 'Part B · ' : ''}${s.step === 'env' ? (s.env === 'hypo' ? 'Hypothermia' : s.env === 'heatEx' ? 'Heat illness' : 'Heatstroke') : TITLES[s.step]}`}
        hint={phase === 'play' ? hintFor(s) : ''}
        step={idx}
        total={steps.length}
        tone={s.step === 'env' && s.env !== 'heatEx' ? 'warn' : 'normal'}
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
            {limbMode && (
              <G>
                <LimbBg leg={leg} />
                {s.padded && <PadUnder g={g} />}
                <Limb g={g} leg={leg} pale={pale} swell={s.swelled ? 1 : 0.3} open={!!s.v?.open} covered={s.covered} ankleSprain={ankle} nailWhite={nailWhite} t={t} />
                {s.board && <Board x0={s.board.x0} x1={s.board.x1} g={g} active={held?.k === 'board'} />}
                {s.ties.map((tie, i) => (
                  <Tie key={i} x={tie.x} g={g} tension={tie.tension} holding={held?.k === 'tie' && held.i === i} />
                ))}
                {s.slung && <SlingArt g={g} />}
                {ankle && <WrapArt k={s.wrapK} />}
                {ankle && s.step === 'snug' && (
                  <G>
                    <Circle cx={236} cy={LIMB_Y} r={16} fill="#D8B48C" stroke="#0C1014" strokeWidth={2.5} />
                    <Circle cx={236} cy={LIMB_Y} r={24 + pulse * 4} fill="none" stroke={colors.gold} strokeWidth={2} />
                  </G>
                )}
                {ankle && s.step === 'snug' && held?.k === 'snug' && <TensionMeterAt k={s.wrapTension} />}
                {s.iceOn && held?.k !== 'item' && <IceOn min={s.iceMin} />}
                {s.step === 'wrap' && s.items.find((i) => i.id === 'wrap')?.used && s.wrapK === 0 && (
                  <Path d={`M352 ${LIMB_Y + 50} l-90 0 m10 -8 l-10 8 l10 8`} stroke="#FFFFFF" strokeWidth={3} fill="none" opacity={0.4 + pulse * 0.4} strokeLinecap="round" strokeLinejoin="round" />
                )}
                {(checking || s.refill >= 0) && <CsmCard checks={s.checks} refill={s.refill} refillDur={s.refillDur} />}
                {checking && <CsmTargets g={g} pulse={pulse} />}
                {s.step === 'elevate' && <ElevInset footH={s.footH} />}
                {ankle && s.step === 'icing' && <T x={200} y={LIMB_Y + 90} text="1 second = 1 minute" size={11} color={colors.textDim} />}
              </G>
            )}
            {collar && (
              <G>
                <CollarScene hand={hand} slung={s.slung} bound={s.bound} pale={pale} />
                {s.step === 'cHeight' && <Circle cx={hand.x} cy={hand.y} r={28 + pulse * 4} fill="none" stroke={colors.gold} strokeWidth={2.5} strokeDasharray="5 4" />}
                {checking && <CsmCard checks={s.checks} refill={s.refill} refillDur={s.refillDur} />}
                {checking && <CsmTargets g={csmPts} pulse={pulse} />}
              </G>
            )}
            {envMode && (
              <G>
                {!s.inShade ? (
                  <G>
                    <EnvOutside env={s.env ?? 'heatEx'} t={t} />
                    <SittingPatient p={s.patient} env={s.env ?? 'heatEx'} gear={s.gear} t={t} held={held?.k === 'patient'} />
                  </G>
                ) : (
                  <G>
                    <EnvInside env={s.env ?? 'heatEx'} />
                    <LyingPatient
                      env={s.env ?? 'heatEx'}
                      gear={s.gear}
                      foam={s.foam}
                      bagged={s.bagged}
                      hatted={s.hatted}
                      packs={s.packs}
                      wet={s.wet}
                      inTub={s.inTub}
                      drink={!!s.drinkAt}
                      temp={s.temp}
                      t={t}
                      fanOn={s.fanOn}
                    />
                    {s.drinkAt && <Circle cx={BODY.mouth.x} cy={BODY.mouth.y} r={22 + pulse * 3} fill="none" stroke={colors.gold} strokeWidth={2} strokeDasharray="4 4" opacity={0.7} />}
                    {held?.k === 'sip' && <T x={BODY.mouth.x + 30} y={BODY.mouth.y - 40} text={s.sipHold > 1.4 ? 'GULPING' : 'sip...'} size={13} color={s.sipHold > 1.4 ? colors.red : colors.green} />}
                  </G>
                )}
                <TempPanel temp={s.temp} env={s.env ?? 'heatEx'} lines={statusLines(s)} />
                {s.env === 'heatEx' && s.sips > 0 && <T x={300} y={250} text={`sips ${s.sips}`} size={12} color={colors.text} />}
                {!s.inShade && (
                  <Path
                    d={`M${s.patient.x - 70} ${s.patient.y + 20} L${SHADE.x1 - 10} ${s.patient.y + 20} m12 -9 l-12 9 l12 9`}
                    stroke="#FFFFFF"
                    strokeWidth={3}
                    fill="none"
                    opacity={s.t < 6 ? 0.3 + pulse * 0.4 : 0}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}
              </G>
            )}

            <TrayBg />
            {s.items.map((it, i) =>
              (it.used && it.n <= 0) || heldItem === it || hideItem(it.id) ? null : (
                <ItemIcon key={`${s.part}-${it.id}-${i}`} id={it.id} x={it.x} y={it.y} n={it.n} wrapped={it.id === 'ice' && s.iceWrapped} fanOn={s.fanOn} />
              ),
            )}
            {phoneVisible(s) && <PhoneIcon called={s.called} pulse={pulse} active={s.step === 'call'} />}
            {heldItem && held?.k === 'item' && <ItemIcon id={heldItem.id} x={held.x} y={held.y} wrapped={heldItem.id === 'ice' && s.iceWrapped} held fanOn={s.fanOn} />}
            {s.step === 'done' && <T x={200} y={470} text="Well handled" size={18} color={colors.green} />}
          </Svg>
        )}
        <Toast toast={toast} />
      </View>

      {phase === 'brief' && (
        <BriefCard
          kicker={vr ? `FIRST AID · ${vr.tag.toUpperCase()}` : 'FIRST AID · SPLINTS & HEAT'}
          title={vr?.title ?? title}
          accent={colors.red}
          visual={<SplintDemo mode={demoMode} />}
          bullets={
            vr?.bullets
              ? [...vr.bullets.slice(0, 2), 'Drag items from the tray, tap to check']
              : ['Check fingers, pad, splint past the joints above and below', 'Tie snug, never over the break, then recheck', instruction || 'Part B: heat exhaustion. Shade, loosen, sip']
          }
          cta="Start"
          onStart={restart}
        />
      )}
      {phase === 'won' && (
        <ResultCard
          success
          title={s.env ? (s.env === 'hypo' ? 'Rewarmed safely' : 'Cooled in time') : 'Immobilized right'}
          stars={stars}
          notes={[s.mistakes === 0 ? 'Zero mistakes.' : `${s.mistakes} mistake${s.mistakes === 1 ? '' : 's'}.`, vr?.winNote ?? 'Splint as found, joints above and below, recheck. Heat: shade, loosen, sip.']}
          onDone={() => onComplete({ stars, score })}
          onRetry={restart}
        />
      )}
      {phase === 'failed' && (
        <ResultCard
          success={false}
          title="Not this time"
          stars={0}
          notes={[failText, envMissing(s).length ? `Missed: ${envMissing(s).slice(0, 2).join(', ')}` : 'Act early and keep checking.']}
          onDone={() => onComplete({ stars: 0, score: 0 })}
          onRetry={restart}
        />
      )}
    </GameRoot>
  );
}

function TensionMeterAt({ k }: { k: number }) {
  const lbl = k < 0.4 ? 'LOOSE' : k <= 0.78 ? 'SNUG' : 'TOO TIGHT';
  return (
    <G>
      <Path d={`M176 ${LIMB_Y - 88} h120 v40 h-120 Z`} fill="rgba(12,16,20,0.9)" />
      <Path d={`M182 ${LIMB_Y - 62} h${114 * 0.4}`} stroke="#5D6B78" strokeWidth={10} />
      <Path d={`M${182 + 114 * 0.4} ${LIMB_Y - 62} h${114 * 0.38}`} stroke={colors.green} strokeWidth={10} />
      <Path d={`M${182 + 114 * 0.78} ${LIMB_Y - 62} h${114 * 0.22 - 6}`} stroke={colors.red} strokeWidth={10} />
      <Circle cx={182 + 108 * Math.min(1, k)} cy={LIMB_Y - 62} r={6} fill={colors.gold} stroke="#0C1014" strokeWidth={1.5} />
      <T x={236} y={LIMB_Y - 72} text={lbl} size={12} color={k > 0.78 ? colors.red : k >= 0.4 ? colors.green : colors.textDim} />
    </G>
  );
}

const styles = StyleSheet.create({
  scene: { flex: 1, minHeight: 0, width: '100%', position: 'relative' },
  reset: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.surfaceHi, borderWidth: 2, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  resetText: { fontFamily: fonts.black, fontSize: 22, color: colors.text, marginTop: -2 },
});
