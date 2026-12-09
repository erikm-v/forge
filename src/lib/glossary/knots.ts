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
];
