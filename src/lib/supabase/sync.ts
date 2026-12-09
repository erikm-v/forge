import { modules } from '../../modules';
import { getSupabase, isSupabaseConfigured } from './client';

export async function syncProgressToCloud(): Promise<{ ok: boolean; reason?: string }> {
  if (!isSupabaseConfigured) {
    return { ok: false, reason: 'Supabase not configured' };
  }
  const supabase = getSupabase();
  if (!supabase) return { ok: false, reason: 'No client' };

  const { data: sessionData } = await supabase.auth.getSession();
  const user = sessionData.session?.user;
  if (!user) return { ok: false, reason: 'Not signed in' };

  // Lazy import to avoid circular init issues
  const { useProgressStore } = await import('../../store/progressStore');
  const state = useProgressStore.getState();

  const { error: profileError } = await supabase.from('profiles').upsert({
    id: user.id,
    display_name: user.email?.split('@')[0] ?? 'Forge hand',
    xp: state.xp,
    streak_count: state.streakCount,
    last_active_date: state.lastActiveDate,
    patches: state.patches,
    updated_at: new Date().toISOString(),
  });

  if (profileError) {
    console.warn('profile sync failed', profileError.message);
    return { ok: false, reason: profileError.message };
  }

  const rows = [];
  for (const mod of modules) {
    for (const unit of mod.units) {
      const prog = state.moduleProgress[mod.id]?.[unit.id];
      if (!prog) continue;
      rows.push({
        user_id: user.id,
        module_id: mod.id,
        unit_id: unit.id,
        status: prog.status,
        score: prog.score,
        updated_at: prog.completedAt ?? new Date().toISOString(),
      });
    }
  }

  const { error: progressError } = await supabase.from('module_progress').upsert(rows, {
    onConflict: 'user_id,module_id,unit_id',
  });

  if (progressError) {
    console.warn('progress sync failed', progressError.message);
    return { ok: false, reason: progressError.message };
  }

  return { ok: true };
}

export async function pullProgressFromCloud(): Promise<{ ok: boolean; reason?: string }> {
  if (!isSupabaseConfigured) return { ok: false, reason: 'Supabase not configured' };
  const supabase = getSupabase();
  if (!supabase) return { ok: false, reason: 'No client' };

  const { data: sessionData } = await supabase.auth.getSession();
  const user = sessionData.session?.user;
  if (!user) return { ok: false, reason: 'Not signed in' };

  const { useProgressStore } = await import('../../store/progressStore');

  const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle();
  const { data: rows } = await supabase.from('module_progress').select('*').eq('user_id', user.id);

  if (profile) {
    useProgressStore.setState({
      xp: profile.xp ?? 0,
      streakCount: profile.streak_count ?? 0,
      lastActiveDate: profile.last_active_date,
      patches: profile.patches ?? [],
      isGuest: false,
    });
  }

  if (rows?.length) {
    const moduleProgress = { ...useProgressStore.getState().moduleProgress };
    for (const row of rows) {
      if (!moduleProgress[row.module_id]) moduleProgress[row.module_id] = {};
      moduleProgress[row.module_id][row.unit_id] = {
        status: row.status,
        score: row.score ?? 0,
        completedAt: row.updated_at,
      };
    }
    useProgressStore.setState({ moduleProgress, isGuest: false });
  }

  return { ok: true };
}

export async function signIn(email: string, password: string) {
  const supabase = getSupabase();
  if (!supabase) throw new Error('Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY to .env');
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  const { useProgressStore } = await import('../../store/progressStore');
  useProgressStore.getState().setGuest(false);
  await pullProgressFromCloud();
  await syncProgressToCloud();
}

export async function signUp(email: string, password: string) {
  const supabase = getSupabase();
  if (!supabase) throw new Error('Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY to .env');
  const { error } = await supabase.auth.signUp({ email, password });
  if (error) throw error;
  const { useProgressStore } = await import('../../store/progressStore');
  useProgressStore.getState().setGuest(false);
  await syncProgressToCloud();
}

export async function signOut() {
  const supabase = getSupabase();
  if (!supabase) return;
  await supabase.auth.signOut();
  const { useProgressStore } = await import('../../store/progressStore');
  useProgressStore.getState().setGuest(true);
}
