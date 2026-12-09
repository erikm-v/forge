import { modules } from '../modules';
import type { QuizQuestion } from '../modules/types';

export type PracticeCard = {
  id: string;
  moduleId: string;
  unitId: string;
  unitTitle: string;
  skillKey: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
};

/** Flatten every quiz in the curriculum into a practice pool. */
export function buildPracticePool(): PracticeCard[] {
  const out: PracticeCard[] = [];
  for (const mod of modules) {
    for (const unit of mod.units) {
      for (const q of unit.quiz) {
        out.push(cardFromQuiz(mod.id, unit.id, unit.title, q));
      }
    }
  }
  return out;
}

function cardFromQuiz(moduleId: string, unitId: string, unitTitle: string, q: QuizQuestion): PracticeCard {
  return {
    id: `${moduleId}/${unitId}/${q.id}`,
    moduleId,
    unitId,
    unitTitle,
    skillKey: `${moduleId}:${unitId}`,
    prompt: q.prompt,
    options: q.options,
    correctIndex: q.correctIndex,
    explanation: q.explanation,
  };
}

export function shuffle<T>(arr: T[], seed?: number): T[] {
  const a = arr.slice();
  let s = seed ?? Date.now() % 1e9;
  for (let i = a.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) % 4294967296;
    const j = Math.floor((s / 4294967296) * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Build a doomscroll deck: weakness-biased first, then fresh random fills.
 * `stats` maps skillKey -> { right, wrong }.
 */
export function deckForSession(
  pool: PracticeCard[],
  stats: Record<string, { right: number; wrong: number }>,
  count = 24,
): PracticeCard[] {
  const scored = pool.map((c) => {
    const st = stats[c.skillKey] ?? { right: 0, wrong: 0 };
    const total = st.right + st.wrong;
    const missRate = total === 0 ? 0.35 : st.wrong / total;
    const unseenBoost = total === 0 ? 0.15 : 0;
    return { c, weight: missRate + unseenBoost + Math.random() * 0.2 };
  });
  scored.sort((a, b) => b.weight - a.weight);
  const picked: PracticeCard[] = [];
  const seen = new Set<string>();
  for (const row of scored) {
    if (picked.length >= count) break;
    if (seen.has(row.c.id)) continue;
    picked.push(row.c);
    seen.add(row.c.id);
  }
  // if pool is small, recycle shuffled leftovers
  if (picked.length < count) {
    for (const c of shuffle(pool)) {
      if (picked.length >= count) break;
      picked.push(c);
    }
  }
  return shuffle(picked);
}

export function skillLabel(skillKey: string): string {
  const [moduleId, unitId] = skillKey.split(':');
  const mod = modules.find((m) => m.id === moduleId);
  const unit = mod?.units.find((u) => u.id === unitId);
  if (mod && unit) return `${mod.shortTitle}: ${unit.title}`;
  return skillKey;
}
