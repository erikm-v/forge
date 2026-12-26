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
import { dashVariants } from '../games/dash/variants';
import { treadVariants } from '../games/tread/variants';
import { probeVariants } from '../games/probe/variants';
import { stormVariants } from '../games/storm/variants';
import { sceneVariants } from '../games/scene/variants';
import { tourniquetVariants } from '../games/tourniquet/variants';
import { burnVariants } from '../games/burn/variants';
import { cprVariants } from '../games/cpr/variants';
import { splintVariants } from '../games/splint/variants';
import { shutoffVariants } from '../games/shutoff/variants';
import { breakerVariants } from '../games/breaker/variants';
import { plungerVariants } from '../games/plunger/variants';
import { caulkVariants } from '../games/caulk/variants';
import { doorVariants } from '../games/door/variants';
import { topoVariants } from '../games/topo/variants';
import { compassVariants } from '../games/compass/variants';
import { bearingVariants } from '../games/bearing/variants';
import { skyVariants } from '../games/sky/variants';
import { lostVariants } from '../games/lost/variants';
import type { VariantMeta } from '../games/variants';
import type { Challenge, DriveMission } from '../modules/types';

export type ScenarioKind = 'drive' | 'grill' | 'jump' | 'tire' | 'drill' | 'knot' | 'hitch' | 'fire' | 'fluids' | 'zones' | 'flare' | 'tools' | 'measure' | 'dash' | 'tread' | 'probe' | 'storm' | 'scene' | 'tourniquet' | 'burn' | 'cpr' | 'splint' | 'shutoff' | 'breaker' | 'plunger' | 'caulk' | 'door' | 'topo' | 'compass' | 'bearing' | 'sky' | 'lost';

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
  dash: { label: 'Dash lights', moduleId: 'car-care', unitId: 'cc-4' },
  tread: { label: 'Tread & brakes', moduleId: 'car-care', unitId: 'cc-5' },
  probe: { label: 'Thermometer', moduleId: 'grill', unitId: 'gr-4' },
  storm: { label: 'Storm & water', moduleId: 'knots-camping', unitId: 'kn-5' },
  scene: { label: 'Scene & DRSABCD', moduleId: 'first-aid', unitId: 'fa-1' },
  tourniquet: { label: 'Bleeding', moduleId: 'first-aid', unitId: 'fa-2' },
  burn: { label: 'Burns', moduleId: 'first-aid', unitId: 'fa-3' },
  cpr: { label: 'CPR & choking', moduleId: 'first-aid', unitId: 'fa-4' },
  splint: { label: 'Splints & heat', moduleId: 'first-aid', unitId: 'fa-5' },
  shutoff: { label: 'Shutoffs', moduleId: 'home-fixes', unitId: 'hf-1' },
  breaker: { label: 'Breakers', moduleId: 'home-fixes', unitId: 'hf-2' },
  plunger: { label: 'Clogs', moduleId: 'home-fixes', unitId: 'hf-3' },
  caulk: { label: 'Leaks & caulk', moduleId: 'home-fixes', unitId: 'hf-4' },
  door: { label: 'Doors & fixtures', moduleId: 'home-fixes', unitId: 'hf-5' },
  topo: { label: 'Topo map', moduleId: 'navigation', unitId: 'nv-1' },
  compass: { label: 'Compass', moduleId: 'navigation', unitId: 'nv-2' },
  bearing: { label: 'Bearings', moduleId: 'navigation', unitId: 'nv-3' },
  sky: { label: 'Sun & stars', moduleId: 'navigation', unitId: 'nv-4' },
  lost: { label: 'Lost & found', moduleId: 'navigation', unitId: 'nv-5' },
};

export const KIND_ORDER: ScenarioKind[] = ['drive', 'knot', 'hitch', 'fire', 'tire', 'fluids', 'jump', 'zones', 'grill', 'flare', 'tools', 'measure', 'drill', 'dash', 'tread', 'probe', 'storm', 'scene', 'tourniquet', 'burn', 'cpr', 'splint', 'shutoff', 'breaker', 'plunger', 'caulk', 'door', 'topo', 'compass', 'bearing', 'sky', 'lost'];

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
  ...fromVariants('dash', dashVariants),
  ...fromVariants('tread', treadVariants),
  ...fromVariants('probe', probeVariants),
  ...fromVariants('storm', stormVariants),
  ...fromVariants('scene', sceneVariants),
  ...fromVariants('tourniquet', tourniquetVariants),
  ...fromVariants('burn', burnVariants),
  ...fromVariants('cpr', cprVariants),
  ...fromVariants('splint', splintVariants),
  ...fromVariants('shutoff', shutoffVariants),
  ...fromVariants('breaker', breakerVariants),
  ...fromVariants('plunger', plungerVariants),
  ...fromVariants('caulk', caulkVariants),
  ...fromVariants('door', doorVariants),
  ...fromVariants('topo', topoVariants),
  ...fromVariants('compass', compassVariants),
  ...fromVariants('bearing', bearingVariants),
  ...fromVariants('sky', skyVariants),
  ...fromVariants('lost', lostVariants),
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
      return { kind: s.kind, title: s.title, instruction: s.blurb, variant: s.variant } as Challenge;
  }
}
