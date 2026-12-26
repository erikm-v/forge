import type { VariantMeta } from '../variants';

export type LostTask = 'clearing' | 'jacket' | 'sign' | 'fires' | 'phone';

/** Game-specific knobs. Every field optional: undefined = base game behaviour. */
export type LostVariant = VariantMeta & {
  /** brief-card bullets (1-2 short lines stating the twist) */
  bullets?: string[];
  /** signal tasks before shelter (base: all five) */
  tasks?: LostTask[];
  /** clock at the start, minutes after midnight (base 17:00) */
  startMin?: number;
  /** full dark, minutes after midnight (base 18:50); sunset is 20 min earlier */
  darkMin?: number;
  /** phone battery % (base 40) */
  battery?: number;
  /** walking speed multiplier and total walking budget (injured ankle) */
  speed?: number;
  walkBudget?: number;
  /** ground sign must be an X (medical help) */
  needX?: boolean;
  /** extra helicopter pass during the signal phase that must be answered */
  earlyChopper?: boolean;
  /** no helicopter at all (fog) */
  noChopper?: boolean;
  /** nobody knows where you are: backtrack to the trail (catching feature) instead of waiting */
  noPlan?: boolean;
  /** sight radius multiplier (fog) */
  sight?: number;
  /** strong NW wind: shelter must be in the lee of the boulders */
  wind?: boolean;
  /** no task chips or site hints */
  noGuides?: boolean;
  /** mistakes allowed before failing (base 5) */
  maxMistakes?: number;
  /** game minutes per real second (base 1) */
  pace?: number;
  /** result-card note on a win */
  winNote?: string;
};

export const lostVariants: LostVariant[] = [
  {
    id: 'night-falling',
    title: 'Night Falling',
    blurb: 'Sun is already low. Fires and a shelter before full dark.',
    tag: 'Dusk',
    difficulty: 2,
    startMin: 17 * 60 + 55,
    darkMin: 18 * 60 + 50,
    tasks: ['clearing', 'fires'],
    bullets: ['Under an hour of light left', 'No sun for a mirror after sunset: fire and whistle'],
    winNote: 'Shelter before dark, fires ready to light, whistle when you hear them.',
  },
  {
    id: 'injured-ankle',
    title: 'Rolled Ankle',
    blurb: 'Every step hurts. Signal from close by, and make it an X.',
    tag: 'Injured',
    difficulty: 2,
    speed: 0.45,
    walkBudget: 240,
    needX: true,
    tasks: ['clearing', 'jacket', 'sign', 'phone'],
    bullets: ['Walk as little as possible', 'Ground X = need MEDICAL help'],
    winNote: 'Injured: stay put, signal X for medical help, save your strength.',
  },
  {
    id: 'low-battery',
    title: '5% Battery',
    blurb: 'One shot with the phone. Text 911 from the open, then airplane mode.',
    tag: 'Battery',
    difficulty: 2,
    battery: 5,
    bullets: ['A call burns battery and needs more signal', 'Text 911, then airplane mode'],
    winNote: 'Low battery: text first (less signal, less power), then airplane mode.',
  },
  {
    id: 'chopper',
    title: 'Air Search',
    blurb: 'A helicopter is already sweeping. Flash it, then flash it again.',
    tag: 'Helicopter',
    difficulty: 2,
    earlyChopper: true,
    bullets: ['An early pass comes while you set up', 'Mirror flash: aim the sunspot on the aircraft'],
    winNote: 'A mirror flash can be seen for miles. Aim it, sweep it, repeat.',
  },
  {
    id: 'no-plan',
    title: 'Nobody Knows',
    blurb: 'You told no one. No search is coming. Backtrack to the trail.',
    tag: 'No plan',
    difficulty: 3,
    noPlan: true,
    bullets: ['No trip plan: nobody will look yet', 'Follow your tracks east to the trail, a catching feature'],
    winNote: 'Backtrack only when you are sure: own tracks, a catching feature, daylight.',
  },
  {
    id: 'fog',
    title: 'Pea Soup',
    blurb: 'Fog hides everything. Aircraft cannot see you; sound still carries.',
    tag: 'Fog',
    difficulty: 2,
    sight: 0.6,
    noChopper: true,
    tasks: ['clearing', 'jacket', 'phone'],
    bullets: ['You can barely see 30 m', 'Whistle is your best signal'],
    winNote: 'In fog, sound beats sight. Three blasts, pause, repeat.',
  },
  {
    id: 'cold-wind',
    title: 'Cold Front',
    blurb: 'A hard northwest wind. Your shelter has to hide from it.',
    tag: 'Wind',
    difficulty: 2,
    wind: true,
    bullets: ['Wind from the northwest strips heat', 'Shelter in the lee of the boulders'],
    winNote: 'Out of the wind, off the ridge, out of the drainage.',
  },
  {
    id: 'expert',
    title: 'Solo, No Hints',
    blurb: 'No checklist, faster clock, two mistakes and you are out.',
    tag: 'Expert',
    difficulty: 3,
    noGuides: true,
    maxMistakes: 1,
    pace: 1.4,
    bullets: ['No task list on screen', 'Clock runs fast, two mistakes ends it'],
    winNote: 'Calm, visible, sheltered, findable. That is how people come home.',
  },
];
