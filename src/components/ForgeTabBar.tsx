import type { BottomTabBarProps } from 'expo-router/build/layouts/Tabs';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts, useLayout } from '../theme';
import { BoltIcon, GamepadIcon, PathIcon, ShieldIcon, UserIcon } from './Icons';
import { ForgeLogo } from './ForgeLogo';

const TABS: Record<string, { label: string; icon: (c: string, s: number) => ReactNode; color: string }> = {
  index: { label: 'Learn', icon: (c, s) => <PathIcon size={s} color={c} />, color: colors.orange },
  practice: { label: 'Practice', icon: (c, s) => <BoltIcon size={s} color={c} />, color: colors.gold },
  arcade: { label: 'Arcade', icon: (c, s) => <GamepadIcon size={s} color={c} />, color: colors.blue },
  patches: { label: 'Patches', icon: (c, s) => <ShieldIcon size={s} color={c} />, color: colors.gold },
  profile: { label: 'Profile', icon: (c, s) => <UserIcon size={s} color={c} />, color: colors.green },
};

export function ForgeTabBar({ state, navigateToTab, insets }: BottomTabBarProps) {
  const { wide, xwide, sidebarWidth } = useLayout();

  if (wide) {
    return (
      <View style={[styles.side, { width: sidebarWidth, paddingTop: insets.top + 20 }]}>
        <View style={[styles.brandRow, !xwide && { justifyContent: 'center' }]}>
          <ForgeLogo size={xwide ? 48 : 44} />
          {xwide && <Text style={styles.brand}>FORGE</Text>}
        </View>
        <View style={{ gap: 8, marginTop: 24 }}>
          {state.routes.map((r, i) => {
            const t = TABS[r.name];
            if (!t) return null;
            const on = state.index === i;
            return (
              <Pressable
                key={r.key}
                accessibilityRole="tab"
                accessibilityLabel={t.label}
                accessibilityState={{ selected: on }}
                onPress={() => navigateToTab(r.key)}
                style={({ hovered }: { hovered?: boolean }) => [
                  styles.sideItem,
                  !xwide && { justifyContent: 'center', paddingHorizontal: 0 },
                  on && { backgroundColor: `${t.color}22`, borderColor: t.color },
                  !on && hovered && { backgroundColor: colors.surface },
                ]}
              >
                {t.icon(on ? t.color : colors.textDim, 30)}
                {xwide && <Text style={[styles.sideLabel, { color: on ? t.color : colors.textDim }]}>{t.label.toUpperCase()}</Text>}
              </Pressable>
            );
          })}
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.bottom, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      {state.routes.map((r, i) => {
        const t = TABS[r.name];
        if (!t) return null;
        const on = state.index === i;
        return (
          <Pressable
            key={r.key}
            accessibilityRole="tab"
            accessibilityLabel={t.label}
            accessibilityState={{ selected: on }}
            onPress={() => navigateToTab(r.key)}
            style={styles.bottomItem}
          >
            <View style={[styles.bottomIcon, on && { backgroundColor: `${t.color}22`, borderColor: t.color }]}>{t.icon(on ? t.color : colors.textMute, 28)}</View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  side: {
    height: '100%',
    backgroundColor: colors.bg,
    borderRightWidth: 2,
    borderColor: colors.border,
    paddingHorizontal: 14,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 6 },
  brand: { fontFamily: fonts.brand, fontSize: 34, color: colors.orange, letterSpacing: 1 },
  sideItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  sideLabel: { fontFamily: fonts.heavy, fontSize: 15, letterSpacing: 1.5 },
  bottom: {
    flexDirection: 'row',
    backgroundColor: colors.bg,
    borderTopWidth: 2,
    borderColor: colors.border,
    paddingTop: 8,
    justifyContent: 'space-around',
  },
  bottomItem: { flex: 1, alignItems: 'center' },
  bottomIcon: { paddingHorizontal: 16, paddingVertical: 6, borderRadius: 14, borderWidth: 2, borderColor: 'transparent' },
});
