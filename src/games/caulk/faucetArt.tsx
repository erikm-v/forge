import { Circle, Ellipse, G, Line, Path, Rect } from 'react-native-svg';
import { colors } from '@/src/theme';
import { OUT, T } from './jointArt';
import {
  BENCH,
  DECK,
  DRAIN,
  FSLOT,
  FTOOLS,
  PLUG_HOME,
  VALVES,
  VALVE_CLOSED,
  alignCenter,
  candPos,
  faucetStage,
  matchIndex,
  partPos,
  supplyOn,
  type Cand,
  type FTool,
  type FaucetSim,
  type PartId,
} from './faucetSim';

const ST = { stroke: OUT, strokeWidth: 2.5, strokeLinejoin: 'round' as const };
const CHROME = '#C9D2DA';
const CHROME_D = '#8A99A8';
const BRASS = '#D9A93A';

export function FToolIcon({ id }: { id: FTool }) {
  switch (id) {
    case 'flat':
    case 'phillips':
      return (
        <G>
          <Rect x={-6} y={-30} width={12} height={22} rx={5} fill={id === 'flat' ? colors.gold : colors.red} {...ST} strokeWidth={2} />
          <Rect x={-2} y={-8} width={4} height={22} fill="#C9D2DA" stroke={OUT} strokeWidth={1.2} />
          {id === 'flat' ? <Rect x={-3.5} y={12} width={7} height={4} fill="#C9D2DA" stroke={OUT} strokeWidth={1} /> : <Path d="M-3 14 L0 19 L3 14" fill="#C9D2DA" stroke={OUT} strokeWidth={1} />}
        </G>
      );
    case 'wrench':
      return (
        <G transform="rotate(-30)">
          <Rect x={-4} y={-6} width={8} height={30} rx={3} fill={CHROME_D} {...ST} strokeWidth={2} />
          <Path d="M-11 -14 L-11 -26 L-4 -26 L-4 -16 L4 -16 L4 -26 L11 -26 L11 -10 Q11 -4 0 -4 Q-11 -4 -11 -14 Z" fill={CHROME} {...ST} strokeWidth={2} />
        </G>
      );
    case 'pliers':
      return (
        <G>
          <Path d="M-3 -6 L-10 18 M3 -6 L10 18" stroke={colors.blue} strokeWidth={6} strokeLinecap="round" />
          <Path d="M-3 -6 L-10 18 M3 -6 L10 18" stroke={OUT} strokeWidth={1} fill="none" />
          <Path d="M-4 -8 L-2 -26 L2 -26 L4 -8 Z" fill={CHROME} {...ST} strokeWidth={2} />
          <Circle cx={0} cy={-7} r={3} fill={CHROME_D} stroke={OUT} strokeWidth={1.2} />
        </G>
      );
    case 'hand':
      return <Path d="M-10 14 L-10 -6 Q-10 -10 -7 -10 L-7 -20 Q-7 -24 -4 -24 Q-1 -24 -1 -20 L-1 -26 Q-1 -29 2 -29 Q5 -29 5 -26 L5 -20 Q5 -23 8 -23 Q11 -23 11 -19 L11 6 Q11 14 4 14 Z" fill="#E8B894" {...ST} strokeWidth={2} />;
  }
}

const TLABEL: Record<FTool, string> = { flat: 'Flat', phillips: 'Phillips', wrench: 'Wrench', pliers: 'Pliers', hand: 'Hands' };

