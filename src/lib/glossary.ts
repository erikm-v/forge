import { carGlossary } from './glossary/car';
import { firstAidGlossary } from './glossary/firstAid';
import { homeGlossary } from './glossary/home';
import { kitchenGlossary } from './glossary/kitchen';
import { navigationGlossary } from './glossary/navigation';
import { drivingGlossary } from './glossary/driving';
import { grillGlossary } from './glossary/grill';
import { knotsGlossary } from './glossary/knots';
import { toolsGlossary } from './glossary/tools';

/**
 * Glossary of every bit of jargon, tool and part used in lessons, quizzes and minigames.
 * - `key`   stable id, used by minigames to say "this thing on screen is a <key>"
 * - `term`  how it's shown on the tooltip title
 * - `names` words/phrases in text that link to it (case-insensitive, whole words)
 * - `def`   one or two short sentences
 * - `domain` optional module id; the entry is then only used in that module (lets two
 *   entries share a name, e.g. the clutch pedal vs a drill's clutch ring)
 */
export type GlossaryEntry = {
  key: string;
  term: string;
  names: string[];
  def: string;
  domain?: string;
};


const MD = 'manual-driving';
const CC = 'car-care';
const GR = 'grill';
const KN = 'knots-camping';
const TD = 'tools-diy';

