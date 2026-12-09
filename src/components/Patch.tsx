import { StyleSheet, View } from 'react-native';
import Svg, { Path, Text as SvgText } from 'react-native-svg';
import { colors, craftOf, fonts } from '../theme';
import { LockIcon, CraftIcon } from './Icons';

const OUT = '#0C1014';
const SHIELD = 'M60,6 L108,22 L108,70 C108,104 84,124 60,136 C36,124 12,104 12,70 L12,22 Z';
const INNER = 'M60,14 L100,27 L100,70 C100,99 80,116 60,127 C40,116 20,99 20,70 L20,27 Z';

export function Patch({ moduleId, label, earned, size = 140 }: { moduleId: string; label: string; earned: boolean; size?: number }) {
  const c = craftOf(moduleId);
  const fill = earned ? c.main : colors.locked;
  const dark = earned ? c.shadow : colors.lockedShadow;
  const h = (size * 150) / 120;
  return (
    <View style={{ width: size, height: h }}>
      <Svg width={size} height={h} viewBox="0 0 120 150">
        <Path d={SHIELD} fill={OUT} transform="translate(0,4)" />
        <Path d={SHIELD} fill={dark} stroke={OUT} strokeWidth={3} />
        <Path d={INNER} fill={fill} />
        <Path d={INNER} fill="none" stroke={earned ? '#FFF2C2' : colors.borderHi} strokeWidth={2} strokeDasharray="4 3" />
        <Path d="M2,96 L118,96 L110,108 L118,120 L2,120 L10,108 Z" fill={earned ? OUT : '#151A1F'} stroke={OUT} strokeWidth={2} />
        <SvgText x={60} y={113} fontSize={label.length > 11 ? 9 : 11} fontFamily={fonts.heavy} fill={earned ? '#FFF2C2' : colors.textMute} textAnchor="middle" letterSpacing={1}>
          {label}
        </SvgText>
      </Svg>
      <View style={[StyleSheet.absoluteFill, { alignItems: 'center', paddingTop: size * 0.27 }]} pointerEvents="none">
        <View style={{ width: size * 0.42, height: size * 0.42, borderRadius: size, backgroundColor: earned ? OUT : '#151A1F', alignItems: 'center', justifyContent: 'center' }}>
          {earned ? <CraftIcon moduleId={moduleId} size={size * 0.26} color={c.main} /> : <LockIcon size={size * 0.22} color={colors.steelShadow} />}
        </View>
      </View>
    </View>
  );
}
