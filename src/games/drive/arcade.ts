import type { HudRow, MissionDef, MissionRun, Mood } from './missions';
import {
  engagement,
  FIVE_SPEED,
  gearCount,
  kmh,
  LIMIT_RPM,
  rpmOf,
  shift,
  stepDrive,
  wheelRpm,
  type DriveInputs,
  type DriveState,
  type Road,
} from './physics';

/* Arcade variants of the driving game. Each one is a MissionDef with a car
 * spec plus hooks (tick / check / hud / stats / stars / tip). The base
 * missions in missions.ts don't use any of this. */

const GREEN = '#3DDC84';
const RED = '#FF5A5F';
const GOLD = '#FFC93C';
const ORANGE = '#FF7A1A';
const BLUE = '#4DA3FF';
const FLAT: Road = { grade: () => 0, height: () => 0 };
/** bumper-to-bumper distance between two car centres */
export const CAR_LEN = 3.76;

const ECO_TIME = 42;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const healthColor = (f: number) => (f > 0.6 ? GREEN : f > 0.3 ? GOLD : RED);
const stopped = (s: DriveState) => Math.abs(s.v) < 0.05;
const inBay = (s: DriveState, [a, b]: [number, number]) => s.x >= a && s.x <= b && stopped(s) && s.engineOn;
const secs = (t: number | undefined) => (t ? `${t.toFixed(2)}s` : '--');

/* ---------------------------------------------------------------- rival bot */

export type BotSpec = { name: string; reaction: number; launchRpm: number; release: number; shiftRpm: number; shiftTime: number };
export type BotMem = { phase: 'wait' | 'launch' | 'drive' | 'shift'; t: number; shifted: boolean };

/** A scripted driver using the same physics as the player: no cheating, just timing. */
export function botDrive(bot: BotSpec, mem: BotMem, rs: DriveState, go: boolean, dt: number): DriveInputs {
  const car = rs.car;
  const rpm = rpmOf(rs);
  const inp: DriveInputs = { clutch: 1, throttle: 0, brake: 0, handbrake: false };
  if (mem.phase === 'wait') {
    inp.throttle = clamp((bot.launchRpm - rpm) / 700 + 0.12, 0, 1);
    if (go) {
      mem.t += dt;
      if (mem.t >= bot.reaction) {
        mem.phase = 'launch';
        mem.t = 0;
      }
    }
    return inp;
  }
  mem.t += dt;
  if (mem.phase === 'launch') {
    const k = Math.min(1, mem.t / bot.release);
    inp.clutch = Math.max(0, car.biteStart - k * (car.biteStart - car.biteFull + 0.05));
    inp.throttle = 1;
    if (k >= 1) mem.phase = 'drive';
    return inp;
  }
  if (mem.phase === 'drive') {
    inp.clutch = 0;
    inp.throttle = 1;
    if (rpm >= bot.shiftRpm && rs.gear < gearCount(rs)) {
      mem.phase = 'shift';
      mem.t = 0;
      mem.shifted = false;
    }
    return inp;
  }
  const half = bot.shiftTime / 2;
  if (mem.t < half) return inp;
  if (!mem.shifted) {
    shift(rs, inp, rs.gear + 1);
    mem.shifted = true;
  }
  const k = Math.min(1, (mem.t - half) / half);
  inp.clutch = car.biteStart * (1 - k);
  inp.throttle = 1;
  if (k >= 1) mem.phase = 'drive';
  return inp;
}

/* ----------------------------------------------------------- shared checks */

function hillCheck(def: MissionDef, run: MissionRun, s: DriveState, input: DriveInputs, maxRollback: number, msg: string) {
  const d = run.done;
  if (d.start && s.engineOn && s.gear === 1) d.first = true;
  if (run.releaseX === null && !input.handbrake && input.brake < 0.1) run.releaseX = s.x;
  if (run.releaseX !== null) {
    run.rollback = Math.max(run.rollback, run.releaseX - s.x);
    if (d.first && s.x > run.releaseX + 1.5 && run.rollback < 1) d.release = true;
    if (run.rollback > maxRollback) run.failed = msg;
  }
  if (d.release && s.x >= (def.crestX ?? 48)) d.crest = true;
}

function stallLimit(run: MissionRun, s: DriveState, n: number, msg: string) {
  if (s.stalls >= n) run.failed = msg;
}

