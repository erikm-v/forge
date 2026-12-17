import type { VariantMeta } from '../variants';
import type { Task } from './compassSim';

/** Game-specific knobs. Every field optional: undefined = base game behaviour. */
export type CompassVariant = VariantMeta & {
  /** brief-card bullets (1-2 short lines stating the twist) */
  bullets?: string[];
  /** magnetic declination, degrees (+ east, - west). Base 8 (Colorado Rockies, approx. 2025) */
  decl?: number;
  /** where you are, shown on the brief */
  place?: string;
  tasks?: Task[];
  /** true bearing you face at the start */
  startHeading?: number;
  /** phone + knife lying next to the compass deflect the needle until packed away */
  metal?: boolean;
  /** hand shake: needle swings longer, settles slowly */
  shaky?: boolean;
  /** fog hides every landmark */
  whiteout?: boolean;
  /** dark: silhouettes only, glow-in-the-dark compass marks */
  night?: boolean;
  timeLimit?: number;
  maxMistakes?: number;
  winNote?: string;
};

export const compassVariants: CompassVariant[] = [
  {
    id: 'west-declination',
    title: 'West Declination',
    blurb: 'Maine woods: the needle points 15° west of true north.',
    tag: '15° W',
    difficulty: 2,
    bullets: ['Declination 15° W (New England)', 'West is best: add it map to compass'],
    decl: -15,
    place: 'Maine woods',
    winNote: 'Map to compass: west is best (add), east is least (subtract).',
  },
  {
    id: 'adjustable',
    title: 'Set the Screw',
    blurb: 'Adjustable compass: set declination once, then dial true bearings.',
    tag: 'Adjustable',
    difficulty: 2,
    bullets: ['Cascades: declination 15° E', 'Set the screw first, then no more maths'],
    decl: 15,
    place: 'Cascades',
    tasks: [{ kind: 'screw' }, { kind: 'take', target: 'tower' }, { kind: 'faceTrue', tru: 300, target: 'cabin' }, { kind: 'faceTrue', tru: 230, target: 'barn' }],
    winNote: 'With declination set on the compass, the bezel reads true bearings straight off the map.',
  },
  {
    id: 'metal-mess',
    title: 'Metal Mess',
    blurb: 'Phone and knife beside the compass drag the needle off.',
    tag: 'Interference',
    difficulty: 2,
    bullets: ['Your phone and knife are right beside it', 'Drag them into the pack first'],
    metal: true,
    tasks: [
      { kind: 'take', target: 'tower' },
      { kind: 'face', mag: 215, target: 'barn' },
      { kind: 'back', out: 62, from: 'tower' },
    ],
    winNote: 'Keep phones, knives, belt buckles and car bodies away from the compass.',
  },
  {
    id: 'whiteout',
    title: 'Whiteout',
    blurb: 'Fog hides everything. Trust the needle, not your gut.',
    tag: 'Fog',
    difficulty: 3,
    bullets: ['No landmarks visible at all', 'Set it, box the needle, trust it'],
    whiteout: true,
    tasks: [
      { kind: 'face', mag: 128, target: 'mast' },
      { kind: 'back', out: 128, from: 'mast' },
      { kind: 'declSet', tru: 300, target: 'cabin' },
    ],
    winNote: 'In fog your sense of direction drifts. The needle doesn\u2019t.',
  },
  {
    id: 'shaky-hands',
    title: 'Cold Hands',
    blurb: 'Shivering hands: the needle swings and takes ages to settle.',
    tag: 'Shaky',
    difficulty: 2,
    bullets: ['The needle swings longer', 'Hold still; read only when it settles'],
    shaky: true,
    winNote: 'Brace your elbows on your ribs and wait for the needle to stop.',
  },
  {
    id: 'night-glow',
    title: 'Night Bearing',
    blurb: 'Silhouettes and glow-in-the-dark marks only.',
    tag: 'Night',
    difficulty: 3,
    bullets: ['Only lights and skylines show', 'Luminous marks on the compass'],
    night: true,
    tasks: [
      { kind: 'take', target: 'mast' },
      { kind: 'face', mag: 62, target: 'tower' },
      { kind: 'back', out: 62, from: 'tower' },
    ],
    winNote: 'At night take bearings to lights and skylines, then trust them.',
  },
  {
    id: 'race',
    title: 'Beat the Storm',
    blurb: 'All five compass jobs in two minutes.',
    tag: 'Timed',
    difficulty: 2,
    bullets: ['Two minutes on the clock', 'Fast, but let the needle settle'],
    timeLimit: 120,
    winNote: 'Speed comes from a clean routine: aim, dial, box, read.',
  },
  {
    id: 'one-strike',
    title: 'One Strike',
    blurb: 'West declination and no room for a single slip.',
    tag: 'No misses',
    difficulty: 3,
    bullets: ['Declination 15° W', 'One mistake ends the run'],
    decl: -15,
    maxMistakes: 0,
    winNote: 'Perfect routine under pressure.',
  },
];
