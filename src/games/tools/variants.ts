import type { VariantMeta } from '../variants';

/** Game-specific knobs. Every field optional: undefined = base game behaviour. */
export type ToolsVariant = VariantMeta & {
  /** brief-card bullets (1-2 short lines stating the twist) */
  bullets?: string[];
  /** screw head on the hand-driven screw job */
  screwHead?: 'ph2' | 't25';
  /** the nut on the wrench job is 1/2" and the rack mixes metric + SAE wrenches */
  imperial?: boolean;
  /** rusted nut: slow steady pull to break it, more turns, rounding it ends the run */
  seized?: boolean;
  /** cramped spots: screw under a cabinet (stubby only), nut between pipes (ratchet + lever) */
  tight?: boolean;
  /** seconds for the whole job list */
  timeLimit?: number;
  /** no size / type tags on the pegboard */
  noLabels?: boolean;
  /** tools dumped in random slots, no shadow outlines, jobs in random order */
  mixed?: boolean;
  /** oak: the drill must cut slowly, deeper pilot, more clutch needed */
  hardwood?: boolean;
  /** framing: long screws want the impact driver, longer nail */
  framing?: boolean;
  /** level job is a fence post that must be plumb */
  plumb?: boolean;
  /** run ends once mistakes exceed this */
  maxMistakes?: number;
};

export const toolsVariants: ToolsVariant[] = [
  {
    id: 'torx-deck',
    title: 'Deck Screws',
    blurb: 'Star-head screws. A Phillips bit cams right out.',
    tag: 'Torx',
    difficulty: 1,
    screwHead: 't25',
    bullets: ['Deck screws have a star (Torx) head.', 'Look at the head, then match the bit.'],
  },
  {
    id: 'metric-imperial',
    title: 'Metric or Imperial?',
    blurb: 'A 1/2" nut and a rack of mixed wrenches. 13 mm is close, not right.',
    tag: 'SAE',
    difficulty: 2,
    imperial: true,
    bullets: ['The nut is 1/2". The rack mixes mm and inch.', 'Close-but-loose rounds the corners.'],
  },
  {
    id: 'seized-nut',
    title: 'Seized Nut',
    blurb: 'Rusted solid. Jerk it and the wrench slips. Round it and it is done.',
    tag: 'Rusty',
    difficulty: 2,
    seized: true,
    bullets: ['Rusty nut: pull slow and steady to crack it.', 'Round it off and the job is over.'],
  },
  {
    id: 'tight-spot',
    title: 'Tight Spot',
    blurb: 'Under a cabinet and between pipes. Stubby driver, ratchet, flip the lever.',
    tag: 'Cramped',
    difficulty: 3,
    tight: true,
    bullets: ['Long drivers will not fit under the cabinet.', 'Pipes block the swing: ratchet, lever on loosen.'],
  },
  {
    id: 'timed-list',
    title: 'Job List Rush',
    blurb: 'Six jobs before the clock runs out. Wrong tools waste time.',
    tag: 'Timed',
    difficulty: 2,
    timeLimit: 120,
    bullets: ['Finish all six jobs in 120 seconds.'],
  },
  {
    id: 'no-labels',
    title: 'Worn Labels',
    blurb: 'Every tag rubbed off. Match bits and wrenches by eye.',
    tag: 'No tags',
    difficulty: 2,
    noLabels: true,
    bullets: ['No size tags. Compare tips and rings by eye.'],
  },
  {
    id: 'mixed-bin',
    title: 'Messy Bench',
    blurb: 'Someone dumped the board. Tools anywhere, jobs out of order.',
    tag: 'Mess',
    difficulty: 1,
    mixed: true,
    bullets: ['Tools are in random spots, no outlines.', 'Jobs come in a random order.'],
  },
  {
    id: 'hardwood',
    title: 'Oak Shelf',
    blurb: 'Hard oak: let the bit cut, drill deeper, more clutch to set it.',
    tag: 'Oak',
    difficulty: 3,
    hardwood: true,
    bullets: ['Oak: push the drill slowly or it binds.', 'Deeper pilot, and the screw needs more clutch.'],
  },
  {
    id: 'framing',
    title: 'Framing Day',
    blurb: 'Long screws into studs want the impact. Bigger nails too.',
    tag: 'Framing',
    difficulty: 2,
    framing: true,
    bullets: ['3" screws into framing: impact driver.', 'Let off the trigger right at flush.'],
  },
  {
    id: 'plumb-post',
    title: 'Plumb Post',
    blurb: 'A fence post, not a shelf. Get it plumb, one-shot inspector.',
    tag: 'Plumb',
    difficulty: 3,
    plumb: true,
    maxMistakes: 1,
    bullets: ['Get the post plumb (vertical), not level.', 'Two wrong moves and the inspector fails you.'],
  },
];
