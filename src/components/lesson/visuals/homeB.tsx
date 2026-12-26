import type { ComponentType } from 'react';
import { Circle, Ellipse, G, Line, Path, Polygon, Rect } from 'react-native-svg';
import { colors } from '@/src/theme';
import { Arrow, Check, Cross, Lbl, OUT, ST, STEEL, SpinArrow, Steps, Txt, WOOD, WOOD_DARK, clamp, eseg, lerp, phaseOf, seg, type VP } from './kit';

/* Lesson visuals for Home Fixes units hf-4 (Leaks & Caulk) and hf-5 (Doors & Fixtures). 200 x 150, driven by t. */

const CHROME = '#C9D2DA';
const BRASS = '#D9A93A';
const TILE = '#DCE7EE';
const TAPE = '#3A7BD5';

/* ---------- hf-4: faucets ---------- */

/** Compression stem pressing a rubber washer on the seat vs a single-handle cartridge; worn seals drip. */
function Hf4FaucetTypes({ t }: VP) {
  const T = t % 6;
  const press = eseg(T, 0.4, 1.4) * (1 - eseg(T, 4.6, 5.4));
  const drip = (T % 1) / 1;
  return (
    <G>
      {/* compression: cutaway */}
      <Rect x={14} y={30} width={76} height={86} rx={6} fill="#2A2F35" {...ST} />
      <Rect x={44} y={16} width={16} height={40 + press * 20} fill={BRASS} {...ST} strokeWidth={2} />
      <Rect x={36} y={56 + press * 20} width={32} height={8} rx={3} fill="#3A3F45" {...ST} strokeWidth={2} />
      <Rect x={30} y={88} width={44} height={8} fill={STEEL} stroke={OUT} strokeWidth={1.5} />
      <Path d="M52 96 V116" stroke="#7CC4F5" strokeWidth={4} opacity={1 - press} />
      <Lbl x={52} y={10} text="TWO-HANDLE" size={7} color={colors.gold} />
      <Lbl x={52} y={126} text="rubber washer" size={7} />
      <Lbl x={52} y={140} text="on the seat" size={7} />
      {/* cartridge */}
      <Rect x={112} y={30} width={76} height={86} rx={6} fill="#2A2F35" {...ST} />
      <Rect x={134} y={34} width={32} height={68} rx={4} fill="#E8E2D6" {...ST} strokeWidth={2} />
      <Rect x={145} y={20} width={10} height={16} fill={BRASS} stroke={OUT} strokeWidth={1.5} />
      <Rect x={160} y={46} width={6} height={8} fill="#E8E2D6" stroke={OUT} strokeWidth={1.2} />
      <Ellipse cx={150} cy={94} rx={14} ry={3} fill="#3A3F45" />
      <Lbl x={150} y={10} text="ONE-HANDLE" size={7} color={colors.gold} />
      <Lbl x={150} y={126} text="cartridge" size={7} />
      <Lbl x={150} y={140} text="worn = drips" size={7} />
      <Ellipse cx={150} cy={108 + drip * 10} rx={2.5} ry={3.5} fill="#7CC4F5" stroke="#3A7BB5" strokeWidth={1} />
    </G>
  );
}

function Valve({ x, y, a, hot }: { x: number; y: number; a: number; hot: boolean }) {
  return (
    <G>
      <Rect x={x - 5} y={y + 6} width={10} height={30} fill="#8A99A8" stroke={OUT} strokeWidth={1.5} />
      <G transform={`rotate(${a} ${x} ${y})`}>
        <Ellipse cx={x} cy={y} rx={14} ry={7} fill={hot ? '#E05A4F' : colors.blue} {...ST} strokeWidth={2} />
        <Line x1={x + 7} y1={y} x2={x + 12} y2={y} stroke="#FFFFFF" strokeWidth={2} />
      </G>
    </G>
  );
}

