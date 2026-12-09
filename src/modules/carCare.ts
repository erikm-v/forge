import type { ModuleDef } from './types';

export const carCare: ModuleDef = {
  id: 'car-care',
  title: 'Car Care',
  shortTitle: 'Car Care',
  tagline: 'Tires, fluids, jump-starts.',
  patchLabel: 'GARAGE HAND',
  units: [
    {
      id: 'cc-1',
      title: 'Tire Change',
      subtitle: 'Spare on. Flat off. Safe.',
      xpReward: 40,
      lessons: [
        {
          id: 'cc-1-a',
          title: 'Park & protect',
          visual: 'crackLugs',
          body: 'Firm flat ground, hazards and handbrake on, chock the diagonal wheel. Loosen each nut half a turn before jacking.',
          points: ['Chock the diagonally opposite wheel', 'Lefty-loosey, half a turn', 'Stay off the traffic side'],
          tip: 'The planted tire stops the wheel spinning.',
        },
        {
          id: 'cc-1-b',
          title: 'Jack right',
          visual: 'jackStar',
          body: 'Lift only at the marked jack point, just high enough for the spare. Snug nuts in a star pattern, lower, then tighten fully.',
          points: ['Marked jack point only', 'Star pattern: 1-3-5-2-4', 'Recheck nuts after a short drive'],
          tip: 'Never get under a car held by a scissor jack.',
        },
        {
          id: 'cc-1-c',
          title: 'Pressure check',
          visual: 'tirePressure',
          body: 'Check tires cold. Use the number on the driver door sticker, not the sidewall, which is only the maximum.',
          points: ['Measure before driving', 'Door sticker, not sidewall', 'Check the spare too'],
        },
      ],
      quiz: [
        {
          id: 'cc-1-q1',
          prompt: 'When do you crack the lug nuts loose?',
          options: [
            'After the car is fully in the air',
            'Before jacking, while the wheel is planted',
            'Only after driving home',
            'Never, use an impact gun only',
          ],
          correctIndex: 1,
          explanation: 'A planted tire cannot spin, and fighting a nut on a raised wheel can topple the jack.',
        },
        {
          id: 'cc-1-q2',
          prompt: 'Where does the correct tire pressure come from?',
          options: [
            'The sidewall max number',
            'Whatever feels soft',
            'The door jamb or owner sticker',
            'Your buddy\'s truck',
          ],
          correctIndex: 2,
          explanation: 'The sidewall shows the maximum; the sticker gives your car\'s cold pressure.',
        },
      ],
      challenge: {
        kind: 'tire',
        title: 'Roadside Swap',
        instruction: 'Change the flat the safe way. Jacking before cracking the lugs, or jacking on the wrong point, fails the run.',
      },
    },
    {
      id: 'cc-2',
      title: 'Fluids Check',
      subtitle: 'Oil, coolant, washer, brake',
      xpReward: 40,
      lessons: [
        {
          id: 'cc-2-a',
          title: 'Oil dipstick',
          visual: 'dipstick',
          body: 'Engine off, level ground, wait a minute. Pull, wipe, dip and pull again: oil should sit between MIN and MAX.',
          points: ['Level between MIN and MAX', 'Dark oil is normal with age', 'Milky oil: get it checked'],
        },
        {
          id: 'cc-2-b',
          title: 'Coolant',
          visual: 'coolant',
          body: 'Check the see-through reservoir with the engine cold. Never open a hot radiator cap: pressurized coolant sprays and burns.',
          points: ['Check only when cold', 'Use the coolant in the manual', 'Dropping level means a leak'],
        },
        {
          id: 'cc-2-c',
          title: 'Brake & washer',
          visual: 'brakeFluid',
          body: 'Brake fluid should sit near MAX; a big drop means worn pads or a leak. Washer fluid can be topped up anytime.',
          points: ['Low brake fluid: see a mechanic', 'Never ignore a soft pedal', 'Keep the washer tank full'],
        },
      ],
      quiz: [
        {
          id: 'cc-2-q1',
          prompt: 'The radiator cap is hot. What do you do?',
          options: [
            'Open it fast to burp air',
            'Leave it and check the reservoir when cold',
            'Pour cold water on it',
            'Shake the car',
          ],
          correctIndex: 1,
          explanation: 'Hot coolant is under pressure and will burn you.',
        },
        {
          id: 'cc-2-q2',
          prompt: 'Milky oil on the dipstick suggests what?',
          options: [
            'Fresh synthetic',
            'Possible coolant mixing in, get it checked',
            'You need more washer fluid',
            'Normal after rain',
          ],
          correctIndex: 1,
          explanation: 'Milky oil often means coolant is leaking into the oil, which can wreck the engine.',
        },
      ],
      challenge: {
        kind: 'fluids',
        title: 'Under the Hood',
        instruction: 'Check oil, coolant, brake and washer yourself.',
      },
    },
    {
      id: 'cc-3',
      title: 'Jump-Start',
      subtitle: 'Cables in the right order',
      xpReward: 50,
      lessons: [
        {
          id: 'cc-3-a',
          title: 'Setup',
          visual: 'jumpSetup',
          body: 'Park close but not touching. Both cars off with handbrakes on, both 12 volt. Check the cables and keep flames away.',
          points: ['Both off, in park or neutral', 'Both systems 12 volt', 'No smoking near batteries'],
        },
        {
          id: 'cc-3-b',
          title: 'Clamp order',
          visual: 'clampOrder',
          body: 'Red on dead +, red on donor +, black on donor −, then black on bare metal of the dead car.',
          points: ['Red: dead +, then donor +', 'Black: donor −', 'Last black: bare metal, not battery'],
          tip: 'The last clamp can spark. Keep it away from the battery.',
        },
        {
          id: 'cc-3-c',
          title: 'Start & remove',
          visual: 'clampRemove',
          body: 'Run the donor a few minutes, then start the dead car. Remove clamps in reverse, bare-metal black first.',
          points: ['Reverse order: 4, 3, 2, 1', 'Never let the clamps touch', 'Drive 20+ minutes to recharge'],
        },
      ],
      quiz: [
        {
          id: 'cc-3-q1',
          prompt: 'Which clamp goes on first?',
          options: [
            'Donor negative',
            'Dead car positive (+)',
            'Dead car chassis',
            'Any random bolt',
          ],
          correctIndex: 1,
          explanation: 'Start with red on the dead battery positive.',
        },
        {
          id: 'cc-3-q2',
          prompt: 'Why put the last black clamp on bare metal?',
          options: [
            'Looks cooler',
            'Sparks stay away from battery gases',
            'Charges the paint',
            'Bypasses the fuse box',
          ],
          correctIndex: 1,
          explanation: 'Any spark happens away from the gas a battery can vent.',
        },
      ],
      challenge: {
        kind: 'jump',
        title: 'Clamp It Right',
        instruction: 'Clamp the cables in the safe order. Wrong polarity or grounding on the dead battery fails the run.',
      },
    },
  ],
};
