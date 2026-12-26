import type { DriveMission } from '../../modules/types';
import type { SfxName } from '../../audio/sfx';
import { arcadeMissions, type BotMem, type BotSpec } from './arcade';
import { createDrive, type CarSpec, type DriveInputs, type DriveState, type Road } from './physics';

export type Objective = { id: string; label: string };
export type Mood = 'happy' | 'stoked' | 'worried';
export type HudRow = { label: string; text: string; frac?: number; color?: string };
export type StatRow = { label: string; value: string; bad?: boolean };

/** Per-run world state for arcade variants (rival car, lead car, start tree, counters). */
export type Arena = {
  t: number;
  n: Record<string, number>;
  rival: DriveState | null;
  bot: BotMem;
  lead: { x: number; v: number; braking: boolean } | null;
  /** start tree: 0 off, 1-3 ambers, 4 green, -1 red */
  lights: number;
  cues: { pop?: [string, string]; tip?: string; mood?: Mood; sfx?: SfxName }[];
};

type Hook<R> = (def: MissionDef, run: MissionRun, s: DriveState, input: DriveInputs) => R;

export type MissionDef = {
  id: DriveMission;
  title: string;
  brief: string;
  hill: boolean;
  startX: number;
  bay?: [number, number];
  crestX?: number;
  objectives: Objective[];
  startHandbrake: boolean;
  /* ---- optional arcade extras; undefined = lesson behaviour ---- */
  car?: Partial<CarSpec>;
  grade?: number;
  bays?: [number, number][];
  bayLabel?: string;
  finishX?: number;
  tree?: boolean;
  rival?: BotSpec;
  lead?: boolean;
  trailer?: boolean;
  ice?: boolean;
  winBurst?: string;
  tick?: (def: MissionDef, run: MissionRun, s: DriveState, input: DriveInputs, dt: number) => void;
  check?: Hook<void>;
  hud?: (s: DriveState, run: MissionRun) => HudRow[];
  stats?: (s: DriveState, run: MissionRun) => StatRow[];
  stars?: (s: DriveState, run: MissionRun) => number;
  tip?: (s: DriveState, run: MissionRun, input: DriveInputs) => [string, Mood] | null;
  /** green band drawn on the tacho */
  rpmBand?: [number, number];
  /** blue target needle on the tacho */
  rpmTarget?: (s: DriveState, input: DriveInputs) => number | null;
};

export type MissionRun = {
  done: Record<string, boolean>;
  releaseX: number | null;
  rollback: number;
  topSpeed: number;
  failed: string | null;
  won: boolean;
  arena: Arena;
};

const HILL_START = 0;
const HILL_CREST = 48;

const lessonMissions: Record<string, MissionDef> = {
  pullaway: {
    id: 'pullaway',
    rpmBand: [1200, 2000],
    title: 'Pull Away & Stop',
    brief: 'Fire it up, find the bite, roll to the bay and stop without stalling.',
    hill: false,
    startX: 0,
    bay: [36, 46],
    startHandbrake: false,
    objectives: [
      { id: 'start', label: 'Start the engine' },
      { id: 'first', label: 'Select 1st gear' },
      { id: 'roll', label: 'Pull away without stalling' },
      { id: 'stop', label: 'Stop in the bay, engine running' },
    ],
  },
  shift: {
    id: 'shift',
    rpmBand: [2500, 3500],
    title: 'Up to 2nd',
    brief: 'Launch in 1st, shift to 2nd, hit 30 km/h, then stop in the bay.',
    hill: false,
    startX: 0,
    bay: [150, 164],
    startHandbrake: false,
    objectives: [
      { id: 'start', label: 'Start the engine' },
      { id: 'roll', label: 'Pull away in 1st' },
      { id: 'second', label: 'Shift into 2nd' },
      { id: 'speed', label: 'Reach 30 km/h' },
      { id: 'stop', label: 'Stop in the bay, engine running' },
    ],
  },
  hill: {
    id: 'hill',
    rpmBand: [1800, 2500],
    title: 'Hill Start',
    brief: 'Handbrake is on. Get the clutch pulling before you drop it, then climb to the crest.',
    hill: true,
    startX: HILL_START,
    crestX: HILL_CREST,
    startHandbrake: true,
    objectives: [
      { id: 'start', label: 'Start the engine' },
      { id: 'first', label: 'Select 1st gear' },
      { id: 'release', label: 'Drop the handbrake, no rollback' },
      { id: 'crest', label: 'Climb to the crest' },
    ],
  },
  pullawayTight: {
    id: 'pullawayTight',
    rpmBand: [1200, 2000],
    title: 'Tight Bay',
    brief: 'Find the bite and stop in a short bay. Brake early or you blow through.',
    hill: false,
    startX: 0,
    bay: [28, 34],
    startHandbrake: false,
    objectives: [
      { id: 'start', label: 'Start the engine' },
      { id: 'first', label: 'Select 1st gear' },
      { id: 'roll', label: 'Pull away without stalling' },
      { id: 'stop', label: 'Stop in the short bay' },
    ],
  },
  shiftQuick: {
    id: 'shiftQuick',
    rpmBand: [2500, 3500],
    title: 'Quick Shift',
    brief: 'Shorter road. Get into 2nd, hit 28 km/h, stop in the bay before you run out of room.',
    hill: false,
    startX: 0,
    bay: [110, 122],
    startHandbrake: false,
    objectives: [
      { id: 'start', label: 'Start the engine' },
      { id: 'roll', label: 'Pull away in 1st' },
      { id: 'second', label: 'Shift into 2nd' },
      { id: 'speed', label: 'Reach 28 km/h' },
      { id: 'stop', label: 'Stop in the bay, engine running' },
    ],
  },
  hillSteep: {
    id: 'hillSteep',
    rpmBand: [2000, 2800],
    title: 'Steep Driveway',
    brief: 'Steeper grade. Idle will not hold you. Bite, gas, then handbrake.',
    hill: true,
    startX: HILL_START,
    crestX: 42,
    startHandbrake: true,
    objectives: [
      { id: 'start', label: 'Start the engine' },
      { id: 'first', label: 'Select 1st gear' },
      { id: 'release', label: 'Drop the handbrake, no rollback' },
      { id: 'crest', label: 'Climb to the crest' },
    ],
  },
};

