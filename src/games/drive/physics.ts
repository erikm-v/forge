/** 0 = neutral, 1..n forward gears (n = car.ratios.length - 1). */
export type Gear = number;

export type DriveInputs = {
  /** 0 = pedal up (engaged), 1 = pedal floored (disengaged) */
  clutch: number;
  throttle: number;
  brake: number;
  handbrake: boolean;
};

export type DriveEvent =
  | 'stall'
  | 'started'
  | 'startFail'
  | 'grind'
  | 'shift'
  | 'limiter'
  | 'crank'
  | 'bog'
  | 'spin'
  | 'skid'
  | 'empty'
  | 'boom'
  | 'boxDead'
  | 'shock';

/**
 * Everything that makes one car feel different from another. `DEFAULT_CAR`
 * is the learner hatchback used by the lesson missions; arcade variants
 * override a few fields.
 */
export type CarSpec = {
  mass: number;
  /** index 0 unused (neutral) */
  ratios: number[];
  final: number;
  torqueMul: number;
  clutchMax: number;
  clutchK: number;
  biteStart: number;
  biteFull: number;
  biteBand: [number, number];
  /** clutch heat multiplier */
  clutchHeat: number;
  /** max tractive force at the driven wheels (N); Infinity = never spins */
  grip: number;
  /** fuel in mL; Infinity = no gauge */
  tank: number;
  /** engine dies from mechanical over-rev */
  engineFragile: boolean;
  /** gearbox dies from grinds and shock loads */
  boxFragile: boolean;
};

export const DEFAULT_CAR: CarSpec = {
  mass: 1150,
  ratios: [0, 3.5, 2.05],
  final: 4.1,
  torqueMul: 1,
  clutchMax: 320,
  clutchK: 55,
  biteStart: 0.62,
  biteFull: 0.18,
  biteBand: [0.42, 0.58],
  clutchHeat: 1,
  grip: Infinity,
  tank: Infinity,
  engineFragile: false,
  boxFragile: false,
};

export const FIVE_SPEED = [0, 3.5, 2.05, 1.38, 1.03, 0.82];

export type DriveState = {
  t: number;
  engineOn: boolean;
  crankTime: number;
  crankInGear: boolean;
  omega: number;
  v: number;
  x: number;
  gear: Gear;
  heat: number;
  peakHeat: number;
  stalls: number;
  grinds: number;
  slip: number;
  clutchTorque: number;
  accel: number;
  shudder: number;
  wheelAngle: number;
  limiterTimer: number;
  events: DriveEvent[];
  car: CarSpec;
  fuel: number;
  engineHealth: number;
  boxHealth: number;
  spinning: boolean;
  spinTime: number;
  spinRun: number;
  peakRpm: number;
};

export type Road = {
  /** physical grade (rise/run) at position x */
  grade: (x: number) => number;
  /** physical height in metres at position x */
  height: (x: number) => number;
};

const TO_RPM = 60 / (2 * Math.PI);
export const IDLE_RPM = 850;
export const STALL_RPM = 380;
export const LIMIT_RPM = 6500;
export const REDLINE_RPM = 6000;
const IDLE = IDLE_RPM / TO_RPM;
const STALL = STALL_RPM / TO_RPM;
const LIMIT = LIMIT_RPM / TO_RPM;
const STARTER_FREE = 320 / TO_RPM;
const CATCH = 200 / TO_RPM;

const JE = 0.22;
export const WHEEL_R = 0.3;
const G = 9.81;
const SUBSTEPS = 10;

/** Pedal travel where the plates start to touch / fully clamp. */
export const BITE_START = 0.62;
export const BITE_FULL = 0.18;
/** The band a learner should hunt for: roughly 5 to 70 Nm of capacity. */
export const BITE_BAND: [number, number] = [0.42, 0.58];

export function rpmOf(s: DriveState) {
  return s.omega * TO_RPM;
}

export function kmh(s: DriveState) {
  return s.v * 3.6;
}

export function engagement(pedal: number, car: CarSpec = DEFAULT_CAR) {
  if (pedal >= car.biteStart) return 0;
  if (pedal <= car.biteFull) return 1;
  const t = (car.biteStart - pedal) / (car.biteStart - car.biteFull);
  return t * t * (3 - 2 * t);
}

function maxTorque(rpm: number) {
  const k = (rpm - 3800) / 3200;
  return 105 + 45 * Math.max(0, 1 - k * k);
}

function friction(omega: number) {
  return 7 + 0.028 * Math.abs(omega);
}

/** Overall drive ratio (engine rad/s per wheel rad/s) of the current gear; 0 when neutral or the box is gone. */
export function ratioOf(s: DriveState, gear = s.gear) {
  if (gear <= 0 || s.boxHealth <= 0) return 0;
  return (s.car.ratios[gear] ?? 0) * s.car.final;
}

