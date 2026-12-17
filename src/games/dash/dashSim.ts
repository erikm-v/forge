/**
 * Dash Lights: pure simulation (no React). A driver's-eye cockpit on a two-lane road.
 * Lane coordinate x: 0 = centre of our lane, 1 = centre of the right shoulder,
 * -1 = centre of the oncoming lane. Speeds in mph, distances in feet.
 */
import type { DashVariant, Step } from './variants';

export const VBW = 400;
export const VBH = 640;
export const HORIZON = 118;
export const WIND_Y = 300;

export type Light = 'oil' | 'temp' | 'batt' | 'brake' | 'cel' | 'abs' | 'tpms' | 'airbag' | 'fuel';
/** cluster grid order (3 x 3) */
export const LIGHTS: Light[] = ['oil', 'temp', 'batt', 'brake', 'cel', 'abs', 'tpms', 'airbag', 'fuel'];
export const LIGHT_RED: Record<Light, boolean> = { oil: true, temp: true, batt: true, brake: true, airbag: true, cel: false, abs: false, tpms: false, fuel: false };
export const LIGHT_NAME: Record<Light, string> = {
  oil: 'Oil pressure',
  temp: 'Engine temperature',
  batt: 'Charging system',
  brake: 'Brake warning',
  cel: 'Check engine',
  abs: 'ABS',
  tpms: 'Tire pressure (TPMS)',
  airbag: 'Airbag',
  fuel: 'Low fuel',
};

export type EvKind = 'tpms' | 'cel' | 'abs' | 'fuel' | 'airbag' | 'ambers' | 'oil' | 'temp' | 'brake' | 'celFlash' | 'batt' | 'flat' | 'belt' | 'epb';
type Need = 'carry' | 'stop' | 'either' | 'batt' | 'epb';

type EvDef = {
  lights: Light[];
  need: Need;
  /** seconds from onset until the damage is done (stop events) */
  deadline?: number;
  name: string;
  /** shown after a right call */
  good: string;
  /** consequence of carrying on with a stop-now fault */
  doom?: string;
  /** consequence of running out the deadline */
  late?: string;
  /** what this colour/class means, for the guided hint */
  rule: string;
};

