import { memo } from 'react';
import { Circle, ClipPath, Defs, Ellipse, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import { CELL_BONE, CELL_CAV, CELL_FAT, CELL_MEAT, GLASS, GRATE_Y, PROBE_HANDLE, PROBE_SHAFT, WATER_TOP, type Item, type Palette } from './probeSim';

export const OUT = '#0C1014';

// ------------------------------------------------------------------ colour by temperature
type Stops = [number, string][];
const PAL: Record<Palette, Stops> = {
  beef: [[0, '#8E2232'], [40, '#A42A3A'], [49, '#BC3442'], [54, '#D0545C'], [58, '#DA7A78'], [63, '#C99486'], [70, '#A88C7C'], [82, '#8E7464'], [92, '#6E4A34']],
  patty: [[0, '#A63A4A'], [45, '#B4424E'], [55, '#C2676A'], [63, '#B8857A'], [71, '#9A7C6C'], [82, '#856756'], [92, '#5E3F2C']],
  pork: [[0, '#E39A98'], [45, '#E6A6A0'], [55, '#ECC0B6'], [62, '#F1D6CA'], [68, '#EADBCD'], [80, '#DCC8B0'], [92, '#A9774E']],
  chicken: [[0, '#EFAAA8'], [45, '#F0B6AE'], [58, '#F2CDC0'], [66, '#F4E1D4'], [72, '#F6ECE0'], [84, '#ECDABF'], [92, '#C08A55']],
  fish: [[0, '#EE7F5E'], [40, '#F08C6C'], [50, '#F3A384'], [58, '#F6C0A8'], [63, '#F8D5C4'], [76, '#F0CDB6'], [92, '#C99B70']],
};
function hex(c: string) {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const LUT_STEP = 1.5;
const LUTS: Record<Palette, string[]> = {} as Record<Palette, string[]>;
for (const k of Object.keys(PAL) as Palette[]) {
  const st = PAL[k];
  const out: string[] = [];
  for (let i = 0; i * LUT_STEP <= 100; i++) {
    const t = i * LUT_STEP;
    let a = st[0];
    let b = st[st.length - 1];
    for (let j = 0; j < st.length - 1; j++) if (t >= st[j][0] && t <= st[j + 1][0]) {
      a = st[j];
      b = st[j + 1];
      break;
    }
    const f = b[0] === a[0] ? 0 : Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0])));
    const ca = hex(a[1]);
    const cb = hex(b[1]);
    out.push(`rgb(${ca.map((v, m) => Math.round(v + (cb[m] - v) * f)).join(',')})`);
  }
  LUTS[k] = out;
}
export const tempColor = (pal: Palette, t: number) => {
  const l = LUTS[pal];
  return l[Math.max(0, Math.min(l.length - 1, Math.round(t / LUT_STEP)))];
};
const FAT_COLD = '#F3E6CF';
const FAT_HOT = '#F2D29A';
const fatColor = (t: number) => (t > 55 ? FAT_HOT : FAT_COLD);

export function outlinePath(it: Item) {
  const { outline } = it.cut;
  return outline.map(([x, y], i) => `${i ? 'L' : 'M'}${(it.x0 + x * it.sc).toFixed(1)} ${(it.y0 - it.lift + y * it.sc).toFixed(1)}`).join(' ') + ' Z';
}

