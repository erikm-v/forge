import type { DriveMission } from '../../modules/types';
import type { VariantMeta } from '../variants';

/** Arcade variants for driving. `id` is the mission id in missions.ts. */
export type DriveVariant = VariantMeta & { id: DriveMission };

export const driveVariants: DriveVariant[] = [
  { id: 'rushHour', title: 'Rush Hour', blurb: 'Creep bumper to bumper. No stalls, no dents.', tag: 'TRAFFIC', difficulty: 1 },
  { id: 'moneyShift', title: 'Kill the Engine', blurb: 'The limiter saves you from your foot. Not from 1st at 80.', tag: 'BLOW IT', difficulty: 1 },
  { id: 'boxOfNeutrals', title: 'Box of Neutrals', blurb: 'Grind, dump and shock-load a gearbox to death.', tag: 'WRECK IT', difficulty: 1 },
  { id: 'raceClutch', title: 'Race Clutch', blurb: 'A hair-wide bite that grabs like a trap.', tag: 'GRABBY', difficulty: 2 },
  { id: 'wornClutch', title: 'Worn Clutch', blurb: 'Bites at the top, slips if you floor it.', tag: 'SLIPPING', difficulty: 2 },
  { id: 'towing', title: 'Boat Trailer', blurb: 'Hill start with a tonne and a half on the hitch.', tag: 'TOWING', difficulty: 2 },
  { id: 'ecoRun', title: 'Eco Run', blurb: 'Reach the pumps on a splash of fuel.', tag: 'HYPERMILE', difficulty: 2 },
  { id: 'dragRace', title: 'Drag Race', blurb: 'Start tree, perfect launch, perfect shifts. Beat Dazza.', tag: 'RACE', difficulty: 3 },
  { id: 'revMatch', title: 'Rev-Match Downshifts', blurb: 'Blip to the target revs for silky downshifts.', tag: 'BLIP', difficulty: 3 },
  { id: 'blackIce', title: 'Black Ice', blurb: 'No grip. Spin the wheels and you are in the ditch.', tag: 'ICE', difficulty: 3 },
];
