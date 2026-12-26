import Constants from 'expo-constants';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';
import { modules } from '../../modules';
import { useProgressStore, type SkillStat } from '../../store/progressStore';
import { getSupabase, isSupabaseConfigured } from './client';

WebBrowser.maybeCompleteAuthSession();

export type Provider = 'google' | 'apple';
type Result = { ok: boolean; reason?: string };

const MODULE_IDS = new Set(modules.map((m) => m.id));
const MAX_ID = 40;

/* ------------------------------ merge helpers ------------------------------ */

function maxRecord<T extends number>(a: Record<string, T> = {}, b: Record<string, T> = {}) {
  const out: Record<string, number> = { ...a };
  for (const [k, v] of Object.entries(b)) {
    if (typeof v !== 'number' || !Number.isFinite(v)) continue;
    out[k] = Math.max(out[k] ?? 0, v);
  }
  return out;
}

function mergeStats(a: Record<string, SkillStat> = {}, b: Record<string, SkillStat> = {}) {
  const out: Record<string, SkillStat> = { ...a };
  for (const [k, v] of Object.entries(b)) {
    if (!v || typeof v.right !== 'number' || typeof v.wrong !== 'number') continue;
    const p = out[k] ?? { right: 0, wrong: 0 };
    out[k] = { right: Math.max(p.right, v.right), wrong: Math.max(p.wrong, v.wrong) };
  }
  return out;
}

/** Cloud and device each hold some of the truth: keep the best of both, never lose progress. */
function mergeRemote(profile: Record<string, unknown> | null, rows: Record<string, unknown>[]) {
  const st = useProgressStore.getState();
  const remoteState = (profile?.state ?? {}) as {
    scenarioBest?: Record<string, number>;
    skillStats?: Record<string, SkillStat>;
    practiceAnswered?: number;
  };

  const rLast = (profile?.last_active_date as string | null) ?? null;
  const useRemoteStreak = rLast !== null && (st.lastActiveDate === null || rLast > st.lastActiveDate);
  const patches = Array.from(new Set([...st.patches, ...(((profile?.patches as string[]) ?? []))]));

  const moduleProgress = { ...st.moduleProgress };
  for (const row of rows) {
    const mid = String(row.module_id);
    const uid = String(row.unit_id);
    if (!MODULE_IDS.has(mid) || !moduleProgress[mid]?.[uid]) continue;
    const local = moduleProgress[mid][uid];
    const remoteDone = row.status === 'completed';
    const localDone = local.status === 'completed';
    const done = remoteDone || localDone;
    moduleProgress[mid] = {
      ...moduleProgress[mid],
      [uid]: {
        ...local,
        status: done ? 'completed' : local.status === 'locked' && row.status === 'available' ? 'available' : local.status,
        score: Math.max(local.score ?? 0, Number(row.score) || 0),
        completedAt: local.completedAt ?? (done ? String(row.updated_at) : undefined),
      },
    };
  }
  // A finished unit always opens the next one.
  for (const mod of modules) {
    mod.units.forEach((u, i) => {
      const next = mod.units[i + 1];
      if (next && moduleProgress[mod.id][u.id].status === 'completed' && moduleProgress[mod.id][next.id].status === 'locked') {
        moduleProgress[mod.id][next.id] = { ...moduleProgress[mod.id][next.id], status: 'available' };
      }
    });
  }

  useProgressStore.setState({
    xp: Math.max(st.xp, Number(profile?.xp) || 0),
    streakCount: useRemoteStreak ? Number(profile?.streak_count) || 0 : st.streakCount,
    lastActiveDate: useRemoteStreak ? rLast : st.lastActiveDate,
    bestStreak: Math.max(st.bestStreak ?? 0, Number(profile?.best_streak) || 0, st.streakCount),
    patches,
    moduleProgress,
    scenarioBest: maxRecord(st.scenarioBest, remoteState.scenarioBest),
    skillStats: mergeStats(st.skillStats, remoteState.skillStats),
    practiceAnswered: Math.max(st.practiceAnswered, Number(remoteState.practiceAnswered) || 0),
  });
}

/* --------------------------------- sync ---------------------------------- */

async function currentUser() {
  const supabase = getSupabase();
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.user ?? null;
}

export async function pullProgressFromCloud(): Promise<Result> {
  const supabase = getSupabase();
  const user = await currentUser();
  if (!supabase || !user) return { ok: false, reason: 'Not signed in' };
  const [p, r] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', user.id).maybeSingle(),
    supabase.from('module_progress').select('*').eq('user_id', user.id),
  ]);
  if (p.error || r.error) return { ok: false, reason: (p.error ?? r.error)?.message };
  mergeRemote(p.data, r.data ?? []);
  return { ok: true };
}

