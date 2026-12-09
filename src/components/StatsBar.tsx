import { StyleSheet, Text, View } from 'react-native';
import { MAX_FUEL, useProgressStore } from '../store/progressStore';
import { colors, fonts } from '../theme';
import { BoltIcon, FlameIcon, FuelIcon } from './Icons';

export function StatsBar({ compact }: { compact?: boolean }) {
  const xp = useProgressStore((s) => s.xp);
  const streak = useProgressStore((s) => s.streakCount);
  const fuel = useProgressStore((s) => s.fuel);
  const size = compact ? 22 : 26;

  return (
    <View style={styles.row}>
      <Stat icon={<FlameIcon size={size} color={streak > 0 ? colors.orange : colors.steel} />} value={streak} color={streak > 0 ? colors.orange : colors.textMute} />
      <Stat icon={<BoltIcon size={size} />} value={xp} color={colors.gold} />
      <Stat icon={<FuelIcon size={size} />} value={`${fuel}/${MAX_FUEL}`} color={colors.red} />
    </View>
  );
}

function Stat({ icon, value, color }: { icon: React.ReactNode; value: number | string; color: string }) {
  return (
    <View style={styles.stat}>
      {icon}
      <Text style={[styles.value, { color }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 18 },
  stat: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  value: { fontFamily: fonts.heavy, fontSize: 17 },
});
