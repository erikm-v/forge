import type { VariantMeta } from '../variants';

/** One problem in the run, played in order. */
export type ProblemId = 'overload' | 'gfci' | 'faulty' | 'deadShort' | 'burning' | 'holiday' | 'kitchen' | 'strips';

/** Game-specific knobs. Every field optional: undefined = base game behaviour. */
export type BreakerVariant = VariantMeta & {
  /** brief-card bullets (1-2 short lines stating the twist) */
  bullets?: string[];
  /** problems in order (base: overload, tripped GFCI, faulty appliance) */
  problems?: ProblemId[];
  /** panel labels for LIVING and BEDROOM are swapped */
  mislabeled?: boolean;
  /** the bathroom outlets are protected by the GFCI in the garage */
  gfciInGarage?: boolean;
  /** night: the panel is only visible in your flashlight beam */
  dark?: boolean;
  /** wrong moves allowed before the run fails (undefined = unlimited) */
  maxMistakes?: number;
  /** result-card note on a win */
  winNote?: string;
};

export const breakerVariants: BreakerVariant[] = [
  {
    id: 'mislabeled',
    title: 'Wrong Labels',
    blurb: 'Previous owner labelled the panel. Badly. Trust the handle, not the tag.',
    tag: 'Mislabeled',
    difficulty: 2,
    mislabeled: true,
    problems: ['overload', 'faulty'],
    bullets: ['The panel labels are wrong', 'A tripped handle sits in the middle'],
    winNote: 'Find a trip by the handle position. Then fix the labels.',
  },
  {
    id: 'garage-gfci',
    title: 'Hidden GFCI',
    blurb: 'Bathroom outlet dead, every breaker ON. The reset is somewhere else.',
    tag: 'GFCI',
    difficulty: 2,
    gfciInGarage: true,
    problems: ['gfci'],
    bullets: ['One GFCI can protect outlets in other rooms', 'Look in the garage, kitchen and outside'],
    winNote: 'A dead outlet with no tripped breaker? Hunt for the GFCI upstream.',
  },
  {
    id: 'flashlight',
    title: 'Lights Out',
    blurb: 'Living room went dark at night. Panel by flashlight only.',
    tag: 'Dark',
    difficulty: 2,
    dark: true,
    problems: ['overload', 'gfci'],
    bullets: ['Drag to aim your flashlight at the panel', 'Find the handle sitting in the middle'],
    winNote: 'Keep a flashlight by the panel. Every house needs one.',
  },
  {
    id: 'holiday-lights',
    title: 'Holiday Lights',
    blurb: 'Lights, inflatable, a garage heater, all on one outdoor circuit.',
    tag: 'Holiday',
    difficulty: 2,
    problems: ['holiday'],
    bullets: ['20 A circuit = 2400 W max', 'Split the load, never chain strips'],
    winNote: 'Add up the watts before you plug in. And never chain strips.',
  },
  {
    id: 'burning-smell',
    title: 'Burning Smell',
    blurb: 'Hot plastic smell from a living room outlet. The breaker tripped.',
    tag: 'Danger',
    difficulty: 2,
    problems: ['burning', 'gfci'],
    bullets: ['Scorched outlet: power off and leave it off', 'This one is not a DIY job'],
    winNote: 'Burning smell or scorch marks: breaker off, call an electrician.',
  },
  {
    id: 'dead-short',
    title: 'Dead Short',
    blurb: 'Garage breaker snaps off the instant you reset it.',
    tag: 'Short',
    difficulty: 3,
    problems: ['deadShort'],
    bullets: ['Unplug everything and try once', 'Still trips instantly? It is the wiring'],
    winNote: 'Instant trip with nothing plugged in = wiring fault. Leave it off, call a pro.',
  },
  {
    id: 'kitchen-rush',
    title: 'Kitchen Rush',
    blurb: 'Thanksgiving. Microwave, toaster oven and coffee all at once.',
    tag: 'Kitchen',
    difficulty: 2,
    problems: ['kitchen', 'overload'],
    bullets: ['Kitchen counters have two 20 A circuits', 'Spread the big appliances across both'],
    winNote: 'Heat-makers draw the most. Spread them over both counter circuits.',
  },
  {
    id: 'power-strips',
    title: 'Strip Chain',
    blurb: 'Heater in a strip, plugged into a strip, plugged into the wall.',
    tag: 'Strips',
    difficulty: 1,
    problems: ['strips'],
    bullets: ['Never plug a strip into a strip', 'Space heaters go straight into the wall'],
    winNote: 'A strip adds sockets, not capacity. Heaters plug into the wall.',
  },
  {
    id: 'electrician-exam',
    title: 'Busy Saturday',
    blurb: 'Four problems, one wrong move allowed.',
    tag: 'Gauntlet',
    difficulty: 3,
    mislabeled: true,
    gfciInGarage: true,
    problems: ['kitchen', 'gfci', 'faulty', 'burning'],
    maxMistakes: 1,
    bullets: ['Wrong labels, hidden GFCI, a scorched outlet', 'Two wrong moves end the run'],
    winNote: 'Reset, test, add up, and know when to call.',
  },
];
