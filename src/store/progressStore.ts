import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { modules } from '../modules';

export const MAX_FUEL = 5;
const FUEL_REFILL_MS = 30 * 60 * 1000;
export const DAILY_XP_GOAL = 60;
export const DAILY_UNITS_GOAL = 2;

export type UnitStatus = 'locked' | 'available' | 'completed';

type UnitProgress = {
  status: UnitStatus;
  score: number;
  stars?: number;
  completedAt?: string;
};

type ModuleProgressMap = Record<string, Record<string, UnitProgress>>;

export type SkillStat = { right: number; wrong: number };

type ProgressState = {
  xp: number;
  streakCount: number;
  lastActiveDate: string | null;
  fuel: number;
  lastFuelRefillAt: number;
  patches: string[];
  moduleProgress: ModuleProgressMap;
  dailyDate: string | null;
  dailyXp: number;
  dailyUnits: number;
  /** Per-skill practice stats for weakness feed. Key: moduleId:unitId */
  skillStats: Record<string, SkillStat>;
  practiceAnswered: number;
  /** Best stars per arcade variant (scenario id) */
  scenarioBest: Record<string, number>;
  bestStreak: number;
  /** Daily reminder notification settings (native only). */
  reminderOn: boolean;
  reminderHour: number;
  /** Supabase user this local data belongs to (null = guest data). */
  userId: string | null;
  isGuest: boolean;
  hydrated: boolean;
  setReminder: (on: boolean, hour?: number) => void;
  setUserId: (id: string | null) => void;
  /** Wipe local progress (used on sign-out so the next person on a shared device starts clean). */
  resetProgress: () => void;
  setHydrated: (v: boolean) => void;
  setGuest: (v: boolean) => void;
  refillFuel: () => void;
  burnFuel: () => void;
  recordActivityDay: () => void;
  recordPractice: (skillKey: string, correct: boolean) => void;
  recordScenario: (scenarioId: string, stars: number) => void;
  completeUnit: (moduleId: string, unitId: string, score: number, stars: number) => Promise<number>;
  getUnit: (moduleId: string, unitId: string) => UnitProgress | undefined;
};

/** Local calendar day (not UTC) so streaks roll over at the player's midnight. */
function dayKey(d: Date) {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export function todayKey() {
  return dayKey(new Date());
}

function yesterdayKey() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return dayKey(d);
}

/** The streak as it stands right now: a missed day means it has already lapsed. */
export function liveStreak(streakCount: number, lastActiveDate: string | null) {
  if (!lastActiveDate) return 0;
  return lastActiveDate === todayKey() || lastActiveDate === yesterdayKey() ? streakCount : 0;
}

export function useLiveStreak() {
  const c = useProgressStore((s) => s.streakCount);
  const l = useProgressStore((s) => s.lastActiveDate);
  return liveStreak(c, l);
}

function buildInitialProgress(): ModuleProgressMap {
  const map: ModuleProgressMap = {};
  for (const mod of modules) {
    map[mod.id] = {};
    mod.units.forEach((unit, index) => {
      map[mod.id][unit.id] = { status: index === 0 ? 'available' : 'locked', score: 0 };
    });
  }
  return map;
}

