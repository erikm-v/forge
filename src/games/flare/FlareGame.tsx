import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, G, Line, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import { fx, loop, play, preloadSfx, stopLoops } from '@/src/audio/sfx';
import { BriefCard, GameRoot, HintBar, ResultCard, Toast, useToast } from '../shared/GameShell';
import { useGameLoop, useSceneDrag, type Pt } from '../shared/scene';
import { findVariant } from '../variants';
import type { GameResult } from '../types';
import { flareVariants } from './variants';
import {
  BIN,
  BOARD,
  COPY,
  cookHint,
  cutLine,
  drag,
  flarePower,
  freshSim,
  grab,
  GRATE,
  grimeBin,
  hasLid,
  HINGE_Y,
  HOT_X,
  itemHit,
  KNOB,
  lidOpen,
  PLATE,
  release,
  rimY,
  SHUT_Y,
  stageTool,
  tickSim,
  TRAY,
  VBH,
  VBW,
  VENT,
  type Sim,
  type Stage,
} from './flareSim';
import { Board, CookBar, CutGuide, FoodArt, Flares, GreaseFire, GrillBox, GrillFront, LidArt, Plate, Puffs, ToolArt } from './art';
import { FlareDemo } from './FlareDemo';

const TOOL_KEY: Record<string, string> = { knife: 'trim-knife', wire: 'wire-brush', brush: 'oil-brush', towel: 'paper-towel', water: 'spray-bottle' };
const FOOD_KEY: Record<string, string> = { chop: 'food-chop', patty: 'food-patty', thigh: 'food-chicken', sausage: 'food-sausage' };

type Props = { variant?: string; title: string; instruction: string; onComplete: (r: GameResult) => void };

