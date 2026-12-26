import type { VariantMeta } from '../variants';

export type SkyPart = 'shadow' | 'stars' | 'sun';

/** One sun-orientation round: when, where, how strict. */
export type SunRound = {
  /** solar hour (12 = local solar noon) or 'rise' / 'set' */
  when: number | 'rise' | 'set';
  /** solar declination, degrees (0 equinox, +23.4 June solstice, -23.4 December) */
  dec: number;
  /** card text, e.g. 'Mar 20 · solar noon' */
  label: string;
};

/** Game-specific knobs. Every field optional: undefined = base game behaviour. */
export type SkyVariant = VariantMeta & {
  /** brief-card bullets (1-2 short lines stating the twist) */
  bullets?: string[];
  /** which parts to play, in order (base: shadow, stars, sun) */
  parts?: SkyPart[];
  /** southern hemisphere (Southern Cross, midday sun in the north) */
  south?: boolean;
  /** latitude in degrees, positive (base 40) */
  lat?: number;
  /** solar declination for the shadow stick (base 0, equinox) */
  dec?: number;
  /** solar hour the shadow stick starts at (base 10) */
  startHour?: number;
  /** local sidereal time at nightfall, hours (base random 9-15: Dipper high) */
  lst?: number;
  /** a ridge raises the skyline by this many degrees */
  hills?: number;
  /** drifting clouds over the stars */
  clouds?: boolean;
  /** sun rounds (base: equinox noon and equinox sunset) */
  sunRounds?: SunRound[];
  /** no labels, ruler ticks or constellation lines */
  noGuides?: boolean;
  /** mistakes allowed before failing (base 5) */
  maxMistakes?: number;
  /** seconds on the clock */
  timeLimit?: number;
  /** result-card note on a win */
  winNote?: string;
};

export const skyVariants: SkyVariant[] = [
  {
    id: 'southern-sky',
    title: 'Down Under',
    blurb: 'No North Star here. Southern Cross to the pole, midday sun in the north.',
    tag: 'Southern',
    difficulty: 2,
    south: true,
    lat: 34,
    bullets: ['Southern Cross: long axis x4.5 to the pole', 'Midday sun is due NORTH down here'],
    sunRounds: [
      { when: 12, dec: 0, label: 'Mar 20 · solar noon · 34°S' },
      { when: 'set', dec: 0, label: 'Mar 20 · sunset · 34°S' },
    ],
    winNote: 'South of the equator: Crux finds south, the noon sun sits north.',
  },
  {
    id: 'cloudy-night',
    title: 'Broken Cloud',
    blurb: 'Clouds keep drifting over the stars. Wait for a gap or switch constellations.',
    tag: 'Clouds',
    difficulty: 2,
    parts: ['stars', 'sun'],
    clouds: true,
    lst: 12,
    bullets: ['Clouds hide stars as they drift', 'Use the Dipper or Cassiopeia, whichever shows'],
    winNote: 'Partial sky is enough: Dipper or W, both lead to Polaris.',
  },
  {
    id: 'dipper-low',
    title: 'Autumn Evening',
    blurb: 'The Big Dipper is low behind a ridge. Cassiopeia rides high.',
    tag: 'Cassiopeia',
    difficulty: 2,
    parts: ['stars'],
    lst: 0.6,
    lat: 36,
    hills: 9,
    bullets: ['A ridge hides the low Big Dipper', 'Cassiopeia faces it across Polaris'],
    winNote: 'Dipper and W sit on opposite sides of Polaris. One is always up.',
  },
  {
    id: 'midday-shadow',
    title: 'High Noon',
    blurb: 'Shadow stick around solar noon: shortest shadow, pointing north.',
    tag: 'Noon',
    difficulty: 1,
    parts: ['shadow', 'sun'],
    startHour: 11.75,
    bullets: ['Near solar noon the shadow is shortest', 'In the north half it points north'],
    sunRounds: [{ when: 12, dec: 10, label: 'Apr 16 · solar noon · 40°N' }],
    winNote: 'At solar noon (about 1 pm on daylight time) shadows point north.',
  },
  {
    id: 'summer-sunrise',
    title: 'June Sunrise',
    blurb: 'Midsummer: the sun rises well north of east. Do not be fooled.',
    tag: 'Summer',
    difficulty: 2,
    parts: ['shadow', 'sun'],
    dec: 23.4,
    startHour: 9,
    bullets: ['June at 40°N: sunrise about 58° (NE)', 'It sets in the northwest'],
    sunRounds: [
      { when: 'rise', dec: 23.4, label: 'Jun 21 · sunrise · 40°N' },
      { when: 'set', dec: 23.4, label: 'Jun 21 · sunset · 40°N' },
    ],
    winNote: 'Summer sun: rises NE, sets NW. Only near the equinoxes is it due east.',
  },
  {
    id: 'winter-sunrise',
    title: 'Winter Sun',
    blurb: 'December: the sun rises southeast, stays low and sets southwest.',
    tag: 'Winter',
    difficulty: 2,
    parts: ['shadow', 'sun'],
    dec: -23.4,
    startHour: 11,
    bullets: ['December at 40°N: sunrise about 122° (SE)', 'Low sun, long shadows'],
    sunRounds: [
      { when: 'rise', dec: -23.4, label: 'Dec 21 · sunrise · 40°N' },
      { when: 12, dec: -23.4, label: 'Dec 21 · solar noon · 40°N' },
    ],
    winNote: 'Winter sun: rises SE, sets SW, and noon shadows are long.',
  },
  {
    id: 'far-north',
    title: 'Alaska Night',
    blurb: 'At 64°N Polaris rides high: its height above the horizon is your latitude.',
    tag: 'Far north',
    difficulty: 2,
    parts: ['stars', 'sun'],
    lat: 64,
    bullets: ['Polaris sits 64° up at 64°N', 'Still drop straight down for north'],
    sunRounds: [{ when: 12, dec: 0, label: 'Mar 20 · solar noon · 64°N' }],
    winNote: 'Polaris height = your latitude. Straight down from it is north.',
  },
  {
    id: 'expert',
    title: 'No Training Wheels',
    blurb: 'No labels, no ruler, no lines. Two mistakes and you are out. Clock is running.',
    tag: 'Expert',
    difficulty: 3,
    noGuides: true,
    maxMistakes: 1,
    timeLimit: 210,
    bullets: ['No star names or ruler ticks', 'Two mistakes ends the run'],
    winNote: 'You read the sky cold. That is real navigation.',
  },
];