export const EV: Record<EvKind, EvDef> = {
  tpms: { lights: ['tpms'], need: 'carry', name: 'Tire pressure light', good: 'Right: a tire is low. Check pressures at the next gas station.', rule: 'Amber: a tire is low. Check it soon.' },
  cel: { lights: ['cel'], need: 'carry', name: 'Check engine (steady)', good: 'Right: steady amber CEL. Book a diagnostic scan soon.', rule: 'Steady amber: get it scanned soon.' },
  abs: { lights: ['abs'], need: 'carry', name: 'ABS light', good: 'Right: normal brakes still work, ABS does not. Brake gently, book it in.', rule: 'Amber: no anti-lock. Normal brakes work.' },
  fuel: { lights: ['fuel'], need: 'carry', name: 'Low fuel', good: 'Right: fill up at the next station.', rule: 'Amber: fill up soon.' },
  airbag: { lights: ['airbag'], need: 'either', name: 'Airbag light', good: 'Right: car drives fine, but airbags may not fire. Fix it soon.', rule: 'Airbag fault: drivable, fix soon.' },
  ambers: { lights: ['cel', 'fuel'], need: 'carry', name: 'Two amber lights', good: 'Right: two ambers, no reds. Fuel up, book a scan.', rule: 'Ambers only: carry on, book it.' },
  oil: {
    lights: ['oil'],
    need: 'stop',
    deadline: 26,
    name: 'Oil pressure light',
    good: 'Engine saved. No oil pressure means stop, engine off.',
    doom: 'Engine seized. No oil pressure = metal on metal within minutes.',
    late: 'Too slow. The engine seized: red oil light = stop now, engine off.',
    rule: 'Red: stop safely, engine off now.',
  },
  temp: {
    lights: ['temp'],
    need: 'stop',
    name: 'Engine overheating',
    good: 'Engine saved. Let it cool 30+ minutes. Never open a hot radiator cap.',
    doom: 'Kept driving hot: blown head gasket.',
    late: 'Needle hit H. The engine cooked: pull over sooner.',
    rule: 'Red: A/C off, heater full hot, then stop.',
  },
  brake: {
    lights: ['brake'],
    need: 'stop',
    deadline: 36,
    name: 'Brake warning',
    good: 'Stopped safely. Red brake light with the parking brake off = fluid problem. Tow it.',
    doom: 'The pedal sank to the floor: a brake fluid leak.',
    late: 'Kept going too long. The pedal went soft and you ran a light.',
    rule: 'Red: brakes may fail. Stop safely.',
  },
  celFlash: {
    lights: ['cel'],
    need: 'stop',
    deadline: 42,
    name: 'Check engine FLASHING',
    good: 'Right: flashing CEL = severe misfire. Ease off, stop, get it checked.',
    doom: 'Unburnt fuel melted the catalytic converter: a $2,000 repair.',
    late: 'Drove on with a misfire. The catalytic converter overheated.',
    rule: 'Flashing: ease off, pull over now.',
  },
  batt: {
    lights: ['batt'],
    need: 'batt',
    deadline: 38,
    name: 'Charging system light',
    good: 'Right: charging fault. Electrics off, straight to a shop (or stop). It may not restart.',
    doom: 'Battery drained: the car died in a live lane.',
    late: 'The battery went flat and the engine died in the lane.',
    rule: 'Red: cut A/C and heat, head to a shop or stop.',
  },
  flat: {
    lights: ['tpms'],
    need: 'stop',
    deadline: 30,
    name: 'Tire losing air fast',
    good: 'Stopped before the rim hit the road. Now: spare on.',
    doom: 'Drove on the flat: tire shredded, wheel ruined.',
    late: 'Kept rolling on a flat: the tire came apart.',
    rule: 'Pulling and thumping: stop now.',
  },
  belt: {
    lights: ['batt', 'temp'],
    need: 'stop',
    name: 'Battery + temperature',
    good: 'Right: two reds at once = broken drive belt. Stop, engine off.',
    doom: 'Snapped belt: no water pump. The engine overheated.',
    late: 'Water pump stopped with the belt. The engine overheated.',
    rule: 'Two reds: stop now, engine off.',
  },
  epb: {
    lights: ['brake'],
    need: 'epb',
    name: 'Parking brake on',
    good: 'Parking brake off, light out. That was all it was.',
    late: 'Drove with the parking brake on: rear brakes cooked.',
    rule: 'Brake light at pull-away: parking brake?',
  },
};

export type Out = { type: 'sfx'; name: 'tap' | 'clunk' | 'beep' | 'wrong' | 'correct' | 'thud' | 'snap' | 'whoosh' | 'creak'; vol?: number } | { type: 'mistake' | 'fail' | 'good' | 'info'; text: string };

export type Ctl = {
  lights: 0 | 1 | 2;
  high: boolean;
  wipers: 0 | 1 | 2 | 3;
  signal: -1 | 0 | 1;
  hazard: boolean;
  engine: boolean;
  ac: boolean;
  heat: boolean;
  epb: boolean;
  gas: boolean;
  brake: boolean;
};

export type Car = { d: number; warned: boolean };
export type Active = {
  kind: EvKind;
  t: number;
  decided: null | 'carry' | 'stop';
  doom: number;
  eased: boolean;
  easeWarned: boolean;
  nudged: boolean;
  accOk: boolean;
};

export type Sim = {
  t: number;
  speed: number;
  x: number;
  wheelA: number;
  holdingWheel: boolean;
  odo: number;
  ctl: Ctl;
  dark: number;
  darkTarget: number;
  rain: 0 | 1 | 2 | 3;
  fog: number;
  fogTarget: number;
  oncoming: number;
  traffic: boolean;
  limit: number;
  cars: Car[];
  spawnIn: number;
  lead: number;
  blur: number;
  wipe: number;
  temp: number;
  fuel: number;
  psi: number[];
  lit: Record<Light, boolean>;
  flash: boolean;
  step: number;
  wait: number;
  ev: Active | null;
  resolved: EvKind[];
  out: Out[];
  mistakes: number;
  failed: string | null;
  winIn: number;
  won: boolean;
  shake: number;
  // rule timers
  needT: number;
  fogHighT: number;
  hazT: number;
  overT: number;
  inLaneStopT: number;
  centreCd: number;
  blurCd: number;
  rainT: number;
  dryT: number;
  dryTold: boolean;
  highNudged: boolean;
  emptyDarkT: number;
  prevX: number;
  sig: number;
  maxMistakes?: number;
  script: Step[];
};

