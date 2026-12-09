/**
 * Shared shape for arcade variants. Each game folder exports a list of these
 * (plus game-specific params) from its own `variants.ts`; `src/practice/scenarios.ts`
 * turns them into Arcade / doomscroll entries.
 */
export type VariantMeta = {
  /** unique within the game, kebab-case */
  id: string;
  title: string;
  /** one line, shown on cards */
  blurb: string;
  /** 1-2 words, shown big on the card art */
  tag: string;
  /** 1 easy, 2 medium, 3 hard */
  difficulty: 1 | 2 | 3;
};

export function findVariant<T extends VariantMeta>(list: T[], id: string | undefined): T | undefined {
  return id ? list.find((v) => v.id === id) : undefined;
}
