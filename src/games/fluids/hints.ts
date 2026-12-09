import type { Pt } from '../shared/scene';
import { ITEM, LATCH, POP_F, capPos, dipHandle, hot, leverHandle, neckOpen, problem, rodTip, type FluidId, type ItemId, type World, hoodY } from './sim';

const FLUIDS_ALL: FluidId[] = ['oil', 'coolant', 'brake', 'washer'];

export type Hint = { title: string; hint: string; at?: Pt };

const TITLE: Record<FluidId, string> = { oil: 'Oil', coolant: 'Coolant', brake: 'Brake fluid', washer: 'Washer' };

/** One short line telling the player the next real-world step. */
export function hintFor(w: World): Hint {
  if (w.stage === 'hood') {
    if (!w.released) return { title: 'Pop the hood', hint: 'Pull the release lever inside', at: leverHandle(w.lever) };
    if (!w.latchFree) return { title: 'Pop the hood', hint: 'Slide the safety latch right', at: { x: LATCH.x + w.latch * 24, y: LATCH.y } };
    if (w.hood < 1) return { title: 'Lift the hood', hint: 'Drag the hood edge up', at: w.hood <= POP_F + 0.01 ? { x: 270, y: hoodY(w.hood) } : undefined };
    return { title: 'Prop it', hint: 'Swing the rod up into the slot', at: rodTip(w.rod) };
  }
  if (w.stage === 'close' || w.stage === 'won') {
    if (w.latched) return { title: 'All checked', hint: '' };
    if (w.rodSeated || w.rod < -0.05) return { title: 'Close up', hint: 'Lay the prop rod back down', at: rodTip(w.rod) };
    return { title: 'Close up', hint: 'Lower the hood, let it drop', at: { x: 270, y: hoodY(w.hood) } };
  }

  // holding something: say how to use it
  const H = w.held;
  if (H?.k === 'dip') {
    if (w.dip.mode === 'in') return { title: 'Oil', hint: w.dip.seated ? 'Pull it out to read it' : 'Push it all the way in' };
    return { title: 'Oil', hint: w.dip.clean < 1 ? 'Wipe it across the rag' : 'Dip it back into the tube', at: w.dip.clean < 1 ? undefined : w.L.tube };
  }
  if (H?.k === 'cap') return { title: TITLE[H.f], hint: w.caps[H.f].open > 0 && w.caps[H.f].open < 1 ? 'Keep circling' : 'Circle around the cap' };
  if (H?.k === 'scrub') return { title: TITLE[H.f], hint: 'Rub the grime off the tank' };
  if (H?.k === 'item') return itemHint(w, H.id);

  // free hands: the next job (coolant last, it may be hot)
  for (const f of ['oil', 'brake', 'washer', 'coolant'] as FluidId[]) {
    if (w.done[f]) continue;
    const othersDone = FLUIDS_ALL.every((g) => g === f || w.done[g]);
    if (f === 'coolant' && hot(w) && !othersDone && w.caps.coolant.on) continue;
    if (f === 'oil' && w.temp > w.K.drainAbove && !othersDone && w.dip.mode === 'in' && w.dip.seated) continue;
    return fluidHint(w, f);
  }
  if (FLUIDS_ALL.every((f) => w.done[f])) return { title: 'All four checked', hint: 'Nice work' };
  return { title: 'Engine hot', hint: 'Let it cool, watch the gauge', at: { x: 336, y: 479 } };
}

function capJob(w: World, f: FluidId): Hint | null {
  const c = w.caps[f];
  if (f === 'washer') return c.open > 0 ? { title: TITLE[f], hint: 'Flip the washer cap shut', at: c.pos } : null;
  if (w.funnelOn === f) return { title: TITLE[f], hint: 'Lift the funnel out', at: capPos(w.L, f) };
  if (!c.on) return { title: TITLE[f], hint: 'Cap back on the neck', at: c.pos };
  if (c.open > 0) return { title: TITLE[f], hint: 'Circle right to tighten', at: c.pos };
  return null;
}

