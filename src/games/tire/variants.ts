import type { VariantMeta } from '../variants';

/** Game-specific knobs. Every field optional: undefined = base game behaviour. */
export type TireVariant = VariantMeta & {
  /** brief bullets (1-2 short lines stating the twist) */
  brief?: string[];
  /** lug count on hub + wheels; even counts use a criss-cross torque order */
  lugs?: 4 | 5 | 6;
  /** torque window [greenFrom, greenTo, redAt] on the 0..1.15 gauge */
  torqueBand?: [number, number, number];
  /** rusted lugs: spray each nut, wait for it to soak, then crack (more swing) */
  seized?: boolean;
  /** crack needs this many times the base swing */
  crackMult?: number;
  /** wrench pops off if turned faster than this (rad/s) */
  slipSpeed?: number;
  /** one locking nut: fit the key adapter before the wrench grips it */
  lockNut?: boolean;
  /** parked on a hill (downhill = front): chock both rear wheels on the downhill side */
  slope?: boolean;
  /** soft gravel: jack sinks unless a board goes under it */
  gravel?: boolean;
  /** dark: only what's inside the torch beam can be touched */
  night?: boolean;
  /** time attack in seconds; each mistake costs 5 s */
  timeLimit?: number;
  /** full turns to spin a lug off / thread one on */
  lugTurns?: number;
  /** temporary spare: inflate it to 60 psi with the foot pump before mounting */
  donut?: boolean;
  /** rain streaks overlay */
  rain?: boolean;
  /** first nut you start goes on crooked and binds: back it out, restart */
  crossThread?: boolean;
};

export const tireVariants: TireVariant[] = [
  {
    id: 'hill',
    title: 'Parked on a Hill',
    blurb: 'Nose pointing downhill. Two chocks, right side or it rolls.',
    tag: 'Hill',
    difficulty: 1,
    slope: true,
    brief: ['Nose points downhill.', 'Chock both rear wheels on their downhill side.'],
  },
  {
    id: 'locking-nut',
    title: 'Locking Wheel Nut',
    blurb: 'One lug has a lock. Find the key adapter or the wrench just spins.',
    tag: 'Lock',
    difficulty: 1,
    lockNut: true,
    brief: ['One nut is a lock.', 'Drag the key onto it before the wrench, every time.'],
  },
  {
    id: 'six-lug',
    title: 'Six-Lug Pickup',
    blurb: 'Truck hub, criss-cross torque order and a tighter spec.',
    tag: '6-Lug',
    difficulty: 2,
    lugs: 6,
    torqueBand: [0.84, 0.94, 1.0],
    brief: ['Six lugs: torque criss-cross, opposite nut next.', 'Narrower green band on the gauge.'],
  },
  {
    id: 'seized',
    title: 'Seized Lugs',
    blurb: 'Rusted solid. Spray, let it soak, then lean on it slow.',
    tag: 'Rusty',
    difficulty: 2,
    seized: true,
    crackMult: 1.6,
    slipSpeed: 9,
    brief: ['Spray each rusty nut and let it soak.', 'Long slow pulls: yank it and the wrench slips.'],
  },
  {
    id: 'gravel',
    title: 'Soft Shoulder',
    blurb: 'Gravel verge. Jack straight on it and it sinks.',
    tag: 'Gravel',
    difficulty: 2,
    gravel: true,
    brief: ['Soft gravel swallows a jack.', 'Board down first, jack on the board.'],
  },
  {
    id: 'donut',
    title: 'Donut Spare',
    blurb: 'Tiny space-saver, 4 lugs. Pump it to 60 psi before it goes on.',
    tag: 'Donut',
    difficulty: 2,
    donut: true,
    lugs: 4,
    brief: ['Space-saver spare sits at low pressure.', 'Pump it to 60 psi. Max 80 km/h after.'],
  },
  {
    id: 'rain',
    title: 'Downpour',
    blurb: 'Wet wrench. Turn too fast and it slips off.',
    tag: 'Rain',
    difficulty: 2,
    rain: true,
    slipSpeed: 6.5,
    brief: ['Everything is slick.', 'Turn the wrench steady. Glowing red = about to slip.'],
  },
  {
    id: 'cross-thread',
    title: 'Cross-Threaded',
    blurb: 'A nut binds halfway. Force it and you strip the stud.',
    tag: 'Threads',
    difficulty: 2,
    crossThread: true,
    brief: ['One nut will go on crooked and bind.', 'Back it out and start it straight. Never force it.'],
  },
  {
    id: 'night',
    title: 'Midnight Flat',
    blurb: 'Pitch dark. Aim the torch or you cannot touch a thing.',
    tag: 'Night',
    difficulty: 3,
    night: true,
    brief: ['Only what the torch lights can be touched.', 'Drag the torch knob to aim the beam.'],
  },
  {
    id: 'pit-stop',
    title: 'Pit Stop',
    blurb: 'Full change against the clock. Mistakes cost 5 seconds.',
    tag: 'Timed',
    difficulty: 3,
    timeLimit: 110,
    lugTurns: 1,
    brief: ['110 seconds on the clock. One turn per lug.', 'Every mistake costs 5 seconds.'],
  },
];
