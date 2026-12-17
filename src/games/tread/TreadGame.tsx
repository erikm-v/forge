import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, G, RadialGradient, Rect, Stop } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import { fx, play, preloadSfx, stopLoops } from '@/src/audio/sfx';
import { BriefCard, GameRoot, HintBar, ResultCard, Toast, useToast } from '../shared/GameShell';
import { useGameLoop, useSceneDrag, type Pt } from '../shared/scene';
import { findVariant } from '../variants';
import type { GameResult } from '../types';
import { treadVariants, type WheelId } from './variants';
import {
  AIR_DN,
  AIR_UP,
  BAND,
  CALIPER,
  NEXT_BTN,
  RIM,
  SLOTS,
  TEST_BTN,
  VALVE,
  VBH,
  VBW,
  WHEELS,
  WPOS,
  applyChip,
  chips,
  freshSim,
  grooveAt,
  hintFor,
  nextLabel,
  pressNext,
  seatTool,
  selectWheel,
  slotAt,
  startListen,
  swapSlots,
  tickSim,
  type Sim,
  type TagId,
} from './treadSim';
import { BrakeView, ChipArt, CoinInset, GaugeInset, OUT, Overview, PadInset, PlacedTags, PressureDial, RotateView, Sidewall, T, TestButton, ToolArt, TreadFace } from './art';
import { TreadDemo } from './TreadDemo';

type Props = { variant?: string; title: string; instruction: string; onComplete: (r: GameResult) => void };

const inRect = (p: Pt, r: { x: number; y: number; w: number; h: number }, pad = 0) => p.x >= r.x - pad && p.x <= r.x + r.w + pad && p.y >= r.y - pad && p.y <= r.y + r.h + pad;

const TAG_STYLE: Record<string, { text: string; color: string }> = {
  keep: { text: 'KEEP', color: '#7BC62D' },
  soon: { text: 'REPLACE SOON', color: '#FFB020' },
  now: { text: 'REPLACE NOW', color: '#F0524F' },
  align: { text: 'ALIGNMENT', color: '#3A9EE8' },
  shocks: { text: 'SHOCKS/STRUTS', color: '#B07CFF' },
  padsOk: { text: 'PADS OK', color: '#7BC62D' },
  pads: { text: 'NEW PADS', color: '#F0524F' },
  rotor: { text: 'ROTORS', color: '#FFB020' },
};

