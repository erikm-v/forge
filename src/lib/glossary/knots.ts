import type { GlossaryEntry } from '../glossary';

const KN = 'knots-camping';

/** Extra glossary entries for the knots minigames (tools, parts, gauges seen on screen). */
export const knotsGlossary: GlossaryEntry[] = [
  // bowline game
  { key: 'kn-hole', term: 'Hole', domain: KN, names: ['hole', 'the hole'], def: 'The small loop you make first. The rope end goes up through it, then back down.' },
  { key: 'kn-tree', term: 'Tree', domain: KN, names: [], def: 'The standing part of the rope. The rabbit goes round the back of it.' },
  { key: 'kn-loop', term: 'Loop (eye)', domain: KN, names: ['loop', 'the loop', 'eye'], def: 'The ring left at the end of a bowline. It stays the same size and will not tighten.' },
  { key: 'kn-post', term: 'Post and ring', domain: KN, names: ['post'], def: 'The fixed post that the standing part is tied to. It stands in for whatever the rope is anchored to.' },
  { key: 'kn-grab', term: 'Grab point', domain: KN, names: [], def: 'The glowing spot to drag. Pull it up over the rope to start the hole.' },
  { key: 'kn-rope', term: 'Rope', domain: KN, names: [], def: 'The rope you are tying with. Drag the loose end, the rest of the rope follows.' },
  { key: 'kn-loop-size', term: 'Loop size', domain: KN, names: ['loop size'], def: 'How big the finished loop will be. Pulling more tail through makes it smaller. Stay in the green band.' },
  { key: 'kn-tightness', term: 'Tightness', domain: KN, names: ['tightness'], def: 'How firmly the knot is set. Pull the tail, then the loop, until the bar is full.' },
  { key: 'kn-carabiner', term: 'Carabiner', domain: KN, names: ['carabiner', 'carabiners'], def: 'A metal clip with a spring gate that you hook onto a rope loop.' },
  // hitch game
  { key: 'kn-tarp', term: 'Tarp', domain: KN, names: [], def: 'A waterproof sheet strung up as a roof. Its corner is tied to the pole by the ridgeline.' },
  { key: 'kn-grommet', term: 'Grommet', domain: KN, names: ['grommet', 'grommets'], def: 'A reinforced metal eyelet in a tarp corner that a rope ties through.' },
  { key: 'kn-tent', term: 'Tent', domain: KN, names: ['tent'], def: 'The shelter the guy line holds up. A taut line keeps the fabric flat and rain running off.' },
  { key: 'kn-guy-point', term: 'Guy-out point', domain: KN, names: ['guy-out point'], def: 'The reinforced loop on the tent where the guy line attaches.' },
  { key: 'kn-wrap', term: 'Wrap', domain: KN, names: ['wrap', 'wraps'], def: 'One full turn of rope around the pole or stake.' },
  { key: 'kn-cross', term: 'Cross (the X)', domain: KN, names: ['cross', 'the x'], def: 'Where the rope crosses over the standing part, making an X. The end tucks under it.' },
  { key: 'kn-tuck', term: 'Tuck', domain: KN, names: ['tuck'], def: 'Slide the rope end under the turns so it locks the knot in place.' },
  { key: 'kn-snug', term: 'Snug', domain: KN, names: ['snug'], def: 'Pull the ends apart so the turns bite down and the knot holds its shape.' },
  { key: 'kn-tension', term: 'Line tension', domain: KN, names: ['tension', 'tensions'], def: 'How tight the guy line is. Too slack sags, too tight can pull the stake out or strain the tent.' },
  // storm & water game
  { key: 'flash-to-bang', term: 'Flash-to-bang', domain: KN, names: ["flash-to-bang", "flash to bang"], def: 'Seconds from the lightning flash to its thunder. Sound covers about 1 km every 3 s (1 mile every 5 s). 30 s or less: the storm is close.' },
  { key: 'storm-forest', term: 'Dense forest', domain: KN, names: ["dense forest"], def: 'Low ground under many trees of similar height. Not safe, but far safer than open or high ground. Spread out.' },
  { key: 'storm-meadow', term: 'Open meadow', domain: KN, names: ["meadow"], def: 'Open ground where you are the tallest thing. Keep moving to the trees.' },
  { key: 'storm-tree', term: 'Lone tree', domain: KN, names: ["lone tree"], def: 'A single tall tree draws strikes, and current jumps from it to anyone nearby. Stay well away.' },
  { key: 'storm-ridge', term: 'Ridge', domain: KN, names: ["ridge", "ridges"], def: 'High, exposed ground. Get down off ridges as soon as you hear thunder.' },
  { key: 'storm-summit', term: 'Summit', domain: KN, names: ["summit", "summits", "peak"], def: 'The highest point around: the worst place to be in a thunderstorm.' },
  { key: 'storm-water', term: 'Water', domain: KN, names: ["shoreline"], def: 'Open water and shorelines are very dangerous in lightning. Get out and move inland.' },
  { key: 'storm-overhang', term: 'Rock overhang', domain: KN, names: ["overhang", "overhangs"], def: 'Shallow caves and overhangs are not shelter: current can arc across the opening through you.' },
  { key: 'storm-car', term: 'Hard-topped car', domain: KN, names: ["hard-topped car"], def: 'A hard-topped vehicle with windows up is real lightning shelter. Convertibles and tents are not.' },
  { key: 'storm-basin', term: 'Low basin', domain: KN, names: ["low basin", "basin"], def: 'The lowest ground nearby. With no shelter, spread out here and crouch on a pad as a last resort.' },
  { key: 'storm-boulders', term: 'Boulder field', domain: KN, names: ["boulders", "boulder field"], def: 'Gaps under big rocks act like overhangs. Do not shelter in them.' },
  { key: 'storm-beach', term: 'Beach', domain: KN, names: ["beach"], def: 'Open shore next to water: exposed and dangerous. Head inland to the trees.' },
  { key: 'rolling-boil', term: 'Rolling boil', domain: KN, names: ["rolling boil"], def: 'Big bubbles that keep breaking even when stirred. Hold it 1 minute, or 3 minutes above 2,000 m (6,500 ft).' },
  { key: 'gear-cottonTee', term: 'Cotton tee', domain: KN, names: ["cotton"], def: 'Cotton soaks up sweat and rain, dries slowly and pulls heat away. Leave it at home in the cold.' },
  { key: 'gear-synthBase', term: 'Synthetic base layer', domain: KN, names: ["base layer", "wicking"], def: 'A thin polyester layer next to skin. It moves sweat away and dries fast.' },
  { key: 'gear-merino', term: 'Merino base layer', domain: KN, names: ["merino"], def: 'A wool base layer. Wicks sweat and stays warm even when damp.' },
  { key: 'gear-cottonHoodie', term: 'Cotton hoodie', domain: KN, names: ["hoodie"], def: 'Warm when dry, useless when wet. A poor insulating layer outdoors.' },
  { key: 'gear-fleece', term: 'Fleece', domain: KN, names: ["fleece"], def: 'A synthetic insulating mid layer. Breathes and keeps some warmth when damp.' },
  { key: 'gear-puffy', term: 'Down puffy', domain: KN, names: ["puffy", "down jacket"], def: 'Very warm for its weight, but down goes flat when wet. Keep it under a shell in rain.' },
  { key: 'gear-shell', term: 'Rain shell', domain: KN, names: ["shell", "rain shell"], def: 'The waterproof, windproof outer layer. Blocks rain and wind so your insulation works.' },
  { key: 'gear-beanie', term: 'Beanie', domain: KN, names: ["beanie"], def: 'A warm hat. Cheap, light insulation for your head.' },
  { key: 'gear-gloves', term: 'Gloves', domain: KN, names: ["gloves"], def: 'Keep your hands working. Cold hands fumble zips, stoves and knots.' },
];