/** Stop valves turn clockwise, the tap opens and drains, the stopper goes in. */
function Hf4WaterOff({ t }: VP) {
  const T = t % 9;
  const ph = phaseOf(T, [3, 5.6, 8, 9]);
  const turn = eseg(T, 0.4, 2.6) * 540;
  const tap = eseg(T, 3.2, 3.6);
  const flow = tap * (1 - seg(T, 3.6, 5.4));
  const plug = eseg(T, 5.8, 7.2);
  return (
    <G>
      <Rect x={0} y={0} width={200} height={60} fill={TILE} />
      <Rect x={0} y={56} width={200} height={10} fill="#EDE6DA" stroke={OUT} strokeWidth={1.5} />
      <Rect x={86} y={24} width={28} height={32} rx={4} fill={CHROME} {...ST} strokeWidth={2} />
      <Rect x={96} y={14 - tap * 6} width={34} height={8} rx={4} fill={CHROME} {...ST} strokeWidth={2} transform={`rotate(${-tap * 20} 100 18)`} />
      <Path d="M86 38 C70 36 66 36 66 48" stroke={CHROME} strokeWidth={7} fill="none" strokeLinecap="round" />
      {flow > 0.05 && <Rect x={64} y={50} width={4 * flow} height={26} fill="#7CC4F5" />}
      <Path d="M40 66 L160 66 L154 90 Q150 98 140 98 L60 98 Q50 98 46 90 Z" fill="#F4F1EA" stroke={OUT} strokeWidth={1.5} />
      <Ellipse cx={100} cy={93} rx={10} ry={3} fill="#3A3F45" />
      <G transform={`translate(${lerp(170, 100, plug)} ${lerp(80, 90, plug)})`}>
        <Path d="M-9 -2 L9 -2 L6 5 L-6 5 Z" fill="#2E2E2E" stroke={OUT} strokeWidth={1.5} />
      </G>
      <Rect x={0} y={100} width={200} height={50} fill="#3B312B" />
      <Valve x={60} y={116} a={turn} hot />
      <Valve x={140} y={116} a={turn} hot={false} />
      {ph === 0 && <SpinArrow cx={100} cy={118} r={14} from={-120} sweep={240} />}
      <Steps labels={['Valves', 'Drain', 'Plug']} active={ph >= 3 ? 2 : ph} x={6} y={4} w={58} />
      {ph === 0 && <Lbl x={100} y={144} text="clockwise to close" size={7} color={colors.gold} />}
      {ph === 1 && <Lbl x={100} y={144} text="open tap: pressure out" size={7} color={colors.gold} />}
      {ph >= 2 && <Lbl x={100} y={144} text="stopper in: no lost parts" size={7} color={colors.gold} />}
    </G>
  );
}

/** Parts come off top-down and land on a towel in order. */
function Hf4Strip({ t }: VP) {
  const T = t % 8;
  const names = ['cap', 'screw', 'handle', 'nut', 'cartridge'];
  const off = names.map((_, i) => eseg(T, 0.5 + i * 1.2, 1.3 + i * 1.2));
  const ys = [26, 32, 40, 62, 84];
  return (
    <G>
      <Rect x={0} y={112} width={200} height={38} fill="#E9DCC0" />
      <Rect x={60} y={70} width={40} height={42} rx={4} fill={CHROME} {...ST} strokeWidth={2} />
      {names.map((n, i) => {
        const k = off[i];
        const hx = 80;
        const tx = 22 + i * 38;
        const x = lerp(hx, tx, k);
        const y = lerp(ys[i], 128, k) - Math.sin(k * Math.PI) * 30;
        return (
          <G key={n}>
            {n === 'cap' && <Ellipse cx={x} cy={y} rx={7} ry={4} fill={CHROME} stroke={OUT} strokeWidth={1.5} />}
            {n === 'screw' && <Circle cx={x} cy={y} r={4} fill={STEEL} stroke={OUT} strokeWidth={1.5} />}
            {n === 'handle' && <Rect x={x - 14} y={y - 6} width={28} height={12} rx={5} fill={CHROME} stroke={OUT} strokeWidth={1.5} />}
            {n === 'nut' && <Rect x={x - 14} y={y - 5} width={28} height={10} fill={BRASS} stroke={OUT} strokeWidth={1.5} />}
            {n === 'cartridge' && <Rect x={x - 7} y={y - 16} width={14} height={32 * (1 - k * 0.4)} rx={3} fill="#E8E2D6" stroke={OUT} strokeWidth={1.5} />}
            {k > 0.95 && <Txt x={tx} y={147} text={`${i + 1} ${n}`} size={7} color="#5D4A2A" />}
          </G>
        );
      })}
      <Lbl x={150} y={20} text="top down, in order" size={8} color={colors.gold} />
      <Lbl x={150} y={36} text="take the old part" size={7} />
      <Lbl x={150} y={50} text="to the store" size={7} />
    </G>
  );
}

/** Rebuild in reverse, tab into notch, valves open slowly, no drip. */
function Hf4Rebuild({ t }: VP) {
  const T = t % 8;
  const a = 70 * (1 - eseg(T, 0.6, 2.2));
  const valve = 540 * (1 - eseg(T, 3, 6));
  const ok = T > 6.2;
  return (
    <G>
      {/* top view alignment */}
      <Circle cx={50} cy={52} r={30} fill={CHROME} {...ST} />
      <Rect x={45} y={20} width={10} height={9} fill="#3A3F45" />
      <Circle cx={50} cy={52} r={19} fill="#E8E2D6" {...ST} strokeWidth={2} />
      <G transform={`rotate(${a} 50 52)`}>
        <Rect x={46} y={27} width={8} height={8} fill="#E8E2D6" stroke={OUT} strokeWidth={1.5} />
      </G>
      <Check x={82} y={24} r={7} on={T > 2.3} />
      <Lbl x={50} y={96} text="tab in the notch" size={7} />
      <Lbl x={50} y={110} text="reverse order" size={7} color={colors.gold} />
      {/* valve opening */}
      <Rect x={110} y={20} width={84} height={100} rx={8} fill="#3B312B" />
      <Valve x={152} y={66} a={valve} hot />
      {T > 3 && T < 6 && <SpinArrow cx={152} cy={66} r={18} from={60} sweep={-200} color={colors.green} />}
      <Lbl x={152} y={110} text="open slowly" size={7} color={colors.green} />
      <Lbl x={100} y={136} text={ok ? 'no drip = fixed' : '1 drip/sec = 3,000+ gal/yr'} size={8} color={ok ? colors.green : colors.text} />
    </G>
  );
}

