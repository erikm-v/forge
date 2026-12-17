import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { G, Line, Rect, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import { fx, play, preloadSfx } from '@/src/audio/sfx';
import { BriefCard, GameRoot, HintBar, ResultCard, Toast, useToast } from '../shared/GameShell';
import { useGameLoop, useSceneDrag, type Pt } from '../shared/scene';
import { findVariant } from '../variants';
import type { GameResult } from '../types';
import { BASE_ROUNDS, probeVariants } from './variants';
import {
  cToF,
  curRound,
  dragProbe,
  dropProbe,
  finalScore,
  freshSim,
  grabProbe,
  GRATE_Y,
  lockCal,
  nudgeCal,
  probeHit,
  pullItem,
  serveItem,
  tickSim,
  VBH,
  VBW,
  type Goal,
  type Item,
  type Sim,
} from './probeSim';
import { Board, Chip, GrillArt, IceGlass, MeatSection, OUT, ProbeArt } from './art';
import { ProbeDemo } from './ProbeDemo';

type Props = { variant?: string; title: string; instruction: string; onComplete: (r: GameResult) => void };

const CHIP_Y = 540;
const chipX = (n: number, i: number) => 200 + (i - (n - 1) / 2) * Math.min(128, 360 / n);
const CAL = { minus: { x: 140, y: 520 }, plus: { x: 260, y: 520 }, lock: { x: 200, y: 578 } };

function goalLabel(g: Goal, unit: 'C' | 'F') {
  const u = (c: number) => (unit === 'F' ? `${Math.round(cToF(c))}°F` : `${c}°C`);
  if (g.safe !== null) return g.rest ? `${u(g.safe)} + 3 MIN REST` : `SAFE ${u(g.safe)}`;
  const name = g.ideal[0] >= 57 ? 'MEDIUM' : 'MED-RARE';
  return `${name} ${unit === 'F' ? Math.round(cToF(g.ideal[0])) : g.ideal[0]}-${unit === 'F' ? Math.round(cToF(g.ideal[1])) : g.ideal[1]}°${unit}`;
}
const mmss = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;

export function ProbeGame({ variant, title, instruction, onComplete }: Props) {
  const vr = findVariant(probeVariants, variant);
  const unit = vr?.unit ?? 'C';
  const make = () =>
    freshSim({ rounds: vr?.rounds ?? BASE_ROUNDS, offset: vr?.offset ?? 3, unit, blind: !!vr?.blind, maxMistakes: vr?.maxMistakes });
  const sim = useRef<Sim>(make());
  const [phase, setPhase] = useState<'brief' | 'play' | 'won' | 'failed'>('brief');
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const [failText, setFailText] = useState('');
  const { toast, show } = useToast();
  const ver = useRef(0);
  const frame = useRef(0);

  useEffect(() => {
    preloadSfx(['pickup', 'drop', 'tap', 'correct', 'wrong', 'clunk', 'beep', 'step', 'win', 'fail']);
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
        if (s.mistakes > (vr?.maxMistakes ?? 5)) {
          fail(`${e.text}. ${vr?.maxMistakes === 0 ? "Inspector shut you down." : "Too many mistakes."}`);
          return;
        }
        fx.bad();
        show(e.text, 'bad', 2200);
      } else if (e.type === 'fail') {
        fail(e.text);
        return;
      } else if (e.type === 'info') show(e.text, 'info', 2200);
      else if (e.type === 'good') show(e.text, 'good', 1800);
      else if (e.type === 'round') fx.step();
      else if (e.type === 'won' && phaseRef.current === 'play') {
        phaseRef.current = 'won';
        setPhase('won');
      }
    }
  };

  const onDown = (p: Pt) => {
    const s = sim.current;
    if (s.between > 0) return false;
    const r = curRound(s);
    // chips
    if (r.kind === 'cal') {
      if (Math.hypot(p.x - CAL.minus.x, p.y - CAL.minus.y) < 30) {
        nudgeCal(s, 0.5);
        drain();
        return false;
      }
      if (Math.hypot(p.x - CAL.plus.x, p.y - CAL.plus.y) < 30) {
        nudgeCal(s, -0.5);
        drain();
        return false;
      }
      if (Math.abs(p.x - CAL.lock.x) < 60 && Math.abs(p.y - CAL.lock.y) < 24) {
        lockCal(s);
        drain();
        return false;
      }
    } else {
      const n = s.items.length;
      for (let i = 0; i < n; i++) {
        if (Math.abs(p.x - chipX(n, i)) < Math.min(60, 170 / n) && Math.abs(p.y - CHIP_Y) < 24) {
          const it = s.items[i];
          if (it.state === 'cook') pullItem(s, i);
          else if (it.state === 'rest') serveItem(s, i);
          drain();
          return false;
        }
      }
    }
    const ok = grabProbe(s, p);
    drain();
    return ok;
  };

  const info = (p: Pt): string | null => {
    const s = sim.current;
    if (probeHit(s, p)) return 'instant-read';
    return null;
  };

  const { bind, size } = useSceneDrag(
    VBW,
    VBH,
    {
      info,
      onDown,
      onMove: (p) => dragProbe(sim.current, p),
      onUp: () => {
        dropProbe(sim.current);
        drain();
      },
    },
    phase === 'play',
  );

  useGameLoop((dt) => {
    if (phaseRef.current !== 'play') return;
    tickSim(sim.current, dt);
    frame.current++;
    if (frame.current % 3 === 0) ver.current++;
    drain();
  }, phase === 'play');

  const restart = () => {
    sim.current = make();
    ver.current++;
    phaseRef.current = 'play';
    setPhase('play');
  };

  const s = sim.current;
  if (__DEV__ || (globalThis as { __forgeTest?: boolean }).__forgeTest) {
    (globalThis as { __forgeProbe?: unknown }).__forgeProbe = { sim: s, chipX, CHIP_Y, CAL };
  }
  const r = curRound(s);
  const t = s.rt;
  const pulse = 0.5 + 0.5 * Math.sin(t * 5);
  const main = unit === 'F' ? cToF(s.shown) : s.shown;
  const other = unit === 'F' ? s.shown : cToF(s.shown);
  const steady = s.steady > 0.5;
  const cooking = s.items.filter((it) => it.state === 'cook');
  const clock = cooking.length ? Math.max(...cooking.map((it) => it.cookT)) : 0;
  const roundIdx = Math.min(s.round, s.o.rounds.length - 1);
  const anyRest = s.items.some((it) => it.state === 'rest');
  const hintTitle = r.kind === 'cal' ? 'Calibrate' : s.items.map((it) => it.cut.name).join(' + ');
  const hint =
    r.kind === 'cal'
      ? `Tip in ice water, set it to ${unit === 'F' ? '32°F' : '0°C'}, then LOCK`
      : anyRest && !cooking.length
        ? 'Resting: watch carryover, then SERVE'
        : 'Probe the thickest centre. PULL at the number';
  const fs = finalScore(s);

  const itemChip = (it: Item, i: number, n: number) => {
    const x = chipX(n, i);
    const cx = it.x0 + (it.cut.w * it.sc) / 2;
    const w = Math.min(112, 340 / n);
    const restLeft = Math.max(0, it.goal.rest - it.restT);
    return (
      <G key={`c${i}`}>
        <Line x1={cx} y1={GRATE_Y + 6} x2={x} y2={CHIP_Y - 20} stroke="#FFFFFF" strokeWidth={1.5} strokeDasharray="3 5" opacity={0.35} />
        {it.state === 'cook' && <Chip x={x} y={CHIP_Y} w={w} h={38} label="PULL" color={colors.orange} />}
        {it.state === 'rest' && (
          <Chip x={x} y={CHIP_Y} w={w} h={38} label={restLeft > 0 ? `REST ${mmss(restLeft)}` : 'SERVE'} color={colors.green} disabled={restLeft > 0} pulse={restLeft > 0 ? 0 : pulse} />
        )}
        {it.state === 'served' && <Chip x={x} y={CHIP_Y} w={w} h={38} label="✓" color="#2E3944" text={colors.green} />}
        <SvgText x={x} y={CHIP_Y + 36} fontSize={n > 2 ? 11 : 12} fontFamily={fonts.heavy} fontWeight="800" fill={colors.gold} textAnchor="middle">
          {goalLabel(it.goal, unit)}
        </SvgText>
        <SvgText x={x} y={CHIP_Y + 54} fontSize={11} fontFamily={fonts.bold} fill={colors.textDim} textAnchor="middle">
          {it.state === 'cook' ? `on heat ${mmss(it.cookT)}` : it.state === 'rest' ? `rested ${mmss(it.restT)}` : 'served'}
        </SvgText>
      </G>
    );
  };

  return (
    <GameRoot bg="#151B21">
      <HintBar
        title={hintTitle}
        hint={phase === 'play' ? hint : ''}
        step={roundIdx}
        total={s.o.rounds.length}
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
            <Rect x={-800} y={-800} width={VBW + 1600} height={VBH + 1600} fill="#151B21" />
            <Rect x={-800} y={140} width={VBW + 1600} height={VBH + 800} fill="#1B232B" />

            {/* readout */}
            <Rect x={8} y={8} width={300} height={118} rx={16} fill="#0E1317" stroke="#2E3944" strokeWidth={3} />
            <Rect x={18} y={18} width={196} height={70} rx={10} fill="#C9E3B8" stroke={OUT} strokeWidth={2.5} />
            <SvgText x={116} y={68} fontSize={40} fontFamily={fonts.brand} fill={OUT} textAnchor="middle">
              {`${main.toFixed(1)}°${unit}`}
            </SvgText>
            <SvgText x={116} y={110} fontSize={16} fontFamily={fonts.heavy} fontWeight="800" fill={colors.textDim} textAnchor="middle">
              {`= ${other.toFixed(1)}°${unit === 'F' ? 'C' : 'F'}`}
            </SvgText>
            <Rect x={222} y={18} width={78} height={30} rx={15} fill={steady ? colors.green : '#2E3944'} stroke={OUT} strokeWidth={2} />
            <SvgText x={261} y={38} fontSize={12} fontFamily={fonts.heavy} fontWeight="800" fill={steady ? OUT : colors.textDim} textAnchor="middle">
              {steady ? 'STEADY' : 'READING'}
            </SvgText>
            {s.spot === 'bone' && (
              <G>
                <Rect x={222} y={56} width={78} height={28} rx={14} fill={colors.red} stroke={OUT} strokeWidth={2} />
                <SvgText x={261} y={75} fontSize={12} fontFamily={fonts.heavy} fontWeight="800" fill="#FFFFFF" textAnchor="middle">
                  HIT BONE
                </SvgText>
              </G>
            )}
            {r.kind === 'cook' && (
              <SvgText x={261} y={110} fontSize={12} fontFamily={fonts.heavy} fontWeight="800" fill={colors.textDim} textAnchor="middle">
                {cooking.length ? `clock ${mmss(clock)}` : 'off heat'}
              </SvgText>
            )}

            {r.kind === 'cal' ? (
              <G>
                <IceGlass t={t} active={s.spot !== 'water'} />
                <Chip x={CAL.minus.x} y={CAL.minus.y} w={56} h={44} label="−" color="#3C4A57" text={colors.text} />
                <Chip x={CAL.plus.x} y={CAL.plus.y} w={56} h={44} label="+" color="#3C4A57" text={colors.text} />
                <SvgText x={200} y={CAL.minus.y + 6} fontSize={13} fontFamily={fonts.heavy} fontWeight="800" fill={colors.textDim} textAnchor="middle">
                  CAL NUT
                </SvgText>
                <Chip x={CAL.lock.x} y={CAL.lock.y} w={120} h={40} label="LOCK" color={colors.gold} pulse={s.spot === 'water' && steady && Math.abs(s.shown) < 0.4 ? pulse : 0} />
              </G>
            ) : (
              <G>
                <GrillArt t={t} resting={s.items.every((it) => it.state !== 'cook')} />
                {s.items.map((it, i) => (it.state !== 'cook' ? <Board key={`b${i}`} it={it} /> : null))}
                {s.items.map((it, i) =>
                  it.state === 'served' ? null : <MeatSection key={`m${s.round}-${i}`} it={it} idx={i} v={ver.current} blind={s.o.blind} />,
                )}
                {s.items.map((it, i) => itemChip(it, i, s.items.length))}
                {!s.o.blind && (
                  <SvgText x={200} y={182} fontSize={12} fontFamily={fonts.heavy} fontWeight="800" fill={colors.textMute} textAnchor="middle">
                    {anyRest && !cooking.length ? 'RESTING ON THE BOARD' : 'CROSS-SECTION · LID DOWN'}
                  </SvgText>
                )}
              </G>
            )}
            <ProbeArt
              x={s.probe.x}
              y={s.probe.y}
              held={s.probe.held}
              shown={`${Math.round(main)}`}
              unitLabel={`°${unit}`}
            />
            {s.between > 0 && (
              <G>
                <Rect x={60} y={260} width={280} height={60} rx={18} fill={colors.green} stroke={OUT} strokeWidth={3} />
                <SvgText x={200} y={298} fontSize={20} fontFamily={fonts.brand} fill={OUT} textAnchor="middle">
                  {r.kind === 'cal' ? 'Calibrated!' : 'Plated!'}
                </SvgText>
              </G>
            )}
          </Svg>
        )}
        <Toast toast={toast} />
      </View>

      {phase === 'brief' && (
        <BriefCard
          kicker={vr ? `THERMOMETER · ${vr.tag.toUpperCase()}` : 'GRILL · THERMOMETER'}
          title={vr?.title ?? title}
          visual={<ProbeDemo />}
          bullets={
            vr?.bullets
              ? [...vr.bullets.slice(0, 2), 'Pull at the number, from the thick centre']
              : ['Ice-water test first: it must read 0°C (32°F)', 'Probe the thickest centre, off bone and fat', instruction || 'Pull at the safe number. Rest whole cuts 3 min']
          }
          cta="Light the grill"
          onStart={restart}
        />
      )}
      {phase === 'won' && (
        <ResultCard
          success
          title="Safe and juicy"
          stars={fs.stars}
          notes={[s.mistakes === 0 ? `Score ${fs.score}. No mistakes.` : `Score ${fs.score}. ${s.mistakes} mistake${s.mistakes === 1 ? '' : 's'}.`, vr?.winNote ?? 'Poultry 74°C, ground 71°C, whole cuts and fish 63°C.']}
          visual={<ProbeDemo done />}
          onDone={() => onComplete({ score: fs.score, stars: fs.stars })}
          onRetry={restart}
        />
      )}
      {phase === 'failed' && (
        <ResultCard
          success={false}
          title="Not safe to serve"
          stars={0}
          notes={[failText, 'Thickest centre, off the bone. Trust the number, not the colour.']}
          visual={<ProbeDemo />}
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

