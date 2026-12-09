import type { ModuleDef } from './types';

export const toolsDiy: ModuleDef = {
  id: 'tools-diy',
  title: 'Tools & DIY',
  shortTitle: 'Tools',
  tagline: 'Measure, drill, hang it right.',
  patchLabel: 'BENCH HAND',
  units: [
    {
      id: 'td-1',
      title: 'Tool ID',
      subtitle: 'Grab the right one first',
      xpReward: 35,
      lessons: [
        {
          id: 'td-1-a',
          title: 'Core kit',
          visual: 'toolKit',
          body: 'A handful of decent tools handles most home fixes. Keep them together, in one dry place.',
          points: ['Tape, level, hammer, knife', 'Screwdrivers, wrench, pliers', 'Stud finder for walls'],
        },
        {
          id: 'td-1-b',
          title: 'Drill vs driver',
          visual: 'drillDriver',
          body: 'A drill makes holes. A driver sets screws, and its clutch stops before stripping. Impact drivers suit long screws in framing.',
          points: ['Drill = holes, driver = screws', 'Clutch setting controls depth', 'Start low on torque'],
        },
        {
          id: 'td-1-c',
          title: 'Bit matching',
          visual: 'bitMatch',
          body: 'Pick the bit that fills the screw recess exactly. Push firmly, keep it in line, and let the tool turn.',
          points: ['Match bit type and size', 'Seat it fully before turning', 'Replace worn bits'],
          tip: 'Bit slipping? Stop. Don\'t keep spinning it.',
        },
      ],
      quiz: [
        {
          id: 'td-1-q1',
          prompt: 'Best tool to check if a shelf is level?',
          options: ['Claw hammer', 'Spirit level', 'Utility knife', 'Needle-nose'],
          correctIndex: 1,
          explanation: 'Use a level; never trust your eye on anything that holds weight.',
        },
        {
          id: 'td-1-q2',
          prompt: 'Where are impact drivers most at home?',
          options: [
            'Driving long screws into framing',
            'Carving soft pine sculpture',
            'Measuring drywall',
            'Cutting wire',
          ],
          correctIndex: 0,
          explanation: 'Their high torque suits long fasteners but is risky on delicate work.',
        },
      ],
      challenge: {
        kind: 'tools',
        title: 'Right Tool, Right Job',
        instruction: 'Grab the right tool and do the job.',
      },
    },
    {
      id: 'td-2',
      title: 'Measure Twice',
      subtitle: 'Mark once. Cut once.',
      xpReward: 40,
      lessons: [
        {
          id: 'td-2-a',
          title: 'Tape habits',
          visual: 'tapeMeasure',
          body: 'Hook the far edge or brace the case. Read straight on, and mark with a sharp V whose point sits on the number.',
          points: ['Hook or brace the tape', 'Read at eye level', 'Measure twice before cutting'],
        },
        {
          id: 'td-2-b',
          title: 'Transfer marks',
          visual: 'levelLine',
          body: 'Mark the height at both ends, join them with a level line, then find and mark the studs along it.',
          points: ['Mark both ends', 'Draw a level line', 'Find studs, then drill'],
        },
        {
          id: 'td-2-c',
          title: 'Tolerance',
          visual: 'tolerance',
          body: 'Some jobs forgive a few millimetres, others don\'t. Decide what close enough means before you start.',
          points: ['Rough work: a few mm', 'Visible fit-ups: much tighter', 'Electrical and plumbing: follow code'],
        },
      ],
      quiz: [
        {
          id: 'td-2-q1',
          prompt: 'Why mark with a sharp V?',
          options: [
            'Looks fancy',
            'The point gives an exact center for the bit',
            'Hides mistakes',
            'Required by code',
          ],
          correctIndex: 1,
          explanation: 'The tip of the V is precise, while thick lines hide the true spot.',
        },
        {
          id: 'td-2-q2',
          prompt: 'Before drilling for shelf brackets you should do what?',
          options: [
            'Guess stud locations',
            'Draw a level line and locate studs',
            'Use the longest bit you own',
            'Always skip anchors',
          ],
          correctIndex: 1,
          explanation: 'A level line plus found studs, or proper anchors, keeps the shelf up.',
        },
      ],
      challenge: {
        kind: 'measure',
        title: 'Measure Twice',
        instruction: 'Measure, mark, square and cut to size.',
      },
    },
    {
      id: 'td-3',
      title: 'Drill & Hang',
      subtitle: 'Pilots, anchors, torque',
      xpReward: 50,
      lessons: [
        {
          id: 'td-3-a',
          title: 'Pilot holes',
          visual: 'pilotHole',
          body: 'Size the pilot to the screw\'s solid core, not the threads. Too wide won\'t grip; too narrow splits the wood.',
          points: ['Hold the screw behind the bit', 'Core hidden, threads showing', 'Hardwood needs a pilot most'],
        },
        {
          id: 'td-3-b',
          title: 'Drywall reality',
          visual: 'studFinder',
          body: 'Screw heavy things into studs. In hollow drywall, use an anchor rated above the load.',
          points: ['Studs first for heavy loads', 'Check the rating on the pack', 'Add a safety margin'],
        },
        {
          id: 'td-3-c',
          title: 'Finish',
          visual: 'snugScrew',
          body: 'Drive screws until snug and the bracket is firm, then stop. Recheck level after the first screw.',
          points: ['Snug, not cranked', 'Recheck level early', 'Test with a gentle load'],
          tip: 'Head camming out? Back off and reseat the bit.',
        },
      ],
      quiz: [
        {
          id: 'td-3-q1',
          prompt: 'Pilot hole size should be close to what?',
          options: [
            'The screw\'s outer thread diameter',
            'The screw\'s solid core diameter',
            'The drill chuck size',
            'Whatever bit is dirty',
          ],
          correctIndex: 1,
          explanation: 'The core fills the hole while the threads bite the wood around it.',
        },
        {
          id: 'td-3-q2',
          prompt: 'A heavy shelf on hollow drywall needs what?',
          options: [
            'Hope',
            'Properly rated anchors or a hit on studs',
            'Only double-sided tape',
            'Shorter screws always',
          ],
          correctIndex: 1,
          explanation: 'Load rating matters, and studs beat wishful thinking.',
        },
      ],
      challenge: {
        kind: 'drill',
        title: 'Mount the Bracket',
        instruction: 'Pick the right pilot bit, then drive each screw until the head sits flush. Do not strip it.',
      },
    },
  ],
};
