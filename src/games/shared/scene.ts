import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useGlossary } from '@/src/components/Glossary';
import { Platform, type GestureResponderEvent, type LayoutChangeEvent, type ViewProps } from 'react-native';

type MeasurableNode = {
  getBoundingClientRect?: () => { left: number; top: number };
  measureInWindow?: (cb: (x: number, y: number, w: number, h: number) => void) => void;
};

export type Pt = { x: number; y: number };

/**
 * How an SVG with `viewBox="0 0 vbW vbH"` (default preserveAspectRatio = xMidYMid meet)
 * maps into a W×H box. Use the same numbers for drawing and for hit-testing, so a
 * finger lands exactly where the art is.
 */
export function fitViewBox(W: number, H: number, vbW: number, vbH: number) {
  const s = Math.min(W / vbW, H / vbH) || 1;
  const ox = (W - vbW * s) / 2;
  const oy = (H - vbH * s) / 2;
  return {
    s,
    ox,
    oy,
    toVB: (px: number, py: number): Pt => ({ x: (px - ox) / s, y: (py - oy) / s }),
  };
}

type DragCallbacks = {
  /** Return true to claim this touch (start a drag). Point is in viewBox units. */
  onDown?: (p: Pt) => boolean | void;
  onMove?: (p: Pt) => void;
  onUp?: (p: Pt) => void;
  /**
   * What is under this point? Return a glossary key (src/lib/glossary.ts) for a tool, part or
   * term, or nothing. A quick tap, or a mouse hover, shows its definition. Holding or dragging
   * never does.
   */
  info?: (p: Pt) => string | null | undefined;
};

const TAP_MS = 380;
const TAP_PX = 9;

/**
 * Pointer/touch tracking for an interactive SVG scene. Attach `bind` to the View that
 * wraps the <Svg>. Coordinates come back in viewBox units. Works with mouse on web
 * (no text selection, no lost drags) and touch on native; refuses to give the gesture
 * up to a parent ScrollView mid-drag.
 */
export function useSceneDrag(vbW: number, vbH: number, cb: DragCallbacks, enabled = true) {
  const ref = useRef<any>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const origin = useRef({ x: 0, y: 0 });
  const sizeRef = useRef(size);
  const vbRef = useRef({ w: vbW, h: vbH });
  const cbRef = useRef(cb);
  const enabledRef = useRef(enabled);
  const active = useRef(false);
  const last = useRef<Pt>({ x: 0, y: 0 });
  const gl = useGlossary();
  const glRef = useRef(gl);
  const press = useRef({ t: 0, p: { x: 0, y: 0 }, moved: 0 });
  const hoverKey = useRef<string | null>(null);
  const hoverNode = useRef<unknown>(null);
  useLayoutEffect(() => {
    cbRef.current = cb;
    enabledRef.current = enabled;
    sizeRef.current = size;
    vbRef.current = { w: vbW, h: vbH };
    glRef.current = gl;
  });

  // desktop: hovering an item with the mouse (no button down) shows its definition
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const node = ref.current as (HTMLElement & { addEventListener: HTMLElement['addEventListener'] }) | null;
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
      const f = fitViewBox(w, h, vbRef.current.w, vbRef.current.h);
      const key = cbRef.current.info(f.toVB(e.clientX - r.left, e.clientY - r.top)) ?? null;
      if (key === hoverKey.current) return;
      hoverKey.current = key;
      if (key) glRef.current.hover(key, { where: 'top' });
      else glRef.current.hide();
    });
    node.addEventListener('pointerleave', clear);
    node.addEventListener('pointerdown', clear);
  });

  const measure = useCallback(() => {
    const node = ref.current as MeasurableNode | null;
    if (!node) return;
    if (Platform.OS === 'web' && node.getBoundingClientRect) {
      const r = node.getBoundingClientRect();
      origin.current = { x: r.left, y: r.top };
      return;
    }
    node.measureInWindow?.((x, y) => {
      origin.current = { x, y };
    });
  }, []);

  const toLocal = useCallback(
    (e: GestureResponderEvent): Pt => {
      if (Platform.OS === 'web') measure();
      const ne = e.nativeEvent;
      const t = ne.touches && ne.touches.length ? ne.touches[0] : ne;
      const { w, h } = sizeRef.current;
      const f = fitViewBox(w, h, vbW, vbH);
      return f.toVB(t.pageX - origin.current.x, t.pageY - origin.current.y);
    },
    [measure, vbW, vbH],
  );

  const onLayout = useCallback(
    (e: LayoutChangeEvent) => {
      const { width, height } = e.nativeEvent.layout;
      setSize({ w: Math.round(width), h: Math.round(height) });
      measure();
      // native measure is async and layout may still be settling
      setTimeout(measure, 50);
    },
    [measure],
  );

  const bind: ViewProps & { ref: typeof ref; dataSet: Record<string, string> } = useMemo(
    () => ({
      ref,
      onLayout,
      // web: global CSS turns off browser scroll/zoom gestures on [data-forge-scene]
      dataSet: { forgeScene: '1' },
      onStartShouldSetResponder: () => enabledRef.current,
      onMoveShouldSetResponder: () => enabledRef.current,
      onStartShouldSetResponderCapture: () => enabledRef.current,
      onMoveShouldSetResponderCapture: () => active.current,
      onResponderTerminationRequest: () => false,
      onResponderGrant: (e: GestureResponderEvent) => {
        if (Platform.OS !== 'web') measure();
        const p = toLocal(e);
        last.current = p;
        press.current = { t: Date.now(), p, moved: 0 };
        const claimed = cbRef.current.onDown?.(p);
        active.current = claimed !== false;
      },
      onResponderMove: (e: GestureResponderEvent) => {
        const p = toLocal(e);
        last.current = p;
        const s = fitViewBox(sizeRef.current.w, sizeRef.current.h, vbW, vbH).s;
        press.current.moved = Math.max(press.current.moved, Math.hypot(p.x - press.current.p.x, p.y - press.current.p.y) * s);
        if (!active.current) return;
        cbRef.current.onMove?.(p);
      },
      onResponderRelease: () => {
        // a quick tap that barely moved is a question, not a drag: show what it is
        const pr = press.current;
        if (cbRef.current.info && pr.moved < TAP_PX && Date.now() - pr.t < TAP_MS) {
          const key = cbRef.current.info(pr.p);
          if (key) glRef.current.show(key, { where: 'top' });
        }
        if (!active.current) return;
        active.current = false;
        cbRef.current.onUp?.(last.current);
      },
      onResponderTerminate: () => {
        if (!active.current) return;
        active.current = false;
        cbRef.current.onUp?.(last.current);
      },
    }),
    [measure, onLayout, toLocal, vbW, vbH],
  );

  return { bind, size, fit: fitViewBox(size.w, size.h, vbW, vbH) };
}

