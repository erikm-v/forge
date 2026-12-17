import type { VariantMeta } from '../variants';

/** Game-specific knobs. Every field optional: undefined = base game behaviour. */
export type TourniquetVariant = VariantMeta & {
  /** brief-card bullets (1-2 short lines stating the twist) */
  bullets?: string[];
};

export const tourniquetVariants: TourniquetVariant[] = [];
