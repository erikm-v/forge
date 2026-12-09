import type { VariantMeta } from '../variants';

export type Zone = 'hot' | 'med' | 'cool';
export type FoodId = 'burger' | 'thinSteak' | 'thickSteak' | 'chicken' | 'sausage' | 'veg' | 'brisket' | 'ribs' | 'roast';

/** Game-specific knobs. Every field optional: undefined = base game behaviour. */
export type ZonesVariant = VariantMeta & {
  /** brief-card bullets (1-2 short lines stating the twist) */
  bullets?: string[];
  /** gas grill: burner knobs instead of chimney / rake / vents */
  gas?: boolean;
  /** three-zone fire: hot pile, thin medium layer, empty cool side */
  three?: boolean;
  /** coals banked on the right (scene mirrored) */
  hotRight?: boolean;
  /** wind 0..1: blows poured coals sideways, fire runs hotter and gusty, peeks lose heat twice as fast */
  wind?: number;
  /** small kettle: narrow bowl, fewer coals, temperature swings fast */
  small?: boolean;
  /** low and slow: half a chimney, a water pan on the cool side, low target band */
  lowSlow?: boolean;
  /** air temperature °C (default 20) */
  ambient?: number;
  /** fire output multiplier (cold steel soaks heat) */
  heatMul?: number;
  /** lid-down minutes needed (default 10) */
  preheatMin?: number;
  /** lid temperature band °C (default 200-230) */
  band?: [number, number];
  /** what goes on the grill, and which zone it belongs in */
  foods?: [FoodId, Zone][];
  /** no zone labels, no target band on the dial, no grab hints */
  noGuides?: boolean;
  /** more mistakes than this fails the run */
  maxMistakes?: number;
  /** seconds for the whole setup */
  timeLimit?: number;
};

export const zonesVariants: ZonesVariant[] = [
  {
    id: 'gas-grill',
    title: 'Gas Grill Zones',
    blurb: 'Four burners. Light one side, leave the other off.',
    tag: 'Gas',
    difficulty: 1,
    gas: true,
    bullets: ['Lid UP before you light. Always.', 'Hot side to HIGH, cool side OFF'],
  },
  {
    id: 'three-zone',
    title: 'Three-Zone Fire',
    blurb: 'Hot pile, a thin medium layer, and an empty safe zone.',
    tag: '3 Zones',
    difficulty: 2,
    three: true,
    foods: [
      ['thinSteak', 'hot'],
      ['sausage', 'med'],
      ['veg', 'med'],
      ['roast', 'cool'],
    ],
    bullets: ['Skim a single layer into the middle', 'Sausages and veg cook on medium'],
  },
  {
    id: 'windy-deck',
    title: 'Windy Deck',
    blurb: 'Gusts blow the pour sideways and fan the fire.',
    tag: 'Wind',
    difficulty: 2,
    wind: 1,
    bullets: ['Pour upwind: the coals drift right', 'Wind fans the fire. Trim harder, no peeking'],
  },
  {
    id: 'small-kettle',
    title: 'Small Kettle',
    blurb: 'Tight bowl, fewer coals, temperature swings fast.',
    tag: 'Small',
    difficulty: 2,
    small: true,
    foods: [
      ['burger', 'hot'],
      ['chicken', 'cool'],
    ],
    bullets: ['Less room: aim the pour', 'Small grills react fast to the vent'],
  },
  {
    id: 'low-and-slow',
    title: 'Low & Slow',
    blurb: 'Half a chimney, a water pan, and a 110-135° smoker.',
    tag: 'Smoke',
    difficulty: 3,
    lowSlow: true,
    band: [110, 135],
    preheatMin: 12,
    foods: [
      ['brisket', 'cool'],
      ['ribs', 'cool'],
    ],
    bullets: ['Water pan on the cool side, under the meat', 'Trim the bottom vent: hold 110-135°'],
  },
  {
    id: 'cold-day',
    title: 'Cold Day',
    blurb: 'Freezing air soaks up heat. Preheat longer, never peek.',
    tag: 'Cold',
    difficulty: 2,
    ambient: -5,
    heatMul: 0.82,
    preheatMin: 15,
    bullets: ['Cold steel: preheat 15 minutes', 'Vents wide. Every peek costs more'],
  },
  {
    id: 'mixed-grill',
    title: 'Mixed Grill',
    blurb: 'Five foods, two zones. Know where each one goes.',
    tag: 'Mixed',
    difficulty: 2,
    foods: [
      ['burger', 'hot'],
      ['veg', 'hot'],
      ['thickSteak', 'cool'],
      ['chicken', 'cool'],
      ['ribs', 'cool'],
    ],
    bullets: ['Thin and quick: hot side', 'Thick, bone-in, slow: cool side'],
  },
  {
    id: 'hot-right',
    title: 'Table on the Left',
    blurb: 'Bank the coals right so the cool side is by your table.',
    tag: 'Mirror',
    difficulty: 1,
    hotRight: true,
    bullets: ['Hot side on the RIGHT this time', 'Top vent still goes over the cool side'],
  },
  {
    id: 'pitmaster',
    title: 'Pitmaster',
    blurb: 'No labels, no band on the dial. Two mistakes and you are out.',
    tag: 'Pro',
    difficulty: 3,
    noGuides: true,
    maxMistakes: 1,
    bullets: ['No zone labels, no target band', 'Hold 200-230°. Two mistakes fails'],
  },
  {
    id: 'dinner-rush',
    title: 'Dinner Rush',
    blurb: 'Guests are here. Full setup in 80 seconds.',
    tag: 'Rush',
    difficulty: 3,
    timeLimit: 80,
    bullets: ['80 seconds for the whole setup', 'Still no shortcuts on the preheat'],
  },
];
