/** Animated lesson diagrams, rendered by src/components/lesson/LessonVisual.tsx. */
export type LessonVisualId =
  // manual driving
  | 'pedals'
  | 'startEngine'
  | 'bitePoint'
  | 'stall'
  | 'revLaunch'
  | 'shiftGate'
  | 'rideClutch'
  | 'hillRollback'
  | 'hillStart'
  | 'hillStall'
  // car care
  | 'crackLugs'
  | 'jackStar'
  | 'tirePressure'
  | 'dipstick'
  | 'coolant'
  | 'brakeFluid'
  | 'jumpSetup'
  | 'clampOrder'
  | 'clampRemove'
  // tools & DIY
  | 'toolKit'
  | 'drillDriver'
  | 'bitMatch'
  | 'tapeMeasure'
  | 'levelLine'
  | 'tolerance'
  | 'pilotHole'
  | 'studFinder'
  | 'snugScrew'
  // grill
  | 'twoZone'
  | 'lidOven'
  | 'preheat'
  | 'doneness'
  | 'carryover'
  | 'flipRelease'
  | 'flareCause'
  | 'flareMove'
  | 'grillClean'
  // knots & camping
  | 'bowline'
  | 'bowlineHold'
  | 'bowlineCheck'
  | 'cloveHitch'
  | 'tautLine'
  | 'ratedGear'
  | 'fireTriangle'
  | 'fireLays'
  | 'fireOut';

export type LessonSlide = {
  id: string;
  title: string;
  /** One or two short sentences (about 25 words max). */
  body: string;
  /** Up to three short checklist chips (about 7 words each). */
  points?: string[];
  /** Optional one-liner, about 12 words max. */
  tip?: string;
  /** Animated diagram shown as the slide hero (built-in id, or one from an extra visuals file). */
  visual?: LessonVisualId | (string & {});
  /** Fallback craft illustration (0 or 1) when there is no visual. */
  artVariant?: number;
};

export type QuizQuestion = {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
};

export type DriveMission = 'pullaway' | 'pullawayTight' | 'shift' | 'shiftQuick' | 'hill' | 'hillSteep' | 'dragRace' | 'raceClutch' | 'wornClutch' | 'moneyShift' | 'boxOfNeutrals' | 'ecoRun' | 'revMatch' | 'rushHour' | 'towing' | 'blackIce';

export type DriveChallenge = {
  kind: 'drive';
  title: string;
  mission: DriveMission;
};

export type KnotChallenge = {
  kind: 'knot';
  title: string;
  instruction: string;
  /** arcade variant id (see src/games/<game>/variants.ts) */
  variant?: string;
  steps: { id: string; label: string }[];
  correctOrder: string[];
};

export type GrillChallenge = {
  kind: 'grill';
  title: string;
  instruction: string;
  /** arcade variant id (see src/games/<game>/variants.ts) */
  variant?: string;
};

export type DrillChallenge = {
  kind: 'drill';
  title: string;
  instruction: string;
  /** arcade variant id (see src/games/<game>/variants.ts) */
  variant?: string;
};

export type JumpChallenge = {
  kind: 'jump';
  title: string;
  instruction: string;
  /** arcade variant id (see src/games/<game>/variants.ts) */
  variant?: string;
};

export type TireChallenge = {
  kind: 'tire';
  title: string;
  instruction: string;
  /** arcade variant id (see src/games/<game>/variants.ts) */
  variant?: string;
};

/** Newer hands-on minigames that only need a variant id. */
export type MiniKind =
  | 'hitch'
  | 'fire'
  | 'fluids'
  | 'zones'
  | 'flare'
  | 'tools'
  | 'measure'
  | 'dash'
  | 'tread'
  | 'probe'
  | 'storm'
  | 'scene'
  | 'tourniquet'
  | 'burn'
  | 'cpr'
  | 'splint'
  | 'shutoff'
  | 'breaker'
  | 'plunger'
  | 'caulk'
  | 'door'
  | 'topo'
  | 'compass'
  | 'bearing'
  | 'sky'
  | 'lost';

export type MiniChallenge = {
  kind: MiniKind;
  title: string;
  instruction: string;
  /** arcade variant id (see src/games/<game>/variants.ts) */
  variant?: string;
};

export type Challenge =
  | MiniChallenge
  | DriveChallenge
  | KnotChallenge
  | GrillChallenge
  | DrillChallenge
  | JumpChallenge
  | TireChallenge;

export type Unit = {
  id: string;
  title: string;
  subtitle: string;
  xpReward: number;
  lessons: LessonSlide[];
  quiz: QuizQuestion[];
  challenge: Challenge;
  /** Extra rounds played after `challenge` (final exam gauntlet). */
  gauntlet?: Challenge[];
  /** Final exam: quiz is drawn from every unit in the module at play time. */
  final?: boolean;
};

/** The module's last node: a mixed review quiz plus a gauntlet of minigames. */
export type FinalExamDef = {
  title: string;
  subtitle: string;
  /** Extra mixed-review questions that tie units together (added to the drawn pool). */
  quiz: QuizQuestion[];
  /** 3-5 minigames played back to back; mix arcade games and data games. */
  gauntlet: Challenge[];
};

export type ModuleDef = {
  id: string;
  title: string;
  shortTitle: string;
  tagline: string;
  patchLabel: string;
  units: Unit[];
  /** Turned into the final unit by src/modules/index.ts. */
  final?: FinalExamDef;
};
