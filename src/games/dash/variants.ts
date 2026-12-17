import type { VariantMeta } from '../variants';
import type { EvKind } from './dashSim';

/** One beat of the drive: wait `wait` seconds (after the previous fault is dealt with), then change the weather and/or light a fault. */
export type Step = {
  wait: number;
  env?: { dark?: number; rain?: 0 | 1 | 2 | 3; fog?: number; oncoming?: number; limit?: number };
  ev?: EvKind;
};

/** Game-specific knobs. Every field optional: undefined = base game behaviour. */
export type DashVariant = VariantMeta & {
  /** brief-card bullets (1-2 short lines stating the twist) */
  bullets?: string[];
  /** the drive (base: dusk, TPMS, rain, steady CEL, drizzle, oil pressure) */
  script?: Step[];
  /** starting darkness 0..1 */
  dark?: number;
  /** starting rain 0 none, 1 drizzle, 2 rain, 3 downpour */
  rain?: 0 | 1 | 2 | 3;
  /** starting fog 0..1 */
  fog?: number;
  /** seconds between oncoming cars (0 = none) */
  oncoming?: number;
  /** speed the conditions allow (0 = no limit) */
  limit?: number;
  /** starting speed, mph (base 55) */
  speed?: number;
  /** stop-and-go traffic: speed follows the queue */
  traffic?: boolean;
  /** headlights already on at the start */
  lightsOn?: boolean;
  /** pulls away with the parking brake still set */
  epbStart?: boolean;
  /** unfamiliar car: no text labels on the controls */
  noLabels?: boolean;
  /** starting fuel 0..1 */
  fuel?: number;
  /** wrong moves allowed before the run fails */
  maxMistakes?: number;
  /** guided hint names each light (base true) */
  guides?: boolean;
  /** result-card note on a win */
  winNote?: string;
};

export const dashVariants: DashVariant[] = [
  {
    id: 'night-drive',
    title: 'Night Road',
    blurb: 'Pitch-dark two-lane. High beams for the empty road, dip for every car.',
    tag: 'Night',
    difficulty: 2,
    bullets: ['Dark road: high beams when it is empty', 'Dip within 500 ft of oncoming cars'],
    dark: 1,
    lightsOn: true,
    oncoming: 9,
    script: [
      { wait: 12, ev: 'fuel' },
      { wait: 14, ev: 'batt' },
    ],
    winNote: 'High beams on empty roads, low beams for anyone ahead.',
  },
  {
    id: 'storm',
    title: 'Thunderstorm',
    blurb: 'Downpour, standing water and a brake fault. Wipers, lights, speed.',
    tag: 'Storm',
    difficulty: 2,
    bullets: ['Downpour: wipers HIGH, headlights on', 'Slow to 50 or less. Hazards only when stopped'],
    dark: 0.55,
    rain: 3,
    limit: 50,
    speed: 58,
    script: [
      { wait: 12, ev: 'abs' },
      { wait: 10, ev: 'brake' },
    ],
    winNote: 'Heavy rain: slow down, wipers high, lights on, hazards only when parked.',
  },
  {
    id: 'flashing-cel',
    title: 'Misfire',
    blurb: 'Check engine comes on steady. Then it starts flashing.',
    tag: 'Flashing',
    difficulty: 2,
    bullets: ['Steady check engine is one call', 'Flashing check engine is another'],
    script: [
      { wait: 7, ev: 'cel' },
      { wait: 8, ev: 'celFlash' },
    ],
    winNote: 'Steady CEL: book a scan. Flashing: ease off and stop.',
  },
  {
    id: 'overheat-traffic',
    title: 'Hot Traffic Jam',
    blurb: 'Crawling in summer traffic with the A/C blasting. Watch the temp needle.',
    tag: 'Overheat',
    difficulty: 2,
    bullets: ['Hot day, stop-and-go traffic', 'Keep an eye on the temperature gauge'],
    traffic: true,
    script: [{ wait: 6, ev: 'temp' }],
    winNote: 'Overheating: A/C off, heater full hot, then stop. Never open the cap hot.',
  },
  {
    id: 'slow-leak',
    title: 'Slow Leak',
    blurb: 'Tire light comes on. Ten minutes later, the car starts pulling.',
    tag: 'Leak',
    difficulty: 1,
    bullets: ['Amber tire light first', 'Then a thump and a pull to one side'],
    script: [
      { wait: 7, ev: 'tpms' },
      { wait: 9, ev: 'flat' },
    ],
    winNote: 'Low tire: check it soon. Pulling and thumping: stop now.',
  },
  {
    id: 'multi-lights',
    title: 'Christmas Tree',
    blurb: 'Two ambers, then two reds at once. What actually matters?',
    tag: 'Multi',
    difficulty: 3,
    bullets: ['Several lights at once', 'Any red beats any amber'],
    guides: false,
    script: [
      { wait: 7, ev: 'ambers' },
      { wait: 8, env: { dark: 0.6 } },
      { wait: 6, ev: 'belt' },
    ],
    winNote: 'Battery + temperature together = broken belt. Stop now.',
  },
  {
    id: 'rental-car',
    title: 'Rental Car',
    blurb: 'Strange car, no labels, foggy morning. Read the symbols.',
    tag: 'Rental',
    difficulty: 3,
    bullets: ['Unfamiliar car: controls have no labels', 'Read the warning symbols yourself'],
    noLabels: true,
    guides: false,
    epbStart: true,
    speed: 30,
    fog: 0.55,
    limit: 45,
    oncoming: 12,
    script: [
      { wait: 10, ev: 'airbag' },
      { wait: 8, env: { fog: 0 , limit: 0} },
      { wait: 6, ev: 'oil' },
    ],
    winNote: 'Learn a rental before you drive: lights, wipers, hazards, parking brake.',
  },
  {
    id: 'fog-bank',
    title: 'Fog Bank',
    blurb: 'Thick fog at dawn. Low beams, slow down, then the gauge climbs.',
    tag: 'Fog',
    difficulty: 2,
    bullets: ['Fog: low beams only, never high', 'Slow to 45 or less'],
    dark: 0.35,
    fog: 0.9,
    limit: 45,
    speed: 50,
    oncoming: 11,
    script: [
      { wait: 10, ev: 'fuel' },
      { wait: 8, ev: 'temp' },
    ],
    winNote: 'Fog: low beams and a speed you can stop from.',
  },
  {
    id: 'zero-tolerance',
    title: 'Zero Tolerance',
    blurb: 'Night, rain, traffic and a misfire. One mistake ends it.',
    tag: 'Expert',
    difficulty: 3,
    bullets: ['Any wrong move ends the drive', 'Night and rain, cars coming'],
    maxMistakes: 0,
    guides: false,
    dark: 0.95,
    oncoming: 10,
    script: [
      { wait: 8, env: { rain: 2 } },
      { wait: 8, ev: 'tpms' },
      { wait: 6, env: { rain: 1 } },
      { wait: 6, ev: 'celFlash' },
    ],
    winNote: 'Clean drive. Lights, wipers, and the right call every time.',
  },
];
