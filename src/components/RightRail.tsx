import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { isSupabaseConfigured } from '../lib/supabase/client';
import { modules } from '../modules';
import { DAILY_UNITS_GOAL, DAILY_XP_GOAL, mastery, todayKey, useDaily, useProgressStore } from '../store/progressStore';
import { colors, craftOf, fonts } from '../theme';
import { ChunkyButton } from './ChunkyButton';
import { BoltIcon, FlameIcon, TrophyIcon, CraftIcon } from './Icons';
import { ProgressBar } from './ProgressBar';
import { StatsBar } from './StatsBar';

export function RailCard({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <View style={styles.card}>
      <View style={styles.cardHead}>
        <Text style={styles.cardTitle}>{title}</Text>
        {action}
      </View>
      {children}
    </View>
  );
}

export function QuestsCard() {
  const daily = useDaily();
  const last = useProgressStore((s) => s.lastActiveDate);
  const quests = [
    { label: `Earn ${DAILY_XP_GOAL} XP`, value: daily.xp, goal: DAILY_XP_GOAL, icon: <BoltIcon size={30} /> },
    { label: `Clear ${DAILY_UNITS_GOAL} units`, value: daily.units, goal: DAILY_UNITS_GOAL, icon: <TrophyIcon size={30} /> },
    { label: 'Keep the streak alive', value: last === todayKey() ? 1 : 0, goal: 1, icon: <FlameIcon size={30} /> },
  ];
  return (
    <RailCard title="Daily Quests">
      <View style={{ gap: 16 }}>
        {quests.map((q) => (
          <View key={q.label} style={styles.quest}>
            {q.icon}
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={styles.questLabel}>{q.label}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <ProgressBar value={Math.min(1, q.value / q.goal)} color={colors.gold} height={14} style={{ flex: 1 }} />
                <Text style={styles.questVal}>
                  {Math.min(q.value, q.goal)}/{q.goal}
                </Text>
              </View>
            </View>
          </View>
        ))}
      </View>
    </RailCard>
  );
}

export function CraftsCard() {
  const progress = useProgressStore((s) => s.moduleProgress);
  return (
    <RailCard title="Crafts">
      <View style={{ gap: 14 }}>
        {modules.map((m) => {
          const c = craftOf(m.id);
          const v = mastery(progress, m.id);
          return (
            <View key={m.id} style={styles.quest}>
              <View style={[styles.craftBadge, { backgroundColor: c.main, borderColor: c.shadow }]}>
                <CraftIcon moduleId={m.id} size={22} color="#0C1014" />
              </View>
              <View style={{ flex: 1, gap: 6 }}>
                <Text style={styles.questLabel}>{m.shortTitle}</Text>
                <ProgressBar value={v} color={c.main} height={12} />
              </View>
            </View>
          );
        })}
      </View>
    </RailCard>
  );
}

export function SyncCard() {
  const isGuest = useProgressStore((s) => s.isGuest);
  if (!isGuest) return null;
  return (
    <RailCard title="Save your progress">
      <Text style={styles.body}>
        {isSupabaseConfigured ? 'Create a free account to back up your XP, streak and patches.' : 'Playing as guest. Progress is saved on this device.'}
      </Text>
      <ChunkyButton label={isSupabaseConfigured ? 'Create account' : 'Cloud sync setup'} variant="blue" onPress={() => router.push('/auth')} style={{ marginTop: 12 }} />
    </RailCard>
  );
}

export function RightRail() {
  return (
    <View style={styles.rail}>
      <View style={styles.statsWrap}>
        <StatsBar />
      </View>
      <QuestsCard />
      <CraftsCard />
      <SyncCard />
    </View>
  );
}

const styles = StyleSheet.create({
  rail: { gap: 20, padding: 24, paddingLeft: 8 },
  statsWrap: { paddingHorizontal: 8, paddingVertical: 4 },
  card: { borderWidth: 2, borderColor: colors.border, borderRadius: 18, padding: 18, gap: 14 },
  cardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardTitle: { fontFamily: fonts.black, fontSize: 19, color: colors.text },
  quest: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  questLabel: { fontFamily: fonts.bold, fontSize: 15, color: colors.text },
  questVal: { fontFamily: fonts.heavy, fontSize: 13, color: colors.textDim, minWidth: 36, textAlign: 'right' },
  craftBadge: { width: 38, height: 38, borderRadius: 12, borderBottomWidth: 4, alignItems: 'center', justifyContent: 'center' },
  body: { fontFamily: fonts.medium, fontSize: 14, color: colors.textDim, lineHeight: 20 },
});