/** Engine rpm the wheels would demand in `gear` at the current road speed. */
export function wheelRpm(s: DriveState, gear = s.gear) {
  return (s.v / WHEEL_R) * ratioOf(s, gear) * TO_RPM;
}

export function gearCount(s: DriveState) {
  return s.car.ratios.length - 1;
}

export function createDrive(startX = 0, spec?: Partial<CarSpec>): DriveState {
  const car = { ...DEFAULT_CAR, ...spec };
  return {
    t: 0,
    engineOn: false,
    crankTime: 0,
    crankInGear: false,
    omega: 0,
    v: 0,
    x: startX,
    gear: 0,
    heat: 0,
    peakHeat: 0,
    stalls: 0,
    grinds: 0,
    slip: 0,
    clutchTorque: 0,
    accel: 0,
    shudder: 0,
    wheelAngle: 0,
    limiterTimer: 0,
    events: [],
    car,
    fuel: car.tank,
    engineHealth: 1,
    boxHealth: 1,
    spinning: false,
    spinTime: 0,
    spinRun: 0,
    peakRpm: 0,
  };
}

export function pressStart(s: DriveState, inputs: DriveInputs) {
  if (s.crankTime > 0) return;
  if (s.engineOn) {
    s.engineOn = false;
    return;
  }
  s.crankTime = 0.9;
  s.crankInGear = ratioOf(s) > 0 && engagement(inputs.clutch, s.car) > 0.15;
  s.events.push('crank');
}

export function shift(s: DriveState, inputs: DriveInputs, gear: Gear) {
  if (gear === s.gear) return;
  if (inputs.clutch < 0.8) {
    s.grinds += 1;
    s.events.push('grind');
    if (s.car.boxFragile && s.boxHealth > 0) {
      // synchro teeth hate meeting at different speeds; worse the faster you go
      s.boxHealth -= 0.04 + Math.min(0.2, Math.abs(s.v) * 0.012);
      if (s.boxHealth <= 0) {
        s.boxHealth = 0;
        s.events.push('boxDead');
      }
    }
    return;
  }
  s.gear = gear;
  s.events.push('shift');
}

