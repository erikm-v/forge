import type { VariantMeta } from '../variants';

/** Game-specific knobs. Every field optional: undefined = base game behaviour. */
export type FireVariant = VariantMeta & {
  /** brief-card bullets (1-2 short lines stating the twist) */
  bullets?: string[];
  /** lay style: teepee (base) or log cabin */
  lay?: 'tee' | 'cabin';
  /** wind strength multiplier (base 1): match drain + gust strength */
  windMul?: number;
  /** seconds between gusts (base 4.5) */
  gustEvery?: number;
  /** wind swings round to the other side just before you light up */
  windShift?: boolean;
  /** matches in the box (base 3) */
  matches?: number;
  /** wet sticks and logs mixed into the fuel pile */
  wetWood?: boolean;
  /** seconds the flame must sit on the tinder to catch (base 1) */
  tinderCatch?: number;
  /** ember gain per gentle breath, multiplier (base 1) */
  emberGain?: number;
  /** drizzle: embers fade faster, fire needs feeding sooner, matches struggle */
  rain?: boolean;
  /** no target marks, no gauge marks */
  noGuides?: boolean;
  /** deep-heat multiplier in the coals when putting it out (base 1) */
  deep?: number;
  /** bucket capacity, fraction of base (base 1) */
  bucketCap?: number;
  /** seconds on the clock */
  timeLimit?: number;
  /** logs that must be burning before the fire counts as built (base 2) */
  needLogs?: number;
  /** result card note on a win */
  winNote?: string;
};

export const fireVariants: FireVariant[] = [
  {
    id: 'log-cabin',
    title: 'Log Cabin',
    blurb: 'Stack a log-cabin lay for a long burn and good coals.',
    tag: 'Log cabin',
    difficulty: 2,
    lay: 'cabin',
    bullets: ['Stack kindling in crossed pairs round the tinder.', 'Keep the middle open: air must reach it.'],
    winNote: 'Log cabin: slow, steady, great coals.',
  },
  {
    id: 'strong-wind',
    title: 'Gusty Ridge',
    blurb: 'Hard gusts every few seconds. Shield the match or lose it.',
    tag: 'Wind',
    difficulty: 2,
    windMul: 1.8,
    gustEvery: 2.8,
    bullets: ['Gusts come fast and hard.', 'Wait out a gust low by the box, then move.'],
  },
  {
    id: 'wind-shift',
    title: 'Wind Shift',
    blurb: 'The wind swings round just before you strike. Re-read it.',
    tag: 'Shift',
    difficulty: 2,
    windShift: true,
    bullets: ['Watch the wind arrow: it will turn.', 'Shield and light whichever side is upwind.'],
  },
  {
    id: 'one-match',
    title: 'Last Match',
    blurb: 'One match in the box. Waste it and the night is cold.',
    tag: 'One match',
    difficulty: 3,
    matches: 1,
    bullets: ['Only one match.', 'Lay it right before you strike.'],
  },
  {
    id: 'wet-wood',
    title: 'Wet Woodpile',
    blurb: 'Some of the fuel is soaked. Pick the dry pieces only.',
    tag: 'Wet wood',
    difficulty: 2,
    wetWood: true,
    bullets: ['Dark, dripping wood is wet: it only smokes.', 'Feed dry fuel only.'],
  },
  {
    id: 'damp-tinder',
    title: 'Damp Tinder',
    blurb: 'Tinder is damp: it takes longer to catch and to blow up.',
    tag: 'Damp',
    difficulty: 2,
    tinderCatch: 2.4,
    emberGain: 0.6,
    bullets: ['Hold the flame on the tinder longer.', 'More gentle breaths to get flame.'],
  },
  {
    id: 'drizzle',
    title: 'Drizzle',
    blurb: 'Light rain: embers fade fast and the fire needs feeding sooner.',
    tag: 'Rain',
    difficulty: 3,
    rain: true,
    windMul: 1.2,
    bullets: ['Rain steals heat: keep it fed.', 'Blow the ember up before it fades.'],
  },
  {
    id: 'no-guides',
    title: 'No Guides',
    blurb: 'No target marks, no gauge marks. Just what you know.',
    tag: 'No guides',
    difficulty: 3,
    noGuides: true,
    bullets: ['No marks on the scene.', 'Upwind, gentle, small to big.'],
  },
  {
    id: 'deep-coals',
    title: 'Deep Coals',
    blurb: 'A big bed of coals and a small bucket. Drown, stir, repeat.',
    tag: 'Deep coals',
    difficulty: 2,
    deep: 1.8,
    bucketCap: 0.65,
    needLogs: 3,
    bullets: ['Three logs to build it up.', 'Deep heat hides under wet ash: stir it.'],
  },
  {
    id: 'dusk-rush',
    title: 'Dusk Rush',
    blurb: 'Light falls fast. Build, light and put it out against the clock.',
    tag: 'Timed',
    difficulty: 3,
    timeLimit: 180,
    bullets: ['The clock is running.', 'Rushing still costs: no shortcuts.'],
  },
];
