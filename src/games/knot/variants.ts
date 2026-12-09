import type { VariantMeta } from '../variants';

/** Physics tweaks the sim needs at creation. */
export type KnotMods = {
  /** rope comes in from the other side */
  mirror?: boolean;
  /** downward pull, units/s² (rope hangs off the post) */
  gravity?: number;
  /** gusting side wind strength, units/s */
  wind?: number;
  /** wet nylon: no table friction, feeds fast, a half-set knot slips loose again */
  slick?: boolean;
  /** the fixed loop (rope length in tenths of a scene unit) must end up inside this band */
  loopMin?: number;
  loopMax?: number;
};

/** Game-specific knobs. Every field optional: undefined = base game behaviour. */
export type KnotVariant = VariantMeta &
  KnotMods & {
    /** seconds to finish */
    timeLimit?: number;
    /** fail when mistakes exceed this (0 = one wrong pass ends it) */
    maxMistakes?: number;
    /** no dashed guide paths, labels or grab hint */
    noGuides?: boolean;
    /** only a pool of light around the working end */
    dark?: boolean;
    /** one line shown on the brief card */
    twist: string;
  };

export const knotVariants: KnotVariant[] = [
  {
    id: 'mirror',
    title: 'Wrong-Hand Bowline',
    blurb: 'The rope comes from the other side. Same knot, mirrored hands.',
    tag: 'Mirror',
    difficulty: 1,
    mirror: true,
    twist: 'Rope runs the other way — mirror every move',
  },
  {
    id: 'memory',
    title: 'From Memory',
    blurb: 'No guide lines, no labels. Just you and the rope.',
    tag: 'No guides',
    difficulty: 2,
    noGuides: true,
    twist: 'No guide lines or labels',
  },
  {
    id: 'clock',
    title: 'Man Overboard',
    blurb: 'Rescue loop in 35 seconds. Fumble and he drifts away.',
    tag: '35 s',
    difficulty: 2,
    timeLimit: 35,
    twist: 'Tie it in 35 seconds',
  },
  {
    id: 'one-shot',
    title: 'One Shot',
    blurb: 'A single wrong-way pass and the run is over.',
    tag: 'No misses',
    difficulty: 2,
    maxMistakes: 0,
    twist: 'One wrong-way pass ends the run',
  },
  {
    id: 'waist',
    title: 'Around the Waist',
    blurb: 'The loop has to fit a person. Don’t pull it too small.',
    tag: 'Big loop',
    difficulty: 2,
    loopMin: 36,
    twist: 'Don’t pull too much tail through — keep the loop big',
  },
  {
    id: 'clip-in',
    title: 'Clip-In Loop',
    blurb: 'Snug loop for a carabiner. Feed the tail to shrink it before you set it.',
    tag: 'Small loop',
    difficulty: 2,
    loopMax: 32,
    twist: 'Pull lots of tail through to shrink the loop, then set it',
  },
  {
    id: 'gale',
    title: 'Gale Force',
    blurb: 'Gusts keep shoving the rope sideways. Work with the wind.',
    tag: 'Windy',
    difficulty: 3,
    wind: 28,
    twist: 'Gusting wind pushes the rope around',
  },
  {
    id: 'wet-nylon',
    title: 'Wet Nylon',
    blurb: 'Slick rope slides everywhere. Let go mid-set and it slips loose.',
    tag: 'Slippery',
    difficulty: 3,
    slick: true,
    twist: 'Slippery rope — set it in one firm pull',
  },
  {
    id: 'cliff',
    title: 'Over the Edge',
    blurb: 'The rope hangs off the anchor. Tie it before gravity undoes your work.',
    tag: 'Hanging',
    difficulty: 3,
    gravity: 260,
    twist: 'The rope hangs — hold your loops while you work',
  },
  {
    id: 'headlamp',
    title: 'Headlamp',
    blurb: 'Pitch dark, one small pool of light, no guides. Feel your way.',
    tag: 'Dark',
    difficulty: 3,
    dark: true,
    noGuides: true,
    maxMistakes: 2,
    twist: 'Dark, no guides, 3 misses and you’re out',
  },
];
