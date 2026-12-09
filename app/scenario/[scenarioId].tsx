import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CloseIcon } from '@/src/components/Icons';
import { ChallengeRenderer } from '@/src/games/ChallengeRenderer';
import { challengeForScenario, getScenario } from '@/src/practice/scenarios';
import { useProgressStore } from '@/src/store/progressStore';
import { colors, craftOf, fonts } from '@/src/theme';
import type { GameResult } from '@/src/games/types';

export default function ScenarioScreen() {
  const { scenarioId } = useLocalSearchParams<{ scenarioId: string }>();
  const insets = useSafeAreaInsets();
  const recordPractice = useProgressStore((s) => s.recordPractice);
  const recordScenario = useProgressStore((s) => s.recordScenario);
  const scenario = getScenario(scenarioId);
  const challenge = scenario ? challengeForScenario(scenario) : null;

  if (!scenario || !challenge) {
    return (
      <View style={[styles.root, { paddingTop: insets.top + 40, alignItems: 'center' }]}>
        <Text style={styles.missing}>Scenario not found.</Text>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.link}>Go back</Text>
        </Pressable>
      </View>
    );
  }

  const craft = craftOf(scenario.moduleId);
  const skillKey = `${scenario.moduleId}:${scenario.unitId}`;

  const finish = (r: GameResult) => {
    recordScenario(scenario.id, r.stars);
    recordPractice(skillKey, r.stars >= 2);
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/practice' as never);
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.top}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/arcade' as never))}
          style={styles.close}
        >
          <CloseIcon size={28} />
        </Pressable>
        <Text style={[styles.tag, { color: craft.main }]} numberOfLines={1}>
          {scenario.tag.toUpperCase()}
          <Text style={styles.title}>  {scenario.title}</Text>
        </Text>
      </View>
      <View style={styles.body}>
        <ChallengeRenderer challenge={challenge} accent={craft.main} moduleId={scenario.moduleId} onComplete={finish} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  close: {
    padding: 4,
    backgroundColor: 'rgba(12,16,20,0.55)',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#0C1014',
  },
  title: { fontFamily: fonts.bold, fontSize: 13, letterSpacing: 0, color: colors.textDim },
  tag: { flex: 1, fontFamily: fonts.heavy, fontSize: 12, letterSpacing: 2 },
  body: { flex: 1, minHeight: 0 },
  missing: { fontFamily: fonts.bold, fontSize: 18, color: colors.textDim },
  link: { fontFamily: fonts.heavy, fontSize: 16, color: colors.blue, marginTop: 12 },
});