const blank = (): Record<Light, boolean> => ({ oil: false, temp: false, batt: false, brake: false, cel: false, abs: false, tpms: false, airbag: false, fuel: false });

export const BASE_SCRIPT: Step[] = [
  { wait: 0, env: { dark: 0.72 } },
  { wait: 9, ev: 'tpms' },
  { wait: 5, env: { rain: 2 } },
  { wait: 10, ev: 'cel' },
  { wait: 6, env: { rain: 1 } },
  { wait: 7, ev: 'oil' },
];

export function freshSim(v?: DashVariant): Sim {
  const s: Sim = {
    t: 0,
    speed: v?.traffic ? 12 : (v?.speed ?? 55),
    x: 0,
    wheelA: 0,
    holdingWheel: false,
    odo: 0,
    ctl: { lights: v?.lightsOn ? 2 : 0, high: false, wipers: 0, signal: 0, hazard: false, engine: true, ac: true, heat: false, epb: !!v?.epbStart, gas: false, brake: false },
    dark: v?.dark ?? 0,
    darkTarget: v?.dark ?? 0,
    rain: v?.rain ?? 0,
    fog: v?.fog ?? 0,
    fogTarget: v?.fog ?? 0,
    oncoming: v?.oncoming ?? 0,
    traffic: !!v?.traffic,
    limit: v?.limit ?? 0,
    cars: [],
    spawnIn: 3,
    lead: 60,
    blur: 0,
    wipe: 0,
    temp: 0.5,
    fuel: v?.fuel ?? 0.62,
    psi: [35, 35, 35, 35],
    lit: blank(),
    flash: false,
    step: 0,
    wait: 0,
    ev: null,
    resolved: [],
    out: [],
    mistakes: 0,
    failed: null,
    winIn: -1,
    won: false,
    shake: 0,
    needT: 0,
    fogHighT: 0,
    hazT: 0,
    overT: 0,
    inLaneStopT: 0,
    centreCd: 0,
    blurCd: 0,
    rainT: 0,
    dryT: 0,
    dryTold: false,
    highNudged: false,
    emptyDarkT: 0,
    prevX: 0,
    sig: 0,
    maxMistakes: v?.maxMistakes,
    script: v?.script ?? BASE_SCRIPT,
  };
  if (s.ctl.epb) s.script = [{ wait: 0.6, ev: 'epb' }, ...s.script];
  s.wait = s.script[0]?.wait ?? 0;
  return s;
}

const sfx = (s: Sim, name: Extract<Out, { type: 'sfx' }>['name'], vol = 1) => s.out.push({ type: 'sfx', name, vol });

export function mistake(s: Sim, text: string) {
  if (s.failed || s.won) return;
  s.mistakes++;
  if (s.maxMistakes !== undefined && s.mistakes > s.maxMistakes) {
    fail(s, `${text} One strike and you're out.`);
    return;
  }
  s.out.push({ type: 'mistake', text });
}

export function fail(s: Sim, text: string) {
  if (s.failed || s.won) return;
  s.failed = text;
  s.out.push({ type: 'fail', text });
}

/** true when the car is parked on the shoulder, hazards on, engine off */
export const WIPE_PERIOD = [1.2, 4.6, 1.25, 0.72];
/** 0..1 through the current up-and-back sweep (INT sweeps in 1.1 s, then pauses) */
export function sweepFrac(s: Sim) {
  const per = WIPE_PERIOD[s.ctl.wipers];
  const f = s.wipe % 1;
  return Math.min(1, (f * per) / Math.min(per, 1.1));
}

export const parkedSafe = (s: Sim) => s.x >= 0.72 && s.speed < 0.5 && s.ctl.hazard && !s.ctl.engine;
export const onShoulder = (s: Sim) => s.x >= 0.72;