/** the cut in cross-section, coloured by temperature (run-length merged cells, clipped to the outline) */
export const MeatSection = memo(function MeatSection({ it, idx, blind }: { it: Item; idx: number; v: number; blind: boolean }) {
  const { g, cut, sc, x0 } = it;
  const y0 = it.y0 - it.lift;
  const d = outlinePath(it);
  const cw = g.dx * sc;
  const ch = (cut.h / g.ny) * sc;
  const rects: { x: number; y: number; w: number; c: string }[] = [];
  if (!blind) {
    for (let j = 0; j < g.ny; j++) {
      let run: { x: number; w: number; c: string } | null = null;
      for (let i = 0; i < g.nx; i++) {
        const k = j * g.nx + i;
        const ty = g.type[k];
        let c = '';
        if (ty === CELL_MEAT) c = tempColor(cut.palette, g.T[k]);
        else if (ty === CELL_FAT) c = cut.id === 'salmon' ? '#8C99A4' : fatColor(g.T[k]);
        else if (ty === CELL_BONE) c = '#EFE8DA';
        else if (ty === CELL_CAV) c = '#3A2A22';
        if (run && run.c === c && c) run.w += cw;
        else {
          if (run && run.c) rects.push({ ...run, y: y0 + j * ch });
          run = c ? { x: x0 + i * cw, w: cw, c } : null;
        }
      }
      if (run && run.c) rects.push({ ...run, y: y0 + j * ch });
    }
  }
  const crust = Math.min(1, it.cookT / 600);
  const crustCol = cut.palette === 'chicken' ? '#C98A4E' : cut.palette === 'fish' ? '#B97A52' : cut.palette === 'pork' ? '#A86C44' : '#5A3422';
  const outside = cut.palette === 'chicken' ? '#E3B27C' : cut.palette === 'fish' ? '#E39C78' : cut.palette === 'pork' ? '#D7A27C' : '#7A4632';
  const id = `clip${idx}`;
  return (
    <G>
      <Defs>
        <ClipPath id={id}>
          <Path d={d} />
        </ClipPath>
      </Defs>
      {blind ? (
        <G>
          <Path d={d} fill={outside} />
          <G clipPath={`url(#${id})`}>
            {Array.from({ length: Math.ceil((cut.w * sc) / 22) }, (_, i) => (
              <Line key={i} x1={x0 + i * 22} y1={y0 + cut.h * sc} x2={x0 + i * 22 + 26} y2={y0} stroke={crustCol} strokeWidth={5} opacity={0.6} />
            ))}
          </G>
        </G>
      ) : (
        <G clipPath={`url(#${id})`}>
          {rects.map((r, i) => (
            <Rect key={i} x={r.x} y={r.y} width={r.w + 0.6} height={ch + 0.6} fill={r.c} />
          ))}
        </G>
      )}
      <Path d={d} fill="none" stroke={crustCol} strokeWidth={2 + crust * 3} opacity={0.35 + crust * 0.6} strokeLinejoin="round" />
      <Path d={d} fill="none" stroke={OUT} strokeWidth={2} strokeLinejoin="round" />
    </G>
  );
});

// ------------------------------------------------------------------ grill
export function GrillArt({ t, resting }: { t: number; resting: boolean }) {
  return (
    <G>
      {/* lid (ghosted so the food stays visible) */}
      <Path d={`M14 ${GRATE_Y} Q14 168 200 160 Q386 168 386 ${GRATE_Y}`} fill="rgba(60,74,87,0.18)" stroke="#5C6B78" strokeWidth={3} strokeDasharray="10 8" />
      <Rect x={176} y={150} width={48} height={10} rx={4} fill="#3C4A57" stroke={OUT} strokeWidth={2} />
      {/* firebox */}
      <Path d={`M10 ${GRATE_Y} L390 ${GRATE_Y} L372 ${GRATE_Y + 58} Q200 ${GRATE_Y + 70} 28 ${GRATE_Y + 58} Z`} fill="#22282E" stroke={OUT} strokeWidth={3} />
      {Array.from({ length: 16 }, (_, i) => {
        const glow = 0.55 + 0.45 * Math.sin(t * 2.6 + i * 1.9);
        const x = 34 + i * 22.5;
        const c = resting ? '#4A2C22' : `rgb(${Math.round(150 + 105 * glow)},${Math.round(60 + 70 * glow)},${Math.round(20 + 10 * glow)})`;
        return <Ellipse key={i} cx={x} cy={GRATE_Y + 32 + (i % 2) * 7} rx={11} ry={7} fill={c} stroke={OUT} strokeWidth={1.5} />;
      })}
      <Line x1={8} y1={GRATE_Y + 2} x2={392} y2={GRATE_Y + 2} stroke={OUT} strokeWidth={7} strokeLinecap="round" />
      <Line x1={10} y1={GRATE_Y + 2} x2={390} y2={GRATE_Y + 2} stroke="#9AA6B1" strokeWidth={3} strokeDasharray="14 5" />
    </G>
  );
}

export function Board({ it }: { it: Item }) {
  const w = it.cut.w * it.sc + 20;
  const x = it.x0 - 10;
  const y = GRATE_Y - it.lift;
  return (
    <G>
      <Rect x={x} y={y} width={w} height={12} rx={4} fill="#B9783E" stroke={OUT} strokeWidth={2.5} />
      <Line x1={x + 6} y1={y + 6} x2={x + w - 6} y2={y + 6} stroke="#9A6230" strokeWidth={1.5} />
    </G>
  );
}

