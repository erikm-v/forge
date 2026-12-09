import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../theme';
import { GlossaryText } from './Glossary';
import { ChunkyButton } from './ChunkyButton';
import { CheckIcon, CloseIcon } from './Icons';

type Props = {
  state: 'idle' | 'correct' | 'wrong';
  title?: string;
  detail?: string;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  /** module id, so jargon in `detail` links to the right definition */
  domain?: string;
};

export function FeedbackBar({ state, title, detail, label, onPress, disabled, domain }: Props) {
  const bg = state === 'correct' ? colors.greenBg : state === 'wrong' ? colors.redBg : 'transparent';
  const fg = state === 'correct' ? colors.green : colors.red;
  return (
    <View style={[styles.bar, { backgroundColor: bg }, state !== 'idle' && styles.barOn]}>
      <View style={styles.inner}>
        {state !== 'idle' && (
          <View style={styles.msg}>
            <View style={[styles.badge, { backgroundColor: fg }]}>
              {state === 'correct' ? <CheckIcon size={26} /> : <CloseIcon size={24} color="#FFFFFF" />}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.title, { color: fg }]}>{title}</Text>
              {detail ? (
                <GlossaryText domain={domain} where="top" style={[styles.detail, { color: fg }]}>
                  {detail}
                </GlossaryText>
              ) : null}
            </View>
          </View>
        )}
        <ChunkyButton
          label={label}
          onPress={onPress}
          disabled={disabled}
          variant={state === 'wrong' ? 'red' : 'green'}
          size="lg"
          style={styles.btn}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { borderTopWidth: 2, borderColor: colors.border, paddingVertical: 16, paddingHorizontal: 16 },
  barOn: { borderColor: 'transparent' },
  inner: { width: '100%', maxWidth: 1000, alignSelf: 'center', gap: 14, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
  msg: { flexDirection: 'row', alignItems: 'center', gap: 12, flexGrow: 1, flexBasis: 280 },
  badge: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.black, fontSize: 22 },
  detail: { fontFamily: fonts.medium, fontSize: 15, marginTop: 2, lineHeight: 20 },
  btn: { flexGrow: 1, flexBasis: 220, maxWidth: 420, marginLeft: 'auto' },
});
