import type { VariantMeta } from '../variants';
import type { Opts } from './stormSim';

/** Game-specific knobs. Every field optional: undefined = base game behaviour. */
export type StormVariant = VariantMeta & {
  /** brief-card bullets (1-2 short lines stating the twist) */
  bullets?: string[];
  opts?: Partial<Opts>;
  winNote?: string;
};

export const BASE_OPTS: Opts = {
  phases: ['lightning', 'water', 'cold'],
  terrain: 'ridge',
  hikers: 3,
  units: 'km',
  night: false,
  stormMul: 1,
  lull: false,
  water: 'boil',
  elev: 2400,
  cold: 'base',
};

export const stormVariants: StormVariant[] = [
  {
    id: 'above-treeline',
    title: 'Above Treeline',
    blurb: 'No forest, no car. Get low, spread out, crouch as a last resort.',
    tag: 'Alpine',
    difficulty: 3,
    bullets: ['No trees up here: head for the low basin', 'No shelter? Spread out, crouch on your pad'],
    opts: { phases: ['lightning'], terrain: 'summit', stormMul: 0.85 },
    winNote: 'No safe place outdoors. Low ground, spread out, crouch only as a last resort.',
  },
  {
    id: 'race-to-car',
    title: 'Race to the Car',
    blurb: 'The trailhead is close. A hard-topped car beats any tree.',
    tag: 'Car',
    difficulty: 1,
    bullets: ['A hard-topped car is real shelter', 'Get everyone inside before it is overhead'],
    opts: { phases: ['lightning'], terrain: 'trailhead' },
    winNote: 'Hard-topped vehicles and buildings are real shelter. Tents are not.',
  },
  {
    id: 'lakeside',
    title: 'Lakeside',
    blurb: 'Swimming when the thunder starts. Water is the worst place.',
    tag: 'Lake',
    difficulty: 2,
    bullets: ['Out of the water and off the beach', 'Skip the lone tree. Dense forest, spread out'],
    opts: { phases: ['lightning', 'water'], terrain: 'lake', elev: 1200 },
    winNote: 'Water and open shores are deadly in a storm. Get low and inland.',
  },
  {
    id: 'high-camp',
    title: 'High Camp',
    blurb: 'Camp at 3,300 m. Water boils cooler up here: boil longer.',
    tag: 'Altitude',
    difficulty: 1,
    bullets: ['Above 2,000 m (6,500 ft): boil 3 minutes', 'Start timing at a ROLLING boil'],
    opts: { phases: ['water'], elev: 3300 },
    winNote: 'Rolling boil: 1 minute, or 3 minutes above 2,000 m (6,500 ft).',
  },
  {
    id: 'silty-creek',
    title: 'Silty Creek',
    blurb: 'Cloudy water only. Pre-filter, pump, then disinfect.',
    tag: 'Filter',
    difficulty: 2,
    bullets: ['Strain cloudy water through cloth first', 'Filter, then a tablet. Wait the label time'],
    opts: { phases: ['water'], water: 'filter' },
    winNote: 'Settle or strain, filter, then disinfect and wait the full time.',
  },
  {
    id: 'cold-rain',
    title: 'Cold Rain',
    blurb: 'All-day drizzle, wind and sleet. Layer it right or go down.',
    tag: 'Wet cold',
    difficulty: 2,
    bullets: ['Shell on in rain. Shed layers when climbing', 'Then spot and treat hypothermia'],
    opts: { phases: ['cold'], cold: 'rain' },
    winNote: 'Wet + wind is the killer. Wicking base, insulation, shell. No cotton.',
  },
  {
    id: 'night-storm',
    title: 'Night Storm',
    blurb: 'Dark ridge, no labels. Only the flashes show the terrain.',
    tag: 'Night',
    difficulty: 3,
    bullets: ['Read the land in the flashes', 'Count every flash-to-bang'],
    opts: { phases: ['lightning'], night: true, lull: true },
    winNote: 'Thunder came back after a lull: the 30 minute clock restarts.',
  },
  {
    id: 'scout-troop',
    title: 'Scout Troop',
    blurb: 'Five hikers. More people, more spacing to manage.',
    tag: 'Group',
    difficulty: 2,
    bullets: ['Five people to move off the summit', 'Spread them ~15 m (50 ft) apart'],
    opts: { phases: ['lightning'], hikers: 5 },
    winNote: 'Spread out so one strike cannot hurt the whole group.',
  },
  {
    id: 'us-trail',
    title: 'US Trail',
    blurb: 'Miles and feet: 5 seconds per mile, boil 3 min above 6,500 ft.',
    tag: 'Miles',
    difficulty: 2,
    bullets: ['Flash-to-bang ÷ 5 = miles', 'Camp at 7,500 ft (2,300 m): boil 3 minutes'],
    opts: { phases: ['lightning', 'water'], units: 'mi', elev: 2300 },
    winNote: '30 s ≈ 6 miles. Inside that, you should already be in safer terrain.',
  },
  {
    id: 'full-day',
    title: 'Full Day Out',
    blurb: 'Fast storm, fake lull, high camp, cold rain. Two slips allowed.',
    tag: 'Expert',
    difficulty: 3,
    bullets: ['A fast storm and a fake lull', 'More than two mistakes ends the trip'],
    opts: { stormMul: 1.4, lull: true, elev: 3100, cold: 'rain', maxMistakes: 2 },
    winNote: 'Storm, water, cold: handled. Trail boss.',
  },
];
