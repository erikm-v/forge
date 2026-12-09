import type { VariantMeta } from '../variants';
import type { BitId } from './art';

export type DrillMaterial = 'pine' | 'oak' | 'brick' | 'steel' | 'tile' | 'drywall' | 'deck';

/** Game-specific knobs. Every field optional: undefined = base game behaviour. */
export type DrillVariant = VariantMeta & {
  /** brief-card bullets (1-2 short lines stating the twist) */
  bullets?: string[];
  material?: DrillMaterial;
  /** x of each mark (viewBox units, 82..282) */
  holes?: number[];
  /** how many of the marks must be drilled (rest are traps) */
  required?: number;
  /** the right pilot bit */
  pilotBit?: BitId;
  /** bits in the holder besides the driver */
  dock?: BitId[];
  /** pilot tape depth below the plate top */
  depth?: number;
  /** bore speed multiplier */
  rate?: number;
  /** second pass with a countersink cone */
  countersink?: boolean;
  /** hammer-mode switch: what it must be set to while drilling */
  hammer?: 'on' | 'off';
  /** tile: tape each mark or the bit skates */
  tape?: boolean;
  /** steel: bit heats up; cutting oil slows it */
  heat?: boolean;
  /** clutch ring: the setting that slips exactly at flush */
  clutch?: number;
  /** soft screws: driving above this trigger fraction cams out */
  maxDrive?: number;
  /** [flush lo, flush hi, strip] in screw depth units (1 = flush) */
  flush?: [number, number, number];
  driveRate?: number;
  /** seconds on the clock */
  timeLimit?: number;
  /** starting battery charge 0..1; enables drain + spare packs */
  battery?: number;
  /** one mark hides a water pipe: scan first */
  pipe?: boolean;
  /** drywall: one mark is on a stud, the others need plugs */
  stud?: boolean;
  /** wall plugs: 'all' holes need one before a screw, 'hollow' only off-stud holes */
  plugs?: 'all' | 'hollow';
  /** pilot bit is sized for this screw (inset label) */
  screw?: string;
  plateColor?: string;
};

export const drillVariants: DrillVariant[] = [
  {
    id: 'brick-wall',
    title: 'Brick wall',
    blurb: 'Masonry bit, hammer mode, wall plugs.',
    tag: 'Masonry',
    difficulty: 2,
    bullets: ['Brick: masonry bit + HAMMER mode', 'Push a plug in each hole before the screw'],
    material: 'brick',
    pilotBit: 'mas',
    dock: ['b8', 'mas', 'hss'],
    hammer: 'on',
    plugs: 'all',
    rate: 0.9,
  },
  {
    id: 'bathroom-tile',
    title: 'Bathroom tile',
    blurb: 'Tape the glaze, hammer off, start slow.',
    tag: 'Tile',
    difficulty: 3,
    bullets: ['Tape each mark so the bit can’t skate', 'Hammer mode OFF or the tile cracks'],
    material: 'tile',
    pilotBit: 'spear',
    dock: ['mas', 'spear', 'b8'],
    hammer: 'off',
    tape: true,
    rate: 0.6,
  },
  {
    id: 'steel-plate',
    title: 'Steel plate',
    blurb: 'Slow speed and cutting oil or the bit burns.',
    tag: 'Steel',
    difficulty: 3,
    bullets: ['Metal bit. Oil each mark first', 'Keep speed low or the bit overheats'],
    material: 'steel',
    pilotBit: 'hss',
    dock: ['b8', 'hss', 'mas'],
    heat: true,
    rate: 0.5,
  },
  {
    id: 'oak-countersink',
    title: 'Oak shelf',
    blurb: 'Pilot, then countersink so oak doesn’t split.',
    tag: 'Countersink',
    difficulty: 2,
    bullets: ['Hard oak: pilot every hole', 'Then cone each hole with the countersink'],
    material: 'oak',
    dock: ['b16', 'b8', 'b4', 'cs'],
    countersink: true,
    rate: 0.65,
    plateColor: '#B07A48',
  },
  {
    id: 'clutch-ring',
    title: 'Set the clutch',
    blurb: 'Dial the clutch so it slips right at flush.',
    tag: 'Clutch',
    difficulty: 1,
    bullets: ['Full trigger is fine: the clutch slips', 'Screw stops proud? Turn the clutch up one'],
    clutch: 8,
  },
  {
    id: 'brass-hinge',
    title: 'Brass hinge',
    blurb: 'Tiny soft screws. Thin pilot, gentle trigger.',
    tag: 'Hinge',
    difficulty: 3,
    bullets: ['Small screws need the thin pilot', 'Brass strips: stay under the red line'],
    holes: [100, 150, 220, 270],
    pilotBit: 'b16',
    depth: 44,
    maxDrive: 0.55,
    flush: [0.975, 1.025, 1.05],
    driveRate: 0.45,
    screw: '#4',
    plateColor: '#D9AE4E',
  },
  {
    id: 'deck-rush',
    title: 'Deck rush',
    blurb: 'Six screws before the clock runs out.',
    tag: 'Time attack',
    difficulty: 2,
    bullets: ['6 pilots, 6 screws, 80 seconds', 'Rushing still strips heads'],
    material: 'deck',
    holes: [82, 122, 162, 202, 242, 282],
    timeLimit: 80,
    rate: 1.5,
    driveRate: 0.85,
    plateColor: '#C98E52',
  },
  {
    id: 'dying-battery',
    title: 'Dying battery',
    blurb: 'Power fades. Swap the pack mid-job.',
    tag: 'Battery',
    difficulty: 1,
    bullets: ['Watch the battery meter', 'When it fades, drag a fresh pack onto the drill'],
    battery: 0.45,
  },
  {
    id: 'hidden-pipe',
    title: 'Hidden pipe',
    blurb: 'Scan the wall. One mark hides a water pipe.',
    tag: 'Scan',
    difficulty: 2,
    bullets: ['Sweep the scanner over the marks', 'Drill only the 3 safe ones'],
    holes: [95, 155, 215, 275],
    required: 3,
    pipe: true,
  },
  {
    id: 'stud-finder',
    title: 'Find the stud',
    blurb: 'Drywall: find the stud, plug the hollow holes.',
    tag: 'Drywall',
    difficulty: 2,
    bullets: ['Scan to find the stud', 'Hollow holes need a plug. The stud doesn’t'],
    material: 'drywall',
    stud: true,
    plugs: 'hollow',
    rate: 1.4,
  },
];
