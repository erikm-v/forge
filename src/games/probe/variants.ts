import type { VariantMeta } from '../variants';
import type { RoundSpec } from './probeSim';

/** Game-specific knobs. Every field optional: undefined = base game behaviour. */
export type ProbeVariant = VariantMeta & {
  /** brief-card bullets (1-2 short lines stating the twist) */
  bullets?: string[];
  /** the rounds to play (base: calibrate, chicken breast, burger, bone-in chop) */
  rounds?: RoundSpec[];
  /** calibration error of the thermometer in °C (base +3) */
  offset?: number;
  /** show °F first */
  unit?: 'C' | 'F';
  /** no cross-section view: you only see the outside, like real life */
  blind?: boolean;
  /** mistakes allowed before the run fails */
  maxMistakes?: number;
  winNote?: string;
};

export const BASE_ROUNDS: RoundSpec[] = [
  { kind: 'cal' },
  { kind: 'cook', items: [{ cut: 'breast' }] },
  { kind: 'cook', items: [{ cut: 'patty' }] },
  { kind: 'cook', items: [{ cut: 'chop' }] },
];

export const probeVariants: ProbeVariant[] = [
  {
    id: 'thick-ribeye',
    title: 'Thick Ribeye',
    blurb: 'A 4.5 cm ribeye for a medium-rare guest. Carryover is big.',
    tag: 'Carryover',
    difficulty: 2,
    bullets: ['Guest wants medium-rare: 54-57°C after resting', 'Thick cuts climb ~4-6°C while resting. Pull early'],
    rounds: [
      { kind: 'cook', items: [{ cut: 'steak', goal: 'mr' }] },
      { kind: 'cook', items: [{ cut: 'lamb' }] },
    ],
    winNote: 'Thick meat keeps cooking off the heat. Pull before the number.',
  },
  {
    id: 'bone-in',
    title: 'Bone-In',
    blurb: 'Thighs and chops with bone running through. Bone lies.',
    tag: 'Bone',
    difficulty: 2,
    bullets: ['Bone reads falsely. Keep the tip in meat', 'Thighs 74°C. Chops 63°C plus a 3 min rest'],
    rounds: [
      { kind: 'cook', items: [{ cut: 'thigh' }] },
      { kind: 'cook', items: [{ cut: 'chop' }, { cut: 'thigh', lead: 24 }], speed: 20 },
    ],
    winNote: 'Thickest part, tip in meat, not touching bone.',
  },
  {
    id: 'whole-bird',
    title: 'Whole Bird',
    blurb: 'A whole chicken, lid down on the cool side. Find the slowest spot.',
    tag: 'Whole bird',
    difficulty: 3,
    bullets: ['Check the thickest breast and inner thigh', 'Every spot must hit 74°C. The cavity is just hot air'],
    rounds: [{ kind: 'cook', items: [{ cut: 'whole', lead: 20 }] }],
    winNote: 'Whole birds: thickest breast and inner thigh, off the bone.',
  },
  {
    id: 'salmon',
    title: 'Salmon Night',
    blurb: 'Tapered fillets: the thin tail is done long before the thick end.',
    tag: 'Fish',
    difficulty: 1,
    bullets: ['Fish: 63°C (145°F) at the thickest part', 'The thin tail lies. Probe the thick end'],
    rounds: [
      { kind: 'cook', items: [{ cut: 'salmon' }] },
      { kind: 'cook', items: [{ cut: 'salmon' }, { cut: 'breast', lead: 22 }], speed: 16 },
    ],
    winNote: 'Tapered cuts: always probe the thickest end.',
  },
  {
    id: 'cookout',
    title: 'Cookout',
    blurb: 'Burger, sausage and chicken at once. Three different numbers.',
    tag: 'Juggle',
    difficulty: 3,
    bullets: ['Burger and sausage 71°C. Chicken 74°C', 'They finish at different times. Keep probing'],
    rounds: [{ kind: 'cook', items: [{ cut: 'patty', lead: 14 }, { cut: 'sausage', lead: 22 }, { cut: 'breast', lead: 20 }], speed: 11 }],
    winNote: 'Know each number before the food goes on.',
  },
  {
    id: 'fahrenheit',
    title: 'Fahrenheit Dial',
    blurb: 'A US thermometer. Same safe temps, in °F.',
    tag: '°F',
    difficulty: 1,
    unit: 'F',
    bullets: ['Poultry 165°F, ground 160°F, whole cuts 145°F', 'Ice water should read 32°F'],
    winNote: '165 / 160 / 145°F. Learn them both ways.',
  },
  {
    id: 'faulty',
    title: 'Faulty Thermometer',
    blurb: 'Your thermometer was dropped. It reads way off.',
    tag: 'Faulty',
    difficulty: 2,
    offset: 6.5,
    bullets: ['Dropped thermometers drift. Ice test it', 'Reading high = undercooked chicken'],
    rounds: [{ kind: 'cal' }, { kind: 'cook', items: [{ cut: 'breast' }] }, { kind: 'cook', items: [{ cut: 'sausage' }] }],
    winNote: 'Ice water check: 0°C / 32°F. Fix it or replace it.',
  },
  {
    id: 'thin-and-thick',
    title: 'Thin & Thick',
    blurb: 'A thin chop and a thick one side by side. Thin ones fly.',
    tag: 'Thin/thick',
    difficulty: 2,
    bullets: ['Thin cuts finish in minutes and barely carry over', 'Thick ones lag behind. Rest both 3 min'],
    rounds: [{ kind: 'cook', items: [{ cut: 'thinchop', lead: 12 }, { cut: 'chop', lead: 20 }], speed: 8 }],
    winNote: 'Thin cuts: watch closely. Thick cuts: plan the carryover.',
  },
  {
    id: 'no-xray',
    title: 'No X-Ray',
    blurb: 'Real life: you only see the outside. Find the centre by shape.',
    tag: 'Blind',
    difficulty: 3,
    blind: true,
    bullets: ['No cross-section view, just the outside', 'Aim for the middle of the thickest part'],
    rounds: [
      { kind: 'cook', items: [{ cut: 'breast' }] },
      { kind: 'cook', items: [{ cut: 'chop' }] },
      { kind: 'cook', items: [{ cut: 'thigh' }] },
    ],
    winNote: 'Thickest part, dead centre, off the bone. Every time.',
  },
  {
    id: 'inspector',
    title: 'Health Inspector',
    blurb: 'Calibrate, then cook. One mistake and you are shut down.',
    tag: 'Inspector',
    difficulty: 3,
    maxMistakes: 0,
    offset: -2.5,
    bullets: ['Any mistake ends the run', 'This one reads LOW. Fix it or overcook'],
    rounds: [{ kind: 'cal' }, { kind: 'cook', items: [{ cut: 'breast', lead: 20 }, { cut: 'patty', lead: 14 }], speed: 13 }],
    winNote: 'Calibrated, probed, rested. Inspection passed.',
  },
];
