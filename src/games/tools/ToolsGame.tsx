import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, G, Line, Path, Pattern, Polygon, Rect, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import { fx, loop, play, preloadSfx, stopLoops } from '@/src/audio/sfx';
import { BriefCard, GameRoot, HintBar, ResultCard, Toast, useToast } from '../shared/GameShell';
import { useGameLoop, useSceneDrag, type Pt } from '../shared/scene';
import { findVariant } from '../variants';
import type { GameResult } from '../types';
import { toolsVariants } from './variants';
import { toolsInfo } from './info';
import { HeadTop, LevelArt, NailArt, OUT, ScrewSide, ToolArt, WoodBlock, hexPoints, starPath } from './art';
import {
  BOARD,
  CLUTCH,
  JOB_TOP,
  NAIL,
  NUT,
  PEG_H,
  POST,
  RATCHET_LIMIT,
  SCREW,
  SHELF,
  VBH,
  VBW,
  bubble,
  driveHeadTop,
  driveRunning,
  dropZone,
  freshSim,
  job,
  levelOk,
  MM_PX,
  NUT_S,
  nailLen,
  nailTop,
  nutMM,
  pilotBand,
  pointerDown,
  pointerMove,
  pointerUp,
  postTop,
  ratchetLever,
  screwHead,
  screwHeadTop,
  screwLen,
  shelfAngle,
  shelfEnd,
  tick,
  toolBox,
  toolCenter,
  gripPoint,
  CLUTCH_STEP,
  toWorld,
  type JobKind,
  type Sim,
  type ToolId,
} from './sim';

type Props = { variant?: string; title: string; instruction: string; onComplete: (r: GameResult) => void };

const ACCENT = colors.gold;
const DEG = 180 / Math.PI;

function copyFor(s: Sim): { title: string; hint: string } {
  const j = job(s);
  const use = s.phase !== 'pick';
  switch (j) {
    case 'level':
      return s.vr?.plumb
        ? { title: 'Plumb post', hint: use ? 'Push the top. Centre it' : 'Which tool reads plumb?' }
        : { title: 'Level shelf', hint: use ? 'Lift the end. Centre it' : 'Which tool reads level?' };
    case 'screw':
      return { title: 'Hinge screw', hint: use ? 'Turn it clockwise' : s.vr?.tight ? 'Match it. Mind the shelf' : 'Match the bit to the head' };
    case 'nut':
      return { title: 'Loosen nut', hint: use ? (s.vr?.tight ? 'Lever to loosen, swing' : s.vr?.seized ? 'Slow pull, anticlockwise' : 'Swing anticlockwise') : 'Find the size that fits' };
    case 'nail':
      return { title: 'Nail flush', hint: use ? 'Tap to start, then swing' : 'Grab the tool for nails' };
    case 'pilot':
      return { title: 'Pilot hole', hint: use ? (s.vr?.hardwood ? 'Slowly to the blue band' : 'Push to the blue band') : 'Holes need which tool?' };
    case 'drive':
      return {
        title: s.vr?.framing ? '3" screw' : 'Drive screw',
        hint: use ? (s.vr?.framing ? 'Hold, let off at flush' : 'Clutch low, hold trigger') : 'Which tool sets screws?',
      };
  }
}