/* ---------- hf-4: caulk ---------- */

function Joint({ y = 80 }: { y?: number }) {
  return (
    <G>
      <Rect x={0} y={0} width={200} height={y} fill={TILE} />
      {[40, 100, 160].map((x) => (
        <Line key={x} x1={x} y1={0} x2={x} y2={y} stroke="#B5C4CE" strokeWidth={2} />
      ))}
      <Rect x={0} y={y} width={200} height={150 - y} fill="#F7F5F0" />
      <Rect x={0} y={y - 2} width={200} height={4} fill="#3A3F45" />
    </G>
  );
}

/** Score, scrape, scrub, dry. */
function Hf4StripCaulk({ t }: VP) {
  const T = t % 10;
  const ph = phaseOf(T, [2.5, 5, 7.5, 10]);
  const jy = 74;
  const kx = 10 + 180 * seg(T, 0.3, 2.3);
  const sx = 10 + 180 * seg(T, 2.8, 4.8);
  const scrub = seg(T, 5.2, 7.3);
  const wet = ph === 2 ? scrub : ph === 3 ? 1 - seg(T, 7.6, 9.6) : 0;
  return (
    <G>
      <Joint y={jy} />
      {(ph === 0 || ph === 1) && <Rect x={ph === 1 ? sx : 10} y={jy - 6} width={ph === 1 ? 190 - sx : 180} height={12} fill="#E9E1C4" />}
      {ph === 0 && <Line x1={10} y1={jy - 6} x2={kx} y2={jy - 6} stroke={OUT} strokeWidth={1.5} />}
      {ph <= 2 &&
        [30, 90, 150].map((x) => (
          <G key={x} opacity={ph === 2 ? 1 - scrub : 1}>
            <Circle cx={x} cy={jy + 2} r={4} fill="#2A2E26" />
            <Circle cx={x + 5} cy={jy - 1} r={3} fill="#2A2E26" />
          </G>
        ))}
      {ph === 0 && (
        <G transform={`translate(${kx} ${jy - 6})`}>
          <Path d="M0 0 L12 -6 L16 -3 L4 3 Z" fill="#DDE3E8" stroke={OUT} strokeWidth={1.5} />
          <Rect x={13} y={-14} width={24} height={10} rx={4} fill={colors.gold} stroke={OUT} strokeWidth={1.5} transform="rotate(-26 13 -14)" />
        </G>
      )}
      {ph === 1 && (
        <G transform={`translate(${sx} ${jy})`}>
          <Path d="M-10 4 L10 4 L7 -6 L-7 -6 Z" fill="#DDE3E8" stroke={OUT} strokeWidth={1.5} />
          <Rect x={-4} y={-30} width={8} height={24} rx={3} fill={colors.red} stroke={OUT} strokeWidth={1.5} />
        </G>
      )}
      {ph === 2 && <Rect x={20 + Math.sin(scrub * 30) * 70 + 70} y={jy - 10} width={26} height={16} rx={4} fill="#F2F2F2" stroke={OUT} strokeWidth={1.5} />}
      {wet > 0.05 && [20, 50, 80, 110, 140, 170].map((x) => <Ellipse key={x} cx={x} cy={jy + (x % 3) - 1} rx={3} ry={2.4} fill="#9FD8FF" opacity={wet} stroke="#5FA8DA" strokeWidth={0.8} />)}
      <Steps labels={['Score', 'Scrape', 'Clean', 'Dry']} active={ph} x={4} y={128} w={45} />
      <Lbl x={100} y={16} text={['cut both edges', 'lift it all out', 'mildew + soap scum off', 'let it dry fully'][ph]} size={8} color={colors.gold} />
    </G>
  );
}

