import { createDrive, kmh, pressStart, rpmOf, shift, stepDrive, type DriveInputs } from '../src/games/drive/physics';
import { missions, roadFor } from '../src/games/drive/missions';

const dt = 1 / 60;

function run(
  name: string,
  hill: boolean,
  script: (t: number, inp: DriveInputs, s: ReturnType<typeof createDrive>) => void,
  seconds: number,
  verbose = false
) {
  const road = roadFor(hill ? missions.hill : missions.pullaway);
  const s = createDrive(0);
  const inp: DriveInputs = { clutch: 1, throttle: 0, brake: 0, handbrake: hill };
  let started = false;
  let minX = 0;
  const events: string[] = [];
  for (let i = 0; i < seconds * 60; i++) {
    const t = i * dt;
    if (!started && t > 0.1) {
      pressStart(s, inp);
      started = true;
    }
    script(t, inp, s);
    stepDrive(s, inp, road, dt);
    minX = Math.min(minX, s.x);
    if (s.events.length) {
      events.push(`${t.toFixed(2)}:${s.events.join(',')}`);
      s.events = [];
    }
    if (verbose && i % 30 === 0) {
      console.log(`${t.toFixed(1)} rpm=${rpmOf(s).toFixed(0)} v=${kmh(s).toFixed(1)} x=${s.x.toFixed(2)} g=${s.gear} c=${inp.clutch.toFixed(2)} thr=${inp.throttle.toFixed(2)} heat=${s.heat.toFixed(2)}`);
    }
  }
  console.log(
    `${name.padEnd(34)} stalls=${s.stalls} x=${s.x.toFixed(1)} v=${kmh(s).toFixed(1)}kmh rpm=${rpmOf(s).toFixed(0)} rollback=${(-minX).toFixed(2)} heat=${s.peakHeat.toFixed(2)} | ${events.join(' ')}`
  );
}

const ease = (t: number, from: number, rate: number, floor: number) => Math.max(floor, 1 - (t - from) * rate);

run('flat: slow idle launch (0.25/s)', false, (t, inp, s) => {
  if (t > 1.5 && s.gear === 0) shift(s, inp, 1);
  if (t > 2) inp.clutch = ease(t, 2, 0.25, 0);
}, 10);

run('flat: medium idle launch (0.5/s)', false, (t, inp, s) => {
  if (t > 1.5 && s.gear === 0) shift(s, inp, 1);
  if (t > 2) inp.clutch = ease(t, 2, 0.5, 0);
}, 8);

run('flat: dump at idle', false, (t, inp, s) => {
  if (t > 1.5 && s.gear === 0) shift(s, inp, 1);
  if (t > 2) inp.clutch = 0;
}, 4);

run('flat: dump at 3000rpm', false, (t, inp, s) => {
  if (t > 1.5 && s.gear === 0) shift(s, inp, 1);
  if (t > 1.6 && t < 2.6) inp.throttle = 0.5;
  if (t > 2.6) { inp.clutch = 0; inp.throttle = 0.3; }
}, 5);

run('flat: brake to stop, no clutch', false, (t, inp, s) => {
  if (t > 1.5 && s.gear === 0) shift(s, inp, 1);
  if (t > 2 && t < 6) { inp.clutch = ease(t, 2, 0.5, 0); inp.throttle = 0.25; }
  if (t > 6) { inp.throttle = 0; inp.brake = 1; }
}, 9);

run('flat: brake to stop, clutch in', false, (t, inp, s) => {
  if (t > 1.5 && s.gear === 0) shift(s, inp, 1);
  if (t > 2 && t < 6) { inp.clutch = ease(t, 2, 0.5, 0); inp.throttle = 0.25; }
  if (t > 6) { inp.throttle = 0; inp.brake = 1; inp.clutch = 1; }
}, 9);

run('flat: crank in gear, clutch up', false, (t, inp, s) => {
  if (t < 0.05) { shift(s, inp, 1); inp.clutch = 0; }
}, 2);

run('flat: shift without clutch', false, (t, inp, s) => {
  if (t > 1.5 && s.gear === 0) { inp.clutch = 0; shift(s, inp, 1); }
}, 2);

run('flat: 1st -> 2nd to 30kmh', false, (t, inp, s) => {
  if (t > 1.5 && s.gear === 0) shift(s, inp, 1);
  if (t > 2 && t < 7) { inp.throttle = 0.35; inp.clutch = ease(t, 2, 0.6, 0); }
  if (t > 7 && t < 7.6) { inp.throttle = 0; inp.clutch = 1; if (t > 7.3) shift(s, inp, 2); }
  if (t > 7.6) { inp.clutch = ease(t, 7.6, 1.2, 0); inp.throttle = 0.55; }
}, 14);

run('flat: redline in neutral', false, (t, inp) => {
  if (t > 1.5) inp.throttle = 1;
}, 4);

run('hill: idle only, release hb', true, (t, inp, s) => {
  if (t > 1.5 && s.gear === 0) shift(s, inp, 1);
  if (t > 2) inp.clutch = ease(t, 2, 0.3, 0.3);
  if (t > 4) inp.handbrake = false;
}, 7);

run('hill: release hb before bite', true, (t, inp, s) => {
  if (t > 1.5 && s.gear === 0) shift(s, inp, 1);
  if (t > 2) inp.handbrake = false;
}, 4);

run('hill: proper start', true, (t, inp, s) => {
  if (t > 1.5 && s.gear === 0) shift(s, inp, 1);
  if (t > 2) inp.throttle = 0.35;
  if (t > 2.5) inp.clutch = ease(t, 2.5, 0.35, 0.5);
  if (t > 4.5) inp.handbrake = false;
  if (t > 4.5) inp.clutch = Math.max(0, 0.5 - (t - 4.5) * 0.2);
}, 14, true);
