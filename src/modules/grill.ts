import type { ModuleDef } from './types';

export const grill: ModuleDef = {
  id: 'grill',
  title: 'Grill / Outdoor',
  shortTitle: 'Grill',
  tagline: 'Zones, doneness, flare control.',
  patchLabel: 'FIRE HAND',
  units: [
    {
      id: 'gr-1',
      title: 'Fire Zones',
      subtitle: 'Hot side. Cool side.',
      xpReward: 40,
      lessons: [
        {
          id: 'gr-1-a',
          title: 'Two-zone setup',
          visual: 'twoZone',
          body: 'Coals or burners hot on one side only. Sear over the direct heat, then finish on the cool side.',
          points: ['Sear on the hot side', 'Finish thick cuts on the cool side', 'Cool side = flare-up escape'],
        },
        {
          id: 'gr-1-b',
          title: 'Lid discipline',
          visual: 'lidOven',
          body: 'Lid down makes an oven for thick cuts. Lid up is for fast sears. Every peek loses heat.',
          points: ['Lid down: thick cuts', 'Lid up: thin, fast sears', 'Open only to flip or check'],
        },
        {
          id: 'gr-1-c',
          title: 'Preheat',
          visual: 'preheat',
          body: 'Preheat 10 to 15 minutes, until a drop of water dances and vanishes. Then brush the hot grates clean.',
          points: ['At least 10 minutes', 'Water drop test', 'Brush grates while hot'],
          tip: 'A hot, clean grate is the best non-stick surface.',
        },
      ],
      quiz: [
        {
          id: 'gr-1-q1',
          prompt: 'What is the indirect zone for?',
          options: [
            'Only boiling water',
            'Finishing thick cuts without scorching',
            'Lighting the charcoal',
            'Warming plates only',
          ],
          correctIndex: 1,
          explanation: 'Off the direct flame, ambient heat finishes the cook evenly.',
        },
        {
          id: 'gr-1-q2',
          prompt: 'Why preheat the grates?',
          options: [
            'Tradition',
            'Better sear and less sticking',
            'Uses more gas for fun',
            'Cools the meat',
          ],
          correctIndex: 1,
          explanation: 'Hot, clean grates release the food and leave proper sear marks.',
        },
      ],
      challenge: {
        kind: 'zones',
        title: 'Build Two Zones',
        instruction: 'Bank the coals, set the vents, preheat.',
      },
    },
    {
      id: 'gr-2',
      title: 'Doneness Cues',
      subtitle: 'Touch, temp, time',
      xpReward: 45,
      lessons: [
        {
          id: 'gr-2-a',
          title: 'Thermometer wins',
          visual: 'doneness',
          body: 'Colour lies. Probe the centre of the thickest part. Medium-rare steak is 52 to 57°C; poultry must be cooked through.',
          points: ['Keep the probe off the bone', 'Know your target first', 'Always rest after'],
        },
        {
          id: 'gr-2-b',
          title: 'Carryover',
          visual: 'carryover',
          body: 'Meat keeps cooking off the heat as the hot outside warms the centre. Pull a few degrees early, rest 5 to 10 minutes.',
          points: ['Pull a few degrees early', 'Rest before cutting', 'Bigger cuts carry over more'],
        },
        {
          id: 'gr-2-c',
          title: 'Flip window',
          visual: 'flipRelease',
          body: 'When the crust sets, the meat lets go of the grate. If it sticks, wait. One or two flips is plenty.',
          points: ['Clean release = flip', 'Sticking = not ready', 'Tongs, not a fork'],
        },
      ],
      quiz: [
        {
          id: 'gr-2-q1',
          prompt: 'What is the best doneness check?',
          options: [
            'Cutting it open every minute',
            'Instant-read thermometer',
            'Asking the neighbor',
            'Grill timer alone',
          ],
          correctIndex: 1,
          explanation: 'Timers ignore thickness and starting temperature; a probe does not.',
        },
        {
          id: 'gr-2-q2',
          prompt: 'Meat stuck to the grate usually means what?',
          options: [
            'It needs sauce immediately',
            'It is not ready to flip, or the grate is not hot enough',
            'Wrong brand of tongs',
            'The lid must stay open forever',
          ],
          correctIndex: 1,
          explanation: 'A hot, clean grate and a little patience make it release.',
        },
      ],
      challenge: {
        kind: 'grill',
        title: 'Sear, Flip, Pull',
        instruction: 'Flip when the crust is set, then pull the steak at medium-rare (52 to 57°C).',
      },
    },
    {
      id: 'gr-3',
      title: 'Flare-Ups',
      subtitle: 'Fat fire without panic',
      xpReward: 50,
      lessons: [
        {
          id: 'gr-3-a',
          title: 'Why flames spike',
          visual: 'flareCause',
          body: 'Fat drips onto hot coals and ignites. The flames scorch the outside while the inside stays raw.',
          points: ['Dripping fat is the fuel', 'Soot tastes bitter', 'Fatty cuts flare most'],
        },
        {
          id: 'gr-3-b',
          title: 'Move, don\'t spray',
          visual: 'flareMove',
          body: 'Slide the food to the cool zone. Close the lid to starve small flames. Never put water on a grease fire.',
          points: ['Move the food first', 'Lid down for small flames', 'Water spreads grease fires'],
        },
        {
          id: 'gr-3-c',
          title: 'Prevention',
          visual: 'grillClean',
          body: 'Less fat, less fire. Trim heavy fat caps, pat marinades dry, and clean the grease tray and grates often.',
          points: ['Trim thick fat caps', 'Empty the grease tray', 'Brush after every cook'],
        },
      ],
      quiz: [
        {
          id: 'gr-3-q1',
          prompt: 'A grease flare-up starts. What is your first smart move?',
          options: [
            'Dump a cup of water on it',
            'Move food to the cool zone or close the lid',
            'Add more oil',
            'Leave and hope',
          ],
          correctIndex: 1,
          explanation: 'Separate the fuel from the flame; water spreads grease fires.',
        },
        {
          id: 'gr-3-q2',
          prompt: 'Long-term flare control includes what?',
          options: [
            'Never cleaning the tray',
            'Managing fat and cleaning grease buildup',
            'Only cooking frozen meat',
            'Removing the lid permanently',
          ],
          correctIndex: 1,
          explanation: 'Less fuel in the firebox means fewer surprises.',
        },
      ],
      challenge: {
        kind: 'flare',
        title: 'Tame the Flare-Up',
        instruction: 'Move it, lid it — never spray it.',
      },
    },
  ],
};
