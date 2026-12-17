import type { VariantMeta } from '../variants';

/** Game-specific knobs. Every field optional: undefined = base game behaviour. */
export type DoorVariant = VariantMeta & {
  /** brief-card bullets (1-2 short lines stating the twist) */
  bullets?: string[];
  /** which job: the sagging door (default), a bulb swap or smoke/CO alarms */
  scene?: 'door' | 'bulb' | 'alarm';
  /** door: which fixes are in the job (default sag + squeak) */
  tasks?: ('sag' | 'squeak' | 'strike')[];
  /** door: no long screws in the box, repair the stripped hole with glued toothpicks */
  toothpicks?: boolean;
  /** door: every hinge squeaks (one pin at a time!) */
  allSqueak?: boolean;
  /** bulb: enclosed glass-dome fixture rated 40 W */
  enclosed?: boolean;
  /** alarm: which parts (default both) */
  alarmParts?: ('place' | 'maintain')[];
  timeLimit?: number;
  maxMistakes?: number;
  winNote?: string;
};

export const doorVariants: DoorVariant[] = [
  {
    id: 'latch-miss',
    title: 'Latch Misses',
    blurb: 'Sag fixed, but the latch still hits below the strike. File it to fit.',
    tag: 'Strike',
    difficulty: 2,
    tasks: ['sag', 'strike'],
    bullets: ['Fix the sag first, then test the latch', 'Mark where it hits, file the strike opening'],
    winNote: 'Off by 1/8 in or less: file the strike. More: move the strike plate.',
  },
  {
    id: 'toothpick-fix',
    title: 'No Long Screws',
    blurb: 'Stripped hinge screw and no 3-inch screws. Old-school fix: glue and toothpicks.',
    tag: 'Stripped',
    difficulty: 2,
    tasks: ['sag'],
    toothpicks: true,
    bullets: ['A stripped hole will not hold a screw', 'Pack it with glued toothpicks, snap flush, redrive'],
    winNote: 'Glue and wood slivers give a stripped hole fresh wood to bite.',
  },
  {
    id: 'three-squeaks',
    title: 'Three Squeaks',
    blurb: 'Every hinge squeals. Grease all three pins, one hinge at a time.',
    tag: 'Squeaky',
    difficulty: 1,
    tasks: ['squeak'],
    allSqueak: true,
    bullets: ['All three hinges squeak', 'Pull one pin at a time or the door drops'],
    winNote: 'One pin out at a time keeps the door hanging on the other two.',
  },
  {
    id: 'door-rush',
    title: 'Door Before Dinner',
    blurb: 'Sagging, squeaking door and guests at seven. Beat the clock.',
    tag: 'Timed',
    difficulty: 3,
    tasks: ['sag', 'squeak'],
    timeLimit: 150,
    bullets: ['Beat the clock', 'Snug screws, never strip them'],
  },
  {
    id: 'bulb-swap',
    title: 'Swap a Bulb',
    blurb: 'Dead lamp bulb. Power off, let it cool, respect the max wattage.',
    tag: 'Bulb',
    difficulty: 1,
    scene: 'bulb',
    bullets: ['Switch off and let the bulb cool', 'Read MAX on the socket. LED equivalents are best'],
    winNote: 'A 60 W-equivalent LED gives the same light for about 9 W.',
  },
  {
    id: 'bulb-enclosed',
    title: 'Glass Dome Fixture',
    blurb: 'Ceiling dome rated 40 W max. Not every LED survives an enclosed fixture.',
    tag: 'Enclosed',
    difficulty: 2,
    scene: 'bulb',
    enclosed: true,
    bullets: ['Enclosed fixtures trap heat', 'Pick a bulb rated for enclosed fixtures'],
    winNote: 'LEDs not rated for enclosed fixtures overheat and die early.',
  },
  {
    id: 'alarm-place',
    title: 'Alarm Placement',
    blurb: 'Two-story house, a box of alarms. Put smoke and CO alarms where codes want them.',
    tag: 'Placement',
    difficulty: 2,
    scene: 'alarm',
    alarmParts: ['place'],
    bullets: ['Smoke: every bedroom, outside sleeping areas, every level', 'CO: outside sleeping areas and every level'],
    winNote: 'NFPA: smoke alarms in every bedroom, outside each sleeping area, on every level.',
  },
  {
    id: 'alarm-check',
    title: 'Chirp at 3 AM',
    blurb: 'Test the alarms, find the chirper, check its date.',
    tag: 'Test',
    difficulty: 2,
    scene: 'alarm',
    alarmParts: ['maintain'],
    bullets: ['Press and hold TEST on each alarm', 'Chirp = battery. Over 10 years old = replace it'],
    winNote: 'Test monthly. Smoke alarms get replaced 10 years after the date on the back.',
  },
  {
    id: 'alarm-full',
    title: 'Alarm Overhaul',
    blurb: 'New house: place every alarm, then test and service them. One strike.',
    tag: 'Overhaul',
    difficulty: 3,
    scene: 'alarm',
    maxMistakes: 0,
    bullets: ['Place them right, then test them', 'One mistake ends the run'],
  },
];
