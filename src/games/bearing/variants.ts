import type { VariantMeta } from '../variants';
import type { PresetId } from '../topo/map/presets';

/** Game-specific knobs. Every field optional: undefined = base game behaviour. */
export type BearingVariant = VariantMeta & {
  /** brief-card bullets (1-2 short lines stating the twist) */
  bullets?: string[];
  /** generated map (base GRANITE) */
  map?: PresetId;
  /** number of legs: 1 point leg, 2 + aim-off to a trail, 3 + a cabin/shore (base 2) */
  legs?: number;
  /** declination, degrees (+ east, - west). Base -10 (10° W) */
  decl?: number;
  /** how far you can see in map units (10 m each). Base 11 (110 m in open forest) */
  vis?: number;
  /** dark: a headlamp pool instead of daylight fog */
  night?: boolean;
  /** extra seed for choosing the legs */
  legSeed?: number;
  timeLimit?: number;
  maxMistakes?: number;
  winNote?: string;
};

export const bearingVariants: BearingVariant[] = [
  {
    id: 'first-leg',
    title: 'First Leg',
    blurb: 'One leg, no declination: map to compass to ground.',
    tag: 'Basics',
    difficulty: 1,
    bullets: ['Near the agonic line: declination 0°', 'One leg with a stream behind the target'],
    legs: 1,
    decl: 0,
    winNote: 'Edge on the line, lines to north, red in the shed, leapfrog trees.',
  },
  {
    id: 'east-declination',
    title: 'East Declination',
    blurb: 'Crag country with 14° E: east is least.',
    tag: '14° E',
    difficulty: 2,
    bullets: ['Declination 14° E: subtract it', 'Cliffs: plan around them'],
    map: 'CRAGS',
    decl: 14,
    winNote: 'Map to compass: east is least. Subtract.',
  },
  {
    id: 'thick-fog',
    title: 'Thick Fog',
    blurb: 'You can see 70 m. Short hops, trust the stream behind.',
    tag: 'Fog',
    difficulty: 2,
    bullets: ['Visibility about 70 m', 'Short hops; pace it when nothing shows'],
    vis: 7,
    legs: 1,
    winNote: 'In fog, pick closer targets and check the shed every hop.',
  },
  {
    id: 'three-legs',
    title: 'Three Legs',
    blurb: 'Spring, trail junction, then the cabin.',
    tag: 'Route',
    difficulty: 3,
    bullets: ['Three legs in a row', 'New bearing at every checkpoint'],
    legs: 3,
    winNote: 'A route is just legs: plan each one at the checkpoint.',
  },
  {
    id: 'lake-country',
    title: 'Lake Country',
    blurb: 'Gentle lowland forest, 6° W.',
    tag: 'Lowland',
    difficulty: 2,
    bullets: ['Declination 6° W: add it', 'Few landmarks in flat woods'],
    map: 'LOWLAND',
    decl: -6,
    winNote: 'Flat forest has few clues. The bearing carries you.',
  },
  {
    id: 'night-nav',
    title: 'Night Nav',
    blurb: 'Headlamp only: you see 60 m of forest.',
    tag: 'Night',
    difficulty: 3,
    bullets: ['Headlamp pool, about 60 m', 'The catching feature saves you'],
    night: true,
    vis: 6,
    legs: 1,
    winNote: 'At night, handrails and catching features do the heavy lifting.',
  },
  {
    id: 'big-mountain',
    title: 'Big Mountain',
    blurb: 'Switchback country, 12° W, three legs.',
    tag: 'Mountain',
    difficulty: 3,
    bullets: ['Declination 12° W', 'Three legs on a big hill'],
    map: 'SWITCHBACK',
    decl: -12,
    legs: 3,
    winNote: 'Big terrain, same routine.',
  },
  {
    id: 'one-strike',
    title: 'One Strike',
    blurb: 'Two legs, 10° W, zero mistakes.',
    tag: 'No misses',
    difficulty: 3,
    bullets: ['One mistake ends the run', 'Check every step'],
    maxMistakes: 0,
    winNote: 'Clean navigation, start to finish.',
  },
];