export function ToolsGame({ variant, title, onComplete }: Props) {
  const vr = findVariant(toolsVariants, variant);
  const sim = useRef<Sim>(freshSim(vr));
  const [phase, setPhase] = useState<'brief' | 'play' | 'won' | 'failed'>('brief');
  const [failText, setFailText] = useState('');
  const [timeLeft, setTimeLeft] = useState(vr?.timeLimit ?? 0);
  const clock = useRef(vr?.timeLimit ?? 0);
  const { toast, show } = useToast();
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  useEffect(() => {
    preloadSfx(['pickup', 'drop', 'clunk', 'crank', 'ratchet', 'snap', 'thud', 'tap', 'creak', 'correct', 'wrong', 'step', 'beep']);
    return () => stopLoops();
  }, []);

  const fail = (text: string) => {
    if (phaseRef.current !== 'play') return;
    phaseRef.current = 'failed';
    loop('motor', 0);
    setFailText(text);
    setPhase('failed');
  };

  const { bind, size, fit } = useSceneDrag(
    VBW,
    VBH,
    {
      onDown: (p) => pointerDown(sim.current, p),
      onMove: (p) => pointerMove(sim.current, p),
      onUp: (p) => pointerUp(sim.current, p),
      info: (p) => toolsInfo(sim.current, p),
    },
    phase === 'play',
  );

  useGameLoop((dt) => {
    const s = sim.current;
    if (phaseRef.current === 'brief') return;
    const live = phaseRef.current === 'play';
    const events = tick(s, dt, live);
    for (const e of events) {
      if (e.type === 'sfx') play(e.name, e.vol ?? 1);
      else if (e.type === 'mistake') {
        fx.bad();
        show(e.text, 'bad', 1900);
        if (vr?.maxMistakes !== undefined && s.mistakes > vr.maxMistakes) fail('Too many wrong moves. Inspector says no');
      } else if (e.type === 'info') show(e.text, 'info');
      else if (e.type === 'good') {
        fx.good();
        show(e.text, 'good');
      } else if (e.type === 'fail') fail(e.text);
    }
    if (!live) {
      loop('motor', 0);
      return;
    }
    // power tool hum
    const j = job(s);
    const motor = (j === 'pilot' && s.grab === 'drill') || (j === 'drive' && s.using === 'driver' && driveRunning(s));
    loop('motor', motor ? (j === 'pilot' && s.pl.depth > 0 ? 0.55 : 0.35) : 0);
    if (s.phase === 'over') {
      loop('motor', 0);
      phaseRef.current = 'won';
      setPhase('won');
      return;
    }
    if (vr?.timeLimit) {
      const before = Math.ceil(clock.current);
      clock.current = Math.max(0, clock.current - dt);
      const now = Math.ceil(clock.current);
      if (now !== before) {
        setTimeLeft(now);
        if (now <= 5 && now > 0) play('beep', 0.4);
      }
      if (clock.current <= 0) fail('Out of time. Jobs left on the list');
    }
  }, phase !== 'brief');

  const restart = () => {
    sim.current = freshSim(vr);
    clock.current = vr?.timeLimit ?? 0;
    setTimeLeft(clock.current);
    phaseRef.current = 'play';
    setPhase('play');
  };

  const s = sim.current;
  if (__DEV__) {
    (globalThis as { __forgeTools?: unknown }).__forgeTools = {
      sim: s,
      job: job(s),
      vb2page: (p: Pt) => {
        const node = (bind as unknown as { ref: { current: { getBoundingClientRect?: () => { left: number; top: number } } | null } }).ref.current;
        const r = node?.getBoundingClientRect?.() ?? { left: 0, top: 0 };
        return { x: r.left + fit.ox + p.x * fit.s, y: r.top + fit.oy + p.y * fit.s };
      },
      toolCenter: (id: ToolId) => toolCenter(s, id),
      grip: (id: ToolId) => gripPoint(s, id),
      drop: () => {
        const z = dropZone(s);
        return { x: z.x + z.w / 2, y: z.y + z.h / 2 };
      },
      points: () => ({
        shelfEnd: shelfEnd(s),
        postTop: postTop(s),
        dial: SCREW.dial,
        nut: NUT,
        lever: ratchetLever(s),
        face: s.nl.face,
        nailX: NAIL.x,
        nailTop: nailTop(s),
        clutch: CLUTCH,
        band: pilotBand(s),
      }),
    };
  }
  const t = s.t;
  const pulse = 0.5 + 0.5 * Math.sin(t * 5);
  const j = job(s);
  const copy = copyFor(s);
  const stars = Math.max(1, 3 - s.mistakes);
  const labels = !vr?.noLabels;
  const playing = phase === 'play';
  const zone = dropZone(s);
  const fadeIn = Math.min(1, s.jobT / 0.25);

  const toolNode = (tl: Sim['tools'][number]) => {
    const p = tl.pose;
    const using = tl.state === 'use';
    let extra: Parameters<typeof ToolArt>[0] = { id: tl.id, labels, t };
    if (tl.id === 'level') extra = { ...extra, bubble: using && !vr?.plumb ? bubble(s) : 0, plumbBubble: using && vr?.plumb ? bubble(s) : undefined, levelOk: using && levelOk(s) };
    if (tl.id === 'ratchet' && using) extra = { ...extra, lever: s.nt.lever };
    if (tl.id === 'drill') {
      extra = { ...extra, spin: using && s.grab === 'drill' ? 1 : 0 };
    }
    if ((tl.id === 'driver' || tl.id === 'impact') && using) extra = { ...extra, spin: driveRunning(s) ? 1 : 0 };
    return (
      <G key={tl.id} transform={`translate(${p.x},${p.y}) rotate(${p.a * DEG}) scale(${p.s})`}>
        <ToolArt {...extra} />
      </G>
    );
  };

  // draw order: peg tools, then the one in use, then the held one
  const pegTools = s.tools.filter((k) => k.state === 'peg');
  const useTool = s.tools.find((k) => k.state === 'use');
  const heldTool = s.tools.find((k) => k.state === 'held');

  return (
    <GameRoot bg="#1A1F25">
      <HintBar
        title={copy.title}
        hint={copy.hint}
        step={s.phase === 'over' ? s.jobs.length : s.ji + (s.phase === 'done' ? 1 : 0)}
        total={s.jobs.length}
        accent={ACCENT}
        tone={s.phase === 'done' ? 'good' : 'normal'}
        right={
          playing ? (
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
              <Pattern id="peg" width={20} height={20} patternUnits="userSpaceOnUse">
                <Rect width={20} height={20} fill="#B98A55" />
                <Circle cx={10} cy={10} r={2.6} fill="#7A5530" />
              </Pattern>
              <Pattern id="wall" width={80} height={40} patternUnits="userSpaceOnUse">
                <Rect width={80} height={40} fill="#27303A" />
                <Path d="M0,39 H80 M40,0 V20 M0,20 H80 M0,0 V20" stroke="#222A33" strokeWidth={2} />
              </Pattern>
            </Defs>
            {/* backdrop, oversized so letterboxing never shows */}
            <Rect x={-600} y={-600} width={VBW + 1200} height={VBH + 1200} fill="url(#wall)" />
            {/* pegboard */}
            <Rect x={-600} y={-600} width={VBW + 1200} height={PEG_H + 600} fill="url(#peg)" />
            <Rect x={-600} y={PEG_H - 4} width={VBW + 1200} height={8} fill="#6B4A2E" stroke={OUT} strokeWidth={2} />
            {/* shadow-board outlines */}
            {!vr?.mixed &&
              s.tools.map((tl) => {
                const [x0, y0, x1, y1] = toolBox(tl.id);
                const h = tl.home;
                return (
                  <G key={`sh-${tl.id}`} transform={`translate(${h.x},${h.y}) rotate(${h.a * DEG}) scale(${h.s})`}>
                    <Rect x={x0 + 2} y={y0 + 2} width={x1 - x0 - 4} height={y1 - y0 - 4} rx={6} fill="#000000" opacity={0.18} />
                  </G>
                );
              })}

            {/* job */}
            <G opacity={fadeIn}>{renderJob(s, j, t, pulse, playing)}</G>

            {/* drop zone */}
            {heldTool && (
              <Rect
                x={zone.x}
                y={zone.y}
                width={zone.w}
                height={zone.h}
                rx={16}
                fill={s.hover ? 'rgba(255,201,60,0.16)' : 'rgba(255,255,255,0.04)'}
                stroke={s.hover ? ACCENT : 'rgba(255,255,255,0.35)'}
                strokeWidth={3}
                strokeDasharray="10 8"
                strokeDashoffset={-((t * 30) % 18)}
              />
            )}

            {pegTools.map(toolNode)}
            {useTool && toolNode(useTool)}
            {useTool && playing && renderUseOverlay(s, j, pulse)}
            {heldTool && toolNode(heldTool)}
          </Svg>
        )}
        <View pointerEvents="none" style={[styles.toastWrap, { top: fit.oy + 672 * fit.s }]}>
          <Toast toast={toast} />
        </View>
      </View>

      {phase === 'brief' && (
        <BriefCard
          kicker={vr ? `TOOL ID · ${vr.tag.toUpperCase()}` : 'TOOL ID'}
          title={vr?.title ?? title}
          accent={ACCENT}
          visual={<BriefVisual />}
          bullets={vr?.bullets ? [...vr.bullets.slice(0, 2), 'Wrong tool or bit costs a star'] : ['Drag the right tool to each job', 'Then use it: turn, swing, push, hold', 'Wrong tool or bit costs a star']}
          cta="Start the list"
          onStart={restart}
        />
      )}
      {phase === 'won' && (
        <ResultCard
          success
          title="Job list done"
          stars={stars}
          notes={[s.mistakes === 0 ? 'Right tool, first time, every job.' : `${s.mistakes} wrong move${s.mistakes === 1 ? '' : 's'}.`, 'Drill = holes, driver = screws. Match the bit.']}
          visual={<BriefVisual />}
          onDone={() => onComplete({ stars, score: Math.round((stars / 3) * 100) })}
          onRetry={restart}
        />
      )}
      {phase === 'failed' && (
        <ResultCard success={false} title="Job botched" stars={0} notes={[failText]} visual={<BriefVisual />} onDone={() => onComplete({ stars: 0, score: 0 })} onRetry={restart} />
      )}
    </GameRoot>
  );
}

