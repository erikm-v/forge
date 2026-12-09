import type { VariantMeta } from '../variants';
import type { TargetId } from './layout';

/** Game-specific knobs. Every field optional: undefined = base game behaviour. */
export type JumpVariant = VariantMeta & {
  /** brief bullets (1-2 short lines stating the twist) */
  brief?: string[];
  /** hint-bar line per stage (0 hook up, 1 start donor, 2 charge/crank, 3 unhook) */
  hints?: (string | undefined)[];
  /** replacement "Tip:" lines keyed like the base SUBTLE table (c0..c3, start, crank, d0..d3) */
  tips?: Record<string, string>;
  /** seconds for the dead battery to reach full charge (base 4.5) */
  chargeTime?: number;
  /** full-charge cranks needed before it catches (base 1) */
  bursts?: number;
  /** starter heat gauge: cranking heats it, resting cools it, full = burnt out */
  heat?: boolean;
  /** cable bending stiffness (cold, stiff leads) */
  stiff?: number;
  /** frost overlay on both cars */
  frost?: boolean;
  /** corroded terminals: scrub with the wire brush before a clamp bites */
  crust?: TargetId[];
  /** dead car's battery lives in the trunk: remote + post under a flip cap, no − terminal */
  remote?: boolean;
  /** no donor car: a portable jump pack with fixed leads and a power button */
  pack?: boolean;
  /** hybrid donor: orange HV pack is off limits, use the capped jump terminal + ground bolt */
  hybrid?: boolean;
  /** dead battery is cracked and leaking under a cover: lift it, refuse, call a tow */
  leaking?: boolean;
  /** usual ground bracket is painted, a fuel line runs past; real ground is the lift hook */
  decoys?: boolean;
  /** dark scene: drag the torch to see */
  night?: boolean;
  /** short leads: drag the donor car closer first (without touching) */
  short?: boolean;
  /** seconds on the clock */
  timeLimit?: number;
  /** one dead-side clamp doesn't bite: starter only clicks until you wiggle it seated */
  loose?: boolean;
  /** result card title + second note on a win */
  win?: string;
  winNote?: string;
};

