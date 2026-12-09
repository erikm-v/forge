import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChunkyButton } from '@/src/components/ChunkyButton';
import { BoltIcon, FlameIcon, ShieldIcon, StarIcon } from '@/src/components/Icons';
import { Mascot } from '@/src/components/Mascot';
import { CraftsCard, QuestsCard } from '@/src/components/RightRail';
import { isSupabaseConfigured } from '@/src/lib/supabase/client';
import { syncProgressToCloud } from '@/src/lib/supabase/sync';
import { useProgressStore } from '@/src/store/progressStore';
import { colors, fonts } from '@/src/theme';

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const xp = useProgressStore((s) => s.xp);
  const streak = useProgressStore((s) => s.streakCount);
  const isGuest = useProgressStore((s) => s.isGuest);
  const patches = useProgressStore((s) => s.patches);
  const progress = useProgressStore((s) => s.moduleProgress);
  const [msg, setMsg] = useState('');

  const stars = Object.values(progress).reduce((acc, units) => acc + Object.values(units).reduce((a, u) => a + (u.stars ?? 0), 0), 0);
  const level = Math.floor(xp / 100) + 1;

  return (
    <ScrollView style={styles.root} contentContainerStyle={[styles.content, { paddingTop: insets.top + 24 }]}>
      <View style={styles.hero}>
        <View style={styles.avatar}>
          <Mascot size={110} mood="stoked" />
        </View>
        <View style={{ flex: 1, minWidth: 200 }}>
          <Text style={styles.name}>{isGuest ? 'Guest Hand' : 'Forge Hand'}</Text>
          <Text style={styles.meta}>
            Level {level} · {isGuest ? 'Saved on this device' : 'Cloud synced'}
          </Text>
        </View>
      </View>

      <Text style={styles.h2}>Statistics</Text>
      <View style={styles.tiles}>
        <Tile icon={<FlameIcon size={30} />} value={streak} label="Day streak" />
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

      <Text style={styles.h2}>Cloud sync</Text>
      <View style={styles.syncCard}>
        <Text style={styles.body}>
          {isSupabaseConfigured
            ? isGuest
              ? 'Sign in to back up your progress and pick it up on any device.'
              : 'You’re signed in. Progress syncs after every unit.'
            : 'Supabase isn’t configured yet. Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY to .env and run the SQL migration.'}
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 14 }}>
          <ChunkyButton label={isGuest ? 'Sign in / Sign up' : 'Account'} variant="blue" onPress={() => router.push('/auth')} style={{ flexGrow: 1 }} />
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
