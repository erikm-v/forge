import type { Pt } from './terrain';

/** Zoom/pan camera for a map drawn inside a fixed viewport rect of the scene viewBox. */
export type Cam = { z: number; cx: number; cy: number };
export type ViewRect = { x: number; y: number; w: number; h: number };

/** Scale that fits the whole map into the viewport at zoom 1. */
export function baseScale(view: ViewRect, mw: number, mh: number) {
  return Math.min(view.w / mw, view.h / mh);
}

/** Keep the camera inside the map so no blank paper shows. */
export function clampCam(cam: Cam, view: ViewRect, mw: number, mh: number): Cam {
  const s = baseScale(view, mw, mh) * cam.z;
  const hw = view.w / s / 2;
  const hh = view.h / s / 2;
  const cx = hw * 2 >= mw ? mw / 2 : Math.max(hw, Math.min(mw - hw, cam.cx));
  const cy = hh * 2 >= mh ? mh / 2 : Math.max(hh, Math.min(mh - hh, cam.cy));
  return { z: cam.z, cx, cy };
}

/** SVG transform string placing map units into the scene. */
export function camTransform(cam: Cam, view: ViewRect, mw: number, mh: number) {
  const s = baseScale(view, mw, mh) * cam.z;
  const tx = view.x + view.w / 2 - cam.cx * s;
  const ty = view.y + view.h / 2 - cam.cy * s;
  return { s, tx, ty, str: `translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${s.toFixed(4)})` };
}

export function sceneToMap(p: Pt, cam: Cam, view: ViewRect, mw: number, mh: number): Pt {
  const { s, tx, ty } = camTransform(cam, view, mw, mh);
  return { x: (p.x - tx) / s, y: (p.y - ty) / s };
}

export function mapToScene(p: Pt, cam: Cam, view: ViewRect, mw: number, mh: number): Pt {
  const { s, tx, ty } = camTransform(cam, view, mw, mh);
  return { x: p.x * s + tx, y: p.y * s + ty };
}

export const inRect = (p: Pt, r: ViewRect) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
