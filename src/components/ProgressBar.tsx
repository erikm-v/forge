import { StyleSheet, View, ViewStyle } from 'react-native';
import { colors } from '../theme';

type Props = {
  value: number;
  color?: string;
  height?: number;
  style?: ViewStyle;
  track?: string;
};

export function ProgressBar({ value, color = colors.green, height = 16, style, track = colors.surfaceHi }: Props) {
  const pct = Math.max(0, Math.min(1, value));
  return (
    <View style={[styles.track, { height, borderRadius: height / 2, backgroundColor: track }, style]}>
      {pct > 0 && (
        <View style={[styles.fill, { width: `${pct * 100}%`, backgroundColor: color, borderRadius: height / 2 }]}>
          <View
            style={[
              styles.shine,
              { height: Math.max(3, height * 0.28), top: height * 0.2, borderRadius: height / 4 },
            ]}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { overflow: 'hidden', width: '100%' },
  fill: { height: '100%' },
  shine: {
    position: 'absolute',
    left: 8,
    right: 8,
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
});
