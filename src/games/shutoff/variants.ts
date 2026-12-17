import type { VariantMeta } from '../variants';

/** One emergency in the run, played in order. */
export type IncidentId = 'burst' | 'toilet' | 'gas' | 'heater' | 'sink' | 'outlet' | 'flood';

/** Game-specific knobs. Every field optional: undefined = base game behaviour. */
export type ShutoffVariant = VariantMeta & {
  /** brief-card bullets (1-2 short lines stating the twist) */
  bullets?: string[];
  /** emergencies in order (base: burst pipe, toilet overflow, gas smell) */
  incidents?: IncidentId[];
  /** main shutoff style (base: gate / wheel valve) */
  main?: 'gate' | 'ball';
  /** house drawn mirrored: the water line enters on the right */
  mirror?: boolean;
  /** power is out: only a flashlight beam shows the house */
  dark?: boolean;
  /** the main gate valve is rusted solid */
  seized?: boolean;
  /** damage speed multiplier (base 1) */
  rate?: number;
  /** wrong moves allowed before the run fails (undefined = unlimited) */
  maxMistakes?: number;
  /** result-card note on a win */
  winNote?: string;
};

export const shutoffVariants: ShutoffVariant[] = [
  {
    id: 'lever-main',
    title: 'Lever Main',
    blurb: 'Newer house: a ball valve on the main. A quarter turn, not ten.',
    tag: 'Ball valve',
    difficulty: 1,
    main: 'ball',
    incidents: ['burst', 'sink'],
    bullets: ['The main is a lever (ball) valve', 'Lever across the pipe = off'],
    winNote: 'Ball valve: a quarter turn. Handle across the pipe means closed.',
  },
  {
    id: 'mirror-house',
    title: 'Other House',
    blurb: 'Friend\u2019s place, everything flipped. Trace the line from the street.',
    tag: 'Flipped',
    difficulty: 2,
    mirror: true,
    bullets: ['Not your house: the layout is flipped', 'Follow the pipe from the street to the main'],
    winNote: 'Every house differs. The main sits where the line comes in.',
  },
  {
    id: 'dark-basement',
    title: 'Dark Basement',
    blurb: 'Storm knocked the power out. Flashlight only, pipe spraying.',
    tag: 'Dark',
    difficulty: 2,
    dark: true,
    incidents: ['burst', 'toilet'],
    bullets: ['No lights: drag to aim the flashlight', 'Follow the incoming pipe to the main'],
    winNote: 'Keep a flashlight by the main and the panel. You will need it.',
  },
  {
    id: 'seized-main',
    title: 'Seized Valve',
    blurb: 'The old wheel valve is rusted solid. Do not snap it.',
    tag: 'Seized',
    difficulty: 3,
    seized: true,
    incidents: ['burst'],
    bullets: ['The main will not turn: do not force it', 'Use the curb stop in the meter box outside'],
    winNote: 'Stuck main? Do not force it. Curb stop, or call the water utility.',
  },
  {
    id: 'water-heater',
    title: 'Leaking Heater',
    blurb: 'Water pooling under the gas water heater.',
    tag: 'Heater',
    difficulty: 2,
    incidents: ['heater', 'toilet'],
    bullets: ['Close the cold inlet on top of the heater', 'Then turn its gas control to OFF'],
    winNote: 'Heater leak: cold inlet closed, gas (or breaker) off, then call a pro.',
  },
  {
    id: 'flooded-basement',
    title: 'Flooded Basement',
    blurb: 'Water is already up to the outlets. Do not go down there.',
    tag: 'Flooded',
    difficulty: 3,
    incidents: ['flood'],
    bullets: ['Live power in deep water: stay out', 'Shut the water outside, call the power company'],
    winNote: 'Never wade into water that may be live. Shut off outside, call the utility.',
  },
  {
    id: 'smoking-outlet',
    title: 'Smoking Outlet',
    blurb: 'Kitchen outlet smoking. A bucket of water sits right there.',
    tag: 'Electric',
    difficulty: 2,
    incidents: ['outlet', 'burst'],
    bullets: ['Smoke from an outlet: kill the power', 'Never throw water on anything electrical'],
    winNote: 'Electrical trouble: breaker off from a dry spot, never water.',
  },
  {
    id: 'under-sink',
    title: 'Under the Sink',
    blurb: 'Kitchen supply line split. No need to dry out the whole house.',
    tag: 'Local leak',
    difficulty: 1,
    incidents: ['sink', 'toilet'],
    bullets: ['A leak at one fixture: use its stop valve', 'Hot on the left, cold on the right'],
    winNote: 'Fixture stops fix one leak while the house keeps its water.',
  },
  {
    id: 'bad-night',
    title: 'Bad Night',
    blurb: 'Four emergencies, fast water, one mistake allowed.',
    tag: 'Gauntlet',
    difficulty: 3,
    incidents: ['toilet', 'burst', 'outlet', 'gas'],
    rate: 1.5,
    maxMistakes: 1,
    bullets: ['Everything goes wrong, faster', 'Two wrong moves end the run'],
    winNote: 'Water, power, gas: you know where each one stops.',
  },
];