function stopNeeded(k: EvKind) {
  const n = EV[k].need;
  return n === 'stop';
}

function startEvent(s: Sim, kind: EvKind) {
  s.ev = { kind, t: 0, decided: null, doom: -1, eased: false, easeWarned: false, nudged: false, accOk: false };
  if (kind === 'temp' || kind === 'belt') s.temp = Math.max(s.temp, 0.56);
  if (kind === 'tpms') s.psi = [35, 35, 35, 26];
  if (kind === 'flat') s.psi[3] = Math.min(s.psi[3], 26);
  if (kind === 'fuel' || kind === 'ambers') s.fuel = 0.07;
  if (kind !== 'temp') {
    for (const l of EV[kind].lights) s.lit[l] = true;
    if (kind !== 'belt') sfx(s, 'beep', 0.6);
  }
  if (kind === 'belt') {
    s.lit.batt = true;
    sfx(s, 'snap', 0.7);
  }
}

function resolve(s: Sim, text: string, tone: 'good' | 'info' = 'good') {
  if (!s.ev) return;
  s.resolved.push(s.ev.kind);
  if (s.ev.kind === 'epb') s.lit.brake = false;
  if (s.ev.kind === 'celFlash') s.flash = false;
  s.out.push({ type: tone, text });
  if (tone === 'good') sfx(s, 'correct', 0.7);
  s.ev = null;
  s.wait = s.script[s.step]?.wait ?? 0;
}

/** Player pressed one of the screen buttons. */
export function decide(s: Sim, d: 'carry' | 'stop') {
  const e = s.ev;
  if (!e || e.decided || s.failed) return;
  const def = EV[e.kind];
  sfx(s, 'tap', 0.6);
  if (def.need === 'carry') {
    if (d === 'carry') resolve(s, def.good);
    else {
      mistake(s, 'Amber can wait: a highway shoulder is risky. Check it at your next stop.');
      resolve(s, def.good, 'info');
    }
    return;
  }
  if (def.need === 'either') {
    resolve(s, def.good);
    return;
  }
  if (def.need === 'batt') {
    e.decided = d;
    if (d === 'carry') s.out.push({ type: 'info', text: 'OK, straight to a shop. Cut every power drain: A/C and heat off.' });
    return;
  }
  e.decided = d;
  if (d === 'carry') {
    e.doom = e.kind === 'temp' || e.kind === 'belt' ? 4 : 3.5;
    s.out.push({ type: 'mistake', text: `${def.name}: red means stop!` });
    sfx(s, 'wrong');
  } else s.out.push({ type: 'info', text: 'Signal right, steer onto the shoulder, stop, hazards, engine off.' });
}

