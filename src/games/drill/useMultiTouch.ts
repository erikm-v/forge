/* eslint-disable react-hooks/refs -- latest-callback refs, same pattern as shared/scene.ts */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, type GestureResponderEvent, type LayoutChangeEvent, type ViewProps } from 'react-native';
import { useGlossary } from '@/src/components/Glossary';
import { fitViewBox, type Pt } from '../shared/scene';

export type TouchPt = Pt & { id: string };

type Callbacks = {
  onDown: (t: TouchPt) => void;
  onMove: (t: TouchPt) => void;
  onUp: (t: TouchPt) => void;
  /** glossary key of whatever is under this viewBox point; a quick tap or a mouse hover shows it */
  info?: (p: Pt) => string | null | undefined;
};

const TAP_MS = 380;
const TAP_PX = 9;

type RawTouch = { identifier?: number | string; pageX: number; pageY: number };

/**
 * Like `useSceneDrag`, but tracks every finger on the scene separately, so the player can
 * steady the drill with one finger while feathering the trigger with another. A mouse is
 * simply one "finger". Points are reported in viewBox units.
 */
export function useMultiTouch(vbW: number, vbH: number, cb: Callbacks, enabled = true) {
  const ref = useRef<any>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const sizeRef = useRef(size);
  const origin = useRef({ x: 0, y: 0 });
  const cbRef = useRef(cb);
  const enabledRef = useRef(enabled);
  const live = useRef(new Map<string, TouchPt>());
  const press = useRef(new Map<string, { t: number; p: Pt; moved: number }>());
  const gl = useGlossary();
  const glRef = useRef(gl);
  glRef.current = gl;
  const hoverKey = useRef<string | null>(null);
  const hoverNode = useRef<unknown>(null);
  cbRef.current = cb;
  enabledRef.current = enabled;
  sizeRef.current = size;

  // desktop: hovering an item with the mouse (no button down) shows its definition
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const node = ref.current as HTMLElement | null;
    if (!node || !node.addEventListener || hoverNode.current === node) return;
    hoverNode.current = node;
    const clear = () => {
      if (hoverKey.current) glRef.current.hide();
      hoverKey.current = null;
    };
    node.addEventListener('pointermove', (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.buttons !== 0 || !cbRef.current.info) return clear();
      const r = node.getBoundingClientRect();
      const { w, h } = sizeRef.current;
      const key = cbRef.current.info(fitViewBox(w, h, vbW, vbH).toVB(e.clientX - r.left, e.clientY - r.top)) ?? null;
      if (key === hoverKey.current) return;
      hoverKey.current = key;
      if (key) glRef.current.hover(key, { where: 'top' });
      else glRef.current.hide();
    });
    node.addEventListener('pointerleave', clear);
    node.addEventListener('pointerdown', clear);
  });

  const measure = useCallback(() => {
    const node = ref.current;
    if (!node) return;
    if (Platform.OS === 'web' && node.getBoundingClientRect) {
      const r = node.getBoundingClientRect();
      origin.current = { x: r.left, y: r.top };
      return;
    }
    node.measureInWindow?.((x: number, y: number) => {
      origin.current = { x, y };
    });
  }, []);

  const toVB = useCallback(
    (t: RawTouch): TouchPt => {
      const { w, h } = sizeRef.current;
      const p = fitViewBox(w, h, vbW, vbH).toVB(t.pageX - origin.current.x, t.pageY - origin.current.y);
      return { id: String(t.identifier ?? 'm'), x: p.x, y: p.y };
    },
    [vbW, vbH],
  );

  /** Diff the current finger list against what we know: new → down, known → move, gone → up. */
  const sync = useCallback(
    (e: GestureResponderEvent, mode: 'live' | 'end' | 'allUp') => {
      if (Platform.OS === 'web') measure();
      const ne = e.nativeEvent;
      const touches = (ne.touches ?? []) as unknown as readonly RawTouch[];
      const list: readonly RawTouch[] = mode === 'allUp' ? [] : touches.length ? touches : mode === 'live' ? [ne as unknown as RawTouch] : [];
      const endedIds = new Set<string>();
      // On a finger-up event some platforms still list the lifted finger in `touches`.
      if (mode === 'end') ((ne.changedTouches ?? []) as unknown as readonly RawTouch[]).forEach((t) => endedIds.add(String(t.identifier ?? 'm')));
      const seen = new Set<string>();
      for (const raw of list) {
        const p = toVB(raw);
        if (endedIds.has(p.id)) continue;
        seen.add(p.id);
        if (live.current.has(p.id)) {
          const prev = live.current.get(p.id)!;
          if (prev.x !== p.x || prev.y !== p.y) {
            live.current.set(p.id, p);
            const pr = press.current.get(p.id);
            if (pr) pr.moved = Math.max(pr.moved, Math.hypot(p.x - pr.p.x, p.y - pr.p.y) * fitViewBox(sizeRef.current.w, sizeRef.current.h, vbW, vbH).s);
            cbRef.current.onMove(p);
          }
        } else {
          live.current.set(p.id, p);
          press.current.set(p.id, { t: Date.now(), p, moved: 0 });
          cbRef.current.onDown(p);
        }
      }
      for (const [id, p] of [...live.current]) {
        if (!seen.has(id)) {
          live.current.delete(id);
          // a quick tap that barely moved is a question, not a drag: show what it is
          const pr = press.current.get(id);
          press.current.delete(id);
          if (pr && cbRef.current.info && pr.moved < TAP_PX && Date.now() - pr.t < TAP_MS) {
            const key = cbRef.current.info(pr.p);
            if (key) glRef.current.show(key, { where: 'top' });
          }
          cbRef.current.onUp(p);
        }
      }
    },
    [measure, toVB, vbW, vbH],
  );

  const onLayout = useCallback(
    (e: LayoutChangeEvent) => {
      const { width, height } = e.nativeEvent.layout;
      setSize({ w: Math.round(width), h: Math.round(height) });
      measure();
      setTimeout(measure, 50);
    },
    [measure],
  );

  const bind: ViewProps & { ref: typeof ref } = useMemo(
    () => ({
      ref,
      onLayout,
      onStartShouldSetResponder: () => enabledRef.current,
      onMoveShouldSetResponder: () => enabledRef.current,
      onStartShouldSetResponderCapture: () => enabledRef.current,
      onMoveShouldSetResponderCapture: () => live.current.size > 0,
      onResponderTerminationRequest: () => false,
      onResponderGrant: (e: GestureResponderEvent) => {
        if (Platform.OS !== 'web') measure();
        sync(e, 'live');
        return true;
      },
      onResponderStart: (e: GestureResponderEvent) => sync(e, 'live'),
      onResponderMove: (e: GestureResponderEvent) => sync(e, 'live'),
      onResponderEnd: (e: GestureResponderEvent) => sync(e, 'end'),
      onResponderRelease: (e: GestureResponderEvent) => sync(e, 'allUp'),
      onResponderTerminate: (e: GestureResponderEvent) => sync(e, 'allUp'),
      style: Platform.OS === 'web' ? ({ touchAction: 'none', cursor: 'grab', userSelect: 'none' } as object) : undefined,
    }),
    [measure, onLayout, sync],
  );

  return { bind, size, fit: fitViewBox(size.w, size.h, vbW, vbH) };
}
