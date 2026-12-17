import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { G, Path, Rect } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import { fx, loop, play, preloadSfx, stopLoops } from '@/src/audio/sfx';
import { BriefCard, GameRoot, HintBar, ResultCard, Toast, useToast } from '../shared/GameShell';
import { RotaryTracker, useGameLoop, useSceneDrag, type Pt } from '../shared/scene';
import { findVariant } from '../variants';
import type { GameResult } from '../types';
import { dashVariants } from './variants';
import {
  VBH,
  VBW,
  LIGHTS,
  decide,
  freshSim,
  hintFor,
  onShoulder,
  pressIgnition,
  setSignal,
  setWheel,
  setWipers,
  tickSim,
  toggleAc,
  toggleEpb,
  toggleHazard,
  toggleHeat,
  toggleHigh,
  toggleLights,
  EV,
  type Sim,
} from './dashSim';
import { Cluster, Controls, L, RoadScene, Screen } from './art';
import { DashDemo } from './DashDemo';

type Props = { variant?: string; title: string; instruction: string; onComplete: (r: GameResult) => void };
type Held = 'wheel' | 'lstalk' | 'rstalk' | 'brake' | 'gas' | null;

const inRect = (p: Pt, r: { x: number; y: number; w: number; h: number }, pad = 0) => p.x >= r.x - pad && p.x <= r.x + r.w + pad && p.y >= r.y - pad && p.y <= r.y + r.h + pad;
const inCirc = (p: Pt, c: { x: number; y: number; r: number }, pad = 0) => Math.hypot(p.x - c.x, p.y - c.y) <= c.r + pad;

const LIGHT_KEY: Record<string, string> = { oil: 'dash-oil', temp: 'dash-temp', batt: 'dash-batt', brake: 'dash-brake', cel: 'dash-cel', abs: 'dash-abs', tpms: 'dash-tpms', airbag: 'dash-airbag', fuel: 'dash-fuel' };