/** Workpiece for the current job. */
function renderJob(s: Sim, j: JobKind, t: number, pulse: number, playing: boolean) {
  const vr = s.vr;
  switch (j) {
    case 'level': {
      if (vr?.plumb) {
        const top = postTop(s);
        const a = Math.atan2(top.y - POST.y, top.x - POST.x) * DEG + 90;
        return (
          <G>
            <Rect x={-600} y={POST.y} width={VBW + 1200} height={400} fill="#4E6B32" stroke={OUT} strokeWidth={3} />
            <Rect x={-600} y={POST.y + 8} width={VBW + 1200} height={400} fill="#5E4630" />
            <G transform={`translate(${POST.x},${POST.y}) rotate(${a})`}>
              <Rect x={-13} y={-POST.len} width={26} height={POST.len + 24} rx={2} fill="#A87A4A" stroke={OUT} strokeWidth={3} />
              <Path d={`M-4,${-POST.len + 20} V-10 M5,${-POST.len + 60} V-40`} stroke="#8A6038" strokeWidth={2} />
            </G>
            {/* fence rail stub */}
            <Rect x={40} y={POST.y - 220} width={150} height={16} fill="#A87A4A" stroke={OUT} strokeWidth={2.5} opacity={0.9} />
          </G>
        );
      }
      const a = shelfAngle(s) * DEG;
      return (
        <G>
          {/* bracket */}
          <Path d={`M${SHELF.x - 10},${SHELF.y - 8} V${SHELF.y + 70} M${SHELF.x - 10},${SHELF.y + 6} L${SHELF.x + 50},${SHELF.y + 6}`} stroke={OUT} strokeWidth={9} strokeLinecap="round" fill="none" />
          <Path d={`M${SHELF.x - 10},${SHELF.y - 8} V${SHELF.y + 70} M${SHELF.x - 10},${SHELF.y + 6} L${SHELF.x + 50},${SHELF.y + 6}`} stroke="#5D6B78" strokeWidth={5} strokeLinecap="round" fill="none" />
          <G transform={`translate(${SHELF.x},${SHELF.y}) rotate(${a})`}>
            <Rect x={-14} y={-8} width={SHELF.len + 14} height={16} rx={3} fill="#D9A867" stroke={OUT} strokeWidth={3} />
            <Path d={`M0,0 Q${SHELF.len * 0.3},-3 ${SHELF.len * 0.6},0 T${SHELF.len - 6},0`} stroke="#BF8C4E" strokeWidth={2} fill="none" />
          </G>
          <Circle cx={SHELF.x} cy={SHELF.y} r={5} fill="#5D6B78" stroke={OUT} strokeWidth={2} />
        </G>
      );
    }
    case 'screw': {
      const head = screwHead(s);
      const top = screwHeadTop(s);
      const sc = s.sc;
      const seated = s.phase === 'use' && !!s.using;
      const headRot = s.loose ? 0 : sc.depth * Math.PI * 4;
      return (
        <G>
          {vr?.tight && (
            <G>
              <Rect x={14} y={SCREW.cabinet - 70} width={176} height={70} fill="#3A2F27" stroke={OUT} strokeWidth={3} />
              <Rect x={14} y={SCREW.cabinet - 12} width={176} height={12} fill="#6B5240" stroke={OUT} strokeWidth={3} />
            </G>
          )}
          <WoodBlock x={24} y={SCREW.top} w={152} h={96} />
          {/* hinge leaf */}
          <Rect x={70} y={SCREW.top - 5} width={60} height={5} fill="#C9B26A" stroke={OUT} strokeWidth={1.6} />
          <ScrewSide x={SCREW.x} top={top} len={40} />
          {/* close-up */}
          <G transform={`translate(${SCREW.dial.x},${SCREW.dial.y})`}>
            <Circle r={SCREW.dialR + 6} fill="#12171C" stroke={OUT} strokeWidth={3} />
            <Circle r={SCREW.dialR} fill="#2E3944" />
            <HeadTop r={52} kind={head} damage={sc.damage} rot={headRot} />
            {seated && s.using && <BitTop id={s.using} rot={sc.rot} />}
            <SvgText x={0} y={-SCREW.dialR - 12} fontSize={10} fontFamily={fonts.heavy} fill="#9AA6B2" textAnchor="middle">
              CLOSE-UP
            </SvgText>
          </G>
          {/* line from screw to close-up */}
          <Path d={`M${SCREW.x + 14},${top + 2} L${SCREW.dial.x - SCREW.dialR - 6},${SCREW.dial.y - 20}`} stroke="#9AA6B2" strokeWidth={1.5} strokeDasharray="4 4" opacity={0.6} />
          {seated && playing && s.grab !== 'dial' && <RotArrow c={SCREW.dial} r={SCREW.dialR + 16} cw pulse={pulse} />}
        </G>
      );
    }
    case 'nut': {
      const nt = s.nt;
      const R = nutMM(s) * MM_PX * NUT_S;
      const off = nt.offT;
      return (
        <G>
          <Rect x={60} y={400} width={280} height={290} rx={10} fill="#5D6B78" stroke={OUT} strokeWidth={3} />
          <Rect x={70} y={410} width={260} height={6} rx={3} fill="#FFFFFF" opacity={0.15} />
          {[
            [82, 422],
            [318, 422],
            [82, 668],
            [318, 668],
          ].map(([x, y]) => (
            <Circle key={`${x}-${y}`} cx={x} cy={y} r={6} fill="#8A99A8" stroke={OUT} strokeWidth={2} />
          ))}
          {vr?.seized && <Circle cx={NUT.x} cy={NUT.y} r={R + 14} fill="#8A4A22" opacity={0.55} />}
          <Circle cx={NUT.x} cy={NUT.y} r={R * 0.55} fill="#9AA8B6" stroke={OUT} strokeWidth={2} />
          <G opacity={1 - off} transform={`translate(${NUT.x},${NUT.y - off * 30}) scale(${1 + off * 0.5})`}>
            <G transform={`rotate(${nt.nutAng * DEG})`}>
              <Polygon points={hexPoints(R, Math.PI / 6)} fill={vr?.seized ? '#A0643A' : '#C9D2DA'} stroke={OUT} strokeWidth={2.6} strokeLinejoin="round" />
              {nt.rounded > 0 && <Polygon points={hexPoints(R - 1.5, Math.PI / 6)} fill="none" stroke="#E8F0F8" strokeWidth={3} strokeDasharray="3 7" />}
              <Circle r={R * 0.5} fill="#9AA8B6" stroke={OUT} strokeWidth={1.6} />
              <Line x1={-R * 0.6} y1={-R * 0.3} x2={-R * 0.2} y2={-R * 0.75} stroke="#FFFFFF" strokeWidth={2} opacity={0.5} />
            </G>
          </G>
          {vr?.tight && (
            <G>
              {[NUT.x - 128, NUT.x + 128].map((x) => (
                <G key={x}>
                  <Rect x={x - 11} y={JOB_TOP + 4} width={22} height={150} fill="#C77B3A" stroke={OUT} strokeWidth={3} />
                  <Rect x={x - 14} y={JOB_TOP + 140} width={28} height={16} rx={3} fill="#A86330" stroke={OUT} strokeWidth={2.5} />
                </G>
              ))}
            </G>
          )}
        </G>
      );
    }
    case 'nail': {
      const len = nailLen(s);
      return (
        <G>
          <Rect x={-600} y={NAIL.board + 60} width={VBW + 1200} height={400} fill="#4A3321" />
          <WoodBlock x={30} y={NAIL.board} w={340} h={64} />
          <NailArt x={NAIL.x} top={nailTop(s)} len={len} bent={s.nl.bent} bendDir={s.nl.bendDir} />
        </G>
      );
    }
    case 'pilot':
    case 'drive': {
      const pl = s.pl;
      const [lo, hi] = pilotBand(s);
      const holeD = j === 'pilot' ? Math.max(0, pl.max, pl.depth) : 44;
      return (
        <G>
          <Rect x={-600} y={BOARD.bottom + 40} width={VBW + 1200} height={400} fill="#4A3321" />
          <WoodBlock x={30} y={BOARD.top} w={340} h={BOARD.bottom - BOARD.top} oak={vr?.hardwood} />
          {holeD > 0 && <Rect x={NAIL.x - 3.5} y={BOARD.top} width={7} height={holeD} fill="#2A1A10" />}
          {j === 'pilot' && (
            <G>
              {/* pencil V on the mark */}
              <Path d={`M${NAIL.x - 7},${BOARD.top - 9} L${NAIL.x},${BOARD.top - 1} L${NAIL.x + 7},${BOARD.top - 9}`} stroke="#1A1F25" strokeWidth={2.4} fill="none" />
              {/* depth band, drawn on the board edge */}
              <Rect x={NAIL.x + 10} y={BOARD.top + lo} width={12} height={hi - lo} rx={2} fill="#3A9EE8" stroke={OUT} strokeWidth={1.5} />
              <Path d={`M${NAIL.x + 6},${BOARD.top + lo} H${NAIL.x + 26} M${NAIL.x + 6},${BOARD.top + hi} H${NAIL.x + 26}`} stroke={OUT} strokeWidth={1.5} />
              <SvgText x={NAIL.x + 30} y={BOARD.top + (lo + hi) / 2 + 4} fontSize={10} fontFamily={fonts.heavy} fill="#12171C">
                DEPTH
              </SvgText>
              {s.grab === 'drill' && pl.depth > 0 &&
                [0, 1, 2, 3].map((k) => (
                  <Circle key={k} cx={NAIL.x + Math.sin(t * 13 + k * 2) * (10 + k * 5)} cy={BOARD.top - 3 - ((t * 60 + k * 9) % 16)} r={2} fill={vr?.hardwood ? '#C69565' : '#F2D29A'} />
                ))}
            </G>
          )}
          {j === 'drive' && <ScrewSide x={NAIL.x} top={driveHeadTop(s)} len={screwLen(s)} spin={driveRunning(s) ? t * 6 : 0} />}
          {j === 'drive' && s.using === 'driver' && s.phase !== 'pick' && <ClutchDial s={s} pulse={pulse} />}
        </G>
      );
    }
  }
}

