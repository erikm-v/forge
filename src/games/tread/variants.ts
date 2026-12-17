import type { VariantMeta } from '../variants';

export type WheelId = 'FL' | 'FR' | 'RL' | 'RR';
/** what wore this tire: even, center (overinflated), both edges (underinflated), one edge (alignment), cupping (suspension) */
export type Cause = 'even' | 'over' | 'under' | 'align' | 'cup';
/** one wheel: groove depths in 32nds of an inch, outer shoulder groove first; pressure now; pad friction left in mm */
export type WheelSpec = { g: [number, number, number, number]; psi: number; cause: Cause; pad: number; scored?: boolean };
export type CarSpec = {
  drive: 'FWD' | 'RWD' | 'AWD';
  /** door-jamb cold pressures */
  sticker: { front: number; rear: number };
  directional?: boolean;
  /** front and rear tire sizes (only for staggered setups) */
  sizes?: { front: string; rear: string };
  wheels: Record<WheelId, WheelSpec>;
};

/** Game-specific knobs. Every field optional: undefined = base game behaviour. */
export type TreadVariant = VariantMeta & {
  /** brief-card bullets (1-2 short lines stating the twist) */
  bullets?: string[];
  car?: CarSpec;
  /** no tread gauge: judge depth with a penny and a quarter */
  coins?: boolean;
  /** dark garage: only what the torch lights can be read */
  dark?: boolean;
  /** seconds on the clock */
  timeLimit?: number;
  /** road test: a light scrape on the first stops that fades (surface rust after rain) */
  rustScrape?: boolean;
  /** wrong moves allowed before the run fails */
  maxMistakes?: number;
  /** result-card note on a win */
  winNote?: string;
};

export const BASE_CAR: CarSpec = {
  drive: 'FWD',
  sticker: { front: 35, rear: 35 },
  wheels: {
    FL: { g: [6, 3, 3, 6], psi: 43, cause: 'over', pad: 3 },
    FR: { g: [7, 7, 7, 7], psi: 31, cause: 'even', pad: 3 },
    RL: { g: [8, 8, 8, 8], psi: 35, cause: 'even', pad: 7 },
    RR: { g: [3, 6, 6, 3], psi: 24, cause: 'under', pad: 7 },
  },
};

