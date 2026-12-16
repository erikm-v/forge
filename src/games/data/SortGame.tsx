import { useMemo, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { fx } from '@/src/audio/sfx';
import { colors, fonts } from '@/src/theme';
import type { SortChallenge } from '@/src/modules/types';
import type { GameResult } from '../types';
import { DataHeader, ResultPanel, StatChip, TimerBar, dataStyles, finishWith, shuffled, useCountdown, useKeys, useNarrow, usePop, useShake, type Miss } from './kit';

type Props = { challenge: SortChallenge; accent: string; moduleId: string; onComplete: (r: GameResult) => void };

const BASE_MS = 7000;
const MIN_MS = 3800;

/** Bin Sort: each card must go in the left or right bin before its timer runs out. Speeds up as the streak builds. */
export function SortGame({ challenge, accent, moduleId, onComplete }: Props) {
  const narrow = useNarrow();
  const items = useMemo(() => shuffled(challenge.items), [challenge]);
  const [i, setI] = useState(0);
  const [right, setRight] = useState(0);
  const [streak, setStreak] = useState(0);
  const [best, setBest] = useState(0);
  const [misses, setMisses] = useState<Miss[]>([]);
  const [flash, setFlash] = useState<null | { ok: boolean; bin: 0 | 1 | -1; why?: string }>(null);
  const [done, setDone] = useState(false);
  const shake = useShake();
  const pop = usePop();

  const item = items[i];
  const ms = Math.max(MIN_MS, BASE_MS - streak * 350);

  const answer = (bin: 0 | 1 | -1) => {
    if (flash || done || !item) return;
    const ok = bin === item.bin;
    if (ok) {
      fx.good();
      pop.pop();
      setRight((n) => n + 1);
      setStreak(streak + 1);
      setBest((b) => Math.max(b, streak + 1));
    } else {
      fx.bad();
      shake.shake();
      setStreak(0);
      setMisses((m) => [
        ...m,
        { label: item.label, detail: `${bin === -1 ? 'Too slow. ' : ''}Goes in "${challenge.bins[item.bin]}".${item.why ? ` ${item.why}` : ''}` },
      ]);
    }
    setFlash({ ok, bin, why: ok ? undefined : item.why });
    setTimeout(
      () => {
        setFlash(null);
        if (i + 1 >= items.length) setDone(true);
        else setI((n) => n + 1);
      },
      ok ? 450 : 1500,
    );
  };

  const left = useCountdown(ms, !flash && !done, i, () => answer(-1));

  useKeys((k) => {
    if (k === 'ArrowLeft' || k === '1') answer(0);
    if (k === 'ArrowRight' || k === '2') answer(1);
  });

  const score = items.length ? (right / items.length) * 100 : 100;

  if (done) {
    return (
      <View style={[dataStyles.root, narrow && dataStyles.rootNarrow]}>
        <ResultPanel
          moduleId={moduleId}
          score={Math.round(score)}
          headline={right === items.length ? 'Clean sort!' : `${right}/${items.length} sorted`}
          misses={misses}
          onContinue={() => finishWith(score, onComplete)}
        />
      </View>
    );
  }

  const cardBorder = flash ? (flash.ok ? colors.green : colors.red) : accent;
  const cardBg = flash ? (flash.ok ? colors.greenBg : colors.redBg) : colors.surface;

  return (
    <View style={[dataStyles.root, narrow && dataStyles.rootNarrow]}>
      <DataHeader
        title={challenge.title}
        instruction={challenge.instruction}
        moduleId={moduleId}
        mood={flash && !flash.ok ? 'worried' : streak >= 4 ? 'stoked' : 'happy'}
        hint="Tap a bin (or use ← →) before the bar runs out."
        stats={
          <View style={styles.stats}>
            <StatChip label="CARD" value={`${i + 1}/${items.length}`} />
            <StatChip label="STREAK" value={streak} color={streak >= 3 ? colors.gold : colors.textDim} />
          </View>
        }
      />
      <TimerBar left={left} total={ms} color={accent} />
      <Animated.View style={[styles.card, { borderColor: cardBorder, backgroundColor: cardBg }, shake.style, pop.style]}>
        <Text style={[styles.cardText, narrow && { fontSize: 20, lineHeight: 26 }]}>{item?.label}</Text>
        {flash && !flash.ok && (
          <Text style={styles.cardWhy}>
            {challenge.bins[item.bin]}
            {flash.why ? ` · ${flash.why}` : ''}
          </Text>
        )}
      </Animated.View>
      <View style={styles.bins}>
        {challenge.bins.map((b, bi) => {
          const hit = flash && (flash.bin === bi || (!flash.ok && item?.bin === bi));
          const good = hit && item?.bin === bi;
          return (
            <Pressable
              key={b}
              accessibilityRole="button"
              accessibilityLabel={b}
              onPress={() => answer(bi as 0 | 1)}
              style={({ pressed }) => [
                styles.bin,
                { borderColor: hit ? (good ? colors.green : colors.red) : colors.borderHi, backgroundColor: hit ? (good ? colors.greenBg : colors.redBg) : colors.bgDeep },
                pressed && { transform: [{ translateY: 3 }] },
              ]}
            >
              <Text style={styles.binArrow}>{bi === 0 ? '←' : '→'}</Text>
              <Text style={[styles.binText, narrow && { fontSize: 15 }]}>{b}</Text>
            </Pressable>
          );
        })}
      </View>
      {best >= 3 && <Text style={styles.best}>Best streak {best}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: 'row', gap: 6 },
  card: {
    minHeight: 150,
    borderRadius: 22,
    borderWidth: 3,
    borderBottomWidth: 7,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  cardText: { fontFamily: fonts.black, fontSize: 24, lineHeight: 31, color: colors.text, textAlign: 'center' },
  cardWhy: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 19, color: colors.red, textAlign: 'center' },
  bins: { flexDirection: 'row', gap: 12 },
  bin: {
    flex: 1,
    minHeight: 96,
    borderRadius: 20,
    borderWidth: 3,
    borderBottomWidth: 7,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    gap: 4,
  },
  binArrow: { fontFamily: fonts.black, fontSize: 18, color: colors.textMute },
  binText: { fontFamily: fonts.black, fontSize: 17, color: colors.text, textAlign: 'center' },
  best: { fontFamily: fonts.heavy, fontSize: 12, letterSpacing: 1.5, color: colors.gold, textAlign: 'center' },
});