/** Grab cues for the tool in use. */
function renderUseOverlay(s: Sim, j: JobKind, pulse: number) {
  if (s.phase !== 'use') return null;
  switch (j) {
    case 'level': {
      if (s.grab === 'shelf') return null;
      const h = s.vr?.plumb ? postTop(s) : shelfEnd(s);
      const vert = !s.vr?.plumb;
      return (
        <G>
          <Circle cx={h.x} cy={h.y} r={16 + pulse * 5} fill="rgba(255,255,255,0.12)" stroke="#FFFFFF" strokeWidth={2.5} strokeDasharray="4 4" />
          {vert ? (
            <Path d={`M${h.x},${h.y - 26} l-6,8 m6,-8 l6,8 M${h.x},${h.y + 26} l-6,-8 m6,8 l6,-8`} stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" />
          ) : (
            <Path d={`M${h.x - 26},${h.y} l8,-6 m-8,6 l8,6 M${h.x + 26},${h.y} l-8,-6 m8,6 l-8,6`} stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" />
          )}
        </G>
      );
    }
    case 'nut': {
      const out: ReactNode[] = [];
      if (s.vr?.tight) {
        const lv = ratchetLever(s);
        if (s.nt.lever === 'tighten') out.push(<Circle key="lv" cx={lv.x} cy={lv.y} r={13 + pulse * 4} fill="none" stroke="#FFFFFF" strokeWidth={2.5} strokeDasharray="3 3" />);
      }
      if (s.grab !== 'wrench' && s.nt.offT === 0) {
        const end = toWorld({ x: 0, y: -110 }, { x: NUT.x, y: NUT.y, a: s.nt.ang, s: NUT_S });
        out.push(<Circle key="h" cx={end.x} cy={end.y} r={14 + pulse * 5} fill="rgba(255,255,255,0.12)" stroke="#FFFFFF" strokeWidth={2.5} strokeDasharray="4 4" />);
        if (!s.vr?.tight) out.push(<RotArrow key="arr" c={NUT} r={190} cw={false} pulse={pulse} />);
        else out.push(<RotArrow key="arr" c={NUT} r={190} cw={false} pulse={pulse} span={RATCHET_LIMIT * 1.6} />);
      }
      return <G>{out}</G>;
    }
    case 'nail':
    case 'pilot': {
      if (s.grab) return null;
      const id = s.using;
      if (!id) return null;
      const c = toolCenter(s, id);
      return (
        <G>
          <Circle cx={c.x} cy={c.y} r={22 + pulse * 6} fill="rgba(255,255,255,0.1)" stroke="#FFFFFF" strokeWidth={2.5} strokeDasharray="4 4" />
          <SvgText x={c.x} y={c.y + 46} fontSize={11} fontFamily={fonts.heavy} fill="#FFFFFF" textAnchor="middle">
            {j === 'nail' ? 'GRAB' : 'GRAB & PUSH'}
          </SvgText>
        </G>
      );
    }
    case 'drive': {
      if (s.grab === 'trigger') return null;
      const id = s.using;
      if (!id) return null;
      const c = gripPoint(s, id);
      return (
        <G>
          <Circle cx={c.x} cy={c.y} r={18 + pulse * 5} fill="rgba(255,255,255,0.1)" stroke="#FFFFFF" strokeWidth={2.5} strokeDasharray="4 4" />
          <SvgText x={c.x + 30} y={c.y + 4} fontSize={11} fontFamily={fonts.heavy} fill="#FFFFFF">
            HOLD
          </SvgText>
        </G>
      );
    }
  }
  return null;
}

