import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import type { UnitStatus } from '../store/progressStore';
import { colors, fonts, type Craft } from '../theme';
import { HEX_RATIO, HexBlock, hexPath } from './Hex';
import { CheckIcon, LockIcon, StarIcon } from './Icons';

type Props = {
  status: UnitStatus;
  current: boolean;
  craft: Craft;
  icon: ReactNode;
  stars?: number;
  label: string;
  onPress: () => void;
  size?: number;
};

const OUT = '#0C1014';

export function PathNode({ status, current, craft, icon, stars = 0, label, onPress, size = 78 }: Props) {
  const [bob] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!current) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(bob, { toValue: 1, duration: 700, useNativeDriver: Platform.OS !== 'web' }),
        Animated.timing(bob, { toValue: 0, duration: 700, useNativeDriver: Platform.OS !== 'web' }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [current, bob]);

  const done = status === 'completed';
  const locked = status === 'locked';
  const face = locked ? colors.locked : done ? colors.gold : craft.main;
  const shadow = locked ? colors.lockedShadow : done ? colors.goldShadow : craft.shadow;
  const ring = size + 26;
  const ringH = (ring - 8) * HEX_RATIO + 8;
  const perimeter = 3 * (ring - 8);

  return (
    <View style={{ alignItems: 'center', width: ring + 40 }}>
      {current && (
        <Animated.View
          style={[
            styles.bubble,
            { borderColor: craft.main, transform: [{ translateY: bob.interpolate({ inputRange: [0, 1], outputRange: [0, -6] }) }] },
          ]}
        >
          <Text style={[styles.bubbleText, { color: craft.main }]}>START</Text>
          <View style={[styles.bubbleTail, { borderTopColor: craft.main }]} />
        </Animated.View>
      )}
      <View style={{ width: ring, height: ringH, alignItems: 'center', justifyContent: 'center' }}>
        {current && (
          <Svg width={ring} height={ringH} style={StyleSheet.absoluteFill}>
            <Path d={hexPath(ring - 8, ring * 0.14, 4, 4)} stroke={colors.surfaceHi} strokeWidth={8} fill="none" />
            <Path
              d={hexPath(ring - 8, ring * 0.14, 4, 4)}
              stroke={craft.main}
              strokeWidth={8}
              fill="none"
              strokeDasharray={`${perimeter * 0.25} ${perimeter}`}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Svg>
        )}
        <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}>
          {({ pressed }) => (
            <HexBlock width={size} face={face} shadow={shadow} pressed={pressed}>
              {locked ? <LockIcon size={size * 0.4} color={colors.steelShadow} /> : done ? <CheckIcon size={size * 0.44} color={OUT} /> : icon}
            </HexBlock>
          )}
        </Pressable>
      </View>
      {done && (
        <View style={styles.stars}>
          {[1, 2, 3].map((n) => (
            <StarIcon key={n} size={16} color={n <= stars ? colors.gold : colors.locked} />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bubble: {
    position: 'absolute',
    top: -38,
    zIndex: 2,
    backgroundColor: colors.bg,
    borderWidth: 2,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 7,
    alignItems: 'center',
  },
  bubbleText: { fontFamily: fonts.black, fontSize: 15, letterSpacing: 1 },
  bubbleTail: {
    position: 'absolute',
    bottom: -9,
    width: 0,
    height: 0,
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderTopWidth: 8,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
  },
  stars: { flexDirection: 'row', gap: 2, marginTop: -4 },
});