export function tickSim(s: Sim, dt: number) {
  if (s.failed || s.won) return;
  s.t += dt;
  const c = s.ctl;

  // ---- script
  if (!s.ev) {
    if (s.step < s.script.length) {
      s.wait -= dt;
      while (!s.ev && s.step < s.script.length && s.wait <= 0) {
        const st = s.script[s.step++];
        if (st.env) {
          if (st.env.dark !== undefined) s.darkTarget = st.env.dark;
          if (st.env.rain !== undefined) s.rain = st.env.rain;
          if (st.env.fog !== undefined) s.fogTarget = st.env.fog;
          if (st.env.oncoming !== undefined) s.oncoming = st.env.oncoming;
          if (st.env.limit !== undefined) s.limit = st.env.limit;
        }
        if (st.ev) startEvent(s, st.ev);
        else s.wait += s.script[s.step]?.wait ?? 0;
      }
    } else if (s.winIn < 0) s.winIn = 1.2;
  }
  if (s.winIn >= 0) {
    s.winIn -= dt;
    if (s.winIn <= 0) {
      s.won = true;
      return;
    }
  }

  s.dark += Math.sign(s.darkTarget - s.dark) * Math.min(Math.abs(s.darkTarget - s.dark), dt * 0.08);
  s.fog += Math.sign(s.fogTarget - s.fog) * Math.min(Math.abs(s.fogTarget - s.fog), dt * 0.15);

  // ---- speed
  const e = s.ev;
  const softPedal = e?.kind === 'brake';
  const decel = softPedal ? 5 : 11;
  if (c.brake) s.speed -= decel * dt;
  else if (!c.engine) s.speed -= 3 * dt;
  else if (s.traffic && s.x < 0.6) {
    const flow = 9 + 9 * Math.sin(s.t * 0.45);
    if (c.gas) s.speed += 5 * dt;
    else s.speed += Math.sign(flow - s.speed) * Math.min(Math.abs(flow - s.speed), 6 * dt);
    s.speed = Math.min(s.speed, 22);
  } else if (c.gas) s.speed = Math.min(75, s.speed + 6 * dt);
  if (c.epb && s.speed > 0) s.speed -= 2.2 * dt;
  s.speed = Math.max(0, s.speed);

  // ---- steering
  if (!s.holdingWheel) s.wheelA -= Math.sign(s.wheelA) * Math.min(Math.abs(s.wheelA), 260 * dt);
  const heavy = e?.kind === 'belt' ? 0.55 : 1;
  const steer = Math.max(-1, Math.min(1, s.wheelA / 120)) * heavy;
  const mob = Math.min(1, s.speed / 30);
  s.prevX = s.x;
  s.x += steer * 0.85 * mob * dt;
  if (e?.kind === 'flat') s.x += 0.07 * Math.min(1, s.speed / 30) * dt;
  s.x = Math.max(-1.45, s.x);
  s.odo += s.speed * 1.4667 * dt;
  s.shake = e?.kind === 'celFlash' || (e?.kind === 'flat' && s.speed > 2) || e?.doom !== undefined && e.doom >= 0 ? 1 : 0;

  // ---- lane rules
  if (s.prevX < 0.5 && s.x >= 0.5 && c.signal !== 1 && !c.hazard) mistake(s, 'Signal right before you move onto the shoulder.');
  if (s.prevX > 0.5 && s.x <= 0.5 && c.signal !== -1) mistake(s, 'Signal left before you merge back into the lane.');
  if (c.signal === 1 && s.x > 0.8 && Math.abs(s.wheelA) < 10) c.signal = 0;
  if (c.signal === -1 && s.x < 0.2 && s.prevX >= 0.2) c.signal = 0;
  s.centreCd = Math.max(0, s.centreCd - dt);
  if (s.x < -0.42) {
    if (s.cars.some((k) => k.d < 450)) fail(s, 'Head-on crash: you drifted over the center line.');
    else if (s.centreCd <= 0) {
      s.centreCd = 5;
      mistake(s, 'Over the center line! Stay in your lane.');
    }
  }
  if (s.x > 1.45) fail(s, 'Off the shoulder and into the ditch. Ease onto the shoulder, then straighten.');
  if (!s.traffic && s.speed < 1.5 && s.x < 0.55) {
    s.inLaneStopT += dt;
    if (s.inLaneStopT > 2.2) fail(s, 'Stopped in a live lane: rear-ended. Always get fully onto the shoulder.');
  } else s.inLaneStopT = 0;
  if (s.traffic && !c.engine && s.x < 0.55) fail(s, 'Engine off in a live lane. Get onto the shoulder first.');

  // ---- conditions: lights
  const need = s.dark > 0.45 || s.rain >= 1 || s.fog > 0.3;
  if (need && c.lights < 2) {
    s.needT += dt;
    if (s.needT > 6) {
      s.needT = -10;
      mistake(
        s,
        c.lights === 1
          ? 'Parking lights are not headlights. Turn to LOW.'
          : s.fog > 0.3
            ? 'Fog: low beams on so others can see you.'
            : s.rain >= 1 && s.dark < 0.45
              ? 'Wipers on = headlights on (the law in many US states).'
              : 'Dusk: headlights on so others can see you.',
      );
    }
  } else s.needT = 0;
  if (s.fog > 0.3 && c.high && c.lights === 2) {
    s.fogHighT += dt;
    if (s.fogHighT > 1.6) {
      s.fogHighT = -6;
      mistake(s, 'High beams bounce off fog into your eyes. Low beams only.');
    }
  } else s.fogHighT = Math.min(0, s.fogHighT + dt);
  if (s.dark > 0.8 && s.fog < 0.3 && s.rain < 2 && c.lights === 2 && !c.high && s.cars.length === 0 && s.speed > 30) {
    s.emptyDarkT += dt;
    if (s.emptyDarkT > 9 && !s.highNudged) {
      s.highNudged = true;
      s.out.push({ type: 'info', text: 'Empty dark road: high beams let you see much farther.' });
    }
  } else s.emptyDarkT = 0;

  // ---- wipers and the windshield
  const before = sweepFrac(s);
  const beforeCycle = Math.floor(s.wipe);
  if (c.wipers > 0) s.wipe += dt / WIPE_PERIOD[c.wipers];
  else if (s.wipe % 1 > 0.0001) s.wipe = Math.min(Math.ceil(s.wipe), s.wipe + dt / 1.2);
  const after = sweepFrac(s);
  if ((before < 0.5 && after >= 0.5) || (Math.floor(s.wipe) !== beforeCycle && before < 0.5)) s.blur *= 0.08;
  s.blur = Math.min(1, s.blur + [0, 0.08, 0.3, 0.8][s.rain] * dt);
  if (s.rain === 0) s.blur = Math.max(0, s.blur - dt * 0.05);
  s.blurCd = Math.max(0, s.blurCd - dt);
  s.rainT = s.rain > 0 ? s.rainT + dt : 0;
  if (s.blur > 0.86 && s.blurCd <= 0 && s.rainT > 4.5) {
    s.blurCd = 7;
    mistake(s, c.wipers === 0 ? 'You cannot see! Wipers on.' : 'Still blurry: wiper speed must match the rain.');
  }
  if (s.rain === 0 && c.wipers > 0) {
    s.dryT += dt;
    if (s.dryT > 5 && !s.dryTold) {
      s.dryTold = true;
      s.out.push({ type: 'info', text: 'Rain stopped: wipers off. Dry wiping wears the blades.' });
    }
  } else s.dryT = 0;

  // ---- speed for conditions
  if (s.limit > 0 && s.speed > s.limit + 3) {
    s.overT += dt;
    if (s.overT > 6) {
      s.overT = -6;
      mistake(s, s.fog > 0.3 ? `Too fast for fog. Slow to ${s.limit} so you can stop in what you can see.` : `Too fast for standing water: hydroplane risk. Slow to ${s.limit}.`);
    }
  } else s.overT = Math.min(0, s.overT + dt);

  // ---- hazards misuse
  const stopEv = !!e && (stopNeeded(e.kind) || e.decided === 'stop');
  if (c.hazard && s.speed > 25 && !stopEv) {
    s.hazT += dt;
    if (s.hazT > 3) {
      s.hazT = -10;
      mistake(s, 'Hazards are for stopped cars. Many states ban them while driving.');
    }
  } else s.hazT = Math.min(0, s.hazT + dt);

  // ---- oncoming traffic
  if (s.oncoming > 0) {
    s.spawnIn -= dt;
    if (s.spawnIn <= 0) {
      s.spawnIn = s.oncoming * (0.75 + ((s.t * 7.31) % 1) * 0.5);
      s.cars.push({ d: 1500, warned: false });
    }
  }
  const close = (s.speed + 50) * 1.4667;
  for (const k of s.cars) {
    k.d -= close * dt;
    if (!k.warned && k.d < 330 && c.high && c.lights === 2) {
      k.warned = true;
      mistake(s, 'You dazzled the oncoming driver. Dip to low beams within 500 ft.');
    }
  }
  s.cars = s.cars.filter((k) => k.d > 12);

  // ---- engine temperature
  const climbing = !!e && (e.kind === 'temp' || e.kind === 'belt');
  if (climbing && c.engine) {
    let r = e!.kind === 'belt' ? 0.019 : 0.0125 * (c.ac ? 1.25 : 1) * (c.heat ? 0.42 : 1);
    if (e!.decided === 'carry') r *= 4;
    s.temp += r * dt;
  } else if (!c.engine) s.temp = Math.max(0.5, s.temp - 0.004 * dt);
  else s.temp += (0.5 - s.temp) * Math.min(1, dt * 0.2);
  if (s.temp >= 0.78) s.lit.temp = true;
  else if (!climbing) s.lit.temp = false;
  if (s.temp >= 1) fail(s, EV[e?.kind === 'belt' ? 'belt' : 'temp'].late!);

  // ---- tire pressure leak
  if (e?.kind === 'flat') s.psi[3] = Math.max(6, s.psi[3] - dt * 2.4);

  // ---- active event
  if (e && !s.failed) {
    e.t += dt;
    const def = EV[e.kind];
    if (e.kind === 'celFlash') s.flash = true;
    if (e.doom >= 0) {
      e.doom -= dt;
      if (e.doom <= 0) fail(s, def.doom!);
    }
    switch (def.need) {
      case 'stop': {
        if (parkedSafe(s)) {
          resolve(s, def.good);
          break;
        }
        if (e.kind === 'celFlash' && !e.eased) {
          if (s.speed <= 45) e.eased = true;
          else if (e.t > 8 && !e.easeWarned) {
            e.easeWarned = true;
            mistake(s, 'Ease off! Load on a misfiring engine overheats the catalytic converter.');
          }
        }
        if (def.deadline && e.t > def.deadline && c.engine) fail(s, def.late!);
        break;
      }
      case 'either':
      case 'carry': {
        if (parkedSafe(s)) {
          if (def.need === 'carry') mistake(s, 'Amber can wait: a highway shoulder is risky. Check it at your next stop.');
          resolve(s, def.good, def.need === 'carry' ? 'info' : 'good');
          break;
        }
        if (e.t > 13 && !e.nudged) {
          e.nudged = true;
          s.out.push({ type: 'info', text: 'Something lit up on the dash. Make a call on the screen.' });
        }
        if (e.t > 22) {
          mistake(s, `Missed the ${def.name.toLowerCase()}. Glance at the dash often.`);
          resolve(s, def.good, 'info');
        }
        break;
      }
      case 'batt': {
        if (parkedSafe(s)) {
          resolve(s, 'Stopped safely with a charging fault. Call for help: it may not restart.');
          break;
        }
        if (e.decided === 'carry') {
          if (!c.ac && !c.heat) {
            resolve(s, def.good);
            break;
          }
          if (e.t > 14 && e.doom < 0) {
            e.doom = 2.5;
            s.out.push({ type: 'mistake', text: 'A/C and heater fan are draining the battery!' });
          }
        }
        if (def.deadline && e.t > def.deadline && c.engine) fail(s, def.late!);
        break;
      }
      case 'epb': {
        if (!c.epb) {
          resolve(s, def.good);
          break;
        }
        if (s.speed > 4) {
          if (!e.nudged && e.t > 5) {
            e.nudged = true;
            mistake(s, 'Red brake light while pulling away: the parking brake is still on.');
          }
          if (e.t > 18) fail(s, def.late!);
        }
        break;
      }
    }
  }
}

