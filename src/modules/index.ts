import { carCare } from './carCare';
import { firstAid } from './firstAid';
import { homeFixes } from './homeFixes';
import { kitchen } from './kitchen';
import { navigation } from './navigation';
import { grill } from './grill';
import { knots } from './knots';
import { manualDriving } from './manualDriving';
import { toolsDiy } from './toolsDiy';
import type { ModuleDef, QuizQuestion, Unit } from './types';

/** How many review questions the final exam draws. */
export const FINAL_QUIZ_COUNT = 12;
/** Combined score (quiz accuracy and gauntlet average) needed to pass a final exam. */
export const FINAL_PASS = 60;

/** Turn a module's `final` definition into its last unit: a mixed review quiz plus a minigame gauntlet. */
function withFinal(mod: ModuleDef): ModuleDef {
  if (!mod.final || mod.units.some((u) => u.final)) return mod;
  const f = mod.final;
  const [first, ...rest] = f.gauntlet;
  const final: Unit = {
    id: `${mod.id}-final`,
    title: f.title,
    subtitle: f.subtitle,
    xpReward: 100,
    final: true,
    lessons: [
      {
        id: `${mod.id}-final-intro`,
        title: 'Final exam',
        body: `Everything from ${mod.title} in one run: ${FINAL_QUIZ_COUNT} mixed questions, then ${f.gauntlet.length} minigames back to back.`,
        points: ['Questions from every unit', `${f.gauntlet.length} minigames in a row`, `Earn the ${mod.patchLabel} patch`],
        tip: `Score ${FINAL_PASS}% overall to pass. Wrong answers burn fuel.`,
        artVariant: 1,
      },
    ],
    quiz: f.quiz,
    challenge: first,
    gauntlet: rest,
  };
  return { ...mod, units: [...mod.units, final] };
}

export const modules: ModuleDef[] = [
  manualDriving,
  carCare,
  toolsDiy,
  grill,
  knots,
  firstAid,
  homeFixes,
  kitchen,
  navigation,
].map(withFinal);

export function getModule(moduleId: string): ModuleDef | undefined {
  return modules.find((m) => m.id === moduleId);
}

export function getUnit(moduleId: string, unitId: string): { module: ModuleDef; unit: Unit } | undefined {
  const module = getModule(moduleId);
  if (!module) return undefined;
  const unit = module.units.find((u) => u.id === unitId);
  if (!unit) return undefined;
  return { module, unit };
}

function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Questions for a final exam run: at least one from every regular unit, the rest drawn at random
 * from the whole module (the final's own cross-unit questions included), shuffled.
 */
export function drawFinalQuiz(mod: ModuleDef, count = FINAL_QUIZ_COUNT): QuizQuestion[] {
  const regular = mod.units.filter((u) => !u.final);
  const finalUnit = mod.units.find((u) => u.final);
  const picked = new Map<string, QuizQuestion>();
  for (const u of regular) {
    const q = shuffle(u.quiz)[0];
    if (q && picked.size < count) picked.set(q.id, q);
  }
  // make sure a couple of the cross-unit questions always show up
  for (const q of shuffle(finalUnit?.quiz ?? []).slice(0, 2)) if (picked.size < count) picked.set(q.id, q);
  const rest = shuffle([...regular.flatMap((u) => u.quiz), ...(finalUnit?.quiz ?? [])]);
  for (const q of rest) {
    if (picked.size >= count) break;
    if (!picked.has(q.id)) picked.set(q.id, q);
  }
  return shuffle([...picked.values()]);
}

export type { ModuleDef, Unit } from './types';
