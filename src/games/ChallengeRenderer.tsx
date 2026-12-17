import { GlossaryDomain } from '../components/Glossary';
import type { Challenge, MiniKind } from '../modules/types';
import { IdentifyGame } from './challenges/IdentifyGame';
import { SequenceGame } from './challenges/SequenceGame';
import { DrillGame } from './drill/DrillGame';
import { ManualDrivingGame } from './drive/ManualDrivingGame';
import { GrillGame } from './grill/GrillGame';
import { JumpStartGame } from './jump/JumpStartGame';
import { KnotGame } from './knot/KnotGame';
import { TireChangeGame } from './tire/TireChangeGame';
import { HitchGame } from './hitch/HitchGame';
import { FireGame } from './fire/FireGame';
import { FluidsGame } from './fluids/FluidsGame';
import { ZonesGame } from './zones/ZonesGame';
import { FlareGame } from './flare/FlareGame';
import { ToolsGame } from './tools/ToolsGame';
import { MeasureGame } from './measure/MeasureGame';
import { SortGame } from './data/SortGame';
import { MatchGame } from './data/MatchGame';
import { GaugeGame } from './data/GaugeGame';
import { RapidGame } from './data/RapidGame';
import { OddOneGame } from './data/OddOneGame';
import { DashGame } from './dash/DashGame';
import { TreadGame } from './tread/TreadGame';
import { ProbeGame } from './probe/ProbeGame';
import { StormGame } from './storm/StormGame';
import { SceneGame } from './scene/SceneGame';
import { TourniquetGame } from './tourniquet/TourniquetGame';
import { BurnGame } from './burn/BurnGame';
import { CprGame } from './cpr/CprGame';
import { SplintGame } from './splint/SplintGame';
import { ShutoffGame } from './shutoff/ShutoffGame';
import { BreakerGame } from './breaker/BreakerGame';
import { PlungerGame } from './plunger/PlungerGame';
import { CaulkGame } from './caulk/CaulkGame';
import { DoorGame } from './door/DoorGame';
import { TopoGame } from './topo/TopoGame';
import { CompassGame } from './compass/CompassGame';
import { BearingGame } from './bearing/BearingGame';
import { SkyGame } from './sky/SkyGame';
import { LostGame } from './lost/LostGame';
import type { GameResult } from './types';

type Props = { challenge: Challenge; accent: string; moduleId: string; onComplete: (r: GameResult) => void };

const MINI: MiniKind[] = ['hitch', 'fire', 'fluids', 'zones', 'flare', 'tools', 'measure', 'dash', 'tread', 'probe', 'storm', 'scene', 'tourniquet', 'burn', 'cpr', 'splint', 'shutoff', 'breaker', 'plunger', 'caulk', 'door', 'topo', 'compass', 'bearing', 'sky', 'lost'];

const DATA_TITLES: Record<string, string> = {
  sort: 'Bin Sort',
  match: 'Pair Up',
  gauge: 'Dial It In',
  rapid: 'Rapid Fire',
  oddone: 'Odd One Out',
  sequence: 'In Order',
  identify: 'Spot Them',
};

/** Short game-type label for a challenge, shown on the final-exam round cards. */
export function gameLabel(challenge: Challenge) {
  return DATA_TITLES[challenge.kind] ?? 'Hands-on';
}

export function isArcade(challenge: Challenge) {
  return (
    challenge.kind === 'drive' ||
    challenge.kind === 'grill' ||
    challenge.kind === 'drill' ||
    challenge.kind === 'knot' ||
    challenge.kind === 'jump' ||
    challenge.kind === 'tire' ||
    MINI.includes(challenge.kind as MiniKind)
  );
}