export const jumpVariants: JumpVariant[] = [
  {
    id: 'crusty-terminals',
    title: 'Crusty Terminals',
    blurb: 'White crust kills the contact. Scrub it with the wire brush first.',
    tag: 'Corrosion',
    difficulty: 1,
    crust: ['deadP', 'donorN'],
    brief: ['Two terminals are crusted over.', 'Scrub them back and forth with the brush until shiny.'],
    hints: ['Scrub the crust, then clamp up.'],
    winNote: 'Crust insulates. Clean metal = a strong boost.',
  },
  {
    id: 'leaking-battery',
    title: 'Leaking Battery',
    blurb: 'Lift the cover and look before you clamp. Some jumps are a no.',
    tag: 'Inspect',
    difficulty: 1,
    leaking: true,
    brief: ['Look under the battery cover before anything else.', 'If it is damaged, hold the phone to call a tow.'],
    hints: ['Check the battery before you clamp.'],
    win: 'Smart call',
    winNote: 'A cracked, leaking battery can explode. Tow it, replace it.',
  },
  {
    id: 'jump-pack',
    title: 'Solo Jump Pack',
    blurb: 'No donor car. Pack off, clamp, power on, crank, power off.',
    tag: 'Jump pack',
    difficulty: 2,
    pack: true,
    chargeTime: 0.6,
    brief: [
      'Leads are fixed to the pack. Clamp red to +, black to bare metal.',
      'Tap power on only after clamping, off before unclamping.',
    ],
    hints: [undefined, 'Tap the pack power button.', 'Crank the dead car.', 'Pack off, then black, then red.'],
    tips: {
      c2: 'Tip: red clamp → dead battery +',
      c3: 'Tip: black clamp → bare metal on the engine',
      start: "Tip: tap the pack's power button",
      d0: 'Tip: pack off first, then black',
      d1: 'Tip: red comes off last',
    },
    winNote: 'Pack off before clamping or unclamping keeps sparks away.',
  },
  {
    id: 'trunk-battery',
    title: 'Battery in the Trunk',
    blurb: 'No battery under the hood. Use the remote + post under its cap.',
    tag: 'Remote post',
    difficulty: 2,
    remote: true,
    brief: ["This car's battery is in the trunk.", 'Flip the red cap off the remote + post and clamp there.'],
    tips: { c0: 'Tip: flip the red cap, red clamp on the remote +' },
    winNote: 'Remote jump posts are wired straight to the trunk battery.',
  },
  {
    id: 'hybrid-donor',
    title: 'Hybrid Donor',
    blurb: 'Boost from a hybrid: jump terminal only. Orange means hands off.',
    tag: 'Hybrid',
    difficulty: 2,
    hybrid: true,
    brief: ['The donor is a hybrid. Orange = high voltage, never clamp it.', 'Use its capped jump terminal and ground bolt.'],
    tips: {
      c1: 'Tip: flip the red cap on the donor jump terminal',
      c2: "Tip: black → the donor's ground bolt",
    },
    hints: [undefined, 'Switch the hybrid to READY.'],
    winNote: 'Hybrids give a boost from the 12 V jump terminal only.',
  },
  {
    id: 'find-ground',
    title: 'Find a Good Ground',
    blurb: 'Painted metal, a fuel line, an engine hook. Only one is safe.',
    tag: 'Ground',
    difficulty: 2,
    decoys: true,
    brief: ['The usual bracket is painted and a fuel line runs past.', 'Last black goes on bare, unpainted engine metal.'],
    tips: { c3: 'Tip: shiny bare metal on the engine, away from fuel' },
    winNote: 'Paint insulates; fuel + sparks = fire. Bare engine metal only.',
  },
  {
    id: 'midnight',
    title: 'Midnight Breakdown',
    blurb: 'Pitch black car park. Drag the torch to see what you clamp.',
    tag: 'Night',
    difficulty: 2,
    night: true,
    brief: ["It's pitch black.", 'Drag the torch where you work. Wrong terminal = sparks.'],
    hints: ['Move the torch, then clamp up.'],
    winNote: 'Always light the job before you clamp.',
  },
  {
    id: 'frozen-morning',
    title: 'Frozen Morning',
    blurb: 'Stiff cables, slow charge, and a starter that overheats.',
    tag: 'Frozen',
    difficulty: 3,
    frost: true,
    stiff: 0.35,
    chargeTime: 10,
    bursts: 2,
    heat: true,
    brief: ['Cold battery: long charge, and it may cough first.', 'Crank in short bursts. Let the heat bar cool.'],
    hints: [undefined, undefined, 'Charge fully. Short cranks, watch the heat.'],
    tips: { crank: 'Tip: full charge, crank 2 s, rest till the bar cools' },
    winNote: 'In the cold: longer charge, short cranks, rest between.',
  },
  {
    id: 'short-leads',
    title: 'Short Leads, Roadside',
    blurb: 'Cables too short and traffic rolling. Bring the donor close, fast.',
    tag: 'Short leads',
    difficulty: 3,
    short: true,
    timeLimit: 100,
    brief: ['The leads are short. Drag the donor car closer — no touching.', 'Beat the clock.'],
    hints: ['Drag the donor car closer, then clamp.'],
    tips: { c1: 'Tip: drag the donor car in closer first' },
    winNote: 'Park close, never touching — then the short leads reach.',
  },
  {
    id: 'bad-contact',
    title: 'Click, Click, Nothing',
    blurb: 'Everything hooked up, starter just clicks. Find the bad clamp.',
    tag: 'Diagnose',
    difficulty: 3,
    loose: true,
    brief: ['One clamp has a weak bite.', 'Spot the sparking clamp, grab it and wiggle it seated.'],
    tips: { crank: 'Tip: charge stuck? Wiggle the sparking clamp' },
    winNote: 'Clicking = poor contact. Wiggle clamps to bite through.',
  },
];