function RotArrow({ c, r, cw, pulse, span = 1.4 }: { c: Pt; r: number; cw: boolean; pulse: number; span?: number }) {
  // arc over the top, arrowhead in the turning direction
  const a0 = -Math.PI / 2 - span / 2;
  const a1 = -Math.PI / 2 + span / 2;
  const p0 = { x: c.x + Math.cos(a0) * r, y: c.y + Math.sin(a0) * r };
  const p1 = { x: c.x + Math.cos(a1) * r, y: c.y + Math.sin(a1) * r };
  const tip = cw ? p1 : p0;
  const ta = cw ? a1 + Math.PI / 2 : a0 - Math.PI / 2;
  const back = { x: tip.x - Math.cos(ta) * 12, y: tip.y - Math.sin(ta) * 12 };
  const nx = -Math.sin(ta) * 7;
  const ny = Math.cos(ta) * 7;
  return (
    <G opacity={0.55 + pulse * 0.4}>
      <Path d={`M${p0.x},${p0.y} A${r},${r} 0 0 1 ${p1.x},${p1.y}`} stroke="#FFFFFF" strokeWidth={4} fill="none" strokeLinecap="round" />
      <Polygon points={`${tip.x + Math.cos(ta) * 4},${tip.y + Math.sin(ta) * 4} ${back.x + nx},${back.y + ny} ${back.x - nx},${back.y - ny}`} fill="#FFFFFF" />
    </G>
  );
}