/** Pick the tube, tape the edges, cut the nozzle at 45 deg, sized to the gap. */
function Hf4TubeNozzle({ t }: VP) {
  const T = t % 8;
  const ph = phaseOf(T, [3.5, 8]);
  const jy = 46;
  const tape = eseg(T, 0.4, 2.2);
  const cut = eseg(T, 4.4, 5.4);
  const nx = (x: number) => lerp(34, 6, (x - 30) / 140);
  return (
    <G>
      <Rect x={0} y={0} width={200} height={jy} fill={TILE} />
      <Rect x={0} y={jy} width={200} height={34} fill="#F7F5F0" />
      <Rect x={0} y={jy - 2} width={200} height={4} fill="#3A3F45" />
      <Rect x={10} y={jy - 16} width={180 * tape} height={8} fill={TAPE} />
      <Rect x={10} y={jy + 8} width={180 * tape} height={8} fill={TAPE} />
      <Lbl x={100} y={10} text={ph === 0 ? 'tape just above and below the gap' : 'gap stays open'} size={7} color={colors.gold} />
      {/* nozzle */}
      <Rect x={6} y={92} width={24} height={36} rx={4} fill="#F4F1EA" {...ST} strokeWidth={2} />
      <Path d={`M30 ${110 - 17} L${cut > 0.5 ? 140 : 170} ${110 - (cut > 0.5 ? nx(140) / 2 : 3)} L${cut > 0.5 ? 140 : 170} ${110 + (cut > 0.5 ? nx(140) / 2 : 3)} L30 ${110 + 17} Z`} fill="#F7F3E8" {...ST} strokeWidth={2} />
      {[
        [80, '3/8'],
        [110, '1/4'],
        [140, '1/8'],
      ].map(([x, l]) => (
        <G key={l as string}>
          <Line x1={x as number} y1={110 - nx(x as number) / 2} x2={x as number} y2={110 + nx(x as number) / 2} stroke="#8A99A8" strokeWidth={1} />
          <Txt x={x as number} y={110 - nx(x as number) / 2 - 3} text={l as string} size={7} color={colors.textDim} />
        </G>
      ))}
      {ph === 1 && <Line x1={128} y1={126} x2={128 + 24 * cut + 6} y2={126 - 24 * cut - 30} stroke={colors.gold} strokeWidth={2} strokeDasharray="3 2" />}
      {cut > 0.5 && <Lbl x={168} y={110} text="45°" size={8} color={colors.green} />}
      <Lbl x={100} y={142} text="start small: match the hole to the gap" size={7} />
    </G>
  );
}

/** Steady bead; too fast = gaps, too slow = blobs; tool, pull tape, cure. */
function Hf4Bead({ t }: VP) {
  const T = t % 10;
  const ph = phaseOf(T, [3.4, 5.6, 7.4, 10]);
  const jy = 40;
  const gx = 10 + 180 * seg(T, 0.2, 3.2);
  const tool = 10 + 180 * seg(T, 3.6, 5.4);
  const peel = seg(T, 5.8, 7.2);
  const hours = Math.floor(24 * seg(T, 7.6, 9.6));
  return (
    <G>
      <Rect x={0} y={0} width={200} height={jy} fill={TILE} />
      <Rect x={0} y={jy} width={200} height={30} fill="#F7F5F0" />
      <Rect x={0} y={jy - 2} width={200} height={4} fill="#3A3F45" />
      {peel < 1 && (
        <G>
          <Rect x={10 + 180 * peel} y={jy - 14} width={180 * (1 - peel)} height={7} fill={TAPE} />
          <Rect x={10 + 180 * peel} y={jy + 7} width={180 * (1 - peel)} height={7} fill={TAPE} />
        </G>
      )}
      <Rect x={10} y={jy - 5} width={Math.max(0, (ph === 0 ? gx : 190) - 10)} height={10} rx={5} fill="#FFFFFF" stroke="#C9D2DA" strokeWidth={0.8} />
      {ph >= 1 && <Rect x={10} y={jy - 4} width={(ph === 1 ? tool : 190) - 10} height={8} fill="#FFFFFF" />}
      {ph === 0 && (
        <G transform={`translate(${gx} ${jy})`}>
          <Path d="M0 0 L8 -8 L14 -8 L14 -13 L8 -13 Z" fill="#F4EFE6" stroke={OUT} strokeWidth={1.2} />
          <Rect x={14} y={-18} width={36} height={13} rx={3} fill="#E8E2D6" stroke={OUT} strokeWidth={1.5} />
        </G>
      )}
      {ph === 1 && <Path d={`M${tool - 4} ${jy + 2} Q${tool - 5} ${jy - 20} ${tool - 4} ${jy - 26} L${tool + 6} ${jy - 26} Q${tool + 7} ${jy - 20} ${tool + 6} ${jy + 2} Z`} fill="#E8B894" stroke={OUT} strokeWidth={1.5} />}
      {/* speed comparison */}
      <G transform="translate(0 76)">
        <Rect x={10} y={10} width={50} height={8} rx={2} fill="#FFFFFF" />
        {[16, 30, 44].map((x) => (
          <Rect key={x} x={x} y={10} width={6} height={8} fill="#3A3F45" />
        ))}
        <Txt x={35} y={32} text="too fast: gaps" size={7} color={colors.red} />
        <Rect x={75} y={9} width={50} height={10} rx={5} fill="#FFFFFF" />
        <Txt x={100} y={32} text="steady" size={7} color={colors.green} />
        <Circle cx={150} cy={14} r={8} fill="#FFFFFF" />
        <Circle cx={170} cy={14} r={9} fill="#FFFFFF" />
        <Rect x={140} y={10} width={50} height={8} fill="#FFFFFF" />
        <Txt x={165} y={32} text="too slow: blobs" size={7} color={colors.orange} />
      </G>
      <Steps labels={['Bead', 'Tool', 'Untape', 'Cure']} active={ph} x={4} y={130} w={45} />
      {ph === 3 && <Lbl x={100} y={60} text={`no water: ${hours} h of ~24`} size={8} color={hours >= 24 ? colors.green : colors.gold} />}
      {ph === 1 && <Lbl x={100} y={60} text="soapy wet finger" size={8} color={colors.gold} />}
      {ph === 2 && <Lbl x={100} y={60} text="pull tape while wet" size={8} color={colors.gold} />}
    </G>
  );
}

