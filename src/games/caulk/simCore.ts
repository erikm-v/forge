import type { ComponentType } from 'react';
import type { SfxName } from '@/src/audio/sfx';
import type { Pt } from '../shared/scene';

/** Pure sim helpers shared by the hands-on home-repair scenes (no React Native imports). */

export type Ev =
  | { type: 'sfx'; name: SfxName; vol?: number }
  | { type: 'bad'; text: string }
  | { type: 'good'; text: string }
  | { type: 'info'; text: string }
  | { type: 'fail'; text: string }
  | { type: 'step' }
  | { type: 'win' };

export type BaseSim = {
  t: number;
  ev: Ev[];
  mistakes: number;
  /** 0..1 workmanship, read at the win */
  quality: number;
  done: boolean;
};

export const VBW = 400;
export const VBH = 640;

export function baseSim(): BaseSim {
  return { t: 0, ev: [], mistakes: 0, quality: 1, done: false };
}
export const sfx = (s: BaseSim, name: SfxName, vol?: number) => s.ev.push({ type: 'sfx', name, vol });
export const bad = (s: BaseSim, text: string) => {
  s.mistakes++;
  s.ev.push({ type: 'bad', text });
};
export const good = (s: BaseSim, text: string) => s.ev.push({ type: 'good', text });
export const info = (s: BaseSim, text: string) => s.ev.push({ type: 'info', text });
export const failRun = (s: BaseSim, text: string) => s.ev.push({ type: 'fail', text });
export const stepDone = (s: BaseSim) => s.ev.push({ type: 'step' });
export const winRun = (s: BaseSim) => {
  s.done = true;
  s.ev.push({ type: 'win' });
};

export type Hud = { title: string; hint: string; step: number; total: number; warn?: boolean };

export type SceneDef<S extends BaseSim> = {
  fresh: () => S;
  down: (s: S, p: Pt) => boolean;
  move: (s: S, p: Pt) => void;
  up: (s: S, p: Pt) => void;
  tick: (s: S, dt: number) => void;
  hud: (s: S) => Hud;
  Art: ComponentType<{ s: S; pulse: number }>;
  /** glossary key under a point (hover / quick tap) */
  info?: (s: S, p: Pt) => string | null;
  bg?: string;
};


/** Accumulates rotation of a finger around a centre (clockwise positive). Pure copy of the scene helper. */
export class Rotor {
  private lastA: number | null = null;
  start(p: Pt, c: Pt) {
    this.lastA = Math.atan2(p.y - c.y, p.x - c.x);
  }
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
    return d;
  }
}