/** Top view of the bit + handle sitting in the head close-up. */
function BitTop({ id, rot }: { id: ToolId; rot: number }) {
  const col = id === 'ph1' ? '#5FAE3A' : id === 'flat' ? '#F2C230' : id === 't25' ? '#3A8EE0' : '#D9443A';
  const deg = rot * DEG;
  return (
    <G transform={`rotate(${deg})`}>
      {id === 'flat' ? (
        <Rect x={-26} y={-3.5} width={52} height={7} fill="#DCE3EA" stroke={OUT} strokeWidth={1.6} />
      ) : id === 't25' ? (
        <Path d={starPath(22)} fill="#DCE3EA" stroke={OUT} strokeWidth={1.6} />
      ) : (
        <G>
          <Rect x={id === 'ph1' ? -14 : -27} y={id === 'ph1' ? -3 : -5} width={id === 'ph1' ? 28 : 54} height={id === 'ph1' ? 6 : 10} fill="#DCE3EA" stroke={OUT} strokeWidth={1.6} />
          <Rect x={id === 'ph1' ? -3 : -5} y={id === 'ph1' ? -14 : -27} width={id === 'ph1' ? 6 : 10} height={id === 'ph1' ? 28 : 54} fill="#DCE3EA" stroke={OUT} strokeWidth={1.6} />
        </G>
      )}
      {/* handle rim seen from above */}
      <Path d="M70,0 A70,70 0 1 0 -70,0 A70,70 0 1 0 70,0 Z M58,0 A58,58 0 1 1 -58,0 A58,58 0 1 1 58,0 Z" fill={col} fillRule="evenodd" stroke={OUT} strokeWidth={2.4} opacity={0.92} />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((k) => {
        const a = (k * Math.PI) / 4;
        return <Line key={k} x1={Math.cos(a) * 59} y1={Math.sin(a) * 59} x2={Math.cos(a) * 69} y2={Math.sin(a) * 69} stroke={OUT} strokeWidth={2} opacity={0.6} />;
      })}
      <Circle cx={64} cy={0} r={4} fill="#FFFFFF" opacity={0.8} />
    </G>
  );
}

