import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChunkyButton } from '@/src/components/ChunkyButton';
import { BoltIcon, FlameIcon, ShieldIcon, StarIcon } from '@/src/components/Icons';
import { Mascot } from '@/src/components/Mascot';
import { RankBadge, RankLadder, RankProgress } from '@/src/components/RankBadge';
import { refreshReminders, remindersSupported, requestReminderPermission } from '@/src/lib/notifications';
import { rankInfo } from '@/src/lib/ranks';
import { CraftsCard, QuestsCard } from '@/src/components/RightRail';
import { isSupabaseConfigured } from '@/src/lib/supabase/client';
import { syncProgressToCloud } from '@/src/lib/supabase/sync';
import { useLiveStreak, useProgressStore } from '@/src/store/progressStore';
import { colors, fonts } from '@/src/theme';

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const xp = useProgressStore((s) => s.xp);
  const streak = useLiveStreak();
  const best = useProgressStore((s) => s.bestStreak);
  const reminderOn = useProgressStore((s) => s.reminderOn);
  const reminderHour = useProgressStore((s) => s.reminderHour);
  const setReminder = useProgressStore((s) => s.setReminder);
  const isGuest = useProgressStore((s) => s.isGuest);
  const patches = useProgressStore((s) => s.patches);
  const progress = useProgressStore((s) => s.moduleProgress);
  const [msg, setMsg] = useState('');
  const [remMsg, setRemMsg] = useState('');

  const stars = Object.values(progress).reduce((acc, units) => acc + Object.values(units).reduce((a, u) => a + (u.stars ?? 0), 0), 0);
  const { rank } = rankInfo(xp);

  return (
    <ScrollView style={styles.root} contentContainerStyle={[styles.content, { paddingTop: insets.top + 24 }]}>
      <View style={styles.hero}>
        <View style={styles.avatar}>
          <Mascot size={110} mood="stoked" />
        </View>
        <View style={{ flex: 1, minWidth: 200, gap: 6 }}>
          <Text style={styles.name}>{rank.name}</Text>
          <Text style={styles.meta}>{isGuest ? 'Guest · saved on this device' : 'Cloud synced'}</Text>
          <RankProgress xp={xp} />
        </View>
        <RankBadge xp={xp} size={84} showName={false} />
      </View>

      <Text style={styles.h2}>Ranks</Text>
      <RankLadder xp={xp} />

      <Text style={styles.h2}>Statistics</Text>
      <View style={styles.tiles}>
        <Tile icon={<FlameIcon size={30} />} value={streak} label="Day streak" />
        <Tile icon={<FlameIcon size={30} color={colors.gold} />} value={Math.max(best, streak)} label="Best streak" />
        <Tile icon={<BoltIcon size={30} />} value={xp} label="Total XP" />
        <Tile icon={<StarIcon size={30} />} value={stars} label="Stars earned" />
        <Tile icon={<ShieldIcon size={30} color={colors.gold} />} value={patches.length} label="Patches" />
      </View>

      <View style={styles.cols}>
        <View style={styles.col}>
          <QuestsCard />
        </View>
        <View style={styles.col}>
          <CraftsCard />
        </View>
      </View>

      {remindersSupported && (
        <>
          <Text style={styles.h2}>Daily reminder</Text>
          <View style={[styles.syncCard, { flexDirection: 'row', alignItems: 'center', gap: 14 }]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.body}>
                {reminderOn ? `A nudge at ${reminderHour}:00 on days you haven’t played yet.` : 'Get a nudge to keep your streak alive.'}
              </Text>
              {reminderOn && (
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                  {[8, 12, 18, 20].map((h) => (
                    <ChunkyButton
                      key={h}
                      label={`${h}:00`}
                      variant={h === reminderHour ? 'blue' : 'ghost'}
                      onPress={() => {
                        setReminder(true, h);
                      }}
                    />
                  ))}
                </View>
              )}
              {!!remMsg && <Text style={[styles.body, { color: colors.red, marginTop: 8 }]}>{remMsg}</Text>}
            </View>
            <Switch
              value={reminderOn}
              onValueChange={async (on) => {
                setRemMsg('');
                if (on) {
                  const ok = await requestReminderPermission();
                  if (!ok) {
                    setRemMsg('Notifications are blocked. Enable them for Forge in your phone settings.');
                    return;
                  }
                }
                setReminder(on);
                void refreshReminders();
              }}
            />
          </View>
        </>
      )}

      <Text style={styles.h2}>Cloud sync</Text>
      <View style={styles.syncCard}>
        <Text style={styles.body}>
          {isSupabaseConfigured
            ? isGuest
              ? 'Sign in to back up your progress and pick it up on any device.'
              : 'You’re signed in. Progress syncs after every unit.'
            : 'Cloud sync isn’t switched on in this build. Progress is saved on this device.'}
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 14 }}>
          <ChunkyButton label={isGuest ? 'Sign in with Google / Apple' : 'Account'} variant="blue" onPress={() => router.push('/auth')} style={{ flexGrow: 1 }} />
          {!isGuest && (
            <ChunkyButton
              label="Sync now"
              variant="ghost"
              style={{ flexGrow: 1 }}
              onPress={async () => {
                const r = await syncProgressToCloud();
                setMsg(r.ok ? 'Synced.' : r.reason ?? 'Sync failed');
              }}
            />
          )}
        </View>
        {!!msg && <Text style={[styles.body, { color: colors.green, marginTop: 10 }]}>{msg}</Text>}
      </View>
    </ScrollView>
  );
}

function Tile({ icon, value, label }: { icon: ReactNode; value: number; label: string }) {
  return (
    <View style={styles.tile}>
      {icon}
      <View>
        <Text style={styles.tileVal}>{value}</Text>
        <Text style={styles.tileLabel}>{label}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { width: '100%', maxWidth: 980, alignSelf: 'center', padding: 20, paddingBottom: 80, gap: 14 },
  hero: { flexDirection: 'row', alignItems: 'center', gap: 20, flexWrap: 'wrap', paddingBottom: 20, borderBottomWidth: 2, borderColor: colors.border },
  avatar: { width: 140, height: 140, borderRadius: 70, backgroundColor: colors.surface, borderWidth: 3, borderColor: colors.orange, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  name: { fontFamily: fonts.brand, fontSize: 32, color: colors.text },
  meta: { fontFamily: fonts.bold, fontSize: 15, color: colors.textDim, marginTop: 4 },
  h2: { fontFamily: fonts.black, fontSize: 22, color: colors.text, marginTop: 10 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: { flexGrow: 1, flexBasis: 200, flexDirection: 'row', alignItems: 'center', gap: 14, borderWidth: 2, borderColor: colors.border, borderRadius: 16, padding: 16 },
  tileVal: { fontFamily: fonts.black, fontSize: 24, color: colors.text },
  tileLabel: { fontFamily: fonts.bold, fontSize: 13, color: colors.textMute },
  cols: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, marginTop: 10 },
  col: { flexGrow: 1, flexBasis: 320 },
  syncCard: { borderWidth: 2, borderColor: colors.border, borderRadius: 18, padding: 18 },
  body: { fontFamily: fonts.medium, fontSize: 15, color: colors.textDim, lineHeight: 21 },
});
