import { useRef, type ReactNode } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useGlossary } from '@/src/components/Glossary';

export const DRIVE_DOMAIN = 'manual-driving';
const TAP_MS = 380;
const TAP_PX = 9;

type Handlers = Record<string, unknown>;

/**
 * Hover (mouse) or quick tap (touch) on a point of a view -> glossary card.
 * `info(x, y)` maps a point inside the view to a glossary key (or null).
 * Holds and drags (>380 ms or >9 px) never show a card.
 */
export function useInfoPoint(info: (x: number, y: number) => string | null): Handlers {
  const g = useGlossary();
  const infoRef = useRef(info);
  infoRef.current = info;
  const down = useRef<{ t: number; x: number; y: number; moved: boolean; px: number; py: number } | null>(null);
  const origin = useRef({ x: 0, y: 0 });

  const handlers: Handlers = {
    onStartShouldSetResponder: () => true,
    onResponderTerminationRequest: () => true,
    onResponderGrant: (e: { nativeEvent: { pageX: number; pageY: number; locationX: number; locationY: number } }) => {
      const ne = e.nativeEvent;
      origin.current = { x: ne.pageX - ne.locationX, y: ne.pageY - ne.locationY };
      down.current = { t: Date.now(), x: ne.locationX, y: ne.locationY, px: ne.pageX, py: ne.pageY, moved: false };
    },
    onResponderMove: (e: { nativeEvent: { pageX: number; pageY: number } }) => {
      const d = down.current;
      if (d && Math.hypot(e.nativeEvent.pageX - d.px, e.nativeEvent.pageY - d.py) > TAP_PX) d.moved = true;
    },
    onResponderRelease: () => {
      const d = down.current;
      down.current = null;
      if (!d || d.moved || Date.now() - d.t > TAP_MS) return;
      const k = infoRef.current(d.x, d.y);
      if (k) g.show(k, { where: 'top', domain: DRIVE_DOMAIN });
    },
    onResponderTerminate: () => {
      down.current = null;
    },
  };
  if (Platform.OS === 'web') {
    handlers.onPointerMove = (e: { pointerType: string; buttons: number; clientX: number; clientY: number; currentTarget: HTMLElement }) => {
      if (e.pointerType !== 'mouse') return;
      if (e.buttons) return g.hide();
      const r = e.currentTarget.getBoundingClientRect();
      const k = infoRef.current(e.clientX - r.left, e.clientY - r.top);
      if (k) g.hover(k, { where: 'top', domain: DRIVE_DOMAIN });
      else g.hide();
    };
    handlers.onPointerLeave = (e: { pointerType: string }) => {
      if (e.pointerType === 'mouse') g.hide();
    };
  }
  return handlers;
}

/** Transparent layer over a gauge or scene that gives hover/tap definitions. Put it after the content. */
export function InfoLayer({ info }: { info: (x: number, y: number) => string | null }) {
  const h = useInfoPoint(info);
  return <View style={StyleSheet.absoluteFill} {...(h as object)} />;
}

/** Wrap a whole readout: hover/tap anywhere on it shows the definition for `k`. */
export function Tip({ k, children, style }: { k: string; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const h = useInfoPoint(() => k);
  return (
    <View style={style}>
      {children}
      <View style={StyleSheet.absoluteFill} {...(h as object)} />
    </View>
  );
}
