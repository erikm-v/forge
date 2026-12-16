import { useMemo, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { fx } from '@/src/audio/sfx';
import { GlossaryText } from '@/src/components/Glossary';
import { colors, fonts } from '@/src/theme';
import type { RapidChallenge } from '@/src/modules/types';
import type { GameResult } from '../types';
import { DataHeader, ResultPanel, StatChip, TimerBar, dataStyles, finishWith, shuffled, useCountdown, useKeys, useNarrow, usePop, useShake, type Miss } from './kit';

type Props = { challenge: RapidChallenge; accent: string; moduleId: string; onComplete: (r: GameResult) => void };

const BASE_MS = 8000;
const MIN_MS = 4500;

/** Rapid Fire: true or false, fast. The clock tightens with every answer in a row; a hot streak adds bonus points. */
export function RapidGame({ challenge, accent, moduleId, onComplete }: Props) {
  const narrow = useNarrow();
  const deck = useMemo(() => shuffled(challenge.statements), [challenge]);
  const [i, setI] = useState(0);
  const [right, setRight] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bonus, setBonus] = useState(0);
  const [misses, setMisses] = useState<Miss[]>([]);
  const [flash, setFlash] = useState<null | { ok: boolean; timeout?: boolean }>(null);
  const [done, setDone] = useState(false);
  const shake = useShake();
  const pop = usePop();

  const s = deck[i];
  const ms = Math.max(MIN_MS, BASE_MS - streak * 400);
  const mult = streak >= 6 ? 3 : streak >= 3 ? 2 : 1;

  const answer = (v: boolean | null) => {
    if (flash || done || !s) return;
    const ok = v === s.truth;
    if (ok) {
      fx.good();
      pop.pop();
      setRight((n) => n + 1);
      setBonus((b) => b + (mult - 1));
      setStreak(streak + 1);
    } else {
      fx.bad();
      shake.shake();
      setStreak(0);
      setMisses((m) => [...m, { label: `${s.truth ? 'TRUE' : 'FALSE'}: ${s.text}`, detail: s.why }]);
    }
    setFlash({ ok, timeout: v === null });
    setTimeout(
      () => {
        setFlash(null);
        if (i + 1 >= deck.length) setDone(true);
        else setI((n) => n + 1);
      },
      ok ? 700 : 2200,
    );
  };

  const left = useCountdown(ms, !flash && !done, i, () => answer(null));

  useKeys((k) => {
    const key = k.toLowerCase();
    if (key === 't' || k === 'ArrowLeft') answer(true);
    if (key === 'f' || k === 'ArrowRight') answer(false);
  });

  const score = deck.length ? Math.min(100, (right / deck.length) * 100 + bonus * 1.5) : 100;

  if (done) {
    return (
      <View style={[dataStyles.root, narrow && dataStyles.rootNarrow]}>
        <ResultPanel
          moduleId={moduleId}
          score={Math.round(score)}
          headline={right === deck.length ? 'Flawless!' : `${right}/${deck.length} right`}
          misses={misses}
          onContinue={() => finishWith(score, onComplete)}
        />
      </View>
    );
  }

  const border = flash ? (flash.ok ? colors.green : colors.red) : accent;
  const bg = flash ? (flash.ok ? colors.greenBg : colors.redBg) : colors.surface;

  return (
    <View style={[dataStyles.root, narrow && dataStyles.rootNarrow]}>
      <DataHeader
        title={challenge.title}
        instruction={challenge.instruction}
        moduleId={moduleId}
        mood={flash && !flash.ok ? 'worried' : mult > 1 ? 'stoked' : 'happy'}
        hint="True or false? Press T / F on a keyboard."
        stats={
          <View style={{ flexDirection: 'row', gap: 6 }}>
            <StatChip label="Q" value={`${i + 1}/${deck.length}`} />
            <StatChip label="STREAK" value={mult > 1 ? `${streak} ×${mult}` : streak} color={mult > 1 ? colors.gold : colors.textDim} />
          </View>
        }
      />
      <TimerBar left={left} total={ms} color={accent} />
      <Animated.View style={[styles.card, { borderColor: border, backgroundColor: bg }, shake.style, pop.style]}>
        <GlossaryText domain={moduleId} style={[styles.text, narrow && { fontSize: 19, lineHeight: 25 }]}>
          {s?.text ?? ''}
        </GlossaryText>
        {flash && (
          <View style={{ gap: 4 }}>
            <Text style={[styles.verdict, { color: flash.ok ? colors.green : colors.red }]}>
              {flash.ok ? (mult > 1 ? `Right! Streak ×${mult}` : 'Right!') : `${flash.timeout ? 'Time! ' : ''}It's ${s.truth ? 'TRUE' : 'FALSE'}`}
            </Text>
            {!flash.ok && (
              <GlossaryText domain={moduleId} style={styles.why}>
                {s.why}
              </GlossaryText>
            )}
          </View>
        )}
      </Animated.View>
      <View style={styles.row}>
        {[true, false].map((v) => (
          <Pressable
            key={String(v)}
            accessibilityRole="button"
            accessibilityLabel={v ? 'True' : 'False'}
            onPress={() => answer(v)}
            style={({ pressed }) => [
              styles.btn,
              { backgroundColor: v ? colors.green : colors.red, borderColor: v ? colors.greenShadow : colors.redShadow },
              pressed && { transform: [{ translateY: 3 }], borderBottomWidth: 3 },
              !!flash && { opacity: 0.5 },
            ]}
          >
            <Text style={[styles.btnText, { color: v ? '#0F1A06' : '#FFFFFF' }]}>{v ? 'TRUE' : 'FALSE'}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { minHeight: 170, borderRadius: 22, borderWidth: 3, borderBottomWidth: 7, padding: 20, justifyContent: 'center', gap: 12 },
  text: { fontFamily: fonts.black, fontSize: 22, lineHeight: 29, color: colors.text, textAlign: 'center' },
  verdict: { fontFamily: fonts.black, fontSize: 16, textAlign: 'center' },
  why: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 19, color: colors.text, textAlign: 'center' },
  row: { flexDirection: 'row', gap: 12 },
  btn: { flex: 1, height: 76, borderRadius: 20, borderBottomWidth: 6, alignItems: 'center', justifyContent: 'center' },
  btnText: { fontFamily: fonts.brand, fontSize: 22, letterSpacing: 1 },
});
