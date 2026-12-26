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
  // natural navigation (sky game)
  { key: 'nv-pointer-stars', term: 'Pointer stars', domain: NV, names: ['pointer stars', 'pointers', 'dubhe', 'merak'], def: 'Dubhe and Merak, the two Big Dipper bowl stars opposite the handle. Go about 5 times their gap to reach Polaris.' },
  { key: 'nv-big-dipper', term: 'Big Dipper', domain: NV, names: ['big dipper', 'dipper'], def: 'Seven bright stars shaped like a pan with a handle. Part of Ursa Major; it circles Polaris all night.' },
  { key: 'nv-cassiopeia', term: 'Cassiopeia', domain: NV, names: ['cassiopeia'], def: 'A W (or M) of five stars on the opposite side of Polaris from the Big Dipper, about the same distance away.' },
  { key: 'nv-southern-cross', term: 'Southern Cross', domain: NV, names: ['southern cross', 'crux'], def: 'Four bright stars in a kite-shaped cross. Extend its long axis about 4.5 times to reach the south celestial pole.' },
  { key: 'nv-solar-noon', term: 'Solar noon', domain: NV, names: ['solar noon', 'local midday'], def: 'When the sun is highest and due south (north of the tropics). Often near 1 pm on daylight saving time.' },
  // lost & found (lost game)
  { key: 'nv-ground-signal', term: 'Ground-to-air signal', domain: NV, names: ['ground-to-air', 'ground signal', 'ground sign'], def: 'A big symbol laid out in the open: V means need assistance, X means need medical help, SOS means distress.' },
  { key: 'nv-clearing', term: 'Open clearing', domain: NV, names: ['clearing'], def: 'Open ground with no tree cover. Aircraft can see you, your signals and your smoke here.' },
  { key: 'nv-drainage', term: 'Drainage', domain: NV, names: ['drainage', 'drainages'], def: 'A gully or valley where water runs downhill. Easy to follow down, but it can end at cliffs or thick brush, and cold air pools there.' },
  { key: 'nv-lee', term: 'Lee side', domain: NV, names: ['lee side', 'downwind side'], def: 'The sheltered side of a rock, ridge or tree, away from the wind.' },
  { key: 'nv-signal-mirror', term: 'Signal mirror', domain: NV, names: ['signal mirror', 'mirror flash'], def: 'A small mirror that bounces sunlight at aircraft or searchers. A flash can be seen many miles away.' },
  { key: 'nv-airplane-mode', term: 'Airplane mode', domain: NV, names: ['airplane mode'], def: 'Turns the phone radio off. A phone hunting for weak signal drains fast; airplane mode saves battery between tries.' },
  // map reading & bearings (topo, compass, bearing games)
  { key: 'nv-index-contour', term: 'Index contour', domain: NV, names: ['index contour', 'index contours', 'index lines'], def: 'Every fifth contour, drawn thicker and labelled with its height. Count lines from it to read elevation.' },
  { key: 'nv-saddle', term: 'Saddle', domain: NV, names: ['saddle', 'saddles', 'col'], def: 'The low point on a ridge between two summits. Contours form an hourglass shape.' },
  { key: 'nv-spot-height', term: 'Spot height', domain: NV, names: ['spot height', 'spot elevation'], def: 'A printed elevation at an exact point, often a summit marked with a triangle.' },
  { key: 'nv-profile', term: 'Cross-section profile', domain: NV, names: ['profile', 'cross-section', 'cross section'], def: 'A side view of the ground along a line, plotted from where the line crosses each contour.' },
  { key: 'nv-red-in-shed', term: 'Red in the shed', domain: NV, names: ['red in the shed'], def: 'The red north end of the needle sitting inside the orienting arrow. The white end inside means you face 180 degrees wrong.' },
  { key: 'nv-aim-off', term: 'Aim off', domain: NV, names: ['aim off', 'aiming off', 'aim-off'], def: 'Aiming deliberately 5 to 15 degrees to one side of a target on a line feature, so you know which way to turn.' },
  { key: 'nv-pace-count', term: 'Pace count', domain: NV, names: ['pace count', 'pacing', 'double paces'], def: 'Counting double paces to judge distance. Roughly 60 to 70 per 100 m on flat ground; measure your own.' },
];

