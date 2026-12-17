import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, Path, Rect, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import { fx, play, preloadSfx } from '@/src/audio/sfx';
import { BriefCard, GameRoot, HintBar, ResultCard, Toast, useToast } from '../shared/GameShell';
import { RotaryTracker, useGameLoop, useSceneDrag, type Pt } from '../shared/scene';
import { findVariant } from '../variants';
import type { GameResult } from '../types';
import { compassVariants } from './variants';
import { act, COMPASS_C, curTask, describe, deviation, freshSim, norm, score, settled, shedErr, starsOf, tick, type Sim } from './compassSim';
import { BaseplateCompass, fmtDeg } from './CompassArt';
import { MetalArt, Panorama, PX_PER_DEG } from './art';
import { CompassDemo } from './CompassDemo';

type Props = { variant?: string; title: string; instruction: string; onComplete: (r: GameResult) => void };

const VBW = 360;
const VBH = 600;
const PANO_H = 236;
const R = 74;
const PACK = { x: 6, y: 250, w: 74, h: 74 };

type Btn = { id: string; x: number; y: number; w: number; h: number; label: string; sub?: string; tone?: 'go' };

export function CompassGame({ variant, title, instruction, onComplete }: Props) {
  const vr = findVariant(compassVariants, variant);
  const sim = useRef<Sim>(freshSim(vr));
  const [phase, setPhase] = useState<'brief' | 'play' | 'won' | 'failed'>('brief');
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const [failText, setFailText] = useState('');
  const [, setStep] = useState(0);
  const clock = useRef(vr?.timeLimit ?? 0);
  const [timeLeft, setTimeLeft] = useState(vr?.timeLimit ?? 0);
  const drag = useRef<{ mode: 'none' | 'turn' | 'bezel' | 'metal'; start: Pt; h0: number; item: number }>({ mode: 'none', start: { x: 0, y: 0 }, h0: 0, item: -1 });
  const rot = useRef(new RotaryTracker());
  const { toast, show } = useToast();
  const lastTick = useRef(0);

  useEffect(() => {
    preloadSfx(['correct', 'wrong', 'tap', 'step', 'win', 'fail', 'pickup', 'drop', 'beep', 'ratchet']);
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
      if (e.type === 'good') {
        fx.good();
        show(e.text, 'good', 2200);
      } else if (e.type === 'bad') {
        if (vr?.maxMistakes !== undefined && s.mistakes > vr.maxMistakes) {
          fail(`${e.text} One strike and you're out.`);
          return;
        }
        fx.bad();
        show(e.text, 'bad', 2400);
      } else if (e.type === 'info') {
        play('tap', 0.5);
        show(e.text, 'info', 1800);
      } else if (e.type === 'next') setStep((n) => n + 1);
      else if (e.type === 'won') {
        phaseRef.current = 'won';
        setPhase('won');
      }
    }
  };

  const s = sim.current;
  const task = curTask(s);
  const copy = task ? describe(s, task) : { short: '', title: '', hint: '', action: 'Go' };
  const needsStepper = task?.kind === 'toTrue' && s.sub === 1;
  const needsScrew = task?.kind === 'screw';

  const buttons: Btn[] = [
    { id: 'bL', x: 8, y: 556, w: 44, h: 40, label: '‹', sub: 'bezel' },
    { id: 'bR', x: 56, y: 556, w: 44, h: 40, label: '›', sub: 'bezel' },
    { id: 'tL', x: 108, y: 556, w: 44, h: 40, label: '⟲', sub: 'turn' },
    { id: 'tR', x: 156, y: 556, w: 44, h: 40, label: '⟳', sub: 'turn' },
    { id: 'act', x: 208, y: 556, w: 144, h: 40, label: copy.action, tone: 'go' },
  ];
  if (needsStepper) {
    buttons.push({ id: 'gM', x: 8, y: 330, w: 36, h: 36, label: '−' });
    buttons.push({ id: 'gP', x: 48, y: 330, w: 36, h: 36, label: '+' });
  }
  if (needsScrew) {
    buttons.push({ id: 'sM', x: 8, y: 330, w: 36, h: 36, label: '−' });
    buttons.push({ id: 'sP', x: 48, y: 330, w: 36, h: 36, label: '+' });
  }

  const press = (id: string) => {
    const sm = sim.current;
    if (id === 'act') {
      act(sm);
      drain();
      return;
    }
    play('tap', 0.5);
    if (id === 'bL') sm.bezel = norm(sm.bezel - 1);
    if (id === 'bR') sm.bezel = norm(sm.bezel + 1);
    if (id === 'tL') sm.heading = norm(sm.heading - 1);
    if (id === 'tR') sm.heading = norm(sm.heading + 1);
    if (id === 'gM') sm.guess = norm(sm.guess - 1);
    if (id === 'gP') sm.guess = norm(sm.guess + 1);
    if (id === 'sM') sm.screw = Math.max(-30, sm.screw - 1);
    if (id === 'sP') sm.screw = Math.min(30, sm.screw + 1);
  };

  const { bind, size } = useSceneDrag(
    VBW,
    VBH,
    {
      onDown: (p) => {
        if (phaseRef.current !== 'play') return false;
        const sm = sim.current;
        for (const b of buttons) {
          if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
            press(b.id);
            return false;
          }
        }
        for (let i = 0; i < sm.metal.length; i++) {
          const it = sm.metal[i];
          if (!it.packed && Math.hypot(p.x - it.x, p.y - it.y) < 28) {
            drag.current = { mode: 'metal', start: p, h0: 0, item: i };
            play('pickup', 0.6);
            return true;
          }
        }
        const d = Math.hypot(p.x - COMPASS_C.x, p.y - COMPASS_C.y);
        if (p.y > PANO_H && d > R * 0.5 && d < R * 1.35) {
          rot.current.start(p, COMPASS_C);
          drag.current = { mode: 'bezel', start: p, h0: sm.bezel, item: -1 };
          return true;
        }
        drag.current = { mode: 'turn', start: p, h0: sm.heading, item: -1 };
        return true;
      },
      onMove: (p) => {
        const sm = sim.current;
        const g = drag.current;
        if (g.mode === 'turn') sm.heading = norm(g.h0 - (p.x - g.start.x) / PX_PER_DEG);
        else if (g.mode === 'bezel') {
          const da = rot.current.move(p, COMPASS_C, 12);
          sm.bezel = norm(sm.bezel - (da * 180) / Math.PI);
          const tk = Math.round(sm.bezel / 5);
          if (tk !== lastTick.current) {
            lastTick.current = tk;
            play('ratchet', 0.15);
          }
        } else if (g.mode === 'metal') {
          const it = sm.metal[g.item];
          it.x = Math.max(16, Math.min(VBW - 16, p.x));
          it.y = Math.max(PANO_H + 10, Math.min(VBH - 60, p.y));
        }
      },
      onUp: () => {
        const sm = sim.current;
        const g = drag.current;
        if (g.mode === 'bezel') rot.current.end();
        if (g.mode === 'metal') {
          const it = sm.metal[g.item];
          if (it.x > PACK.x - 10 && it.x < PACK.x + PACK.w + 10 && it.y > PACK.y - 10 && it.y < PACK.y + PACK.h + 10) {
            it.packed = true;
            play('drop', 0.7);
            show(it.id === 'phone' ? 'Phone packed away.' : 'Knife packed away.', 'info', 1200);
          } else play('drop', 0.4);
        }
        g.mode = 'none';
      },
    },
    phase === 'play',
  );

  useGameLoop((dt) => {
    const sm = sim.current;
    if (phaseRef.current !== 'play') return;
    tick(sm, dt);
    if (vr?.timeLimit) {
      const before = Math.ceil(clock.current);
      clock.current = Math.max(0, clock.current - dt);
      const now = Math.ceil(clock.current);
      if (now !== before) {
        setTimeLeft(now);
        if (now <= 10 && now > 0) play('beep', 0.35);
      }
      if (clock.current <= 0) fail('The storm caught you. Practise the routine: aim, dial, box, read.');
    }
  }, phase === 'play');

  const restart = () => {
    sim.current = freshSim(vr);
    clock.current = vr?.timeLimit ?? 0;
    setTimeLeft(clock.current);
    setStep(0);
    phaseRef.current = 'play';
    setPhase('play');
  };

  if (__DEV__ || (globalThis as { __forgeTest?: boolean }).__forgeTest) {
    (globalThis as { __forgeCompass?: unknown }).__forgeCompass = { sim: s, buttons, C: COMPASS_C, R };
  }

  const night = !!vr?.night;
  const err = shedErr(s);
  const boxed = Math.abs(err) <= 4 && settled(s);
  const target = task && 'target' in task ? task.target : undefined;
  const T = (x: number, y: number, text: string, size = 12, color: string = colors.text, anchor: 'start' | 'middle' | 'end' = 'start') => (
    <SvgText x={x} y={y} fontSize={size} fontFamily={fonts.heavy} fontWeight="800" fill={color} textAnchor={anchor}>
      {text}
    </SvgText>
  );

  return (
    <GameRoot bg="#151B21">
      <HintBar
        title={phase === 'play' ? `${Math.min(s.i + 1, s.tasks.length)} · ${copy.short}` : title}
        hint={phase === 'play' ? copy.title : instruction}
        step={s.i}
        total={s.tasks.length}
        accent={colors.blue}
        right={
          phase === 'play' ? (
            <View style={styles.right}>
              {!!vr?.timeLimit && <Text style={[styles.timer, timeLeft <= 20 && { color: colors.red }]}>{timeLeft}s</Text>}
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
              <ClipPath id="cpPano">
                <Rect x={0} y={0} width={VBW} height={PANO_H} />
              </ClipPath>
            </Defs>
            <Rect x={-400} y={-400} width={VBW + 800} height={VBH + 800} fill={night ? '#0A0D0A' : '#2A3326'} />
            <G clipPath="url(#cpPano)">
              <Panorama heading={s.heading} landmarks={s.landmarks} w={VBW} h={PANO_H} night={night} whiteout={vr?.whiteout} target={target} t={s.t} />
            </G>
            <Rect x={0} y={PANO_H} width={VBW} height={3} fill="#0C1014" />
            {/* ground texture at your feet */}
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
              <Path key={i} d={`M${(i * 41) % 360} ${270 + ((i * 67) % 260)} l4 -8 l4 8`} stroke={night ? '#141C14' : '#3C4A30'} strokeWidth={2} fill="none" />
            ))}
            {/* hands */}
            <Path d={`M${COMPASS_C.x - 110} 600 Q${COMPASS_C.x - 100} 520 ${COMPASS_C.x - 70} ${COMPASS_C.y + 90} L${COMPASS_C.x - 40} ${COMPASS_C.y + 104} Q${COMPASS_C.x - 70} 560 ${COMPASS_C.x - 60} 600 Z`} fill={night ? '#3A2E26' : '#D9A57E'} stroke="#0C1014" strokeWidth={2} />
            <Path d={`M${COMPASS_C.x + 110} 600 Q${COMPASS_C.x + 100} 520 ${COMPASS_C.x + 70} ${COMPASS_C.y + 90} L${COMPASS_C.x + 40} ${COMPASS_C.y + 104} Q${COMPASS_C.x + 70} 560 ${COMPASS_C.x + 60} 600 Z`} fill={night ? '#3A2E26' : '#D9A57E'} stroke="#0C1014" strokeWidth={2} />
            <BaseplateCompass x={COMPASS_C.x} y={COMPASS_C.y} R={R} bezel={s.bezel} needle={s.needle} decl={s.screw} night={night} />
            {boxed && <Circle cx={COMPASS_C.x} cy={COMPASS_C.y} r={R * 1.04} fill="none" stroke={colors.green} strokeWidth={3} opacity={0.8} />}

            {/* index readout (the lens) */}
            <Rect x={282} y={262} width={72} height={56} rx={10} fill="#0C1014" stroke={colors.border} strokeWidth={2} />
            {T(318, 280, 'INDEX', 10, colors.textMute, 'middle')}
            {T(318, 306, fmtDeg(s.bezel), 20, colors.gold, 'middle')}
            <Rect x={282} y={326} width={72} height={40} rx={10} fill="#0C1014" stroke={boxed ? colors.green : colors.border} strokeWidth={2} />
            {T(318, 343, 'NEEDLE', 10, colors.textMute, 'middle')}
            {T(318, 359, boxed ? 'IN SHED' : !settled(s) ? 'SWINGING' : Math.abs(err) > 172 ? 'WHITE IN' : 'OUT', 11, boxed ? colors.green : colors.textDim, 'middle')}
            {s.screw !== 0 || task?.kind === 'screw' ? (
              <G>
                {T(318, 384, 'DECL SCREW', 9.5, colors.textMute, 'middle')}
                {T(318, 400, `${Math.abs(s.screw)}° ${s.screw >= 0 ? 'E' : 'W'}`, 13, colors.blue, 'middle')}
              </G>
            ) : null}

            {/* left box: stepper / screw / pack */}
            {needsStepper && (
              <G>
                <Rect x={6} y={262} width={82} height={110} rx={10} fill="#0C1014" stroke={colors.border} strokeWidth={2} />
                {T(47, 280, 'MAP (TRUE)', 9.5, colors.textMute, 'middle')}
                {T(47, 310, fmtDeg(s.guess), 18, colors.gold, 'middle')}
              </G>
            )}
            {needsScrew && (
              <G>
                <Rect x={6} y={262} width={82} height={110} rx={10} fill="#0C1014" stroke={colors.border} strokeWidth={2} />
                {T(47, 280, 'SCREW', 10, colors.textMute, 'middle')}
                {T(47, 310, `${Math.abs(s.screw)}° ${s.screw >= 0 ? 'E' : 'W'}`, 17, colors.blue, 'middle')}
              </G>
            )}
            {s.metal.length > 0 && (
              <G>
                <Rect x={PACK.x} y={PACK.y} width={PACK.w} height={PACK.h} rx={12} fill="#3A4A30" stroke={s.metal.every((m) => m.packed) ? colors.green : '#FFD23C'} strokeWidth={2} strokeDasharray="5 4" />
                {T(PACK.x + PACK.w / 2, PACK.y + 30, 'PACK', 12, colors.text, 'middle')}
                {T(PACK.x + PACK.w / 2, PACK.y + 48, `${s.metal.filter((m) => m.packed).length}/2`, 11, colors.textDim, 'middle')}
                {s.metal.map((m, i) => (!m.packed ? <MetalArt key={i} id={m.id} x={m.x} y={m.y} lift={drag.current.mode === 'metal' && drag.current.item === i} /> : null))}
                {deviation(s) > 3 && T(COMPASS_C.x, PANO_H + 20, `Needle pulled ${Math.round(deviation(s))}°!`, 11, colors.red, 'middle')}
              </G>
            )}

            {buttons.map((b) => (
              <G key={b.id}>
                <Rect x={b.x} y={b.y + 3} width={b.w} height={b.h} rx={10} fill={b.tone === 'go' ? colors.greenShadow : '#11161B'} />
                <Rect x={b.x} y={b.y} width={b.w} height={b.h} rx={10} fill={b.tone === 'go' ? colors.green : colors.surfaceHi} stroke="#0C1014" strokeWidth={2} />
                <SvgText x={b.x + b.w / 2} y={b.y + (b.sub ? 22 : b.label.length < 3 ? 27 : 25)} fontSize={b.label.length < 3 ? 22 : 15} fontFamily={fonts.black} fontWeight="900" fill={b.tone === 'go' ? '#0C1014' : colors.text} textAnchor="middle">
                  {b.label}
                </SvgText>
                {b.sub && T(b.x + b.w / 2, b.y + 35, b.sub, 9, colors.textMute, 'middle')}
              </G>
            ))}
            {T(COMPASS_C.x, 552, 'Drag the ring to turn the bezel · drag elsewhere to turn', 9.5, colors.textMute, 'middle')}
          </Svg>
        )}
        <Toast toast={toast} />
      </View>

      {phase === 'brief' && (
        <BriefCard
          kicker={vr ? `COMPASS · ${vr.tag.toUpperCase()}` : 'NAVIGATION · COMPASS'}
          title={vr?.title ?? title}
          accent={colors.blue}
          visual={<CompassDemo />}
          bullets={
            vr?.bullets
              ? [...vr.bullets.slice(0, 2), 'Red in the shed, then read the index']
              : [`Declination here: ${Math.abs(s.decl)}° ${s.decl >= 0 ? 'E' : 'W'} (${vr?.place ?? 'Colorado'})`, 'Aim, dial the bezel, red in the shed', 'Back bearing: ±180°']
          }
          cta="Pick up the compass"
          onStart={restart}
        />
      )}
      {phase === 'won' && (
        <ResultCard
          success
          title="Bang on bearing"
          stars={starsOf(s)}
          notes={[s.mistakes === 0 ? 'Zero slips.' : `${s.mistakes} slip${s.mistakes === 1 ? '' : 's'}.`, vr?.winNote ?? 'Aim, dial, red in the shed, read. Every time.']}
          visual={<CompassDemo done />}
          onDone={() => onComplete({ score: score(s), stars: starsOf(s) })}
          onRetry={restart}
        />
      )}
      {phase === 'failed' && (
        <ResultCard success={false} title="Off bearing" stars={0} notes={[failText, 'Aim, dial, box the needle, read.']} visual={<CompassDemo />} onDone={() => onComplete({ score: 0, stars: 0 })} onRetry={restart} />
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
