import type { VariantMeta } from '../variants';
import type { PresetId } from './map/presets';
import type { TaskKind } from './topoSim';

/** Game-specific knobs. Every field optional: undefined = base game behaviour. */
export type TopoVariant = VariantMeta & {
  /** brief-card bullets (1-2 short lines stating the twist) */
  bullets?: string[];
  /** which generated map (base GRANITE, metric 20 m contours) */
  map?: PresetId;
  /** task list (base: summit, saddle, flow, elevation, steep, measure, profile) */
  tasks?: TaskKind[];
  /** measure this trail index instead of the main trail */
  measureTrail?: number;
  /** measure the whole trail instead of the first ~1.75 km */
  measureAll?: boolean;
  /** seconds on the clock */
  timeLimit?: number;
  /** mistakes allowed before the run fails (undefined = unlimited) */
  maxMistakes?: number;
  /** dark: only a red headlamp circle lights the map; brown ink fades */
  night?: boolean;
  /** hide summit spot heights */
  noSpot?: boolean;
  /** hide the cliff symbol so only the contours give it away */
  hideCliff?: boolean;
  /** result-card note on a win */
  winNote?: string;
};

export const topoVariants: TopoVariant[] = [
  {
    id: 'map-basics',
    title: 'Map Basics',
    blurb: 'Summit, saddle, stream flow and one elevation read.',
    tag: 'Basics',
    difficulty: 1,
    bullets: ['Four quick reads on a friendly map', 'Index lines are labelled every 100 m'],
    tasks: ['summit', 'saddle', 'flow', 'elevation'],
    winNote: 'Rings = summits, hourglass = saddle, V\u2019s point upstream.',
  },
  {
    id: 'feet-and-miles',
    title: 'Feet and Miles',
    blurb: 'A USGS-style quad: 40 ft contours, mile scale bar.',
    tag: 'USGS',
    difficulty: 2,
    bullets: ['Contours every 40 ft, index every 200 ft', 'Scale bar in miles: read in tenths'],
    map: 'GRANITE_FT',
    winNote: 'Same land, different units. Always check the interval in the margin.',
  },
  {
    id: 'crag-country',
    title: 'Crag Country',
    blurb: 'No spot heights, a hidden cliff band, steep terrain.',
    tag: 'Crags',
    difficulty: 3,
    bullets: ['No spot heights: count the rings', 'Find the cliff from the contours alone'],
    map: 'CRAGS',
    tasks: ['highest', 'saddle', 'cliff', 'steep', 'flow', 'profile'],
    noSpot: true,
    hideCliff: true,
    winNote: 'Lines merging into one band = a cliff. Plan your route around it.',
  },
  {
    id: 'long-haul',
    title: 'Long Haul',
    blurb: 'Measure a long switchback trail all the way up.',
    tag: 'Long trail',
    difficulty: 2,
    bullets: ['Trace every switchback to the summit', 'Straight-line guesses come up short'],
    map: 'SWITCHBACK',
    tasks: ['summit', 'steep', 'flow', 'measure', 'elevation'],
    measureAll: true,
    winNote: 'Switchbacks add a lot of distance. Measure the trail, not the crow\u2019s line.',
  },
  {
    id: 'lake-country',
    title: 'Lake Country',
    blurb: 'Low, gentle hills with a 10 m contour interval.',
    tag: 'Lowland',
    difficulty: 2,
    bullets: ['Contours every 10 m: subtle shapes', 'Index lines every 50 m'],
    map: 'LOWLAND',
    tasks: ['summit', 'saddle', 'flow', 'elevation', 'measure', 'profile'],
    winNote: 'Gentle land still has shape. The interval tells you how much each line means.',
  },
  {
    id: 'red-light',
    title: 'Red Light',
    blurb: 'Night read under a red headlamp. Brown ink fades.',
    tag: 'Night',
    difficulty: 3,
    bullets: ['Drag to move your red headlamp', 'Red light hides red and brown ink: look hard'],
    night: true,
    tasks: ['summit', 'saddle', 'flow', 'elevation', 'steep'],
    winNote: 'Red light saves night vision but washes out brown contours. Go slow.',
  },
  {
    id: 'dusk-race',
    title: 'Race the Dusk',
    blurb: 'Every map read before the light goes: 3 minutes.',
    tag: 'Timed',
    difficulty: 2,
    bullets: ['Three minutes for all seven reads', 'Zoom in for the fine work'],
    timeLimit: 180,
    winNote: 'Fast and right. Plan at the trailhead, not in the dark.',
  },
  {
    id: 'one-strike',
    title: 'One Strike',
    blurb: 'A single wrong read and the run ends.',
    tag: 'No misses',
    difficulty: 3,
    bullets: ['One mistake ends the run', 'Double-check before you tap'],
    maxMistakes: 0,
    map: 'GRANITE_FT',
    winNote: 'Clean reads, every time.',
  },
];