function ClutchDial({ s, pulse }: { s: Sim; pulse: number }) {
  const c = s.dr.clutch;
  const step = CLUTCH_STEP;
  const nums = [];
  const turn = s.grab === 'clutch' ? s.dr.acc : 0;
  for (let n = 1; n <= CLUTCH.max; n++) {
    const a = -Math.PI / 2 - (n - c) * step + turn;
    if (Math.abs(n - c) > 3) continue;
    nums.push(
      <SvgText key={n} x={Math.cos(a) * (CLUTCH.r - 10)} y={Math.sin(a) * (CLUTCH.r - 10) + 4} fontSize={n === c ? 13 : 10} fontFamily={fonts.black} fill={n === c ? '#FFC93C' : '#9AA6B2'} textAnchor="middle">
        {n}
      </SvgText>,
    );
  }
  const idle = s.grab !== 'clutch' && s.phase === 'use';
  return (
    <G transform={`translate(${CLUTCH.x},${CLUTCH.y})`}>
      <Circle r={CLUTCH.r + 4} fill="#12171C" stroke={OUT} strokeWidth={3} />
      <Circle r={CLUTCH.r} fill="#3A3F48" stroke={idle ? `rgba(255,255,255,${0.3 + pulse * 0.5})` : '#FFC93C'} strokeWidth={3} />
      {nums}
      <Polygon points={`0,${-CLUTCH.r - 2} -6,${-CLUTCH.r - 12} 6,${-CLUTCH.r - 12}`} fill="#FFC93C" stroke={OUT} strokeWidth={1.5} />
      <SvgText x={0} y={10} fontSize={24} fontFamily={fonts.brand} fill="#FFFFFF" textAnchor="middle">
        {c}
      </SvgText>
      <SvgText x={0} y={CLUTCH.r + 18} fontSize={10} fontFamily={fonts.heavy} fill="#9AA6B2" textAnchor="middle">
        CLUTCH
      </SvgText>
    </G>
  );
}

