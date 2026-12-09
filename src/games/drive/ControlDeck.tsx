import { useRef, type ReactNode } from 'react';
import { GestureResponderEvent, Platform, StyleSheet, Text, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { colors, fonts } from '@/src/theme';
import { useGlossary } from '@/src/components/Glossary';
import { DRIVE_DOMAIN } from './Tip';
import type { DriveInputs, Gear } from './physics';

type PedalId = 'clutch' | 'brake' | 'gas';
type ButtonId = string;
type R = { x: number; y: number; w: number; h: number };

type Props = {
  width: number;
  height: number;
  inputs: DriveInputs;
  gear: Gear;
  /** forward gears; default 2 */
  gears?: number;
  engineOn: boolean;
  cranking: boolean;
  onStart: () => void;
  onGear: (g: Gear) => void;
  onHandbrake: () => void;
  onPedal?: () => void;
};

const OUT = '#0C1014';
const PAD = 22;

function layout(W: number, H: number, gears: number) {
  const gap = 10;
  const pw = Math.max(58, Math.min(96, W * 0.17));
  const ph = H - 20;
  const clutch: R = { x: gap, y: 10, w: pw, h: ph };
  const gas: R = { x: W - gap - pw, y: 10, w: pw, h: ph };
  const brake: R = { x: gas.x - gap - pw, y: 10 + ph * 0.12, w: pw, h: ph * 0.88 };
  const cx0 = clutch.x + pw + gap;
  const cw = brake.x - gap - cx0;
  const gh = Math.min(48, (H - 20) * 0.24);
  const sb = Math.min(64, cw * 0.5, H * 0.32);
  const start: R = { x: cx0 + (cw - sb) / 2, y: 10, w: sb, h: sb };
  const gy = start.y + sb + 10;
  const gw = (cw - 12) / 3;
  const buttons: Record<ButtonId, R> = { start };
  let gBottom = gy + gh;
  if (gears <= 2) {
    buttons.g0 = { x: cx0, y: gy, w: gw, h: gh };
    buttons.g1 = { x: cx0 + gw + 6, y: gy, w: gw, h: gh };
    buttons.g2 = { x: cx0 + 2 * (gw + 6), y: gy, w: gw, h: gh };
  } else {
    // H-pattern: odd gears on top, even below, neutral on the left spanning both rows
    const cols = Math.ceil(gears / 2) + 1;
    const cwid = (cw - 5 * (cols - 1)) / cols;
    const rh = Math.min(40, (H - gy - 10 - 40) / 2 - 3);
    buttons.g0 = { x: cx0, y: gy, w: cwid, h: rh * 2 + 6 };
    for (let g = 1; g <= gears; g++) {
      const col = Math.ceil(g / 2);
      buttons[`g${g}`] = { x: cx0 + col * (cwid + 5), y: g % 2 ? gy : gy + rh + 6, w: cwid, h: rh };
    }
    gBottom = gy + rh * 2 + 6;
  }
  buttons.hb = { x: cx0, y: gBottom + 10, w: cw, h: Math.max(gears <= 2 ? 36 : 30, H - (gBottom + 10) - 10) };
  return { pedals: { clutch, brake, gas } as Record<PedalId, R>, buttons };
}

const inside = (r: R, x: number, y: number) => x >= r.x - 6 && x <= r.x + r.w + 6 && y >= r.y - 6 && y <= r.y + r.h + 6;

type Touch = { identifier: number | string; pageX: number; pageY: number };

export function ControlDeck({ width: W, height: H, inputs, gear, gears = 2, engineOn, cranking, onStart, onGear, onHandbrake, onPedal }: Props) {
  const L = layout(W, H, gears);
  const origin = useRef({ x: 0, y: 0 });
  const owners = useRef(new Map<string, PedalId | null>());
  const g = useGlossary();
  // glossary: a quick, still touch on a control shows its definition; holds and drags never do
  const taps = useRef(new Map<string, { t: number; x: number; y: number; moved: boolean; key: string | null }>());

  const keyAt = (x: number, y: number): string | null => {
    for (const p of ['clutch', 'brake', 'gas'] as PedalId[]) if (inside(L.pedals[p], x, y)) return p === 'brake' ? 'brake-pedal' : p;
    for (const b of Object.keys(L.buttons) as ButtonId[]) {
      if (!inside(L.buttons[b], x, y)) continue;
      return b === 'start' ? 'ignition' : b === 'hb' ? 'handbrake' : b === 'g0' ? 'neutral' : 'gear-stick';
    }
    return null;
  };

  const setPedal = (id: PedalId, y: number) => {
    const r = L.pedals[id];
    const v = Math.max(0, Math.min(1, (y - r.y - PAD / 2) / (r.h - PAD)));
    if (id === 'clutch') inputs.clutch = v;
    else if (id === 'gas') inputs.throttle = v;
    else inputs.brake = v;
    onPedal?.();
  };

  const press = (b: ButtonId) => {
    if (b === 'start') onStart();
    else if (b === 'hb') onHandbrake();
    else onGear(Number(b.slice(1)) as Gear);
  };

  const sync = (touches: Touch[]) => {
    const seen = new Set<string>();
    for (const t of touches) {
      const id = String(t.identifier);
      seen.add(id);
      const x = t.pageX - origin.current.x;
      const y = t.pageY - origin.current.y;
      const tap = taps.current.get(id);
      if (tap) {
        if (Math.hypot(x - tap.x, y - tap.y) > 9) tap.moved = true;
      } else taps.current.set(id, { t: Date.now(), x, y, moved: false, key: keyAt(x, y) });
      if (!owners.current.has(id)) {
        let owner: PedalId | null = null;
        for (const p of ['clutch', 'brake', 'gas'] as PedalId[]) if (inside(L.pedals[p], x, y)) owner = p;
        if (!owner) for (const b of Object.keys(L.buttons) as ButtonId[]) if (inside(L.buttons[b], x, y)) press(b);
        owners.current.set(id, owner);
      }
      const owner = owners.current.get(id);
      if (owner) setPedal(owner, y);
    }
    for (const [id, owner] of owners.current) {
      if (seen.has(id)) continue;
      owners.current.delete(id);
      const tap = taps.current.get(id);
      taps.current.delete(id);
      if (tap && tap.key && !tap.moved && Date.now() - tap.t < 380) g.show(tap.key, { where: 'top', domain: DRIVE_DOMAIN });
      if (owner === 'gas') inputs.throttle = 0;
      if (owner === 'brake') inputs.brake = 0;
    }
  };

  const touchesOf = (e: GestureResponderEvent): Touch[] => {
    const ne = e.nativeEvent;
    if (ne.touches && ne.touches.length) return ne.touches as unknown as Touch[];
    return [{ identifier: 'mouse', pageX: ne.pageX, pageY: ne.pageY }];
  };

  return (
    <View
      style={[styles.deck, { width: W, height: H }]}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={(e) => {
        const ne = e.nativeEvent;
        origin.current = { x: ne.pageX - ne.locationX, y: ne.pageY - ne.locationY };
        owners.current.clear();
        taps.current.clear();
        g.hide();
        sync(touchesOf(e));
      }}
      onResponderMove={(e) => sync(touchesOf(e))}
      onResponderRelease={() => sync([])}
      onResponderTerminate={() => sync([])}
      {...(Platform.OS === 'web'
        ? ({
            onPointerMove: (e: { pointerType: string; buttons: number; clientX: number; clientY: number; currentTarget: HTMLElement }) => {
              if (e.pointerType !== 'mouse') return;
              if (e.buttons) return g.hide();
              const r = e.currentTarget.getBoundingClientRect();
              const k = keyAt(e.clientX - r.left, e.clientY - r.top);
              if (k) g.hover(k, { where: 'top', domain: DRIVE_DOMAIN });
              else g.hide();
            },
            onPointerLeave: (e: { pointerType: string }) => {
              if (e.pointerType === 'mouse') g.hide();
            },
          } as object)
        : null)}
    >
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Pedal r={L.pedals.clutch} value={inputs.clutch} label="CLUTCH" color={colors.blue} shadow={colors.blueShadow} />
        <Pedal r={L.pedals.brake} value={inputs.brake} label="BRAKE" color={colors.red} shadow={colors.redShadow} />
        <Pedal r={L.pedals.gas} value={inputs.throttle} label="GAS" color={colors.green} shadow={colors.greenShadow} />

        <Btn r={L.buttons.start} round color={engineOn ? colors.red : colors.orange} shadow={engineOn ? colors.redShadow : colors.orangeShadow} active={cranking}>
          <Text style={[styles.btnText, { fontSize: 12 }]}>{cranking ? '...' : engineOn ? 'STOP' : 'START'}</Text>
        </Btn>
        {Array.from({ length: gears + 1 }, (_, g) => g).map((g) => {
          const sel = gear === g;
          return (
            <Btn
              key={g}
              r={L.buttons[`g${g}` as ButtonId]}
              color={sel ? colors.gold : colors.surfaceHi}
              shadow={sel ? colors.goldShadow : colors.bgDeep}
              active={sel}
            >
              <Text style={[styles.btnText, { fontFamily: fonts.brand, fontSize: 20, color: sel ? OUT : colors.text }]}>{g === 0 ? 'N' : g}</Text>
            </Btn>
          );
        })}
        <Btn r={L.buttons.hb} color={inputs.handbrake ? colors.red : colors.surfaceHi} shadow={inputs.handbrake ? colors.redShadow : colors.bgDeep} active={inputs.handbrake}>
          <Text style={[styles.btnText, { fontSize: 12 }]}>{inputs.handbrake ? '(P) HANDBRAKE ON' : 'HANDBRAKE OFF'}</Text>
        </Btn>
      </View>
    </View>
  );
}

function Pedal({ r, value, label, color, shadow }: { r: R; value: number; label: string; color: string; shadow: string }) {
  const travel = r.h - PAD;
  const padY = value * travel;
  const padH = Math.min(70, r.h * 0.34);
  return (
    <View style={{ position: 'absolute', left: r.x, top: r.y, width: r.w, height: r.h }}>
      <View style={styles.pedalTrack}>
        <View style={[styles.pedalFill, { height: `${value * 100}%`, backgroundColor: color, opacity: 0.25 }]} />
      </View>
      <View
        style={{
          position: 'absolute',
          left: 4,
          right: 4,
          top: Math.min(r.h - padH - 4, 4 + padY * ((r.h - padH - 8) / travel)),
          height: padH,
        }}
      >
        <Svg width={r.w - 8} height={padH}>
          <Rect x={0} y={5} width={r.w - 8} height={padH - 5} rx={10} fill={shadow} />
          <Rect x={0} y={0} width={r.w - 8} height={padH - 5} rx={10} fill={color} stroke={OUT} strokeWidth={3} />
          {[0.3, 0.5, 0.7].map((f) => (
            <Path key={f} d={`M8,${(padH - 5) * f} L${r.w - 16},${(padH - 5) * f}`} stroke={OUT} strokeWidth={2.5} opacity={0.45} strokeLinecap="round" />
          ))}
        </Svg>
      </View>
      <Text style={styles.pedalLabel}>{label}</Text>
    </View>
  );
}

function Btn({ r, color, shadow, active, round, children }: { r: R; color: string; shadow: string; active?: boolean; round?: boolean; children: ReactNode }) {
  const rad = round ? r.w / 2 : 12;
  return (
    <View style={{ position: 'absolute', left: r.x, top: r.y, width: r.w, height: r.h }}>
      <View style={{ position: 'absolute', left: 0, right: 0, top: 4, bottom: 0, borderRadius: rad, backgroundColor: shadow }} />
      <View
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: active ? 3 : 0,
          bottom: active ? 1 : 4,
          borderRadius: rad,
          backgroundColor: color,
          borderWidth: 3,
          borderColor: OUT,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  deck: {
    backgroundColor: '#161C22',
    borderTopWidth: 3,
    borderColor: OUT,
    userSelect: 'none',
    touchAction: 'none',
  } as object,
  pedalTrack: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 14,
    backgroundColor: '#0E1318',
    borderWidth: 2,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  pedalFill: { width: '100%' },
  pedalLabel: {
    position: 'absolute',
    bottom: 6,
    left: 0,
    right: 0,
    textAlign: 'center',
    fontFamily: fonts.heavy,
    fontSize: 11,
    letterSpacing: 1,
    color: colors.textDim,
  },
  btnText: { fontFamily: fonts.heavy, color: '#FFFFFF', letterSpacing: 0.8, textAlign: 'center' },
});
