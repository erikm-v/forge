import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { LayoutChangeEvent, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { colors, fonts } from '@/src/theme';
import { ChunkyButton } from '@/src/components/ChunkyButton';
import { CraftArt } from '@/src/components/CraftArt';
import { CheckIcon, StarIcon } from '@/src/components/Icons';
import type { DriveMission } from '@/src/modules/types';
import type { GameResult } from '../types';
import { ControlDeck } from './ControlDeck';
import { DriveScene, type Burst, type Particle } from './DriveScene';
import { EngineAudio } from './engineAudio';
import { play } from '@/src/audio/sfx';
import { GlossaryText } from '@/src/components/Glossary';
import { ClutchMeter, GearBox, HudPanel, SpeedReadout, TachoWithInfo } from './Gauges';
import { InfoLayer } from './Tip';
import { CAR_LEN } from './arcade';
import { createRun, evaluate, missions, roadFor, starsFor, tickMission, type MissionRun } from './missions';
import { createDrive, engagement, gearCount, kmh, pressStart, rpmOf, shift, stepDrive, type DriveInputs, type DriveState, type Gear } from './physics';

type Phase = 'brief' | 'play' | 'won' | 'failed';
type Props = { mission: DriveMission; onComplete: (r: GameResult) => void };

const OUT = '#0C1014';

function buzz(kind: 'error' | 'warn' | 'success' | 'light') {
  if (Platform.OS === 'web') return;
  if (kind === 'light') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
  else
    Haptics.notificationAsync(
      kind === 'error'
        ? Haptics.NotificationFeedbackType.Error
        : kind === 'warn'
          ? Haptics.NotificationFeedbackType.Warning
          : Haptics.NotificationFeedbackType.Success,
    ).catch(() => undefined);
}

export function ManualDrivingGame({ mission, onComplete }: Props) {
  const def = missions[mission];
  const road = useMemo(() => roadFor(def), [def]);

  const sim = useRef<DriveState>(createDrive(def.startX, def.car));
  const run = useRef<MissionRun>(createRun(def));
  const popCool = useRef(0);
  const inputs = useRef<DriveInputs>({ clutch: 0, throttle: 0, brake: 0, handbrake: def.startHandbrake });
  const particles = useRef<Particle[]>([]);
  const bursts = useRef<Burst[]>([]);
  const keys = useRef(new Set<string>());
  const keyGas = useRef(0);
  const keyBrake = useRef(0);
  const tip = useRef<{ text: string; until: number; mood: 'happy' | 'stoked' | 'worried' }>({
    text: 'Clutch down, neutral, then hit START.',
    until: Infinity,
    mood: 'happy',
  });
  const winTimer = useRef(0);
  const audio = useRef<EngineAudio | null>(null);
  if (!audio.current) audio.current = new EngineAudio();

  const [phase, setPhase] = useState<Phase>('brief');
  const phaseRef = useRef<Phase>('brief');
  const [, setFrame] = useState(0);
  const [W, setW] = useState(0);
  const [muted, setMuted] = useState(false);
  const mutedRef = useRef(false);

  const go = (p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  };

  const say = (text: string, mood: 'happy' | 'stoked' | 'worried' = 'happy', secs = 4) => {
    tip.current = { text, mood, until: sim.current.t + secs };
  };

  const pop = (text: string, color: string) => {
    bursts.current = [{ text, color, age: 0, max: 1.3 }, ...bursts.current].slice(0, 2);
  };

  const reset = useCallback(() => {
    sim.current = createDrive(def.startX, def.car);
    run.current = createRun(def);
    inputs.current = { clutch: 0, throttle: 0, brake: 0, handbrake: def.startHandbrake };
    keyGas.current = 0;
    keyBrake.current = 0;
    particles.current = [];
    bursts.current = [];
    winTimer.current = 0;
    tip.current = { text: 'Clutch down, neutral, then hit START.', until: Infinity, mood: 'happy' };
  }, [def]);

  const onStart = useCallback(() => {
    audio.current?.ensure();
    pressStart(sim.current, inputs.current);
  }, []);
  const onGear = useCallback((g: Gear) => {
    audio.current?.ensure();
    shift(sim.current, inputs.current, g);
  }, []);
  const onHandbrake = useCallback(() => {
    inputs.current.handbrake = !inputs.current.handbrake;
    buzz('light');
  }, []);

  // keyboard (web)
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const down = (e: KeyboardEvent) => {
      if (phaseRef.current !== 'play') return;
      const k = e.key.toLowerCase();
      if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
      keys.current.add(k);
      if (e.repeat) return;
      audio.current?.ensure();
      if (k === 'e') onStart();
      else if (k === 'n' || k === '0') onGear(0);
      else if (/^[1-9]$/.test(k) && Number(k) <= gearCount(sim.current)) onGear(Number(k));
      else if (k === 'h') onHandbrake();
      else if (k === 'd') inputs.current.clutch = 0;
    };
    const up = (e: KeyboardEvent) => keys.current.delete(e.key.toLowerCase());
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [onStart, onGear, onHandbrake]);

  useEffect(() => () => audio.current?.dispose(), []);

  // main loop
  useEffect(() => {
    let raf = 0;
    let last = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      if (phaseRef.current !== 'play' && phaseRef.current !== 'won') {
        audio.current?.update(0, 0, false, false);
        return;
      }
      const s = sim.current;
      const inp = inputs.current;
      const K = keys.current;

      // keyboard → pedals
      if (K.has('q') || K.has('shift')) inp.clutch = Math.min(1, inp.clutch + 3 * dt);
      if (K.has('a')) inp.clutch = Math.max(0, inp.clutch - 0.45 * dt);
      const wantGas = K.has('w') || K.has('arrowup') ? 1 : 0;
      keyGas.current += (wantGas - keyGas.current) * Math.min(1, dt * (wantGas ? 3 : 6));
      const wantBrake = K.has('s') || K.has('arrowdown') || K.has(' ') ? 1 : 0;
      keyBrake.current += (wantBrake - keyBrake.current) * Math.min(1, dt * 6);
      const eff: DriveInputs = {
        clutch: inp.clutch,
        throttle: Math.max(inp.throttle, keyGas.current),
        brake: Math.max(inp.brake, keyBrake.current),
        handbrake: inp.handbrake,
      };
      if (phaseRef.current === 'won') {
        eff.throttle = 0;
        eff.brake = 1;
        eff.clutch = 1;
      }

      stepDrive(s, eff, road, dt);
      tickMission(def, run.current, s, eff, dt);
      const rpm = rpmOf(s);
      popCool.current = Math.max(0, popCool.current - dt);
      for (const c of run.current.arena.cues) {
        if (c.pop) pop(c.pop[0], c.pop[1]);
        if (c.tip) say(c.tip, c.mood ?? 'happy', 4);
        if (c.sfx && !mutedRef.current) play(c.sfx, 0.7);
      }
      run.current.arena.cues.length = 0;

      for (const ev of s.events) {
        if (ev === 'stall') {
          pop('STALLED!', colors.red);
          audio.current?.burst('stall');
          buzz('error');
          if (eff.brake > 0.1 && eff.clutch < 0.6) say('You braked with the clutch up. Clutch DOWN before you stop.', 'worried', 5);
          else if (eff.throttle < 0.08) say('Not enough revs. Feed a little gas as you lift the clutch.', 'worried', 5);
          else say('Clutch came up too fast. Slow your left foot through the bite.', 'worried', 5);
          for (let i = 0; i < 8; i++)
            particles.current.push({ x: s.x - 2, h: 0.3, vx: -0.4 - Math.random(), vh: 0.4 + Math.random() * 0.4, life: 1.4, max: 1.4, r0: 0.15, r1: 0.7, kind: 'dark' });
        } else if (ev === 'started') {
          pop('VROOM', colors.green);
          audio.current?.burst('clunk');
          buzz('success');
          say(s.gear === 0 ? 'She’s alive. Clutch down, pick 1st.' : 'Running. Ease the clutch to the bite.', 'stoked');
          for (let i = 0; i < 6; i++)
            particles.current.push({ x: s.x - 2, h: 0.3, vx: -0.8 - Math.random(), vh: 0.3 + Math.random() * 0.3, life: 1, max: 1, r0: 0.1, r1: 0.55, kind: 'dark' });
        } else if (ev === 'startFail') {
          if (s.crankInGear) {
            pop('LURCH!', colors.orange);
            buzz('warn');
            say('Starter shoved the car! Clutch in or neutral before you crank.', 'worried', 5);
          } else {
            say('Didn’t catch. Try again.', 'worried');
          }
        } else if (ev === 'grind') {
          pop('GRIND!', colors.gold);
          audio.current?.burst('grind');
          buzz('warn');
          say('Clutch all the way down before you change gear.', 'worried');
        } else if (ev === 'shift') {
          audio.current?.burst('clunk');
          buzz('light');
        } else if (ev === 'limiter') {
          pop('LIMITER!', colors.red);
          say(s.car.engineFragile ? 'Hear that? The limiter cuts fuel. Annoying, but harmless.' : 'Bouncing off the limiter. Short-shift or back off.', 'worried');
        } else if (ev === 'spin' && popCool.current <= 0) {
          popCool.current = 1.2;
          pop('WHEELSPIN!', colors.orange);
        } else if (ev === 'skid' && popCool.current <= 0) {
          popCool.current = 1.2;
          pop('SKID!', colors.orange);
          say('Wheels locked. Ease off the brake so the tyres can grip.', 'worried', 3);
        } else if (ev === 'shock' && popCool.current <= 0) {
          popCool.current = 0.9;
          pop('CLUNK!', colors.gold);
          audio.current?.burst('clunk');
          if (!mutedRef.current) play('thud', 0.8);
          buzz('warn');
        } else if (ev === 'empty') {
          pop('OUT OF FUEL', colors.red);
          audio.current?.burst('stall');
        } else if (ev === 'boom') {
          pop('KABOOM!', colors.red);
          audio.current?.burst('stall');
          if (!mutedRef.current) play('snap', 1);
          buzz('error');
          say('Rod out the side. The wheels dragged it way past redline: the limiter could not save it.', 'stoked', 6);
          for (let i = 0; i < 30; i++)
            particles.current.push({ x: s.x + 1.2, h: 0.6, vx: (Math.random() - 0.5) * 3, vh: 0.6 + Math.random() * 1.6, life: 2.5, max: 2.5, r0: 0.2, r1: 1.4, kind: i % 3 ? 'dark' : 'fire' });
        } else if (ev === 'boxDead') {
          pop('CRUNCH!', colors.red);
          audio.current?.burst('grind');
          if (!mutedRef.current) play('clunk', 1);
          buzz('error');
          say('Teeth sheared. Every gear is neutral now: a box of neutrals.', 'stoked', 6);
        }
      }
      s.events.length = 0;

      if (s.t > tip.current.until) tip.current = { text: '', until: Infinity, mood: 'happy' };
      const custom = !tip.current.text && def.tip ? def.tip(s, run.current, eff) : null;
      if (custom) say(custom[0], custom[1], 3);
      if (!tip.current.text) {
        if (def.hill && s.v < -0.25) say('Rolling back! More clutch bite and gas.', 'worried', 2);
        else if (s.heat > 0.7) say('Smell that? You’re cooking the clutch. Commit to the release.', 'worried', 3);
        else if (s.engineOn && rpm < 600 && engagement(eff.clutch) > 0.2 && s.v >= 0) say('Engine’s lugging. Give it gas or clutch in.', 'worried', 2.5);
        else if (s.engineOn && s.gear === 1 && s.v * 3.6 > 22 && (mission === 'shift' || mission === 'shiftQuick')) say('Revs climbing. Clutch in, grab 2nd.', 'happy', 3);
        else if (def.hill && inp.handbrake && s.engineOn && s.gear === 1 && s.clutchTorque > 60) say('Feel it pulling? Drop the handbrake now.', 'stoked', 3);
      }

      // particles
      const P = particles.current;
      if (s.engineOn) {
        const rate = 5 + eff.throttle * 30 + (rpm / 6500) * 10;
        if (Math.random() < rate * dt)
          P.push({
            x: s.x - 2.05,
            h: 0.28,
            vx: -0.5 - Math.random() * 0.5,
            vh: 0.25 + Math.random() * 0.35,
            life: 1.1,
            max: 1.1,
            r0: 0.08,
            r1: 0.32 + eff.throttle * 0.3,
            kind: eff.throttle > 0.6 ? 'dark' : 'exhaust',
          });
      }
      if (s.spinning && Math.random() < 30 * dt)
        P.push({ x: s.x - 1.1 + Math.random() * 0.3, h: 0.1, vx: -1.5 - Math.random(), vh: 0.3 + Math.random() * 0.5, life: 1.4, max: 1.4, r0: 0.2, r1: 1, kind: 'smoke' });
      if (s.engineHealth <= 0 && Math.random() < 8 * dt)
        P.push({ x: s.x + 1.3, h: 0.7, vx: -0.6, vh: 0.8 + Math.random() * 0.5, life: 2.4, max: 2.4, r0: 0.2, r1: 1.1, kind: 'dark' });
      if (s.heat > 0.45 && Math.random() < (s.heat - 0.45) * 40 * dt)
        P.push({ x: s.x - 0.3 + Math.random() * 0.6, h: 0.15, vx: -0.3, vh: 0.6 + Math.random() * 0.4, life: 2, max: 2, r0: 0.2, r1: 0.9, kind: 'smoke' });
      for (const p of P) {
        p.x += p.vx * dt;
        p.h += p.vh * dt;
        p.life -= dt;
      }
      particles.current = P.filter((p) => p.life > 0).slice(-140);
      for (const b of bursts.current) b.age += dt;
      bursts.current = bursts.current.filter((b) => b.age < b.max);

      audio.current?.update(rpm, eff.throttle, s.engineOn, s.crankTime > 0);

      if (phaseRef.current === 'play') {
        evaluate(def, run.current, s, eff);
        if (run.current.failed) {
          buzz('error');
          go('failed');
        } else if (run.current.won) {
          pop(def.winBurst ?? (def.hill ? 'SUMMIT!' : 'PARKED!'), colors.green);
          if (!mutedRef.current) play('win', 0.6);
          buzz('success');
          winTimer.current = 0;
          go('won');
        }
      } else if (phaseRef.current === 'won') {
        winTimer.current += dt;
      }
      setFrame((f) => (f + 1) % 1e6);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [def, road, mission]);

  const onLayout = (e: LayoutChangeEvent) => setW(Math.round(e.nativeEvent.layout.width));

  const s = sim.current;
  const wide = W >= 820;
  const sceneH = wide ? Math.min(460, Math.round(W * 0.42)) : Math.max(240, Math.round(W * 0.8));
  const deckW = wide ? W - 400 : W;
  const deckH = wide ? 250 : 224;
  const stars = starsFor(def, run.current, s);
  const hud = def.hud ? def.hud(s, run.current) : null;
  const effIn = { ...inputs.current, throttle: Math.max(inputs.current.throttle, keyGas.current), brake: Math.max(inputs.current.brake, keyBrake.current) };
  const hudW = wide ? 168 : 124;
  const objSeen = new Set<string>();
  const briefSeen = new Set<string>();
  // glossary hit-test for the road scene (same camera maths as DriveScene)
  const sceneInfo = (x: number, y: number): string | null => {
    const S = Math.max(14, W / 30, sceneH / 14);
    const carSX = W * 0.36;
    const groundY = sceneH * 0.7;
    const wx = s.x + (x - carSX) / S;
    const onRoad = y > groundY - S * 2.2 && y < groundY + S * 1.4;
    if (def.trailer && Math.abs(wx - (s.x - CAR_LEN / 2 - 2.6 - 1.2)) < 2.4 && onRoad) return 'trailer';
    for (const b of def.bays ?? (def.bay ? [def.bay] : [])) if (wx >= b[0] - 0.5 && wx <= b[1] + 1.2 && y > groundY - S * 4.6) return 'bay';
    if (def.crestX !== undefined && Math.abs(wx - def.crestX) < 2 && y < groundY + S) return 'crest';
    if (def.ice && y > groundY - S * 0.3 && y < groundY + S * 1.6) return 'black-ice';
    if (def.hill && y > groundY - S * 0.8) return 'slope';
    return null;
  };
  return (
    <View style={styles.root} onLayout={onLayout}>
      {W > 0 && (
        <>
          <View style={[styles.sceneWrap, { height: sceneH }]}>
            <DriveScene
              width={W}
              height={sceneH}
              s={s}
              inputs={effIn}
              def={def}
              run={run.current}
              road={road}
              particles={particles.current}
              bursts={bursts.current}
            />
            <InfoLayer info={sceneInfo} />
            <View style={[styles.objectives, !wide && { maxWidth: Math.min(260, W - 200) }]} pointerEvents="box-none">
              <Text style={styles.objTitle}>
                {wide ? def.title.toUpperCase() : `STEP ${Math.min(def.objectives.length, def.objectives.filter((o) => run.current.done[o.id]).length + 1)}/${def.objectives.length}`}
              </Text>
              {(wide ? def.objectives : def.objectives.filter((o) => !run.current.done[o.id]).slice(0, 1)).map((o) => {
                const done = !!run.current.done[o.id];
                return (
                  <View key={o.id} style={styles.objRow}>
                    <View style={[styles.objDot, done && { backgroundColor: colors.green, borderColor: colors.greenShadow }]}>
                      {done && <CheckIcon size={11} />}
                    </View>
                    <GlossaryText where="top" seen={objSeen} style={[styles.objText, done && { color: colors.textDim, textDecorationLine: 'line-through' }]}>
                      {o.label}
                    </GlossaryText>
                  </View>
                );
              })}
            </View>
            <View style={styles.sceneBtns}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={muted ? 'Unmute' : 'Mute'}
                style={styles.iconBtn}
                onPress={() => {
                  const m = !muted;
                  setMuted(m);
                  mutedRef.current = m;
                  audio.current?.setMuted(m);
                }}
              >
                <Text style={styles.iconBtnText}>{muted ? 'SOUND OFF' : 'SOUND ON'}</Text>
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel="Restart" style={styles.iconBtn} onPress={reset}>
                <Text style={styles.iconBtnText}>RESTART</Text>
              </Pressable>
            </View>
            {hud && <HudPanel rows={hud} width={hudW} lights={def.tree ? run.current.arena.lights : undefined} style={{ position: 'absolute', top: 48, right: 10 }} />}
            {!!tip.current.text && phase === 'play' && (
              <View style={styles.tip} pointerEvents="none">
                <CraftArt moduleId="manual-driving" variant={1} size={wide ? 54 : 40} mood={tip.current.mood} />
                <View style={styles.tipBubble}>
                  <Text style={[styles.tipText, { fontSize: wide ? 15 : 13 }]}>{tip.current.text}</Text>
                </View>
              </View>
            )}
          </View>

          <View style={[styles.lower, wide && { flexDirection: 'row' }]}>
            <View style={[styles.dash, wide ? { width: 400, height: deckH, flexDirection: 'row', flexWrap: 'wrap' } : { flexDirection: 'row' }]}>
              <TachoWithInfo
                rpm={rpmOf(s)}
                size={wide ? 168 : 112}
                engineOn={s.engineOn}
                cranking={s.crankTime > 0}
                band={def.rpmBand}
                target={def.rpmTarget ? def.rpmTarget(s, effIn) : null}
              />
              <View style={[styles.dashCol, wide && { flex: 1 }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <GearBox gear={s.gear} broken={s.boxHealth <= 0} />
                  <SpeedReadout kmh={kmh(s)} />
                </View>
                <ClutchMeter pedal={inputs.current.clutch} heat={s.heat} band={s.car.biteBand} />
              </View>
              {wide && (
                <Text style={styles.keys}>
                  Q/A clutch · D dump · W gas · S brake · E start · N/1-{gearCount(s)} · H handbrake
                </Text>
              )}
            </View>
            <ControlDeck
              width={deckW}
              height={deckH}
              inputs={inputs.current}
              gear={s.gear}
              gears={gearCount(s)}
              engineOn={s.engineOn}
              cranking={s.crankTime > 0}
              onStart={onStart}
              onGear={onGear}
              onHandbrake={onHandbrake}
              onPedal={() => audio.current?.ensure()}
            />
          </View>

          {phase === 'brief' && (
            <Overlay>
              <CraftArt moduleId="manual-driving" size={110} />
              <Text style={styles.ovKicker}>MISSION</Text>
              <Text style={styles.ovTitle}>{def.title}</Text>
              <GlossaryText style={styles.ovBody} seen={briefSeen}>
                {def.brief}
              </GlossaryText>
              <View style={styles.ovList}>
                {def.objectives.map((o, i) => (
                  <GlossaryText key={o.id} style={styles.ovItem} seen={briefSeen}>
                    {`${i + 1}. ${o.label}`}
                  </GlossaryText>
                ))}
              </View>
              <View style={styles.howto}>
                <Text style={styles.howTitle}>HOW TO DRIVE</Text>
                <GlossaryText style={styles.howText} seen={briefSeen}>
                  Drag the pedals. Clutch stays where you leave it; gas and brake spring back. Use two thumbs. You need clutch and gas together. Tap or hover any control or gauge to see what it is.
                </GlossaryText>
                {Platform.OS === 'web' && (
                  <Text style={styles.howText}>Keyboard: Q/A clutch · D dump · W gas · S brake · E start · N/1-{gearCount(s)} gears · H handbrake</Text>
                )}
              </View>
              <ChunkyButton
                label="Let’s drive"
                variant="green"
                size="lg"
                onPress={() => {
                  audio.current?.ensure();
                  go('play');
                }}
                style={{ alignSelf: 'stretch' }}
              />
            </Overlay>
          )}

          {phase === 'won' && winTimer.current > 0.9 && (
            <Overlay>
              <CraftArt moduleId="manual-driving" size={110} mood="stoked" />
              <Text style={styles.ovKicker}>MISSION COMPLETE</Text>
              <View style={{ flexDirection: 'row', gap: 10, marginVertical: 8 }}>
                {[1, 2, 3].map((n) => (
                  <StarIcon key={n} size={n === 2 ? 56 : 44} color={n <= stars ? colors.gold : colors.locked} />
                ))}
              </View>
              <View style={styles.statsRow}>
                {def.stats ? (
                  def.stats(s, run.current).map((r) => <Stat key={r.label} label={r.label} value={r.value} bad={r.bad} />)
                ) : (
                  <>
                    <Stat label="STALLS" value={String(s.stalls)} bad={s.stalls > 0} />
                    <Stat label="PEAK CLUTCH" value={`${Math.round(s.peakHeat * 100)}%`} bad={s.peakHeat > 0.75} />
                    <Stat label="GRINDS" value={String(s.grinds)} bad={s.grinds > 1} />
                    {def.hill && <Stat label="ROLLBACK" value={`${run.current.rollback.toFixed(1)}m`} bad={run.current.rollback > 0.4} />}
                  </>
                )}
              </View>
              <ChunkyButton label="Continue" variant="green" size="lg" onPress={() => onComplete({ score: Math.round((stars / 3) * 100), stars })} style={{ alignSelf: 'stretch' }} />
              {stars < 3 && (
                <ChunkyButton
                  label="Retry for 3 stars"
                  variant="ghost"
                  onPress={() => {
                    reset();
                    go('play');
                  }}
                  style={{ alignSelf: 'stretch', marginTop: 10 }}
                />
              )}
            </Overlay>
          )}

          {phase === 'failed' && (
            <Overlay>
              <CraftArt moduleId="manual-driving" size={110} mood="worried" />
              <Text style={[styles.ovKicker, { color: colors.red }]}>MISSION FAILED</Text>
              <Text style={styles.ovBody}>{run.current.failed}</Text>
              <ChunkyButton
                label="Try again"
                variant="orange"
                size="lg"
                onPress={() => {
                  reset();
                  go('play');
                }}
                style={{ alignSelf: 'stretch' }}
              />
            </Overlay>
          )}
        </>
      )}
    </View>
  );
}

function Overlay({ children }: { children: ReactNode }) {
  return (
    <View style={styles.overlay}>
      <View style={styles.ovCard}>{children}</View>
    </View>
  );
}

function Stat({ label, value, bad }: { label: string; value: string; bad?: boolean }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={[styles.statValue, { color: bad ? colors.red : colors.green }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, minHeight: 0, width: '100%', backgroundColor: colors.bgDeep, overflow: 'hidden' },
  sceneWrap: { width: '100%', overflow: 'hidden' },
  objectives: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: 'rgba(12,16,20,0.82)',
    borderRadius: 14,
    borderWidth: 2,
    borderColor: OUT,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 4,
    maxWidth: 260,
  },
  objTitle: { fontFamily: fonts.brand, fontSize: 13, color: colors.orange, marginBottom: 2 },
  objRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  objDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: colors.borderHi,
    alignItems: 'center',
    justifyContent: 'center',
  },
  objText: { fontFamily: fonts.bold, fontSize: 12, color: colors.text },
  sceneBtns: { position: 'absolute', top: 10, right: 10, flexDirection: 'row', gap: 6 },
  iconBtn: {
    backgroundColor: 'rgba(12,16,20,0.82)',
    borderRadius: 10,
    borderWidth: 2,
    borderColor: OUT,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  iconBtnText: { fontFamily: fonts.heavy, fontSize: 10, color: colors.textDim, letterSpacing: 1 },
  tip: { position: 'absolute', bottom: 8, right: 10, left: 10, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'flex-end', gap: 6 },
  tipBubble: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 3,
    borderColor: OUT,
    paddingHorizontal: 12,
    paddingVertical: 8,
    maxWidth: 380,
    flexShrink: 1,
    marginBottom: 10,
  },
  tipText: { fontFamily: fonts.bold, color: OUT },
  lower: { width: '100%' },
  dash: { backgroundColor: '#161C22', borderTopWidth: 3, borderColor: OUT, padding: 10, gap: 12, alignItems: 'center' },
  dashCol: { flex: 1, gap: 8 },
  keys: { width: '100%', fontFamily: fonts.medium, fontSize: 11, color: colors.textMute },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(8,10,13,0.78)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  ovCard: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: colors.surface,
    borderRadius: 24,
    borderWidth: 3,
    borderBottomWidth: 7,
    borderColor: OUT,
    padding: 20,
    alignItems: 'center',
  },
  ovKicker: { fontFamily: fonts.heavy, fontSize: 13, letterSpacing: 2, color: colors.orange, marginTop: 6 },
  ovTitle: { fontFamily: fonts.brand, fontSize: 28, color: colors.text, textAlign: 'center' },
  ovBody: { fontFamily: fonts.medium, fontSize: 15, color: colors.textDim, textAlign: 'center', marginVertical: 8, lineHeight: 21 },
  ovList: { alignSelf: 'stretch', gap: 4, marginBottom: 10 },
  ovItem: { fontFamily: fonts.bold, fontSize: 14, color: colors.text },
  howto: { alignSelf: 'stretch', backgroundColor: colors.bgDeep, borderRadius: 14, padding: 12, gap: 4, marginBottom: 14 },
  howTitle: { fontFamily: fonts.heavy, fontSize: 11, letterSpacing: 1.5, color: colors.gold },
  howText: { fontFamily: fonts.medium, fontSize: 13, color: colors.textDim, lineHeight: 18 },
  statsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginBottom: 16 },
  stat: { backgroundColor: colors.bgDeep, borderRadius: 12, borderWidth: 2, borderColor: colors.border, paddingVertical: 8, paddingHorizontal: 12, alignItems: 'center' },
  statLabel: { fontFamily: fonts.heavy, fontSize: 10, color: colors.textMute, letterSpacing: 1 },
  statValue: { fontFamily: fonts.brand, fontSize: 20 },
});
