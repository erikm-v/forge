import type { VariantMeta } from '../variants';

export type FoodId = 'chop' | 'patty' | 'thigh' | 'sausage';
/** one piece of food; `trim` = has a fat cap / skin flap that must be cut off first */
export type ItemSpec = { food: FoodId; trim?: boolean };

/** Game-specific knobs. Every field optional: undefined = base game behaviour. */
export type FlareVariant = VariantMeta & {
  /** brief-card bullets (1-2 short lines stating the twist) */
  bullets?: string[];
  /** the food (base: fat-capped chop, burger, thigh) */
  items?: ItemSpec[];
  /** item size (base 1) */
  scale?: number;
  /** gas grill: a burner knob instead of the vent */
  gas?: boolean;
  /** greasy grates: scrub them with the wire brush first */
  grates?: boolean;
  /** grease in the tray (base 1) */
  tray?: number;
  /** wind gusts fan every flame at once */
  wind?: boolean;
  /** seconds on the clock */
  timeLimit?: number;
  /** no lid: only moving the food and shutting the air works */
  noLid?: boolean;
  /** wet marinade: pat dry with the towel; the oil brush is a trap */
  marinade?: boolean;
  /** dark: only the fire lights the grill, no zone labels */
  night?: boolean;
  /** mistakes allowed before the run fails (undefined = unlimited) */
  maxMistakes?: number;
  /** cook seconds (with food on the grill) at which grease fires start */
  greaseAt?: number[];
  /** fat drip multiplier (base 1) */
  fat?: number;
  /** cooking speed multiplier (base 1) */
  cook?: number;
  /** result-card note on a win */
  winNote?: string;
};

export const flareVariants: FlareVariant[] = [
  {
    id: 'crowded-grill',
    title: 'Crowded Grill',
    blurb: 'Six fatty pieces, one fire. Keep a cool lane open.',
    tag: 'Crowded',
    difficulty: 2,
    bullets: ['Six pieces drip at once', 'Leave room on the cool side to dodge flames'],
    items: [{ food: 'chop', trim: true }, { food: 'patty' }, { food: 'patty' }, { food: 'sausage' }, { food: 'sausage' }, { food: 'thigh' }],
    scale: 0.78,
    winNote: 'Never fill the hot side. The cool zone is your escape lane.',
  },
  {
    id: 'gas-grill',
    title: 'Gas Grill',
    blurb: 'Burner knob instead of vents. Turn it down, turn it off.',
    tag: 'Gas',
    difficulty: 2,
    bullets: ['Twist the knob to turn the burner down', 'Grease fire: burner OFF and lid down'],
    gas: true,
    winNote: 'On gas, killing the burner starves the fire like shutting vents.',
  },
  {
    id: 'greasy-grates',
    title: 'Greasy Grates',
    blurb: 'Last cook never got cleaned. Scrub first, the tray is brimming.',
    tag: 'Grimy',
    difficulty: 1,
    bullets: ['Scrub the old grease off the grate', 'The tray is overflowing: empty it'],
    grates: true,
    tray: 1.8,
    greaseAt: [9],
    winNote: 'Brush after every cook. Old grease is fuel waiting to light.',
  },
  {
    id: 'windy-day',
    title: 'Windy Day',
    blurb: 'Gusts fan every flame at once. Watch the trees.',
    tag: 'Wind',
    difficulty: 2,
    bullets: ['Gusts feed the fire air', 'When the wind picks up, lid down or move fast'],
    wind: true,
    winNote: 'Wind is oxygen. Grill in shelter, lid down when it gusts.',
  },
  {
    id: 'chicken-skin',
    title: 'Skin-On Thighs',
    blurb: 'Fatty skin flaps everywhere. Trim them, then keep them moving.',
    tag: 'Skin-on',
    difficulty: 2,
    bullets: ['Trim the loose skin flaps', 'Chicken must be cooked through: no raw plating'],
    items: [{ food: 'thigh', trim: true }, { food: 'thigh', trim: true }, { food: 'thigh' }, { food: 'thigh' }],
    scale: 0.9,
    fat: 1.35,
    winNote: 'Loose skin is pure fat. Trim it and the flare-ups halve.',
  },
  {
    id: 'dinner-rush',
    title: 'Dinner Rush',
    blurb: 'Hungry crowd, 90 seconds. Speed without panic.',
    tag: 'Rush',
    difficulty: 3,
    bullets: ['90 seconds for everything', 'Hot fire: food cooks and flares faster'],
    items: [{ food: 'chop', trim: true }, { food: 'patty' }, { food: 'sausage' }, { food: 'patty' }],
    scale: 0.9,
    timeLimit: 90,
    cook: 1.35,
    fat: 1.2,
    greaseAt: [10],
    winNote: 'Fast is calm moves, not water on the fire.',
  },
  {
    id: 'no-lid',
    title: 'Lost the Lid',
    blurb: 'Lid hinge snapped. Only moving food and shutting air work.',
    tag: 'No lid',
    difficulty: 2,
    bullets: ['No lid to smother flames', 'Grease fire: food off the heat, vents shut'],
    noLid: true,
    winNote: 'No lid? Pull the fuel (food) away and choke the air.',
  },
  {
    id: 'sticky-marinade',
    title: 'Sticky Marinade',
    blurb: 'Oily, wet marinade drips straight into the coals. Pat it dry.',
    tag: 'Marinade',
    difficulty: 1,
    bullets: ['Wet marinade drips and flares', 'Pat it dry. It needs no extra oil'],
    marinade: true,
    winNote: 'Pat marinades dry: less drip, less flame, better crust.',
  },
  {
    id: 'night-cook',
    title: 'Night Cook',
    blurb: 'After dark. Only the coals light the grill. No labels.',
    tag: 'Night',
    difficulty: 2,
    bullets: ['It is dark: read the fire', 'No zone labels. Hot side is where the coals glow'],
    night: true,
    winNote: 'Know your zones by the coals, not the labels.',
  },
  {
    id: 'pitmaster',
    title: 'Pitmaster',
    blurb: 'Two grease fires, one mistake ends it.',
    tag: 'Pitmaster',
    difficulty: 3,
    bullets: ['Any wrong move ends the cook', 'Two grease fires are coming'],
    maxMistakes: 0,
    greaseAt: [7, 17],
    fat: 1.15,
    winNote: 'Clean run. Move, lid, vents. Never water.',
  },
];
