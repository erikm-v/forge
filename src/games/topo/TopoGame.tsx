import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, Line, Path, RadialGradient, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import { fx, play, preloadSfx } from '@/src/audio/sfx';
import { BriefCard, GameRoot, HintBar, ResultCard, Toast, useToast } from '../shared/GameShell';
import { useGameLoop, useSceneDrag, type Pt } from '../shared/scene';
import { findVariant } from '../variants';
import type { GameResult } from '../types';
import { topoVariants } from './variants';
import { checkDist, checkElev, checkFlow, curTask, freshSim, pickProfile, score, stars as starsOf, stepDist, stepElev, tapMap, taskTitle, tick, traceEnd, traceMove, traceStart, type Sim } from './topoSim';
import { clampCam, camTransform, inRect, sceneToMap, type Cam } from './map/camera';
import { Legend, MapPin, MAPC, NorthArrow, ScaleBar, TopoMapArt } from './map/MapArt';
import { lineD, pointAlong, sliceLine, smoothD } from './map/terrain';
import { MAP_H, MAP_W } from './map/presets';
import { TopoDemo } from './TopoDemo';

type Props = { variant?: string; title: string; instruction: string; onComplete: (r: GameResult) => void };

const VBW = 360;
const VBH = 600;
const VIEW = { x: 0, y: 0, w: 360, h: 392 };
const COLLAR_Y = 394;
const PANEL_Y = 488;
const ZOOM_IN = 2.2;

type Btn = { id: string; x: number; y: number; w: number; h: number; label: string; tone?: 'go' | 'plain' };