function fluidHint(w: World, f: FluidId): Hint {
  const t = TITLE[f];
  const pr = problem(w);
  if (f === 'oil') {
    const r = w.reading;
    const dp = w.dip;
    const fresh = !!r && r.kind === 'valid' && !w.oilChanged;
    if (fresh && r!.level > 1) {
      if (dp.mode === 'in') return { title: t, hint: 'Pull the dipstick out', at: dipHandle(w) };
      if (w.items.pump) return { title: t, hint: 'Pump some out via the tube', at: w.items.pump.pos };
    }
    if (fresh && r!.level < 0) {
      if (dp.mode !== 'in' || dp.s > 1.5) return { title: t, hint: dp.mode === 'in' ? 'Push the dipstick fully in' : 'Put the dipstick back in', at: dp.mode === 'in' ? dipHandle(w) : undefined };
      const c = w.caps.oil;
      if (c.on) return { title: t, hint: 'Unscrew the oil cap (left)', at: c.pos };
      if (w.funnelOn !== 'oil') return { title: t, hint: 'Set the funnel in the neck', at: w.items.funnel?.pos };
      return { title: t, hint: 'Pour a little oil in', at: w.items.oil?.pos };
    }
    if (fresh && r!.level >= 0 && r!.level <= 1) {
      if (pr === 'oil' && w.tagged !== 'oil') return { title: t, hint: 'Milky! Tag the oil cap', at: w.items.tag?.pos };
      if (dp.mode !== 'in') return { title: t, hint: 'Put the dipstick back in', at: dp.pos };
      if (dp.s > 1.5) return { title: t, hint: 'Push the dipstick fully in', at: dipHandle(w) };
      return capJob(w, 'oil') ?? { title: t, hint: 'Oil looks good' };
    }
    // need a clean reading
    const cj = !w.caps.oil.on || w.caps.oil.open > 0 || w.funnelOn === 'oil' ? capJob(w, 'oil') : null;
    if (w.oilChanged && cj && w.items.oil && !r) return cj;
    if (dp.mode === 'in') {
      if (dp.seated && dp.insertedClean) return { title: t, hint: 'Pull it again and read it', at: dipHandle(w) };
      if (!dp.seated) return { title: t, hint: 'Push the dipstick fully in', at: dipHandle(w) };
      return { title: t, hint: w.oilChanged ? 'Recheck: pull the dipstick' : 'Pull the yellow dipstick out', at: dipHandle(w) };
    }
    if (dp.clean < 1) return { title: t, hint: 'Wipe the dipstick on the rag', at: { x: w.L.rag.x + w.L.rag.w / 2, y: w.L.rag.y + 17 } };
    return { title: t, hint: 'Dip it back in, all the way', at: w.L.tube };
  }
  if (f === 'washer') {
    const c = w.caps.washer;
    if (w.level.washer < 0.8) {
      if (!neckOpen(w, 'washer')) return { title: t, hint: 'Flip the blue cap open', at: c.pos };
      return { title: t, hint: 'Pour washer fluid in', at: w.items.washer?.pos };
    }
    return capJob(w, 'washer') ?? { title: t, hint: 'Washer full' };
  }
  // see-through tanks
  const tank = w.L.tanks[f];
  const mid = { x: tank.x + tank.w / 2, y: tank.y + tank.h / 2 + 6 };
  if (w.revealed[f] < 1) return { title: t, hint: `Rub the ${f} tank clean`, at: mid };
  if (f === 'coolant' && hot(w)) return { title: t, hint: 'Hot! Wait for the gauge', at: { x: 336, y: 479 } };
  if (pr === f && w.tagged !== f) return { title: t, hint: `Tag the ${f} cap`, at: w.items.tag?.pos };
  if (w.level[f] < 0 && !(f === 'brake' && pr === 'brake')) {
    const c = w.caps[f];
    if (c.on && c.open < 1) return { title: t, hint: 'Circle the cap left to open', at: c.pos };
    const id: ItemId = f;
    return { title: t, hint: `Pour ${f} up to the lines`, at: w.items[id]?.pos };
  }
  return capJob(w, f) ?? { title: t, hint: 'Level OK' };
}

function itemHint(w: World, id: ItemId): Hint {
  switch (id) {
    case 'funnel':
      return { title: 'Funnel', hint: 'Drop it in the open oil neck', at: !w.caps.oil.on ? capPos(w.L, 'oil') : undefined };
    case 'tag':
      return { title: 'Mechanic tag', hint: 'Hang it on the problem cap' };
    case 'pump':
      return { title: 'Oil pump', hint: 'Hose into the dipstick tube', at: w.dip.mode !== 'in' ? w.L.tube : undefined };
    default: {
      const f = ITEM[id].fluid!;
      if (f === 'oil') return { title: 'Oil', hint: 'Pour a little at a time' };
      return { title: TITLE[f], hint: 'Hold it over the open neck' };
    }
  }
}