const BASE: GlossaryEntry[] = [
  // ---------------------------------------------------------------- manual driving
  { key: 'clutch', term: 'Clutch', domain: MD, names: ['clutch', 'clutch pedal'], def: 'The left pedal. Down = engine disconnected from the wheels. Up = connected.' },
  { key: 'bite-point', term: 'Bite point', names: ['bite point', 'the bite'], def: 'Where the clutch plates start to grab. The revs dip and the car wants to move.' },
  { key: 'stall', term: 'Stall', names: ['stall', 'stalls', 'stalled', 'stalling'], def: 'The engine cuts out because the wheels held it back harder than it could pull. Harmless: clutch in, neutral, restart.' },
  { key: 'handbrake', term: 'Handbrake', names: ['handbrake', 'parking brake'], def: 'A lever that locks the rear brakes by cable. Holds the car on a slope.' },
  { key: 'rpm', term: 'RPM / revs', domain: MD, names: ['rpm', 'revs', 'redline'], def: 'Engine speed in revolutions per minute. Redline is the red zone you never want to sit in.' },
  { key: 'neutral', term: 'Neutral', names: ['neutral'], def: 'The stick position that connects no gear. The engine spins freely, so the car can sit still.' },
  { key: 'starter', term: 'Starter', names: ['starter'], def: 'The electric motor that spins the engine to get it going when you turn the key.' },
  { key: 'torque', term: 'Torque', names: ['torque'], def: 'Twisting force. More torque turns stubborn things, but too much snaps or strips them.' },
  { key: 'slipping', term: 'Slipping the clutch', names: ['slipping', 'slip the clutch', 'slips the plates', 'slipping the clutch'], def: 'Holding the clutch partly in so the plates rub. It makes heat and wears them out.' },
  { key: 'gas', term: 'Gas pedal', domain: MD, names: ['gas', 'throttle'], def: 'The right-hand pedal. More gas = more power and more revs.' },
  { key: 'shift', term: 'Shift', domain: MD, names: ['shift', 'shifting'], def: 'Changing gear: clutch down, move the stick, clutch up while adding gas.' },
  { key: 'hill-start', term: 'Hill start', names: ['hill start'], def: 'Pulling away on a slope without rolling back. Find the bite while the handbrake still holds the car.' },
  { key: 'tow', term: 'Tow', domain: MD, names: ['towing', 'tow'], def: 'Pulling a trailer or another vehicle. It adds weight, so you need more revs and a smoother clutch.' },
  { key: 'tyre-pressure', term: 'Tire pressure', domain: CC, names: ['tire pressure', 'tyre pressure', 'pressure'], def: 'Air pressure in the tire, in psi or bar. Use the number on the door sticker.' },

  // ---------------------------------------------------------------- car care
  { key: 'lug-nut', term: 'Lug nut', names: ['lug nuts', 'lug nut', 'lugs', 'lug'], def: 'The nuts that bolt the wheel to the car. Usually five of them.' },
  { key: 'chock', term: 'Wheel chock', names: ['chock', 'chocks', 'chocked'], def: 'A wedge placed against a wheel so the car cannot roll while it is jacked up.' },
  { key: 'jack-point', term: 'Jack point', names: ['jack point', 'jacking point'], def: 'The reinforced spot on the frame, marked in the manual, where a jack is allowed to lift.' },
  { key: 'jack', term: 'Jack', domain: CC, names: ['scissor jack', 'jacking', 'jack'], def: 'A tool that lifts one corner of the car. It lifts only. Never get under a car held by it alone.' },
  { key: 'star-pattern', term: 'Star pattern', names: ['star pattern'], def: 'Tightening nuts across the circle (1-3-5-2-4) so the wheel seats evenly.' },
  { key: 'wheel-brace', term: 'Wheel brace', names: ['wheel brace', 'lug wrench', 'tire iron', 'impact gun'], def: 'The cross or L-shaped wrench for lug nuts. Lefty-loosey: turn counter-clockwise to loosen.' },
  { key: 'spare', term: 'Spare tire', domain: CC, names: ['spare', 'spare tire'], def: 'The replacement wheel kept in the boot. Many are temporary, so keep to low speeds.' },
  { key: 'sidewall', term: 'Sidewall', names: ['sidewall'], def: 'The side of the tire. The number printed on it is the maximum pressure, not the right one.' },
  { key: 'door-sticker', term: 'Door sticker', names: ['door sticker', 'door jamb', 'owner sticker'], def: 'A label on the door frame with the pressure your car actually needs.' },
  { key: 'dipstick', term: 'Dipstick', names: ['dipstick'], def: 'A long marked rod that shows how much oil is in the engine. Pull, wipe, dip, pull again, then read.' },
  { key: 'oil', term: 'Engine oil', domain: CC, names: ['engine oil', 'oil'], def: 'Lubricates the engine. It should sit between the MIN and MAX marks on the dipstick.' },
  { key: 'coolant', term: 'Coolant', names: ['coolant', 'antifreeze'], def: 'The liquid that carries heat away from the engine. Dropping level means a leak.' },
  { key: 'radiator-cap', term: 'Radiator cap', names: ['radiator cap', 'radiator'], def: 'Seals the hot cooling system under pressure. Opening it when hot sprays scalding coolant.' },
  { key: 'reservoir', term: 'Reservoir', names: ['reservoir', 'see-through reservoir'], def: 'A see-through tank with MIN and MAX lines, so you can check a level without opening it.' },
  { key: 'brake-fluid', term: 'Brake fluid', domain: CC, names: ['brake fluid', 'brake'], def: 'The hydraulic fluid that makes the brakes work. A big drop means worn pads or a leak.' },
  { key: 'washer-fluid', term: 'Washer fluid', domain: CC, names: ['washer fluid', 'washer'], def: 'Soapy water for the windscreen. Safe to top up any time.' },
  { key: 'funnel', term: 'Funnel', names: ['funnel'], def: 'Guides liquid into a small opening so you do not spill it.' },
  { key: 'donor', term: 'Donor car', names: ['donor', 'donor car'], def: 'The car with the good battery that gives the dead one a boost.' },
  { key: 'jumper-cables', term: 'Jumper cables', domain: CC, names: ['jumper cables', 'jump leads', 'cables', 'clamps', 'clamp'], def: 'Heavy cables with clamps that carry power from one battery to another. Red = positive, black = negative.' },
  { key: 'positive', term: 'Positive (+)', domain: CC, names: ['positive', 'polarity'], def: 'The red terminal on a battery. Connect it only to another positive.' },
  { key: 'negative', term: 'Negative (-)', domain: CC, names: ['negative'], def: 'The black terminal on a battery. The last clamp goes on bare metal instead of the dead battery.' },
  { key: 'bare-metal', term: 'Bare metal (ground)', domain: CC, names: ['bare metal', 'chassis'], def: 'An unpainted metal part of the engine or frame. It completes the circuit away from battery gas.' },
  { key: 'battery', term: 'Battery', domain: CC, names: ['battery'], def: 'Stores the electricity that starts the car. It can vent flammable gas, so no sparks nearby.' },
  { key: 'fuse-box', term: 'Fuse box', names: ['fuse box'], def: 'Holds the fuses that protect the car\'s electrical circuits.' },
  { key: 'twelve-volt', term: '12 volt', names: ['12 volt', '12v'], def: 'The standard car battery voltage. Both cars must match.' },
  { key: 'hood', term: 'Hood', domain: CC, names: ['hood', 'bonnet'], def: 'The lid over the engine. Pull the release inside, then release the safety catch under the front edge.' },

  // ---------------------------------------------------------------- grill
  { key: 'direct-heat', term: 'Direct heat', names: ['direct heat', 'direct zone', 'hot zone', 'hot side', 'direct flame'], def: 'Food right over the coals or burners. Fast, fierce heat for searing.' },
  { key: 'indirect-heat', term: 'Indirect heat', names: ['indirect heat', 'indirect zone', 'cool zone', 'cool side'], def: 'Food beside the fire, not over it. Gentle oven-like heat for thick cuts and flare-up escapes.' },
  { key: 'two-zone', term: 'Two-zone fire', names: ['two-zone', 'two-zone setup', 'zones'], def: 'Coals on one side only, giving a hot side and a cool side on the same grill.' },
  { key: 'sear', term: 'Sear', domain: GR, names: ['sear', 'searing', 'sears'], def: 'Browning the surface over very high heat for a tasty crust.' },
  { key: 'flare-up', term: 'Flare-up', names: ['flare-up', 'flare-ups', 'flare up', 'flareups'], def: 'A burst of flame when dripping fat catches fire. Move the food or close the lid.' },
  { key: 'grease-fire', term: 'Grease fire', names: ['grease fire', 'grease fires'], def: 'Burning fat. Water spreads it. Cut its air with the lid or use a sealed lid and shut vents.' },
  { key: 'grease-tray', term: 'Grease tray', names: ['grease tray', 'grease buildup'], def: 'The tray under the grill that catches drips. Empty it or the old grease can catch fire.' },
  { key: 'grate', term: 'Grate', names: ['grates', 'grate', 'grill grate'], def: 'The metal bars you cook on. Hot and clean, it is the best non-stick surface.' },
  { key: 'tongs', term: 'Tongs', names: ['tongs'], def: 'Long-handled grips for turning food. Use them instead of a fork, which lets juices escape.' },
  { key: 'thermometer', term: 'Instant-read thermometer', names: ['instant-read thermometer', 'thermometer', 'probe'], def: 'A probe that shows the true inside temperature of meat in seconds.' },
  { key: 'carryover', term: 'Carryover', names: ['carryover', 'carry over'], def: 'Meat keeps cooking after you take it off the heat, so pull it a few degrees early.' },
  { key: 'rest', term: 'Resting', domain: GR, names: ['rest', 'resting'], def: 'Leaving cooked meat alone for 5 to 10 minutes so the juices settle back in.' },
  { key: 'medium-rare', term: 'Medium-rare', names: ['medium-rare'], def: 'Steak that is warm pink in the middle: about 52 to 57°C inside.' },
  { key: 'doneness', term: 'Doneness', names: ['doneness'], def: 'How cooked the food is inside, judged by temperature and not by colour.' },
  { key: 'preheat', term: 'Preheat', names: ['preheat', 'preheating'], def: 'Heating the grill before the food goes on, usually 10 to 15 minutes with the lid down.' },
  { key: 'vent', term: 'Vents', domain: GR, names: ['vents', 'vent', 'dampers', 'damper'], def: 'Openings that control airflow. More air = hotter fire. Closing them smothers it.' },
  { key: 'chimney', term: 'Chimney starter', names: ['chimney starter', 'chimney'], def: 'A metal tube that lights charcoal quickly. Tip the hot coals out when they are ashed over.' },
  { key: 'bank-coals', term: 'Bank the coals', domain: GR, names: ['bank the coals', 'banked coals'], def: 'Piling the coals on one side of the grill to make the hot zone.' },
  { key: 'lid', term: 'Lid', domain: GR, names: ['lid'], def: 'Lid down traps heat like an oven. Every peek lets heat out.' },
  { key: 'fat-cap', term: 'Fat cap', names: ['fat cap', 'fat caps'], def: 'The thick layer of fat on one side of a cut. Trim it to cut down on flare-ups.' },
  { key: 'coals', term: 'Coals', domain: GR, names: ['coals', 'charcoal'], def: 'Burning lumps of charcoal that make the heat.' },
  { key: 'crust', term: 'Crust', domain: GR, names: ['crust'], def: 'The browned outside of the meat. When it sets, the meat releases from the grate on its own.' },
  { key: 'burner', term: 'Burner', domain: GR, names: ['burner', 'burners'], def: 'A gas flame under the grates. Turn one side off to make a cool zone.' },

  // ---------------------------------------------------------------- knots & camping
  { key: 'bowline', term: 'Bowline', names: ['bowline'], def: 'A knot that makes a fixed loop that will not slip or tighten, and unties easily after a load.' },
  { key: 'standing-part', term: 'Standing part', names: ['standing part'], def: 'The long, fixed section of rope that the loose end ties back onto.' },
  { key: 'tail', term: 'Tail / tag end', domain: KN, names: ['tail', 'tag end', 'working end'], def: 'The loose end of the rope that you work the knot with. Leave enough of it after tying.' },
  { key: 'dress', term: 'Dress', domain: KN, names: ['dress', 'dressing'], def: 'Neaten the turns so the strands lie straight and untangled.' },
  { key: 'set', term: 'Set', names: ['dress and set'], def: 'Pull the knot tight so it locks. A well-set knot holds and is easier to inspect.' },
  { key: 'collar', term: 'Collar', domain: KN, names: ['collar'], def: 'The neat ring of rope that wraps around the standing part at the base of the bowline loop.' },
  { key: 'rabbit-hole', term: 'Rabbit story', domain: KN, names: ['rabbit', 'rabbit hole', 'the tree'], def: 'The memory story: the rabbit comes up the hole, round the tree (the standing part), and back down the hole.' },
  { key: 'clove-hitch', term: 'Clove hitch', names: ['clove hitch', 'clove'], def: 'Two turns around a post that grip each other. Quick to tie, but it can creep when the load shifts.' },
  { key: 'taut-line', term: 'Taut-line hitch', names: ['taut-line hitch', 'taut-line', 'taut line'], def: 'A sliding friction hitch for guy lines: slide it to tension the line, and it grips under load.' },
  { key: 'half-hitch', term: 'Half hitch', names: ['half hitches', 'half hitch'], def: 'A simple turn around the standing part. Two of them make a quick back-up for a clove hitch.' },
  { key: 'guy-line', term: 'Guy line', domain: KN, names: ['guy lines', 'guy line'], def: 'The rope that runs from a tent or tarp to a stake and holds it taut against wind.' },
  { key: 'friction-hitch', term: 'Friction hitch', names: ['friction hitch'], def: 'A knot that grips the rope it is tied on, but slides when you hold it loose and move it.' },
  { key: 'stake', term: 'Stake', domain: KN, names: ['stake', 'stakes'], def: 'A peg hammered into the ground. Guy lines tie to it.' },
  { key: 'spar', term: 'Spar / pole', domain: KN, names: ['spar', 'pole', 'poles'], def: 'A round pole, rail or post that a hitch is tied round.' },
  { key: 'ridgeline', term: 'Ridgeline', domain: KN, names: ['ridgeline', 'ridge line', 'tarp'], def: 'A rope strung between two points to hang a tarp over.' },
  { key: 'rated-gear', term: 'Rated gear', names: ['rated gear'], def: 'Equipment tested and certified for a stated load. Required wherever a failure could hurt someone.' },
  { key: 'splice', term: 'Splice', names: ['splice', 'splicing'], def: 'Joining rope by weaving its strands together instead of tying a knot.' },
  { key: 'noose', term: 'Noose', names: ['noose', 'slipping noose'], def: 'A loop that tightens when pulled. The bowline loop does the opposite: it stays fixed.' },
  { key: 'fire-triangle', term: 'Fire triangle', names: ['fire triangle'], def: 'Fire needs heat, fuel and oxygen. Take away any one and the fire dies.' },
  { key: 'tinder', term: 'Tinder', names: ['tinder'], def: 'Very fine, dry material that catches from a spark: dry grass, shavings, bark.' },
  { key: 'kindling', term: 'Kindling', names: ['kindling'], def: 'Pencil-thin dry sticks that catch from the tinder and grow the flame.' },
  { key: 'fuel-wood', term: 'Fuel wood', domain: KN, names: ['fuel wood', 'fuel'], def: 'Thicker logs you add once the kindling is burning well. They give the long burn.' },
  { key: 'teepee', term: 'Teepee lay', names: ['teepee'], def: 'Sticks leaned together in a cone over the tinder. Lights fast and burns hot.' },
  { key: 'log-cabin', term: 'Log cabin lay', names: ['log cabin'], def: 'Sticks stacked in a square tower. Burns longer and leaves good coals for cooking.' },
  { key: 'oxygen', term: 'Oxygen', domain: KN, names: ['oxygen'], def: 'Fire needs air. Leave gaps in the lay so air can flow.' },
  { key: 'ember', term: 'Ember', domain: KN, names: ['ember', 'embers'], def: 'A glowing spark or coal. Blow gently to grow it into a flame.' },

  // ---------------------------------------------------------------- tools & DIY
  { key: 'clutch-ring', term: 'Clutch (drill)', domain: TD, names: ['clutch', 'clutch setting', 'clutch ring'], def: 'A ring on the driver that slips at a set torque, so it stops before stripping the screw or over-driving.' },
  { key: 'drill', term: 'Drill', domain: TD, names: ['drill', 'drills', 'drilling'], def: 'A tool that spins a bit to make holes.' },
  { key: 'driver', term: 'Driver', names: ['driver', 'drivers'], def: 'A tool for setting screws. It has a clutch that slips before it strips or over-tightens.' },
  { key: 'impact-driver', term: 'Impact driver', names: ['impact drivers', 'impact driver'], def: 'A driver that adds hammer-like bursts. Great for long screws in framing, risky on delicate work.' },
  { key: 'bit', term: 'Bit', domain: TD, names: ['bit', 'bits'], def: 'The replaceable tip you put in a drill or driver: a drill bit for holes or a driver bit for screw heads.' },
  { key: 'pilot-hole', term: 'Pilot hole', names: ['pilot hole', 'pilot holes', 'pilot', 'pilot bit'], def: 'A small starter hole that guides a screw and stops the wood splitting. Size it to the screw\'s core.' },
  { key: 'cam-out', term: 'Cam out', names: ['camming out', 'cam out', 'cams out', 'cammed'], def: 'The bit slipping out of the screw head under turning force. It chews the head. Stop and reseat the bit.' },
  { key: 'strip', term: 'Strip', domain: TD, names: ['strip', 'stripped', 'stripping'], def: 'To round off a screw head or thread so nothing grips it any more.' },
  { key: 'phillips', term: 'Phillips', names: ['phillips', 'ph2', 'ph1'], def: 'The common cross-shaped screw head. PH2 is the usual size; match it exactly.' },
  { key: 'torx', term: 'Torx', names: ['torx', 'star drive'], def: 'A six-point star-shaped screw head. It grips well and rarely cams out.' },
  { key: 'hex-key', term: 'Hex key', domain: TD, names: ['hex key', 'allen key', 'hex'], def: 'An L-shaped six-sided key that fits hexagonal sockets in screws and bolts.' },
  { key: 'socket', term: 'Socket', names: ['socket', 'sockets'], def: 'A cup that fits over a nut or bolt head and clicks onto a ratchet handle.' },
  { key: 'ratchet', term: 'Ratchet', names: ['ratchet'], def: 'A handle that turns a socket one way and clicks back the other, so you never lift it off.' },
  { key: 'wrench', term: 'Wrench', names: ['wrench', 'spanner'], def: 'A tool that grips nuts and bolts. Pick the size that fits snugly. Too loose rounds the corners.' },
  { key: 'pliers', term: 'Pliers', names: ['pliers', 'needle-nose'], def: 'Pliers grip, bend and cut. Needle-nose has thin tips for tight spots.' },
  { key: 'claw-hammer', term: 'Claw hammer', domain: TD, names: ['claw hammer', 'hammer'], def: 'A hammer with one flat face to drive nails and a claw to pull them out.' },
  { key: 'utility-knife', term: 'Utility knife', domain: TD, names: ['utility knife', 'knife'], def: 'A snap-blade knife for scoring and cutting. Always cut away from yourself.' },
  { key: 'spirit-level', term: 'Spirit level', domain: TD, names: ['spirit level', 'level line'], def: 'A tool with a bubble in a liquid tube. When the bubble sits in the middle, the surface is perfectly level.' },
  { key: 'stud-finder', term: 'Stud finder', names: ['stud finder'], def: 'A scanner that finds the wooden uprights hidden behind drywall.' },
  { key: 'stud', term: 'Stud', names: ['studs', 'stud'], def: 'A wooden upright inside a wall. Screws hold best here, so heavy things go into studs.' },
  { key: 'anchor', term: 'Wall anchor', domain: TD, names: ['anchors', 'anchor', 'wall plug', 'wall plugs', 'plugs', 'plug'], def: 'A fitting that grips the inside of hollow drywall or masonry so a screw has something to hold.' },
  { key: 'drywall', term: 'Drywall', names: ['drywall', 'plasterboard'], def: 'The paper-covered plaster board most interior walls are made of. Hollow, so it holds screws poorly.' },
  { key: 'framing', term: 'Framing', domain: TD, names: ['framing'], def: 'The wooden skeleton of a building, made of studs and beams.' },
  { key: 'masonry', term: 'Masonry bit', names: ['masonry bit', 'masonry', 'brick'], def: 'A drill bit with a hard tip for brick, block and concrete. Use it with hammer mode.' },
  { key: 'hammer-mode', term: 'Hammer mode', names: ['hammer mode', 'hammer drill'], def: 'A drill setting that taps the bit forward while it spins. Needed for masonry, off for wood and tile.' },
  { key: 'chuck', term: 'Chuck', domain: TD, names: ['chuck'], def: 'The clamp on the front of a drill that holds the bit.' },
  { key: 'countersink', term: 'Countersink', names: ['countersink'], def: 'A cone-shaped cut that lets a screw head sit flush with the surface.' },
  { key: 'flush', term: 'Flush', domain: TD, names: ['flush'], def: 'Level with the surface: not sticking out and not sunk in.' },
  { key: 'tape-measure', term: 'Tape measure', domain: TD, names: ['tape measure', 'tape'], def: 'A retractable ruler. The hook on the end slides slightly, which is correct, so hook it on an edge.' },
  { key: 'speed-square', term: 'Speed square', domain: TD, names: ['speed square', 'square'], def: 'A triangle tool with a fence that draws lines at perfect right angles across a board.' },
  { key: 'tolerance', term: 'Tolerance', domain: TD, names: ['tolerance', 'fit-ups'], def: 'How far off a measurement is allowed to be. Rough work forgives millimetres, visible joints do not.' },
  { key: 'kerf', term: 'Kerf', names: ['kerf'], def: 'The thin strip of wood the saw blade turns to dust. Cut on the waste side so the board keeps its length.' },
  { key: 'waste-side', term: 'Waste side', domain: TD, names: ['waste side', 'waste'], def: 'The side of the line that will be thrown away. Mark it with an X and cut there.' },
  { key: 'v-mark', term: 'V mark', names: ['sharp v', 'v mark', 'v-mark', 'crow\'s foot'], def: 'A mark in the shape of a V. The tip sits exactly on the number, so it is more accurate than a thick line.' },
  { key: 'saw', term: 'Saw', domain: TD, names: ['saw', 'handsaw'], def: 'A toothed blade for cutting wood. Let the saw do the work. Light, even strokes.' },
  { key: 'fastener', term: 'Fastener', names: ['fasteners', 'fastener'], def: 'Anything that holds parts together: screws, nails, bolts, anchors.' },
  { key: 'recess', term: 'Recess', domain: TD, names: ['recess'], def: 'The shaped hole in a screw head that the bit fits into.' },
  { key: 'threads', term: 'Threads', domain: TD, names: ['threads'], def: 'The spiral ridge on a screw that bites into the material.' },
  { key: 'bracket', term: 'Bracket', domain: TD, names: ['bracket', 'brackets'], def: 'A support, often L-shaped, screwed to a wall to hold a shelf.' },
  { key: 'plumb', term: 'Plumb', domain: TD, names: ['plumb'], def: 'Perfectly vertical, as a hanging weight line would show.' },
];