export function stepDrive(s: DriveState, inputs: DriveInputs, road: Road, dt: number) {
  const h = dt / SUBSTEPS;
  const car = s.car;
  const MASS = car.mass;
  const ROLL = 0.013 * MASS * G;
  const e = engagement(inputs.clutch, car);
  const cap = car.clutchMax * Math.pow(e, 1.6);
  const ratio = ratioOf(s);
  let brakeCap = inputs.brake * 11000 + (inputs.handbrake ? 7000 : 0);
  const grippy = car.grip === Infinity;
  if (!grippy && brakeCap > car.grip * 1.6) {
    brakeCap = car.grip * 1.6 * 0.8;
    if (Math.abs(s.v) > 1 && !s.events.includes('skid')) s.events.push('skid');
  }

  let accelSum = 0;
  let slipPower = 0;
  let shockWork = 0;
  let fuelUsed = 0;
  let limiterHit = false;
  let spinNow = false;

  for (let i = 0; i < SUBSTEPS; i++) {
    const rpm = s.omega * TO_RPM;

    // Engine torque
    let combustion = 0;
    if (s.engineOn) {
      const idleCtl = Math.max(0, Math.min(42, 9.5 + 1.8 * (IDLE - s.omega)));
      let throttleT = inputs.throttle * maxTorque(rpm) * car.torqueMul;
      if (s.omega > LIMIT) {
        throttleT = 0;
        limiterHit = true;
      }
      combustion = throttleT + idleCtl;
      if (car.tank !== Infinity) {
        // fuel ~ indicated work (internal friction grows with revs, so revving wastes it); closed throttle = fuel cut
        fuelUsed += ((combustion * s.omega * h) / 1000) * 0.095 + (combustion > 0.5 ? 0.02 * h : 0);
      }
    }
    let starter = 0;
    if (s.crankTime > 0) {
      starter = Math.max(0, 55 * (1 - s.omega / STARTER_FREE));
    }

    // Clutch (viscous-capped friction coupling)
    const wheelOmega = ratio > 0 ? (s.v / WHEEL_R) * ratio : 0;
    let tc = 0;
    if (ratio > 0 && cap > 0) {
      const slip = s.omega - wheelOmega;
      const want = car.clutchK * slip;
      if (grippy) {
        tc = Math.max(-cap, Math.min(cap, want));
        slipPower += Math.abs(tc * slip) * h;
      } else {
        // the tyres act as a second, weaker clutch
        const tyre = ((car.grip * WHEEL_R) / ratio) * (s.spinning ? 0.8 : 1);
        const lim = Math.min(cap, tyre);
        tc = Math.max(-lim, Math.min(lim, want));
        if (tyre < cap) {
          if (Math.abs(want) >= tyre) s.spinning = true;
          else if (s.spinning && Math.abs(want) < tyre * 0.98) s.spinning = false;
        } else {
          s.spinning = false;
          slipPower += Math.abs(tc * slip) * h;
        }
        spinNow = spinNow || s.spinning;
      }
      if (car.boxFragile && Math.abs(tc) > 210) shockWork += (Math.abs(tc) - 210) * h;
      s.slip = slip;
    } else {
      s.spinning = false;
      s.slip = 0;
    }
    s.clutchTorque = tc;

    // Engine integration
    const engineNet = combustion + starter - friction(s.omega) - tc;
    s.omega = Math.max(0, s.omega + (engineNet / JE) * h);

    // Vehicle forces
    const grade = road.grade(s.x);
    const sinT = grade / Math.sqrt(1 + grade * grade);
    const fClutch = ratio > 0 ? (tc * ratio) / WHEEL_R : 0;
    const fGrav = MASS * G * sinT;
    const fAero = 0.38 * s.v * Math.abs(s.v);
    const fDrive = fClutch - fGrav - fAero;

    let a: number;
    if (Math.abs(s.v) < 0.03) {
      const hold = brakeCap + ROLL;
      if (Math.abs(fDrive) <= hold) {
        s.v = 0;
        a = 0;
      } else {
        a = (fDrive - Math.sign(fDrive) * hold) / MASS;
      }
    } else {
      const resist = (brakeCap + ROLL) * Math.sign(s.v);
      a = (fDrive - resist) / MASS;
      const nv = s.v + a * h;
      if (Math.sign(nv) !== Math.sign(s.v) && Math.abs(fDrive) <= brakeCap + ROLL) {
        s.v = 0;
        a = 0;
      }
    }
    if (s.v !== 0 || a !== 0) s.v += a * h;
    s.x += s.v * h;
    s.wheelAngle += (s.spinning && ratio > 0 ? s.omega / ratio : s.v / WHEEL_R) * h;
    accelSum += a;
  }

  s.t += dt;
  s.accel += (accelSum / SUBSTEPS - s.accel) * Math.min(1, dt * 8);

  // Clutch heat
  s.heat = Math.max(0, Math.min(1, s.heat + (slipPower * car.clutchHeat) / 90000 - 0.035 * dt));

  // Wheelspin bookkeeping
  if (spinNow) {
    if (s.spinRun === 0) s.events.push('spin');
    s.spinRun += dt;
    s.spinTime += dt;
  } else {
    s.spinRun = 0;
  }

  // Fuel
  if (car.tank !== Infinity && s.fuel > 0) {
    s.fuel = Math.max(0, s.fuel - fuelUsed);
    if (s.fuel <= 0 && s.engineOn) {
      s.engineOn = false;
      s.events.push('empty');
    }
  }

  // Mechanical abuse (only cars marked fragile)
  const rpmNow = s.omega * TO_RPM;
  s.peakRpm = Math.max(s.peakRpm, rpmNow);
  if (car.engineFragile && s.engineHealth > 0 && rpmNow > 7000) {
    // mechanical over-rev: the limiter cuts fuel, it can't stop the wheels spinning the engine
    const k = (rpmNow - 7000) / 1000;
    s.engineHealth -= k * k * 0.9 * dt + (rpmNow > 9000 ? 1 : 0);
    if (s.engineHealth <= 0) {
      s.engineHealth = 0;
      s.engineOn = false;
      s.shudder = 1;
      s.events.push('boom');
    }
  }
  if (s.boxHealth > 0 && shockWork > 0) {
    s.boxHealth -= shockWork * 0.0055;
    if (shockWork > 0.4) s.events.push('shock');
    if (s.boxHealth <= 0) {
      s.boxHealth = 0;
      s.events.push('boxDead');
    }
  }

  s.peakHeat = Math.max(s.peakHeat, s.heat);

  // Starter / ignition
  if (s.crankTime > 0) {
    s.crankTime -= dt;
    if (s.crankInGear) s.shudder = Math.max(s.shudder, 0.6);
    if (s.crankTime <= 0) {
      s.crankTime = 0;
      if (s.crankInGear) {
        s.events.push('startFail');
      } else if (s.omega >= CATCH && s.fuel > 0 && s.engineHealth > 0) {
        s.engineOn = true;
        s.omega = Math.max(s.omega, 1100 / TO_RPM);
        s.events.push('started');
      } else {
        s.events.push('startFail');
      }
    }
  }

  // Stall
  if (s.engineOn && s.omega < STALL) {
    s.engineOn = false;
    s.stalls += 1;
    s.shudder = 1;
    s.events.push('stall');
  }

  // Lugging: engine near stall while clutch loaded
  if (s.engineOn && s.omega < 560 / TO_RPM && e > 0.2) {
    s.shudder = Math.max(s.shudder, 0.45);
  }

  if (limiterHit) {
    s.limiterTimer -= dt;
    if (s.limiterTimer <= 0) {
      s.events.push('limiter');
      s.limiterTimer = 1.5;
    }
  }

  s.shudder = Math.max(0, s.shudder - dt * 1.6);
}