export async function syncProgressToCloud(): Promise<Result> {
  if (!isSupabaseConfigured) return { ok: false, reason: 'Cloud sync is not set up' };
  const supabase = getSupabase();
  const user = await currentUser();
  if (!supabase || !user) return { ok: false, reason: 'Not signed in' };

  const s = useProgressStore.getState();
  const { error } = await supabase.from('profiles').upsert({
    id: user.id,
    display_name: null,
    xp: Math.min(s.xp, 200000),
    streak_count: s.streakCount,
    best_streak: s.bestStreak ?? 0,
    last_active_date: s.lastActiveDate,
    patches: s.patches.slice(0, 30),
    state: { scenarioBest: s.scenarioBest, skillStats: s.skillStats, practiceAnswered: s.practiceAnswered },
    updated_at: new Date().toISOString(),
  });
  if (error) return { ok: false, reason: error.message };

  const rows = [];
  for (const mod of modules) {
    for (const unit of mod.units) {
      const prog = s.moduleProgress[mod.id]?.[unit.id];
      if (!prog || prog.status === 'locked') continue;
      rows.push({
        user_id: user.id,
        module_id: mod.id.slice(0, MAX_ID),
        unit_id: unit.id.slice(0, MAX_ID),
        status: prog.status,
        score: Math.max(0, Math.round(prog.score ?? 0)),
        updated_at: prog.completedAt ?? new Date().toISOString(),
      });
    }
  }
  if (rows.length) {
    const { error: e2 } = await supabase.from('module_progress').upsert(rows, { onConflict: 'user_id,module_id,unit_id' });
    if (e2) return { ok: false, reason: e2.message };
  }
  return { ok: true };
}

async function onSignedIn(userId: string) {
  const store = useProgressStore.getState();
  // Different account on this device: never mix the previous person's progress into it.
  if (store.userId && store.userId !== userId) store.resetProgress();
  useProgressStore.setState({ userId, isGuest: false });
  const pulled = await pullProgressFromCloud();
  if (pulled.ok) await syncProgressToCloud();
}

let started = false;
let activeUid: string | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;

/** Call once at app start: restores the session, merges cloud data and keeps it synced. */
export function initAuth() {
  const supabase = getSupabase();
  if (!supabase || started) return;
  started = true;

  const handle = (uid: string | null) => {
    if (uid === activeUid) return;
    activeUid = uid;
    if (uid) void onSignedIn(uid).catch(() => undefined);
    else useProgressStore.setState({ isGuest: true });
  };

  void supabase.auth.getSession().then(({ data }) => handle(data.session?.user.id ?? null));
  supabase.auth.onAuthStateChange((_event, session) => {
    // Defer: calling supabase inside this callback can deadlock the auth lock.
    setTimeout(() => handle(session?.user.id ?? null), 0);
  });

  // Debounced background sync whenever progress changes while signed in.
  useProgressStore.subscribe((s, prev) => {
    if (!activeUid) return;
    if (s.xp === prev.xp && s.moduleProgress === prev.moduleProgress && s.scenarioBest === prev.scenarioBest && s.streakCount === prev.streakCount) return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => void syncProgressToCloud().catch(() => undefined), 4000);
  });
}

/* ---------------------------------- auth --------------------------------- */

function webRedirect() {
  const base = (Constants.expoConfig?.experiments as { baseUrl?: string } | undefined)?.baseUrl ?? '';
  return `${window.location.origin}${base}/`;
}

export async function signInWithProvider(provider: Provider): Promise<Result> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, reason: 'Cloud sign-in is not set up yet' };

  if (Platform.OS === 'web') {
    const { error } = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo: webRedirect() } });
    return error ? { ok: false, reason: error.message } : { ok: true };
  }

  const redirectTo = Linking.createURL('auth-callback');
  const { data, error } = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo, skipBrowserRedirect: true } });
  if (error || !data.url) return { ok: false, reason: error?.message ?? 'No sign-in URL' };

  const res = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (res.type !== 'success' || !res.url.startsWith(redirectTo)) return { ok: false, reason: 'Sign-in cancelled' };

  const code = Linking.parse(res.url).queryParams?.code;
  if (typeof code !== 'string' || !code) return { ok: false, reason: 'Sign-in failed' };
  const { error: ex } = await supabase.auth.exchangeCodeForSession(code);
  return ex ? { ok: false, reason: ex.message } : { ok: true };
}

export async function signOut() {
  if (timer) clearTimeout(timer);
  await syncProgressToCloud().catch(() => undefined);
  await getSupabase()?.auth.signOut();
  activeUid = null;
  // Shared-device safety: the next person starts clean; your data lives in your account.
  useProgressStore.getState().resetProgress();
  useProgressStore.setState({ userId: null, isGuest: true });
}

export async function deleteAccount(): Promise<Result> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, reason: 'Not signed in' };
  const { error } = await supabase.rpc('delete_my_account');
  if (error) return { ok: false, reason: error.message };
  await supabase.auth.signOut().catch(() => undefined);
  activeUid = null;
  useProgressStore.getState().resetProgress();
  useProgressStore.setState({ userId: null, isGuest: true });
  return { ok: true };
}
