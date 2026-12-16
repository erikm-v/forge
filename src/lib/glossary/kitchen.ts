import type { GlossaryEntry } from '../glossary';

const KT = 'kitchen';

/** Glossary entries for the Kitchen Basics module (terms used in lessons, quizzes and games). */
export const kitchenGlossary: GlossaryEntry[] = [
  // knife skills
  { key: 'kt-claw-grip', term: 'Claw grip', domain: KT, names: ['claw grip'], def: 'Holding food with fingertips curled under so your knuckles guide the side of the blade.' },
  { key: 'kt-honing', term: 'Honing', domain: KT, names: ['honing', 'hone', 'honing steel'], def: 'Running the blade along a steel rod to push a bent edge back into line. It removes little or no metal.' },
  { key: 'kt-sharpening', term: 'Sharpening', domain: KT, names: ['sharpening', 'sharpen'], def: 'Grinding metal off the blade on a stone or sharpener to create a brand new edge.' },
  { key: 'kt-dice', term: 'Dice', domain: KT, names: ['dice', 'diced', 'dicing'], def: 'Cutting food into even cubes so every piece cooks at the same rate.' },
  { key: 'kt-mince', term: 'Mince', domain: KT, names: ['mince', 'minced'], def: 'Chopping food into very tiny pieces, like garlic or herbs.' },
  { key: 'kt-julienne', term: 'Julienne', domain: KT, names: ['julienne'], def: 'Cutting food into thin matchstick strips, about 1/8 inch thick.' },
  { key: 'kt-chiffonade', term: 'Chiffonade', domain: KT, names: ['chiffonade'], def: 'Stacking and rolling leafy herbs, then slicing across into thin ribbons.' },
  // food safety
  { key: 'kt-danger-zone', term: 'Danger zone', domain: KT, names: ['danger zone'], def: '40°F to 140°F (5–60°C), the range where bacteria multiply fastest.' },
  { key: 'kt-two-hour', term: '2-hour rule', domain: KT, names: ['2-hour rule', '2 hours'], def: 'Perishable food should not sit at room temperature longer than 2 hours, or 1 hour above 90°F (32°C).' },
  { key: 'kt-cross-contamination', term: 'Cross-contamination', domain: KT, names: ['cross-contamination'], def: 'Spreading germs from raw food, hands or tools onto food that will not be cooked.' },
  { key: 'kt-thermometer', term: 'Food thermometer', domain: KT, names: ['thermometer'], def: 'A probe that reads the internal temperature of food. The only reliable way to know meat is safe.' },
  // heat
  { key: 'kt-ice-bath', term: 'Ice bath', domain: KT, names: ['ice bath'], def: 'A bowl of ice water that stops food cooking fast, like boiled eggs.' },
  { key: 'kt-preheat', term: 'Preheat', domain: KT, names: ['preheat', 'preheat the pan'], def: 'Heating the pan or oven before food goes in so it browns instead of steaming.' },
  { key: 'kt-smoke-point', term: 'Smoke point', domain: KT, names: ['smoke point'], def: 'The temperature where a fat starts to smoke and break down. Past it, oil gets closer to catching fire.' },
  { key: 'kt-carryover', term: 'Carryover cooking', domain: KT, names: ['carryover'], def: 'Food keeps cooking from its own heat after it leaves the pan.' },
  // seasoning
  { key: 'kt-acid', term: 'Acid', domain: KT, names: ['acid', 'acids'], def: 'Sour ingredients like lemon juice or vinegar that brighten a flat-tasting dish.' },
  // fires & cleanup
  { key: 'kt-grease-fire', term: 'Grease fire', domain: KT, names: ['grease fire'], def: 'Burning oil or fat. Turn off the heat and smother it with a lid. Never use water.' },
  { key: 'kt-pass', term: 'PASS', domain: KT, names: ['pass'], def: 'How to use an extinguisher: Pull the pin, Aim at the base, Squeeze the handle, Sweep side to side.' },
  { key: 'kt-cast-iron', term: 'Cast iron', domain: KT, names: ['cast iron'], def: 'A heavy iron pan protected by baked-on oil called seasoning. Dry it well and oil it to stop rust.' },
];
