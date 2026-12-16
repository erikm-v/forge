import type { GlossaryEntry } from '../glossary';

const NV = 'navigation';

/** Glossary entries for the Map & Compass module (terms used in lessons, quizzes and games). */
export const navigationGlossary: GlossaryEntry[] = [
  // maps
  { key: 'nv-scale', term: 'Map scale', domain: NV, names: ['scale', 'map scale', 'scale bar'], def: 'The ratio between map and ground distance. At 1:25,000, 1 cm on the map is 250 m on the ground.' },
  { key: 'nv-legend', term: 'Legend', domain: NV, names: ['legend'], def: 'The key on a map that explains its symbols and colors.' },
  { key: 'nv-topo', term: 'Topographic map', domain: NV, names: ['topo map', 'topographic map', 'topo maps'], def: 'A map that shows the shape and height of the land using contour lines.' },
  { key: 'nv-contour', term: 'Contour line', domain: NV, names: ['contour lines', 'contour line', 'contours'], def: 'A line joining points of equal height. Close lines mean steep ground; wide lines mean gentle ground.' },
  { key: 'nv-contour-interval', term: 'Contour interval', domain: NV, names: ['contour interval'], def: 'The height difference between neighboring contour lines, printed in the map margin.' },
  { key: 'nv-ridge', term: 'Ridge', domain: NV, names: ['ridge', 'ridge line'], def: 'A long raised strip of high ground. Contour Vs point downhill across it.' },
  // compass
  { key: 'nv-bezel', term: 'Bezel', domain: NV, names: ['bezel'], def: 'The rotating ring on a compass marked 0 to 360 degrees. Turn it to set a bearing.' },
  { key: 'nv-travel-arrow', term: 'Direction-of-travel arrow', domain: NV, names: ['direction-of-travel arrow', 'travel arrow'], def: 'The arrow on the baseplate that points the way you will walk.' },
  { key: 'nv-orienting-arrow', term: 'Orienting arrow', domain: NV, names: ['orienting arrow', 'shed'], def: 'The outlined arrow inside the bezel. Put the red needle inside it: red in the shed.' },
  { key: 'nv-orienting-lines', term: 'Orienting lines', domain: NV, names: ['orienting lines'], def: 'Parallel lines in the compass housing that you line up with north-south lines on the map.' },
  { key: 'nv-index-line', term: 'Index line', domain: NV, names: ['index line'], def: 'The mark at the top of the bezel where you read your bearing.' },
  { key: 'nv-bearing', term: 'Bearing', domain: NV, names: ['bearing', 'bearings'], def: 'A direction measured in degrees clockwise from north. East is 90, south 180, west 270.' },
  { key: 'nv-back-bearing', term: 'Back bearing', domain: NV, names: ['back bearing'], def: 'The reverse of a bearing. Add or subtract 180 degrees to head back the way you came.' },
  { key: 'nv-declination', term: 'Declination', domain: NV, names: ['declination'], def: 'The angle between true north on the map and magnetic north on the needle. It varies by place and year.' },
  // route finding
  { key: 'nv-handrail', term: 'Handrail', domain: NV, names: ['handrail', 'handrails'], def: 'A long feature like a stream, trail or ridge that you follow toward your goal.' },
  { key: 'nv-catching-feature', term: 'Catching feature', domain: NV, names: ['catching feature', 'catches'], def: 'A feature just past your goal that tells you that you have gone too far.' },
  // natural navigation
  { key: 'nv-shadow-stick', term: 'Shadow stick', domain: NV, names: ['shadow stick', 'shadow-stick'], def: 'An upright stick whose shadow tip moves west to east, giving you an east-west line.' },
  { key: 'nv-polaris', term: 'Polaris (North Star)', domain: NV, names: ['polaris', 'north star'], def: 'A star sitting almost over true north. Find it from the Big Dipper pointer stars.' },
  // lost
  { key: 'nv-stop', term: 'STOP', domain: NV, names: ['stop method', 'stop rule'], def: 'What to do when lost: Stop, Think, Observe, Plan.' },
  { key: 'nv-trip-plan', term: 'Trip plan', domain: NV, names: ['trip plan'], def: 'Your route, group and return time, left with someone who will call for help if you are late.' },
];
