import type { VariantMeta } from '../variants';

/** One job in the run, played in order. */
export type JobId = 'sink' | 'double' | 'toilet' | 'overflow' | 'running' | 'flapper' | 'tub' | 'trap' | 'deep' | 'auger';

/** Game-specific knobs. Every field optional: undefined = base game behaviour. */
export type PlungerVariant = VariantMeta & {
  /** brief-card bullets (1-2 short lines stating the twist) */
  bullets?: string[];
  /** jobs in order (base: bathroom sink, toilet clog, running toilet) */
  jobs?: JobId[];
  /** seconds on the clock for the whole run */
  timeLimit?: number;
  /** wrong moves allowed before the run fails (undefined = unlimited) */
  maxMistakes?: number;
  /** result-card note on a win */
  winNote?: string;
};

export const plungerVariants: PlungerVariant[] = [
  {
    id: 'double-sink',
    title: 'Double Sink',
    blurb: 'Kitchen sink, two basins, one clog. Pressure escapes up the other side.',
    tag: 'Kitchen',
    difficulty: 2,
    jobs: ['double'],
    bullets: ['Two basins share one drain', 'Plug the other drain or the push escapes'],
    winNote: 'Double sink: seal the other drain or you are just pumping air.',
  },
  {
    id: 'tub-hair',
    title: 'Hair Clog',
    blurb: 'Shower water up to your ankles. Months of hair in the drain.',
    tag: 'Tub',
    difficulty: 1,
    jobs: ['tub'],
    bullets: ['Lift out the stopper first', 'Pull the hair out with a zip tool'],
    winNote: 'Hair mats near the top of the drain. Pull it out, do not dissolve it.',
  },
  {
    id: 'overflow-panic',
    title: 'Overflow Panic',
    blurb: 'Someone flushed a clogged toilet. The bowl is rising.',
    tag: 'Panic',
    difficulty: 2,
    jobs: ['overflow'],
    bullets: ['Lid off, push the flapper down', 'Close the stop valve, then plunge'],
    winNote: 'Rising bowl: flapper down, stop valve shut. Never flush again.',
  },
  {
    id: 'flapper-leak',
    title: 'Phantom Flush',
    blurb: 'The toilet refills by itself every few minutes.',
    tag: 'Flapper',
    difficulty: 2,
    jobs: ['flapper'],
    bullets: ['Dye in the tank shows a leaking flapper', 'Water off, drain the tank, swap it'],
    winNote: 'Phantom flushes are a leaking flapper. Swap it, chain about \u00bd inch slack.',
  },
  {
    id: 'p-trap',
    title: 'Pull the Trap',
    blurb: 'Something dropped down the sink. The trap has to come off.',
    tag: 'P-trap',
    difficulty: 2,
    jobs: ['trap'],
    bullets: ['Bucket under the trap first', 'Slip nuts: hand-loosen, hand-tighten'],
    winNote: 'Bucket first, hand-tight on the way back, then check for drips.',
  },
  {
    id: 'deep-clog',
    title: 'Deep Clog',
    blurb: 'Plunging moves it, but not enough. Time for the snake.',
    tag: 'Auger',
    difficulty: 2,
    jobs: ['deep'],
    bullets: ['If plunging will not clear it, use a hand auger', 'Crank clockwise as you feed the cable'],
    winNote: 'Plunger first, auger when it will not budge. Chemicals never.',
  },
  {
    id: 'toilet-auger',
    title: 'Toilet Auger',
    blurb: 'A toy is wedged in the trapway. Plunging will not shift it.',
    tag: 'Closet auger',
    difficulty: 3,
    jobs: ['auger'],
    bullets: ['Toilets need a closet auger, not a sink snake', 'Crank clockwise to hook the blockage'],
    winNote: 'A closet auger has a guard so it does not scratch the bowl.',
  },
  {
    id: 'speed-plumber',
    title: 'Speed Plumber',
    blurb: 'Three jobs before the guests arrive. 3 minutes.',
    tag: 'Rush',
    difficulty: 3,
    jobs: ['sink', 'toilet', 'running'],
    timeLimit: 180,
    bullets: ['Same three jobs, against the clock', 'Rushing the first push still splashes'],
    winNote: 'Fast hands, same rules: seal, purge, plunge.',
  },
  {
    id: 'plumber-day',
    title: 'Plumber\u2019s Day',
    blurb: 'Double sink, hair clog, phantom flush. One mistake allowed.',
    tag: 'Gauntlet',
    difficulty: 3,
    jobs: ['double', 'tub', 'overflow', 'flapper'],
    maxMistakes: 1,
    bullets: ['Four jobs back to back', 'Two wrong moves end the run'],
    winNote: 'Right tool, good seal, steady rhythm. You are the house plumber now.',
  },
];
