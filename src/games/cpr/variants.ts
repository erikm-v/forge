import type { VariantMeta } from '../variants';

/** Game-specific knobs. Every field optional: undefined = base game behaviour. */
export type CprVariant = VariantMeta & {
  /** brief-card bullets (1-2 short lines stating the twist) */
  bullets?: string[];
  /**
   * How it starts. 'choke' (base): a standing adult choking. 'collapse': someone already down.
   * 'infantChoke': a choking baby held on your forearm.
   */
  start?: 'choke' | 'collapse' | 'infantChoke';
  /** who the patient is (base adult) */
  patient?: 'adult' | 'child' | 'infant' | 'pregnant';
  /** choking only: the object pops out on this thrust of round 2 instead of a collapse */
  clears?: boolean;
  /** untrained / unwilling bystander: continuous compressions, no breaths */
  handsOnly?: boolean;
  /** an AED arrives (base true for adults) */
  aed?: boolean;
  /** chest is wet (pool, rain): dry it before the pads */
  wetChest?: boolean;
  /** a helper keeps touching the patient during analysis / shock */
  bystander?: boolean;
  /** you have been pushing for 1:30 already; swap with your partner at 2:00 */
  tired?: boolean;
  /** no live rate / depth readout: keep the beat yourself */
  blind?: boolean;
  /** the AED advises no shock (non-shockable rhythm): carry straight on */
  noShock?: boolean;
  /** mistakes allowed before the run fails (undefined = unlimited) */
  maxMistakes?: number;
  /** result-card note on a win */
  winNote?: string;
};

export const cprVariants: CprVariant[] = [
  {
    id: 'gym-collapse',
    title: 'Gym Collapse',
    blurb: 'A man drops at the squat rack. 30 pushes, 2 breaths, AED.',
    tag: 'Collapse',
    difficulty: 2,
    bullets: ['Check, call 911, send for the AED', '30 compressions : 2 breaths until the AED arrives'],
    start: 'collapse',
    winNote: 'Early CPR plus an early shock is what saves cardiac arrest.',
  },
  {
    id: 'hands-only',
    title: 'Hands-Only Hero',
    blurb: 'Never trained? Call 911 and just push hard and fast.',
    tag: 'Hands-only',
    difficulty: 1,
    bullets: ['Untrained or unwilling to give breaths? Fine.', 'Push nonstop at 100 to 120 a minute'],
    start: 'collapse',
    handsOnly: true,
    winNote: 'Bystander CPR can double or triple the chance of survival.',
  },
  {
    id: 'cleared',
    title: 'Steakhouse Choke',
    blurb: 'Cough first? Let him. Silent? Back blows and thrusts.',
    tag: 'Choking',
    difficulty: 1,
    bullets: ['A strong cough clears it best: wait', 'Silent? 5 back blows, then 5 abdominal thrusts'],
    start: 'choke',
    clears: true,
    winNote: 'Anyone who needed thrusts should still get checked by a doctor.',
  },
  {
    id: 'pregnant',
    title: 'Pregnant & Choking',
    blurb: 'Her belly is in the way. Chest thrusts, not abdominal.',
    tag: 'Pregnant',
    difficulty: 2,
    bullets: ['No abdominal thrusts on a pregnant woman', 'Fist on the lower half of the breastbone'],
    start: 'choke',
    patient: 'pregnant',
    clears: true,
    winNote: 'Late pregnancy or a very large person: chest thrusts instead.',
  },
  {
    id: 'child',
    title: 'Child at the Pool',
    blurb: 'A 6-year-old, not breathing. Smaller chest, same beat.',
    tag: 'Child',
    difficulty: 2,
    bullets: ['One hand (or two), about 5 cm (2 in) deep', 'Breaths matter: kids usually arrest from no air'],
    start: 'collapse',
    patient: 'child',
    aed: false,
    winNote: 'Child: 1/3 of chest depth, about 2 inches, 100 to 120 a minute.',
  },
  {
    id: 'infant-choke',
    title: 'Baby Choking',
    blurb: 'Silent, can\'t cry. Back slaps and chest thrusts, head down.',
    tag: 'Infant',
    difficulty: 3,
    bullets: ['Face down on your forearm, head lower than chest', '5 back slaps, flip, 5 chest thrusts. Never abdominal'],
    start: 'infantChoke',
    patient: 'infant',
    winNote: 'Infants get back slaps and chest thrusts, never abdominal thrusts.',
  },
  {
    id: 'infant-cpr',
    title: 'Infant CPR',
    blurb: 'Tiny chest, about 4 cm deep. Neutral head, gentle puffs.',
    tag: 'Infant CPR',
    difficulty: 3,
    bullets: ['Two thumbs just below the nipple line, about 4 cm', 'Neutral head, small puffs over mouth and nose'],
    start: 'collapse',
    patient: 'infant',
    aed: false,
    winNote: 'Infant: 1/3 chest depth (about 1.5 in), same 100 to 120 beat.',
  },
  {
    id: 'tired',
    title: 'Two-Minute Swap',
    blurb: 'You\'ve pushed for 90 s. At 2:00, swap with your partner.',
    tag: 'Swap',
    difficulty: 2,
    bullets: ['Tired arms go shallow without you noticing', 'Swap compressors every 2 minutes, in under 5 s'],
    start: 'collapse',
    tired: true,
    aed: false,
    winNote: 'Swap every 2 minutes. Fatigue sneaks up before you feel it.',
  },
  {
    id: 'mall-aed',
    title: 'Mall AED',
    blurb: 'Public AED, wet chest, a helper who keeps touching.',
    tag: 'AED',
    difficulty: 3,
    bullets: ['Dry a wet chest so the pads stick', 'Shout "Clear!" and look before every shock'],
    start: 'collapse',
    handsOnly: true,
    wetChest: true,
    bystander: true,
    winNote: 'Nobody touches during analysis or the shock. Look, then press.',
  },
  {
    id: 'blind-beat',
    title: 'Blind Beat',
    blurb: 'No meters. Feel 100 to 120 and 5 to 6 cm yourself.',
    tag: 'No meters',
    difficulty: 3,
    bullets: ['No live rate or depth readout', 'Think "Stayin\' Alive": about 2 pushes a second'],
    start: 'collapse',
    blind: true,
    noShock: true,
    winNote: 'Real chests have no meters. The song in your head is the metronome.',
  },
];