export function TopoGame({ variant, title, instruction, onComplete }: Props) {
  const vr = findVariant(topoVariants, variant);
  const sim = useRef<Sim>(freshSim(vr));
  const [phase, setPhase] = useState<'brief' | 'play' | 'won' | 'failed'>('brief');
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const [failText, setFailText] = useState('');
  const [, setStep] = useState(0);
  const cam = useRef<Cam>({ z: 1, cx: MAP_W / 2, cy: MAP_H / 2 });
  const lamp = useRef<Pt>({ x: 180, y: 200 });
  const clock = useRef(vr?.timeLimit ?? 0);
  const [timeLeft, setTimeLeft] = useState(vr?.timeLimit ?? 0);
  const gesture = useRef<{ mode: 'none' | 'press' | 'pan' | 'trace'; start: Pt; cam0: Cam; moved: number }>({ mode: 'none', start: { x: 0, y: 0 }, cam0: cam.current, moved: 0 });
  const { toast, show } = useToast();

  useEffect(() => {
    preloadSfx(['correct', 'wrong', 'tap', 'step', 'win', 'fail', 'pickup', 'drop', 'beep']);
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
        show(e.text, 'good', 2000);
      } else if (e.type === 'bad') {
        if (vr?.maxMistakes !== undefined && s.mistakes > vr.maxMistakes) {
          fail(`${e.text} One strike and you're out.`);
          return;
        }
        fx.bad();
        show(e.text, 'bad', 2200);
      } else if (e.type === 'info') {
        play('tap', 0.5);
      } else if (e.type === 'next') {
        setStep((n) => n + 1);
      } else if (e.type === 'won') {
        phaseRef.current = 'won';
        setPhase('won');
      }
    }
  };

  const s = sim.current;
  const task = curTask(s);

  // ---- panel buttons for the current task
  const buttons: Btn[] = [];
  const zoomable = !vr?.night;
  if (zoomable) buttons.push({ id: 'zoom', x: 300, y: 8, w: 52, h: 34, label: cam.current.z > 1 ? '−' : '+' });
  if (task === 'flow') buttons.push({ id: 'checkFlow', x: 120, y: PANEL_Y + 62, w: 120, h: 40, label: 'Check', tone: 'go' });
  if (task === 'elevation') {
    buttons.push({ id: 'eMinus', x: 22, y: PANEL_Y + 58, w: 50, h: 44, label: '−' });
    buttons.push({ id: 'ePlus', x: 182, y: PANEL_Y + 58, w: 50, h: 44, label: '+' });
    buttons.push({ id: 'checkElev', x: 244, y: PANEL_Y + 58, w: 104, h: 44, label: 'Check', tone: 'go' });
  }
  if (task === 'measure' && s.measure.phase === 'read') {
    buttons.push({ id: 'dMinus', x: 22, y: PANEL_Y + 70, w: 46, h: 38, label: '−' });
    buttons.push({ id: 'dPlus', x: 172, y: PANEL_Y + 70, w: 46, h: 38, label: '+' });
    buttons.push({ id: 'checkDist', x: 232, y: PANEL_Y + 70, w: 116, h: 38, label: 'Check', tone: 'go' });
  }
  const cardBox = (k: number) => ({ x: 8 + k * 116, y: PANEL_Y + 34, w: 112, h: 74 });

  const press = (id: string) => {
    const sm = sim.current;
    play('tap', 0.6);
    if (id === 'zoom') {
      cam.current = cam.current.z > 1 ? { z: 1, cx: MAP_W / 2, cy: MAP_H / 2 } : clampCam({ ...cam.current, z: ZOOM_IN }, VIEW, MAP_W, MAP_H);
    } else if (id === 'checkFlow') checkFlow(sm);
    else if (id === 'eMinus') stepElev(sm, -1);
    else if (id === 'ePlus') stepElev(sm, 1);
    else if (id === 'checkElev') checkElev(sm);
    else if (id === 'dMinus') stepDist(sm, -1);
    else if (id === 'dPlus') stepDist(sm, 1);
    else if (id === 'checkDist') checkDist(sm);
    drain();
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
        if (curTask(sm) === 'profile') {
          for (let k = 0; k < 3; k++) {
            const c = cardBox(k);
            if (p.x >= c.x && p.x <= c.x + c.w && p.y >= c.y && p.y <= c.y + c.h) {
              pickProfile(sm, k);
              drain();
              return false;
            }
          }
        }
        if (!inRect(p, VIEW)) return false;
        if (vr?.night) lamp.current = p;
        const mp = sceneToMap(p, cam.current, VIEW, MAP_W, MAP_H);
        if (curTask(sm) === 'measure' && traceStart(sm, mp)) {
          play('pickup', 0.6);
          gesture.current = { mode: 'trace', start: p, cam0: cam.current, moved: 0 };
          return true;
        }
        gesture.current = { mode: 'press', start: p, cam0: cam.current, moved: 0 };
        return true;
      },
      onMove: (p) => {
        const g = gesture.current;
        const sm = sim.current;
        g.moved = Math.max(g.moved, Math.hypot(p.x - g.start.x, p.y - g.start.y));
        if (vr?.night) lamp.current = p;
        if (g.mode === 'trace') {
          traceMove(sm, sceneToMap(p, cam.current, VIEW, MAP_W, MAP_H));
          drain();
          if (!sm.measure.tracing) g.mode = 'none';
          return;
        }
        if (g.mode === 'press' && g.moved > 7 && cam.current.z > 1) g.mode = 'pan';
        if (g.mode === 'pan') {
          const { s: sc } = camTransform(g.cam0, VIEW, MAP_W, MAP_H);
          cam.current = clampCam({ z: g.cam0.z, cx: g.cam0.cx - (p.x - g.start.x) / sc, cy: g.cam0.cy - (p.y - g.start.y) / sc }, VIEW, MAP_W, MAP_H);
        }
      },
      onUp: () => {
        const g = gesture.current;
        const sm = sim.current;
        if (g.mode === 'press' && g.moved < 7) {
          tapMap(sm, sceneToMap(g.start, cam.current, VIEW, MAP_W, MAP_H));
          drain();
        }
        if (g.mode === 'trace') {
          traceEnd(sm);
          play('drop', 0.5);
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
      if (clock.current <= 0) fail('Out of light. Read faster: plan at the trailhead.');
    }
  }, phase === 'play');

  const restart = () => {
    sim.current = freshSim(vr);
    cam.current = { z: 1, cx: MAP_W / 2, cy: MAP_H / 2 };
    clock.current = vr?.timeLimit ?? 0;
    setTimeLeft(clock.current);
    setStep(0);
    phaseRef.current = 'play';
    setPhase('play');
  };

  if (__DEV__ || (globalThis as { __forgeTest?: boolean }).__forgeTest) {
    (globalThis as { __forgeTopo?: unknown }).__forgeTopo = {
      sim: s,
      toScene: (p: Pt) => {
        const c = camTransform(cam.current, VIEW, MAP_W, MAP_H);
        return { x: p.x * c.s + c.tx, y: p.y * c.s + c.ty };
      },
      buttons,
      cardBox,
    };
  }

  const m = s.m;
  const ct = camTransform(cam.current, VIEW, MAP_W, MAP_H);
  const inv = 1 / ct.s;
  const t = s.t;
  const pulse = 0.5 + 0.5 * Math.sin(t * 5);
  const copy = task ? taskTitle(s, task) : { short: 'Map read', title: '', hint: '' };
  const ms = s.measure;
  const rev = s.reveal && t - s.reveal.t0 < 1.6 ? s.reveal.kind : null;
  const night = !!vr?.night;

  return (
    <GameRoot bg="#151B21">
      <HintBar
        title={phase === 'play' ? `${Math.min(s.i + 1, s.tasks.length)} · ${copy.short}` : title}
        hint={phase === 'play' ? copy.title : instruction}
        step={vr?.timeLimit ? undefined : s.i}
        total={vr?.timeLimit ? undefined : s.tasks.length}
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
              <ClipPath id="topoView">
                <Rect x={VIEW.x} y={VIEW.y} width={VIEW.w} height={VIEW.h} />
              </ClipPath>
              <RadialGradient id="topoLamp" cx={lamp.current.x} cy={lamp.current.y} r={78} gradientUnits="userSpaceOnUse">
                <Stop offset="0" stopColor="#5A0000" stopOpacity={0.32} />
                <Stop offset="0.65" stopColor="#300000" stopOpacity={0.5} />
                <Stop offset="1" stopColor="#020000" stopOpacity={0.96} />
              </RadialGradient>
            </Defs>
            <Rect x={-400} y={-400} width={VBW + 800} height={VBH + 800} fill="#151B21" />
            <G clipPath="url(#topoView)">
              <Rect x={VIEW.x} y={VIEW.y} width={VIEW.w} height={VIEW.h} fill={MAPC.paper} />
              <G transform={ct.str}>
                <TopoMapArt m={m} spot={!vr?.noSpot} dim={night} cliffSymbol={!vr?.hideCliff} />
                {/* ---- task overlays (map units) ---- */}
                {(task === 'steep' || rev === 'steep') && <Path d={lineD(s.steep.trail)} stroke="#FFD23C" strokeWidth={5 * Math.max(0.6, inv)} fill="none" opacity={0.45} strokeLinejoin="round" />}
                {task === 'flow' &&
                  s.flow.map((f, k) => {
                    const a = (f.ang * 180) / Math.PI + (f.down ? 0 : 180);
                    return (
                      <G key={k}>
                        <G transform={`translate(${f.at.x} ${f.at.y}) scale(${Math.max(0.55, inv * 1.1)})`}>
                          <G rotate={a}>
                            <Circle cx={0} cy={0} r={11} fill="#FFFFFF" stroke={MAPC.water} strokeWidth={2} />
                            <Path d="M-6 0 L5 0 M1 -4.5 L6 0 L1 4.5" stroke={MAPC.water} strokeWidth={2.6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                          </G>
                          <Circle cx={-11} cy={-11} r={6.5} fill={MAPC.water} />
                          <SvgText x={-11} y={-7.4} fontSize={10} fontFamily={fonts.black} fontWeight="900" fill="#FFFFFF" textAnchor="middle">
                            {`${k + 1}`}
                          </SvgText>
                        </G>
                      </G>
                    );
                  })}
                {(task === 'elevation' || rev === 'elevation') && (
                  <G transform={`translate(${s.elev.p.x} ${s.elev.p.y}) scale(${Math.max(0.6, inv)})`}>
                    <Circle cx={0} cy={0} r={7} fill="none" stroke="#E8402A" strokeWidth={1.4} opacity={0.6 + pulse * 0.4} />
                    <Path d="M-4.5 -4.5 L4.5 4.5 M4.5 -4.5 L-4.5 4.5" stroke="#E8402A" strokeWidth={2.4} strokeLinecap="round" />
                    <SvgText x={9} y={-6} fontSize={11} fontFamily={fonts.black} fontWeight="900" fill="#E8402A" stroke="#FFFFFF" strokeWidth={2.4} strokeLinejoin="round">
                      X
                    </SvgText>
                    <SvgText x={9} y={-6} fontSize={11} fontFamily={fonts.black} fontWeight="900" fill="#E8402A">
                      X
                    </SvgText>
                  </G>
                )}
                {task === 'measure' && (
                  <G>
                    <Path d={lineD(ms.line)} stroke="#FFD23C" strokeWidth={6 * Math.max(0.6, inv)} fill="none" opacity={0.35} strokeLinejoin="round" />
                    {ms.traced > 0.5 && <Path d={lineD(sliceLine(ms.line, 0, ms.traced))} stroke="#E8402A" strokeWidth={2.4 * Math.max(0.6, inv)} fill="none" strokeLinejoin="round" strokeLinecap="round" />}
                    {ms.phase === 'trace' &&
                      (() => {
                        const h = pointAlong(ms.line, ms.traced);
                        return <Circle cx={h.x} cy={h.y} r={(7 + pulse * 2) * Math.max(0.6, inv)} fill="#E8402A" opacity={0.85} stroke="#FFFFFF" strokeWidth={1.5} />;
                      })()}
                    <G transform={`translate(${ms.line[0].x} ${ms.line[0].y}) scale(${Math.max(0.6, inv)})`}>
                      <MapPin x={0} y={0} label="A" />
                    </G>
                    <G transform={`translate(${ms.line[ms.line.length - 1].x} ${ms.line[ms.line.length - 1].y}) scale(${Math.max(0.6, inv)})`}>
                      <MapPin x={0} y={0} label="B" />
                    </G>
                  </G>
                )}
                {task === 'profile' && (
                  <G>
                    <Line x1={s.prof.p.x} y1={s.prof.p.y} x2={s.prof.q.x} y2={s.prof.q.y} stroke="#E8402A" strokeWidth={2 * Math.max(0.6, inv)} />
                    <G transform={`translate(${s.prof.p.x} ${s.prof.p.y}) scale(${Math.max(0.6, inv)})`}>
                      <MapPin x={0} y={0} label="P" />
                    </G>
                    <G transform={`translate(${s.prof.q.x} ${s.prof.q.y}) scale(${Math.max(0.6, inv)})`}>
                      <MapPin x={0} y={0} label="Q" />
                    </G>
                  </G>
                )}
                {rev === 'saddle' && <Circle cx={s.saddle.x} cy={s.saddle.y} r={14} fill="none" stroke={colors.green} strokeWidth={3} />}
                {(rev === 'summit' || rev === 'highest') && <Circle cx={s.summit.x} cy={s.summit.y} r={12} fill="none" stroke={colors.green} strokeWidth={3} />}
                {rev === 'cliff' && s.cliff && <Path d={`M${s.cliff[0].x} ${s.cliff[0].y}L${s.cliff[1].x} ${s.cliff[1].y}`} stroke={colors.green} strokeWidth={6} opacity={0.6} strokeLinecap="round" />}
                {rev === 'flow' && s.flow.map((f, k) => <Path key={k} d={smoothD(f.line)} stroke={colors.green} strokeWidth={3} fill="none" opacity={0.7} />)}
                {s.flashes.map((f, k) => {
                  const a = (t - f.t0) / 1.4;
                  return <Circle key={k} cx={f.x} cy={f.y} r={(f.r + a * 10) * Math.max(0.6, inv)} fill="none" stroke={f.good ? colors.green : colors.red} strokeWidth={3 * Math.max(0.6, inv)} opacity={1 - a} />;
                })}
              </G>
              {night && <Rect x={VIEW.x} y={VIEW.y} width={VIEW.w} height={VIEW.h} fill="url(#topoLamp)" />}
            </G>
            <Rect x={VIEW.x} y={VIEW.y} width={VIEW.w} height={VIEW.h} fill="none" stroke="#0C1014" strokeWidth={2} />

            {/* ---- map collar: scale, interval, north, legend ---- */}
            <Rect x={0} y={COLLAR_Y} width={VBW} height={PANEL_Y - COLLAR_Y - 2} fill={night ? '#3A1414' : '#EDE7D2'} />
            <ScaleBar x={14} y={COLLAR_Y + 7} m={m} size={9.5} />
            <SvgText x={136} y={COLLAR_Y + 13} fontSize={10} fontFamily={fonts.heavy} fontWeight="800" fill="#1A1A1A">
              {`Contours ${m.interval} ${m.unit === 'ft' ? 'ft' : 'm'}  ·  1 square = ${m.unit === 'ft' ? '0.62 mi' : '1 km'}`}
            </SvgText>
            <SvgText x={136} y={COLLAR_Y + 26} fontSize={9.5} fontFamily={fonts.bold} fontWeight="700" fill="#4A4A4A">
              {`Index line every ${m.interval * 5} ${m.unit}, labelled`}
            </SvgText>
            <NorthArrow x={340} y={COLLAR_Y + 12} size={10} />
            <Legend x={10} y={COLLAR_Y + 46} w={340} m={m} text="#1A1A1A" size={10} />

            {/* ---- task panel ---- */}
            <Rect x={0} y={PANEL_Y} width={VBW} height={VBH - PANEL_Y} fill="#1B2229" />
            {task && <Panel s={s} task={task} cardBox={cardBox} pulse={pulse} hint={copy.hint} />}
            {buttons.map((b) => (
              <G key={b.id}>
                <Rect x={b.x} y={b.y + 3} width={b.w} height={b.h} rx={10} fill={b.tone === 'go' ? colors.greenShadow : '#11161B'} />
                <Rect x={b.x} y={b.y} width={b.w} height={b.h} rx={10} fill={b.tone === 'go' ? colors.green : colors.surfaceHi} stroke="#0C1014" strokeWidth={2} />
                <SvgText x={b.x + b.w / 2} y={b.y + b.h / 2 + (b.label.length < 3 ? 8 : 5)} fontSize={b.label.length < 3 ? 24 : 14} fontFamily={fonts.black} fontWeight="900" fill={b.tone === 'go' ? '#0C1014' : colors.text} textAnchor="middle">
                  {b.label}
                </SvgText>
              </G>
            ))}
          </Svg>
        )}
        <Toast toast={toast} />
      </View>

      {phase === 'brief' && (
        <BriefCard
          kicker={vr ? `TOPO MAP · ${vr.tag.toUpperCase()}` : 'NAVIGATION · TOPO MAP'}
          title={vr?.title ?? title}
          accent={colors.blue}
          visual={<TopoDemo />}
          bullets={vr?.bullets ? [...vr.bullets.slice(0, 2), 'Zoom in and take your time'] : ['Rings = summits; hourglass = saddle', 'V\u2019s in contours point upstream', 'Measure along the trail with the scale bar']}
          cta="Open the map"
          onStart={restart}
        />
      )}
      {phase === 'won' && (
        <ResultCard
          success
          title="Map read"
          stars={starsOf(s)}
          notes={[s.mistakes === 0 ? 'Zero misreads.' : `${s.mistakes} misread${s.mistakes === 1 ? '' : 's'}.`, vr?.winNote ?? 'Contours tell you the shape of the land before you walk it.']}
          visual={<TopoDemo done />}
          onDone={() => onComplete({ score: score(s), stars: starsOf(s) })}
          onRetry={restart}
        />
      )}
      {phase === 'failed' && (
        <ResultCard success={false} title="Lost the thread" stars={0} notes={[failText, 'Read the legend and interval first.']} visual={<TopoDemo />} onDone={() => onComplete({ score: 0, stars: 0 })} onRetry={restart} />
      )}
    </GameRoot>
  );
}