function heatLimit(run: MissionRun, s: DriveState) {
  if (s.heat >= 0.999) run.failed = 'Clutch burnt out. That smell is the friction lining cooking. Less slipping, more commitment.';
}

function cue(run: MissionRun, text: string, color: string, sfx?: MissionRun['arena']['cues'][number]['sfx']) {
  run.arena.cues.push({ pop: [text, color], sfx });
}

function say(run: MissionRun, tip: string, mood: Mood = 'happy') {
  run.arena.cues.push({ tip, mood });
}

/* ------------------------------------------------------------------- race */

const RACE_CAR = { ratios: FIVE_SPEED.slice(0, 5), torqueMul: 1.4, clutchMax: 380, grip: 12500 };
const RIVAL: BotSpec = { name: 'Dazza', reaction: 0.42, launchRpm: 2800, release: 0.8, shiftRpm: 5800, shiftTime: 0.6 };
const RACE_FINISH = 201;

function tickRace(def: MissionDef, run: MissionRun, s: DriveState, input: DriveInputs, dt: number) {
  const A = run.arena;
  const n = A.n;
  if (!n.staged && A.lights === 0 && s.engineOn && s.gear === 1 && stopped(s) && s.x < def.startX + 0.3) {
    n.staged = 1;
    n.stageT = 0;
    say(run, 'Staged. Hold launch revs on the clutch. Go on GREEN.', 'stoked');
  }
  if (n.staged && A.lights >= 0 && A.lights < 4) {
    n.stageT += dt;
    const L = n.stageT < 1.4 ? 0 : Math.min(4, 1 + Math.floor((n.stageT - 1.4) / 0.5));
    if (L !== A.lights) {
      A.lights = L;
      if (L === 4) {
        n.greenT = A.t;
        cue(run, 'GO!', GREEN, 'beep');
      } else run.arena.cues.push({ sfx: 'tap' });
    }
  }
  if (A.lights < 4 && A.lights >= 0 && s.x > def.startX + 0.3) {
    A.lights = -1;
    run.failed = 'Red light! You rolled before green. Clutch down and hold it on the line until the tree goes green.';
  }
  if (A.rival) {
    const rin = botDrive(def.rival!, A.bot, A.rival, A.lights === 4, dt);
    stepDrive(A.rival, rin, FLAT, dt);
    A.rival.events.length = 0;
    if (!n.rivalT && A.rival.x >= RACE_FINISH) n.rivalT = A.t - n.greenT;
  }
  if (A.lights === 4 && !n.react && s.x > def.startX + 0.3) n.react = A.t - n.greenT;
  if (A.lights === 4 && !n.youT && s.x >= RACE_FINISH) n.youT = A.t - n.greenT;
  if (s.spinning && !n.spinTold) {
    n.spinTold = 1;
    say(run, 'Wheelspin! Too many revs on the drop. Ease the gas till it hooks up.', 'worried');
  }
}

function checkRace(_def: MissionDef, run: MissionRun, s: DriveState) {
  const d = run.done;
  const n = run.arena.n;
  if (n.staged) d.stage = true;
  if (n.react) d.launch = true;
  if (n.youT && (!n.rivalT || n.youT <= n.rivalT)) d.beat = true;
  else if (n.rivalT && !n.youT) {
    const gap = RACE_FINISH - s.x;
    run.failed = `${RIVAL.name} took it by ${gap.toFixed(1)} m. Launch at 3-4k, don't spin, and shift right before the limiter.`;
  }
}

/* --------------------------------------------------------- traffic (lead) */

const LEAD_PLAN: [number, number][] = [
  [0, 2.5],
  [3.5, 3],
  [0, 2.5],
  [5, 3.5],
  [0, 2],
  [1.6, 4],
  [0, 3],
  [6, 3.5],
  [0, 1.5],
  [4, 3],
  [0, 2],
  [9, 30],
];
const JUNCTION = 95;