export function TreadGame({ variant, title, instruction, onComplete }: Props) {
  const vr = findVariant(treadVariants, variant);
  const sim = useRef<Sim>(freshSim(vr));
  const [phase, setPhase] = useState<'brief' | 'play' | 'won' | 'failed'>('brief');
  const [failText, setFailText] = useState('');
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const { toast, show } = useToast();
  const [, force] = useState(0);
  const rerender = () => force((n) => (n + 1) % 1e9);

  useEffect(() => {
    preloadSfx(['pickup', 'drop', 'tap', 'correct', 'wrong', 'whoosh', 'creak', 'crank', 'clunk', 'ratchet', 'win', 'fail']);
    return () => stopLoops();
  }, []);

  const drain = () => {
    const s = sim.current;
    const evs = s.out;
    s.out = [];
    for (const e of evs) {
      if (e.type === 'sfx') play(e.name, e.vol ?? 1);
      else if (e.type === 'mistake') {
        fx.bad();
        show(e.text, 'bad', 3000);
      } else if (e.type === 'fail') {
        phaseRef.current = 'failed';
        setFailText(e.text);
        setPhase('failed');
      } else show(e.text, e.type === 'good' ? 'good' : 'info', 2400);
    }
    if (s.stage === 'won' && phaseRef.current === 'play') {
      phaseRef.current = 'won';
      setPhase('won');
    }
  };

  const info = (p: Pt): string | null => {
    const s = sim.current;
    if (inRect(p, { x: 248, y: 8, w: 144, h: 60 })) return 'door-sticker';
    if (s.stage === 'tires') {
      for (const tl of s.tools) if (Math.hypot(p.x - tl.x, p.y - tl.y) < 26) return tl.id === 'gauge' ? 'tread-gauge' : tl.id === 'inflator' ? 'tire-inflator' : 'penny-test';
      if (inRect(p, { x: 300, y: 404, w: 92, h: 74 })) return 'sidewall';
      if (grooveAt(p) >= 0) return 'tread-groove';
    }
    if (s.stage === 'brakes') {
      if (Math.hypot(p.x - CALIPER.x, p.y - CALIPER.y) < 30) return 'brake-caliper';
    }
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
        s.torch = p;
        // shared: next button, road test, wheel select
        if (inRect(p, NEXT_BTN, 4)) {
          pressNext(s);
          drain();
          return false;
        }
        if (s.stage !== 'rotate') {
          if (inRect(p, TEST_BTN, 4)) {
            startListen(s);
            drain();
            return false;
          }
          for (const id of WHEELS) {
            if (Math.abs(p.x - WPOS[id].x) < 22 && Math.abs(p.y - WPOS[id].y) < 26) {
              selectWheel(s, id);
              drain();
              return false;
            }
          }
          for (const c of chips(s)) {
            if (inRect(p, c, 2)) {
              s.held = { k: 'chip', id: c.id, x: p.x - c.w / 2, y: p.y - c.h / 2 };
              play('pickup', 0.6);
              return true;
            }
          }
        }
        if (s.stage === 'tires') {
          if (s.inflatorOn) {
            if (inRect(p, AIR_UP, 4)) {
              s.held = { k: 'air', dir: 1 };
              s.air = 1;
              return true;
            }
            if (inRect(p, AIR_DN, 4)) {
              s.held = { k: 'air', dir: -1 };
              s.air = -1;
              return true;
            }
          }
          for (const tl of s.tools) {
            if (Math.hypot(p.x - tl.x, p.y - (tl.y - (tl.id === 'gauge' ? 20 : 0))) < 32) {
              s.held = { k: 'tool', id: tl.id, dx: tl.x - p.x, dy: tl.y - p.y };
              tl.groove = null;
              if (tl.id === 'inflator') {
                s.inflatorOn = false;
                s.air = 0;
              }
              play('pickup', 0.6);
              return true;
            }
          }
          return true;
        }
        if (s.stage === 'brakes') {
          const d = Math.hypot(p.x - RIM.x, p.y - RIM.y);
          if (d < RIM.r + 40 && d > 20) {
            s.held = { k: 'rim', last: Math.atan2(p.y - RIM.y, p.x - RIM.x) };
            return true;
          }
          return true;
        }
        if (s.stage === 'rotate') {
          const slot = slotAt(p);
          if (slot) {
            s.held = { k: 'token', slot, x: p.x, y: p.y };
            play('pickup', 0.6);
            return true;
          }
        }
        return true;
      },
      onMove: (p) => {
        const s = sim.current;
        s.torch = p;
        const h = s.held;
        if (!h) return;
        if (h.k === 'tool') {
          const tl = s.tools.find((x) => x.id === h.id)!;
          tl.x = p.x + h.dx;
          tl.y = p.y + h.dy;
        } else if (h.k === 'chip') {
          const c = chips(s).find((x) => x.id === h.id);
          if (c) {
            h.x = p.x - c.w / 2;
            h.y = p.y - c.h / 2;
          }
        } else if (h.k === 'rim') {
          const a = Math.atan2(p.y - RIM.y, p.x - RIM.x);
          let d = a - h.last;
          if (d > Math.PI) d -= Math.PI * 2;
          if (d < -Math.PI) d += Math.PI * 2;
          h.last = a;
          s.w[s.sel].rimA += (d * 180) / Math.PI;
        } else if (h.k === 'token') {
          h.x = p.x;
          h.y = p.y;
        }
      },
      onUp: (p) => {
        const s = sim.current;
        const h = s.held;
        s.held = null;
        if (!h) return;
        if (h.k === 'air') s.air = 0;
        else if (h.k === 'tool') {
          const tl = s.tools.find((x) => x.id === h.id)!;
          if (tl.id === 'inflator') {
            if (Math.hypot(tl.x - VALVE.x, tl.y + 14 - VALVE.y) < 44) {
              tl.x = VALVE.x;
              tl.y = VALVE.y - 24;
              s.inflatorOn = true;
              play('clunk', 0.6);
            } else {
              tl.x = tl.home.x;
              tl.y = tl.home.y;
            }
          } else {
            const k = grooveAt({ x: tl.x, y: tl.y });
            if (k >= 0) {
              for (const o of s.tools) if (o !== tl && o.groove !== null && o.id !== 'inflator') {
                o.groove = null;
                o.x = o.home.x;
                o.y = o.home.y;
              }
              seatTool(s, tl, k);
            } else {
              tl.x = tl.home.x;
              tl.y = tl.home.y;
              play('drop', 0.4);
            }
          }
        } else if (h.k === 'chip') {
          const target = s.stage === 'tires' ? inRect(p, BAND, 30) : Math.hypot(p.x - RIM.x, p.y - RIM.y) < RIM.r + 40;
          if (target) applyChip(s, h.id as TagId);
          else play('drop', 0.3);
        } else if (h.k === 'token') {
          const to = slotAt(p);
          if (to) swapSlots(s, h.slot, to);
        }
        drain();
      },
    },
    phase === 'play',
  );

  useGameLoop((dt) => {
    if (phaseRef.current !== 'play') return;
    tickSim(sim.current, dt);
    drain();
  }, phase === 'play');

  const restart = () => {
    sim.current = freshSim(vr);
    phaseRef.current = 'play';
    setPhase('play');
    rerender();
  };

  const s = sim.current;
  if (__DEV__) {
    (globalThis as { __forgeTread?: unknown }).__forgeTread = { sim: s, layout: { BAND, VALVE, AIR_UP, AIR_DN, NEXT_BTN, RIM, SLOTS, WPOS, TEST_BTN }, chips: () => chips(s) };
  }
  const t = s.t;
  const pulse = 0.5 + 0.5 * Math.sin(t * 5);
  const w = s.w[s.sel];
  const h = phase === 'play' ? hintFor(s) : { title: vr?.title ?? title, hint: '' };
  const held = s.held;
  const chipList = chips(s);
  const placed: { text: string; color: string }[] = [];
  if (s.stage === 'tires') {
    if (w.tread) placed.push(TAG_STYLE[w.tread]);
    for (const st of w.stickers) placed.push(TAG_STYLE[st]);
  } else if (s.stage === 'brakes') {
    if (w.pad) placed.push(TAG_STYLE[w.pad]);
    if (w.rotor) placed.push(TAG_STYLE.rotor);
  }
  const seated = s.tools.find((x) => x.groove !== null && x.id !== 'inflator');
  const dark = !!vr?.dark && s.stage !== 'rotate';
  const torchNearCaliper = !dark || Math.hypot(s.torch.x - CALIPER.x, s.torch.y - CALIPER.y) < 80;
  const insetLit = !dark || (seated ? Math.hypot(s.torch.x - seated.x, s.torch.y - seated.y) < 110 : false);
  const mistakes = s.mistakes;
  const stars = mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;
  const score = Math.max(10, 100 - mistakes * 12);
  const nl = nextLabel(s);
  const ready = nl !== 'NEXT WHEEL';

  return (
    <GameRoot bg="#151B21">
      <HintBar
        title={h.title}
        hint={h.hint}
        accent={colors.orange}
        right={
          phase === 'play' ? (
            <View style={styles.right}>
              {!!vr?.timeLimit && <Text style={[styles.timer, s.timeLeft <= 20 && { color: colors.red }]}>{Math.ceil(s.timeLeft)}s</Text>}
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
              <RadialGradient id="torch" cx={s.torch.x} cy={s.torch.y} r={130} gradientUnits="userSpaceOnUse">
                <Stop offset="0" stopColor="#05070A" stopOpacity={0} />
                <Stop offset="0.55" stopColor="#05070A" stopOpacity={0.35} />
                <Stop offset="1" stopColor="#05070A" stopOpacity={0.96} />
              </RadialGradient>
            </Defs>
            <Rect x={-800} y={-800} width={VBW + 1600} height={VBH + 1600} fill="#1A2027" />
            <Rect x={-800} y={118} width={VBW + 1600} height={372} fill="#232A31" />
            <Rect x={-800} y={490} width={VBW + 1600} height={800} fill="#12171C" />
            <Overview s={s} pulse={pulse} />
            {s.stage !== 'rotate' && <TestButton s={s} {...TEST_BTN} />}

            {s.stage === 'tires' && (
              <G>
                <TreadFace spec={w.spec} directional={s.car.directional} />
                <Sidewall />
                <PlacedTags labels={placed} />
                {s.tools.map((tl) =>
                  held?.k === 'tool' && held.id === tl.id ? null : <ToolArt key={tl.id} id={tl.id} x={tl.x} y={tl.y} seated={tl.groove !== null || (tl.id === 'inflator' && s.inflatorOn)} />,
                )}
                {s.inflatorOn && <PressureDial psi={w.psi} up={AIR_UP} dn={AIR_DN} airing={s.air} />}
                {!s.inflatorOn && (
                  <T x={346} y={DIAL_HINT_Y} text={`${s.sel}: ${s.car.sticker[s.sel[0] === 'F' ? 'front' : 'rear']} psi`} size={11} color={colors.textDim} />
                )}
              </G>
            )}
            {s.stage === 'brakes' && (
              <G>
                <BrakeView w={w} dark={dark} />
                <PlacedTags labels={placed} />
              </G>
            )}
            {s.stage === 'rotate' && <RotateView s={s} heldSlot={held?.k === 'token' ? held.slot : null} hx={held?.k === 'token' ? held.x : 0} hy={held?.k === 'token' ? held.y : 0} />}

            {dark && <Rect x={-800} y={118} width={VBW + 1600} height={372} fill="url(#torch)" />}

            {/* insets drawn above the dark so a lit reading stays readable */}
            {s.stage === 'tires' && seated && insetLit && (seated.id === 'gauge' ? <GaugeInset depth={w.spec.g[seated.groove!]} anim={seated.anim} groove={seated.groove!} /> : <CoinInset coin={seated.id as 'penny' | 'quarter'} depth={w.spec.g[seated.groove!]} groove={seated.groove!} />)}
            {s.stage === 'brakes' && w.padSeen && torchNearCaliper && <PadInset spec={w.spec} />}
            {s.stage === 'brakes' && !w.padSeen && <Circle cx={CALIPER.x} cy={CALIPER.y} r={44 + pulse * 4} fill="none" stroke={colors.gold} strokeWidth={2.5} strokeDasharray="6 6" />}
            {held?.k === 'tool' && (() => {
              const tl = s.tools.find((x) => x.id === held.id)!;
              return <ToolArt id={tl.id} x={tl.x} y={tl.y} active />;
            })()}

            {/* tray */}
            {chipList.map((c) => (held?.k === 'chip' && held.id === c.id ? <ChipArt key={c.id} c={c} dim /> : <ChipArt key={c.id} c={c} />))}
            <Rect x={NEXT_BTN.x} y={NEXT_BTN.y} width={NEXT_BTN.w} height={NEXT_BTN.h} rx={12} fill={ready ? colors.green : '#2E3944'} stroke={OUT} strokeWidth={2.5} />
            <T x={NEXT_BTN.x + NEXT_BTN.w / 2} y={NEXT_BTN.y + 25} text={nl} size={13} color={ready ? OUT : colors.text} />
            <StatusRow s={s} />
            {held?.k === 'chip' && (() => {
              const c = chipList.find((x) => x.id === held.id);
              return c ? <ChipArt c={c} x={held.x} y={held.y} lifted /> : null;
            })()}
          </Svg>
        )}
        <Toast toast={toast} />
      </View>

      {phase === 'brief' && (
        <BriefCard
          kicker={vr ? `TREAD · ${vr.tag.toUpperCase()}` : 'CAR CARE · TREAD & BRAKES'}
          title={vr?.title ?? title}
          visual={<TreadDemo />}
          bullets={vr?.bullets ? [...vr.bullets.slice(0, 2), 'Measure, set pressure, tag, then rotate'] : ['Gauge each tire across the tread, set the door-sticker psi', 'Look through the spokes: pads under 3 mm get replaced', instruction || 'Rotate in the right pattern for the drivetrain']}
          cta="Start inspection"
          onStart={restart}
        />
      )}
      {phase === 'won' && (
        <ResultCard
          success
          title="Inspection passed"
          stars={stars}
          notes={[mistakes === 0 ? 'Zero mistakes. A mechanic\'s eye.' : `${mistakes} mistake${mistakes === 1 ? '' : 's'}.`, vr?.winNote ?? 'Lowest groove decides. Wear pattern tells you why.']}
          visual={<TreadDemo done />}
          onDone={() => onComplete({ stars, score })}
          onRetry={restart}
        />
      )}
      {phase === 'failed' && (
        <ResultCard
          success={false}
          title="Inspection failed"
          stars={0}
          notes={[failText, '2/32" legal, 4/32" replace soon, pads at 3 mm.']}
          visual={<TreadDemo />}
          onDone={() => onComplete({ stars: 0, score: 0 })}
          onRetry={restart}
        />
      )}
    </GameRoot>
  );
}