export const useProgressStore = create<ProgressState>()(
  persist(
    (set, get) => ({
      xp: 0,
      streakCount: 0,
      lastActiveDate: null,
      fuel: MAX_FUEL,
      lastFuelRefillAt: Date.now(),
      patches: [],
      moduleProgress: buildInitialProgress(),
      dailyDate: null,
      dailyXp: 0,
      dailyUnits: 0,
      skillStats: {},
      practiceAnswered: 0,
      scenarioBest: {},
      bestStreak: 0,
      reminderOn: false,
      reminderHour: 19,
      userId: null,
      isGuest: true,
      hydrated: false,
      setReminder: (on, hour) => set((st) => ({ reminderOn: on, reminderHour: hour ?? st.reminderHour })),
      setUserId: (id) => set({ userId: id }),
      resetProgress: () =>
        set({
          xp: 0,
          streakCount: 0,
          bestStreak: 0,
          lastActiveDate: null,
          fuel: MAX_FUEL,
          lastFuelRefillAt: Date.now(),
          patches: [],
          moduleProgress: buildInitialProgress(),
          dailyDate: null,
          dailyXp: 0,
          dailyUnits: 0,
          skillStats: {},
          practiceAnswered: 0,
          scenarioBest: {},
        }),
      setHydrated: (v) => set({ hydrated: v }),
      setGuest: (v) => set({ isGuest: v }),

      recordPractice: (skillKey, correct) => {
        get().recordActivityDay();
        set((state) => {
          const prev = state.skillStats[skillKey] ?? { right: 0, wrong: 0 };
          const next = {
            right: prev.right + (correct ? 1 : 0),
            wrong: prev.wrong + (correct ? 0 : 1),
          };
          return {
            skillStats: { ...state.skillStats, [skillKey]: next },
            practiceAnswered: state.practiceAnswered + 1,
            xp: state.xp + (correct ? 2 : 0),
            dailyDate: todayKey(),
            dailyXp: (state.dailyDate === todayKey() ? state.dailyXp : 0) + (correct ? 2 : 0),
          };
        });
      },

      recordScenario: (scenarioId, stars) => {
        get().recordActivityDay();
        set((state) => {
          const prev = state.scenarioBest?.[scenarioId] ?? 0;
          const first = stars > 0 && prev === 0;
          const xpGain = first ? 15 : stars > prev ? 5 : 0;
          return {
            scenarioBest: { ...state.scenarioBest, [scenarioId]: Math.max(prev, stars) },
            xp: state.xp + xpGain,
            dailyDate: todayKey(),
            dailyXp: (state.dailyDate === todayKey() ? state.dailyXp : 0) + xpGain,
          };
        });
      },

      refillFuel: () => {
        const { fuel, lastFuelRefillAt } = get();
        if (fuel >= MAX_FUEL) {
          set({ lastFuelRefillAt: Date.now() });
          return;
        }
        const gained = Math.floor((Date.now() - lastFuelRefillAt) / FUEL_REFILL_MS);
        if (gained <= 0) return;
        set({
          fuel: Math.min(MAX_FUEL, fuel + gained),
          lastFuelRefillAt: lastFuelRefillAt + gained * FUEL_REFILL_MS,
        });
      },

      burnFuel: () => {
        const { fuel } = get();
        if (fuel >= MAX_FUEL) set({ lastFuelRefillAt: Date.now() });
        set({ fuel: Math.max(0, fuel - 1) });
      },

      recordActivityDay: () => {
        const today = todayKey();
        const { lastActiveDate, streakCount } = get();
        if (lastActiveDate === today) return;
        const next = lastActiveDate === yesterdayKey() ? streakCount + 1 : 1;
        set((st) => ({ streakCount: next, bestStreak: Math.max(st.bestStreak ?? 0, next), lastActiveDate: today }));
      },

      getUnit: (moduleId, unitId) => get().moduleProgress[moduleId]?.[unitId],

      completeUnit: async (moduleId, unitId, score, stars) => {
        const mod = modules.find((m) => m.id === moduleId);
        if (!mod) return 0;
        const unitIndex = mod.units.findIndex((u) => u.id === unitId);
        if (unitIndex < 0) return 0;
        const unit = mod.units[unitIndex];
        const prev = get().moduleProgress[moduleId]?.[unitId];
        const firstClear = prev?.status !== 'completed';
        const xpGain = firstClear ? unit.xpReward : Math.round(unit.xpReward / 3);

        get().recordActivityDay();

        set((state) => {
          const today = todayKey();
          const sameDay = state.dailyDate === today;
          const moduleProgress = { ...state.moduleProgress };
          const units = { ...moduleProgress[moduleId] };
          units[unitId] = {
            status: 'completed',
            score: Math.max(score, prev?.score ?? 0),
            stars: Math.max(stars, prev?.stars ?? 0),
            completedAt: new Date().toISOString(),
          };
          const next = mod.units[unitIndex + 1];
          if (next && units[next.id]?.status === 'locked') {
            units[next.id] = { ...units[next.id], status: 'available' };
          }
          moduleProgress[moduleId] = units;

          const allDone = mod.units.every((u) => units[u.id]?.status === 'completed');
          const patches =
            allDone && !state.patches.includes(mod.patchLabel) ? [...state.patches, mod.patchLabel] : state.patches;

          return {
            moduleProgress,
            xp: state.xp + xpGain,
            patches,
            dailyDate: today,
            dailyXp: (sameDay ? state.dailyXp : 0) + xpGain,
            dailyUnits: (sameDay ? state.dailyUnits : 0) + 1,
          };
        });

        return xpGain;
      },
    }),
    {
      name: 'forge-progress-v2',
      storage: createJSONStorage(() => AsyncStorage),
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        const merged = buildInitialProgress();
        for (const mod of modules) {
          for (const unit of mod.units) {
            const saved = state.moduleProgress?.[mod.id]?.[unit.id];
            if (saved) merged[mod.id][unit.id] = saved;
          }
          // units appended after a player cleared the old last unit must open up
          mod.units.forEach((unit, i) => {
            if (i === 0) return;
            const prev = merged[mod.id][mod.units[i - 1].id];
            const cur = merged[mod.id][unit.id];
            if (prev?.status === 'completed' && cur?.status === 'locked') merged[mod.id][unit.id] = { ...cur, status: 'available' };
          });
        }
        useProgressStore.setState({ moduleProgress: merged, hydrated: true });
      },
      partialize: (s) => ({
        xp: s.xp,
        streakCount: s.streakCount,
        lastActiveDate: s.lastActiveDate,
        fuel: s.fuel,
        lastFuelRefillAt: s.lastFuelRefillAt,
        patches: s.patches,
        moduleProgress: s.moduleProgress,
        dailyDate: s.dailyDate,
        dailyXp: s.dailyXp,
        dailyUnits: s.dailyUnits,
        skillStats: s.skillStats,
        practiceAnswered: s.practiceAnswered,
        scenarioBest: s.scenarioBest,
        bestStreak: s.bestStreak,
        reminderOn: s.reminderOn,
        reminderHour: s.reminderHour,
        userId: s.userId,
      }),
    }
  )
);