function tickTraffic(_def: MissionDef, run: MissionRun, s: DriveState, _input: DriveInputs, dt: number) {
  const A = run.arena;
  const L = A.lead!;
  const n = A.n;
  if (!n.go && s.engineOn) n.go = 1;
  if (!n.go) return;
  n.clock = (n.clock ?? 0) + dt;
  let t = n.clock;
  let target = 0;
  for (const [v, dur] of LEAD_PLAN) {
    target = v;
    if (t < dur) break;
    t -= dur;
  }
  const dv = target - L.v;
  const step = (dv > 0 ? 1.8 : 3.2) * dt;
  L.braking = dv < -0.05 || (target === 0 && L.v < 0.1);
  L.v = Math.abs(dv) <= step ? target : L.v + Math.sign(dv) * step;
  L.x += L.v * dt;
}

function checkTraffic(def: MissionDef, run: MissionRun, s: DriveState) {
  const d = run.done;
  const L = run.arena.lead!;
  if (d.start && s.x > def.startX + 3) d.creep = true;
  if (L.x - s.x < CAR_LEN + 0.1) run.failed = 'Crunch. You tapped their bumper. Leave a car length and cover the brake when they slow.';
  stallLimit(run, s, 3, 'Three stalls and the whole queue is leaning on the horn. Clutch down every time you stop.');
  if (d.creep && s.x >= JUNCTION) d.junction = true;
}

/* -------------------------------------------------------------- the rest */

function checkBays(def: MissionDef, run: MissionRun, s: DriveState, ids: string[]) {
  const d = run.done;
  const bays = def.bays!;
  const i = ids.findIndex((id) => !d[id]);
  if (i < 0) return;
  if (inBay(s, bays[i])) d[ids[i]] = true;
  else if (s.x > bays[i][1] + 6) run.failed = 'Overshot the bay. Brake earlier, clutch down as you stop.';
}

function tickRevMatch(_def: MissionDef, run: MissionRun, s: DriveState, input: DriveInputs) {
  const n = run.arena.n;
  const last = n.lastGear ?? 0;
  if (s.gear > 0 && last > 0 && s.gear < last && s.v > 4) n.pending = 1;
  n.lastGear = s.gear;
  if (n.pending && s.gear > 0 && engagement(input.clutch, s.car) > 0.1) {
    n.pending = 0;
    const target = wheelRpm(s);
    const diff = rpmOf(s) - target;
    n.lastDiff = diff;
    // a real driver feels ~500 rpm of mismatch as smooth; allow a bit more at higher revs where the needle moves fast
    if (Math.abs(diff) < Math.max(500, target * 0.15)) {
      n.smooth = (n.smooth ?? 0) + 1;
      cue(run, 'SMOOTH', GREEN, 'correct');
    } else {
      n.rough = (n.rough ?? 0) + 1;
      cue(run, 'LURCH!', ORANGE);
      say(run, diff < 0 ? `Engine was ${Math.round(-diff)} rpm too low. Blip harder before the clutch comes up.` : `Engine was ${Math.round(diff)} rpm too high. Softer blip.`, 'worried');
    }
  }
}

function tickBreak(_def: MissionDef, run: MissionRun, s: DriveState) {
  const n = run.arena.n;
  for (const ev of s.events) {
    if (ev === 'grind' && Math.abs(s.v) > 2) n.grindMoving = 1;
    if (ev === 'shock' && rpmOf(s) > 2500) n.shock = 1;
  }
  if (rpmOf(s) >= LIMIT_RPM - 60 && rpmOf(s) < 7000) n.limiter = 1;
}

/* ---------------------------------------------------------------- variants */