export const missions = {
  ...lessonMissions,
  ...Object.fromEntries(arcadeMissions.map((m) => [m.id, m])),
} as Record<DriveMission, MissionDef>;

export function roadFor(def: MissionDef): Road {
  if (!def.hill) {
    return { grade: () => 0, height: () => 0 };
  }
  const g = def.grade ?? (def.id === 'hillSteep' ? 0.22 : 0.14);
  const crest = def.crestX ?? HILL_CREST;
  const base = -40;
  return {
    grade: (x) => (x > base && x < crest ? g : 0),
    height: (x) => {
      if (x <= base) return 0;
      if (x >= crest) return (crest - base) * g;
      return (x - base) * g;
    },
  };
}

export function createRun(def?: MissionDef): MissionRun {
  let rival: DriveState | null = null;
  if (def?.rival) {
    rival = createDrive(def.startX, def.car);
    rival.engineOn = true;
    rival.omega = 90;
    rival.gear = 1;
  }
  return {
    done: {},
    releaseX: null,
    rollback: 0,
    topSpeed: 0,
    failed: null,
    won: false,
    arena: {
      t: 0,
      n: {},
      rival,
      bot: { phase: 'wait', t: 0, shifted: false },
      lead: def?.lead ? { x: def.startX + 8, v: 0, braking: true } : null,
      lights: 0,
      cues: [],
    },
  };
}

/** Per-frame world update for arcade variants (call after stepDrive, before events are cleared). */
export function tickMission(def: MissionDef, run: MissionRun, s: DriveState, input: DriveInputs, dt: number) {
  if (run.failed || !def.tick) return;
  run.arena.t += dt;
  def.tick(def, run, s, input, dt);
}

export function evaluate(def: MissionDef, run: MissionRun, s: DriveState, input: DriveInputs) {
  if (run.won || run.failed) return;
  const d = run.done;
  run.topSpeed = Math.max(run.topSpeed, s.v);

  if (s.engineOn) d.start = true;

  if (def.check) {
    def.check(def, run, s, input);
    if (!run.failed) run.won = def.objectives.every((o) => d[o.id]);
    return;
  }

  if (def.id === 'pullaway' || def.id === 'pullawayTight') {
    if (d.start && s.engineOn && s.gear === 1) d.first = true;
    if (d.first && s.x > def.startX + 6) d.roll = true;
    const [a, b] = def.bay!;
    if (d.roll && s.x >= a && s.x <= b && Math.abs(s.v) < 0.05 && s.engineOn) d.stop = true;
    if (s.x > b + 6) run.failed = 'You blew straight through the bay. Brake earlier, and clutch down before you stop.';
  }

  if (def.id === 'shift' || def.id === 'shiftQuick') {
    const speedTarget = def.id === 'shiftQuick' ? 28 : 30;
    if (d.start && s.gear === 1 && s.x > def.startX + 6) d.roll = true;
    if (d.roll && s.gear === 2 && s.v > 2) d.second = true;
    if (d.second && s.v * 3.6 >= speedTarget) d.speed = true;
    const [a, b] = def.bay!;
    if (d.speed && s.x >= a && s.x <= b && Math.abs(s.v) < 0.05 && s.engineOn) d.stop = true;
    if (s.x > b + 6) run.failed = 'Overshot the bay. Start braking earlier and clutch in as you slow down.';
  }

  if (def.id === 'hill' || def.id === 'hillSteep') {
    const maxRollback = def.id === 'hillSteep' ? 1.8 : 2.5;
    if (d.start && s.engineOn && s.gear === 1) d.first = true;
    if (run.releaseX === null && !input.handbrake && input.brake < 0.1) {
      run.releaseX = s.x;
    }
    if (run.releaseX !== null) {
      run.rollback = Math.max(run.rollback, run.releaseX - s.x);
      if (d.first && s.x > run.releaseX + 1.5 && run.rollback < 1) d.release = true;
      if (run.rollback > maxRollback) run.failed = 'Rolled back into the car behind. Find the bite and feed gas before dropping the handbrake.';
    }
    if (d.release && s.x >= (def.crestX ?? HILL_CREST)) d.crest = true;
  }

  run.won = def.objectives.every((o) => d[o.id]);
}

export function starsFor(def: MissionDef, run: MissionRun, s: DriveState) {
  if (def.stars) return Math.max(1, Math.min(3, def.stars(s, run)));
  let stars = 3;
  stars -= Math.min(2, s.stalls);
  if (s.peakHeat > 0.75) stars -= 1;
  if (s.grinds > 1) stars -= 1;
  if (def.hill && run.rollback > 0.4) stars -= 1;
  return Math.max(1, stars);
}
