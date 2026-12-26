import type { VariantMeta } from '../variants';

export type Setting = 'road' | 'workshop' | 'garage' | 'yard' | 'lot';
/** what the casualty's breathing looks like during the 10-second check */
export type Breath = 'agonal' | 'none' | 'normal';

/** Game-specific knobs. Every field optional: undefined = base game behaviour. */
export type SceneVariant = VariantMeta & {
  /** brief-card bullets (1-2 short lines stating the twist) */
  bullets?: string[];
  /** where it happens (base: roadside) */
  setting?: Setting;
  /** breathing pattern (base: agonal gasps) */
  breath?: Breath;
  /** bystanders you can send (base 2) */
  bystanders?: number;
  /** is there an AED nearby (base true) */
  aed?: boolean;
  /** a bystander keeps a hand on the casualty when the AED wants to shock */
  toucher?: boolean;
  /** traffic comes from the left instead of the right */
  mirror?: boolean;
  /** seconds on the clock */
  timeLimit?: number;
  /** mistakes allowed before the run fails (undefined = unlimited) */
  maxMistakes?: number;
  /** result-card note on a win */
  winNote?: string;
};

export const sceneVariants: SceneVariant[] = [
  {
    id: 'downed-line',
    title: 'Line Down',
    blurb: 'Storm brought a power line down next to him. Do not go in.',
    tag: 'Live wire',
    difficulty: 2,
    bullets: ['A live line is on the ground near him', 'Call 911 and keep everyone back until it is dead'],
    setting: 'yard',
    breath: 'normal',
    bystanders: 1,
    aed: false,
    winNote: 'Downed lines can energize the ground. Stay 35+ ft back until the utility says it is dead.',
  },
  {
    id: 'live-tool',
    title: 'Live Power Tool',
    blurb: 'He collapsed holding a drill with a frayed cord.',
    tag: 'Shock',
    difficulty: 2,
    bullets: ['He may still be touching live current', 'Kill the power before you touch him'],
    setting: 'workshop',
    breath: 'none',
    bystanders: 1,
    aed: true,
    winNote: 'Power off at the plug or breaker first. Then he is just a patient.',
  },
  {
    id: 'gas-garage',
    title: 'Smell of Gas',
    blurb: 'Garage heater cylinder hissing. One spark and it is worse.',
    tag: 'Gas',
    difficulty: 3,
    bullets: ['No light switches, no flames', 'Air it out and shut the valve, then go in'],
    setting: 'garage',
    breath: 'agonal',
    bystanders: 1,
    aed: true,
    winNote: 'Gas: ventilate, shut the source if safe, never flick a switch.',
  },
  {
    id: 'on-your-own',
    title: 'On Your Own',
    blurb: 'Empty lot, nobody around, no AED in sight.',
    tag: 'Alone',
    difficulty: 2,
    bullets: ['Nobody to send: call 911 yourself on speaker', 'No AED here: CPR until help arrives'],
    setting: 'lot',
    breath: 'none',
    bystanders: 0,
    aed: false,
    winNote: 'Alone? Phone on speaker, hands on the chest. The dispatcher coaches you.',
  },
  {
    id: 'fainted',
    title: 'Breathing, Not Waking',
    blurb: 'He is out cold in a parking lot but breathing normally.',
    tag: 'Recovery',
    difficulty: 1,
    bullets: ['Watch the chest closely', 'Breathing normally? Recovery position, not CPR'],
    setting: 'lot',
    breath: 'normal',
    bystanders: 2,
    aed: true,
    winNote: 'Unresponsive but breathing: on their side keeps the airway clear.',
  },
  {
    id: 'clear-for-shock',
    title: 'Everybody Clear',
    blurb: 'A helpful bystander will not let go when the AED shocks.',
    tag: 'AED',
    difficulty: 2,
    bullets: ['Nobody touches him while the AED analyzes or shocks', 'Clear everyone, then press shock'],
    toucher: true,
    winNote: 'Look, shout "Everyone clear!", then shock. Resume CPR straight after.',
  },
  {
    id: 'other-side',
    title: 'Traffic From the Left',
    blurb: 'Same crash, traffic flows the other way.',
    tag: 'Mirrored',
    difficulty: 2,
    bullets: ['Cars come from the left this time', 'Triangle goes behind the scene, toward oncoming traffic'],
    mirror: true,
    breath: 'none',
    winNote: 'The triangle always faces the traffic that is coming at you.',
  },
  {
    id: 'golden-minutes',
    title: 'Golden Minutes',
    blurb: 'Every minute without CPR cuts survival. Beat the clock.',
    tag: 'Rush',
    difficulty: 3,
    bullets: ['100 seconds for the whole plan', 'One mistake allowed'],
    timeLimit: 100,
    maxMistakes: 1,
    winNote: 'Fast and in order: danger, response, send, airway, breathing, CPR, AED.',
  },
];
