import type { GlossaryEntry } from '../glossary';

const FA = 'first-aid';

/** Glossary entries for the First Aid module (terms used in lessons, quizzes and challenges). */
export const firstAidGlossary: GlossaryEntry[] = [
  { key: 'fa-drsabcd', term: 'DRSABCD', domain: FA, names: ['drsabcd'], def: 'An emergency action plan: Danger, Response, Send for help, Airway, Breathing, CPR, Defibrillation.' },
  { key: 'fa-check-call-care', term: 'Check, call, care', domain: FA, names: ['check, call, care', 'check call care'], def: 'Check the scene and the person, call for help, then give care until help arrives.' },
  { key: 'fa-dispatcher', term: 'Dispatcher', domain: FA, names: ['dispatcher'], def: 'The 911 operator who sends help and can coach you through first aid on the phone.' },
  { key: 'fa-airway', term: 'Airway', domain: FA, names: ['airway'], def: 'The path air takes to the lungs. Tilt the head back and lift the chin to open it.' },
  { key: 'fa-direct-pressure', term: 'Direct pressure', domain: FA, names: ['direct pressure'], def: 'Pressing firmly on a wound with a cloth or gauze. Stops most bleeding.' },
  { key: 'fa-dressing', term: 'Dressing', domain: FA, names: ['dressing', 'dressings', 'gauze'], def: 'A clean pad placed directly on a wound. Held in place by a bandage.' },
  { key: 'fa-tourniquet', term: 'Tourniquet', domain: FA, names: ['tourniquet', 'tourniquets'], def: 'A tight band placed 2 to 3 inches above a limb wound to stop life-threatening bleeding.' },
  { key: 'fa-tetanus', term: 'Tetanus', domain: FA, names: ['tetanus', 'tetanus shot'], def: 'A serious infection from dirty wounds. A booster shot protects against it.' },
  { key: 'fa-blister', term: 'Blister', domain: FA, names: ['blister', 'blisters'], def: 'A bubble of fluid under burned skin. Leave it intact to keep germs out.' },
  { key: 'fa-abdominal-thrusts', term: 'Abdominal thrusts', domain: FA, names: ['abdominal thrusts', 'thrusts'], def: 'Quick inward and upward pushes just above the navel to force out a choking object.' },
  { key: 'fa-back-blows', term: 'Back blows', domain: FA, names: ['back blows'], def: 'Firm strikes between the shoulder blades with the heel of the hand to clear choking.' },
  { key: 'fa-cpr', term: 'CPR', domain: FA, names: ['cpr', 'hands-only cpr', 'compressions', 'chest compressions'], def: 'Cardiopulmonary resuscitation. Pushing hard and fast on the chest to keep blood flowing.' },
  { key: 'fa-aed', term: 'AED', domain: FA, names: ['aed', 'defibrillation'], def: 'Automated external defibrillator. A device that checks the heart rhythm and can shock it back to normal.' },
  { key: 'fa-rice', term: 'RICE', domain: FA, names: ['rice'], def: 'Rest, Ice, Compression, Elevation. Basic care for sprains and strains.' },
  { key: 'fa-sprain', term: 'Sprain', domain: FA, names: ['sprain', 'sprains'], def: 'A stretched or torn ligament, often at the ankle or wrist.' },
  { key: 'fa-splint', term: 'Splint', domain: FA, names: ['splint', 'splinting'], def: 'A rigid support tied along an injured limb so it cannot move.' },
  { key: 'fa-heat-exhaustion', term: 'Heat exhaustion', domain: FA, names: ['heat exhaustion'], def: 'Overheating with heavy sweating, cool clammy skin and nausea. Cool down and sip water.' },
  { key: 'fa-heatstroke', term: 'Heatstroke', domain: FA, names: ['heatstroke'], def: 'A life-threatening rise in body temperature with hot skin and confusion. Call 911 and cool fast.' },
  { key: 'fa-hypothermia', term: 'Hypothermia', domain: FA, names: ['hypothermia'], def: 'Dangerously low body temperature. Signs include shivering, slurred speech and clumsiness.' },
];