export const arcadeMissions: MissionDef[] = [
  {
    id: 'dragRace',
    title: 'Drag Race',
    brief: 'Eighth-mile, identical cars. Hold launch revs, drop it on green, shift right before the limiter. Jump the light and you are out.',
    hill: false,
    startX: 0,
    startHandbrake: false,
    car: RACE_CAR,
    tree: true,
    rival: RIVAL,
    finishX: RACE_FINISH,
    winBurst: 'WINNER!',
    objectives: [
      { id: 'start', label: 'Start the engine' },
      { id: 'stage', label: 'Stage in 1st, clutch down' },
      { id: 'launch', label: 'Launch on green' },
      { id: 'beat', label: `Beat ${RIVAL.name} to the line` },
    ],
    tick: tickRace,
    check: checkRace,
    hud: (s, run) => {
      const A = run.arena;
      const rows: HudRow[] = [];
      if (A.lights === 4 && A.rival) {
        const gap = s.x - A.rival.x;
        rows.push({ label: 'GAP', text: `${gap >= 0 ? '+' : ''}${gap.toFixed(1)} m`, color: gap >= 0 ? GREEN : RED });
        rows.push({ label: 'TO GO', text: `${Math.max(0, Math.round(RACE_FINISH - s.x))} m` });
      } else rows.push({ label: 'LAUNCH', text: '3-4k', color: GOLD });
      return rows;
    },
    stats: (_s, run) => {
      const n = run.arena.n;
      return [
        { label: 'REACTION', value: secs(n.react), bad: (n.react ?? 9) > 0.5 },
        { label: 'YOU', value: secs(n.youT) },
        { label: RIVAL.name.toUpperCase(), value: n.rivalT ? secs(n.rivalT) : 'DNF' },
      ];
    },
    stars: (s, run) => {
      const n = run.arena.n;
      const margin = (n.rivalT ?? n.youT + 1) - n.youT;
      return (margin > 0.35 ? 3 : margin > 0.15 ? 2 : 1) - (s.stalls > 0 ? 1 : 0) || 1;
    },
    rpmBand: [3000, 4200],
  },
  {
    id: 'raceClutch',
    title: 'Race Clutch',
    brief: 'Paddle clutch: the bite is a hair wide and it grabs like a trap. More revs, quick smooth release. Three stalls and you are done.',
    hill: false,
    startX: 0,
    startHandbrake: false,
    car: { clutchMax: 560, biteStart: 0.5, biteFull: 0.43, biteBand: [0.44, 0.5], clutchHeat: 0.5, torqueMul: 1.3 },
    bays: [
      [30, 37],
      [72, 79],
    ],
    objectives: [
      { id: 'start', label: 'Start the engine' },
      { id: 'bayA', label: 'Stop in bay 1, no stall' },
      { id: 'bayB', label: 'Pull away again, stop in bay 2' },
    ],
    check: (def, run, s) => {
      checkBays(def, run, s, ['bayA', 'bayB']);
      stallLimit(run, s, 3, 'Three stalls. A race clutch needs 2000+ rpm and a quick, deliberate release through that tiny bite.');
    },
    tip: (s, _run, input) => (s.engineOn && s.gear === 1 && stopped(s) && input.throttle < 0.2 && input.clutch < 0.7 ? ['Bring the revs to ~2000 before you touch the bite.', 'worried'] : null),
    stars: (s) => Math.max(1, 3 - s.stalls - (s.grinds > 1 ? 1 : 0)),
  },
  {
    id: 'wornClutch',
    title: 'Worn Clutch',
    brief: 'This clutch is cooked: it bites at the very top and slips if you floor it. Feed the gas gently and keep the plate temp out of the red.',
    hill: false,
    startX: 0,
    startHandbrake: false,
    car: { biteStart: 0.95, biteFull: 0.8, biteBand: [0.82, 0.93], clutchMax: 100, clutchHeat: 1.7 },
    bays: [[205, 218]],
    objectives: [
      { id: 'start', label: 'Start the engine' },
      { id: 'second', label: 'Shift into 2nd' },
      { id: 'speed', label: 'Reach 45 km/h' },
      { id: 'bayA', label: 'Stop in the bay' },
    ],
    check: (def, run, s) => {
      const d = run.done;
      if (d.start && s.gear === 2 && s.v > 2) d.second = true;
      if (d.second && kmh(s) >= 45) d.speed = true;
      if (d.speed) checkBays(def, run, s, ['bayA']);
      else if (s.x > def.bays![0][1] + 6) run.failed = 'Ran out of road before 45 km/h.';
      heatLimit(run, s);
    },
    tip: (s, _run, input) =>
      s.engineOn && s.gear > 0 && engagement(input.clutch, s.car) > 0.95 && s.slip > 25 && input.throttle > 0.5 ? ['Revs flaring but no speed? It is slipping. Less gas.', 'worried'] : null,
    hud: (s) => [{ label: 'PLATES', text: `${Math.round(s.heat * 100)}%`, frac: s.heat, color: s.heat > 0.7 ? RED : s.heat > 0.4 ? GOLD : GREEN }],
  },
  {
    id: 'moneyShift',
    title: 'Kill the Engine',
    brief: 'This engine is scrap anyway. The limiter cuts fuel, so revving can not hurt it. Only the wheels can spin it past redline. Find out how.',
    hill: false,
    startX: 0,
    startHandbrake: false,
    car: { ratios: FIVE_SPEED.slice(0, 5), engineFragile: true },
    winBurst: 'KABOOM!',
    objectives: [
      { id: 'start', label: 'Start the engine' },
      { id: 'limiter', label: 'Bounce off the limiter (safe)' },
      { id: 'speed', label: 'Get above 80 km/h' },
      { id: 'boom', label: 'Drop it into 1st and let the clutch up' },
    ],
    tick: tickBreak,
    check: (_def, run, s) => {
      const d = run.done;
      if (run.arena.n.limiter) d.limiter = true;
      if (kmh(s) >= 80) d.speed = true;
      if (s.engineHealth <= 0) {
        d.boom = true;
        d.limiter = d.speed = true;
      }
      if (s.x > 700) run.failed = 'Out of road and the engine still runs. Get some speed, clutch in, pick 1st, and let it up.';
    },
    hud: (s) => [
      { label: 'ENGINE', text: `${Math.round(s.engineHealth * 100)}%`, frac: s.engineHealth, color: healthColor(s.engineHealth) },
      { label: 'PEAK', text: `${Math.round(s.peakRpm)} rpm`, color: s.peakRpm > 7000 ? RED : undefined },
    ],
    stats: (s, run) => [
      { label: 'PEAK RPM', value: String(Math.round(s.peakRpm)) },
      { label: 'TOP SPEED', value: `${Math.round(run.topSpeed * 3.6)} km/h` },
    ],
    stars: () => 3,
    tip: (s, run) => {
      if (run.done.speed && !run.done.boom && s.gear > 1) return ['Clutch in, slam it into 1st, then let the clutch up.', 'stoked'];
      return null;
    },
  },
  {
    id: 'boxOfNeutrals',
    title: 'Box of Neutrals',
    brief: 'The gearbox is getting replaced anyway. Learn what kills one: grinding gears and shock loads from dumping the clutch.',
    hill: false,
    startX: 0,
    startHandbrake: false,
    car: { ratios: FIVE_SPEED.slice(0, 4), boxFragile: true },
    winBurst: 'CRUNCH!',
    objectives: [
      { id: 'start', label: 'Start the engine' },
      { id: 'grind', label: 'Grind a gear while rolling' },
      { id: 'dump', label: 'Rev it and dump the clutch' },
      { id: 'dead', label: 'Finish the gearbox off' },
    ],
    tick: tickBreak,
    check: (_def, run, s) => {
      const d = run.done;
      const n = run.arena.n;
      if (n.grindMoving) d.grind = true;
      if (n.shock) d.dump = true;
      if (s.boxHealth <= 0) d.dead = d.grind = d.dump = true;
    },
    hud: (s) => [{ label: 'GEARBOX', text: `${Math.round(s.boxHealth * 100)}%`, frac: s.boxHealth, color: healthColor(s.boxHealth) }],
    stats: (s) => [
      { label: 'GRINDS', value: String(s.grinds) },
      { label: 'PEAK RPM', value: String(Math.round(s.peakRpm)) },
    ],
    stars: () => 3,
    tip: (s, run) => (run.done.grind && !run.done.dump && stopped(s) ? ['Stopped? 1st gear, 5000 rpm, then snap your thumb off the clutch.', 'stoked'] : null),
  },
  {
    id: 'ecoRun',
    title: 'Eco Run',
    brief: 'Half a cup of fuel to reach the pumps. Short-shift, coast in gear (fuel cut, free) and never sit in neutral revving.',
    hill: false,
    startX: 0,
    startHandbrake: false,
    car: { ratios: FIVE_SPEED, tank: 42 },
    bays: [[380, 394]],
    bayLabel: 'FUEL',
    objectives: [
      { id: 'start', label: 'Start the engine' },
      { id: 'fourth', label: 'Get into 4th' },
      { id: 'bayA', label: 'Stop at the pumps' },
    ],
    tick: (_def, run, s, _i, dt) => {
      const n = run.arena.n;
      if (s.x > 0.5) n.clock = (n.clock ?? 0) + dt;
    },
    check: (def, run, s) => {
      const d = run.done;
      if (s.gear >= 4 && s.v > 3) d.fourth = true;
      if (d.fourth) checkBays(def, run, s, ['bayA']);
      else if (s.x > def.bays![0][1] + 6) run.failed = 'Rolled past the pumps without using 4th.';
      if (s.fuel <= 0 && !run.won) run.failed = 'Tank dry. High revs burn fuel just fighting internal friction: shift at 2000-2500 rpm.';
      if ((run.arena.n.clock ?? 0) > ECO_TIME) run.failed = 'Too slow. Eco does not mean crawling: get up the gears, then coast.';
    },
    hud: (s, run) => {
      const left = ECO_TIME - (run.arena.n.clock ?? 0);
      return [
        { label: 'FUEL', text: `${Math.round(s.fuel)} mL`, frac: s.fuel / s.car.tank, color: s.fuel / s.car.tank > 0.3 ? GREEN : RED },
        { label: 'TIME', text: `${Math.max(0, Math.ceil(left))}s`, color: left < 10 ? RED : undefined },
      ];
    },
    stats: (s, run) => [
      { label: 'FUEL LEFT', value: `${Math.round(s.fuel)} mL` },
      { label: 'TIME', value: `${(run.arena.n.clock ?? 0).toFixed(0)}s` },
    ],
    stars: (s) => (s.fuel / s.car.tank > 0.4 ? 3 : s.fuel / s.car.tank > 0.15 ? 2 : 1),
    tip: (s, _run, input) => {
      if (s.engineOn && s.gear === 0 && Math.abs(s.v) > 2) return ['Coasting in neutral burns idle fuel. In gear, off the gas, it burns none.', 'worried'];
      if (s.engineOn && rpmOf(s) > 3200 && input.throttle > 0.3) return ['High revs waste fuel. Shift up earlier.', 'worried'];
      return null;
    },
    rpmBand: [1800, 2600],
  },
  {
    id: 'revMatch',
    title: 'Rev-Match Downshifts',
    brief: 'Clutch in, pick the lower gear, blip the gas to the target revs, then let the clutch up. Nail three before the bay.',
    hill: false,
    startX: 0,
    startHandbrake: false,
    car: { ratios: FIVE_SPEED.slice(0, 5) },
    bays: [[560, 575]],
    objectives: [
      { id: 'start', label: 'Start the engine' },
      { id: 'fourth', label: 'Get up to 4th' },
      { id: 'down', label: '3 smooth downshifts' },
      { id: 'bayA', label: 'Stop in the bay' },
    ],
    tick: tickRevMatch,
    check: (def, run, s) => {
      const d = run.done;
      if (s.gear >= 4 && s.v > 3) d.fourth = true;
      if ((run.arena.n.smooth ?? 0) >= 3) d.down = true;
      if (d.down) checkBays(def, run, s, ['bayA']);
      else if (s.x > def.bays![0][0] && stopped(s)) run.failed = `Only ${run.arena.n.smooth ?? 0} smooth downshifts. Watch the TARGET marker on the tacho while the clutch is in.`;
      else if (s.x > def.bays![0][1] + 6) run.failed = 'Out of road.';
    },
    hud: (s, run) => [
      { label: 'SMOOTH', text: `${run.arena.n.smooth ?? 0}/3`, color: GREEN },
      ...(s.gear > 0 && s.v > 3 ? [{ label: 'TARGET', text: `${Math.round(wheelRpm(s) / 100) * 100}`, color: BLUE }] : []),
    ],
    stats: (s, run) => [
      { label: 'SMOOTH', value: String(run.arena.n.smooth ?? 0) },
      { label: 'LURCHES', value: String(run.arena.n.rough ?? 0), bad: (run.arena.n.rough ?? 0) > 0 },
    ],
    stars: (s, run) => Math.max(1, 3 - (run.arena.n.rough ?? 0) - Math.min(1, s.stalls)),
    rpmTarget: (s, input) => (s.gear > 0 && s.v > 3 && engagement(input.clutch, s.car) < 0.1 ? wheelRpm(s) : null),
    tip: (s, run) => (run.done.fourth && !run.done.down && s.gear >= 2 && s.v > 8 && !run.arena.n.smooth ? ['Clutch in, pick a lower gear, blip to the blue TARGET, clutch up.', 'happy'] : null),
  },
  {
    id: 'rushHour',
    title: 'Rush Hour',
    brief: 'Bumper to bumper. Creep with the queue, stop when they stop, and do not stall or kiss their bumper.',
    hill: false,
    startX: 0,
    startHandbrake: false,
    lead: true,
    finishX: JUNCTION,
    winBurst: 'THROUGH!',
    objectives: [
      { id: 'start', label: 'Start the engine' },
      { id: 'creep', label: 'Creep with the queue' },
      { id: 'junction', label: `Reach the junction (${JUNCTION} m)` },
    ],
    tick: tickTraffic,
    check: checkTraffic,
    hud: (s, run) => {
      const gap = run.arena.lead!.x - s.x - CAR_LEN;
      return [
        { label: 'GAP', text: `${gap.toFixed(1)} m`, color: gap < 1.5 ? RED : gap < 4 ? GOLD : GREEN },
        { label: 'STALLS', text: `${s.stalls}/3`, color: s.stalls ? RED : undefined },
      ];
    },
    tip: (s, run) => (run.arena.lead!.braking && s.v > 1 && run.arena.lead!.x - s.x - CAR_LEN < 4 ? ['Brake lights! Clutch down and brake.', 'worried'] : null),
  },
  {
    id: 'towing',
    title: 'Boat Trailer',
    brief: 'A tonne and a half of boat on the hitch, on a ramp. It needs more revs and more bite before the handbrake comes off.',
    hill: true,
    grade: 0.12,
    startX: 0,
    crestX: 46,
    startHandbrake: true,
    trailer: true,
    car: { mass: 2600 },
    winBurst: 'HAULED!',
    rpmBand: [2000, 2500],
    objectives: [
      { id: 'start', label: 'Start the engine' },
      { id: 'first', label: 'Select 1st gear' },
      { id: 'release', label: 'Drop the handbrake, no rollback' },
      { id: 'crest', label: 'Tow it to the crest' },
    ],
    check: (def, run, s, input) => {
      hillCheck(def, run, s, input, 1.6, 'The boat rolled back into the car behind. Get 2,000-2,500 rpm and a firm bite BEFORE the handbrake.');
      heatLimit(run, s);
    },
    hud: (s) => [{ label: 'PLATES', text: `${Math.round(s.heat * 100)}%`, frac: s.heat, color: s.heat > 0.7 ? RED : s.heat > 0.4 ? GOLD : GREEN }],
  },
  {
    id: 'blackIce',
    title: 'Black Ice',
    brief: 'Almost no grip. Too much torque and the wheels just spin you into the ditch. Feather it, or pull away in 2nd.',
    hill: false,
    startX: 0,
    startHandbrake: false,
    ice: true,
    car: { grip: 1400 },
    bays: [[110, 126]],
    objectives: [
      { id: 'start', label: 'Start the engine' },
      { id: 'roll', label: 'Pull away without spinning out' },
      { id: 'speed', label: 'Reach 25 km/h' },
      { id: 'bayA', label: 'Stop in the bay' },
    ],
    check: (def, run, s) => {
      const d = run.done;
      if (d.start && s.x > def.startX + 6) d.roll = true;
      if (d.roll && kmh(s) >= 25) d.speed = true;
      if (d.speed) checkBays(def, run, s, ['bayA']);
      else if (s.x > def.bays![0][1] + 6) run.failed = 'Slid past the bay. On ice, brake way earlier and gently.';
      if (s.spinRun > 2.5) run.failed = 'Wheels spun too long and the back end stepped out into the ditch. Less gas, higher gear, gentler clutch.';
    },
    hud: (s) => [
      { label: 'GRIP', text: s.spinning ? 'SPINNING' : 'OK', color: s.spinning ? RED : GREEN },
      { label: 'SPIN', text: `${s.spinTime.toFixed(1)}s`, frac: Math.min(1, s.spinRun / 2.5), color: s.spinRun > 1.2 ? RED : GOLD },
    ],
    stats: (s) => [
      { label: 'WHEELSPIN', value: `${s.spinTime.toFixed(1)}s`, bad: s.spinTime > 1 },
      { label: 'STALLS', value: String(s.stalls), bad: s.stalls > 0 },
    ],
    stars: (s) => Math.max(1, 3 - (s.spinTime > 1 ? 1 : 0) - (s.spinTime > 3 ? 1 : 0) - Math.min(1, s.stalls)),
  },
];
