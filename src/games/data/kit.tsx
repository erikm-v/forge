import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Platform, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { fx } from '@/src/audio/sfx';
import { ChunkyButton } from '@/src/components/ChunkyButton';
import { CraftArt, type ArtMood } from '@/src/components/CraftArt';
import { GlossaryText } from '@/src/components/Glossary';
import { StarIcon } from '@/src/components/Icons';
import { colors, fonts } from '@/src/theme';
import type { GameResult } from '../types';

export const OUT = '#0C1014';

export function shuffled<T>(arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function starsFor(score: number) {
  return score >= 90 ? 3 : score >= 65 ? 2 : 1;
}

export function useNarrow() {
  const { width } = useWindowDimensions();
  return width < 420;
}

/** Web-only keyboard shortcuts. The handler is read through a ref, so it can change every render. */
export function useKeys(handler: (key: string) => void) {
  const ref = useRef(handler);
  useEffect(() => {
    ref.current = handler;
  });
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const on = (e: KeyboardEvent) => ref.current(e.key);
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, []);
}

/**
 * Countdown that ticks while `running`. Calls `onExpire` once when it hits zero.
 * Restarts whenever `resetKey` changes.
 */
export function useCountdown(ms: number, running: boolean, resetKey: unknown, onExpire: () => void) {
  const [left, setLeft] = useState(ms);
  const expire = useRef(onExpire);
  const keyRef = useRef(resetKey);
  const remaining = useRef(ms);
  useEffect(() => {
    expire.current = onExpire;
  });
  useEffect(() => {
    if (keyRef.current !== resetKey) {
      keyRef.current = resetKey;
      remaining.current = ms;
      setLeft(ms);
    }
    if (!running) return;
    const started = Date.now();
    const base = remaining.current;
    const id = setInterval(() => {
      const next = Math.max(0, base - (Date.now() - started));
      remaining.current = next;
      setLeft(next);
      if (next <= 0) {
        clearInterval(id);
        expire.current();
      }
    }, 80);
    return () => clearInterval(id);
  }, [running, resetKey, ms]);
  return left;
}

/** A short horizontal shake, for wrong answers. */
export function useShake() {
  const [v] = useState(() => new Animated.Value(0));
  const shake = () => {
    v.setValue(0);
    Animated.sequence(
      [8, -8, 6, -6, 0].map((x) => Animated.timing(v, { toValue: x, duration: 45, useNativeDriver: Platform.OS !== 'web' })),
    ).start();
  };
  return { style: { transform: [{ translateX: v }] }, shake };
}

/** A quick pop, for right answers. */
export function usePop() {
  const [v] = useState(() => new Animated.Value(1));
  const pop = () => {
    v.setValue(0.92);
    Animated.spring(v, { toValue: 1, friction: 4, tension: 160, useNativeDriver: Platform.OS !== 'web' }).start();
  };
  return { style: { transform: [{ scale: v }] }, pop };
}

type HeaderProps = {
  title: string;
  instruction: string;
  moduleId: string;
  mood?: ArtMood;
  hint?: string;
  stats?: ReactNode;
};

export function DataHeader({ title, instruction, moduleId, mood = 'happy', hint, stats }: HeaderProps) {
  const narrow = useNarrow();
  return (
    <View style={{ gap: narrow ? 10 : 14 }}>
      <View style={styles.kickerRow}>
        <Text style={styles.kicker} numberOfLines={1}>
          {title.toUpperCase()}
        </Text>
        {stats}
      </View>
      <View style={styles.prompt}>
        <CraftArt moduleId={moduleId} size={narrow ? 54 : 76} mood={mood} />
        <View style={styles.bubble}>
          <GlossaryText domain={moduleId} style={[styles.bubbleText, narrow && styles.bubbleTextNarrow]}>
            {instruction}
          </GlossaryText>
          {hint ? <Text style={styles.hint}>{hint}</Text> : null}
        </View>
      </View>
    </View>
  );
}

export function StatChip({ label, value, color = colors.textDim }: { label: string; value: string | number; color?: string }) {
  return (
    <View style={[styles.chip, { borderColor: color }]}>
      <Text style={[styles.chipLabel, { color }]}>{label}</Text>
      <Text style={[styles.chipValue, { color }]}>{value}</Text>
    </View>
  );
}

