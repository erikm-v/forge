import { useMemo } from 'react';
import { findVariant } from '../variants';
import type { GameResult } from '../types';
import { doorVariants, type DoorVariant } from './variants';
import { SceneRunner, type RunnerMeta, type SceneDef } from '../caulk/runner';
import { doorDown, doorHud, doorInfo, doorMove, doorTick, doorUp, freshDoor, type DoorSim } from './doorSim';
import { bulbDown, bulbHud, bulbInfo, bulbMove, bulbTick, bulbUp, freshBulb, type BulbSim } from './bulbSim';
import { alarmDown, alarmHud, alarmInfo, alarmMove, alarmTick, alarmUp, freshAlarm, type AlarmSim } from './alarmSim';
import { DoorArt } from './doorArt';
import { BulbArt } from './bulbArt';
import { AlarmArt } from './alarmArt';
import { DoorDemo } from './DoorDemo';

type Props = { variant?: string; title: string; instruction: string; onComplete: (r: GameResult) => void };

const doorDef = (vr?: DoorVariant): SceneDef<DoorSim> => ({
  fresh: () => freshDoor(vr),
  down: doorDown,
  move: doorMove,
  up: doorUp,
  tick: doorTick,
  hud: doorHud,
  info: doorInfo,
  Art: DoorArt,
});
const bulbDef = (vr?: DoorVariant): SceneDef<BulbSim> => ({
  fresh: () => freshBulb(vr),
  down: bulbDown,
  move: bulbMove,
  up: bulbUp,
  tick: bulbTick,
  hud: bulbHud,
  info: bulbInfo,
  Art: BulbArt,
});
const alarmDef = (vr?: DoorVariant): SceneDef<AlarmSim> => ({
  fresh: () => freshAlarm(vr),
  down: alarmDown,
  move: alarmMove,
  up: alarmUp,
  tick: alarmTick,
  hud: alarmHud,
  info: alarmInfo,
  Art: AlarmArt,
});

export function DoorGame({ variant, title, instruction, onComplete }: Props) {
  const vr = findVariant(doorVariants, variant);
  const scene = vr?.scene ?? 'door';
  const defs = useMemo(() => ({ door: doorDef(vr), bulb: bulbDef(vr), alarm: alarmDef(vr) }), [vr]);
  const copy = {
    door: {
      bullets: ['Swing it, then read the gaps around the door', 'Snug the top hinge screws. Stripped? Long screw into the stud', instruction || 'Squeaky pin: one hinge at a time, grease it'],
      cta: 'Grab the screwdriver',
      win: 'Swings true',
      fail: 'Door dropped',
      winNote: 'Tight at the top latch corner = loose top hinge. Snug, never strip.',
      failNote: 'One hinge pin out at a time. Snug screws, never strip them.',
    },
    bulb: {
      bullets: ['Switch off, let it cool', 'Never exceed the fixture MAX watts', 'Hand-snug, then test'],
      cta: 'Get the step stool',
      win: 'Let there be light',
      fail: 'Lights out',
      winNote: 'Off, cool, under the MAX, snug.',
      failNote: 'Off and cool before you touch it.',
    },
    alarm: {
      bullets: ['Smoke: every bedroom, outside sleeping areas, every level', 'Test monthly. Chirp = change the battery', 'Replace smoke alarms 10 years after the date'],
      cta: 'Get the ladder',
      win: 'House protected',
      fail: 'Alarm fail',
      winNote: 'Test monthly. New battery yearly, or a 10-year sealed unit.',
      failNote: 'Every bedroom, outside sleeping areas, every level.',
    },
  }[scene];
  const meta: RunnerMeta = {
    kicker: vr ? `DOORS & FIXTURES \u00b7 ${vr.tag.toUpperCase()}` : 'DOORS & FIXTURES',
    title: vr?.title ?? title,
    bullets: vr?.bullets ? [...vr.bullets.slice(0, 2), copy.bullets[2]] : copy.bullets,
    demo: (done) => <DoorDemo mode={scene} done={done} />,
    cta: copy.cta,
    winTitle: copy.win,
    failTitle: copy.fail,
    winNote: vr?.winNote ?? copy.winNote,
    failNote: copy.failNote,
    timeLimit: vr?.timeLimit,
    maxMistakes: vr?.maxMistakes,
    accent: '#A98BF5',
    hook: '__forgeDoor',
  };
  if (scene === 'bulb') return <SceneRunner key="b" def={defs.bulb} meta={meta} onComplete={onComplete} />;
  if (scene === 'alarm') return <SceneRunner key="a" def={defs.alarm} meta={meta} onComplete={onComplete} />;
  return <SceneRunner key="d" def={defs.door} meta={meta} onComplete={onComplete} />;
}
