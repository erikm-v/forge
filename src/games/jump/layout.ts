import type { Pt } from '../shared/scene';
import type { JumpVariant } from './variants';

export type Mode = 'tall' | 'wide';
export type CarId = 'dead' | 'donor';
export type TargetId = 'deadP' | 'deadN' | 'donorP' | 'donorN' | 'ground';
export type ClampId = 'R0' | 'R1' | 'B0' | 'B1';

export const CLAMPS: ClampId[] = ['R0', 'R1', 'B0', 'B1'];
/** Correct hook-up order. Disconnect is the reverse. */
export const SEQ: TargetId[] = ['deadP', 'donorP', 'donorN', 'ground'];
export const REV: TargetId[] = [...SEQ].reverse();

/** Rope resolution: NPTS particles SEG apart (cable length ≈ 624 units). */
export const NPTS = 40;
export const SEG = 16;

/** Ignition key angles (radians, clockwise from 12 o'clock). */
export const KEY_ON = 0.7;
export const KEY_START = 1.15;
export const KEY_MAX = 1.35;

/** Car drawing box in local units. */
export const CAR_W = 340;
export const CAR_H = 210;

/** Local (car-space) positions of the interactive parts. */
export const LOCAL = {
  pos: { x: 50, y: 54 },
  neg: { x: 124, y: 54 },
  key: { x: 88, y: 162 },
  ground: { x: 298, y: 170 },
};

/** Variant-only spots (car-local). */
export const LOCAL2 = {
  /** remote + post / hybrid jump terminal, in the fuse-box corner */
  post: { x: 222, y: 178 },
  /** hybrid donor 12 V jump terminal, left corner (in reach of the dead car in both layouts) */
  jump: { x: 32, y: 176 },
  /** bare engine lift hook (real ground in the decoy variant) */
  hook: { x: 296, y: 120 },
  /** fuel line runs along y=190 between these x */
  fuelY: 190,
  fuelX: [140, 262] as [number, number],
};

/** Portable jump pack, in its own local units. */
export const PACK = {
  w: 170,
  h: 110,
  pos: { x: 40, y: 38 },
  neg: { x: 130, y: 38 },
  btn: { x: 85, y: 78 },
};

export type CarL = {
  id: CarId;
  x: number;
  y: number;
  pos: Pt;
  neg: Pt;
  key: Pt;
  ground: Pt;
};

export function carAt(id: CarId, x: number, y: number): CarL {
  const at = (p: Pt) => ({ x: x + p.x, y: y + p.y });
  return {
    id,
    x,
    y,
    pos: at(LOCAL.pos),
    neg: at(LOCAL.neg),
    key: at(LOCAL.key),
    ground: at(LOCAL.ground),
  };
}

export const VB: Record<Mode, { w: number; h: number }> = {
  tall: { w: 360, h: 660 },
  wide: { w: 880, h: 340 },
};

export type HazardKind = 'paint' | 'fuel' | 'hv';
export type Hazard = { kind: HazardKind; p: Pt; r: number };
/** A cover that must be dragged off before its target can be clamped. `big` = whole-battery cover. */
export type CapL = { t: TargetId; p: Pt; big?: boolean };

export type Layout = {
  mode: Mode;
  w: number;
  h: number;
  dead: CarL;
  donor: CarL;
  targets: Partial<Record<TargetId, Pt>>;
  redCoil: Pt[];
  blackCoil: Pt[];
  /** rope particle count */
  npts: number;
  hazards: Hazard[];
  caps: CapL[];
  /** free spots between the cars for loose props */
  spare: Pt[];
  /** short-leads: the donor slides along this axis between min..max */
  donorRange?: { axis: 'x' | 'y'; min: number; max: number };
};

type Opts = Partial<Omit<JumpVariant, 'id' | 'title' | 'blurb' | 'tag' | 'difficulty'>>;

function packAt(x: number, y: number): CarL {
  const at = (p: Pt) => ({ x: x + p.x, y: y + p.y });
  return {
    id: 'donor',
    x,
    y,
    pos: at(PACK.pos),
    neg: at(PACK.neg),
    key: at(PACK.btn),
    ground: at(PACK.btn),
  };
}