export function DashGame({ variant, title, instruction, onComplete }: Props) {
  const vr = findVariant(dashVariants, variant);
  const sim = useRef<Sim>(freshSim(vr));
  const [phase, setPhase] = useState<'brief' | 'play' | 'won' | 'failed'>('brief');
  const [failText, setFailText] = useState('');
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const { toast, show } = useToast();
  const held = useRef<Held>(null);
  const rot = useRef(new RotaryTracker());
  const stalkY0 = useRef(0);
  const guides = vr?.guides ?? true;
  const noLabels = !!vr?.noLabels;
  const lastBlink = useRef(0);

  useEffect(() => {
    preloadSfx(['tap', 'clunk', 'beep', 'wrong', 'correct', 'thud', 'snap', 'whoosh', 'win', 'fail']);
    return () => stopLoops();
  }, []);

  const toastCd = useRef(0);
  const drain = () => {
    const s = sim.current;
    const evs = s.out;
    s.out = [];
    for (const e of evs) {
      if (e.type === 'sfx') play(e.name, e.vol ?? 1);
      else if (e.type === 'mistake') {
        fx.bad();
        toastCd.current = 2.4;
        show(e.text, 'bad', 2600);
      } else if (e.type === 'fail') {
        phaseRef.current = 'failed';
        setFailText(e.text);
        setPhase('failed');
        stopLoops();
      } else if (e.type === 'good') {
        toastCd.current = 2;
        show(e.text, 'good', 2400);
      } else if (e.type === 'info') {
        if (toastCd.current > 0.8) continue;
        toastCd.current = 2;
        show(e.text, 'info', 2400);
      }
    }
  };

  const decisionOpen = (s: Sim) => !!s.ev && !s.ev.decided && s.ev.kind !== 'epb' && (s.ev.kind !== 'temp' || s.lit.temp) && !s.failed;

  const info = (p: Pt): string | null => {
    const s = sim.current;
    if (p.y < 300) return null;
    for (let i = 0; i < LIGHTS.length; i++) {
      const gx = L.grid.x + (i % 3) * L.grid.cw;
      const gy = L.grid.y + Math.floor(i / 3) * L.grid.ch;
      if (p.x >= gx && p.x <= gx + L.grid.cw && p.y >= gy && p.y <= gy + L.grid.ch) return guides && s.lit[LIGHTS[i]] ? LIGHT_KEY[LIGHTS[i]] : null;
    }
    if (Math.hypot(p.x - L.tempG.x, p.y - L.tempG.y) < 22) return 'dash-temp-gauge';
    return null;
  };

  const { bind, size } = useSceneDrag(
    VBW,
    VBH,
    {
      info,
      onDown: (p) => {
        const s = sim.current;
        if (phaseRef.current !== 'play') return false;
        if (decisionOpen(s)) {
          if (inRect(p, L.carry, 4)) {
            decide(s, 'carry');
            drain();
            return false;
          }
          if (inRect(p, L.stop, 4)) {
            decide(s, 'stop');
            drain();
            return false;
          }
        }
        if (inRect(p, L.brake, 4)) {
          held.current = 'brake';
          s.ctl.brake = true;
          return true;
        }
        if (inRect(p, L.gas, 4)) {
          held.current = 'gas';
          s.ctl.gas = true;
          return true;
        }
        if (inCirc(p, L.knob, 8)) toggleLights(s);
        else if (inCirc(p, L.high, 6)) toggleHigh(s);
        else if (inCirc(p, L.epb, 6)) toggleEpb(s);
        else if (inCirc(p, L.hazard, 8)) toggleHazard(s);
        else if (inRect(p, L.ac, 4)) toggleAc(s);
        else if (inRect(p, L.heat, 4)) toggleHeat(s);
        else if (inCirc(p, L.ign, 8)) pressIgnition(s);
        else if (Math.hypot(p.x - L.lstalk.x, p.y - L.lstalk.y) < 26) {
          held.current = 'lstalk';
          stalkY0.current = p.y;
          drain();
          return true;
        } else if (p.x > L.rstalk.x - 24 && p.x < L.rstalk.x + 64 && p.y > L.notch[3] - 18 && p.y < L.notch[0] + 18) {
          held.current = 'rstalk';
          pickWiper(p);
          drain();
          return true;
        } else if (Math.hypot(p.x - L.wheel.x, p.y - L.wheel.y) < L.wheel.r + 16 && Math.hypot(p.x - L.wheel.x, p.y - L.wheel.y) > 14) {
          held.current = 'wheel';
          s.holdingWheel = true;
          rot.current.start(p, L.wheel);
          return true;
        }
        drain();
        return false;
      },
      onMove: (p) => {
        const s = sim.current;
        if (held.current === 'wheel') {
          const d = rot.current.move(p, L.wheel, 10);
          setWheel(s, s.wheelA + (d * 180) / Math.PI);
        } else if (held.current === 'lstalk') {
          const dy = p.y - stalkY0.current;
          if (dy < -12) setSignal(s, 1);
          else if (dy > 12) setSignal(s, -1);
        } else if (held.current === 'rstalk') pickWiper(p);
        drain();
      },
      onUp: (p) => {
        const s = sim.current;
        if (held.current === 'wheel') {
          s.holdingWheel = false;
          rot.current.end();
        } else if (held.current === 'brake') s.ctl.brake = false;
        else if (held.current === 'gas') s.ctl.gas = false;
        else if (held.current === 'lstalk') {
          if (Math.abs(p.y - stalkY0.current) < 8 && s.ctl.signal !== 0) setSignal(s, 0);
        }
        held.current = null;
        drain();
      },
    },
    phase === 'play',
  );

  function pickWiper(p: Pt) {
    let best = 0;
    for (let i = 1; i < 4; i++) if (Math.abs(p.y - L.notch[i]) < Math.abs(p.y - L.notch[best])) best = i;
    setWipers(sim.current, best as 0 | 1 | 2 | 3);
  }

  useGameLoop((dt) => {
    toastCd.current = Math.max(0, toastCd.current - dt);
    if (phaseRef.current !== 'play') {
      loop('idle', 0);
      return;
    }
    const s = sim.current;
    tickSim(s, dt);
    drain();
    if (s.won && phaseRef.current === 'play') {
      phaseRef.current = 'won';
      setPhase('won');
      stopLoops();
    }
    loop('idle', s.ctl.engine ? 0.12 + Math.min(0.25, s.speed / 260) : 0);
    // indicator tick
    const blinking = s.ctl.signal !== 0 || s.ctl.hazard;
    const b = Math.floor(s.t * 2.6) % 2;
    if (blinking && b !== lastBlink.current) play('tap', 0.25);
    lastBlink.current = b;
  }, phase !== 'brief');

  const restart = () => {
    sim.current = freshSim(vr);
    held.current = null;
    phaseRef.current = 'play';
    setPhase('play');
  };

  const s = sim.current;
  if (__DEV__) {
    (globalThis as { __forgeDash?: unknown }).__forgeDash = { sim: s, L };
  }
  const t = s.t;
  const h = phase === 'play' ? hintFor(s, guides) : { title: vr?.title ?? title, hint: '', tone: 'normal' as const };
  const open = decisionOpen(s);
  const e = s.ev;
  const wantStop = !!e && (e.decided === 'stop' || (EV[e.kind].need === 'stop' && onShoulder(s)));
  const active: Partial<Record<string, boolean>> = guides
    ? {
        knob: (s.dark > 0.45 || s.rain >= 1 || s.fog > 0.3) && s.ctl.lights < 2,
        rstalk: s.rain > s.ctl.wipers,
        lstalk: wantStop && !onShoulder(s) && s.ctl.signal !== 1,
        brake: wantStop && onShoulder(s) && s.speed > 0.5,
        hazard: wantStop && onShoulder(s) && s.speed < 0.5 && !s.ctl.hazard,
        ign: wantStop && onShoulder(s) && s.speed < 0.5 && s.ctl.hazard && s.ctl.engine,
        epb: e?.kind === 'epb',
        heat: !!e && (e.kind === 'temp' || e.kind === 'belt') && s.temp > 0.66 && !s.ctl.heat,
      }
    : {};
  const flashOn = s.flash ? Math.floor(t * 3) % 2 === 0 : null;
  const shake = s.shake ? Math.sin(t * 47) * 1.6 : 0;
  const mistakes = s.mistakes;
  const stars = mistakes === 0 ? 3 : mistakes === 1 ? 2 : 1;
  const score = Math.max(10, 100 - mistakes * 18);

  return (
    <GameRoot bg="#0E1216">
      <HintBar
        title={h.title}
        hint={h.hint}
        tone={h.tone}
        accent={colors.orange}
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
            <G transform={`translate(${shake} ${shake * 0.4})`}>
              <RoadScene s={s} t={t} />
            </G>
            {/* dashboard */}
            <G>
              <Rect x={-400} y={300} width={1200} height={800} fill="#151A1F" />
              <Path d="M-400,300 L800,300 L800,306 L-400,306 Z" fill="#232B33" />
              <Cluster
                speed={s.speed}
                temp={s.temp}
                fuel={s.fuel}
                lit={s.lit}
                flashOn={flashOn}
                sigL={(s.ctl.signal === -1 || s.ctl.hazard) && Math.floor(t * 2.6) % 2 === 0}
                sigR={(s.ctl.signal === 1 || s.ctl.hazard) && Math.floor(t * 2.6) % 2 === 0}
                low={s.ctl.lights === 2}
                high={s.ctl.high}
                engine={s.ctl.engine}
              />
              <Screen s={s} noLabels={noLabels} showDecision={open} pulse={0.5 + 0.5 * Math.sin(t * 6)} />
              <Controls s={s} t={t} noLabels={noLabels} active={active} />
            </G>
          </Svg>
        )}
        <Toast toast={toast} />
      </View>

      {phase === 'brief' && (
        <BriefCard
          kicker={vr ? `DASH · ${vr.tag.toUpperCase()}` : 'CAR CARE · DASH'}
          title={vr?.title ?? title}
          visual={<DashDemo />}
          bullets={vr?.bullets ? [...vr.bullets.slice(0, 2), 'Red = stop safely. Amber = book it'] : ['Lights and wipers to match the weather', 'Amber light: carry on and book a check', instruction || 'Red light: signal, shoulder, stop, hazards, engine off']}
          cta="Drive"
          onStart={restart}
        />
      )}
      {phase === 'won' && (
        <ResultCard
          success
          title="Home in one piece"
          stars={stars}
          notes={[mistakes === 0 ? 'Zero mistakes. Eyes on the road and the dash.' : `${mistakes} mistake${mistakes === 1 ? '' : 's'}.`, vr?.winNote ?? 'Red: stop safely, engine off. Amber: book a check.']}
          visual={<DashDemo done />}
          onDone={() => onComplete({ stars, score })}
          onRetry={restart}
        />
      )}
      {phase === 'failed' && (
        <ResultCard
          success={false}
          title="Breakdown"
          stars={0}
          notes={[failText, 'Red: stop safely, engine off. Amber: book a check.']}
          visual={<DashDemo />}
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