function renderChallenge({ challenge, accent, moduleId, onComplete }: Props) {
  switch (challenge.kind) {
    case 'drive':
      return <ManualDrivingGame mission={challenge.mission} onComplete={onComplete} />;
    case 'grill':
      return <GrillGame variant={challenge.variant} title={challenge.title} instruction={challenge.instruction} onComplete={onComplete} />;
    case 'drill':
      return <DrillGame variant={challenge.variant} title={challenge.title} instruction={challenge.instruction} onComplete={onComplete} />;
    case 'knot':
      return <KnotGame challenge={challenge} onComplete={onComplete} />;
    case 'jump':
      return <JumpStartGame variant={challenge.variant} title={challenge.title} instruction={challenge.instruction} onComplete={onComplete} />;
    case 'tire':
      return <TireChangeGame variant={challenge.variant} title={challenge.title} instruction={challenge.instruction} onComplete={onComplete} />;
    case 'hitch':
      return <HitchGame variant={challenge.variant} title={challenge.title} instruction={challenge.instruction} onComplete={onComplete} />;
    case 'fire':
      return <FireGame variant={challenge.variant} title={challenge.title} instruction={challenge.instruction} onComplete={onComplete} />;
    case 'fluids':
      return <FluidsGame variant={challenge.variant} title={challenge.title} instruction={challenge.instruction} onComplete={onComplete} />;
    case 'zones':
      return <ZonesGame variant={challenge.variant} title={challenge.title} instruction={challenge.instruction} onComplete={onComplete} />;
    case 'flare':
      return <FlareGame variant={challenge.variant} title={challenge.title} instruction={challenge.instruction} onComplete={onComplete} />;
    case 'tools':
      return <ToolsGame variant={challenge.variant} title={challenge.title} instruction={challenge.instruction} onComplete={onComplete} />;
    case 'measure':
      return <MeasureGame variant={challenge.variant} title={challenge.title} instruction={challenge.instruction} onComplete={onComplete} />;
    case 'dash':
      return <DashGame variant={challenge.variant} title={challenge.title} instruction={challenge.instruction} onComplete={onComplete} />;
    case 'tread':
      return <TreadGame variant={challenge.variant} title={challenge.title} instruction={challenge.instruction} onComplete={onComplete} />;
    case 'probe':
      return <ProbeGame variant={challenge.variant} title={challenge.title} instruction={challenge.instruction} onComplete={onComplete} />;
    case 'storm':
      return <StormGame variant={challenge.variant} title={challenge.title} instruction={challenge.instruction} onComplete={onComplete} />;
    case 'scene':
      return <SceneGame variant={challenge.variant} title={challenge.title} instruction={challenge.instruction} onComplete={onComplete} />;
    case 'tourniquet':
      return <TourniquetGame variant={challenge.variant} title={challenge.title} instruction={challenge.instruction} onComplete={onComplete} />;
    case 'burn':
      return <BurnGame variant={challenge.variant} title={challenge.title} instruction={challenge.instruction} onComplete={onComplete} />;
    case 'cpr':
      return <CprGame variant={challenge.variant} title={challenge.title} instruction={challenge.instruction} onComplete={onComplete} />;
    case 'splint':
      return <SplintGame variant={challenge.variant} title={challenge.title} instruction={challenge.instruction} onComplete={onComplete} />;
    case 'shutoff':
      return <ShutoffGame variant={challenge.variant} title={challenge.title} instruction={challenge.instruction} onComplete={onComplete} />;
    case 'breaker':
      return <BreakerGame variant={challenge.variant} title={challenge.title} instruction={challenge.instruction} onComplete={onComplete} />;
    case 'plunger':
      return <PlungerGame variant={challenge.variant} title={challenge.title} instruction={challenge.instruction} onComplete={onComplete} />;
    case 'caulk':
      return <CaulkGame variant={challenge.variant} title={challenge.title} instruction={challenge.instruction} onComplete={onComplete} />;
    case 'door':
      return <DoorGame variant={challenge.variant} title={challenge.title} instruction={challenge.instruction} onComplete={onComplete} />;
    case 'topo':
      return <TopoGame variant={challenge.variant} title={challenge.title} instruction={challenge.instruction} onComplete={onComplete} />;
    case 'compass':
      return <CompassGame variant={challenge.variant} title={challenge.title} instruction={challenge.instruction} onComplete={onComplete} />;
    case 'bearing':
      return <BearingGame variant={challenge.variant} title={challenge.title} instruction={challenge.instruction} onComplete={onComplete} />;
    case 'sky':
      return <SkyGame variant={challenge.variant} title={challenge.title} instruction={challenge.instruction} onComplete={onComplete} />;
    case 'lost':
      return <LostGame variant={challenge.variant} title={challenge.title} instruction={challenge.instruction} onComplete={onComplete} />;
    case 'sequence':
      return <SequenceGame challenge={challenge} accent={accent} moduleId={moduleId} onComplete={onComplete} />;
    case 'identify':
      return <IdentifyGame challenge={challenge} accent={accent} moduleId={moduleId} onComplete={onComplete} />;
    case 'sort':
      return <SortGame challenge={challenge} accent={accent} moduleId={moduleId} onComplete={onComplete} />;
    case 'match':
      return <MatchGame challenge={challenge} accent={accent} moduleId={moduleId} onComplete={onComplete} />;
    case 'gauge':
      return <GaugeGame challenge={challenge} accent={accent} moduleId={moduleId} onComplete={onComplete} />;
    case 'rapid':
      return <RapidGame challenge={challenge} accent={accent} moduleId={moduleId} onComplete={onComplete} />;
    case 'oddone':
      return <OddOneGame challenge={challenge} accent={accent} moduleId={moduleId} onComplete={onComplete} />;
  }
}

export function ChallengeRenderer(props: Props) {
  return <GlossaryDomain.Provider value={props.moduleId}>{renderChallenge(props)}</GlossaryDomain.Provider>;
}