/** Recompute the donor-side clamp spots after the donor car moved. */
export function moveDonor(L: Layout, x: number, y: number) {
  L.donor = carAt('donor', x, y);
  L.targets.donorP = L.donor.pos;
  L.targets.donorN = L.donor.neg;
}

export function makeLayout(mode: Mode, v: Opts = {}): Layout {
  const { w, h } = VB[mode];
  const dead = mode === 'tall' ? carAt('dead', 10, 8) : carAt('dead', 10, 8);
  const donor = v.pack
    ? mode === 'tall'
      ? packAt(95, 490)
      : packAt(610, 70)
    : mode === 'tall'
      ? carAt('donor', 10, 442)
      : carAt('donor', 530, 8);
  const redCoil =
    mode === 'tall'
      ? [
          { x: 30, y: 236 },
          { x: 330, y: 236 },
          { x: 330, y: 278 },
          { x: 30, y: 278 },
          { x: 30, y: 300 },
        ]
      : [
          { x: 40, y: 252 },
          { x: 420, y: 252 },
          { x: 420, y: 296 },
          { x: 40, y: 296 },
        ];
  const blackCoil =
    mode === 'tall'
      ? [
          { x: 330, y: 366 },
          { x: 30, y: 366 },
          { x: 30, y: 408 },
          { x: 330, y: 408 },
          { x: 330, y: 430 },
        ]
      : [
          { x: 840, y: 252 },
          { x: 460, y: 252 },
          { x: 460, y: 296 },
          { x: 840, y: 296 },
        ];
  const lp = (c: CarL, p: Pt) => ({ x: c.x + p.x, y: c.y + p.y });
  const targets: Layout['targets'] = {
    deadP: dead.pos,
    deadN: dead.neg,
    donorP: donor.pos,
    donorN: donor.neg,
    ground: dead.ground,
  };
  const hazards: Hazard[] = [];
  const caps: CapL[] = [];
  if (v.remote) {
    targets.deadP = lp(dead, LOCAL2.post);
    delete targets.deadN;
    caps.push({ t: 'deadP', p: targets.deadP });
  }
  if (v.hybrid) {
    targets.donorP = lp(donor, LOCAL2.jump);
    targets.donorN = donor.ground;
    caps.push({ t: 'donorP', p: targets.donorP });
    hazards.push({ kind: 'hv', p: lp(donor, { x: 88, y: 76 }), r: 58 });
  }
  if (v.decoys) {
    targets.ground = lp(dead, LOCAL2.hook);
    hazards.push({ kind: 'paint', p: dead.ground, r: 30 });
    for (let x = LOCAL2.fuelX[0] + 10; x <= LOCAL2.fuelX[1]; x += 24)
      hazards.push({
        kind: 'fuel',
        p: lp(dead, { x, y: LOCAL2.fuelY }),
        r: 18,
      });
  }
  if (v.leaking) caps.push({ t: 'deadP', p: lp(dead, { x: 88, y: 76 }), big: true });
  const spare =
    mode === 'tall'
      ? [
          { x: 100, y: 333 },
          { x: 260, y: 333 },
        ]
      : [
          { x: 440, y: 90 },
          { x: 440, y: 176 },
        ];
  const donorRange = v.short
    ? mode === 'tall'
      ? { axis: 'y' as const, min: dead.y + CAR_H + 14, max: donor.y }
      : { axis: 'x' as const, min: dead.x + CAR_W + 14, max: donor.x }
    : undefined;
  return {
    mode,
    w,
    h,
    dead,
    donor,
    targets,
    redCoil,
    blackCoil,
    npts: v.short ? (mode === 'tall' ? 22 : 28) : NPTS,
    hazards,
    caps,
    spare,
    donorRange,
  };
}

export const isRedClamp = (c: ClampId) => c[0] === 'R';
export const isPlus = (t: TargetId) => t === 'deadP' || t === 'donorP';
export const isMinus = (t: TargetId) => t === 'deadN' || t === 'donorN';