export function TimerBar({ left, total, color }: { left: number; total: number; color: string }) {
  const pct = Math.max(0, Math.min(1, left / total));
  const c = pct < 0.25 ? colors.red : pct < 0.5 ? colors.gold : color;
  return (
    <View style={styles.timer}>
      <View style={[styles.timerFill, { width: `${pct * 100}%`, backgroundColor: c }]} />
    </View>
  );
}

export type Miss = { label: string; detail: string };

type ResultProps = {
  moduleId: string;
  score: number;
  headline: string;
  misses: Miss[];
  onContinue: () => void;
};

/** End-of-game card: stars, score, and a review of anything missed. */
export function ResultPanel({ moduleId, score, headline, misses, onContinue }: ResultProps) {
  const stars = starsFor(score);
  useEffect(() => {
    if (stars >= 2) fx.win();
    else fx.bad();
  }, [stars]);
  return (
    <View style={styles.result}>
      <CraftArt moduleId={moduleId} size={110} mood={stars === 3 ? 'stoked' : stars === 1 ? 'worried' : 'happy'} variant={1} />
      <Text style={styles.resultTitle}>{headline}</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {[1, 2, 3].map((n) => (
          <StarIcon key={n} size={n === 2 ? 46 : 36} color={n <= stars ? colors.gold : colors.locked} />
        ))}
      </View>
      <Text style={styles.resultScore}>{score}%</Text>
      {misses.length > 0 && (
        <View style={styles.missList}>
          <Text style={styles.missHead}>REVIEW</Text>
          {misses.slice(0, 8).map((m, i) => (
            <View key={`${m.label}-${i}`} style={styles.miss}>
              <Text style={styles.missLabel}>{m.label}</Text>
              <GlossaryText domain={moduleId} style={styles.missDetail}>
                {m.detail}
              </GlossaryText>
            </View>
          ))}
        </View>
      )}
      <ChunkyButton label="Continue" variant="green" size="lg" onPress={onContinue} style={{ alignSelf: 'stretch', marginTop: 8 }} />
    </View>
  );
}

export function finishWith(score: number, onComplete: (r: GameResult) => void) {
  const s = Math.max(0, Math.min(100, Math.round(score)));
  onComplete({ score: s, stars: starsFor(s) });
}

export const dataStyles = StyleSheet.create({
  root: { width: '100%', maxWidth: 760, alignSelf: 'center', padding: 16, gap: 16 },
  rootNarrow: { padding: 10, gap: 12 },
});

const styles = StyleSheet.create({
  kickerRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  kicker: { flex: 1, minWidth: 120, fontFamily: fonts.heavy, fontSize: 13, letterSpacing: 2, color: colors.textDim },
  prompt: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  bubble: { flex: 1, minWidth: 0, borderWidth: 2, borderColor: colors.border, borderRadius: 18, padding: 14, backgroundColor: colors.surface },
  bubbleText: { fontFamily: fonts.bold, fontSize: 17, color: colors.text, lineHeight: 23 },
  bubbleTextNarrow: { fontSize: 15, lineHeight: 20 },
  hint: { fontFamily: fonts.medium, fontSize: 13, color: colors.textMute, marginTop: 4 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, borderWidth: 2, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3 },
  chipLabel: { fontFamily: fonts.heavy, fontSize: 10, letterSpacing: 1 },
  chipValue: { fontFamily: fonts.black, fontSize: 14 },
  timer: { height: 10, borderRadius: 5, backgroundColor: colors.surfaceHi, overflow: 'hidden' },
  timerFill: { height: '100%', borderRadius: 5 },
  result: { alignItems: 'center', gap: 10, paddingVertical: 8 },
  resultTitle: { fontFamily: fonts.brand, fontSize: 28, color: colors.gold, textAlign: 'center' },
  resultScore: { fontFamily: fonts.black, fontSize: 22, color: colors.text },
  missList: { alignSelf: 'stretch', gap: 8, marginTop: 6 },
  missHead: { fontFamily: fonts.heavy, fontSize: 12, letterSpacing: 2, color: colors.textMute },
  miss: { borderWidth: 2, borderColor: colors.redShadow, backgroundColor: colors.redBg, borderRadius: 14, padding: 12, gap: 3 },
  missLabel: { fontFamily: fonts.heavy, fontSize: 15, color: colors.text },
  missDetail: { fontFamily: fonts.medium, fontSize: 14, color: colors.textDim, lineHeight: 19 },
});