function BriefVisual() {
  return (
    <Svg width={300} height={170} viewBox="0 0 300 170">
      <Rect width={300} height={170} fill="#B98A55" />
      {Array.from({ length: 14 }, (_, i) =>
        Array.from({ length: 8 }, (__, k) => <Circle key={`${i}-${k}`} cx={10 + i * 21} cy={10 + k * 21} r={2.4} fill="#7A5530" />),
      )}
      <G transform="translate(80,26) scale(0.85)">
        <LevelArt bubble={0} />
      </G>
      <G transform="translate(28,150) scale(0.95)">
        <ToolArt id="ph2" />
      </G>
      <G transform="translate(62,150) scale(0.95)">
        <ToolArt id="t25" />
      </G>
      <G transform="translate(112,142) scale(0.85)">
        <ToolArt id="w13" />
      </G>
      <G transform="translate(190,40) rotate(90) scale(0.85)">
        <ToolArt id="hammer" />
      </G>
      <G transform="translate(250,160) scale(0.8)">
        <ToolArt id="driver" />
      </G>
    </Svg>
  );
}

const styles = StyleSheet.create({
  scene: { flex: 1, minHeight: 0, width: '100%', position: 'relative' },
  toastWrap: { position: 'absolute', left: 0, right: 0, height: 60 },
  right: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  timer: { fontFamily: fonts.brand, fontSize: 18, color: colors.text, minWidth: 44, textAlign: 'right' },
  reset: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.surfaceHi, borderWidth: 2, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  resetText: { fontFamily: fonts.black, fontSize: 22, color: colors.text, marginTop: -2 },
});
