import { ReactNode, useState } from 'react';
import { Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { colors, fonts } from '../theme';

type Variant = 'orange' | 'green' | 'red' | 'blue' | 'gold' | 'ghost' | 'locked';

const palette: Record<Variant, { bg: string; shadow: string; text: string; border?: string }> = {
  orange: { bg: colors.orange, shadow: colors.orangeShadow, text: '#1A0E05' },
  green: { bg: colors.green, shadow: colors.greenShadow, text: '#0F1A06' },
  red: { bg: colors.red, shadow: colors.redShadow, text: '#FFFFFF' },
  blue: { bg: colors.blue, shadow: colors.blueShadow, text: '#06131D' },
  gold: { bg: colors.gold, shadow: colors.goldShadow, text: '#1F1704' },
  ghost: { bg: colors.surface, shadow: colors.border, text: colors.text, border: colors.border },
  locked: { bg: colors.locked, shadow: colors.lockedShadow, text: colors.textMute },
};

type Props = {
  label: string;
  onPress?: () => void;
  variant?: Variant;
  disabled?: boolean;
  style?: ViewStyle;
  icon?: ReactNode;
  size?: 'md' | 'lg' | 'sm';
  color?: { bg: string; shadow: string; text: string };
};

export function ChunkyButton({ label, onPress, variant = 'orange', disabled, style, icon, size = 'md', color }: Props) {
  const [down, setDown] = useState(false);
  const p: { bg: string; shadow: string; text: string; border?: string } = disabled ? palette.locked : color ?? palette[variant];
  const depth = size === 'sm' ? 3 : 5;
  const pad = size === 'lg' ? 18 : size === 'sm' ? 9 : 14;
  const fontSize = size === 'lg' ? 18 : size === 'sm' ? 13 : 16;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => setDown(true)}
      onPressOut={() => setDown(false)}
      style={[{ paddingBottom: depth }, style]}
    >
      <View style={[styles.shadow, { backgroundColor: p.shadow, borderRadius: 16, top: depth }]} />
      <View
        style={[
          styles.face,
          {
            backgroundColor: p.bg,
            paddingVertical: pad,
            transform: [{ translateY: down && !disabled ? depth : 0 }],
            borderWidth: p.border ? 2 : 0,
            borderColor: p.border,
          },
        ]}
      >
        {icon}
        <Text style={[styles.label, { color: p.text, fontSize }]}>{label}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  shadow: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  face: {
    borderRadius: 16,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  label: {
    fontFamily: fonts.heavy,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
});
