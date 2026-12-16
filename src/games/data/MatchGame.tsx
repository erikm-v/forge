import { useEffect, useMemo, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { fx, play } from '@/src/audio/sfx';
import { colors, fonts } from '@/src/theme';
import type { MatchChallenge } from '@/src/modules/types';
import type { GameResult } from '../types';
import { DataHeader, ResultPanel, StatChip, dataStyles, finishWith, shuffled, useNarrow, useShake, type Miss } from './kit';

type Props = { challenge: MatchChallenge; accent: string; moduleId: string; onComplete: (r: GameResult) => void };
type Side = 'a' | 'b';

/** Pair Up: tap a term, then its partner. Every wrong pairing costs points; a quick clear earns a time bonus. */
export function MatchGame({ challenge, accent, moduleId, onComplete }: Props) {
  const narrow = useNarrow();
  const pairs = challenge.pairs;
  const left = useMemo(() => shuffled(pairs.map((p, i) => ({ i, text: p.a }))), [pairs]);
  const right = useMemo(() => shuffled(pairs.map((p, i) => ({ i, text: p.b }))), [pairs]);
  const [pick, setPick] = useState<{ side: Side; i: number } | null>(null);
  const [matched, setMatched] = useState<Set<number>>(new Set());
  const [bad, setBad] = useState<{ a: number; b: number } | null>(null);
  const [wrong, setWrong] = useState(0);
  const [misses, setMisses] = useState<Miss[]>([]);
  const [startedAt] = useState(() => Date.now());
  const [secs, setSecs] = useState(0);
  const [done, setDone] = useState(false);
  const shake = useShake();

  useEffect(() => {
    if (done) return;
    const id = setInterval(() => setSecs(Math.floor((Date.now() - startedAt) / 1000)), 500);
    return () => clearInterval(id);
  }, [done, startedAt]);

  const tap = (side: Side, i: number) => {
    if (done || bad || matched.has(i)) return;
    if (!pick || pick.side === side) {
      play('tap', 0.7);
      setPick(pick && pick.side === side && pick.i === i ? null : { side, i });
      return;
    }
    const a = side === 'a' ? i : pick.i;
    const b = side === 'b' ? i : pick.i;
    setPick(null);
    if (a === b) {
      fx.good();
      const next = new Set(matched);
      next.add(a);
      setMatched(next);
      if (next.size === pairs.length) setTimeout(() => setDone(true), 450);
    } else {
      fx.bad();
      shake.shake();
      setWrong((n) => n + 1);
      setMisses((m) => (m.some((x) => x.label === pairs[a].a) ? m : [...m, { label: pairs[a].a, detail: pairs[a].b }]));
      setBad({ a, b });
      setTimeout(() => setBad(null), 700);
    }
  };

  const par = pairs.length * 5;
  const timeBonus = Math.max(0, Math.min(10, par - secs));
  const score = Math.max(0, Math.min(100, 100 - wrong * 12 + (wrong === 0 ? 0 : timeBonus)));

  if (done) {
    return (
      <View style={[dataStyles.root, narrow && dataStyles.rootNarrow]}>
        <ResultPanel
          moduleId={moduleId}
          score={Math.round(score)}
          headline={wrong === 0 ? 'Perfect pairs!' : `Matched in ${secs}s`}
          misses={misses}
          onContinue={() => finishWith(score, onComplete)}
        />
      </View>
    );
  }

  const tile = (side: Side, t: { i: number; text: string }) => {
    const isMatched = matched.has(t.i);
    const isPick = pick?.side === side && pick.i === t.i;
    const isBad = bad && (side === 'a' ? bad.a : bad.b) === t.i;
    const border = isMatched ? colors.green : isBad ? colors.red : isPick ? accent : colors.border;
    const bg = isMatched ? colors.greenBg : isBad ? colors.redBg : isPick ? colors.surfaceHi : colors.surface;
    const body = (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t.text}
        accessibilityState={{ selected: isPick, disabled: isMatched }}
        onPress={() => tap(side, t.i)}
        style={({ pressed }) => [
          styles.tile,
          narrow && styles.tileNarrow,
          { borderColor: border, backgroundColor: bg, opacity: isMatched ? 0.55 : 1 },
          pressed && !isMatched && { transform: [{ translateY: 2 }] },
        ]}
      >
        <Text style={[side === 'a' ? styles.termText : styles.defText, narrow && { fontSize: side === 'a' ? 14 : 13 }]}>{t.text}</Text>
      </Pressable>
    );
    return isBad ? (
      <Animated.View key={`${side}${t.i}`} style={shake.style}>
        {body}
      </Animated.View>
    ) : (
      <View key={`${side}${t.i}`}>{body}</View>
    );
  };

  return (
    <View style={[dataStyles.root, narrow && dataStyles.rootNarrow]}>
      <DataHeader
        title={challenge.title}
        instruction={challenge.instruction}
        moduleId={moduleId}
        mood={bad ? 'worried' : matched.size === pairs.length ? 'stoked' : 'happy'}
        hint="Tap one card on each side to pair them."
        stats={
          <View style={{ flexDirection: 'row', gap: 6 }}>
            <StatChip label="PAIRS" value={`${matched.size}/${pairs.length}`} color={accent} />
            <StatChip label="TIME" value={`${secs}s`} />
            <StatChip label="MISS" value={wrong} color={wrong ? colors.red : colors.textDim} />
          </View>
        }
      />
      <View style={styles.cols}>
        <View style={styles.col}>{left.map((t) => tile('a', t))}</View>
        <View style={[styles.col, { flex: 1.35 }]}>{right.map((t) => tile('b', t))}</View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  cols: { flexDirection: 'row', gap: 10 },
  col: { flex: 1, gap: 10 },
  tile: {
    minHeight: 62,
    borderRadius: 16,
    borderWidth: 2,
    borderBottomWidth: 5,
    paddingVertical: 10,
    paddingHorizontal: 12,
    justifyContent: 'center',
  },
  tileNarrow: { minHeight: 56, paddingHorizontal: 9, borderRadius: 14 },
  termText: { fontFamily: fonts.black, fontSize: 16, color: colors.text },
  defText: { fontFamily: fonts.bold, fontSize: 14.5, lineHeight: 19, color: colors.text },
});
