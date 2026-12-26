import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import { RANKS, rankInfo, type Rank } from '../lib/ranks';
import { colors, fonts } from '../theme';

const OUT = '#0C1014';

/** One emblem per rank: the badge grows more elaborate as skill increases. */
export function RankIcon({ rank, size = 64, locked }: { rank: Rank; size?: number; locked?: boolean }) {
  const c = locked ? '#2A333C' : rank.color;
  const d = locked ? '#1C232A' : rank.dark;
  const tier = RANKS.findIndex((r) => r.id === rank.id);
  const stroke = { stroke: OUT, strokeWidth: 2, strokeLinejoin: 'round' as const };
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      {/* shield base */}
      <Path d="M32 4 56 12v18c0 15-10 26-24 30C18 56 8 45 8 30V12z" fill={d} {...stroke} />
      <Path d="M32 8 52 14.5V30c0 12.5-8.5 22-20 26C20.5 52 12 42.5 12 30V14.5z" fill={c} {...stroke} strokeWidth={1.5} />
      <G opacity={locked ? 0.35 : 1}>
        {tier === 0 && <Circle cx={32} cy={30} r={7} fill="#F2EEE8" {...stroke} />}
        {tier === 1 && (
          <>
            <Path d="M22 40 40 22l4 4-18 18z" fill="#F2EEE8" {...stroke} />
            <Circle cx={42} cy={22} r={5} fill={d} {...stroke} />
          </>
        )}
        {tier === 2 && (
          <>
            <Rect x={20} y={22} width={24} height={9} rx={3} fill="#F2EEE8" {...stroke} />
            <Rect x={29} y={30} width={6} height={16} rx={2} fill="#F2EEE8" {...stroke} />
          </>
        )}
        {tier === 3 && (
          <>
            <Circle cx={32} cy={32} r={11} fill="#F2EEE8" {...stroke} />
            <Circle cx={32} cy={32} r={4.5} fill={d} {...stroke} />
            <Rect x={29} y={16} width={6} height={6} fill="#F2EEE8" {...stroke} />
            <Rect x={29} y={42} width={6} height={6} fill="#F2EEE8" {...stroke} />
          </>
        )}
        {tier === 4 && (
          <>
            <Path d="M32 17 36 27l11 1-8.5 7 3 11L32 40l-9.5 6 3-11L17 28l11-1z" fill="#F2EEE8" {...stroke} />
          </>
        )}
        {tier === 5 && (
          <>
            <Path d="M32 15c3 7 12 9 12 19a12 12 0 0 1-24 0c0-6 3-9 6-12 .6 3 2 5 4 6-.6-5-.4-9 2-13z" fill="#F2EEE8" {...stroke} />
            <Path d="M32 32c3 3 5 5 5 8a5 5 0 0 1-10 0c0-3 2-5 5-8z" fill={d} />
          </>
        )}
        {tier === 6 && (
          <>
            <Path d="M17 40 20 22l8 8 4-12 4 12 8-8 3 18z" fill="#F2EEE8" {...stroke} />
            <Rect x={17} y={40} width={30} height={6} rx={2} fill="#F2EEE8" {...stroke} />
          </>
        )}
        {tier === 7 && (
          <>
            <Path d="M14 38 18 20l9 8 5-12 5 12 9-8 4 18z" fill="#FFE08A" {...stroke} />
            <Rect x={14} y={38} width={36} height={7} rx={2} fill="#FFE08A" {...stroke} />
            <Circle cx={32} cy={26} r={3} fill={d} {...stroke} strokeWidth={1.4} />
            <Circle cx={22} cy={41.5} r={1.8} fill={d} />
            <Circle cx={42} cy={41.5} r={1.8} fill={d} />
          </>
        )}
      </G>
    </Svg>
  );
}

export function RankBadge({ xp, size = 72, showName = true }: { xp: number; size?: number; showName?: boolean }) {
  const { rank } = rankInfo(xp);
  return (
    <View style={styles.wrap} accessibilityLabel={`Rank ${rank.name}`}>
      <RankIcon rank={rank} size={size} />
      {showName && <Text style={[styles.name, { color: rank.color }]}>{rank.name}</Text>}
    </View>
  );
}

export function RankProgress({ xp }: { xp: number }) {
  const { rank, next, progress, toNext } = rankInfo(xp);
  return (
    <View style={{ alignSelf: 'stretch' }}>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${Math.round(progress * 100)}%`, backgroundColor: rank.color }]} />
      </View>
      <Text style={styles.caption}>{next ? `${toNext} XP to ${next.name}` : 'Top rank reached'}</Text>
    </View>
  );
}

export function RankLadder({ xp }: { xp: number }) {
  const { index } = rankInfo(xp);
  return (
    <View style={styles.ladder}>
      {RANKS.map((r, i) => (
        <View key={r.id} style={styles.rung}>
          <RankIcon rank={r} size={48} locked={i > index} />
          <Text style={[styles.rungName, i === index && { color: r.color }]}>{r.name}</Text>
          <Text style={styles.rungXp}>{r.min} XP</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 4 },
  name: { fontFamily: fonts.black, fontSize: 15 },
  track: { height: 12, borderRadius: 6, backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.border, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 6 },
  caption: { fontFamily: fonts.bold, fontSize: 12, color: colors.textMute, marginTop: 5, textAlign: 'center' },
  ladder: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'center' },
  rung: { alignItems: 'center', width: 84, gap: 2 },
  rungName: { fontFamily: fonts.bold, fontSize: 12, color: colors.textDim },
  rungXp: { fontFamily: fonts.medium, fontSize: 11, color: colors.textMute },
});
