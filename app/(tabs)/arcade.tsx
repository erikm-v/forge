import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CraftIcon } from '@/src/components/Icons';
import { KIND_INFO, KIND_ORDER, scenariosForKind, scenarios, type Scenario, type ScenarioKind } from '@/src/practice/scenarios';
import { useProgressStore } from '@/src/store/progressStore';
import { colors, craftOf, fonts } from '@/src/theme';

const DIFF = ['', 'EASY', 'MEDIUM', 'HARD'];

export default function ArcadeScreen() {
  const insets = useSafeAreaInsets();
  const best = useProgressStore((s) => s.scenarioBest) ?? {};
  const [filter, setFilter] = useState<ScenarioKind | 'all'>('all');

  const cleared = scenarios.filter((s) => (best[s.id] ?? 0) > 0).length;
  const starsTotal = scenarios.reduce((n, s) => n + (best[s.id] ?? 0), 0);
  const kinds = KIND_ORDER.filter((k) => (filter === 'all' || filter === k) && scenariosForKind(k).length > 0);

  const header = (
    <View>
      <Text style={styles.title}>ARCADE</Text>
      <Text style={styles.sub}>
        {scenarios.length} hands-on challenges. {cleared} cleared · ★ {starsTotal}/{scenarios.length * 3}
      </Text>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} style={{ flexGrow: 0, marginBottom: 20 }}>
        {(['all', ...KIND_ORDER] as const).map((k) => {
          const on = filter === k;
          const c = k === 'all' ? null : craftOf(KIND_INFO[k].moduleId);
          return (
            <Pressable
              key={k}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              onPress={() => setFilter(k)}
              style={[styles.chip, on && { backgroundColor: c?.main ?? colors.blue, borderColor: c?.shadow ?? colors.blue }]}
            >
              <Text style={[styles.chipText, on && { color: '#0C1014' }]}>{k === 'all' ? 'All' : KIND_INFO[k].label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );

  // Virtualised by section: only the sections near the screen are drawn (320 cards at once froze phones).
  return (
    <FlatList
      style={styles.root}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 24 }]}
      data={kinds}
      keyExtractor={(k) => k}
      ListHeaderComponent={header}
      initialNumToRender={2}
      maxToRenderPerBatch={2}
      windowSize={5}
      renderItem={({ item: kind }) => <KindSection kind={kind} best={best} />}
    />
  );
}

function KindSection({ kind, best }: { kind: ScenarioKind; best: Record<string, number> }) {
  const items = scenariosForKind(kind);
  const info = KIND_INFO[kind];
  const c = craftOf(info.moduleId);
  const done = items.filter((s) => (best[s.id] ?? 0) > 0).length;
  const st = items.reduce((n, s) => n + (best[s.id] ?? 0), 0);
  return (
    <View style={{ marginBottom: 28 }}>
      <View style={styles.modHead}>
        <CraftIcon moduleId={info.moduleId} size={28} color={c.main} />
        <Text style={[styles.modTitle, { color: c.main }]}>{info.label.toUpperCase()}</Text>
        <View style={{ flex: 1 }} />
        <Text style={styles.modStat}>
          {done}/{items.length} · ★ {st}
        </Text>
      </View>
      <View style={styles.grid}>
        {items.map((s) => (
          <VariantCard key={s.id} s={s} stars={best[s.id] ?? 0} />
        ))}
      </View>
    </View>
  );
}

function VariantCard({ s, stars }: { s: Scenario; stars: number }) {
  const c = craftOf(s.moduleId);
  const open = () => router.push(`/scenario/${s.id}` as never);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${s.title}, ${DIFF[s.difficulty]}`} onPress={open} style={({ pressed }) => [styles.card, { borderColor: c.shadow }, pressed && { transform: [{ translateY: 2 }] }]}>
      <View style={[styles.art, { backgroundColor: c.main }]}>
        <Text style={styles.artTag} numberOfLines={1}>
          {s.tag.toUpperCase()}
        </Text>
        <View style={styles.diffRow}>
          {[1, 2, 3].map((d) => (
            <View key={d} style={[styles.diffPip, d <= s.difficulty && styles.diffOn]} />
          ))}
          <Text style={styles.diffText}>{DIFF[s.difficulty]}</Text>
        </View>
      </View>
      <View style={styles.cardBody}>
        <Text style={styles.cardTitle} numberOfLines={1}>
          {s.title}
        </Text>
        <Text style={styles.cardBlurb} numberOfLines={2}>
          {s.blurb}
        </Text>
        <View style={styles.cardFoot}>
          {stars > 0 ? (
            <Text style={styles.stars}>
              {'★'.repeat(stars)}
              <Text style={{ color: colors.border }}>{'★'.repeat(3 - stars)}</Text>
            </Text>
          ) : (
            <Text style={[styles.newTag, { color: c.main }]}>NEW</Text>
          )}
          <Text style={[styles.play, { color: c.main }]}>PLAY ▸</Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { width: '100%', maxWidth: 1100, alignSelf: 'center', padding: 20, paddingBottom: 80 },
  title: { fontFamily: fonts.brand, fontSize: 40, color: colors.blue },
  sub: { fontFamily: fonts.medium, fontSize: 15, color: colors.textDim, marginTop: 4, marginBottom: 14, lineHeight: 22 },
  chips: { gap: 8, paddingBottom: 18 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 2, borderColor: colors.border, backgroundColor: colors.surface },
  chipText: { fontFamily: fonts.heavy, fontSize: 13, color: colors.textDim },
  modHead: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  modTitle: { fontFamily: fonts.heavy, fontSize: 14, letterSpacing: 2 },
  modStat: { fontFamily: fonts.heavy, fontSize: 13, color: colors.textMute },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  card: { flexGrow: 1, flexBasis: 160, maxWidth: 260, borderRadius: 18, borderWidth: 2, borderBottomWidth: 5, backgroundColor: colors.surface, overflow: 'hidden' },
  art: { height: 70, justifyContent: 'space-between', padding: 10 },
  artTag: { fontFamily: fonts.brand, fontSize: 20, color: '#0C1014' },
  diffRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  diffPip: { width: 10, height: 10, borderRadius: 5, borderWidth: 2, borderColor: 'rgba(12,16,20,0.6)' },
  diffOn: { backgroundColor: '#0C1014' },
  diffText: { fontFamily: fonts.heavy, fontSize: 10, letterSpacing: 1, color: 'rgba(12,16,20,0.75)', marginLeft: 4 },
  cardBody: { padding: 12, flex: 1 },
  cardTitle: { fontFamily: fonts.black, fontSize: 16, color: colors.text },
  cardBlurb: { fontFamily: fonts.medium, fontSize: 12, color: colors.textDim, marginTop: 4, lineHeight: 17, minHeight: 34 },
  cardFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  stars: { fontSize: 15, color: colors.gold, letterSpacing: 1 },
  newTag: { fontFamily: fonts.heavy, fontSize: 11, letterSpacing: 1.5 },
  play: { fontFamily: fonts.heavy, fontSize: 12, letterSpacing: 1 },
});