function Valve({ x, y, a, hot, active }: { x: number; y: number; a: number; hot: boolean; active: boolean }) {
  const closed = a >= VALVE_CLOSED - 0.05;
  return (
    <G>
      <Rect x={x - 8} y={y + 10} width={16} height={60} fill={CHROME_D} {...ST} strokeWidth={2} />
      <Path d={`M${x} ${y - 6} C${x} ${y - 60} ${x < 200 ? x + 40 : x - 40} ${y - 70} ${x < 200 ? 186 : 214} ${y - 150}`} stroke="#B8C2CC" strokeWidth={7} fill="none" />
      <Path d={`M${x} ${y - 6} C${x} ${y - 60} ${x < 200 ? x + 40 : x - 40} ${y - 70} ${x < 200 ? 186 : 214} ${y - 150}`} stroke={OUT} strokeWidth={1} fill="none" strokeDasharray="3 3" />
      <Rect x={x - 12} y={y - 12} width={24} height={26} rx={4} fill={CHROME} {...ST} strokeWidth={2} />
      {active && <Circle cx={x} cy={y} r={38} fill="none" stroke={colors.gold} strokeWidth={2} strokeDasharray="6 5" />}
      <G transform={`rotate(${(a * 180) / Math.PI} ${x} ${y})`}>
        <Ellipse cx={x} cy={y} rx={26} ry={12} fill={hot ? '#E05A4F' : '#3A9EE8'} {...ST} />
        <Circle cx={x} cy={y} r={4} fill={CHROME} stroke={OUT} strokeWidth={1.5} />
        <Line x1={x + 14} y1={y} x2={x + 22} y2={y} stroke="#FFFFFF" strokeWidth={2.5} strokeLinecap="round" />
      </G>
      <T x={x + (x < 200 ? -62 : 62)} y={y + 4} text={closed ? 'CLOSED' : a <= 0.15 ? 'open' : 'turning'} size={11} color={closed ? colors.green : '#E8E2D6'} />
    </G>
  );
}

function PartArt({ id, x, y, rot = 0, tone, style = 0, len = 1, old = false, cross = false }: { id: PartId; x: number; y: number; rot?: number; tone?: string; style?: number; len?: number; old?: boolean; cross?: boolean }) {
  const dirt = old ? '#8E7B5A' : undefined;
  switch (id) {
    case 'cap':
      return (
        <G>
          <Ellipse cx={x} cy={y} rx={10} ry={6} fill={CHROME} {...ST} strokeWidth={2} />
          <Circle cx={x - 3} cy={y} r={2.2} fill={colors.red} />
          <Circle cx={x + 3} cy={y} r={2.2} fill={colors.blue} />
        </G>
      );
    case 'screw':
    case 'brass':
      return (
        <G>
          <Circle cx={x} cy={y} r={7} fill={id === 'brass' ? BRASS : CHROME} {...ST} strokeWidth={2} />
          <G transform={`rotate(${(rot * 180) / Math.PI} ${x} ${y})`}>
            <Path d={`M${x - 4} ${y} H${x + 4} M${x} ${y - 4} V${y + 4}`} stroke={OUT} strokeWidth={2} />
          </G>
        </G>
      );
    case 'handle':
      if (cross)
        return (
          <G>
            <Rect x={x - 26} y={y - 6} width={52} height={14} rx={6} fill={CHROME} {...ST} />
            <Rect x={x - 9} y={y - 12} width={18} height={24} rx={5} fill={CHROME} {...ST} strokeWidth={2} />
          </G>
        );
      return (
        <G>
          <Rect x={x - 22} y={y - 12} width={44} height={26} rx={10} fill={CHROME} {...ST} />
          <Rect x={x + 16} y={y - 8} width={44} height={10} rx={5} fill={CHROME} {...ST} />
          <Path d={`M${x - 16} ${y - 6} H${x + 10}`} stroke="#FFFFFF" strokeWidth={2} opacity={0.6} />
        </G>
      );
    case 'nut':
      return (
        <G transform={`rotate(${(rot * 30) / Math.PI} ${x} ${y})`}>
          <Path d={`M${x - 24} ${y - 8} H${x + 24} V${y + 8} H${x - 24} Z`} fill={BRASS} {...ST} />
          <Path d={`M${x - 8} ${y - 8} V${y + 8} M${x + 8} ${y - 8} V${y + 8}`} stroke={OUT} strokeWidth={1.5} />
        </G>
      );
    case 'cartridge': {
      const h = 66 * len;
      const top = y - 33;
      return (
        <G>
          <Rect x={x - 14} y={top + 10} width={28} height={h - 10} rx={4} fill={dirt ?? tone ?? '#E8E2D6'} {...ST} />
          <Rect x={x - 16} y={top + h - 14} width={32} height={8} rx={2} fill="#4A5560" />
          <Rect x={x - 5} y={top - 6} width={10} height={18} fill={BRASS} {...ST} strokeWidth={2} />
          {style === 0 ? (
            [0, 1, 2].map((k) => <Line key={k} x1={x - 3 + k * 3} y1={top - 5} x2={x - 3 + k * 3} y2={top + 8} stroke={OUT} strokeWidth={1} />)
          ) : (
            <Rect x={x - 5} y={top - 6} width={5} height={18} fill="#8A6A20" />
          )}
          <Rect x={x + 12} y={top + 16} width={6} height={8} fill={dirt ?? tone ?? '#E8E2D6'} stroke={OUT} strokeWidth={1.5} />
        </G>
      );
    }
    case 'stem':
      return (
        <G>
          <Rect x={x - 4} y={y - 34} width={8} height={14} fill={BRASS} {...ST} strokeWidth={1.8} />
          <Path d={`M${x - 14} ${y - 20} H${x + 14} V${y - 6} H${x - 14} Z`} fill={BRASS} {...ST} strokeWidth={2} />
          <Rect x={x - 7} y={y - 6} width={14} height={32} fill="#C8A040" {...ST} strokeWidth={2} />
          {[0, 1, 2, 3].map((k) => (
            <Line key={k} x1={x - 7} y1={y + k * 7} x2={x + 7} y2={y + 3 + k * 7} stroke={OUT} strokeWidth={1} />
          ))}
        </G>
      );
    case 'washer': {
      const w = 13 * len;
      return style === 1 ? (
        <Path d={`M${x - w} ${y - 2} L${x + w} ${y - 2} L${x + w - 4} ${y + 5} L${x - w + 4} ${y + 5} Z`} fill={tone ?? '#3A3F45'} {...ST} strokeWidth={2} />
      ) : (
        <G>
          <Rect x={x - w} y={y - 3} width={w * 2} height={8} rx={3} fill={old ? '#5A4A3A' : tone ?? '#3A3F45'} {...ST} strokeWidth={2} />
          {old && <Path d={`M${x - 8} ${y + 4} q4 -5 8 0 q4 5 8 0`} stroke="#2A2018" strokeWidth={1.5} fill="none" />}
        </G>
      );
    }
  }
}