/** Softest skills first (highest miss rate with enough samples). */
export function weakestSkills(stats: Record<string, SkillStat>, limit = 5) {
  return Object.entries(stats)
    .map(([key, st]) => {
      const total = st.right + st.wrong;
      return { key, ...st, total, missRate: total ? st.wrong / total : 0 };
    })
    .filter((s) => s.total >= 1)
    .sort((a, b) => b.missRate - a.missRate || b.wrong - a.wrong)
    .slice(0, limit);
}

export function useDaily() {
  const dailyDate = useProgressStore((s) => s.dailyDate);
  const dailyXp = useProgressStore((s) => s.dailyXp);
  const dailyUnits = useProgressStore((s) => s.dailyUnits);
  const today = todayKey();
  return {
    xp: dailyDate === today ? dailyXp : 0,
    units: dailyDate === today ? dailyUnits : 0,
  };
}

export function nextUnit(moduleProgress: ModuleProgressMap) {
  for (const mod of modules) {
    for (const unit of mod.units) {
      if (moduleProgress[mod.id]?.[unit.id]?.status === 'available') return { moduleId: mod.id, unitId: unit.id };
    }
  }
  return { moduleId: modules[0].id, unitId: modules[0].units[0].id };
}

export function mastery(moduleProgress: ModuleProgressMap, moduleId: string) {
  const mod = modules.find((m) => m.id === moduleId);
  if (!mod) return 0;
  const done = mod.units.filter((u) => moduleProgress[moduleId]?.[u.id]?.status === 'completed').length;
  return done / mod.units.length;
}
