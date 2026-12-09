import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Patch } from '@/src/components/Patch';
import { ProgressBar } from '@/src/components/ProgressBar';
import { modules } from '@/src/modules';
import { mastery, useProgressStore } from '@/src/store/progressStore';
import { colors, craftOf, fonts } from '@/src/theme';

export default function PatchesScreen() {
  const insets = useSafeAreaInsets();
  const patches = useProgressStore((s) => s.patches);
  const progress = useProgressStore((s) => s.moduleProgress);

  return (
    <ScrollView style={styles.root} contentContainerStyle={[styles.content, { paddingTop: insets.top + 24 }]}>
      <Text style={styles.title}>PATCH WALL</Text>
      <Text style={styles.sub}>
        Clear every unit in a craft to earn its patch. {patches.length}/{modules.length} earned.
      </Text>
      <View style={styles.board}>
        {modules.map((mod) => {
          const earned = patches.includes(mod.patchLabel);
          const c = craftOf(mod.id);
          return (
            <View key={mod.id} style={styles.item}>
              <Patch moduleId={mod.id} label={mod.patchLabel} earned={earned} size={150} />
              <Text style={[styles.name, earned && { color: c.main }]}>{mod.title}</Text>
              <ProgressBar value={mastery(progress, mod.id)} color={c.main} height={10} style={{ alignSelf: 'stretch' }} />
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { width: '100%', maxWidth: 1100, alignSelf: 'center', padding: 20, paddingBottom: 80 },
  title: { fontFamily: fonts.brand, fontSize: 40, color: colors.gold },
  sub: { fontFamily: fonts.medium, fontSize: 16, color: colors.textDim, marginTop: 4, marginBottom: 24 },
  board: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 24,
    justifyContent: 'center',
    backgroundColor: '#2A2118',
    borderRadius: 24,
    borderWidth: 3,
    borderBottomWidth: 8,
    borderColor: '#17110B',
    padding: 28,
  },
  item: { alignItems: 'center', width: 170, gap: 10 },
  name: { fontFamily: fonts.heavy, fontSize: 14, color: colors.textDim, textAlign: 'center' },
});