function Faucet({ s, pulse }: { s: FaucetSim; pulse: number }) {
  const els = [];
  const fx = s.fx;
  const on = supplyOn(s);
  const flowing = s.tapOpen[0] && (on || s.pressure > 0.05);
  const strong = s.tapOpen[0] && on;
  if (s.kind === 'cartridge') {
    // body + side spout
    els.push(<Path key="sp" d={`M${fx - 24} 206 C${fx - 60} 200 ${fx - 72} 196 ${fx - 72} 214`} stroke={CHROME_D} strokeWidth={16} fill="none" strokeLinecap="round" />);
    els.push(<Path key="sp2" d={`M${fx - 24} 206 C${fx - 60} 200 ${fx - 72} 196 ${fx - 72} 214`} stroke={CHROME} strokeWidth={11} fill="none" strokeLinecap="round" />);
    els.push(<Rect key="body" x={fx - 28} y={170} width={56} height={DECK - 170} rx={6} fill={CHROME} {...ST} />);
    els.push(<Ellipse key="base" cx={fx} cy={DECK} rx={38} ry={6} fill={CHROME_D} {...ST} strokeWidth={2} />);
  } else {
    // center spout + cold handle (never opened)
    els.push(<Rect key="neck" x={188} y={180} width={24} height={DECK - 180} fill={CHROME} {...ST} />);
    els.push(<Rect key="nose" x={182} y={176} width={36} height={22} rx={8} fill={CHROME} {...ST} />);
    for (const x of [130, 270]) {
      els.push(<Ellipse key={`e${x}`} cx={x} cy={DECK} rx={26} ry={6} fill={CHROME_D} {...ST} strokeWidth={2} />);
      els.push(<Rect key={`b${x}`} x={x - 14} y={206} width={28} height={DECK - 206} fill={CHROME} {...ST} strokeWidth={2} />);
    }
    els.push(<Rect key="cs" x={260} y={188} width={20} height={20} fill={BRASS} {...ST} strokeWidth={2} />);
    els.push(<Rect key="ch" x={244} y={168} width={52} height={14} rx={6} fill={CHROME} {...ST} />);
    els.push(<Circle key="cc" cx={270} cy={160} r={9} fill={CHROME} {...ST} strokeWidth={2} />);
    els.push(<T key="ct" x={270} y={164} text="C" size={11} color={colors.blue} />);
  }
  // water from the outlet
  const ox = s.kind === 'cartridge' ? fx - 72 : 200;
  const oy = s.kind === 'cartridge' ? 220 : 198;
  if (flowing) {
    const w = strong ? 7 : 3;
    els.push(<Rect key="stream" x={ox - w / 2} y={oy} width={w} height={DRAIN.y - oy} fill="#7CC4F5" opacity={0.85} />);
  }
  const dripping = !s.rebuilt && on && !s.tapOpen[0] && s.removed === 0;
  if (dripping) {
    const k = (s.t % 1.1) / 1.1;
    els.push(<Ellipse key="drip" cx={ox} cy={oy + k * (DRAIN.y - oy)} rx={3} ry={4.5} fill="#7CC4F5" stroke="#3A7BB5" strokeWidth={1} />);
  }
  // installed parts, bottom first
  for (let i = s.parts.length - 1; i >= 0; i--) {
    const part = s.parts[i];
    if (i < s.removed) continue;
    if (s.dragPart && s.dragPart.i === i) continue;
    if (part.bench && s.removed <= 3) continue; // hidden inside the reinstalled stem
    const isNew = s.replaced && part.match;
    const c = isNew ? s.cands.find((x) => x.ok) : undefined;
    const working = s.turning && s.turning.what === 'part' && s.turning.i === i;
    const rot = working || s.pendingTurn === i ? s.turn : 0;
    if (part.id === 'cartridge' && s.removed <= 3) continue; // inside the body, under the nut
    els.push(<PartArt key={`p${i}`} id={part.id} x={part.home.x} y={part.home.y} rot={rot} tone={c?.tone} style={c?.style} len={c?.len} old={!isNew && !!part.match} cross={s.kind === 'compression'} />);
  }
  if (s.kind === 'cartridge' && s.removed > 3 && !(s.replaced && s.removed <= 3)) {
    // open body top
    els.push(<Ellipse key="mouth" cx={fx} cy={170} rx={22} ry={4} fill="#3A3F45" opacity={0.7} />);
  }
  // highlight the next thing to work
  const st = faucetStage(s);
  if (st === 'strip' || (st === 'rebuild' && s.pendingTurn >= 0)) {
    const i = st === 'strip' ? s.removed : s.pendingTurn;
    const h = s.parts[i].home;
    els.push(<Circle key="hl" cx={h.x} cy={h.y} r={22 + pulse * 3} fill="none" stroke={colors.gold} strokeWidth={2} strokeDasharray="5 4" />);
  }
  return <G>{els}</G>;
}

