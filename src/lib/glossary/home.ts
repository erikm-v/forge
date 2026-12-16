import type { GlossaryEntry } from '../glossary';

const HF = 'home-fixes';

/** Glossary entries for the Home Fixes module (terms used in lessons, quizzes and challenges). */
export const homeGlossary: GlossaryEntry[] = [
  { key: 'hf-water-main', term: 'Water main shutoff', domain: HF, names: ['water main', 'main shutoff'], def: 'The valve that stops water to the whole house, usually where the supply line enters.' },
  { key: 'hf-ball-valve', term: 'Ball valve', domain: HF, names: ['ball valve', 'lever valve'], def: 'A valve with a lever handle. A quarter turn so it sits across the pipe closes it.' },
  { key: 'hf-gate-valve', term: 'Wheel valve', domain: HF, names: ['wheel valve', 'gate valve'], def: 'A valve with a round handle. Turn it clockwise several times to close it.' },
  { key: 'hf-fixture-shutoff', term: 'Fixture shutoff', domain: HF, names: ['fixture shutoffs', 'shutoff valves', 'shutoff valve'], def: 'A small valve under a sink or behind a toilet that stops water to just that fixture.' },
  { key: 'hf-breaker-panel', term: 'Breaker panel', domain: HF, names: ['breaker panel', 'panel'], def: 'The box holding the circuit breakers for every circuit in the house.' },
  { key: 'hf-main-breaker', term: 'Main breaker', domain: HF, names: ['main breaker'], def: 'The large breaker at the top of the panel that cuts power to the entire house.' },
  { key: 'hf-breaker', term: 'Circuit breaker', domain: HF, names: ['breaker', 'breakers', 'tripped breaker'], def: 'A switch that shuts off a circuit automatically when it is overloaded or faulted.' },
  { key: 'hf-gfci', term: 'GFCI', domain: HF, names: ['gfci', 'gfcis'], def: 'Ground fault circuit interrupter. An outlet that cuts power instantly if current leaks, like through water.' },
  { key: 'hf-daisy-chain', term: 'Daisy-chain', domain: HF, names: ['daisy-chain'], def: 'Plugging one power strip into another. It overloads the outlet and is a fire risk.' },
  { key: 'hf-flange-plunger', term: 'Flange plunger', domain: HF, names: ['flange plunger'], def: 'A plunger with an extra lip that seals into a toilet drain.' },
  { key: 'hf-cup-plunger', term: 'Cup plunger', domain: HF, names: ['cup plunger'], def: 'A flat-rimmed plunger that seals on sinks and tubs.' },
  { key: 'hf-drain-snake', term: 'Drain snake', domain: HF, names: ['drain snake', 'hand snake', 'snake'], def: 'A flexible coiled cable you crank into a drain to grab or break up a clog.' },
  { key: 'hf-toilet-auger', term: 'Toilet auger', domain: HF, names: ['toilet auger'], def: 'A snake with a protective bend that reaches into a toilet trap without scratching it.' },
  { key: 'hf-flapper', term: 'Flapper', domain: HF, names: ['flapper'], def: 'The rubber seal at the bottom of a toilet tank. A worn one makes the toilet run.' },
  { key: 'hf-fill-valve', term: 'Fill valve', domain: HF, names: ['fill valve'], def: 'The tank part that refills the toilet after a flush and shuts off at the set water level.' },
  { key: 'hf-overflow-tube', term: 'Overflow tube', domain: HF, names: ['overflow tube'], def: 'The open pipe in a toilet tank that sends extra water to the bowl so the tank cannot spill.' },
  { key: 'hf-washer', term: 'Washer', domain: HF, names: ['washer'], def: 'A rubber disc that seals an older compression faucet. When it wears, the faucet drips.' },
  { key: 'hf-cartridge', term: 'Cartridge', domain: HF, names: ['cartridge'], def: 'The valve insert in many single-handle faucets. Replace it to stop drips.' },
  { key: 'hf-caulk', term: 'Caulk', domain: HF, names: ['caulk', 'silicone', 'bead'], def: 'A flexible sealant squeezed into joints, like around a tub, to keep water out.' },
  { key: 'hf-co-alarm', term: 'CO alarm', domain: HF, names: ['co alarm', 'carbon monoxide'], def: 'Detects carbon monoxide, an odorless deadly gas. If it sounds, get outside and call 911.' },
];