/* ---------- hf-5: doors ---------- */

function SagDoor({ k, x = 40, y = 14, w = 70, h = 120, showGaps = true }: { k: number; x?: number; y?: number; w?: number; h?: number; showGaps?: boolean }) {
  const a = (3 * k * Math.PI) / 180;
  const px = x + 3;
  const py = y + h - 10;
  const r = (X: number, Y: number) => {
    const dx = X - px;
    const dy = Y - py;
    return [px + dx * Math.cos(a) - dy * Math.sin(a), py + dx * Math.sin(a) + dy * Math.cos(a)];
  };
  const pts = [r(x + 3, y + 3), r(x + w - 3, y + 3), r(x + w - 3, y + h), r(x + 3, y + h)].map((p) => p.join(',')).join(' ');
  return (
    <G>
      <Rect x={x - 8} y={y - 8} width={w + 16} height={h + 8} fill="#F2EEE6" stroke={OUT} strokeWidth={2} />
      <Rect x={x} y={y} width={w} height={h} fill="#2A2320" />
      <Polygon points={pts} fill={WOOD} stroke={OUT} strokeWidth={2} />
      {[y + 14, y + h / 2, y + h - 14].map((hy) => (
        <Rect key={hy} x={x - 3} y={hy - 7} width={5} height={14} fill={BRASS} stroke={OUT} strokeWidth={1} />
      ))}
      {showGaps && k > 0.3 && <Circle cx={x + w - 2} cy={y + 3} r={6} fill="none" stroke={colors.red} strokeWidth={2} />}
    </G>
  );
}

/** Door sags on the bottom hinge; tight at top latch corner, wide at top hinge side. */
function Hf5Gaps({ t }: VP) {
  const T = t % 6;
  const k = eseg(T, 0.5, 2) * (1 - eseg(T, 4.6, 5.6));
  return (
    <G>
      <SagDoor k={k} />
      <Arrow x1={130} y1={22} x2={112} y2={18} color={colors.red} w={2} />
      <Lbl x={160} y={22} text="tight: rubs" size={7} color={colors.red} />
      <Arrow x1={10} y1={50} x2={34} y2={22} color={colors.blue} w={2} />
      <Lbl x={20} y={60} text="wide" size={7} color={colors.blue} />
      <Circle cx={43} cy={124} r={5} fill="none" stroke={colors.gold} strokeWidth={2} />
      <Lbl x={160} y={110} text="pivots on the" size={7} />
      <Lbl x={160} y={124} text="bottom hinge" size={7} />
      <Lbl x={160} y={60} text="= TOP hinge" size={8} color={colors.gold} />
      <Lbl x={160} y={74} text="screws loose" size={8} color={colors.gold} />
    </G>
  );
}

/** Screwdriver snugs a screw; torque meter shows snug vs strip. */
function Hf5Screws({ t }: VP) {
  const T = t % 6;
  const turn = eseg(T, 0.3, 3) * 720;
  const torque = seg(T, 2.2, 3.2) * 0.55 + seg(T, 3.6, 4.4) * 0.45 * (T < 4.6 ? 1 : 0);
  const stripped = T > 4.4 && T < 5.6;
  return (
    <G>
      <Rect x={20} y={20} width={60} height={110} rx={4} fill={BRASS} {...ST} />
      <Rect x={10} y={16} width={12} height={118} rx={5} fill="#C8A040" {...ST} strokeWidth={2} />
      <G transform={`rotate(${turn} 56 74)`}>
        <Circle cx={56} cy={74} r={12} fill={STEEL} {...ST} strokeWidth={2} />
        <Path d="M49 74 H63 M56 67 V81" stroke={OUT} strokeWidth={2.5} />
      </G>
      <SpinArrow cx={56} cy={74} r={22} from={-150} sweep={200} />
      <Rect x={120} y={26} width={14} height={100} rx={5} fill="#2A333C" />
      <Rect x={120} y={26} width={14} height={30} fill={colors.red} opacity={0.4} />
      <Rect x={120} y={56} width={14} height={34} fill={colors.green} opacity={0.4} />
      <Rect x={116} y={126 - 100 * clamp(torque) - 3} width={22} height={6} rx={2} fill="#FFFFFF" />
      <Txt x={146} y={44} text="strip" size={7} color={colors.red} anchor="start" />
      <Txt x={146} y={76} text="snug" size={7} color={colors.green} anchor="start" />
      <Lbl x={100} y={142} text={stripped ? 'too far: hole stripped' : 'clockwise, stop at snug'} size={8} color={stripped ? colors.red : colors.gold} />
      <Cross x={56} y={40} r={7} on={stripped} />
    </G>
  );
}