export const GLOSSARY: GlossaryEntry[] = [...BASE, ...knotsGlossary, ...grillGlossary, ...carGlossary, ...toolsGlossary, ...drivingGlossary, ...firstAidGlossary, ...homeGlossary, ...kitchenGlossary, ...navigationGlossary];

const byKey = new Map<string, GlossaryEntry[]>();
for (const g of GLOSSARY) byKey.set(g.key, [...(byKey.get(g.key) ?? []), g]);

/** Look up an entry by key. `domain` picks the module-specific entry when two share a key. */
export function define(key: string, domain?: string): GlossaryEntry | undefined {
  const list = byKey.get(key);
  if (!list) return undefined;
  return list.find((e) => e.domain === domain) ?? list.find((e) => !e.domain) ?? list[0];
}

type Matcher = { re: RegExp; byName: Map<string, GlossaryEntry> };
const matchers = new Map<string, Matcher>();

function matcherFor(domain: string): Matcher {
  const hit = matchers.get(domain);
  if (hit) return hit;
  const byName = new Map<string, GlossaryEntry>();
  // generic first, then domain entries override a shared name
  for (const g of GLOSSARY) if (!g.domain) for (const n of g.names) byName.set(n.toLowerCase(), g);
  for (const g of GLOSSARY) if (g.domain === domain) for (const n of g.names) byName.set(n.toLowerCase(), g);
  // entries bound to another module are dropped if they would only exist there
  const names = [...byName.keys()].sort((a, b) => b.length - a.length).map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const m = { re: new RegExp(`(^|[^\\w])(${names.join('|')})(?![\\w])`, 'gi'), byName };
  matchers.set(domain, m);
  return m;
}

export type TextPart = { text: string; entry?: GlossaryEntry };

/**
 * Split text into plain and glossary parts. Each term is linked only the first time it
 * appears in `seen` (shared across calls so one screen doesn't underline everything).
 */
export function splitGlossary(text: string, domain = '', seen: Set<string> = new Set()): TextPart[] {
  const { re, byName } = matcherFor(domain);
  const parts: TextPart[] = [];
  let last = 0;
  re.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const lead = m[1];
    const word = m[2];
    const start = m.index + lead.length;
    const entry = byName.get(word.toLowerCase());
    if (!entry || seen.has(entry.key)) continue;
    seen.add(entry.key);
    if (start > last) parts.push({ text: text.slice(last, start) });
    parts.push({ text: word, entry });
    last = start + word.length;
  }
  if (last < text.length) parts.push({ text: text.slice(last) });
  return parts.length ? parts : [{ text }];
}
