import type { VariantMeta } from '../variants';

export type FoodKind = 'steak' | 'thick' | 'patty' | 'thigh' | 'sausage' | 'corn' | 'fish';

/** Per-item doneness goal: rested core range, the pull window shown to the player, and a tag drawn on the item. */
export type ItemGoal = { label: string; target: [number, number]; pull: [number, number] };

/** Game-specific knobs. Every field optional: undefined = base game behaviour. */
export type GrillVariant = VariantMeta & {
  /** what's on the grill (own cook model + art, see foods.ts). Default steak. */
  food?: FoodKind;
  /** how many pieces. Default 1. */
  count?: number;
  /** per-item goals (overrides the food's default target) */
  goals?: ItemGoal[];
  /** draw scale for the pieces (fit several on the board) */
  scale?: number;
  /** grill heat multiplier */
  heat?: number;
  /** seconds to plate everything */
  timeLimit?: number;
  /** all plated pieces must land within this many seconds of each other */
  serveWithin?: number;
  /** charcoal kettle: draggable air vent, fire level drifts, gusts, coals burn down */
  vents?: boolean;
  /** flare-ups turn into grease fires: smother with the lid, water is a trap */
  greaseFire?: boolean;
  /** smash press tool (patties) */
  press?: boolean;
  /** oil rag tool: food sticks to un-oiled bars */
  oil?: boolean;
  /** turning more often than this costs a star */
  maxFlips?: number;
  /** note card on the deck: [small, BIG, small] */
  card?: [string, string, string];
  /** brief bullets (max 2, short) */
  bullets?: string[];
  /** result line on a perfect cook */
  win?: string;
};

export const grillVariants: GrillVariant[] = [
  {
    id: 'street-corn',
    title: 'Street Corn',
    blurb: 'Three cobs, four sides each. Roll them for an even char.',
    tag: 'Corn',
    difficulty: 1,
    food: 'corn',
    count: 3,
    card: ['CHAR', 'ALL 4', 'sides, no black'],
    bullets: ['Flick a cob UP to roll it a quarter turn', 'Char all 4 sides into the green band, then plate'],
    win: 'Sweet, smoky, evenly charred.',
  },
  {
    id: 'blue-rare-blitz',
    title: 'Blue-Rare Blitz',
    blurb: 'Blazing grill, 70 seconds. Hard crust, cool red centre.',
    tag: 'Speed',
    difficulty: 1,
    heat: 1.2,
    timeLimit: 70,
    goals: [{ label: 'BLUE', target: [44, 51], pull: [42, 46] }],
    card: ['PULL AT', '42–46°', 'beat the clock'],
    bullets: ['The grill is ripping hot — crust comes fast', 'Plate at 42–46°C before the clock hits zero'],
    win: 'Seared outside, blue-rare inside. Fast.',
  },
  {
    id: 'reverse-sear',
    title: 'Reverse Sear',
    blurb: 'A thick tomahawk: slow on the cool side first, sear last.',
    tag: 'Thick cut',
    difficulty: 2,
    food: 'thick',
    card: ['COOL TO 40°', 'SEAR', 'pull 52–54°'],
    bullets: ['Wet surface won’t brown — dry it on the COOL side to ~40°C', 'Then sear both sides hot and pull at 52–54°C'],
    win: 'Edge-to-edge pink, thin grey band.',
  },
  {
    id: 'smash-burgers',
    title: 'Smash Burgers',
    blurb: 'Smash each ball flat once, early. Flip once. Never press again.',
    tag: 'Smash',
    difficulty: 2,
    food: 'patty',
    count: 3,
    press: true,
    maxFlips: 1,
    card: ['SMASH ONCE', '70°+', 'flip once'],
    bullets: ['Drop a ball on the griddle, drag the PRESS onto it right away', 'One flip each. Plate at 70°C+'],
    win: 'Lacy crust, juicy middle. Smashed it.',
  },
  {
    id: 'chicken-thighs',
    title: 'Chicken Thighs',
    blurb: 'Fatty skin flares a lot. Crisp it, then cook to a safe 74°C.',
    tag: 'Food safety',
    difficulty: 2,
    food: 'thigh',
    count: 2,
    card: ['SAFE AT', '74°+', 'probe both'],
    bullets: ['Chicken fat flares often — dodge to the cool side', 'Probe both: under 74°C is unsafe'],
    win: 'Crackling skin, safe and juicy.',
  },
  {
    id: 'bangers',
    title: 'Bangers',
    blurb: 'Four sausages: roll for even colour, don’t let them split.',
    tag: 'Sausages',
    difficulty: 2,
    food: 'sausage',
    count: 4,
    card: ['MEDIUM HEAT', '71°+', 'no splits'],
    bullets: ['Too long over the hottest coals and they burst', 'Roll each through 4 sides, plate at 71°C+'],
    win: 'Even brown, plump, not a single split.',
  },
  {
    id: 'grease-fire',
    title: 'Grease Fire',
    blurb: 'Fatty ribeye. When fat ignites, the lid is your only friend.',
    tag: 'Fire!',
    difficulty: 2,
    greaseFire: true,
    card: ['PULL AT', '52–54°', 'fire? LID ON'],
    bullets: ['Grease fires don’t die on their own — drag the LID on to smother', 'Never water: it explodes into a fireball'],
    win: 'Fire tamed, steak saved.',
  },
  {
    id: 'salmon-skin',
    title: 'Crispy Salmon',
    blurb: 'Oil the grate, skin down, and don’t touch it until it lets go.',
    tag: 'Fish',
    difficulty: 3,
    food: 'fish',
    oil: true,
    maxFlips: 1,
    card: ['PULL AT', '47–50°', 'skin crisp'],
    bullets: ['Rub the oily RAG over the bars, then lay it skin-side down', 'Move it too early and the skin tears. Flip once'],
    win: 'Glass-crisp skin, silky centre.',
  },
  {
    id: 'two-guests',
    title: 'Two Guests',
    blurb: 'One wants rare, one wants medium. Serve them together.',
    tag: 'Timing',
    difficulty: 3,
    count: 2,
    scale: 0.72,
    goals: [
      { label: 'RARE', target: [47, 53], pull: [45, 48] },
      { label: 'MED', target: [57, 63], pull: [55, 58] },
    ],
    serveWithin: 20,
    card: ['PULL RARE', '45–48°', 'MED at 55–58°'],
    bullets: ['RARE pulls at 45–48°C, MED at 55–58°C', 'Plate both within 20 s of each other'],
    win: 'Both guests happy, plates hit together.',
  },
  {
    id: 'kettle-vents',
    title: 'Windy Kettle',
    blurb: 'Dying coals and gusty wind. Work the air vent to hold the heat.',
    tag: 'Heat control',
    difficulty: 3,
    vents: true,
    card: ['PULL AT', '52–54°', 'keep FIRE green'],
    bullets: ['Slide the VENT: more air = hotter coals', 'Gusts spike it, dying coals sag it — keep it in the green'],
    win: 'Fire mastered, steak nailed.',
  },
];
