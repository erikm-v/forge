import { useMemo } from 'react';
import { findVariant } from '../variants';
import type { GameResult } from '../types';
import { caulkVariants, type CaulkVariant } from './variants';
import { SceneRunner, type RunnerMeta, type SceneDef } from './runner';
import { freshJoint, jointDown, jointHud, jointInfo, jointMove, jointTick, jointUp, type JointSim } from './jointSim';
import { freshFaucet, faucetDown, faucetHud, faucetInfo, faucetMove, faucetTick, faucetUp, type FaucetSim } from './faucetSim';
import { JointArt } from './jointArt';
import { FaucetArt } from './faucetArt';
import { CaulkDemo } from './CaulkDemo';

type Props = { variant?: string; title: string; instruction: string; onComplete: (r: GameResult) => void };

function jointDef(vr?: CaulkVariant): SceneDef<JointSim> {
  return {
    fresh: () => freshJoint(vr),
    down: jointDown,
    move: jointMove,
    up: jointUp,
    tick: jointTick,
    hud: jointHud,
    info: jointInfo,
    Art: JointArt,
    bg: '#1E252C',
  };
}

function faucetDef(vr?: CaulkVariant): SceneDef<FaucetSim> {
  return {
    fresh: () => freshFaucet(vr),
    down: faucetDown,
    move: faucetMove,
    up: faucetUp,
    tick: faucetTick,
    hud: faucetHud,
    info: faucetInfo,
    Art: FaucetArt,
    bg: '#1E252C',
  };
}

export function CaulkGame({ variant, title, instruction, onComplete }: Props) {
  const vr = findVariant(caulkVariants, variant);
  const faucet = vr?.scene === 'faucet';
  const def = useMemo(() => (faucet ? faucetDef(vr) : jointDef(vr)), [faucet, vr]);
  const meta: RunnerMeta = {
    kicker: vr ? `LEAKS & CAULK \u00b7 ${vr.tag.toUpperCase()}` : 'LEAKS & CAULK',
    title: vr?.title ?? title,
    bullets: vr?.bullets
      ? [...vr.bullets.slice(0, 2), faucet ? 'Rebuild in reverse order' : 'Steady bead, then no water until cured']
      : ['Strip old caulk, clean, let it dry fully', 'Tape, cut the nozzle at 45\u00b0, run a steady bead', instruction || 'Tool it wet, pull tape wet, then cure'],
    demo: (done) => <CaulkDemo mode={faucet ? 'faucet' : 'joint'} done={done} />,
    cta: faucet ? 'Grab the tools' : 'Start the job',
    winTitle: faucet ? 'Drip fixed' : 'Sealed tight',
    failTitle: faucet ? 'Water won' : 'Seal failed',
    winNote: vr?.winNote ?? (faucet ? 'Shut off, relieve, plug, strip, match, rebuild in reverse.' : 'Clean, dry, steady bead, tool wet, cure fully.'),
    failNote: faucet ? 'Stop valves shut and pressure relieved before anything comes apart.' : 'No water on fresh caulk until the label cure time.',
    timeLimit: vr?.timeLimit,
    maxMistakes: vr?.maxMistakes,
    accent: '#A98BF5',
    hook: '__forgeCaulk',
  };
  // SceneRunner is generic; the two defs have different sim types
  return faucet ? (
    <SceneRunner key="f" def={def as SceneDef<FaucetSim>} meta={meta} onComplete={onComplete} />
  ) : (
    <SceneRunner key="j" def={def as SceneDef<JointSim>} meta={meta} onComplete={onComplete} />
  );
}
