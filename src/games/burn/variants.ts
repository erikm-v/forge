import type { VariantMeta } from '../variants';

export type BurnSource = 'flames' | 'chemical' | 'electrical' | 'scald' | 'sun' | 'oil' | 'contact';
export type BurnDepth = 'superficial' | 'partial' | 'full';

/** Game-specific knobs. Every field optional: undefined = base game behaviour. */
export type BurnVariant = VariantMeta & {
  /** brief-card bullets (1-2 short lines stating the twist) */
  bullets?: string[];
  /** what burned him (base: clothing on fire) */
  source?: BurnSource;
  /** how deep (base: partial thickness, blistered) */
  depth?: BurnDepth;
  /** burn size in the casualty's palms (palm + fingers = about 1% of the body) */
  palms?: number;
  /** body part shown (base: forearm) */
  part?: 'forearm' | 'hand' | 'calf';
  /** casualty is a small child */
  child?: boolean;
  /** mistakes allowed before the run fails (undefined = unlimited) */
  maxMistakes?: number;
  /** result-card note on a win */
  winNote?: string;
};

export const burnVariants: BurnVariant[] = [
  {
    id: 'chemical',
    title: 'Lime Powder',
    blurb: 'Bag of hydrated lime split over his forearm and glove.',
    tag: 'Chemical',
    difficulty: 2,
    bullets: ['Brush dry powder off BEFORE any water', 'Then flush for at least 20 minutes'],
    source: 'chemical',
    palms: 1.5,
    winNote: 'Dry chemical: brush, strip contaminated gear, flush 20+ minutes, get checked.',
  },
  {
    id: 'electrical',
    title: 'Frayed Cord',
    blurb: 'Shock from a damaged extension cord. Small burn, big danger.',
    tag: 'Electrical',
    difficulty: 3,
    bullets: ['Power off before you touch him', 'Find the entry AND the exit burn'],
    source: 'electrical',
    part: 'hand',
    palms: 0.3,
    winNote: 'Electrical burns can hide deep damage and upset the heart. Always 911.',
  },
  {
    id: 'child-scald',
    title: 'Coffee Scald',
    blurb: 'Toddler pulled a hot mug off the table onto his arm.',
    tag: 'Child',
    difficulty: 2,
    bullets: ['Wet hot clothing off (unless stuck)', 'Cool the burn, keep the rest of him warm'],
    source: 'scald',
    child: true,
    palms: 1.5,
    winNote: 'Kids lose heat fast: cool the burn, blanket the rest, see a doctor.',
  },
  {
    id: 'sunburn',
    title: 'Fishing Trip Sunburn',
    blurb: 'Eight hours on the water, no shirt. Red, hot, no blisters.',
    tag: 'Sunburn',
    difficulty: 1,
    bullets: ['Out of the sun first', 'Cool, soothe with aloe, drink water'],
    source: 'sun',
    depth: 'superficial',
    palms: 9,
    winNote: 'Shade, cool, aloe, water. Blisters over a big area, fever or chills? See a doctor.',
  },
  {
    id: 'engine-oil',
    title: 'Hot Engine Oil',
    blurb: 'Oil change on a hot engine. Oil splashed across the back of his hand.',
    tag: 'Hot oil',
    difficulty: 2,
    bullets: ['Ring and watch off before the hand swells', 'Hand burns always get checked'],
    source: 'oil',
    part: 'hand',
    palms: 0.8,
    winNote: 'Let the engine cool. Hands, face, feet, groin and joints always see a doctor.',
  },
  {
    id: 'muffler',
    title: 'Muffler Burn',
    blurb: 'Calf touched a hot motorcycle exhaust. Small, one blister.',
    tag: 'Minor',
    difficulty: 1,
    bullets: ['Cool it 20 minutes, even if it is small', 'Smaller than his palm, not a special area'],
    source: 'contact',
    part: 'calf',
    palms: 0.4,
    winNote: 'Small and superficial: cool, cover, leave the blister. Watch for infection.',
  },
  {
    id: 'deep-burn',
    title: 'Gas Can Flash',
    blurb: 'Fuel flashed. Part of the burn is white, leathery and does not hurt.',
    tag: 'Deep',
    difficulty: 3,
    bullets: ['Stop, drop, roll first', 'Painless white or charred skin is deep: 911'],
    depth: 'full',
    palms: 3,
    maxMistakes: 1,
    winNote: 'Deep burns can feel numb. White, leathery or charred = emergency.',
  },
];