function Room({ s }: { s: FaucetSim }) {
  return (
    <G>
      <Rect x={-400} y={-400} width={1200} height={400 + DECK} fill="#D9E3EA" />
      {Array.from({ length: 12 }, (_, i) => (
        <Line key={i} x1={-400} y1={DECK - 40 * i} x2={800} y2={DECK - 40 * i} stroke="#C2CFD8" strokeWidth={2} />
      ))}
      {/* parts mat (towel) */}
      <Rect x={10} y={16} width={380} height={72} rx={10} fill="#E9DCC0" {...ST} strokeWidth={2} />
      <Path d="M10 30 H390 M10 76 H390" stroke="#D6C59E" strokeWidth={3} />
      <T x={20} y={102} text="Parts mat: lay them out in order" size={11} color="#5D6B78" anchor="start" />
      {/* counter + basin cutaway */}
      <Rect x={-400} y={DECK} width={1200} height={18} fill="#EDE6DA" {...ST} strokeWidth={2} />
      <Path d={`M70 ${DECK + 18} L330 ${DECK + 18} L322 300 Q316 336 260 336 L140 336 Q84 336 78 300 Z`} fill="#F4F1EA" {...ST} />
      <Path d={`M88 ${DECK + 22} L312 ${DECK + 22} L306 296 Q300 326 254 326 L146 326 Q100 326 94 296 Z`} fill="#DCD6CA" />
      <Ellipse cx={DRAIN.x} cy={DRAIN.y} rx={16} ry={5} fill="#3A3F45" stroke={OUT} strokeWidth={2} />
      {/* cabinet interior */}
      <Rect x={-400} y={340} width={1200} height={160} fill="#2A2320" />
      <Rect x={20} y={340} width={360} height={150} fill="#3B312B" {...ST} strokeWidth={2} />
      <Path d={`M200 336 V392 Q200 420 222 420 Q244 420 244 396 V384 H300`} stroke="#E8E2D6" strokeWidth={12} fill="none" />
      <Path d={`M200 336 V392 Q200 420 222 420 Q244 420 244 396 V384 H300`} stroke={OUT} strokeWidth={1.5} fill="none" strokeDasharray="2 6" />
      {VALVES.map((v, i) => (
        <Valve key={i} x={v.x} y={v.y} a={s.valve[i]} hot={i === 0} active={faucetStage(s) === 'shut' || faucetStage(s) === 'restore'} />
      ))}
    </G>
  );
}

