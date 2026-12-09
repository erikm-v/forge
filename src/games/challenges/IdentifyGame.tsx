import { useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { fx, play } from '@/src/audio/sfx';
import { colors, fonts } from '@/src/theme';
import { FeedbackBar } from '@/src/components/FeedbackBar';
import { CheckIcon } from '@/src/components/Icons';
import { CraftArt } from '@/src/components/CraftArt';
import type { IdentifyChallenge } from '@/src/modules/types';
import type { GameResult } from '../types';

type Props = { challenge: IdentifyChallenge; accent: string; moduleId: string; onComplete: (r: GameResult) => void };

export function IdentifyGame({ challenge, accent, moduleId, onComplete }: Props) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [state, setState] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [attempts, setAttempts] = useState(0);

  const correct = challenge.items.filter((i) => i.correct);
  const ok = correct.every((i) => selected.has(i.id)) && [...selected].every((id) => challenge.items.find((i) => i.id === id)?.correct);
  const stars = Math.max(1, 3 - attempts);

  const { width } = useWindowDimensions();
  const narrow = width < 420;

  const toggle = (id: string) => {
    if (state !== 'idle') return;
    play(selected.has(id) ? 'drop' : 'tap', 0.7);
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const press = () => {
    if (state === 'correct') {
      fx.win();
      return onComplete({ stars, score: Math.round((stars / 3) * 100) });
    }
    if (state === 'wrong') {
      play('whoosh', 0.5);
      setSelected(new Set());
      setState('idle');
      return;
    }
    if (ok) {
      fx.good();
      setState('correct');
    } else {
      fx.bad();
      setAttempts((n) => n + 1);
      setState('wrong');
    }
  };

  return (
    <View style={styles.root}>
      <View style={[styles.body, narrow && styles.bodyNarrow]}>
        <Text style={styles.kicker}>{challenge.title.toUpperCase()}</Text>
        <View style={styles.prompt}>
          <CraftArt moduleId={moduleId} size={narrow ? 60 : 84} mood={state === 'wrong' ? 'worried' : state === 'correct' ? 'stoked' : 'happy'} />
          <View style={styles.bubble}>
            <Text style={[styles.bubbleText, narrow && styles.bubbleTextNarrow]}>{challenge.instruction}</Text>
            <Text style={styles.hint}>Select all that apply</Text>
          </View>
        </View>
        <View style={styles.grid}>
          {challenge.items.map((item) => {
            const on = selected.has(item.id);
            let border: string = on ? accent : colors.border;
            let bg: string = on ? colors.surfaceHi : colors.surface;
            if (state !== 'idle') {
              if (item.correct) {
                border = colors.green;
                bg = colors.greenBg;
              } else if (on) {
                border = colors.red;
                bg = colors.redBg;
              }
            }
            return (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                accessibilityLabel={item.label}
                onPress={() => toggle(item.id)}
                style={({ pressed }) => [
                  styles.tile,
                  narrow && styles.tileNarrow,
                  { borderColor: border, backgroundColor: bg },
                  pressed && state === 'idle' && styles.tilePressed,
                ]}
              >
                <View style={[styles.box, on && { backgroundColor: accent, borderColor: accent }]}>{on && <CheckIcon size={16} />}</View>
                <Text style={styles.tileText}>{item.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>
      <FeedbackBar
        state={state}
        title={state === 'correct' ? 'Spot on!' : 'Not quite'}
        detail={state === 'wrong' ? `Correct picks: ${correct.map((c) => c.label).join(', ')}` : 'You know your kit.'}
        label={state === 'idle' ? 'Check' : state === 'correct' ? 'Continue' : 'Try again'}
        disabled={state === 'idle' && selected.size === 0}
        onPress={press}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { width: '100%' },
  body: { width: '100%', maxWidth: 860, alignSelf: 'center', padding: 16, gap: 18 },
  bodyNarrow: { padding: 12, gap: 14 },
  kicker: { fontFamily: fonts.heavy, fontSize: 13, letterSpacing: 2, color: colors.textDim },
  prompt: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  bubble: { flex: 1, minWidth: 0, borderWidth: 2, borderColor: colors.border, borderRadius: 18, padding: 14, backgroundColor: colors.surface },
  bubbleText: { fontFamily: fonts.bold, fontSize: 18, color: colors.text, lineHeight: 24 },
  bubbleTextNarrow: { fontSize: 16, lineHeight: 21 },
  hint: { fontFamily: fonts.medium, fontSize: 13, color: colors.textMute, marginTop: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, width: '100%' },
  tile: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 240,
    minWidth: 0,
    maxWidth: '100%',
    minHeight: 78,
    borderRadius: 18,
    borderWidth: 2,
    borderBottomWidth: 5,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  tileNarrow: { flexBasis: '100%', minHeight: 60, padding: 12, borderRadius: 16 },
  tilePressed: { transform: [{ translateY: 2 }] },
  box: { width: 26, height: 26, flexShrink: 0, borderRadius: 8, borderWidth: 2, borderColor: colors.borderHi, alignItems: 'center', justifyContent: 'center' },
  tileText: { flex: 1, fontFamily: fonts.bold, fontSize: 16, color: colors.text },
});
