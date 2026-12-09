import type { VariantMeta } from '../variants';

/**
 * Game-specific knobs. Every field optional: undefined = base game behaviour.
 * Levels are in dipstick/tank units: 0 = MIN line, 1 = MAX line.
 */
export type FluidsVariant = VariantMeta & {
  /** brief-card bullets (1-2 short lines stating the twist) */
  bullets?: string[];
  /** oil level at the start (base -0.45: a bit under MIN) */
  oil?: number;
  /** what the oil looks like on the stick */
  oilLook?: 'fresh' | 'dark' | 'milky';
  /** coolant level (base -0.3) */
  coolant?: number;
  /** brake fluid level (base 0.85). Below 0 = a real problem: tag it */
  brake?: number;
  /** washer tank fill 0..1 (base 0.12) */
  washer?: number;
  /** engine temp gauge at the start, 0 cold .. 1 hot (base 0.78; coolant cap is unsafe above 0.4) */
  temp?: number;
  /** gauge drop per second (base 0.022) */
  coolRate?: number;
  /** dipstick reads "still draining" while the gauge is above this */
  drainAbove?: number;
  /** dark garage: only a pool of torchlight where you work */
  dark?: boolean;
  /** worn caps: no symbols, read colour and position */
  noSymbols?: boolean;
  /** a different car: everything on the other side */
  mirror?: boolean;
  /** seconds on the clock */
  timeLimit?: number;
  /** a second, wrong-type coolant jug in the tray */
  decoy?: boolean;
  /** coolant leak: top up AND tag it */
  leak?: boolean;
  /** fluid extractor pump in the tray from the start */
  pump?: boolean;
  /** wrong moves allowed before the run fails */
  maxMistakes?: number;
  /** result-card note on a win */
  winNote?: string;
};

export const fluidsVariants: FluidsVariant[] = [
  {
    id: 'just-parked',
    title: 'Just Parked',
    blurb: 'Engine is hot. Oil still draining, coolant under pressure.',
    tag: 'Hot Engine',
    difficulty: 2,
    temp: 1,
    coolRate: 0.014,
    drainAbove: 0.74,
    bullets: ['Engine just switched off: gauge on HOT', 'Do the cold-safe jobs first, coolant last'],
    winNote: 'Hot coolant is under pressure. Always wait.',
  },
  {
    id: 'overfilled',
    title: 'Overfilled',
    blurb: 'Someone topped it up too far. Pump the extra out.',
    tag: 'Too Much',
    difficulty: 2,
    oil: 1.6,
    pump: true,
    bullets: ['Oil sits above MAX', 'Pump it out via the dipstick tube, then recheck'],
    winNote: 'Too much oil foams and blows seals.',
  },
  {
    id: 'old-oil',
    title: 'Old Oil',
    blurb: 'The oil is dark. Is that a problem?',
    tag: 'Dark Oil',
    difficulty: 1,
    oil: 0.55,
    oilLook: 'dark',
    coolant: 0.5,
    bullets: ['The oil on the stick is nearly black', 'Judge the level, not the colour'],
    winNote: 'Dark oil is normal with age. The level matters.',
  },
  {
    id: 'milky-oil',
    title: 'Milky Oil',
    blurb: 'Something on the dipstick looks like a milkshake.',
    tag: 'Milky',
    difficulty: 2,
    oil: 0.6,
    oilLook: 'milky',
    coolant: 0.5,
    bullets: ['The oil looks odd today', 'Problems get a mechanic tag'],
    winNote: 'Milky oil: coolant in the oil. Get it checked.',
  },
  {
    id: 'low-brake',
    title: 'Brake Drop',
    blurb: 'Brake fluid has dropped way below MIN.',
    tag: 'Low Brake',
    difficulty: 2,
    brake: -0.7,
    coolant: 0.5,
    bullets: ['The brake reservoir is way down', 'A big drop means pads or a leak'],
    winNote: 'Low brake fluid: see a mechanic.',
  },
  {
    id: 'night-check',
    title: 'Night Check',
    blurb: 'Dark garage. Your torch only lights where you work.',
    tag: 'Night',
    difficulty: 2,
    dark: true,
    bullets: ['Lights are out', 'The torch follows your hand'],
  },
  {
    id: 'worn-caps',
    title: 'Worn Caps',
    blurb: 'Cap symbols worn off. Know them by colour and spot.',
    tag: 'No Labels',
    difficulty: 3,
    noSymbols: true,
    bullets: ['Cap symbols are worn away', 'Yellow loop = dipstick, blue = washer'],
  },
  {
    id: 'other-car',
    title: 'Different Car',
    blurb: 'Mirror-image engine bay. Find everything again.',
    tag: 'New Layout',
    difficulty: 2,
    mirror: true,
    oil: -0.2,
    washer: 0.3,
    bullets: ['A different car: everything moved', 'Find each cap by its symbol'],
  },
  {
    id: 'quick-check',
    title: 'Gas Station',
    blurb: 'Full check before the pump frees up. 110 seconds.',
    tag: 'Timed',
    difficulty: 3,
    timeLimit: 110,
    temp: 0.55,
    coolRate: 0.05,
    bullets: ['110 seconds for the full check', 'Hood, 4 fluids, hood shut'],
  },
  {
    id: 'coolant-leak',
    title: 'Coolant Leak',
    blurb: 'Puddle under the car. Right coolant, then tag it.',
    tag: 'Leak',
    difficulty: 3,
    coolant: -0.75,
    leak: true,
    decoy: true,
    temp: 0.45,
    coolRate: 0.03,
    bullets: ['Coolant is way down: a leak', 'Two jugs: match what is in the tank'],
    winNote: 'Dropping coolant means a leak. Get it fixed.',
  },
];