/** Cross-section: short screw only reaches the jamb; a 3-in screw crosses the shim gap into the stud. */
function Hf5LongScrew({ t }: VP) {
  const T = t % 7;
  const drive = eseg(T, 2, 4.5);
  const pullIn = eseg(T, 4, 5);
  return (
    <G>
      <Rect x={120 - pullIn * 3} y={10} width={70} height={120} fill={WOOD} stroke={OUT} strokeWidth={2} />
      <Lbl x={155} y={70} text="STUD" size={8} color={WOOD_DARK} bg="rgba(255,255,255,0.7)" />
      <Rect x={90 - pullIn * 3} y={10} width={24} height={120} fill="#3A3028" />
      <Lbl x={102} y={140} text="shim gap" size={7} />
      <Rect x={60 - pullIn * 3} y={10} width={30} height={120} fill="#E8D2A8" stroke={OUT} strokeWidth={2} />
      <Lbl x={75} y={140} text="jamb" size={7} />
      <Rect x={50 - pullIn * 3} y={30} width={10} height={90} fill={BRASS} stroke={OUT} strokeWidth={1.5} />
      {/* short stripped screw */}
      <Path d="M44 50 H80" stroke={STEEL} strokeWidth={4} />
      <Rect x={40} y={44} width={6} height={12} fill={STEEL} stroke={OUT} strokeWidth={1} />
      {T < 1.9 && <Lbl x={40} y={30} text="spins: stripped" size={7} color={colors.red} />}
      {/* long screw */}
      <Path d={`M${44 - pullIn * 3} 96 H${44 + 30 + drive * 100 - pullIn * 3}`} stroke={BRASS} strokeWidth={4} />
      <Rect x={40 - pullIn * 3} y={90} width={6} height={12} fill={BRASS} stroke={OUT} strokeWidth={1} />
      <Lbl x={34} y={116} text="3-in screw" size={7} color={colors.gold} />
      {drive > 0.95 && <Check x={180} y={96} r={7} />}
      <Lbl x={100} y={8} text="hole nearest the doorstop" size={7} color={colors.gold} />
    </G>
  );
}

/** Nail set drives the pin up, grease, back in. */
function Hf5Pin({ t }: VP) {
  const T = t % 9;
  const up = eseg(T, 0.5, 2.5) * 34;
  const out = eseg(T, 2.8, 3.6);
  const greased = T > 4.4;
  const back = eseg(T, 5.4, 6.4);
  const down = eseg(T, 6.6, 8);
  const pinY = out < 1 ? 30 - up - out * 30 : back < 1 ? -30 : 30 - 34 * (1 - down);
  const pinX = out > 0.99 && back < 0.99 ? 150 : 80;
  const tap = T < 2.5 && T % 0.5 < 0.15;
  return (
    <G>
      <Rect x={44} y={30} width={30} height={90} fill={BRASS} {...ST} strokeWidth={2} />
      <Rect x={86} y={30} width={30} height={90} fill={BRASS} {...ST} strokeWidth={2} />
      {[0, 1, 2, 3, 4].map((k) => (
        <Rect key={k} x={72} y={30 + k * 18} width={16} height={18} rx={3} fill={k % 2 ? '#C8A040' : BRASS} stroke={OUT} strokeWidth={1.5} />
      ))}
      {pinX === 150 ? (
        <G>
          <Rect x={110} y={70} width={70} height={6} rx={2} fill={greased ? '#DDE6F0' : '#7A8590'} stroke={OUT} strokeWidth={1} />
          <Ellipse cx={108} cy={73} rx={4} ry={8} fill={STEEL} stroke={OUT} strokeWidth={1.5} />
          {greased && <Lbl x={145} y={92} text="white lithium grease" size={7} color={colors.blue} />}
        </G>
      ) : (
        <Ellipse cx={80} cy={pinY + 0} rx={9} ry={4.5} fill={STEEL} {...ST} strokeWidth={2} />
      )}
      {T < 2.6 && (
        <G>
          <Path d="M78 120 L82 120 L84 134 L76 134 Z" fill="#5D6B78" stroke={OUT} strokeWidth={1.2} />
          <G transform={`translate(80 ${tap ? 138 : 146})`}>
            <Rect x={-12} y={0} width={24} height={7} fill={STEEL} stroke={OUT} strokeWidth={1.5} />
          </G>
          <Lbl x={140} y={130} text="tap up from below" size={7} color={colors.gold} />
        </G>
      )}
      {T > 6.4 && <Lbl x={150} y={40} text="tap it back down" size={7} color={colors.gold} />}
      <Lbl x={100} y={10} text="one hinge at a time" size={8} color={colors.gold} />
    </G>
  );
}

