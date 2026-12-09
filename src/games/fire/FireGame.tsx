import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import { fx, loop, play, preloadSfx, stopLoops } from '@/src/audio/sfx';
import { BriefCard, GameRoot, HintBar, ResultCard, Toast, useToast } from '../shared/GameShell';
import { useGameLoop, useSceneDrag, type Pt } from '../shared/scene';
import { findVariant } from '../variants';
import type { GameResult } from '../types';
import { fireVariants } from './variants';
import {
  BOX_HOME,
  BREATH,
  bucketLand,
  C,
  CELL_R,
  cellHeat,
  drag,
  freshSim,
  grab,
  gustWarn,
  JUG,
  needKindling,

  preview,
  release,
  RING,
  ringR,
  sheltered,
  STAGES,
  STRIP,
  THICK,
  THR,
  tickSim,
  TINDER,
  TRAY_TOP,
  upwind,
  downwind,
  VBH,
  VBW,
  type Piece,
  type Sim,
  type Stage,
} from './fireSim';
import {
  Backdrop,
  Bucket,
  Coals,
  DebrisArt,
  FeelHand,
  FireDemo,
  Flames,
  GustLines,
  Jug,
  MatchArt,
  Matchbox,
  OUT,
  Rain,
  ShieldHand,
  Shovel,
  Smoke,
  StirStick,
  Stones,
  Tinder,
  TriangleHud,
  WindHud,
  Wood,
} from './fireArt';

function segD(p: Pt, a: Pt, b: Pt) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const l2 = dx * dx + dy * dy || 1;
  const u = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2));
  return Math.hypot(p.x - (a.x + dx * u), p.y - (a.y + dy * u));
}

type Props = { variant?: string; title: string; instruction: string; onComplete: (r: GameResult) => void };

const TITLES: Record<Stage, string> = {
  clear: '1 · Clear ring',
  lay: '2 · Lay it',
  light: '3 · Light it',
  blow: '4 · Blow',
  feed: '5 · Feed it',
  out: '6 · Put it out',
  won: 'Fire out',
};

const heldPieceThick = (p: Piece) => THICK[p.kind];
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

function hintFor(s: Sim): string {
  switch (s.stage) {
    case 'clear':
      return 'Drag debris out';
    case 'lay':
      if (!s.tinderPlaced) return 'Tinder in the middle';
      return s.lay === 'cabin' ? 'Stack it, leave gaps' : 'Kindling: leave gaps';
    case 'light':
      if (!s.shieldPlaced) return 'Cup your hand upwind';
      if (!s.match?.lit) return 'Swipe a match fast';
      return 'Light the upwind side';
    case 'blow':
      return 'Hold to blow — gently';
    case 'feed': {
      if (s.burnDown > 0) return 'Burning down to coals';
      const placed = (k: Piece['kind']) => s.pieces.filter((p) => p.where === 'lay' && p.kind === k).length;
      if (s.L < THR.stick - 0.2 && placed('stick') === 0) return 'Let kindling catch';
      if (placed('stick') === 0) return 'Add sticks now';
      if (s.L < THR.log - 0.3) return 'Grow it, then logs';
      return 'Now the logs';
    }
    case 'out': {
      const hot = s.cells.some((c) => c.s > 0.1);
      const deep = s.cells.some((c) => c.d > 0.05);
      if (hot) return 'Drown it with water';
      if (deep && !s.cells.some((c) => c.checked)) return 'Stir it, drown again';
      return 'Back of hand: feel';
    }
    default:
      return '';
  }
}

