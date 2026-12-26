import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, Line, Path, Polygon, RadialGradient, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import { fx, play, preloadSfx } from '@/src/audio/sfx';
import { BriefCard, GameRoot, HintBar, ResultCard, Toast, useToast } from '../shared/GameShell';
import { RotaryTracker, useGameLoop, useSceneDrag, type Pt } from '../shared/scene';
import { findVariant } from '../variants';
import type { GameResult } from '../types';
import { bearingVariants } from './variants';
import {
  adiff,
  aimTol,
  followRail,
  fromPlate,
  freshSim,
  HANDLE,
  inShed,
  legBearing,
  lockBearing,
  norm,
  onHandle,
  onPlate,
  onRing,
  paceOn,
  PR,
  readBearing,
  score,
  starsOf,
  tapGround,
  tick,
  toPlate,
  treesNear,
  type Sim,
  type Tree,
} from './bearingSim';
import { camTransform, inRect, sceneToMap, type Cam } from '../topo/map/camera';
import { MAPC, MapPin, NorthArrow, ScaleBar, TopoMapArt } from '../topo/map/MapArt';
import { lineD, smoothD } from '../topo/map/terrain';
import { MAP_H, MAP_W } from '../topo/map/presets';
import { BaseplateCompass, fmtDeg } from '../compass/CompassArt';
import { BearingDemo } from './BearingDemo';

type Props = { variant?: string; title: string; instruction: string; onComplete: (r: GameResult) => void };

const VBW = 360;
const VBH = 600;
const VIEW = { x: 0, y: 0, w: 360, h: 392 };
const CAM: Cam = { z: 1, cx: MAP_W / 2, cy: MAP_H / 2 };
const GROUND_H = 468;
const PLAYER = { x: 180, y: 300 };
const HUD_C = { x: 78, y: 548 };

type Btn = { id: string; x: number; y: number; w: number; h: number; label: string; sub?: string; tone?: 'go' };