/** Marker on the latch shows it hits low; file the opening; bigger misses move the plate. */
function Hf5Strike({ t }: VP) {
  const T = t % 8;
  const marked = T > 1.2;
  const file = eseg(T, 3, 6) * 10;
  return (
    <G>
      <Rect x={60} y={10} width={80} height={130} fill="#F2EEE6" {...ST} strokeWidth={2} />
      <Rect x={76} y={30} width={48} height={94} rx={6} fill={BRASS} {...ST} />
      <Rect x={88} y={62} width={24} height={22 + file} rx={2} fill="#2A2320" stroke={OUT} strokeWidth={1.2} />
      {marked && <Rect x={89} y={78} width={22} height={14} rx={4} fill="#E05A8F" opacity={0.75} />}
      {T > 3 && T < 6 && (
        <G transform={`translate(${100 + Math.sin(T * 12) * 12} ${84 + file})`}>
          <Rect x={-20} y={-3} width={40} height={6} fill="#7A8590" stroke={OUT} strokeWidth={1} />
        </G>
      )}
      <Lbl x={170} y={84} text="latch hits" size={7} color="#E05A8F" />
      <Lbl x={170} y={98} text="here" size={7} color="#E05A8F" />
      <Lbl x={30} y={60} text="up to" size={7} />
      <Lbl x={30} y={74} text="1/8 in:" size={7} />
      <Lbl x={30} y={88} text="file it" size={7} color={colors.green} />
      <Lbl x={100} y={146} text="more? move the strike plate" size={7} color={colors.gold} />
      <Check x={170} y={120} r={7} on={T > 6} />
    </G>
  );
}

/** Switch off, cool, read MAX, LED in. */
function Hf5Bulb({ t }: VP) {
  const T = t % 10;
  const ph = phaseOf(T, [2, 4.5, 7.5, 10]);
  const heat = ph === 0 ? 1 : ph === 1 ? 1 - seg(T, 2, 4.3) : 0;
  const lit = ph === 3 && T > 8.2;
  return (
    <G>
      <Rect x={0} y={0} width={200} height={150} fill={ph === 0 || lit ? '#EAE4D8' : '#B7AF9F'} />
      <Rect x={84} y={0} width={32} height={22} fill="#3A3F45" stroke={OUT} strokeWidth={1.5} />
      <Rect x={74} y={22} width={52} height={14} rx={3} fill="#F4F1EA" stroke={OUT} strokeWidth={1.5} />
      <Txt x={100} y={32} text="MAX 60W" size={8} color={colors.red} />
      <Rect x={92} y={36} width={16} height={12} fill={CHROME} stroke={OUT} strokeWidth={1.5} />
      <Circle cx={100} cy={64} r={18} fill={lit ? '#FFE082' : heat > 0.3 ? `rgba(255,160,100,${0.4 + heat * 0.5})` : '#F4F4F0'} {...ST} />
      {lit && <Circle cx={100} cy={64} r={34} fill="rgba(255,220,120,0.3)" />}
      {/* switch */}
      <Rect x={18} y={50} width={22} height={36} rx={4} fill="#F4F1EA" stroke={OUT} strokeWidth={1.5} />
      <Rect x={24} y={ph === 0 || lit ? 54 : 68} width={10} height={12} rx={2} fill="#E8E2D6" stroke={OUT} strokeWidth={1.5} />
      {ph === 2 && (
        <G>
          <Rect x={130} y={50} width={60} height={34} rx={5} fill="#1E252C" />
          <Txt x={160} y={63} text="100 W" size={8} />
          <Cross x={182} y={52} r={6} />
          <Rect x={130} y={92} width={60} height={34} rx={5} fill="#1E252C" />
          <Txt x={160} y={105} text="LED 9 W" size={8} />
          <Txt x={160} y={117} text="60 W equiv" size={7} color={colors.textDim} />
          <Check x={182} y={94} r={6} />
        </G>
      )}
      <Steps labels={['Off', 'Cool', 'Read MAX', 'Snug']} active={ph} x={4} y={130} w={45} />
    </G>
  );
}

const HOUSE_ROOMS = [
  { x: 14, y: 30, w: 58, h: 36, n: 'bed' },
  { x: 72, y: 30, w: 56, h: 36, n: 'hall' },
  { x: 128, y: 30, w: 58, h: 36, n: 'bed' },
  { x: 14, y: 66, w: 70, h: 36, n: 'kitchen' },
  { x: 84, y: 66, w: 102, h: 36, n: 'living' },
  { x: 14, y: 102, w: 172, h: 32, n: 'basement' },
];

