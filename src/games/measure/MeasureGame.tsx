import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, Line, Path, Polygon, Rect, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import { fx, play, preloadSfx, stopLoops } from '@/src/audio/sfx';
import { BriefCard, GameRoot, HintBar, ResultCard, Toast, useToast } from '../shared/GameShell';
import { useGameLoop, useSceneDrag, type Pt } from '../shared/scene';
import { findVariant } from '../variants';
import type { GameResult } from '../types';
import { measureVariants } from './variants';
import { measureInfo } from './info';
import {
  BENCH,
  BENCH_DK,
  GRAPHITE,
  HandSaw,
  MeasureBriefArt,
  OUT,
  Pencil,
  SpeedSquare,
  TAPE,
  TAPE_DK,
  TapeCase,
  TapeTicks,
  ToleranceGauge,
} from './art';
import {
  CU_Y,
  CX,
  FE,
  K,
  NE,
  NSAMP,
  OBY0,
  OBY1,
  OV_H,
  PARK,
  RE,
  SAW_ICON,
  SQ_ICON,
  TPL_Y0,
  TPL_Y1,
  TRAY_Y,
  VBH,
  VBW,
  boardEnd,
  bx,
  casePos,
  cfgOf,
  down,
  fmtDev,
  fmtLen,
  freshSt,
  hookedCase,
  maxT,
  move,
  nextGrab,
  ov,
  ovs,
  pieceEnd,
  sawInTray,
  sqEdgeX,
  sqInTray,
  sqTilt,
  stars as starsOf,
  tick,
  tplLen,
  up,
  type Cut,
  type St,
  type Stage,
} from './sim';

type Props = { variant?: string; title: string; instruction: string; onComplete: (r: GameResult) => void };

const TITLE: Record<Stage, string> = {
  hook: 'Hook on',
  pull: 'Pull it out',
  mark: 'Mark a V',
  check: 'Measure twice',
  square: 'Square a line',
  xmark: 'X the waste',
  saw: 'Cut',
  verify: 'Check the size',
  won: 'Cut to size',
};

function hintOf(s: St): string {
  const c = s.c;
  const tpl = c.template;
  switch (s.stage) {
    case 'hook':
      return tpl ? 'Butt it against the stop' : 'Hook the tape on the end';
    case 'pull':
      return `Pull it past ${fmtLen(c, maxT(s))}`;
    case 'mark': {
      if (tpl) return 'V right at its end';
      const i = c.targets.findIndex((t) => !s.vmarks.some((m) => m.target === t && !m.void));
      if (i > 0 && c.kerf && c.targets.length > 1) return `V #${i + 1}: add the kerf`;
      return `V at ${fmtLen(c, c.targets[Math.max(0, i)])}`;
    }
    case 'check':
      if (s.checkPhase === 'retract') return tpl ? 'Slide it off, then back' : 'Measure twice: let it in';
      if (s.checkPhase === 'pull') return tpl ? 'Butt it to the stop again' : 'Pull it out again';
      if (s.checkPhase === 'roll') return 'Roll the tape in';
      if (s.vmarks.some((m) => m.void && !s.vmarks.some((o) => o.target === m.target && !o.void))) return "V's off. Mark it again";
      return tpl ? 'Check the V at its end' : 'Read it again at the V';
    case 'square':
      if (sqInTray(s)) return 'Grab the square';
      if (s.sq.gap > 0) return 'Push it flush to the edge';
      return 'Pencil along its edge';
    case 'xmark':
      return 'X the waste side';
    case 'saw':
      return sawInTray(s) ? 'Grab the saw' : 'Saw on the waste side';
    case 'verify':
      if (s.verifyT >= 0) return c.targets.length > 1 ? 'Both pieces measured' : s.reading !== null ? `Reads ${fmtLen(c, s.reading, true)}` : 'Measured';
      return tpl ? 'Compare with the old one' : 'Measure the piece';
    default:
      return '';
  }
}

const ySamp = (j: number) => NE - ((NE - FE) * j) / (NSAMP - 1);