/* ---------------------------------------------------------------- controls */

export function toggleLights(s: Sim) {
  const c = s.ctl;
  c.lights = ((c.lights + 1) % 3) as Ctl['lights'];
  if (c.lights !== 2) c.high = false;
  sfx(s, 'clunk', 0.5);
}

export function toggleHigh(s: Sim) {
  const c = s.ctl;
  if (c.lights !== 2) {
    s.out.push({ type: 'info', text: 'Turn the headlight knob to LOW first.' });
    return;
  }
  c.high = !c.high;
  sfx(s, 'tap', 0.6);
}

export function setWipers(s: Sim, w: Ctl['wipers']) {
  if (s.ctl.wipers === w) return;
  s.ctl.wipers = w;
  sfx(s, 'tap', 0.5);
}

export function setSignal(s: Sim, d: -1 | 0 | 1) {
  if (s.ctl.signal === d) return;
  s.ctl.signal = d;
  sfx(s, 'tap', 0.5);
}

export function toggleHazard(s: Sim) {
  s.ctl.hazard = !s.ctl.hazard;
  sfx(s, 'clunk', 0.6);
}

export function toggleAc(s: Sim) {
  s.ctl.ac = !s.ctl.ac;
  sfx(s, 'tap', 0.5);
}

export function toggleHeat(s: Sim) {
  s.ctl.heat = !s.ctl.heat;
  sfx(s, 'tap', 0.5);
  if (s.ctl.heat && s.ev && (s.ev.kind === 'temp' || s.ev.kind === 'belt') && s.temp > 0.6) s.out.push({ type: 'good', text: 'Heater full hot: it pulls heat out of the engine.' });
}