/** Smoke alarms pop into each bedroom, the hall and every level; CO outside bedrooms and every level. */
function Hf5Alarms({ t }: VP) {
  const T = t % 8;
  const smoke = [
    [43, 34],
    [100, 34],
    [157, 34],
    [150, 70],
    [100, 106],
  ];
  const co = [
    [112, 52],
    [130, 88],
    [60, 120],
  ];
  return (
    <G>
      <Polygon points="8,30 100,4 192,30" fill="#8A4A32" stroke={OUT} strokeWidth={2} />
      {HOUSE_ROOMS.map((r, i) => (
        <G key={i}>
          <Rect x={r.x} y={r.y} width={r.w} height={r.h} fill={r.n === 'bed' ? '#E8E0F0' : r.n === 'basement' ? '#CFC6B6' : '#F2EEE6'} stroke={OUT} strokeWidth={1.5} />
          <Txt x={r.x + r.w / 2} y={r.y + r.h - 4} text={r.n} size={7} color="#5D6B78" />
        </G>
      ))}
      <Rect x={18} y={88} width={20} height={12} fill="#3A3F45" />
      {smoke.map(([x, y], i) => {
        const k = eseg(T, 0.3 + i * 0.6, 0.6 + i * 0.6);
        return k > 0 ? <Circle key={i} cx={x} cy={y} r={5 * k} fill="#FFFFFF" stroke={OUT} strokeWidth={1.5} /> : null;
      })}
      {co.map(([x, y], i) => {
        const k = eseg(T, 3.6 + i * 0.6, 3.9 + i * 0.6);
        return k > 0 ? (
          <G key={i}>
            <Circle cx={x} cy={y} r={6 * k} fill="#E8F0F8" stroke={colors.blue} strokeWidth={1.5} />
            {k > 0.9 && <Txt x={x} y={y + 2.5} text="CO" size={5} color={colors.blue} />}
          </G>
        ) : null;
      })}
      <Cross x={40} y={74} r={6} on={T > 2.8} />
      <Lbl x={100} y={144} text={T < 3.4 ? 'smoke: each bedroom, hall, every level' : 'CO: outside bedrooms, every level'} size={7} color={T < 3.4 ? colors.text : colors.blue} />
    </G>
  );
}

/** Hold TEST, it beeps; chirp means battery; date on the back. */
function Hf5AlarmCare({ t }: VP) {
  const T = t % 9;
  const ph = phaseOf(T, [3, 6, 9]);
  const hold = seg(T, 0.4, 1.8);
  const beep = ph === 0 && T > 1.8;
  return (
    <G>
      <Circle cx={60} cy={66} r={40} fill="#F4F4F0" {...ST} />
      <Circle cx={60} cy={66} r={14} fill={beep ? colors.green : '#E05A4F'} {...ST} strokeWidth={2} />
      <Txt x={60} y={69} text="TEST" size={7} color="#FFFFFF" />
      {ph === 0 && hold > 0 && hold < 1 && <Circle cx={60} cy={66} r={19} fill="none" stroke={colors.gold} strokeWidth={4} strokeDasharray={`${hold * 120} 200`} />}
      {beep && <Circle cx={60} cy={66} r={48 + (T % 0.4) * 20} fill="none" stroke={colors.red} strokeWidth={2} />}
      {ph === 1 && (
        <G>
          <Lbl x={60} y={14} text="chirp! = low battery" size={7} color={colors.red} />
          <Rect x={130} y={40} width={30} height={44} rx={4} fill="#3A3F45" stroke={OUT} strokeWidth={1.5} />
          <Rect x={130} y={58} width={30} height={12} fill={colors.gold} />
          <Txt x={145} y={67} text="9V" size={8} color={OUT} />
          <Arrow x1={130} y1={62} x2={104} y2={62} color={colors.green} w={2} />
        </G>
      )}
      {ph === 2 && (
        <G>
          <Rect x={120} y={36} width={70} height={46} rx={8} fill="#F4F4F0" stroke={OUT} strokeWidth={1.5} />
          <Txt x={155} y={54} text="MFD 2014" size={9} color={colors.red} />
          <Txt x={155} y={70} text="10+ yrs: replace" size={7} color={OUT} />
        </G>
      )}
      <Lbl x={100} y={124} text={['press and hold: test monthly', 'never just pull the battery', 'smoke alarm: replace at 10 yrs'][ph]} size={8} color={colors.gold} />
      <Lbl x={100} y={140} text="CO alarm: per maker, ~5-7 yrs" size={7} />
    </G>
  );
}

/** Extra lesson visuals. Key = the `visual` id used on a LessonSlide. */
export const homeBVisuals: Record<string, ComponentType<VP>> = {
  hf4FaucetTypes: Hf4FaucetTypes,
  hf4WaterOff: Hf4WaterOff,
  hf4Strip: Hf4Strip,
  hf4Rebuild: Hf4Rebuild,
  hf4StripCaulk: Hf4StripCaulk,
  hf4TubeNozzle: Hf4TubeNozzle,
  hf4Bead: Hf4Bead,
  hf5Gaps: Hf5Gaps,
  hf5Screws: Hf5Screws,
  hf5LongScrew: Hf5LongScrew,
  hf5Pin: Hf5Pin,
  hf5Strike: Hf5Strike,
  hf5Bulb: Hf5Bulb,
  hf5Alarms: Hf5Alarms,
  hf5AlarmCare: Hf5AlarmCare,
};
