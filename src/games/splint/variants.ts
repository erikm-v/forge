import type { VariantMeta } from '../variants';

export type Limb = 'forearm' | 'leg' | 'ankle' | 'collar';
export type Env = 'heatEx' | 'stroke' | 'strokePacks' | 'hypo';

/** Game-specific knobs. Every field optional: undefined = base game behaviour. */
export type SplintVariant = VariantMeta & {
  /** brief-card bullets (1-2 short lines stating the twist) */
  bullets?: string[];
  /** Part A injury (base forearm). null = skip Part A */
  limb?: Limb | null;
  /** Part B environment (base heat exhaustion). null = skip Part B */
  env?: Env | null;
  /** open fracture: bone through the skin */
  open?: boolean;
  /** the limb swells inside the splint after a while: recheck and loosen */
  swelling?: boolean;
  /** mistakes allowed before the run fails (undefined = unlimited) */
  maxMistakes?: number;
  /** result-card note on a win */
  winNote?: string;
};

export const splintVariants: SplintVariant[] = [
  {
    id: 'lower-leg',
    title: 'Trail Fall',
    blurb: 'Broken shin, miles from the car. Lock the knee and ankle.',
    tag: 'Leg',
    difficulty: 2,
    bullets: ['The splint must lock the knee AND the ankle', 'Call 911, check the toes before and after'],
    limb: 'leg',
    env: null,
    winNote: 'Joint above, joint below. A short splint just makes a hinge.',
  },
  {
    id: 'ankle-sprain',
    title: 'Rolled Ankle',
    blurb: 'Classic sprain. Rest, Ice, Compression, Elevation, done right.',
    tag: 'RICE',
    difficulty: 1,
    bullets: ['Ice wrapped in cloth, 20 minutes max', 'Wrap from the toes toward the heart, then elevate'],
    limb: 'ankle',
    env: null,
    winNote: 'Ice in a cloth, 20 on then off. Snug wrap, foot above the heart.',
  },
  {
    id: 'collarbone',
    title: 'Bike Crash',
    blurb: 'Broken collarbone. Sling it, bind it, check the fingers.',
    tag: 'Sling',
    difficulty: 1,
    bullets: ['Sling with the wrist a little higher than the elbow', 'A wide band holds the arm to the chest'],
    limb: 'collar',
    env: null,
    winNote: 'Collarbone: sling and swathe. Never try to realign it.',
  },
  {
    id: 'open-fracture',
    title: 'Bone Through Skin',
    blurb: 'Open fracture. Cover it, call 911, splint around it.',
    tag: 'Open break',
    difficulty: 3,
    bullets: ['Never push the bone back in', 'Sterile dressing first, then splint without tying over it'],
    limb: 'forearm',
    env: null,
    open: true,
    winNote: 'Open fracture: cover, call 911, splint as found, never push it back.',
  },
  {
    id: 'swelling',
    title: 'Swelling Arm',
    blurb: 'Splint looked perfect. Then the arm kept swelling.',
    tag: 'Recheck',
    difficulty: 3,
    bullets: ['Injuries swell for hours', 'Recheck fingers often and loosen ties that cut in'],
    limb: 'forearm',
    env: null,
    swelling: true,
    winNote: 'Recheck every 15 minutes or so. Swelling turns a good splint into a tourniquet.',
  },
  {
    id: 'worksite-heat',
    title: 'Heat Exhaustion',
    blurb: 'Laborer dizzy, sweaty, nauseous at 3 pm. Cool him down.',
    tag: 'Heat',
    difficulty: 1,
    bullets: ['Shade, gear off, lie down', 'Sips of cool water or a sports drink'],
    limb: null,
    env: 'heatEx',
    winNote: 'Heat exhaustion: shade, loosen, lie down, sip. Worse or confused? Call 911.',
  },
  {
    id: 'marathon-heatstroke',
    title: 'Finish-Line Collapse',
    blurb: 'Runner hot and confused. Call 911 and cool him fast.',
    tag: 'Heatstroke',
    difficulty: 2,
    bullets: ['Confused + hot = heatstroke: call 911', 'Cold-water immersion is the fastest cooling'],
    limb: null,
    env: 'stroke',
    winNote: 'Cool first, fast. Cold water immersion beats everything else.',
  },
  {
    id: 'roof-heatstroke',
    title: 'Roofer Down',
    blurb: 'No tub on a roof. Ice packs, water and a fan.',
    tag: 'No tub',
    difficulty: 3,
    bullets: ['Ice packs on the neck, armpits and groin', 'Wet the skin AND fan it: evaporation cools'],
    limb: null,
    env: 'strokePacks',
    winNote: 'No tub? Wet + fan + ice packs to neck, armpits, groin.',
  },
  {
    id: 'hypothermia',
    title: 'Soaked Hiker',
    blurb: 'Rain, wind, shivering and slurring. Rewarm him gently.',
    tag: 'Cold',
    difficulty: 2,
    bullets: ['Shelter, strip wet clothes, insulate from the ground', 'Warm the core. Never rub the limbs, no alcohol'],
    limb: null,
    env: 'hypo',
    winNote: 'Wet out, dry in, off the ground, core first, gently.',
  },
];