function Plug({ s, pulse }: { s: FaucetSim; pulse: number }) {
  if (s.plugged) return <Ellipse cx={DRAIN.x} cy={DRAIN.y - 2} rx={17} ry={6} fill="#2E2E2E" stroke={OUT} strokeWidth={2} />;
  const p = s.plug ?? PLUG_HOME;
  return (
    <G>
      {faucetStage(s) === 'plug' && !s.plug && <Circle cx={PLUG_HOME.x} cy={PLUG_HOME.y} r={22 + pulse * 3} fill="none" stroke={colors.gold} strokeWidth={2} strokeDasharray="5 4" />}
      <Path d={`M${p.x - 14} ${p.y - 4} L${p.x + 14} ${p.y - 4} L${p.x + 10} ${p.y + 8} L${p.x - 10} ${p.y + 8} Z`} fill="#2E2E2E" {...ST} strokeWidth={2} />
      <Circle cx={p.x} cy={p.y - 9} r={4} fill="none" stroke={CHROME_D} strokeWidth={2.5} />
      {!s.plug && <T x={PLUG_HOME.x} y={PLUG_HOME.y - 18} text="Stopper" size={11} color="#4A5560" />}
    </G>
  );
}

function Removed({ s }: { s: FaucetSim }) {
  const els = [];
  for (let i = 0; i < s.removed; i++) {
    if (s.dragPart && s.dragPart.i === i) continue;
    if (s.replaced && s.parts[i].match) continue;
    const p = partPos(s, i);
    const part = s.parts[i];
    els.push(<PartArt key={`r${i}`} id={part.id} x={p.x} y={p.y + (part.id === 'cartridge' ? 4 : 0)} old={!!part.match} cross={s.kind === 'compression'} />);
    if (part.id !== 'stem') els.push(<T key={`n${i}`} x={p.x} y={MAT_LABEL_Y} text={`${i + 1}`} size={11} color="#7A6A48" />);
  }
  // bench sub-parts while the stem is out
  if (s.kind === 'compression' && s.removed > 3) {
    els.push(<Rect key="bench" x={BENCH.x - 34} y={BENCH.y - 46} width={68} height={100} rx={8} fill="rgba(233,220,192,0.5)" stroke="#B8A57E" strokeWidth={1.5} />);
    els.push(<T key="bl" x={BENCH.x} y={BENCH.y - 52} text="stem" size={11} color="#4A5560" />);
  }
  if (s.dragPart) {
    const part = s.parts[s.dragPart.i];
    els.push(<PartArt key="drag" id={part.id} x={s.dragPart.x} y={s.dragPart.y} cross={s.kind === 'compression'} />);
  }
  return <G>{els}</G>;
}
const MAT_LABEL_Y = 84;

function Turning({ s }: { s: FaucetSim }) {
  const tn = s.turning;
  if (!tn || tn.what === 'valve') return null;
  const c = tn.what === 'align' ? alignCenter(s) : s.parts[tn.i].home;
  const part = tn.what === 'part' ? s.parts[tn.i] : null;
  const frac = part ? Math.min(1, s.turn / (part.turns * Math.PI * 2)) : 0;
  const r = 40;
  const a1 = -Math.PI / 2 + frac * Math.PI * 2 * (s.replaced ? 1 : -1);
  const large = frac > 0.5 ? 1 : 0;
  const sweep = s.replaced ? 1 : 0;
  return (
    <G>
      <Circle cx={c.x} cy={c.y} r={r} fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth={6} />
      {frac > 0.01 && frac < 0.999 && (
        <Path d={`M${c.x} ${c.y - r} A${r} ${r} 0 ${large} ${sweep} ${c.x + Math.cos(a1) * r} ${c.y + Math.sin(a1) * r}`} stroke={colors.green} strokeWidth={6} fill="none" strokeLinecap="round" />
      )}
    </G>
  );
}