const DIAL_HINT_Y = 262;

function StatusRow({ s }: { s: Sim }) {
  if (s.stage === 'rotate') return <T x={140} y={572} text="Drag a tire onto another to swap" size={11} color={colors.textDim} />;
  const y = s.stage === 'brakes' ? 568 : 610;
  return (
    <G>
      {WHEELS.map((id: WheelId, i) => {
        const ws = s.w[id];
        const x = 8 + i * 68;
        const done = s.stage === 'brakes' ? !!ws.pad && (!ws.spec.scored || ws.rotor) : !!ws.tread;
        return (
          <G key={id}>
            <Rect x={x} y={y - 16} width={62} height={26} rx={8} fill={done ? '#2E4A2E' : s.sel === id ? '#3A3220' : '#1E252C'} stroke={s.sel === id ? colors.gold : '#3A4652'} strokeWidth={2} />
            <T x={x + 31} y={y + 2} text={`${id} ${done ? '✓' : s.stage === 'tires' ? `${ws.measured.filter(Boolean).length}/4` : ws.padSeen ? '·' : '?'}`} size={11.5} color={done ? colors.green : colors.text} />
          </G>
        );
      })}
    </G>
  );
}

const styles = StyleSheet.create({
  scene: { flex: 1, minHeight: 0, width: '100%', position: 'relative' },
  right: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  timer: { fontFamily: fonts.brand, fontSize: 20, color: colors.text, minWidth: 40, textAlign: 'right' },
  reset: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.surfaceHi, borderWidth: 2, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  resetText: { fontFamily: fonts.black, fontSize: 22, color: colors.text, marginTop: -2 },
});