/** requestAnimationFrame loop. `step(dt, t)` runs every frame; the component re-renders each frame while `running`. */
export function useGameLoop(step: (dt: number, t: number) => void, running = true) {
  const [, setFrame] = useState(0);
  const stepRef = useRef(step);
  const runRef = useRef(running);
  useLayoutEffect(() => {
    stepRef.current = step;
    runRef.current = running;
  });
  useEffect(() => {
    let raf = 0;
    let last = 0;
    let t = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      t += dt;
      stepRef.current(dt, t);
      if (runRef.current) setFrame((f) => (f + 1) % 1e9);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
}

/** Accumulates rotation of a finger around a centre. Positive = clockwise on screen. */
export class RotaryTracker {
  private lastA: number | null = null;
  total = 0;
  start(p: Pt, c: Pt) {
    this.lastA = Math.atan2(p.y - c.y, p.x - c.x);
  }
  /** Returns the signed angle delta in radians since the last call (clockwise positive). */
  move(p: Pt, c: Pt, minRadius = 0) {
    if (Math.hypot(p.x - c.x, p.y - c.y) < minRadius) return 0;
    const a = Math.atan2(p.y - c.y, p.x - c.x);
    if (this.lastA === null) {
      this.lastA = a;
      return 0;
    }
    let d = a - this.lastA;
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    this.lastA = a;
    this.total += d;
    return d;
  }
  end() {
    this.lastA = null;
  }
}

export const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Segment intersection test; returns params (t on ab, u on cd) or null. */
export function segHit(a: Pt, b: Pt, c: Pt, d: Pt): { t: number; u: number } | null {
  const r = { x: b.x - a.x, y: b.y - a.y };
  const s = { x: d.x - c.x, y: d.y - c.y };
  const den = r.x * s.y - r.y * s.x;
  if (Math.abs(den) < 1e-9) return null;
  const t = ((c.x - a.x) * s.y - (c.y - a.y) * s.x) / den;
  const u = ((c.x - a.x) * r.y - (c.y - a.y) * r.x) / den;
  if (t < 0 || t > 1 || u < 0 || u > 1) return null;
  return { t, u };
}

export function pointInPoly(p: Pt, poly: Pt[]) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i];
    const b = poly[j];
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}
