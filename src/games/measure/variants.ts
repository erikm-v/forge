import type { VariantMeta } from '../variants';

/** Game-specific knobs. Every field optional: undefined = base game behaviour. */
export type MeasureVariant = VariantMeta & {
  /** brief-card bullets (1-2 short lines stating the twist) */
  bullets?: string[];
  /** tape units (base metric, mm with cm numbers) */
  units?: 'mm' | 'in';
  /** mark positions from the board end, in mm (more than one = several pieces from one board) */
  targets?: number[];
  /** board length in mm (base 1000) */
  boardMm?: number;
  /** saw kerf width in mm (base 2.5) */
  kerf?: number;
  /** finished-length tolerance, ± mm (base 2) */
  tol?: number;
  /** how close the V point must sit to the number, ± mm (base 1) */
  vTol?: number;
  /** how much the cut may wander across the board, mm (base 1.5) */
  crookTol?: number;
  /** dark garage: only a small pool of light where you last touched */
  dark?: boolean;
  /** seconds on the clock */
  timeLimit?: number;
  /** first time, the hook rides on a chip: the tape reads this many mm off until re-hooked */
  looseHook?: number;
  /** no tape: transfer the length straight from an old piece (its length = targets[0]) */
  template?: boolean;
  /** saw progress per stroke (base 1) */
  sawRate?: number;
  /** saw wanders sideways by this many mm per px of stroke (grain) */
  sawDrift?: number;
  /** more mistakes than this fails the run */
  maxMistakes?: number;
  /** no glows or grab rings */
  noGuides?: boolean;
  /** board colours */
  wood?: [string, string];
};

const IN = 25.4;

export const measureVariants: MeasureVariant[] = [
  {
    id: 'inch-tape',
    title: 'Inch Tape',
    blurb: 'Imperial tape in sixteenths. Cut a shelf at 29 3/8".',
    tag: 'Inches',
    difficulty: 1,
    units: 'in',
    targets: [(29 + 3 / 8) * IN],
    boardMm: 40 * IN,
    tol: IN / 16,
    vTol: 0.9,
    bullets: ['Inch tape: long ticks are 1/2", 1/4", 1/8".', 'Find 29, then count three 1/8" ticks.'],
  },
  {
    id: 'sixteenths',
    title: 'Sixteenths',
    blurb: '31 11/16". Count the tiny ticks and hold 1/32".',
    tag: '1/16"',
    difficulty: 3,
    units: 'in',
    targets: [(31 + 11 / 16) * IN],
    boardMm: 40 * IN,
    tol: IN / 32,
    vTol: 0.75,
    crookTol: 1,
    bullets: ['11/16" = past the 5/8" tick, one more 1/16".', 'Final length within 1/32".'],
  },
  {
    id: 'two-pieces',
    title: 'Two From One',
    blurb: 'Two 400 mm pieces from one board. The saw eats 3 mm.',
    tag: 'Kerf',
    difficulty: 2,
    targets: [400, 803],
    kerf: 3,
    bullets: ['Two 400 mm pieces. The blade turns 3 mm to dust.', '2nd V goes at 400 + 3 + 400 = 803.'],
  },
  {
    id: 'tight-fit',
    title: 'Visible Fit-Up',
    blurb: 'Face frame piece. Close enough is 0.8 mm this time.',
    tag: 'Tight',
    difficulty: 3,
    targets: [615],
    tol: 0.8,
    vTol: 0.7,
    crookTol: 0.8,
    bullets: ['A visible joint: ±0.8 mm, not a few mm.', 'Split nothing. Kerf right beside the line.'],
  },
  {
    id: 'dim-garage',
    title: 'Dim Garage',
    blurb: 'Bulb is out. A torch pool is all you get.',
    tag: 'Dark',
    difficulty: 2,
    targets: [688],
    dark: true,
    bullets: ['Only where you touch is lit.', 'Drag along the tape to light the numbers.'],
  },
  {
    id: 'copy-the-old',
    title: 'Copy the Old Shelf',
    blurb: 'No tape. Transfer the length straight off the old piece.',
    tag: 'Transfer',
    difficulty: 1,
    template: true,
    targets: [618],
    bullets: ['Butt the old shelf to the stop, beside the board.', 'V at its end. No numbers, no misreads.'],
  },
  {
    id: 'rush-job',
    title: 'Rush Job',
    blurb: 'Seventy seconds. Rushing is how cuts go wrong.',
    tag: 'Timed',
    difficulty: 2,
    targets: [537],
    timeLimit: 70,
    bullets: ['70 seconds on the clock.', 'Still measure twice. Skipping costs more.'],
  },
  {
    id: 'chewed-end',
    title: 'Chewed End',
    blurb: 'A chip under the hook throws the first reading off.',
    tag: 'Re-check',
    difficulty: 2,
    targets: [742],
    looseHook: 3,
    bullets: ['A splinter holds the hook off the end.', 'The second measure is what catches it.'],
  },
  {
    id: 'oak',
    title: 'Oak Board',
    blurb: 'Hard, slow and the grain pulls the saw to the right.',
    tag: 'Oak',
    difficulty: 2,
    targets: [574],
    sawRate: 0.62,
    sawDrift: 0.008,
    wood: ['#B98A55', '#8E6438'],
    bullets: ['Oak saws slowly.', 'The grain pulls the blade right: steer back left.'],
  },
  {
    id: 'last-board',
    title: 'Last Board',
    blurb: 'No spare, no glows. One wrong move ends it.',
    tag: 'One shot',
    difficulty: 3,
    targets: [764],
    maxMistakes: 0,
    noGuides: true,
    bullets: ['The only board you have.', 'Any wrong move fails the job.'],
  },
];
