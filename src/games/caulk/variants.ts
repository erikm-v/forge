import type { VariantMeta } from '../variants';

/** Game-specific knobs. Every field optional: undefined = base game behaviour. */
export type CaulkVariant = VariantMeta & {
  /** brief-card bullets (1-2 short lines stating the twist) */
  bullets?: string[];
  /** which job: recaulk a joint (default) or fix a dripping faucet */
  scene?: 'joint' | 'faucet';
  /** joint jobs: where the joint is */
  spot?: 'tub' | 'kitchen' | 'window';
  /** joint jobs: gap width in sixteenths of an inch (base 2 = 1/8 in) */
  gap?: number;
  /** joint jobs: extra mildew patches to scrub */
  mildew?: number;
  /** faucet jobs: cartridge (single handle) or compression (two handle, washer) */
  faucet?: 'cartridge' | 'compression';
  /** seconds on the clock */
  timeLimit?: number;
  /** mistakes allowed before the run fails */
  maxMistakes?: number;
  /** result-card note on a win */
  winNote?: string;
};

export const caulkVariants: CaulkVariant[] = [
  {
    id: 'kitchen-backsplash',
    title: 'Kitchen Backsplash',
    blurb: 'Countertop meets backsplash. Same rules: strip, clean, dry, bead, tool.',
    tag: 'Kitchen',
    difficulty: 1,
    spot: 'kitchen',
    bullets: ['Counter-to-backsplash joint: crumbs, grease, cracked caulk', 'Clean and dry before the new bead'],
    winNote: 'Kitchen-and-bath silicone resists water and mildew at the sink too.',
  },
  {
    id: 'window-exterior',
    title: 'Window, Outside',
    blurb: 'Exterior joint under a window. Pick the right tube. Leave the weep holes open.',
    tag: 'Exterior',
    difficulty: 2,
    spot: 'window',
    bullets: ['Use an exterior-rated sealant, not bath caulk', 'Never seal the weep holes: lift off over them'],
    winNote: 'Weep holes drain water out of the window frame. Seal them and it rots.',
  },
  {
    id: 'wide-gap',
    title: 'Wide Gap',
    blurb: 'The tub joint is a quarter inch wide. Size the nozzle to fit.',
    tag: 'Wide gap',
    difficulty: 2,
    spot: 'tub',
    gap: 4,
    bullets: ['This joint is 1/4 in wide', 'Cut the nozzle to match the gap'],
    winNote: 'Match the hole to the gap. You can always cut more, never less.',
  },
  {
    id: 'moldy-mess',
    title: 'Moldy Mess',
    blurb: 'Black mildew everywhere. Caulk over it and it comes back through.',
    tag: 'Mildew',
    difficulty: 2,
    spot: 'tub',
    mildew: 6,
    bullets: ['Heavy mildew along the joint', 'Scrub every spot before you seal'],
    winNote: 'Mildew left under new caulk keeps growing. Kill it first.',
  },
  {
    id: 'shower-rush',
    title: 'Shower in a Hurry',
    blurb: 'Housemate needs the shower tomorrow. Work fast, but the cure time is the cure time.',
    tag: 'Rush',
    difficulty: 3,
    spot: 'tub',
    timeLimit: 150,
    bullets: ['Beat the clock on the prep', 'Still no water until it cures'],
    winNote: 'Speed up the prep, never the cure.',
  },
  {
    id: 'faucet-cartridge',
    title: 'Drip: Single Handle',
    blurb: 'A one-handle faucet drips. Shut off, strip it down, swap the cartridge.',
    tag: 'Cartridge',
    difficulty: 2,
    scene: 'faucet',
    faucet: 'cartridge',
    bullets: ['Water off under the sink, plug the drain', 'Match the new cartridge to the old one'],
    winNote: 'Shut off, relieve, plug, strip, match, rebuild in reverse.',
  },
  {
    id: 'faucet-compression',
    title: 'Drip: Two Handle',
    blurb: 'An old two-handle faucet drips. The rubber seat washer is worn.',
    tag: 'Washer',
    difficulty: 2,
    scene: 'faucet',
    faucet: 'compression',
    bullets: ['Older two-handle faucets seal with a rubber washer', 'Unscrew the stem, swap the washer'],
    winNote: 'A worn seat washer costs pocket change and wastes gallons a day.',
  },
  {
    id: 'faucet-rush',
    title: 'Drip Before Guests',
    blurb: 'Fix the cartridge before people arrive. No shortcuts on the shutoff.',
    tag: 'Timed',
    difficulty: 3,
    scene: 'faucet',
    faucet: 'cartridge',
    timeLimit: 150,
    bullets: ['Beat the clock', 'Skip a step and you flood the vanity'],
  },
  {
    id: 'faucet-one-shot',
    title: 'One-Shot Washer',
    blurb: 'Compression faucet, zero mistakes allowed.',
    tag: 'No errors',
    difficulty: 3,
    scene: 'faucet',
    faucet: 'compression',
    maxMistakes: 0,
    bullets: ['One wrong move ends the run', 'Righty-tighty, lefty-loosey'],
  },
];