export function FlareGame({ variant, title, instruction, onComplete }: Props) {
  const vr = findVariant(flareVariants, variant);
  const sim = useRef<Sim>(freshSim(vr));
  const [phase, setPhase] = useState<'brief' | 'play' | 'won' | 'failed'>('brief');
  const [failText, setFailText] = useState('');
  const [timeLeft, setTimeLeft] = useState(vr?.timeLimit ?? 0);
  const clock = useRef(vr?.timeLimit ?? 0);
  const [stage, setStage] = useState<Stage>(sim.current.stage);
  const { toast, show } = useToast();
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const guides = !vr?.night;

  useEffect(() => {
    preloadSfx(['pickup', 'drop', 'step', 'wrong', 'whoosh', 'clunk', 'creak', 'snap', 'tap', 'ratchet', 'correct', 'thud', 'win', 'fail']);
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
    stopLoops();
  };

  const mistake = (text: string) => {
    if (vr?.maxMistakes !== undefined && sim.current.mistakes > vr.maxMistakes) {
      fail(`${text.split('!')[0]}. One strike and you're out`);
      return;
    }
    fx.bad();
    toastCd.current = 0;
    toastOnce(text, 'bad');
  };

  const drain = () => {
    const s = sim.current;
    const evs = s.ev;
    s.ev = [];
    for (const e of evs) {
      if (e.type === 'sfx') play(e.name, e.vol ?? 1);
      else if (e.type === 'mistake') mistake(e.text);
      else if (e.type === 'fail') fail(e.text);
      else if (e.type === 'info') toastOnce(e.text, 'info');
      else if (e.type === 'good') {
        toastCd.current = 0;
        toastOnce(e.text, 'good');
      } else if (e.type === 'advance') {
        setStage(e.stage);
        if (e.stage === 'won') {
          release(s);
          stopLoops();
          phaseRef.current = 'won';
          setPhase('won');
        } else fx.step();
      }
    }
  };

  /** glossary key of whatever is under a point (hover / quick tap), using the live positions */
  const info = (p: Pt): string | null => {
    const s = sim.current;
    for (const tl of s.tools) if (Math.hypot(p.x - (tl.x + 4), p.y - (tl.y - 24)) < 30) return TOOL_KEY[tl.id];
    if (hasLid(s) && s.lid > 0.6 && Math.hypot(p.x - 200, p.y - (SHUT_Y - 118)) < 18) return 'lid-dial';
    const shut = hasLid(s) && s.lid > 0.5;
    if (shut) {
      if (p.x > 36 && p.x < 364 && p.y > 130 && p.y < rimY(s.lid) + 18) return 'lid';
    }
    for (const f of s.flares) if (Math.hypot(p.x - f.x, p.y - f.y) < 26) return 'flare-up';
    if (s.gfState === 'burning' && p.x > 48 && p.x < 352 && p.y > GRATE.y0 - 20 && p.y < SHUT_Y + 6) return 'grease-fire';
    for (let i = s.items.length - 1; i >= 0; i--) {
      const it = s.items[i];
      if (s.held?.kind === 'item' && s.held.i === i) continue;
      if (it.where === 'grate' && shut) continue;
      if (Math.hypot(p.x - (it.x + 24 * s.sc), p.y - (it.y - 16 * s.sc)) < 11 && s.stage === 'cook' && it.where !== 'plate') return 'cook-ring';
      if (itemHit(s, it, p, 2)) return FOOD_KEY[it.food];
    }
    if (hasLid(s) && !shut) {
      const ry = rimY(s.lid);
      if (p.x > 40 && p.x < 360 && p.y > ry - 26 && p.y < Math.max(ry + 26, HINGE_Y - 4)) return 'lid';
    }
    if (vr?.gas) {
      if (Math.hypot(p.x - KNOB.x, p.y - KNOB.y) < 32) return 'gas-knob';
    } else if (Math.abs(p.y - VENT.y) < 14 && p.x > VENT.x0 - 40 && p.x < VENT.x1 + 40) return 'vent';
    if (Math.abs(p.x - (TRAY.x + s.tray.dx)) < TRAY.w / 2 + 10 && Math.abs(p.y - TRAY.y) < 14) return 'drip-tray';
    if (p.x > BIN.x && p.x < BIN.x + BIN.w && p.y > BIN.y - 8 && p.y < BIN.y + BIN.h) return 'grease-bin';
    if (guides && p.y > GRATE.y1 + 16 && p.y < GRATE.y1 + 38) {
      if (p.x > 70 && p.x < 124) return 'direct-heat';
      if (p.x > 274 && p.x < 332) return 'indirect-heat';
    }
    if (p.x > BOARD.x && p.x < BOARD.x + BOARD.w && p.y > BOARD.y && p.y < BOARD.y + BOARD.h) return 'cutting-board';
    if (Math.hypot(p.x - PLATE.x, p.y - PLATE.y) < PLATE.r) return 'plating';
    if (p.x >= GRATE.x0 && p.x <= GRATE.x1 && p.y >= GRATE.y0 && p.y <= GRATE.y1) return s.grime[grimeBin(p)] > 0.04 ? 'grime' : 'grate';
    return null;
  };

  const { bind, size, fit } = useSceneDrag(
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
    const s = sim.current;
    toastCd.current = Math.max(0, toastCd.current - dt);
    if (phaseRef.current === 'brief') return;
    const playing = phaseRef.current === 'play';
    tickSim(s, dt, playing);
    drain();
    if (playing) {
      loop('sizzle', Math.min(0.55, (s.sizzle ?? 0) * 0.22));
      loop('flare', Math.min(0.8, flarePower(s) * 0.35));
    } else {
      loop('sizzle', 0);
      loop('flare', 0);
    }
    if (vr?.timeLimit && phaseRef.current === 'play') {
      const before = Math.ceil(clock.current);
      clock.current = Math.max(0, clock.current - dt);
      const now = Math.ceil(clock.current);
      if (now !== before) {
        setTimeLeft(now);
        if (now <= 5 && now > 0) play('beep', 0.4);
      }
      if (clock.current <= 0) fail('Out of time. The crowd went hungry');
    }
  }, phase !== 'brief');

  const restart = () => {
    sim.current = freshSim(vr);
    clock.current = vr?.timeLimit ?? 0;
    setTimeLeft(clock.current);
    setStage(sim.current.stage);
    phaseRef.current = 'play';
    setPhase('play');
  };

  const s = sim.current;
  // dev-only hook so automated browser tests can drive the scene
  if (__DEV__) {
    (globalThis as { __forgeFlare?: unknown }).__forgeFlare = {
      sim: s,
      fit: { s: fit.s, ox: fit.ox, oy: fit.oy },
      targets: () => ({
        items: s.items.map((it) => ({ x: it.x, y: it.y, where: it.where, cook: it.cook, char: it.char, exposure: it.exposure, food: it.food, trim: it.trim, cut: it.cut.slice(), oil: it.oil, wet: it.wet, line: it.trim ? cutLine(s, it) : [] })),
        tools: Object.fromEntries(s.tools.map((tl) => [tl.id, { x: tl.x, y: tl.y }])),
        lid: { x: 200, y: rimY(s.lid), a: s.lid },
        vent: { x: VENT.x0 + (VENT.x1 - VENT.x0) * s.air, y: VENT.y, x0: VENT.x0, x1: VENT.x1 },
        knob: KNOB,
        tray: { x: TRAY.x + s.tray.dx + TRAY.w / 2 + 3, y: TRAY.y, grease: s.tray.grease },
        plate: PLATE,
        grate: GRATE,
        stage: s.stage,
        gf: s.gf,
        gfState: s.gfState,
        air: s.air,
        mistakes: s.mistakes,
        flares: s.flares.map((f) => ({ x: f.x, y: f.y, k: f.k })),
      }),
    };
  }
  const t = s.t;
  const pulse = 0.5 + 0.5 * Math.sin(t * 5);
  const idx = Math.max(0, s.stages.indexOf(stage === 'won' ? 'cook' : stage));
  const copy = COPY[stage];
  const hint = phase === 'play' ? (stage === 'cook' ? cookHint(s) : copy.hint) : '';
  const stars = Math.max(1, 3 - s.mistakes);
  const held = s.held;
  const heldItem = held?.kind === 'item' ? s.items[held.i] : null;
  const curTool = stageTool(s);
  const gfBurning = s.gfState === 'burning';
  const cook = stage === 'cook' && phase === 'play';
  const airActive = cook && (gfBurning ? (hasLid(s) ? s.lid > 0.85 && s.air >= 0.12 : s.air >= 0.12) : s.gfState === 'out' && s.air < 0.5 && lidOpen(s));
  const lidActive = cook && hasLid(s) && (gfBurning ? s.lid < 0.85 : s.gfState === 'out' && s.air >= 0.5 && s.lid > 0.3);
  const lidOver = hasLid(s) && s.lid > 0.3;
  const temp = Math.min(1, 0.35 + s.heat * 0.35 + (gfBurning ? s.gf * 0.4 : 0));
  const night = !!vr?.night;
  const flameVisible = !lidOver || !hasLid(s);

  const items = s.items.filter((it) => it !== heldItem);
  const grateItems = items.filter((it) => it.where === 'grate' && !it.tw);
  const otherItems = items.filter((it) => !(it.where === 'grate' && !it.tw));
  const fire = (
    <G>
      <Flares flares={s.flares} t={t} sc={s.sc} />
      {gfBurning && <GreaseFire gf={s.gf} t={t} />}
    </G>
  );

  return (
    <GameRoot bg="#151B21">
      <HintBar
        title={`${idx + 1} · ${copy.title}`}
        hint={hint}
        step={idx}
        total={s.stages.length}
        tone={gfBurning && phase === 'play' ? 'warn' : 'normal'}
        accent={colors.red}
        right={
          phase === 'play' ? (
            <View style={styles.right}>
              {!!vr?.timeLimit && <Text style={[styles.timer, timeLeft <= 10 && { color: colors.red }]}>{timeLeft}s</Text>}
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
            <Defs>
              <RadialGradient id="night" cx={130} cy={280} r={380} gradientUnits="userSpaceOnUse">
                <Stop offset="0" stopColor="#05070A" stopOpacity={0.05} />
                <Stop offset="0.45" stopColor="#05070A" stopOpacity={0.55} />
                <Stop offset="1" stopColor="#05070A" stopOpacity={0.88} />
              </RadialGradient>
            </Defs>
            {/* patio (oversized so letterboxing never shows) */}
            <Rect x={-800} y={-800} width={VBW + 1600} height={800 + 470} fill="#1B232B" />
            <Rect x={-800} y={470} width={VBW + 1600} height={1000} fill="#2E2620" />
            {[490, 530, 575, 625].map((y) => (
              <Line key={y} x1={-800} y1={y} x2={VBW + 800} y2={y} stroke="#251E19" strokeWidth={3} />
            ))}
            {/* tool shelf */}
            <Rect x={-800} y={78} width={VBW + 1600} height={10} fill="#4A3828" />
            <Rect x={-800} y={86} width={VBW + 1600} height={4} fill="#2A2018" />

            <GrillFront
              air={s.air}
              gas={!!vr?.gas}
              trayDx={s.tray.dx}
              tilt={s.tray.tilt}
              grease={s.tray.grease}
              trayActive={phase === 'play' && stage === 'tray' && held?.kind !== 'tray'}
              airActive={airActive}
              pulse={pulse}
              vent={VENT}
              knob={KNOB}
              tray={TRAY}
              bin={BIN}
              guides={guides}
            />
            {stage === 'tray' && !s.tray.emptied && guides && phase === 'play' && held?.kind !== 'tray' && (
              <Path
                d={`M${TRAY.x + TRAY.w / 2 + 22 + s.tray.dx},${TRAY.y} l${Math.max(0, TRAY.pour - s.tray.dx) * 0.5 + 10},0 m-8,-7 l8,7 l-8,7`}
                stroke="#FFFFFF"
                strokeWidth={3}
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity={0.6 + pulse * 0.3}
              />
            )}
            <GrillBox heat={s.heat} gas={!!vr?.gas} grime={s.grime} guides={guides && stage === 'cook'} t={t} />

            <Board x={BOARD.x} y={BOARD.y} w={BOARD.w} h={BOARD.h} />
            <Plate x={PLATE.x} y={PLATE.y} r={PLATE.r} glow={heldItem && heldItem.cook >= 1 ? 0.5 + pulse * 0.5 : 0} />

            {/* food on the grate, then flames licking up around it */}
            {grateItems.map((it, i) => (
              <G key={`g${i}`}>
                {it.exposure < 0.05 && it.cook < 1.8 && s.heat > 0.3 && it.x < HOT_X + 10 && !lidOver && (
                  <G>
                    {[0, 1].map((k) => {
                      const ph = (t * 1.4 + k * 0.5 + i * 0.3) % 1;
                      return <Circle key={k} cx={it.x - 8 + k * 16} cy={it.y + 14 * s.sc + ph * 16} r={2} fill="#F5D07A" opacity={(1 - ph) * 0.8} />;
                    })}
                  </G>
                )}
                <FoodArt it={it} sc={s.sc} lift={false} />
              </G>
            ))}
            {fire}
            {otherItems.map((it, i) => (
              <FoodArt key={`o${i}`} it={it} sc={s.sc} lift={false} />
            ))}

            {hasLid(s) && <LidArt a={s.lid} gf={gfBurning ? s.gf : 0} t={t} active={lidActive} pulse={pulse} temp={temp} />}
            <Puffs puffs={s.puffs} />
            {!!vr?.wind && s.gust > 0 && (
              <G opacity={Math.min(1, s.gust) * 0.7}>
                {[0, 1, 2, 3, 4, 5].map((k) => {
                  const x = ((t * 420 + k * 97) % 560) - 80;
                  const y = 150 + ((k * 61) % 230);
                  return <Path key={k} d={`M${x},${y} q30,-8 60,0 t60,0`} stroke="#E9EEF2" strokeWidth={3} fill="none" strokeLinecap="round" />;
                })}
              </G>
            )}

            {night && <Rect x={-800} y={-800} width={VBW + 1600} height={VBH + 1600} fill="url(#night)" />}
            {night && flameVisible && fire}

            {/* HUD over the food */}
            {s.items.map((it, i) => (
              <G key={`h${i}`}>
                {it.trim && stage === 'trim' && <CutGuide it={it} sc={s.sc} t={t} guides />}
                {stage === 'cook' && it.where !== 'plate' && (it.where === 'grate' || it.cook > 0) && !(lidOver && it.where === 'grate') && <CookBar it={it} sc={s.sc} />}
                {stage === 'cook' && it.where === 'grate' && it.exposure > 0.25 && !lidOver && (
                  <Circle cx={it.x} cy={it.y} r={(34 + pulse * 6) * s.sc} fill="none" stroke={colors.red} strokeWidth={3} opacity={0.9} />
                )}
                {phase === 'play' && guides && ((stage === 'oil' && it.oil < 1) || (stage === 'dry' && it.wet > 0)) && (
                  <Circle cx={it.x} cy={it.y} r={(36 + pulse * 3) * s.sc} fill="none" stroke="#FFFFFF" strokeWidth={2} strokeDasharray="5 5" opacity={0.7} />
                )}
              </G>
            ))}
            {heldItem && (
              <G>
                <FoodArt it={heldItem} sc={s.sc} lift />
                {stage === 'cook' && <CookBar it={heldItem} sc={s.sc} />}
              </G>
            )}

            {/* tools */}
            {s.tools.map((tl) => (
              <G key={tl.id}>
                <ToolArt id={tl.id} x={tl.x} y={tl.y} held={tl.held} active={phase === 'play' && tl.id === curTool && !(curTool === 'knife' && stage !== 'trim')} pulse={pulse} />
              </G>
            ))}
            {s.spray > 0 &&
              (() => {
                const w = s.tools.find((x) => x.id === 'water');
                if (!w) return null;
                return [0, 1, 2, 3, 4, 5].map((k) => {
                  const ph = ((t * 6 + k / 6) % 1) * 30;
                  return <Circle key={k} cx={w.x - 4 - ph * 0.3 + (k - 2.5) * ph * 0.12} cy={w.y + 4 + ph} r={2.2} fill="#8FD0FF" opacity={s.spray} />;
                });
              })()}
          </Svg>
        )}
        <Toast toast={toast} />
      </View>

      {phase === 'brief' && (
        <BriefCard
          kicker={vr ? `FLARE-UPS · ${vr.tag.toUpperCase()}` : 'GRILL · FLARE-UPS'}
          title={vr?.title ?? title}
          accent={colors.red}
          visual={<FlareDemo />}
          bullets={vr?.bullets ? [...vr.bullets.slice(0, 2), 'Move it, lid it. Never water'] : ['Prep: trim fat, empty the tray, oil the food', 'Flare? Drag food to the cool side or lid down', instruction || 'Never spray water on grease']}
          cta="Fire it up"
          onStart={restart}
        />
      )}
      {phase === 'won' && (
        <ResultCard
          success
          title="Cooked, not cremated"
          stars={stars}
          notes={[s.mistakes === 0 ? 'Zero mistakes. Calm hands.' : `${s.mistakes} mistake${s.mistakes === 1 ? '' : 's'}.`, vr?.winNote ?? 'Fat fuels flares. Move it, lid it, never water.']}
          visual={<FlareDemo done />}
          onDone={() => onComplete({ stars, score: Math.round((stars / 3) * 100) })}
          onRetry={restart}
        />
      )}
      {phase === 'failed' && (
        <ResultCard
          success={false}
          title="Fire won"
          stars={0}
          notes={[failText, 'Move food, lid down, vents shut. Never water.']}
          visual={<FlareDemo />}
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
