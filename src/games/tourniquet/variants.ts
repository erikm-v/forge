import type { VariantMeta } from '../variants';

/** what kind of bleed this is */
export type BleedKind = 'arterial' | 'minor' | 'impaled' | 'groin' | 'nose';
export type WoundSite = 'forearm' | 'thigh' | 'shin' | 'groin' | 'nose';

/** Game-specific knobs. Every field optional: undefined = base game behaviour. */
export type TourniquetVariant = VariantMeta & {
  /** brief-card bullets (1-2 short lines stating the twist) */
  bullets?: string[];
  /** bleed type (base: arterial) */
  kind?: BleedKind;
  /** where the wound is (base: forearm) */
  site?: WoundSite;
  /** no commercial tourniquet: wide cloth + stick (a thin cord is a trap) */
  improvised?: boolean;
  /** one tourniquet is not enough: a second goes above the first */
  second?: boolean;
  /** bleed speed multiplier (base 1) */
  rate?: number;
  /** seconds on the clock */
  timeLimit?: number;
  /** mistakes allowed before the run fails (undefined = unlimited) */
  maxMistakes?: number;
  /** result-card note on a win */
  winNote?: string;
};

export const tourniquetVariants: TourniquetVariant[] = [
  {
    id: 'minor-cut',
    title: 'Box Cutter Slip',
    blurb: 'A clean cut on the forearm. Bleeding, but not life-threatening.',
    tag: 'Minor',
    difficulty: 1,
    bullets: ['Steady, slow bleeding: pressure will stop it', 'Then rinse and cover. No tourniquet'],
    kind: 'minor',
    winNote: 'Pressure, rinse, cover. Tourniquets are for life-threatening bleeds only.',
  },
  {
    id: 'thigh-bleed',
    title: 'Chainsaw Kickback',
    blurb: 'Deep thigh wound, bright red and pumping. The thigh needs more turns.',
    tag: 'Thigh',
    difficulty: 2,
    bullets: ['Big muscle: it takes more windlass turns', 'Keep twisting until the bleeding stops'],
    site: 'thigh',
    rate: 1.15,
    winNote: 'Thighs take more turns. Twist until it stops, not until it slows.',
  },
  {
    id: 'near-knee',
    title: 'Just Below the Knee',
    blurb: 'The wound sits right under the knee joint.',
    tag: 'Joint',
    difficulty: 2,
    bullets: ['2-3 inches above would land on the knee', 'Never on a joint: go above it'],
    site: 'shin',
    winNote: 'Wound near a joint? Skip the joint and go above it.',
  },
  {
    id: 'second-tq',
    title: 'One Is Not Enough',
    blurb: 'Huge thigh bleed. Three turns and it is still coming.',
    tag: 'Two TQs',
    difficulty: 3,
    bullets: ['If 3 turns do not stop it, do not over-crank', 'Second tourniquet right above the first'],
    site: 'thigh',
    second: true,
    rate: 1.1,
    winNote: 'Still bleeding after one? Add a second just above it.',
  },
  {
    id: 'improvised',
    title: 'No Kit',
    blurb: 'No commercial tourniquet. A shirt, a stick and a shoelace.',
    tag: 'Improvised',
    difficulty: 3,
    bullets: ['Wide cloth band plus a stick as the windlass', 'A thin cord cuts in and fails'],
    improvised: true,
    winNote: 'Improvised: wide band, rigid stick, tie it off. Get a real one when you can.',
  },
  {
    id: 'impaled',
    title: 'Impaled Shard',
    blurb: 'A metal shard is stuck in his forearm.',
    tag: 'Impaled',
    difficulty: 2,
    bullets: ['Do not pull it out: it is plugging the wound', 'Pad around it, then bandage over the pads'],
    kind: 'impaled',
    winNote: 'Leave it in, pad around it, let the hospital take it out.',
  },
  {
    id: 'groin-pack',
    title: 'High in the Groin',
    blurb: 'Wound in the groin crease. No room for a tourniquet.',
    tag: 'Packing',
    difficulty: 3,
    bullets: ['Tourniquets cannot go on the groin', 'Pack the wound full, then press hard'],
    kind: 'groin',
    site: 'groin',
    winNote: 'Junctional wounds: pack it tight, press with both hands, do not let go.',
  },
  {
    id: 'nosebleed',
    title: 'Nosebleed',
    blurb: 'Elbow to the nose in pickup basketball.',
    tag: 'Nose',
    difficulty: 1,
    bullets: ['Lean forward, never back', 'Pinch the soft part 10-15 minutes, no peeking'],
    kind: 'nose',
    site: 'nose',
    winNote: 'Forward and pinch the soft part. Still going after 20 minutes? Get help.',
  },
  {
    id: 'bleed-out',
    title: 'Bleeding Out',
    blurb: 'Severe forearm bleed, blood loss comes fast. No time to dither.',
    tag: 'Rush',
    difficulty: 3,
    bullets: ['Bleeding is twice as fast', 'Skip the pressure: tourniquet straight away'],
    rate: 1.9,
    maxMistakes: 1,
    winNote: 'Life-threatening limb bleed and a tourniquet in hand? Use it first.',
  },
];