export function BearingGame({ variant, title, instruction, onComplete }: Props) {
  const vr = findVariant(bearingVariants, variant);
  const sim = useRef<Sim>(freshSim(vr));
  const [phase, setPhase] = useState<'brief' | 'play' | 'won' | 'failed'>('brief');
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const [failText, setFailText] = useState('');
  const [, setStep] = useState(0);
  const clock = useRef(vr?.timeLimit ?? 0);
  const [timeLeft, setTimeLeft] = useState(vr?.timeLimit ?? 0);
  const drag = useRef<{ mode: 'none' | 'plate' | 'rotate' | 'bezel' | 'turn' | 'press'; start: Pt; p0: { x: number; y: number; rot: number }; h0: number; moved: number }>({ mode: 'none', start: { x: 0, y: 0 }, p0: { x: 0, y: 0, rot: 0 }, h0: 0, moved: 0 });
  const rot = useRef(new RotaryTracker());
  const treeBuf = useRef<Tree[]>([]);
  const { toast, show } = useToast();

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
        show(e.text, 'good', 2400);
      } else if (e.type === 'bad') {
        if (vr?.maxMistakes !== undefined && s.mistakes > vr.maxMistakes) {
          fail(`${e.text} One strike and you're out.`);
          return;
        }
        fx.bad();
        show(e.text, 'bad', 2600);
      } else if (e.type === 'info') {
        play('tap', 0.5);
        show(e.text, 'info', 2000);
      } else if (e.type === 'next') setStep((n) => n + 1);
      else if (e.type === 'won') {
        phaseRef.current = 'won';
        setPhase('won');
      }
    }
  };

  const s = sim.current;
  const leg = s.legs[Math.min(s.li, s.legs.length - 1)];
  const mapStage = s.stage === 'align' || s.stage === 'adjust';
  const ct = camTransform(CAM, VIEW, MAP_W, MAP_H);
  const K = 190 / s.vis;

  // ---- buttons
  const buttons: Btn[] = [];
  if (mapStage) {
    if (s.stage === 'align') {
      buttons.push({ id: 'pL', x: 8, y: 556, w: 42, h: 40, label: '⟲', sub: 'plate' });
      buttons.push({ id: 'pR', x: 54, y: 556, w: 42, h: 40, label: '⟳', sub: 'plate' });
    }
    buttons.push({ id: 'bL', x: 104, y: 556, w: 42, h: 40, label: '‹', sub: 'bezel' });
    buttons.push({ id: 'bR', x: 150, y: 556, w: 42, h: 40, label: '›', sub: 'bezel' });
    buttons.push({ id: s.stage === 'align' ? 'read' : 'lock', x: 200, y: 556, w: 152, h: 40, label: s.stage === 'align' ? 'Read bearing' : 'Lock bearing', tone: 'go' });
  } else if (s.stage === 'walk') {
    buttons.push({ id: 'tL', x: 152, y: 556, w: 44, h: 40, label: '⟲', sub: 'turn' });
    buttons.push({ id: 'tR', x: 200, y: 556, w: 44, h: 40, label: '⟳', sub: 'turn' });
    buttons.push({ id: 'pace', x: 252, y: 556, w: 100, h: 40, label: 'Pace 30 m', tone: 'go' });
  } else if (s.stage === 'handrail' && s.rail && s.rail.dir === 0) {
    // which way is +1 along the trail on screen?
    const along = s.rail.at;
    const L = s.rail.line;
    let k = 0;
    let acc = 0;
    for (; k < L.length - 2; k++) {
      const d = Math.hypot(L[k + 1].x - L[k].x, L[k + 1].y - L[k].y);
      if (acc + d >= along) break;
      acc += d;
    }
    const brgPlus = norm((Math.atan2(L[k + 1].x - L[k].x, -(L[k + 1].y - L[k].y)) * 180) / Math.PI);
    const plusLeft = adiff(brgPlus, s.heading) < 0;
    buttons.push({ id: plusLeft ? 'railP' : 'railM', x: 150, y: 548, w: 98, h: 46, label: '◀ Left' });
    buttons.push({ id: plusLeft ? 'railM' : 'railP', x: 254, y: 548, w: 98, h: 46, label: 'Right ▶' });
  }

  const press = (id: string) => {
    const sm = sim.current;
    if (id === 'read') {
      readBearing(sm);
      drain();
      return;
    }
    if (id === 'lock') {
      lockBearing(sm);
      drain();
      return;
    }
    if (id === 'pace') {
      paceOn(sm);
      drain();
      return;
    }
    play('tap', 0.5);
    if (id === 'pL') sm.plate.rot = norm(sm.plate.rot - 1);
    if (id === 'pR') sm.plate.rot = norm(sm.plate.rot + 1);
    if (id === 'bL') sm.bezel = norm(sm.bezel - 1);
    if (id === 'bR') sm.bezel = norm(sm.bezel + 1);
    if (id === 'tL') sm.heading = norm(sm.heading - 1);
    if (id === 'tR') sm.heading = norm(sm.heading + 1);
    if (id === 'railP') followRail(sm, 1);
    if (id === 'railM') followRail(sm, -1);
  };

  const toWorld = (p: Pt): Pt => {
    const sm = sim.current;
    const dx = (p.x - PLAYER.x) / K;
    const dy = (p.y - PLAYER.y) / K;
    const h = (sm.heading * Math.PI) / 180;
    return { x: sm.pos.x + dx * Math.cos(h) - dy * Math.sin(h), y: sm.pos.y + dx * Math.sin(h) + dy * Math.cos(h) };
  };
  const toScreen = (w: Pt): Pt => {
    const sm = sim.current;
    const dx = w.x - sm.pos.x;
    const dy = w.y - sm.pos.y;
    const h = (-sm.heading * Math.PI) / 180;
    return { x: PLAYER.x + (dx * Math.cos(h) - dy * Math.sin(h)) * K, y: PLAYER.y + (dx * Math.sin(h) + dy * Math.cos(h)) * K };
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
            drain();
            return false;
          }
        }
        if (sm.stage === 'align' || sm.stage === 'adjust') {
          if (!inRect(p, VIEW)) return false;
          const mp = sceneToMap(p, CAM, VIEW, MAP_W, MAP_H);
          if (sm.stage === 'align' && onHandle(sm, mp)) {
            rot.current.start(mp, sm.plate);
            drag.current = { ...drag.current, mode: 'rotate', start: p, moved: 0 };
            return true;
          }
          if (onRing(sm, mp)) {
            rot.current.start(mp, sm.plate);
            drag.current = { ...drag.current, mode: 'bezel', start: p, moved: 0 };
            return true;
          }
          if (sm.stage === 'align' && onPlate(sm, mp)) {
            drag.current = { ...drag.current, mode: 'plate', start: p, p0: { ...sm.plate }, moved: 0 };
            play('pickup', 0.4);
            return true;
          }
          return false;
        }
        if (p.y > GROUND_H) return false;
        drag.current = { ...drag.current, mode: 'press', start: p, h0: sm.heading, moved: 0 };
        return true;
      },
      onMove: (p) => {
        const sm = sim.current;
        const g = drag.current;
        g.moved = Math.max(g.moved, Math.hypot(p.x - g.start.x, p.y - g.start.y));
        if (g.mode === 'plate') {
          const s0 = ct.s;
          sm.plate.x = Math.max(0, Math.min(MAP_W, g.p0.x + (p.x - g.start.x) / s0));
          sm.plate.y = Math.max(0, Math.min(MAP_H, g.p0.y + (p.y - g.start.y) / s0));
        } else if (g.mode === 'rotate') {
          const mp = sceneToMap(p, CAM, VIEW, MAP_W, MAP_H);
          sm.plate.rot = norm(sm.plate.rot + (rot.current.move(mp, sm.plate, 6) * 180) / Math.PI);
        } else if (g.mode === 'bezel') {
          const mp = sceneToMap(p, CAM, VIEW, MAP_W, MAP_H);
          const before = Math.round(sm.bezel / 5);
          sm.bezel = norm(sm.bezel - (rot.current.move(mp, sm.plate, 4) * 180) / Math.PI);
          if (Math.round(sm.bezel / 5) !== before) play('ratchet', 0.12);
        } else if ((g.mode === 'press' || g.mode === 'turn') && sm.stage === 'walk' && !sm.walking) {
          if (g.moved > 8) g.mode = 'turn';
          if (g.mode === 'turn') sm.heading = norm(g.h0 - (p.x - g.start.x) * 0.35);
        }
      },
      onUp: () => {
        const sm = sim.current;
        const g = drag.current;
        if (g.mode === 'rotate' || g.mode === 'bezel') rot.current.end();
        if (g.mode === 'plate') play('drop', 0.4);
        if (g.mode === 'press' && g.moved < 8 && sm.stage === 'walk') {
          tapGround(sm, toWorld(g.start));
          drain();
        }
        g.mode = 'none';
      },
    },
    phase === 'play',
  );

  const stepT = useRef(0);
  useGameLoop((dt) => {
    const sm = sim.current;
    if (phaseRef.current !== 'play') return;
    tick(sm, dt);
    if (sm.walking || (sm.rail && sm.rail.dir !== 0)) {
      stepT.current += dt;
      if (stepT.current > 0.32) {
        stepT.current = 0;
        play('step', 0.25);
      }
    }
    drain();
    if (vr?.timeLimit) {
      const before = Math.ceil(clock.current);
      clock.current = Math.max(0, clock.current - dt);
      const now = Math.ceil(clock.current);
      if (now !== before) setTimeLeft(now);
      if (clock.current <= 0) fail('Out of time.');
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
    (globalThis as { __forgeBearing?: unknown }).__forgeBearing = {
      sim: s,
      buttons,
      mapToScene: (q: Pt) => ({ x: q.x * ct.s + ct.tx, y: q.y * ct.s + ct.ty }),
      toScreen,
      handle: () => fromPlate(s, HANDLE.u, HANDLE.v),
      pickTree: () => {
        const cand = treesNear(s.m, s.pos, s.vis - 0.5)
          .map((tr) => ({ tr, d: Math.hypot(tr.x - s.pos.x, tr.y - s.pos.y), e: Math.abs(adiff(norm((Math.atan2(tr.x - s.pos.x, -(tr.y - s.pos.y)) * 180) / Math.PI), s.heading)) }))
          .filter((o) => o.d > 1.6 && o.e < aimTol(s) - 3)
          .sort((a, b) => b.d - a.d);
        return cand.length ? toScreen(cand[0].tr) : null;
      },
    };
  }

  // ---- copy
  const dir = s.decl >= 0 ? 'E' : 'W';
  const nLeg = s.legs.length;
  const legTag = nLeg > 1 ? `Leg ${Math.min(s.li + 1, nLeg)}/${nLeg} · ` : '';
  let short = '';
  let hint = '';
  if (s.stage === 'align') {
    short = `${legTag}Map bearing`;
    hint = `Edge from ${leg.aName} to ${leg.bName}, orienting lines up the grid. Read.`;
  } else if (s.stage === 'adjust') {
    short = `${legTag}Declination`;
    hint = leg.kind === 'aimoff' ? `Declination ${Math.abs(s.decl)}° ${dir}, then aim off 5–15° to one side.` : s.decl === 0 ? 'Declination here is 0°. Lock it in.' : `Declination ${Math.abs(s.decl)}° ${dir}. Turn the bezel, then lock.`;
  } else if (s.stage === 'walk') {
    short = `${legTag}Walk the bearing`;
    hint = `Turn until red is in the shed. Tap a tree on the line to walk to it.`;
  } else {
    short = `${legTag}Handrail`;
    hint = 'Follow the trail to the junction. Which way did you aim off?';
  }

  const night = !!vr?.night;
  const T = (x: number, y: number, text: string, size = 12, color: string = colors.text, anchor: 'start' | 'middle' | 'end' = 'start') => (
    <SvgText x={x} y={y} fontSize={size} fontFamily={fonts.heavy} fontWeight="800" fill={color} textAnchor={anchor}>
      {text}
    </SvgText>
  );
  const pulse = 0.5 + 0.5 * Math.sin(s.t * 5);

  // ---- live alignment checks for the panel
  const qa = toPlate(s, leg.a);
  const qb = toPlate(s, leg.b);
  const HW = PR * 1.18;
  const edgeOk = ((Math.abs(qa.u + HW) < 6 && Math.abs(qb.u + HW) < 6) || (Math.abs(qa.u - HW) < 6 && Math.abs(qb.u - HW) < 6)) && qb.v > qa.v && Math.abs(adiff(s.plate.rot, legBearing(s))) <= 3;
  const northOk = Math.abs(adiff(s.plate.rot - s.bezel, 0)) <= 3;

  const trees = !mapStage ? treesNear(s.m, s.pos, s.vis + 1.5, treeBuf.current) : [];
  const worldTf = `translate(${PLAYER.x} ${PLAYER.y}) rotate(${-s.heading}) scale(${K}) translate(${-s.pos.x} ${-s.pos.y})`;
  const tgtVisible = !mapStage && Math.hypot(s.pos.x - leg.b.x, s.pos.y - leg.b.y) < s.vis;
  const tgtScr = toScreen(leg.b);

  return (
    <GameRoot bg="#151B21">
      <HintBar
        title={phase === 'play' ? short : title}
        hint={phase === 'play' ? hint : instruction}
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
              <ClipPath id="brView">
                <Rect x={VIEW.x} y={VIEW.y} width={VIEW.w} height={VIEW.h} />
              </ClipPath>
              <ClipPath id="brGround">
                <Rect x={0} y={0} width={VBW} height={GROUND_H} />
              </ClipPath>
              <RadialGradient id="brFog" cx={PLAYER.x} cy={PLAYER.y} r={196} gradientUnits="userSpaceOnUse">
                <Stop offset="0" stopColor={night ? '#020304' : '#DCE3E6'} stopOpacity={0} />
                <Stop offset="0.6" stopColor={night ? '#020304' : '#DCE3E6'} stopOpacity={night ? 0.25 : 0.12} />
                <Stop offset="1" stopColor={night ? '#020304' : '#DCE3E6'} stopOpacity={1} />
              </RadialGradient>
            </Defs>
            <Rect x={-400} y={-400} width={VBW + 800} height={VBH + 800} fill="#151B21" />
            {mapStage ? (
              <G>
                <G clipPath="url(#brView)">
                  <G transform={ct.str}>
                    <TopoMapArt m={s.m} />
                    {/* earlier legs */}
                    {s.legs.slice(0, s.li).map((l, i) => (
                      <Line key={i} x1={l.a.x} y1={l.a.y} x2={l.b.x} y2={l.b.y} stroke="#7A2AA0" strokeWidth={1.6} strokeDasharray="3 2" />
                    ))}
                    <Line x1={leg.a.x} y1={leg.a.y} x2={leg.b.x} y2={leg.b.y} stroke="#B03AD0" strokeWidth={1.2} strokeDasharray="2 2" opacity={0.8} />
                    <Polygon points={`${leg.a.x},${leg.a.y - 7} ${leg.a.x - 6},${leg.a.y + 4} ${leg.a.x + 6},${leg.a.y + 4}`} fill="none" stroke="#B03AD0" strokeWidth={2} />
                    <Circle cx={leg.b.x} cy={leg.b.y} r={5.5} fill="none" stroke="#B03AD0" strokeWidth={2} />
                    <MapPin x={leg.a.x} y={leg.a.y} label={leg.aName} color="#B03AD0" r={0.01} />
                    <MapPin x={leg.b.x} y={leg.b.y} label={leg.bName} color="#B03AD0" r={0.01} />
                    <BaseplateCompass x={s.plate.x} y={s.plate.y} R={PR} rot={s.plate.rot} bezel={s.bezel} needle={0} showNeedle={false} plateAlpha={0.55} />
                    {s.stage === 'align' &&
                      (() => {
                        const h = fromPlate(s, HANDLE.u, HANDLE.v);
                        return (
                          <G>
                            <Circle cx={h.x} cy={h.y} r={8} fill="#FFD23C" stroke="#0C1014" strokeWidth={1.5} opacity={0.9} />
                            <Path d={`M${h.x - 4} ${h.y + 1} A4.2 4.2 0 1 1 ${h.x + 1} ${h.y + 4}`} stroke="#0C1014" strokeWidth={1.6} fill="none" />
                          </G>
                        );
                      })()}
                  </G>
                </G>
                <Rect x={VIEW.x} y={VIEW.y} width={VIEW.w} height={VIEW.h} fill="none" stroke="#0C1014" strokeWidth={2} />
                {/* collar */}
                <Rect x={0} y={394} width={VBW} height={72} fill="#EDE7D2" />
                <ScaleBar x={14} y={402} m={s.m} size={9.5} />
                {T(136, 410, 'Blue grid lines run to map north', 10, '#1A1A1A')}
                {T(136, 424, s.decl === 0 ? 'Declination: 0° (no correction)' : `Declination: ${Math.abs(s.decl)}° ${dir}`, 10.5, MAPC.grid)}
                {T(136, 438, 'Ignore the needle while on the map', 9.5, '#4A4A4A')}
                <NorthArrow x={326} y={410} decl={s.decl || undefined} size={10} />
                {/* panel */}
                <Rect x={0} y={468} width={VBW} height={VBH - 468} fill="#1B2229" />
                <Rect x={8} y={476} width={84} height={62} rx={10} fill="#0C1014" stroke={colors.border} strokeWidth={2} />
                {T(50, 494, 'INDEX', 10, colors.textMute, 'middle')}
                {T(50, 522, fmtDeg(s.bezel), 20, colors.gold, 'middle')}
                {s.stage === 'align' ? (
                  <G>
                    {T(104, 494, `${edgeOk ? '✓' : '○'} Edge on ${leg.aName} → ${leg.bName}`, 12, edgeOk ? colors.green : colors.textDim)}
                    {T(104, 514, `${northOk ? '✓' : '○'} Orienting lines to map north`, 12, northOk ? colors.green : colors.textDim)}
                    {T(104, 532, 'Drag plate · yellow knob rotates · ring = bezel', 9.5, colors.textMute)}
                  </G>
                ) : (
                  <G>
                    {T(104, 494, `Map bearing: ${fmtDeg(s.grid ?? 0)}`, 13, colors.text)}
                    {T(104, 514, s.decl === 0 ? 'No declination here.' : `Declination ${Math.abs(s.decl)}° ${dir}: map → compass?`, 12, colors.textDim)}
                    {T(104, 532, leg.kind === 'aimoff' ? 'Aim off 5–15° left or right too.' : 'East is least, west is best.', 10, colors.textMute)}
                  </G>
                )}
              </G>
            ) : (
              <G>
                <G clipPath="url(#brGround)">
                  <Rect x={0} y={0} width={VBW} height={GROUND_H} fill={night ? '#1E2A1E' : '#8DB067'} />
                  <G transform={worldTf}>
                    <Path d={s.m.forestD} fill={night ? '#16201A' : '#5E8A48'} fillRule="evenodd" />
                    {s.m.lake && <Path d={smoothD(s.m.lake, true)} fill={night ? '#132034' : '#5FA8DC'} stroke="#3D8BCB" strokeWidth={0.3} />}
                    {s.m.streams.map((st, i) => (
                      <Path key={i} d={smoothD(st)} stroke={night ? '#28466A' : '#4A9BE0'} strokeWidth={0.7} fill="none" strokeLinecap="round" />
                    ))}
                    {s.m.road.length > 1 && <Path d={lineD(s.m.road)} stroke="#6A6A6A" strokeWidth={1.1} fill="none" />}
                    {s.m.trails.map((t, i) => (
                      <Path key={i} d={lineD(t.pts)} stroke={night ? '#5A5040' : '#D8C49A'} strokeWidth={0.55} fill="none" strokeLinejoin="round" />
                    ))}
                    {s.m.cliff && (
                      <G>
                        <Path d={`M${s.m.cliff[0].x} ${s.m.cliff[0].y}L${s.m.cliff[1].x} ${s.m.cliff[1].y}`} stroke="#3A332C" strokeWidth={1.4} strokeLinecap="round" />
                        <Path d={`M${s.m.cliff[0].x} ${s.m.cliff[0].y}L${s.m.cliff[1].x} ${s.m.cliff[1].y}`} stroke="#8A8278" strokeWidth={0.5} strokeDasharray="0.4 0.6" />
                      </G>
                    )}
                    {s.trail.length > 1 && <Path d={lineD([...s.trail, s.pos])} stroke="#FFFFFF" strokeWidth={0.12} strokeDasharray="0.3 0.3" fill="none" opacity={0.7} />}
                    {trees.map((tr, i) =>
                      tr.rock ? (
                        <Circle key={i} cx={tr.x} cy={tr.y} r={tr.r} fill={night ? '#3A3E42' : '#A8ADB2'} stroke="#2A2E32" strokeWidth={0.08} />
                      ) : (
                        <G key={i}>
                          <Circle cx={tr.x + 0.08} cy={tr.y + 0.1} r={tr.r} fill="#0E1A10" opacity={0.5} />
                          <Circle cx={tr.x} cy={tr.y} r={tr.r} fill={night ? '#0E1A12' : '#2E5A30'} stroke="#0C1A0E" strokeWidth={0.06} />
                          <Circle cx={tr.x - tr.r * 0.25} cy={tr.y - tr.r * 0.25} r={tr.r * 0.45} fill={night ? '#1A2A1C' : '#4A7E44'} />
                        </G>
                      ),
                    )}
                    {tgtVisible && (
                      <G>
                        {leg.bName === 'Spring' || leg.bName === 'Lake shore' || leg.bName === 'Stream bend' ? (
                          <Circle cx={leg.b.x} cy={leg.b.y} r={0.7} fill="#5FB4F0" stroke="#FFFFFF" strokeWidth={0.12} />
                        ) : (
                          <G>
                            <Rect x={leg.b.x - 0.08} y={leg.b.y - 0.9} width={0.16} height={0.9} fill="#6A4A2A" />
                            <Rect x={leg.b.x - 0.5} y={leg.b.y - 0.9} width={1} height={0.35} fill="#C89A5A" stroke="#3A2A1A" strokeWidth={0.05} />
                          </G>
                        )}
                        <Circle cx={leg.b.x} cy={leg.b.y} r={1.2 + pulse * 0.2} fill="none" stroke="#FFD23C" strokeWidth={0.12} />
                      </G>
                    )}
                  </G>
                  <Rect x={0} y={0} width={VBW} height={GROUND_H} fill="url(#brFog)" />
                  {/* sight line out of the travel arrow + allowed cone */}
                  {s.stage === 'walk' && (
                    <G opacity={inShed(s) ? 1 : 0.45}>
                      {[-1, 1].map((sg) => {
                        const a = (aimTol(s) * sg * Math.PI) / 180;
                        return <Line key={sg} x1={PLAYER.x} y1={PLAYER.y} x2={PLAYER.x + Math.sin(a) * 190} y2={PLAYER.y - Math.cos(a) * 190} stroke="#FFFFFF" strokeWidth={0.8} opacity={0.35} />;
                      })}
                      <Line x1={PLAYER.x} y1={PLAYER.y - 10} x2={PLAYER.x} y2={PLAYER.y - 190} stroke={inShed(s) ? '#FFFFFF' : '#FF8A7A'} strokeWidth={1.6} strokeDasharray="6 5" />
                    </G>
                  )}
                  {tgtVisible && (
                    <G>
                      <SvgText x={tgtScr.x} y={tgtScr.y - 22} fontSize={12} fontFamily={fonts.black} fontWeight="900" fill="#FFD23C" stroke="#0C1014" strokeWidth={3} strokeLinejoin="round" textAnchor="middle">
                        {leg.bName}
                      </SvgText>
                      <SvgText x={tgtScr.x} y={tgtScr.y - 22} fontSize={12} fontFamily={fonts.black} fontWeight="900" fill="#FFD23C" textAnchor="middle">
                        {leg.bName}
                      </SvgText>
                    </G>
                  )}
                  {/* you */}
                  <Circle cx={PLAYER.x} cy={PLAYER.y} r={9} fill="#FF7A1A" stroke="#0C1014" strokeWidth={2} />
                  <Polygon points={`${PLAYER.x},${PLAYER.y - 15} ${PLAYER.x - 5},${PLAYER.y - 7} ${PLAYER.x + 5},${PLAYER.y - 7}`} fill="#0C1014" />
                </G>
                <Rect x={0} y={GROUND_H} width={VBW} height={VBH - GROUND_H} fill="#1B2229" />
                <BaseplateCompass x={HUD_C.x} y={HUD_C.y} R={40} bezel={s.bezel} needle={s.needle} night={night} />
                {inShed(s) && <Circle cx={HUD_C.x} cy={HUD_C.y} r={42} fill="none" stroke={colors.green} strokeWidth={2.5} />}
                {T(150, 488, `Set: ${fmtDeg(s.bezel)} magnetic`, 12, colors.gold)}
                {T(150, 506, `Paced: ${Math.round(s.walked * 10)} m of ~${Math.round(Math.hypot(leg.b.x - leg.a.x, leg.b.y - leg.a.y) * 10)} m`, 12, colors.text)}
                {T(150, 524, s.stage === 'handrail' ? 'Follow the handrail: left or right?' : inShed(s) ? 'Red in the shed: pick a tree on the line.' : 'Drag the view to turn: red in the shed.', 10.5, colors.textDim)}
                {s.walking && T(150, 540, 'Walking…', 10.5, colors.textMute)}
              </G>
            )}
            {buttons.map((b) => (
              <G key={b.id}>
                <Rect x={b.x} y={b.y + 3} width={b.w} height={b.h} rx={10} fill={b.tone === 'go' ? colors.greenShadow : '#11161B'} />
                <Rect x={b.x} y={b.y} width={b.w} height={b.h} rx={10} fill={b.tone === 'go' ? colors.green : colors.surfaceHi} stroke="#0C1014" strokeWidth={2} />
                <SvgText x={b.x + b.w / 2} y={b.y + (b.sub ? 22 : b.label.length < 3 ? 27 : b.h / 2 + 5)} fontSize={b.label.length < 3 ? 22 : 14} fontFamily={fonts.black} fontWeight="900" fill={b.tone === 'go' ? '#0C1014' : colors.text} textAnchor="middle">
                  {b.label}
                </SvgText>
                {b.sub && T(b.x + b.w / 2, b.y + 35, b.sub, 9, colors.textMute, 'middle')}
              </G>
            ))}
          </Svg>
        )}
        <Toast toast={toast} />
      </View>

      {phase === 'brief' && (
        <BriefCard
          kicker={vr ? `BEARINGS · ${vr.tag.toUpperCase()}` : 'NAVIGATION · MAP TO GROUND'}
          title={vr?.title ?? title}
          accent={colors.blue}
          visual={<BearingDemo />}
          bullets={vr?.bullets ? [...vr.bullets.slice(0, 2), 'Map → bearing → declination → walk'] : [`Declination here: ${Math.abs(s.decl)}° ${dir}`, 'Leapfrog trees on the line, red in the shed', 'Aim off so you know which way to turn']}
          cta="Plan the route"
          onStart={restart}
        />
      )}
      {phase === 'won' && (
        <ResultCard
          success
          title="Spot on"
          stars={starsOf(s)}
          notes={[s.mistakes === 0 ? 'Zero navigation errors.' : `${s.mistakes} error${s.mistakes === 1 ? '' : 's'}.`, vr?.winNote ?? 'Plan on the map, correct for declination, leapfrog, aim off.']}
          visual={<BearingDemo done />}
          onDone={() => onComplete({ score: score(s), stars: starsOf(s) })}
          onRetry={restart}
        />
      )}
      {phase === 'failed' && (
        <ResultCard success={false} title="Off course" stars={0} notes={[failText, 'Edge, lines north, declination, red in the shed.']} visual={<BearingDemo />} onDone={() => onComplete({ score: 0, stars: 0 })} onRetry={restart} />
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