function AlignInset({ s }: { s: FaucetSim }) {
  if (s.kind !== 'cartridge' || !s.replaced || s.aligned || s.removed !== matchIndex(s)) return null;
  const c = { x: 330, y: 160 };
  const a = s.align - Math.PI / 2;
  return (
    <G>
      <Rect x={c.x - 50} y={c.y - 48} width={100} height={108} rx={12} fill="rgba(12,16,20,0.88)" />
      <Circle cx={c.x} cy={c.y} r={30} fill={CHROME} {...ST} />
      <Rect x={c.x - 5} y={c.y - 32} width={10} height={10} fill="#3A3F45" />
      <Circle cx={c.x} cy={c.y} r={20} fill="#E8E2D6" {...ST} strokeWidth={2} />
      <Rect x={c.x + Math.cos(a) * 24 - 4} y={c.y + Math.sin(a) * 24 - 4} width={8} height={8} fill="#E8E2D6" stroke={OUT} strokeWidth={1.5} />
      <T x={c.x} y={c.y + 50} text="tab to notch" size={11} color={colors.text} />
      <T x={c.x} y={c.y - 34} text="top view" size={11} color={colors.textDim} />
    </G>
  );
}

function MatchPanel({ s }: { s: FaucetSim }) {
  if (faucetStage(s) !== 'match') return null;
  const isC = s.kind === 'cartridge';
  return (
    <G>
      <Rect x={14} y={342} width={372} height={140} rx={14} fill="rgba(12,16,20,0.94)" stroke="#3C4A57" strokeWidth={2} />
      <T x={28} y={362} text="New parts (drag the match onto the faucet)" size={12} color={colors.gold} anchor="start" />
      {s.cands.map((c: Cand, i) => {
        if (s.dragCand && s.dragCand.i === i) return null;
        const p = candPos(i);
        return (
          <G key={i}>
            <Rect x={p.x - 36} y={p.y - 46} width={72} height={98} rx={10} fill="#232C35" stroke="#3C4A57" strokeWidth={2} />
            <PartArt id={isC ? 'cartridge' : 'washer'} x={p.x} y={isC ? p.y : p.y} tone={c.tone} style={c.style} len={c.len} />
          </G>
        );
      })}
      {s.dragCand && (() => {
        const c = s.cands[s.dragCand.i];
        return <PartArt id={isC ? 'cartridge' : 'washer'} x={s.dragCand.x} y={s.dragCand.y} tone={c.tone} style={c.style} len={c.len} />;
      })()}
      <T x={350} y={410} text="old one" size={11} color={colors.textDim} />
      <T x={350} y={424} text="is on" size={11} color={colors.textDim} />
      <T x={350} y={438} text="the mat" size={11} color={colors.textDim} />
    </G>
  );
}

function Tray({ s }: { s: FaucetSim }) {
  return (
    <G>
      <Rect x={-400} y={500} width={1200} height={400} fill="#1E252C" />
      <Line x1={-400} y1={500} x2={800} y2={500} stroke={OUT} strokeWidth={4} />
      <T x={200} y={524} text={s.tool ? `Holding: ${TLABEL[s.tool]}` : 'Tap a tool to hold it'} size={12} color={colors.textDim} />
      {FTOOLS.map((id, i) => {
        const p = FSLOT(i);
        const on = s.tool === id;
        return (
          <G key={id}>
            <Rect x={p.x - 34} y={p.y - 28} width={68} height={66} rx={12} fill={on ? '#3A3020' : '#252E37'} stroke={on ? colors.gold : '#36424E'} strokeWidth={on ? 3 : 2} />
            <G transform={`translate(${p.x} ${p.y + 2})`}>
              <FToolIcon id={id} />
            </G>
            <T x={p.x} y={p.y + 32} text={TLABEL[id]} size={11} color={on ? colors.text : colors.textDim} />
          </G>
        );
      })}
    </G>
  );
}

export function FaucetArt({ s, pulse }: { s: FaucetSim; pulse: number }) {
  return (
    <G>
      <Room s={s} />
      <Faucet s={s} pulse={pulse} />
      <Plug s={s} pulse={pulse} />
      <Removed s={s} />
      <Turning s={s} />
      <AlignInset s={s} />
      <MatchPanel s={s} />
      <Tray s={s} />
      {s.pressure > 0.05 && !supplyOn(s) && s.tapOpen[0] && <T x={200} y={244} text="draining..." size={11} color={colors.blue} />}
    </G>
  );
}