export const treadVariants: TreadVariant[] = [
  {
    id: 'rwd-truck',
    title: 'Pickup, Pulls Right',
    blurb: 'Rear-wheel-drive truck. The fronts are eaten on one edge.',
    tag: 'RWD',
    difficulty: 2,
    bullets: ['Rear-wheel-drive pickup, 35 front / 40 rear', 'One-edge wear means alignment'],
    car: {
      drive: 'RWD',
      sticker: { front: 35, rear: 40 },
      wheels: {
        FL: { g: [2, 5, 7, 8], psi: 35, cause: 'align', pad: 8 },
        FR: { g: [4, 6, 7, 8], psi: 34, cause: 'align', pad: 8 },
        RL: { g: [7, 7, 7, 7], psi: 37, cause: 'even', pad: 6 },
        RR: { g: [7, 7, 7, 7], psi: 40, cause: 'even', pad: 6 },
      },
    },
    winNote: 'One worn edge = alignment. RWD: rears straight forward, fronts cross back.',
  },
  {
    id: 'awd-suv',
    title: 'Family SUV',
    blurb: 'All-wheel drive, squeal from the back, one soft tire.',
    tag: 'AWD',
    difficulty: 2,
    bullets: ['All-wheel drive: rotate like RWD', 'Road test first: where is the noise?'],
    car: {
      drive: 'AWD',
      sticker: { front: 33, rear: 33 },
      wheels: {
        FL: { g: [6, 6, 6, 6], psi: 32, cause: 'even', pad: 6 },
        FR: { g: [6, 6, 6, 6], psi: 33, cause: 'even', pad: 6 },
        RL: { g: [3, 5, 5, 3], psi: 22, cause: 'under', pad: 2 },
        RR: { g: [6, 6, 6, 6], psi: 34, cause: 'even', pad: 2 },
      },
    },
    winNote: 'Both edges worn = run low. Squeal = wear tabs on thin pads.',
  },
  {
    id: 'directional',
    title: 'Directional Tires',
    blurb: 'V-tread tires with arrows. They can only roll one way.',
    tag: 'Arrows',
    difficulty: 2,
    bullets: ['Arrows on the tires: directional tread', 'They must keep rolling the same way'],
    car: {
      drive: 'FWD',
      directional: true,
      sticker: { front: 34, rear: 34 },
      wheels: {
        FL: { g: [5, 5, 5, 5], psi: 34, cause: 'even', pad: 9 },
        FR: { g: [5, 5, 5, 5], psi: 30, cause: 'even', pad: 9 },
        RL: { g: [8, 8, 8, 8], psi: 34, cause: 'even', pad: 9 },
        RR: { g: [8, 8, 8, 8], psi: 36, cause: 'even', pad: 9 },
      },
    },
    winNote: 'Directional tires: front to back on the same side only.',
  },
  {
    id: 'staggered',
    title: 'Staggered Sports Car',
    blurb: 'Wider rears than fronts. Where can they even go?',
    tag: 'Staggered',
    difficulty: 3,
    bullets: ['Rears are wider than fronts', 'Different sizes cannot swap front to back'],
    car: {
      drive: 'RWD',
      sizes: { front: '225', rear: '255' },
      sticker: { front: 36, rear: 38 },
      wheels: {
        FL: { g: [7, 7, 7, 7], psi: 36, cause: 'even', pad: 7 },
        FR: { g: [7, 7, 7, 7], psi: 35, cause: 'even', pad: 7 },
        RL: { g: [6, 6, 6, 6], psi: 38, cause: 'even', pad: 8 },
        RR: { g: [6, 3, 3, 6], psi: 46, cause: 'over', pad: 8 },
      },
    },
    winNote: 'Staggered, non-directional: side to side on the same axle.',
  },
  {
    id: 'penny-test',
    title: 'Penny Test',
    blurb: 'No gauge in the glovebox. A penny and a quarter will do.',
    tag: 'Coins',
    difficulty: 2,
    bullets: ['Penny: Lincoln head down. All of his head = 2/32"', 'Quarter: top of Washington\'s head = under 4/32"'],
    coins: true,
    car: {
      drive: 'FWD',
      sticker: { front: 35, rear: 35 },
      wheels: {
        FL: { g: [2, 2, 2, 2], psi: 35, cause: 'even', pad: 6 },
        FR: { g: [4, 4, 4, 4], psi: 33, cause: 'even', pad: 6 },
        RL: { g: [7, 7, 7, 7], psi: 35, cause: 'even', pad: 8 },
        RR: { g: [6, 6, 6, 6], psi: 37, cause: 'even', pad: 8 },
      },
    },
    winNote: 'Penny for legal, quarter for wet-weather grip.',
  },
  {
    id: 'dim-garage',
    title: 'Dim Garage',
    blurb: 'Bulb is out. Your torch follows your finger.',
    tag: 'Dark',
    difficulty: 2,
    bullets: ['Only what your torch lights can be read', 'Light the caliper to see the pad'],
    dark: true,
    car: {
      drive: 'AWD',
      sticker: { front: 35, rear: 35 },
      wheels: {
        FL: { g: [5, 5, 5, 5], psi: 35, cause: 'even', pad: 2 },
        FR: { g: [5, 5, 5, 5], psi: 33, cause: 'even', pad: 2 },
        RL: { g: [7, 7, 7, 7], psi: 35, cause: 'even', pad: 7 },
        RR: { g: [7, 6, 4, 2], psi: 35, cause: 'align', pad: 7 },
      },
    },
    winNote: 'No light, no inspection. Always light the job.',
  },
  {
    id: 'used-car',
    title: 'Used Car Lot',
    blurb: 'Seller is waiting. Full tire and brake check against the clock.',
    tag: 'Timed',
    difficulty: 3,
    bullets: ['3 minutes for all four wheels', 'Scalloped patches mean worn suspension'],
    timeLimit: 180,
    car: {
      drive: 'FWD',
      sticker: { front: 32, rear: 32 },
      wheels: {
        FL: { g: [6, 6, 6, 6], psi: 30, cause: 'even', pad: 2 },
        FR: { g: [2, 2, 3, 3], psi: 32, cause: 'even', pad: 2 },
        RL: { g: [5, 6, 6, 5], psi: 32, cause: 'cup', pad: 8 },
        RR: { g: [6, 6, 6, 6], psi: 33, cause: 'even', pad: 8 },
      },
    },
    winNote: 'Every fix you found is money off the price, or a reason to walk.',
  },
  {
    id: 'grinding',
    title: 'Grinding Stop',
    blurb: 'It grinds every stop. Find the metal-on-metal wheel.',
    tag: 'Grinding',
    difficulty: 2,
    bullets: ['Road test: grinding, not squealing', 'Gone pads score the rotor too'],
    car: {
      drive: 'RWD',
      sticker: { front: 35, rear: 35 },
      wheels: {
        FL: { g: [6, 6, 6, 6], psi: 35, cause: 'even', pad: 5 },
        FR: { g: [6, 6, 6, 6], psi: 34, cause: 'even', pad: 5 },
        RL: { g: [6, 6, 6, 6], psi: 35, cause: 'even', pad: 0, scored: true },
        RR: { g: [6, 6, 6, 6], psi: 36, cause: 'even', pad: 1, scored: true },
      },
    },
    winNote: 'Grinding = pads gone. New pads AND rotors, and do not drive it.',
  },
  {
    id: 'rainy-scrape',
    title: 'Morning After Rain',
    blurb: 'A scrape on the first few stops, then silence. Panic or not?',
    tag: 'Decoy',
    difficulty: 1,
    bullets: ['A light scrape that fades after a few stops', 'Measure before you sell a brake job'],
    rustScrape: true,
    car: {
      drive: 'FWD',
      sticker: { front: 36, rear: 36 },
      wheels: {
        FL: { g: [4, 4, 4, 4], psi: 36, cause: 'even', pad: 9 },
        FR: { g: [4, 4, 5, 5], psi: 35, cause: 'even', pad: 9 },
        RL: { g: [8, 8, 8, 8], psi: 36, cause: 'even', pad: 10 },
        RR: { g: [8, 8, 8, 8], psi: 38, cause: 'even', pad: 10 },
      },
    },
    winNote: 'Surface rust after rain scrapes for a few stops. Normal.',
  },
];
