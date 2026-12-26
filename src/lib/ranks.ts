export type Rank = { id: string; name: string; min: number; color: string; dark: string };

/** Course units give ~675 XP in total; practice and arcade keep it climbing after that. */
export const RANKS: Rank[] = [
  { id: 'rookie', name: 'Rookie', min: 0, color: '#9AA6B2', dark: '#5D6B78' },
  { id: 'apprentice', name: 'Apprentice', min: 60, color: '#B8793C', dark: '#7A4A1E' },
  { id: 'handyman', name: 'Handyman', min: 150, color: '#7BC62D', dark: '#55901A' },
  { id: 'journeyman', name: 'Journeyman', min: 300, color: '#3A9EE8', dark: '#22709F' },
  { id: 'craftsman', name: 'Craftsman', min: 500, color: '#B07CFF', dark: '#7448C2' },
  { id: 'artisan', name: 'Artisan', min: 800, color: '#FF7A1A', dark: '#C2510A' },
  { id: 'master', name: 'Master', min: 1200, color: '#FFC93C', dark: '#C99412' },
  { id: 'grandmaster', name: 'Grandmaster', min: 1800, color: '#FF5A7A', dark: '#B0304E' },
];

export function rankIndex(xp: number): number {
  let i = 0;
  for (let k = 0; k < RANKS.length; k++) if (xp >= RANKS[k].min) i = k;
  return i;
}

export function rankInfo(xp: number) {
  const index = rankIndex(xp);
  const rank = RANKS[index];
  const next = RANKS[index + 1] ?? null;
  const progress = next ? (xp - rank.min) / (next.min - rank.min) : 1;
  return { index, rank, next, progress: Math.max(0, Math.min(1, progress)), toNext: next ? next.min - xp : 0 };
}