export function toggleEpb(s: Sim) {
  const c = s.ctl;
  if (!c.epb && s.speed > 5) {
    mistake(s, 'Never set the parking brake at speed: the rear wheels can lock.');
    return;
  }
  c.epb = !c.epb;
  sfx(s, 'clunk', 0.6);
}

export function pressIgnition(s: Sim) {
  const c = s.ctl;
  if (c.engine) {
    if (s.speed > 6) {
      mistake(s, 'Never switch off while moving: steering and brake assist go heavy.');
      return;
    }
    c.engine = false;
    c.gas = false;
    sfx(s, 'clunk', 0.8);
    return;
  }
  if (s.ev && stopNeeded(s.ev.kind)) {
    s.out.push({ type: 'info', text: 'Leave it off. This fault needs a mechanic.' });
    return;
  }
  c.engine = true;
  sfx(s, 'whoosh', 0.5);
}

/** clamp a wheel angle (degrees) */
export function setWheel(s: Sim, a: number) {
  s.wheelA = Math.max(-135, Math.min(135, a));
}

/** Guided hint line for the bar above the scene. */
export function hintFor(s: Sim, guides: boolean): { title: string; hint: string; tone: 'normal' | 'warn' | 'good' } {
  const e = s.ev;
  const c = s.ctl;
  if (e && (e.decided === 'stop' || (stopNeeded(e.kind) && onShoulder(s)))) {
    if (!onShoulder(s)) return { title: 'Pull over', hint: c.signal !== 1 ? 'Signal right (stalk up), then steer' : 'Steer right onto the shoulder', tone: 'warn' };
    if (s.speed > 0.5) return { title: 'Pull over', hint: 'Straighten up and brake to a stop', tone: 'warn' };
    if (!c.hazard) return { title: 'Stopped', hint: 'Hazards on so traffic sees you', tone: 'warn' };
    if (c.engine) return { title: 'Stopped', hint: 'Engine off: press START/STOP', tone: 'warn' };
  }
  if (e && e.kind === 'temp' && !s.lit.temp) return guides ? { title: 'Watch the gauges', hint: 'The temperature needle is climbing', tone: 'warn' } : { title: 'Drive', hint: 'Eyes on the road, glance at the gauges', tone: 'normal' };
  if (e && !e.decided && e.kind !== 'epb') {
    const def = EV[e.kind];
    const red = def.lights.some((l) => LIGHT_RED[l]);
    if (guides || e.t > 7) return { title: guides ? def.name : red ? 'Red warning!' : 'Amber warning', hint: guides ? def.rule : 'Make the call on the screen', tone: red ? 'warn' : 'normal' };
    return { title: 'Warning light', hint: 'Something lit up. Make the call on the screen', tone: red ? 'warn' : 'normal' };
  }
  if (e?.kind === 'batt' && e.decided === 'carry') return { title: 'To the shop', hint: 'Cut power drains: A/C and heat off', tone: 'warn' };
  if (e?.kind === 'epb' && guides) return { title: 'Brake light on', hint: 'Is the parking brake still set?', tone: 'warn' };
  if (guides) {
    if ((s.dark > 0.45 || s.rain >= 1 || s.fog > 0.3) && c.lights < 2) return { title: s.rain ? 'Rain' : s.fog > 0.3 ? 'Fog' : 'Getting dark', hint: 'Headlight knob (left) to LOW', tone: 'normal' };
    if (s.rain > c.wipers) return { title: 'Rain', hint: 'Wiper stalk (right): match the rain', tone: 'normal' };
  }
  if (s.cars.length && c.high) return { title: 'Oncoming car', hint: 'Dip the high beams', tone: 'warn' };
  return { title: 'Drive', hint: 'Eyes on the road, glance at the dash', tone: 'normal' };
}