// ------------------------------------------------------------------ probe
export function ProbeArt({ x, y, held, shown, unitLabel }: { x: number; y: number; held: boolean; shown: string; unitLabel: string }) {
  const top = y - PROBE_SHAFT;
  return (
    <G>
      <Line x1={x} y1={y} x2={x} y2={top} stroke={OUT} strokeWidth={5.5} strokeLinecap="round" />
      <Line x1={x} y1={y - 1} x2={x} y2={top} stroke="#D7DEE5" strokeWidth={2.6} strokeLinecap="round" />
      <Circle cx={x} cy={y} r={2.2} fill={colors.red} stroke={OUT} strokeWidth={1} />
      <Rect x={x - 15} y={top - PROBE_HANDLE} width={30} height={PROBE_HANDLE} rx={9} fill={held ? '#FF9A3D' : colors.orange} stroke={OUT} strokeWidth={2.5} />
      <Rect x={x - 11} y={top - PROBE_HANDLE + 7} width={22} height={16} rx={3} fill="#C9E3B8" stroke={OUT} strokeWidth={1.5} />
      <SvgText x={x} y={top - PROBE_HANDLE + 19} fontSize={10} fontFamily={fonts.heavy} fontWeight="800" fill={OUT} textAnchor="middle">
        {shown}
      </SvgText>
      <SvgText x={x} y={top - 9} fontSize={9} fontFamily={fonts.heavy} fontWeight="800" fill={OUT} textAnchor="middle">
        {unitLabel}
      </SvgText>
    </G>
  );
}

// ------------------------------------------------------------------ ice water glass
export function IceGlass({ t, active }: { t: number; active: boolean }) {
  const { x, y, w, h } = GLASS;
  const cubes = [
    [x + 26, WATER_TOP + 4, 10],
    [x + 70, WATER_TOP + 10, -14],
    [x + 104, WATER_TOP + 2, 22],
    [x + 40, WATER_TOP + 52, 30],
    [x + 92, WATER_TOP + 66, -8],
    [x + 58, WATER_TOP + 104, 12],
  ];
  return (
    <G>
      <Path d={`M${x} ${y} L${x + 10} ${y + h} L${x + w - 10} ${y + h} L${x + w} ${y}`} fill="rgba(158,212,245,0.12)" stroke="#CFE6F5" strokeWidth={3} />
      <Path d={`M${x + 4} ${WATER_TOP} L${x + 12} ${y + h - 3} L${x + w - 12} ${y + h - 3} L${x + w - 4} ${WATER_TOP} Z`} fill="rgba(90,170,230,0.45)" />
      <Path d={`M${x + 4} ${WATER_TOP + Math.sin(t * 2) * 1.5} Q${x + w / 2} ${WATER_TOP + 4} ${x + w - 4} ${WATER_TOP}`} stroke="#E8F4FC" strokeWidth={2} fill="none" />
      {cubes.map(([cx, cy, r], i) => (
        <Rect key={i} x={cx - 13} y={cy - 13 + Math.sin(t * 1.3 + i) * 1.2} width={26} height={26} rx={5} fill="rgba(235,247,255,0.8)" stroke="#9FC8E6" strokeWidth={2} transform={`rotate(${r} ${cx} ${cy})`} />
      ))}
      {active && <Rect x={x + 8} y={WATER_TOP + 6} width={w - 16} height={h - 46} rx={10} fill="none" stroke="#FFFFFF" strokeWidth={2} strokeDasharray="6 6" opacity={0.5 + 0.3 * Math.sin(t * 5)} />}
      <SvgText x={x + w / 2} y={y + h + 22} fontSize={13} fontFamily={fonts.heavy} fontWeight="800" fill={colors.textDim} textAnchor="middle">
        ICE + WATER = 0°C / 32°F
      </SvgText>
    </G>
  );
}

// ------------------------------------------------------------------ chips
export function Chip({ x, y, w, h, label, color, text = OUT, pulse = 0, disabled }: { x: number; y: number; w: number; h: number; label: string; color: string; text?: string; pulse?: number; disabled?: boolean }) {
  return (
    <G opacity={disabled ? 0.45 : 1}>
      {pulse > 0 && <Rect x={x - w / 2 - 4} y={y - h / 2 - 4} width={w + 8} height={h + 8} rx={(h + 8) / 2} fill="none" stroke={color} strokeWidth={2} opacity={pulse} />}
      <Rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={h / 2} fill={color} stroke={OUT} strokeWidth={2.5} />
      <SvgText x={x} y={y + 5} fontSize={14} fontFamily={fonts.heavy} fontWeight="800" fill={text} textAnchor="middle">
        {label}
      </SvgText>
    </G>
  );
}
