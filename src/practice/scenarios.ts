import { drillVariants } from '../games/drill/variants';
import { driveVariants } from '../games/drive/variants';
import { grillVariants } from '../games/grill/variants';
import { jumpVariants } from '../games/jump/variants';
import { knotVariants } from '../games/knot/variants';
import { tireVariants } from '../games/tire/variants';
import { hitchVariants } from '../games/hitch/variants';
import { fireVariants } from '../games/fire/variants';
import { fluidsVariants } from '../games/fluids/variants';
import { zonesVariants } from '../games/zones/variants';
import { flareVariants } from '../games/flare/variants';
import { toolsVariants } from '../games/tools/variants';
import { measureVariants } from '../games/measure/variants';
import type { VariantMeta } from '../games/variants';
import type { Challenge, DriveMission } from '../modules/types';

export type ScenarioKind = 'drive' | 'grill' | 'jump' | 'tire' | 'drill' | 'knot' | 'hitch' | 'fire' | 'fluids' | 'zones' | 'flare' | 'tools' | 'measure';

export type Scenario = {
  id: string;
  moduleId: string;
  kind: ScenarioKind;
  title: string;
  blurb: string;
  tag: string;
  difficulty: 1 | 2 | 3;
  /** variant id inside the game (for drive: the mission id) */
  variant: string;
  mission?: DriveMission;
  /** unit whose skill this practises (weakness stats) */
  unitId: string;
};

export const KIND_INFO: Record<ScenarioKind, { label: string; moduleId: string; unitId: string }> = {
  drive: { label: 'Manual driving', moduleId: 'manual-driving', unitId: 'md-2' },
  knot: { label: 'Knots', moduleId: 'knots-camping', unitId: 'kn-1' },
  tire: { label: 'Tire change', moduleId: 'car-care', unitId: 'cc-1' },
  jump: { label: 'Jump-start', moduleId: 'car-care', unitId: 'cc-3' },
  grill: { label: 'Grill', moduleId: 'grill', unitId: 'gr-2' },
  drill: { label: 'Drill', moduleId: 'tools-diy', unitId: 'td-3' },
  hitch: { label: 'Hitches', moduleId: 'knots-camping', unitId: 'kn-2' },
  fire: { label: 'Campfire', moduleId: 'knots-camping', unitId: 'kn-3' },
  fluids: { label: 'Fluids', moduleId: 'car-care', unitId: 'cc-2' },
  zones: { label: 'Fire zones', moduleId: 'grill', unitId: 'gr-1' },
  flare: { label: 'Flare-ups', moduleId: 'grill', unitId: 'gr-3' },
  tools: { label: 'Tool ID', moduleId: 'tools-diy', unitId: 'td-1' },
  measure: { label: 'Measure & cut', moduleId: 'tools-diy', unitId: 'td-2' },
};

export const KIND_ORDER: ScenarioKind[] = ['drive', 'knot', 'hitch', 'fire', 'tire', 'fluids', 'jump', 'zones', 'grill', 'flare', 'tools', 'measure', 'drill'];

function fromVariants(kind: ScenarioKind, list: VariantMeta[]): Scenario[] {
  const info = KIND_INFO[kind];
  return list.map((v) => ({
    id: `${kind}-${v.id}`,
    moduleId: info.moduleId,
    kind,
    title: v.title,
    blurb: v.blurb,
    tag: v.tag,
    difficulty: v.difficulty,
    variant: v.id,
    mission: kind === 'drive' ? (v.id as DriveMission) : undefined,
    unitId: info.unitId,
  }));
}

/** Every arcade variant of every minigame. */
export const scenarios: Scenario[] = [
  ...fromVariants('drive', driveVariants),
  ...fromVariants('knot', knotVariants),
  ...fromVariants('tire', tireVariants),
  ...fromVariants('jump', jumpVariants),
  ...fromVariants('grill', grillVariants),
  ...fromVariants('drill', drillVariants),
  ...fromVariants('hitch', hitchVariants),
  ...fromVariants('fire', fireVariants),
  ...fromVariants('fluids', fluidsVariants),
  ...fromVariants('zones', zonesVariants),
  ...fromVariants('flare', flareVariants),
  ...fromVariants('tools', toolsVariants),
  ...fromVariants('measure', measureVariants),
];

export function scenariosForKind(kind: ScenarioKind) {
  return scenarios.filter((s) => s.kind === kind);
}

export function scenariosForModule(moduleId: string) {
  return scenarios.filter((s) => s.moduleId === moduleId);
}

export function getScenario(id: string) {
  return scenarios.find((s) => s.id === id);
}

const KNOT_STEPS = [
  { id: 'hole', label: 'Make the rabbit hole' },
  { id: 'up', label: 'Rabbit up through hole' },
  { id: 'around', label: 'Around the tree' },
  { id: 'down', label: 'Back down the hole' },
  { id: 'set', label: 'Dress & set' },
];

/** Build the Challenge object that ChallengeRenderer plays for a scenario. */
export function challengeForScenario(s: Scenario): Challenge {
  switch (s.kind) {
    case 'drive':
      return { kind: 'drive', title: s.title, mission: s.mission! };
    case 'knot':
      return { kind: 'knot', title: s.title, instruction: s.blurb, variant: s.variant, steps: KNOT_STEPS, correctOrder: KNOT_STEPS.map((k) => k.id) };
    default:
      return { kind: s.kind, title: s.title, instruction: s.blurb, variant: s.variant };
  }
}