export function FireGame({ variant, title, onComplete }: Props) {
  const vr = findVariant(fireVariants, variant);
  const sim = useRef<Sim>(freshSim(vr));
  const [phase, setPhase] = useState<'brief' | 'play' | 'won' | 'failed'>('brief');
  const [failText, setFailText] = useState('');
  const [timeLeft, setTimeLeft] = useState(vr?.timeLimit ?? 0);
  const clock = useRef(vr?.timeLimit ?? 0);
  const { toast, show } = useToast();
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const guides = !vr?.noGuides;

  useEffect(() => {
    preloadSfx(['pickup', 'drop', 'snap', 'thud', 'tap', 'spark', 'whoosh', 'creak', 'step', 'wrong', 'correct', 'beep', 'win', 'fail']);
    return () => stopLoops();
  }, []);

  const toastCd = useRef(0);
  const winDelay = useRef(0);
  const toastOnce = (text: string, tone: 'good' | 'bad' | 'info') => {
    if (toastCd.current > 0 && tone === 'info') return;
    toastCd.current = 1.6;
    show(text, tone);
  };

  const fail = (text: string) => {
    if (phaseRef.current !== 'play') return;
    sim.current.held = null;
    phaseRef.current = 'failed';
    stopLoops();
    setFailText(text);
    setPhase('failed');
  };

  /** glossary key of whatever is under a point (hover / quick tap), using the live positions */
  const info = (p: Pt): string | null => {
    const s = sim.current;
    const st = s.stage;
    const at = (a: Pt, r: number) => Math.hypot(p.x - a.x, p.y - a.y) < r;
    if ((p.x > 4 && p.x < 92 && p.y > 6 && p.y < 90)) return 'fire-triangle';
    if (p.x > 282 && p.x < 354 && p.y > 8 && p.y < 58) return 'wind-arrow';
    if (st === 'feed' && p.x > 324 && p.x < 358 && p.y > 96 && p.y < 304) return 'fire-size-gauge';
    if (st === 'blow') {
      if (p.x > 56 && p.x < 304 && p.y > 370 && p.y < 406) return 'breath-gauge';
      if (p.x > 96 && p.x < 264 && p.y > 408 && p.y < 424) return 'ember-bar';
    }
    if (st === 'light' && s.match?.lit && p.x > 228 && p.x < 352 && p.y > 62 && p.y < 90) return 'match-burn';
    if (s.match && at(s.match.head, 20)) return 'match';
    if (st === 'out' || st === 'won') {
      if (at(s.objs.bucket.pos, 32)) return 'fire-bucket';
      if (at(s.objs.stir.pos, 30)) return 'stir-stick';
      if (at(s.objs.feel.pos, 30)) return 'feel-hand';
      if (at(s.objs.shovel.pos, 30)) return 'shovel';
      if (at(JUG, 34)) return 'water-jug';
      if (ringR(p) < 1) return 'campfire-coals';
    } else {
      if (s.shieldPlaced || st === 'light' || st === 'blow') {
        if (at(s.objs.hand.pos, 34)) return 'hand-shield';
      }
      if ((st === 'light' || st === 'blow') && p.x > BOX_HOME.x - 50 && p.x < BOX_HOME.x + 50 && p.y > BOX_HOME.y - 26 && p.y < BOX_HOME.y + 22) {
        return p.x > STRIP.x0 - 4 && p.x < STRIP.x1 + 4 && p.y > STRIP.y0 - 6 && p.y < STRIP.y1 + 6 ? 'striker' : 'matchbox';
      }
      if (at(s.objs.tinder.pos, 28) && (s.tinderPlaced || st === 'lay' || st === 'clear')) return 'tinder';
      let hit: Piece | null = null;
      for (const pc of s.pieces) {
        if ((pc.where !== 'tray' && pc.where !== 'lay') || (pc.where === 'tray' && st === 'feed' && pc.kind === 'kindling')) continue;
        if (segD(p, pc.pose.a, pc.pose.b) < THICK[pc.kind] / 2 + 8) hit = pc;
      }
      if (hit) return hit.wet ? 'wet-wood' : hit.kind === 'kindling' ? 'kindling' : hit.kind === 'stick' ? 'fire-sticks' : 'fire-logs';
      if ((st === 'clear' || st === 'lay' || st === 'feed') && Math.abs(p.y - (TRAY_TOP + 17)) < 9) {
        const x = p.x;
        if (st !== 'feed' && x < 90) return 'tinder';
        if (st !== 'feed' && x > 90 && x < 180) return 'kindling';
        if (x > 180 && x < 268) return 'fire-sticks';
        if (x > 268) return 'fire-logs';
      }
      if (st === 'feed' && s.L > 0.3 && at({ x: C.x, y: C.y - 24 }, 34)) return 'flames';
    }
    if (st === 'clear') for (const d of s.debris) if (at(d.pos, 24)) return 'fire-debris';
    const r = ringR(p);
    if (r > 0.9 && r < 1.2) return 'fire-ring';
    return null;
  };

  const { bind, size } = useSceneDrag(
    VBW,
    VBH,
    {
      info,
      onDown: (p) => grab(sim.current, p, now()),
      onMove: (p) => drag(sim.current, p, now()),
      onUp: () => release(sim.current),
    },
    phase === 'play',
  );

  useGameLoop((dt) => {
    const s = sim.current;
    toastCd.current = Math.max(0, toastCd.current - dt);
    if (phaseRef.current === 'brief') return;
    tickSim(s, dt, phaseRef.current === 'play');
    const evs = s.events.splice(0);
    for (const e of evs) {
      if (e.type === 'sfx') play(e.name, e.vol ?? 1);
      else if (e.type === 'mistake') {
        fx.bad();
        toastCd.current = 0;
        toastOnce(e.text, 'bad');
      } else if (e.type === 'info') toastOnce(e.text, 'info');
      else if (e.type === 'good') {
        toastCd.current = 0;
        toastOnce(e.text, 'good');
      } else if (e.type === 'fail') fail(e.text);
      else if (e.type === 'advance') {
        if (e.stage === 'won') {
          // let the last check mark land before the card covers the scene
          winDelay.current = 0.9;
          fx.good();
        } else fx.step();
      }
    }
    if (winDelay.current > 0 && phaseRef.current === 'play') {
      winDelay.current -= dt;
      if (winDelay.current <= 0) {
        stopLoops();
        phaseRef.current = 'won';
        setPhase('won');
      }
    }
    if (phaseRef.current === 'play') {
      const fireVol = s.stage === 'feed' ? 0.08 + Math.min(1, s.L / 3) * 0.22 : 0;
      loop('flare', fireVol);
      loop('sizzle', s.stage === 'out' ? s.steam * 0.6 : s.stage === 'light' && s.match?.lit ? 0.12 : 0);
    }
    if (vr?.timeLimit && phaseRef.current === 'play' && s.stage !== 'won') {
      const before = Math.ceil(clock.current);
      clock.current = Math.max(0, clock.current - dt);
      const n = Math.ceil(clock.current);
      if (n !== before) {
        setTimeLeft(n);
        if (n <= 5 && n > 0) play('beep', 0.4);
      }
      if (clock.current <= 0) fail('Out of time — dark before it was safe');
    }
  }, phase !== 'brief');

  const restart = () => {
    stopLoops();
    sim.current = freshSim(vr);
    winDelay.current = 0;
    clock.current = vr?.timeLimit ?? 0;
    setTimeLeft(clock.current);
    phaseRef.current = 'play';
    setPhase('play');
  };

  const s = sim.current;
  if (__DEV__) {
    (globalThis as { __forgeFire?: unknown }).__forgeFire = {
      s,
      C,
      RING,
      TINDER,
      STRIP,
      BOX_HOME,
      JUG,
      VBW,
      VBH,
      upwind: () => upwind(s),
      downwind: () => downwind(s),
      bucketLand,
      ringR,
    };
  }
  const t = s.t;
  const st = s.stage;
  const held = s.held;
  const heldPiece = held?.type === 'piece' ? s.pieces.find((p) => p.id === held.id) : undefined;
  const heldObj = held?.type === 'obj' ? held.id : null;
  const lean = 0.25 * s.windShow * (vr?.windMul ?? 1) + (s.gustOn > 0 && st === 'light' ? 0.5 * s.dir : 0);

  // depth-sorted lay
  const laid = s.pieces.filter((p) => p.where === 'lay');
  const depth = (p: Piece) => {
    const sl = p.slot;
    if (!sl) return 0;
    if (sl.style === 'tee') return Math.sin(sl.ang) * (sl.outer ? 1.2 : 1) + (sl.outer && Math.sin(sl.ang) > 0 ? 0.01 : 0);
    return 10 + sl.layer * 2 + (sl.pos < 0 ? 0 : 1) * (sl.layer % 2 ? 1 : 0);
  };
  const sorted = [...laid].sort((a, b) => depth(a) - depth(b));
  const tee = s.lay === 'tee';
  const backWood = tee ? sorted.filter((p) => depth(p) < 0) : [];
  const frontWood = tee ? sorted.filter((p) => depth(p) >= 0) : sorted;
  const flameSize = st === 'feed' ? s.L / 1.6 : st === 'blow' ? Math.max(0, s.ember - 0.75) * 1.2 : 0;
  const trayPieces = s.pieces.filter((p) => p.where === 'tray');
  const showWoodTray = st === 'clear' || st === 'lay' || st === 'feed';
  const stars = Math.max(1, 3 - s.mistakes);

  // fire triangle values
  const fuelLit = laid.filter((p) => p.lit).reduce((a, p) => a + p.mass * (p.kind === 'log' ? 0.9 : p.kind === 'stick' ? 0.55 : 0.24), 0);
  const tri =
    st === 'out' || st === 'won'
      ? { heat: s.cells.reduce((a, c) => a + cellHeat(c), 0) / Math.max(1, s.cells.length), fuel: 0.15, air: s.air }
      : st === 'feed'
        ? { heat: s.L / 3, fuel: Math.min(1, fuelLit / 3), air: s.air }
        : st === 'blow'
          ? { heat: s.ember, fuel: 0.4, air: s.air * (s.breath > 0.05 ? 1 : 0.7) }
          : st === 'light'
            ? { heat: s.match?.lit ? 0.25 * s.match.h + s.catchP * 0.3 : 0, fuel: 0.4, air: s.air }
            : { heat: 0, fuel: laid.length / (needKindling(s) + 4) + (s.tinderPlaced ? 0.1 : 0), air: s.air };

  // ghost: where a held piece would land
  const legalNow = !!heldPiece && ((st === 'lay' && heldPiece.kind === 'kindling' && s.tinderPlaced) || (st === 'feed' && !heldPiece.wet));
  const ghost = guides && heldPiece && legalNow ? preview(s, heldPiece) : null;

  const m = s.match;
  const hp = s.objs.hand.pos;
  const U = upwind(s);
  const pulse = 0.5 + 0.5 * Math.sin(t * 5);
  const gustAmt = st === 'light' ? (s.gustOn > 0 ? 1 : gustWarn(s) ? 0.35 : 0) : 0;
  const cap = vr?.bucketCap ?? 1;
  const bucketTilt = s.pouring ? 38 : 0;

  return (
    <GameRoot bg="#1A1D22">
      <HintBar
        title={TITLES[st]}
        hint={hintFor(s)}
        step={Math.min(STAGES.length, STAGES.indexOf(st === 'won' ? 'out' : st) + (st === 'won' ? 1 : 0))}
        total={STAGES.length}
        accent={colors.orange}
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
            <Backdrop w={VBW} h={VBH} />
            <Stones front={false} />

            {st === 'out' || st === 'won' ? (
              <Coals cells={s.cells} t={t} showDeep={guides} />
            ) : (
              <G>
                {backWood.map((p) => (
                  <Wood key={p.id} pc={p} t={t} glowOn={st === 'feed'} />
                ))}
                {s.tinderPlaced && (
                  <Tinder p={s.objs.tinder.pos} ember={st === 'blow' ? s.ember : st === 'feed' ? 1 : 0} t={t} />
                )}
                {tee && <Flames x={C.x} y={C.y + 2} size={flameSize} lean={lean} t={t} />}
                {frontWood.map((p) => (
                  <Wood key={p.id} pc={p} t={t} glowOn={st === 'feed'} />
                ))}
                {!tee && <Flames x={C.x} y={C.y + 2} size={flameSize} lean={lean} t={t} />}
                <Smoke x={C.x} y={C.y} amt={s.smoke} t={t} lean={s.dir} />
              </G>
            )}
            {s.debris.map((d, i) => (
              <DebrisArt key={i} kind={d.kind} p={d.pos} rot={d.rot} />
            ))}
            <Stones front />

            {/* guides */}
            {guides && st === 'light' && !s.shieldPlaced && (
              <G opacity={0.5 + 0.3 * pulse}>
                <Rect x={s.dir > 0 ? TINDER.x - 104 : TINDER.x + 34} y={C.y - 34} width={70} height={68} rx={14} fill="rgba(255,255,255,0.08)" stroke="#FFFFFF" strokeWidth={2} strokeDasharray="6 5" />
                <SvgText x={s.dir > 0 ? TINDER.x - 69 : TINDER.x + 69} y={C.y + 4} fontSize={9} fontFamily={fonts.heavy} fill="#FFFFFF" textAnchor="middle">
                  SHIELD
                </SvgText>
              </G>
            )}
            {guides && st === 'light' && s.shieldPlaced && (
              <G>
                <Circle cx={U.x} cy={U.y} r={14} fill="none" stroke="#FFFFFF" strokeWidth={2} strokeDasharray="4 4" opacity={0.5 + 0.4 * pulse} />
                {s.catchP > 0 && (
                  <Circle cx={U.x} cy={U.y} r={14} fill="none" stroke={colors.orange} strokeWidth={4} strokeDasharray={`${s.catchP * 88} 88`} transform={`rotate(-90 ${U.x} ${U.y})`} />
                )}
              </G>
            )}
            {!guides && st === 'light' && s.catchP > 0 && <Circle cx={U.x} cy={U.y} r={10 + s.catchP * 8} fill="#FF9A1F" opacity={0.3} />}
            {ghost && (
              <Line x1={ghost.pose.a.x} y1={ghost.pose.a.y} x2={ghost.pose.b.x} y2={ghost.pose.b.y} stroke={ghost.ok ? '#FFFFFF' : colors.red} strokeWidth={heldPiece ? Math.max(4, heldPieceThick(heldPiece)) : 4} strokeLinecap="round" strokeDasharray="6 5" opacity={0.55} />
            )}

            {/* shield hand sits in the ring until the tinder catches */}
            {(st === 'light' || (st === 'blow' && s.shieldPlaced)) && s.shieldPlaced && heldObj !== 'hand' && <ShieldHand p={hp} dir={s.dir} />}

            {/* tray */}
            <G>
              <Rect x={4} y={TRAY_TOP} width={VBW - 8} height={VBH - TRAY_TOP - 4} rx={14} fill="#3E2C1E" stroke={OUT} strokeWidth={3} />
              <Rect x={10} y={TRAY_TOP + 6} width={VBW - 20} height={4} rx={2} fill="#54402C" />
              {showWoodTray && (
                <G>
                  {st !== 'feed' && !s.tinderPlaced && heldObj !== 'tinder' && <Tinder p={s.objs.tinder.pos} ember={0} t={t} />}
                  {trayPieces
                    .filter((p) => st !== 'feed' || p.kind !== 'kindling')
                    .map((p) => (
                      <Wood key={p.id} pc={p} t={t} glowOn={false} />
                    ))}
                  <SvgText x={48} y={TRAY_TOP + 17} fontSize={8} fontFamily={fonts.heavy} fill="#C9A27A" textAnchor="middle">
                    {st === 'feed' ? '' : 'TINDER'}
                  </SvgText>
                  <SvgText x={134} y={TRAY_TOP + 17} fontSize={8} fontFamily={fonts.heavy} fill="#C9A27A" textAnchor="middle">
                    {st === 'feed' ? '' : 'KINDLING'}
                  </SvgText>
                  <SvgText x={224} y={TRAY_TOP + 17} fontSize={8} fontFamily={fonts.heavy} fill="#C9A27A" textAnchor="middle">
                    STICKS
                  </SvgText>
                  <SvgText x={310} y={TRAY_TOP + 17} fontSize={8} fontFamily={fonts.heavy} fill="#C9A27A" textAnchor="middle">
                    LOGS
                  </SvgText>
                </G>
              )}
              {(st === 'light' || st === 'blow') && (
                <G>
                  {!s.shieldPlaced && heldObj !== 'hand' && <ShieldHand p={hp} dir={s.dir} />}
                  <Matchbox p={BOX_HOME} count={s.matches} />
                </G>
              )}
              {(st === 'out' || st === 'won') && (
                <G>
                  <Jug p={JUG} active={s.bucketFill} />
                  {heldObj !== 'bucket' && <Bucket p={s.objs.bucket.pos} water={s.water} cap={cap} tilt={0} />}
                  {heldObj !== 'stir' && <StirStick p={s.objs.stir.pos} />}
                  {heldObj !== 'feel' && <FeelHand p={s.objs.feel.pos} heat={0} />}
                  {heldObj !== 'shovel' && <Shovel p={s.objs.shovel.pos} />}
                </G>
              )}
            </G>

            {/* things in hand, on top of everything */}
            {heldPiece && <Wood pc={heldPiece} t={t} glowOn={false} />}
            {heldObj === 'tinder' && <Tinder p={s.objs.tinder.pos} ember={0} t={t} />}
            {heldObj === 'hand' && <ShieldHand p={hp} dir={s.dir} />}
            {heldObj === 'bucket' && (
              <G>
                {s.pouring && (
                  <G>
                    <Path
                      d={`M${s.objs.bucket.pos.x + 20},${s.objs.bucket.pos.y - 8} Q${bucketLand(s.objs.bucket.pos).x + 2},${s.objs.bucket.pos.y + 14} ${bucketLand(s.objs.bucket.pos).x},${bucketLand(s.objs.bucket.pos).y}`}
                      stroke="#5BC0F8"
                      strokeWidth={7 + Math.sin(t * 20)}
                      fill="none"
                      strokeLinecap="round"
                      opacity={0.85}
                    />
                    {s.steam > 0.05 &&
                      [0, 1, 2].map((i) => {
                        const u = (t * 1.4 + i / 3) % 1;
                        const l = bucketLand(s.objs.bucket.pos);
                        return <Circle key={i} cx={l.x + (i - 1) * 14 + u * 6} cy={l.y - 10 - u * 50} r={8 + u * 10} fill="#E6EAEE" opacity={(1 - u) * 0.7 * s.steam} />;
                      })}
                  </G>
                )}
                {guides && !s.pouring && ringR(bucketLand(s.objs.bucket.pos)) < 1.08 && s.water <= 0 && (
                  <SvgText x={s.objs.bucket.pos.x} y={s.objs.bucket.pos.y - 36} fontSize={10} fontFamily={fonts.heavy} fill="#FFFFFF" textAnchor="middle">
                    EMPTY
                  </SvgText>
                )}
                <Bucket p={s.objs.bucket.pos} water={s.water} cap={cap} tilt={bucketTilt} />
              </G>
            )}
            {heldObj === 'stir' && <StirStick p={s.objs.stir.pos} />}
            {heldObj === 'feel' && <FeelHand p={s.objs.feel.pos} heat={s.feel} />}
            {heldObj === 'shovel' && <Shovel p={s.objs.shovel.pos} />}
            {m && <MatchArt head={m.head} lit={m.lit} h={m.h} lean={sheltered(s, m.head) ? 0.15 * s.dir : lean * 1.6} t={t} />}

            {/* weather */}
            <GustLines dir={s.dir} amt={gustAmt} t={t} w={VBW} />
            {vr?.rain && <Rain t={t} w={VBW} h={VBH} />}

            {/* HUD */}
            <TriangleHud x={10} y={10} heat={tri.heat} fuel={tri.fuel} air={tri.air} />
            <WindHud x={318} y={30} dir={s.windShow} gust={st === 'light' ? s.gustOn : 0} t={t} strength={vr?.windMul ?? 1} />
            {st === 'light' && m?.lit && (
              <G>
                <Rect x={230} y={64} width={120} height={10} rx={5} fill={OUT} />
                <Rect x={232} y={66} width={116 * Math.max(0, Math.min(1, m.burn / 10))} height={6} rx={3} fill={m.h < 0.4 ? colors.red : colors.gold} />
                <SvgText x={290} y={86} fontSize={8} fontFamily={fonts.heavy} fill="#DDE3E8" textAnchor="middle">
                  MATCH
                </SvgText>
              </G>
            )}
            {st === 'feed' && (
              <G>
                <Rect x={336} y={110} width={16} height={190} rx={8} fill={OUT} />
                <Rect x={339} y={113 + 184 * (1 - Math.min(1, s.L / 3))} width={10} height={184 * Math.min(1, s.L / 3)} rx={5} fill={colors.orange} />
                <SvgText x={344} y={104} fontSize={8} fontFamily={fonts.heavy} fill="#DDE3E8" textAnchor="middle">
                  FIRE
                </SvgText>
                {guides &&
                  ([
                    ['STICK', THR.stick],
                    ['LOG', THR.log],
                  ] as const).map(([lbl, v]) => {
                    const y = 113 + 184 * (1 - v / 3);
                    return (
                      <G key={lbl}>
                        <Line x1={332} y1={y} x2={354} y2={y} stroke="#FFFFFF" strokeWidth={2} />
                        <SvgText x={329} y={y + 3} fontSize={7} fontFamily={fonts.heavy} fill="#FFFFFF" textAnchor="end">
                          {lbl}
                        </SvgText>
                      </G>
                    );
                  })}
              </G>
            )}
            {st === 'blow' && (
              <G>
                <Rect x={60} y={386} width={240} height={14} rx={7} fill={OUT} />
                <Rect x={62 + 236 * BREATH.g0} y={388} width={236 * (BREATH.g1 - BREATH.g0)} height={10} rx={4} fill={guides ? colors.green : '#3A444E'} opacity={0.8} />
                <Rect x={62 + 236 * BREATH.red} y={388} width={236 * (1 - BREATH.red)} height={10} rx={4} fill={guides ? colors.red : '#3A444E'} opacity={0.8} />
                <Rect x={60 + 240 * s.breath - 3} y={382} width={6} height={22} rx={3} fill="#FFFFFF" stroke={OUT} strokeWidth={2} />
                <SvgText x={180} y={378} fontSize={9} fontFamily={fonts.heavy} fill="#DDE3E8" textAnchor="middle">
                  BREATH
                </SvgText>
                <Rect x={100} y={412} width={160} height={8} rx={4} fill={OUT} />
                <Rect x={101} y={413} width={158 * Math.min(1, s.ember)} height={6} rx={3} fill={colors.orange} />
                {s.breath > 0.05 && (
                  <G opacity={Math.min(1, s.breath * 2)}>
                    {[0, 1, 2].map((i) => {
                      const u = (t * 2.2 + i / 3) % 1;
                      const x0 = TINDER.x - 90 * s.dir;
                      return <Path key={i} d={`M${x0 + u * 60 * s.dir},${TINDER.y - 14 + i * 8} l${14 * s.dir},0`} stroke="#E6EAEE" strokeWidth={2.5} strokeLinecap="round" opacity={1 - u} />;
                    })}
                  </G>
                )}
              </G>
            )}
            {st === 'out' && heldObj === 'feel' && (
              <G>
                <Circle cx={s.objs.feel.pos.x} cy={s.objs.feel.pos.y} r={CELL_R * 0.7} fill="none" stroke={s.feel > 0.04 ? colors.red : '#FFFFFF'} strokeWidth={2} strokeDasharray="4 4" opacity={0.7} />
              </G>
            )}
            {st === 'clear' && guides && (
              <Path
                d={`M${C.x - RING.rx - 30},${C.y} a${RING.rx + 30},${RING.ry + 12} 0 1,0 ${2 * (RING.rx + 30)},0 a${RING.rx + 30},${RING.ry + 12} 0 1,0 ${-2 * (RING.rx + 30)},0`}
                fill="none"
                stroke="#FFFFFF"
                strokeWidth={2}
                strokeDasharray="6 8"
                opacity={0.35}
              />
            )}
          </Svg>
        )}
        <Toast toast={toast} />
      </View>

      {phase === 'brief' && (
        <BriefCard
          kicker={vr ? `CAMPFIRE · ${vr.tag.toUpperCase()}` : 'FIRE TRIANGLE'}
          title={vr ? vr.title : title}
          accent={colors.orange}
          visual={<FireDemo width={300} height={200} />}
          bullets={
            vr?.bullets
              ? [...vr.bullets, 'Clear, lay, light, feed, then drown it cold']
              : ['Heat, fuel, air: lose one and it dies', 'Tinder → kindling → fuel, with air gaps', 'Drown, stir, drown until cold to the hand']
          }
          cta="Build it"
          onStart={restart}
        />
      )}
      {phase === 'won' && (
        <ResultCard
          success
          title="Dead out"
          stars={stars}
          notes={[s.mistakes === 0 ? 'Clean run, no mistakes.' : `${s.mistakes} mistake${s.mistakes === 1 ? '' : 's'}.`, vr?.winNote ?? 'Cold to the back of your hand. Safe to leave.']}
          visual={<FireDemo width={300} height={200} out />}
          onDone={() => onComplete({ stars, score: Math.round((stars / 3) * 100) })}
          onRetry={restart}
        />
      )}
      {phase === 'failed' && (
        <ResultCard
          success={false}
          title="Fire failed"
          stars={0}
          notes={[failText]}
          visual={<FireDemo width={300} height={200} out />}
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
  timer: { fontFamily: fonts.brand, fontSize: 18, color: colors.text, minWidth: 44, textAlign: 'right' },
  reset: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.surfaceHi, borderWidth: 2, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  resetText: { fontFamily: fonts.black, fontSize: 22, color: colors.text, marginTop: -2 },
});