/** Task-specific panel art (below the map). */
function Panel({ s, task, cardBox, pulse, hint }: { s: Sim; task: string; cardBox: (k: number) => { x: number; y: number; w: number; h: number }; pulse: number; hint: string }) {
  const y0 = PANEL_Y;
  const T = (x: number, y: number, text: string, size = 13, color: string = colors.text, anchor: 'start' | 'middle' | 'end' = 'start') => (
    <SvgText x={x} y={y} fontSize={size} fontFamily={fonts.heavy} fontWeight="800" fill={color} textAnchor={anchor}>
      {text}
    </SvgText>
  );
  const wrapT = (x: number, y: number, text: string, max: number, size = 11, color: string = colors.textDim) => {
    const lines: string[] = [];
    for (const w of text.split(' ')) {
      const l = lines[lines.length - 1];
      if (l !== undefined && (l + ' ' + w).length <= max) lines[lines.length - 1] = l + ' ' + w;
      else lines.push(w);
    }
    return lines.slice(0, 3).map((l, i) => <G key={i}>{T(x, y + i * (size + 4), l, size, color)}</G>);
  };
  if (task === 'elevation') {
    const e = s.elev;
    return (
      <G>
        {wrapT(14, y0 + 20, hint, 40, 12, colors.textDim)}
        <Rect x={78} y={y0 + 58} width={98} height={44} rx={10} fill="#0C1014" stroke={colors.border} strokeWidth={2} />
        {T(127, y0 + 87, `${Math.round(e.guess).toLocaleString('en-US')} ${s.m.unit}`, 17, colors.gold, 'middle')}
      </G>
    );
  }
  if (task === 'flow') {
    return (
      <G>
        {T(14, y0 + 22, 'Tap a blue arrow to flip it.', 13)}
        {wrapT(14, y0 + 40, hint, 46, 11, colors.textDim)}
      </G>
    );
  }
  if (task === 'measure') {
    const ms = s.measure;
    if (ms.phase === 'trace') {
      const k = ms.traced / ms.total;
      return (
        <G>
          {T(14, y0 + 24, 'Drag the red bead from A along the trail.', 13)}
          {T(14, y0 + 44, 'Every bend counts: that is the real distance.', 11, colors.textDim)}
          <Rect x={14} y={y0 + 62} width={260} height={10} rx={5} fill="#0C1014" />
          <Rect x={14} y={y0 + 62} width={260 * k} height={10} rx={5} fill="#E8402A" />
          {T(14, y0 + 92, 'String to B', 11, colors.textMute)}
        </G>
      );
    }
    // string laid along the scale bar, one row per full bar length
    const x0 = 22;
    const W = 300;
    const laps = Math.ceil(ms.true - 1e-6);
    const rows = Array.from({ length: laps }, (_, i) => Math.min(1, ms.true - i));
    const rowH = Math.min(9, 34 / Math.max(1, laps));
    return (
      <G>
        {Array.from({ length: 11 }, (_, i) => (
          <G key={i}>
            <Line x1={x0 + (W * i) / 10} y1={y0 + 10} x2={x0 + (W * i) / 10} y2={y0 + (i % 5 === 0 ? 22 : 17)} stroke={colors.text} strokeWidth={i % 5 === 0 ? 1.6 : 1} />
            {i % 5 === 0 && T(x0 + (W * i) / 10, y0 + 33, i === 0 ? '0' : i === 5 ? `0.5` : `1 ${ms.unit}`, 10, colors.textDim, 'middle')}
          </G>
        ))}
        <Line x1={x0} y1={y0 + 10} x2={x0 + W} y2={y0 + 10} stroke={colors.text} strokeWidth={1.6} />
        {rows.map((f, i) => (
          <G key={i}>
            <Line x1={x0} y1={y0 + 40 + i * rowH} x2={x0 + W * f} y2={y0 + 40 + i * rowH} stroke="#E8402A" strokeWidth={3} strokeLinecap="round" />
            <Circle cx={x0 + W * f} cy={y0 + 40 + i * rowH} r={2.6} fill="#E8402A" />
          </G>
        ))}
        {T(x0 + W + 6, y0 + 44, `×${laps}`, 10, colors.textMute)}
        <Rect x={74} y={y0 + 70} width={92} height={38} rx={10} fill="#0C1014" stroke={colors.border} strokeWidth={2} />
        {T(120, y0 + 95, `${ms.guess.toFixed(1)} ${ms.unit}`, 16, colors.gold, 'middle')}
      </G>
    );
  }
  if (task === 'profile') {
    const P = s.prof;
    const span = P.hi - P.lo || 1;
    return (
      <G>
        {T(14, y0 + 22, 'Side view of the ground along P → Q:', 12)}
        {P.cards.map((c, k) => {
          const b = cardBox(k);
          const pts = c.map((v, i) => ({ x: b.x + 10 + ((b.w - 20) * i) / (c.length - 1), y: b.y + b.h - 10 - ((v - P.lo) / span) * (b.h - 26) }));
          const area = `${lineD(pts)}L${b.x + b.w - 10} ${b.y + b.h - 6}L${b.x + 10} ${b.y + b.h - 6}Z`;
          const wrong = P.wrongPicked.includes(k);
          return (
            <G key={k} opacity={wrong ? 0.35 : 1}>
              <Rect x={b.x} y={b.y} width={b.w} height={b.h} rx={10} fill="#0C1014" stroke={wrong ? colors.red : colors.border} strokeWidth={2} />
              <Path d={area} fill="#6B4A2A" opacity={0.7} />
              <Path d={lineD(pts)} stroke="#D49A5A" strokeWidth={2} fill="none" />
              {T(b.x + 6, b.y + 14, 'P', 11, '#E8402A')}
              {T(b.x + b.w - 6, b.y + 14, 'Q', 11, '#E8402A', 'end')}
            </G>
          );
        })}
      </G>
    );
  }
  // tap tasks: a tiny pictogram of what to look for
  const cx = 60;
  const cy = y0 + 56;
  let pic = null;
  if (task === 'summit' || task === 'highest')
    pic = [26, 18, 10].map((r, i) => <Circle key={i} cx={cx} cy={cy} r={r} fill="none" stroke={MAPC.contour} strokeWidth={i === 0 ? 2 : 1.2} />);
  if (task === 'saddle')
    pic = (
      <G>
        {[-1, 1].map((d) => [16, 9].map((r, i) => <Circle key={`${d}${i}`} cx={cx + d * 20} cy={cy} r={r} fill="none" stroke={MAPC.contour} strokeWidth={1.2} />))}
        <Path d={`M${cx - 40} ${cy - 26} Q${cx} ${cy - 2} ${cx + 40} ${cy - 26} M${cx - 40} ${cy + 26} Q${cx} ${cy + 2} ${cx + 40} ${cy + 26}`} stroke={MAPC.contour} strokeWidth={1.2} fill="none" />
        <Circle cx={cx} cy={cy} r={3 + pulse} fill="#E8402A" />
      </G>
    );
  if (task === 'steep' || task === 'cliff')
    pic = (
      <G>
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const x = task === 'cliff' ? cx - 30 + (i < 4 ? 26 + i * 1.6 : i * 12) : cx - 30 + (i < 3 ? i * 14 : 28 + (i - 2) * 5);
          return <Line key={i} x1={x} y1={cy - 26} x2={x} y2={cy + 26} stroke={MAPC.contour} strokeWidth={1.2} />;
        })}
      </G>
    );
  return (
    <G>
      <Rect x={14} y={y0 + 22} width={92} height={68} rx={10} fill={MAPC.paper} />
      {pic}
      {T(120, y0 + 30, 'Tap the map.', 14)}
      {wrapT(120, y0 + 50, hint, 26, 11, colors.textDim)}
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
