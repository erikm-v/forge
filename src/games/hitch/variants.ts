import type { VariantMeta } from '../variants';

/** Knobs the sim reads. Every field optional: undefined = base game behaviour. */
export type HitchMods = {
  /** everything comes from the other side (left-handed) */
  mirror?: boolean;
  /** gusting side wind strength (scene units) */
  wind?: number;
  /** frozen / wet rope: let go mid-wrap and it unwinds */
  slick?: boolean;
  /** half-width of the pole the clove hitch goes round (base 22) */
  poleR?: number;
  /** rain soaks the guy line: it stretches after you first tension it */
  rain?: boolean;
  /** stake in sand: narrow tension band, over-tension rips the stake out */
  sand?: boolean;
};

/** Game-specific knobs. Every field optional: undefined = base game behaviour. */
export type HitchVariant = VariantMeta &
  HitchMods & {
    /** brief-card bullets (1-2 short lines stating the twist) */
    bullets?: string[];
    /** seconds to finish both knots */
    timeLimit?: number;
    /** fail when mistakes exceed this (0 = one wrong wrap ends it) */
    maxMistakes?: number;
    /** no dashed guide paths, labels or grab hints */
    noGuides?: boolean;
    /** only a pool of light around the working end */
    dark?: boolean;
  };

export const hitchVariants: HitchVariant[] = [
  {
    id: 'lefty',
    title: 'Left-Handed',
    blurb: 'Everything comes from the other side. Same hitches, mirrored hands.',
    tag: 'Mirror',
    difficulty: 1,
    mirror: true,
    bullets: ['Mirrored: the rope comes from the right'],
  },
  {
    id: 'tree-ridgeline',
    title: 'Tarp Ridgeline',
    blurb: 'Clove hitch a ridgeline round a fat tree trunk, then guy out the tarp.',
    tag: 'Big tree',
    difficulty: 1,
    poleR: 40,
    bullets: ['Thick trunk: bigger, longer wraps'],
  },
  {
    id: 'from-memory',
    title: 'From Memory',
    blurb: 'No guide lines, no labels. Wrap, cross, wrap, tuck. Two in, one out.',
    tag: 'No guides',
    difficulty: 2,
    noGuides: true,
    bullets: ['No guide lines or labels'],
  },
  {
    id: 'storm-coming',
    title: 'Storm Coming',
    blurb: 'Pitch the guy line before the front hits. 45 seconds for both knots.',
    tag: '45 s',
    difficulty: 2,
    timeLimit: 45,
    bullets: ['Both knots in 45 seconds'],
  },
  {
    id: 'one-shot',
    title: 'One Shot',
    blurb: 'A single wrong wrap and the run is over.',
    tag: 'No misses',
    difficulty: 2,
    maxMistakes: 0,
    bullets: ['One wrong wrap ends the run'],
  },
  {
    id: 'rain',
    title: 'Soaked Line',
    blurb: 'Rain stretches the wet guy line. Tension it, then tension it again.',
    tag: 'Rain',
    difficulty: 2,
    rain: true,
    bullets: ['Wet line stretches: re-tension it'],
  },
  {
    id: 'gale',
    title: 'Gale Force',
    blurb: 'Gusts shove the rope around and drag it back if you let go.',
    tag: 'Windy',
    difficulty: 3,
    wind: 26,
    bullets: ['Gusts push the rope; let go and it slides back'],
  },
  {
    id: 'icy-rope',
    title: 'Frozen Rope',
    blurb: 'Icy rope unwinds the moment you let go. Every wrap in one go.',
    tag: 'Icy',
    difficulty: 3,
    slick: true,
    bullets: ['Let go mid-wrap and it unwinds'],
  },
  {
    id: 'sand-stake',
    title: 'Beach Camp',
    blurb: 'Stake in soft sand. Just taut, or the stake rips straight out.',
    tag: 'Sand',
    difficulty: 3,
    sand: true,
    bullets: ['Narrow tension band', 'Over-tension rips the stake out'],
  },
  {
    id: 'headlamp',
    title: 'Headlamp Pitch',
    blurb: 'Pitch dark, one pool of light, no guides. Three misses and you are out.',
    tag: 'Dark',
    difficulty: 3,
    dark: true,
    noGuides: true,
    maxMistakes: 2,
    bullets: ['Dark, no guides', 'Three wrong wraps and you are out'],
  },
];