export function MeasureGame({ variant, title, onComplete }: Props) {
  const vr = findVariant(measureVariants, variant);
  const cfg = useRef(cfgOf(vr)).current;
  const sim = useRef<St>(freshSt(cfg));
  const [phase, setPhase] = useState<'brief' | 'play' | 'won' | 'failed'>('brief');
  const [failText, setFailText] = useState('');
  const [timeLeft, setTimeLeft] = useState(cfg.timeLimit);
  const clock = useRef(cfg.timeLimit);
  const { toast, show } = useToast();
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const toastCd = useRef(0);

  useEffect(() => {
    preloadSfx(['pickup', 'drop', 'step', 'wrong', 'correct', 'clunk', 'tap', 'ratchet', 'creak', 'snap', 'thud', 'beep', 'win', 'fail']);
    return () => stopLoops();
  }, []);

  const fail = (text: string) => {
    if (phaseRef.current !== 'play') return;
    sim.current.held = null;
    phaseRef.current = 'failed';
    setFailText(text);
    setPhase('failed');
  };

  const drain = () => {
    const s = sim.current;
    const evs = s.ev.splice(0);
    for (const e of evs) {
      if (e.type === 'sfx') play(e.name, e.vol);
      else if (e.type === 'mistake') {
        if (cfg.maxMistakes !== undefined && s.mistakes > cfg.maxMistakes) {
          fail(cfg.maxMistakes === 0 ? `${e.text}. Last board: no second chances` : 'Too many mistakes');
          return;
        }
        fx.bad();
        toastCd.current = 1.6;
        show(e.text, 'bad', 1900);
      } else if (e.type === 'info') {
        if (toastCd.current > 0) continue;
        toastCd.current = 1.4;
        show(e.text, 'info');
      } else if (e.type === 'good') {
        toastCd.current = 1.0;
        show(e.text, 'good', 1300);
      } else if (e.type === 'fail') {
        fail(e.text);
        return;
      } else if (e.type === 'advance') {
        if (e.stage === 'won') {
          phaseRef.current = 'won';
          setPhase('won');
          return;
        }
        fx.step();
      }
    }
  };

  const { bind, size, fit } = useSceneDrag(
    VBW,
    VBH,
    {
      onDown: (p: Pt) => {
        const ok = down(sim.current, p);
        drain();
        return ok;
      },
      onMove: (p: Pt) => {
        move(sim.current, p);
        drain();
      },
      onUp: () => {
        up(sim.current);
        drain();
      },
      info: (p: Pt) => measureInfo(sim.current, p),
    },
    phase === 'play',
  );

  useGameLoop((dt) => {
    toastCd.current = Math.max(0, toastCd.current - dt);
    if (phaseRef.current === 'brief') return;
    tick(sim.current, dt);
    drain();
    if (cfg.timeLimit && phaseRef.current === 'play') {
      const before = Math.ceil(clock.current);
      clock.current = Math.max(0, clock.current - dt);
      const now = Math.ceil(clock.current);
      if (now !== before) {
        setTimeLeft(now);
        if (now <= 5 && now > 0) play('beep', 0.4);
      }
      if (clock.current <= 0) fail('Out of time. The job ran over');
    }
  }, phase !== 'brief');

  const restart = () => {
    sim.current = freshSt(cfg);
    clock.current = cfg.timeLimit;
    setTimeLeft(cfg.timeLimit);
    phaseRef.current = 'play';
    setPhase('play');
  };

  const s = sim.current;
  if (__DEV__) {
    (globalThis as { __forgeMeasure?: unknown }).__forgeMeasure = {
      st: s,
      geo: { VBW, VBH, K, CX, FE, NE, RE, CU_Y, OV_H, TRAY_Y, SQ_ICON, SAW_ICON, PARK, OBY0 },
      bx: (b: number) => bx(s, b),
      ov: (b: number) => ov(s, b),
      casePos: () => casePos(s),
      hookedCase: () => hookedCase(s),
      sqEdgeX: (y: number) => sqEdgeX(s, y),
      pieceEnd: () => pieceEnd(s),
      phase: phaseRef.current,
    };
  }

  const t = Date.now() / 1000;
  const pulse = 0.5 + 0.5 * Math.sin(t * 5);
  const guides = !cfg.noGuides && phase === 'play';
  const stageIdx = Math.max(0, s.stages.indexOf(s.stage === 'won' ? 'verify' : s.stage));
  const st = starsOf(s);

  /* ── close-up visible range */
  const visL = fit.s ? -fit.ox / fit.s : 0;
  const visR = fit.s ? (size.w - fit.ox) / fit.s : VBW;
  const lo = s.vx + (visL - CX) / K - 4;
  const hi = s.vx + (visR - CX) / K + 4;
  const X = (b: number) => bx(s, b);
  const end = boardEnd(s);
  const tpl = cfg.template;

  /* ── board pieces (split by finished cuts) */
  const done = s.cuts.filter((c) => c.done).sort((a, b) => a.lineB - b.lineB);
  const edgeOf = (c: Cut, side: -1 | 1) => c.samples.map((v) => (v ?? c.lineB) + (side * cfg.kerf) / 2);
  type Bound = number | number[];
  const bounds: Bound[] = [0];
  for (const c of done) {
    bounds.push(edgeOf(c, -1));
    bounds.push(edgeOf(c, 1));
  }
  bounds.push(end);
  const pieces: { left: Bound; right: Bound; off: boolean }[] = [];
  for (let i = 0; i < bounds.length; i += 2) pieces.push({ left: bounds[i], right: bounds[i + 1], off: false });
  if (s.offT >= 0 && pieces.length > 1) pieces[pieces.length - 1].off = true;
  const bAt = (bd: Bound, j: number) => (typeof bd === 'number' ? bd : bd[j]);
  const piecePoly = (pc: { left: Bound; right: Bound }) => {
    const pts: string[] = [];
    for (let j = 0; j < NSAMP; j++) pts.push(`${X(bAt(pc.right, j)).toFixed(1)},${ySamp(j).toFixed(1)}`);
    for (let j = NSAMP - 1; j >= 0; j--) pts.push(`${X(bAt(pc.left, j)).toFixed(1)},${ySamp(j).toFixed(1)}`);
    return pts.join(' ');
  };
  const minB = (bd: Bound) => (typeof bd === 'number' ? bd : Math.min(...bd));
  const maxB = (bd: Bound) => (typeof bd === 'number' ? bd : Math.max(...bd));

  const grain = (l: number, r: number) => {
    const a = Math.max(l + 1, lo);
    const b2 = Math.min(r - 1, hi);
    if (b2 - a < 2) return '';
    let d = '';
    for (let k = 0; k < 9; k++) {
      const y0 = FE + 22 + k * 34;
      for (let b = a, i = 0; b <= b2; b = Math.min(b2, b + 3) + (b === b2 ? 1 : 0), i++) {
        const y = y0 + 5 * Math.sin(b * 0.045 + k * 1.7) + 2 * Math.sin(b * 0.13 + k);
        d += `${i ? 'L' : 'M'}${X(b).toFixed(1)},${y.toFixed(1)}`;
      }
    }
    return d;
  };

  /* ── pencil strokes */
  const strokePath = (pts: { b: number; y: number }[]) => pts.map((q, i) => `${i ? 'L' : 'M'}${X(q.b).toFixed(1)},${q.y.toFixed(1)}`).join('');

  /* ── in-progress kerf */
  const activeCut = s.active >= 0 ? s.cuts[s.active] : null;
  const kerfPoly = (c: Cut) => {
    const n = c.samples.findIndex((v) => v === null);
    const m = n < 0 ? NSAMP : n;
    if (m < 1) return null;
    const pts: string[] = [];
    for (let j = 0; j < m; j++) pts.push(`${X((c.samples[j] as number) + cfg.kerf / 2).toFixed(1)},${ySamp(j).toFixed(1)}`);
    const tipY = ySamp(0) - (NE - FE) * c.p;
    const lastB = c.samples[m - 1] as number;
    pts.push(`${X(lastB).toFixed(1)},${(tipY - 3).toFixed(1)}`);
    for (let j = m - 1; j >= 0; j--) pts.push(`${X((c.samples[j] as number) - cfg.kerf / 2).toFixed(1)},${ySamp(j).toFixed(1)}`);
    return pts.join(' ');
  };

  /* ── offcut motion */
  const ot = Math.max(0, s.offT);
  const offDx = ot * 60 * K * 0.25 + ot * ot * 30;
  const offDy = ot > 0.4 ? (ot - 0.4) * (ot - 0.4) * 900 : 0;
  const offOpacity = ot < 0.7 ? 1 : Math.max(0, 1 - (ot - 0.7) / 0.3);

  /* ── tape in the close-up */
  const tapeOn = !tpl && s.hooked;
  const tapeLo = Math.max(s.z, lo);
  const tapeHi = Math.min(s.m, hi);

  /* ── overview helpers */
  const OVX = (b: number) => ov(s, b);
  const cp = casePos(s);
  const lensW = ((visR - visL) / K) * ovs(s);
  const ng = guides ? nextGrab(s) : null;
  const cutList = tpl
    ? 'COPY THE OLD SHELF'
    : cfg.targets.length > 1
      ? `CUT ${cfg.targets.length} × ${fmtLen(cfg, cfg.targets[0])} · KERF ${cfg.kerf} mm`
      : `CUT ${fmtLen(cfg, cfg.targets[0])}`;

  const tiltDeg = s.sq.on ? sqTilt(s) : 0;
  const sqScale = 0.35 + 0.65 * s.sq.grow;
  const sawScale = 0.4 + 0.6 * s.saw.grow;

  const result = s.pieces;
  const worst = result ? result.reduce((w, p) => (Math.abs(p.len - p.target) > Math.abs(w.len - w.target) ? p : w), result[0]) : null;

  const scene: ReactNode = (
    <Svg width={size.w} height={size.h} viewBox={`0 0 ${VBW} ${VBH}`}>
      <Defs>
        <ClipPath id="msr-cu">
          <Rect x={-400} y={CU_Y} width={VBW + 800} height={VBH - CU_Y + 400} />
        </ClipPath>
        <ClipPath id="msr-ov">
          <Rect x={-400} y={-400} width={VBW + 800} height={OV_H + 400} />
        </ClipPath>
      </Defs>
      {/* backdrop (oversized so letterboxing never shows) */}
      <Rect x={-600} y={-600} width={VBW + 1200} height={VBH + 1200} fill={BENCH} />

      {/* ═════════ CLOSE-UP ═════════ */}
      <G clipPath="url(#msr-cu)">
        <Rect x={-600} y={CU_Y} width={VBW + 1200} height={VBH + 600} fill={BENCH} />
        {/* bench seams move with the view so scrubbing reads as motion */}
        {Array.from({ length: Math.ceil((hi - lo) / 60) + 1 }, (_, i) => {
          const b = Math.floor(lo / 60) * 60 + i * 60;
          return <Line key={i} x1={X(b)} y1={CU_Y} x2={X(b)} y2={VBH} stroke={BENCH_DK} strokeWidth={3} />;
        })}
        {tpl && <Rect x={X(0) - 34} y={FE - 50} width={34} height={NE - FE + 50} fill="#5A6470" stroke={OUT} strokeWidth={3} />}

        {/* board pieces */}
        {pieces.map((pc, i) => {
          const g = grain(maxB(pc.left), minB(pc.right));
          const body = (
            <G key={i}>
              <Polygon points={piecePoly(pc)} fill={cfg.wood[0]} stroke={OUT} strokeWidth={3} strokeLinejoin="round" />
              {!!g && <Path d={g} stroke={cfg.wood[1]} strokeWidth={2} fill="none" opacity={0.7} />}
            </G>
          );
          if (!pc.off) return body;
          return (
            <G key={i} transform={`translate(${offDx},${offDy}) rotate(${ot * 6},${X(maxB(pc.left))},${NE})`} opacity={offOpacity}>
              {body}
            </G>
          );
        })}
        {/* knots in the wood */}
        {[180, 455, 690, 905].filter((b) => b > lo && b < hi && b < end && !(s.offT >= 0 && b > pieceEnd(s))).map((b) => (
          <G key={b}>
            <Circle cx={X(b)} cy={FE + 70 + (b % 3) * 70} r={9} fill={cfg.wood[1]} opacity={0.8} />
            <Circle cx={X(b)} cy={FE + 70 + (b % 3) * 70} r={4} fill={OUT} opacity={0.35} />
          </G>
        ))}

        {/* in-progress kerf + sawdust */}
        {activeCut && kerfPoly(activeCut) && (
          <G>
            <Polygon points={kerfPoly(activeCut)!} fill={BENCH_DK} />
            {Array.from({ length: Math.round(activeCut.p * 14) }, (_, i) => (
              <Circle key={i} cx={X(activeCut.lineB) + 10 + ((i * 37) % 34)} cy={NE + 6 + ((i * 23) % 14)} r={2.2} fill="#F3D9A8" />
            ))}
          </G>
        )}

        {/* pencil work (moves with the off-cut if it's on it) */}
        {s.strokes.map((stk, i) => {
          if (stk.pts.length < 2) return null;
          const onOff = s.offT >= 0 && stk.pts[0].b > pieceEnd(s) + cfg.kerf;
          const d = strokePath(stk.pts);
          const col = stk.bad ? '#B8322F' : GRAPHITE;
          const el = <Path key={i} d={d} stroke={col} strokeWidth={stk.kind === 'line' ? 2.2 : 2.6} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={stk.bad ? 0.75 : 0.95} />;
          return onOff ? (
            <G key={i} transform={`translate(${offDx},${offDy}) rotate(${ot * 6},${X(pieceEnd(s))},${NE})`} opacity={offOpacity}>
              {el}
            </G>
          ) : (
            el
          );
        })}
        {/* voided Vs get a strike */}
        {s.vmarks
          .filter((m) => m.void)
          .map((m, i) => (
            <Path key={i} d={`M${X(m.b) - 12},${RE + 8} l24,22 M${X(m.b) + 12},${RE + 8} l-24,22`} stroke="#B8322F" strokeWidth={2} opacity={0.8} />
          ))}

        {/* old shelf to copy (lies beside the board) */}
        {tpl && (
          <G>
            <Rect x={X(s.m)} y={FE - 44} width={tplLen(s) * K} height={42} fill="#EDE6D6" stroke={OUT} strokeWidth={3} />
            <Path d={`M${X(s.m) + 4},${FE - 30} H${X(s.m + tplLen(s)) - 4}`} stroke="#CFC6B2" strokeWidth={2} />
            <SvgText x={Math.max(X(s.m) + 40, Math.min(X(s.m + tplLen(s)) - 40, CX))} y={FE - 16} fontSize={11} fontFamily={fonts.heavy} fill="#8C8370" textAnchor="middle">
              OLD SHELF
            </SvgText>
          </G>
        )}

        {/* tape blade */}
        {tapeOn && tapeHi > tapeLo && (
          <G>
            <Rect x={X(tapeLo)} y={FE - 2} width={(tapeHi - tapeLo) * K} height={RE - FE + 2} fill={TAPE} />
            <TapeTicks c={cfg} z={s.z} lo={tapeLo} hi={tapeHi} X={X} />
            <Line x1={X(tapeLo)} y1={RE} x2={X(tapeHi)} y2={RE} stroke={OUT} strokeWidth={2.5} />
            <Line x1={X(tapeLo)} y1={FE - 2} x2={X(tapeHi)} y2={FE - 2} stroke={TAPE_DK} strokeWidth={2} />
          </G>
        )}
        {/* tape case */}
        {tapeOn && X(s.m) < visR + 10 && X(s.m) + 340 > visL && (
          <G>
            <Rect x={X(s.m)} y={FE - 40} width={330} height={RE - FE + 86} rx={34} fill={TAPE} stroke={OUT} strokeWidth={3} />
            <Rect x={X(s.m) - 3} y={FE - 6} width={16} height={RE - FE + 12} rx={4} fill={TAPE_DK} stroke={OUT} strokeWidth={2.5} />
            <Circle cx={X(s.m) + 150} cy={(FE + RE) / 2 + 3} r={58} fill="#2B3035" stroke={OUT} strokeWidth={3} />
            <Rect x={X(s.m) + 40} y={FE - 52} width={40} height={16} rx={5} fill={colors.red} stroke={OUT} strokeWidth={2.5} />
          </G>
        )}
        {/* hook on the board end */}
        {!tpl && s.hooked && s.z - 6 < hi && (
          <G>
            {s.z > 0.3 && <Polygon points={`${X(0)},${RE - 6} ${X(s.z) + 2},${RE - 4} ${X(0)},${RE + 4}`} fill="#C99A5C" stroke={OUT} strokeWidth={1.5} />}
            <Rect x={X(s.z) - 7} y={FE - 6} width={9} height={RE - FE + 10} rx={2} fill="#8A97A4" stroke={OUT} strokeWidth={2} />
          </G>
        )}

        {/* speed square (translucent, keep side) */}
        {s.sq.on && (
          <G transform={`translate(${X(s.sq.b)},${NE + s.sq.gap}) rotate(${tiltDeg}) scale(${sqScale})`}>
            <SpeedSquare units={cfg.units} />
          </G>
        )}
        {s.sq.on && guides && s.stage === 'square' && (
          <G>
            {s.sq.gap > 0 ? (
              <Path d={`M${X(s.sq.b) - 40},${Math.min(VBH - 6, NE + s.sq.gap + 52)} v-22 m-8,8 l8,-8 l8,8`} stroke="#FFFFFF" strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={0.6 + pulse * 0.4} />
            ) : (
              <G>
                <Rect x={X(s.sq.b) - 92} y={NE + 30} width={52} height={18} rx={9} fill={colors.green} stroke={OUT} strokeWidth={2} />
                <SvgText x={X(s.sq.b) - 66} y={NE + 43} fontSize={10} fontFamily={fonts.heavy} fill={OUT} textAnchor="middle">
                  FLUSH
                </SvgText>
              </G>
            )}
          </G>
        )}

        {/* saw */}
        {s.saw.on && (
          <G transform={`translate(${X(s.saw.b)},${s.saw.hy}) scale(${sawScale})`}>
            <HandSaw kerfPx={cfg.kerf * K} phase={s.saw.hy} />
          </G>
        )}

        {/* pencil in hand */}
        {s.held?.kind === 'pencil' && s.cur && s.cur.pts.length > 0 && (
          <G transform={`translate(${X(s.cur.pts[s.cur.pts.length - 1].b)},${s.cur.pts[s.cur.pts.length - 1].y})`}>
            <Pencil />
          </G>
        )}

        {/* tray */}
        {sqInTray(s) && (
          <G transform={`translate(${SQ_ICON.x},${SQ_ICON.y})`}>
            <Polygon points="16,18 16,-22 -24,18" fill="#FF7A1A" stroke={OUT} strokeWidth={2.5} />
            <Rect x={-24} y={18} width={40} height={6} fill="#E0600C" stroke={OUT} strokeWidth={2} />
          </G>
        )}
        {sawInTray(s) && s.offT < 0 && (
          <G transform={`translate(${SAW_ICON.x + 40},${SAW_ICON.y}) rotate(-90) scale(0.55)`}>
            <HandSaw kerfPx={14} phase={0} len={170} />
          </G>
        )}

        {/* dim garage */}
        {cfg.dark && (
          <G pointerEvents="none">
            <Path
              d={`M-600,${CU_Y} H${VBW + 600} V${NE + 44} H-600 Z M${s.light.x - 74},${s.light.y} a74,74 0 1,0 148,0 a74,74 0 1,0 -148,0 Z`}
              fill="#05070A"
              fillRule="evenodd"
              opacity={0.985}
            />
            <Circle cx={s.light.x} cy={s.light.y} r={74} fill="none" stroke="#05070A" strokeWidth={26} opacity={0.5} />
          </G>
        )}

        {/* final reading */}
        {s.stage !== 'won' && s.verifyT >= 0 && worst && (
          <ToleranceGauge x={70} y={CU_Y + 26} w={220} tol={cfg.tol} dev={worst.len - worst.target} label={`${fmtLen(cfg, worst.len, true)} · ${fmtDev(cfg, worst.len - worst.target)}`} />
        )}
      </G>

      {/* ═════════ OVERVIEW ═════════ */}
      <G clipPath="url(#msr-ov)">
        <Rect x={-600} y={-600} width={VBW + 1200} height={600 + OV_H} fill="#262019" />
        <Rect x={-600} y={OV_H - 3} width={VBW + 1200} height={3} fill={OUT} />
        {/* cut list */}
        <Rect x={8} y={6} width={cutList.length * 6.6 + 16} height={18} rx={9} fill="#FFF2B8" stroke={OUT} strokeWidth={2} />
        <SvgText x={16} y={19} fontSize={10.5} fontFamily={fonts.heavy} fill={OUT}>
          {cutList}
        </SvgText>
        {tpl && <Rect x={OVX(0) - 6} y={TPL_Y0 - 5} width={6} height={OBY1 - TPL_Y0 + 9} fill="#5A6470" stroke={OUT} strokeWidth={1.5} />}
        {/* board (shortens once the off-cut falls) */}
        <Rect x={OVX(0)} y={OBY0} width={(s.offT >= 0 ? pieceEnd(s) : end) * ovs(s)} height={OBY1 - OBY0} fill={cfg.wood[0]} stroke={OUT} strokeWidth={2} />
        {s.offT >= 0 && s.offT < 1 && (
          <Rect x={OVX(pieceEnd(s) + cfg.kerf) + ot * 18} y={OBY0 + ot * ot * 30} width={(end - pieceEnd(s) - cfg.kerf) * ovs(s)} height={OBY1 - OBY0} fill={cfg.wood[0]} stroke={OUT} strokeWidth={2} opacity={offOpacity} />
        )}
        {s.vmarks
          .filter((m) => !m.void)
          .map((m, i) => (
            <Path key={i} d={`M${OVX(m.b) - 2},${OBY0 + 10} L${OVX(m.b)},${OBY0 + 5} L${OVX(m.b) + 2},${OBY0 + 10}`} stroke={GRAPHITE} strokeWidth={1.4} fill="none" />
          ))}
        {s.lines.map((l, i) => (
          <Line key={i} x1={OVX(l.b)} y1={OBY0} x2={OVX(l.b)} y2={OBY1} stroke={GRAPHITE} strokeWidth={1.2} />
        ))}
        {done.map((c, i) => (
          <Rect key={i} x={OVX(c.lineB)} y={OBY0 - 1} width={Math.max(1.5, cfg.kerf * ovs(s))} height={OBY1 - OBY0 + 2} fill={BENCH_DK} />
        ))}
        {/* old shelf */}
        {tpl && <Rect x={OVX(s.m)} y={TPL_Y0} width={tplLen(s) * ovs(s)} height={TPL_Y1 - TPL_Y0} fill="#EDE6D6" stroke={OUT} strokeWidth={2} />}
        {/* tape */}
        {!tpl && s.hooked && (
          <G>
            <Rect x={OVX(s.z) - 1} y={OBY0 - 1} width={Math.max(0, OVX(s.m) - OVX(s.z) + 1)} height={6} fill={TAPE} stroke={OUT} strokeWidth={1.2} />
            <Rect x={OVX(s.z) - 3} y={OBY0 - 3} width={4} height={10} fill="#8A97A4" stroke={OUT} strokeWidth={1} />
          </G>
        )}
        {!tpl && !s.hooked && (
          <G>
            {guides && <Path d={`M${PARK.x - 20},${PARK.y - 4} L${hookedCase(s).x - 16},${hookedCase(s).y + 6}`} stroke="#FFFFFF" strokeWidth={2} strokeDasharray="5 5" strokeDashoffset={-((t * 20) % 10)} opacity={0.55} />}
            <Rect x={cp.x - 22} y={cp.y - 2} width={10} height={5} fill={TAPE} stroke={OUT} strokeWidth={1} />
            <Rect x={cp.x - 24} y={cp.y - 4} width={3} height={9} fill="#8A97A4" stroke={OUT} strokeWidth={1} />
          </G>
        )}
        {!tpl && (
          <G transform={`translate(${cp.x},${cp.y})`}>
            <TapeCase scale={0.9} />
          </G>
        )}
        {/* lens frame: what the close-up shows */}
        <Rect x={OVX(s.vx) - lensW / 2} y={OBY0 - 14} width={lensW} height={OBY1 - OBY0 + 28} rx={4} fill="rgba(255,255,255,0.10)" stroke="#FFFFFF" strokeWidth={2} />
        <Path d={`M${OVX(s.vx) - lensW / 2},${OBY1 + 14} L${-10},${OV_H} M${OVX(s.vx) + lensW / 2},${OBY1 + 14} L${VBW + 10},${OV_H}`} stroke="#FFFFFF" strokeWidth={1} opacity={0.25} />
        {cfg.dark && <Rect x={-600} y={-600} width={VBW + 1200} height={600 + OV_H} fill="#05070A" opacity={0.35} pointerEvents="none" />}
        {!!cfg.timeLimit && (
          <G>
            <Rect x={VBW - 62} y={6} width={54} height={22} rx={11} fill={timeLeft <= 10 ? colors.red : '#FFF2B8'} stroke={OUT} strokeWidth={2} />
            <SvgText x={VBW - 35} y={22} fontSize={14} fontFamily={fonts.black} fill={OUT} textAnchor="middle">
              {`${timeLeft}s`}
            </SvgText>
          </G>
        )}
      </G>

      {/* grab glow */}
      {ng && (
        <Circle cx={ng.x} cy={ng.y} r={(ng.y > CU_Y ? 34 : 18) + pulse * 6} fill="none" stroke="#FFFFFF" strokeWidth={2.5} opacity={0.8 - pulse * 0.4} />
      )}
    </Svg>
  );

  return (
    <GameRoot bg={BENCH}>
      <HintBar
        title={`${stageIdx + 1} · ${TITLE[s.stage]}`}
        hint={hintOf(s)}
        step={stageIdx}
        total={s.stages.length}
        accent={colors.gold}
        right={
          phase === 'play' ? (
            <View style={styles.right}>
              <Pressable accessibilityRole="button" accessibilityLabel="Start over" onPress={restart} style={styles.reset} hitSlop={8}>
                <Text style={styles.resetText}>↺</Text>
              </Pressable>
            </View>
          ) : null
        }
      />
      <View style={styles.scene} {...bind}>
        {size.w > 0 && scene}
        <Toast toast={toast} />
      </View>

      {phase === 'brief' && (
        <BriefCard
          kicker={vr ? `MEASURE · ${vr.tag.toUpperCase()}` : 'MEASURE & CUT'}
          title={vr?.title ?? title}
          accent={colors.gold}
          visual={<MeasureBriefArt width={300} height={200} />}
          bullets={
            vr?.bullets
              ? [...vr.bullets, 'Measure twice, square it, saw on the waste side'].slice(0, 3)
              : tpl
                ? ['Copy the old piece', 'V, square, X the waste', 'Saw on the waste side']
                : ['Hook, pull, then V on the number', 'Measure twice, square a line, X the waste', 'Saw on the waste side of the line']
          }
          cta="Start"
          onStart={restart}
        />
      )}
      {phase === 'won' && (
        <ResultCard
          success
          title="Cut to size"
          stars={st}
          notes={[
            ...(result ?? []).map((p, i) => `${result && result.length > 1 ? `Piece ${i + 1}: ` : ''}${fmtLen(cfg, p.len, true)} (${fmtDev(cfg, p.len - p.target)})`),
            s.mistakes === 0 ? 'Measured twice, cut once.' : `${s.mistakes} mistake${s.mistakes === 1 ? '' : 's'}.`,
          ]}
          visual={<MeasureBriefArt width={300} height={200} done />}
          onDone={() => onComplete({ stars: st, score: Math.round((st / 3) * 100) })}
          onRetry={restart}
        />
      )}
      {phase === 'failed' && (
        <ResultCard
          success={false}
          title="Job failed"
          stars={0}
          notes={[failText]}
          visual={<MeasureBriefArt width={300} height={200} />}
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
  reset: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.surfaceHi, borderWidth: 2, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  resetText: { fontFamily: fonts.black, fontSize: 22, color: colors.text, marginTop: -2 },
});
