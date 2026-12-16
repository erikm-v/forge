import { useMemo, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { fx, play } from '@/src/audio/sfx';
import { ChunkyButton } from '@/src/components/ChunkyButton';
import { GlossaryText } from '@/src/components/Glossary';
import { colors, fonts } from '@/src/theme';
import type { OddOneChallenge } from '@/src/modules/types';
import type { GameResult } from '../types';
import { DataHeader, ResultPanel, StatChip, TimerBar, dataStyles, finishWith, shuffled, useCountdown, useKeys, useNarrow, usePop, useShake, type Miss } from './kit';

type Props = { challenge: OddOneChallenge; accent: string; moduleId: string; onComplete: (r: GameResult) => void };

const ROUND_MS = 15000;

/** Odd One Out: four cards, one doesn't belong. Faster answers score more. */
export function OddOneGame({ challenge, accent, moduleId, onComplete }: Props) {
  const narrow = useNarrow();
  // shuffle the options within each round, tracking where the odd one lands
  const rounds = useMemo(
    () =>
      shuffled(challenge.rounds).map((r) => {
        const order = shuffled(r.options.map((_, k) => k));
        return { options: order.map((k) => r.options[k]), odd: order.indexOf(r.odd), why: r.why };
      }),
    [challenge],
  );
  const [ri, setRi] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [pts, setPts] = useState<number[]>([]);
  const [misses, setMisses] = useState<Miss[]>([]);
  const [done, setDone] = useState(false);
  const shake = useShake();
  const pop = usePop();
  const r = rounds[ri];
  const revealed = pick !== null || timedOut;

  const choose = (k: number | null) => {
    if (revealed || done) return;
    const ok = k === r.odd;
    const speed = left / ROUND_MS;
    if (k === null) setTimedOut(true);
    else setPick(k);
    if (ok) {
      fx.good();
      pop.pop();
      setPts((p) => [...p, 80 + Math.round(20 * speed)]);
    } else {
      fx.bad();
      shake.shake();
      setPts((p) => [...p, 0]);
      setMisses((m) => [...m, { label: `Odd one: ${r.options[r.odd]}`, detail: r.why }]);
    }
  };

  const left = useCountdown(ROUND_MS, !revealed && !done, ri, () => choose(null));

  const next = () => {
    play('step');
    if (ri + 1 >= rounds.length) setDone(true);
    else {
      setRi(ri + 1);
      setPick(null);
      setTimedOut(false);
    }
  };

  useKeys((k) => {
    if (/^[1-4]$/.test(k)) choose(Number(k) - 1);
    if (k === 'Enter' && revealed) next();
  });

  const score = rounds.length ? pts.reduce((a, b) => a + b, 0) / rounds.length : 100;

  if (done) {
    const hits = pts.filter((p) => p > 0).length;
    return (
      <View style={[dataStyles.root, narrow && dataStyles.rootNarrow]}>
        <ResultPanel
          moduleId={moduleId}
          score={Math.round(score)}
          headline={hits === rounds.length ? 'Sharp eye!' : `${hits}/${rounds.length} spotted`}
          misses={misses}
          onContinue={() => finishWith(score, onComplete)}
        />
      </View>
    );
  }

  const ok = pick === r.odd;

  return (
    <View style={[dataStyles.root, narrow && dataStyles.rootNarrow]}>
      <DataHeader
        title={challenge.title}
        instruction={challenge.instruction}
        moduleId={moduleId}
        mood={!revealed ? 'happy' : ok ? 'stoked' : 'worried'}
        hint="Tap the one that doesn't belong. Faster = more points."
        stats={<StatChip label="ROUND" value={`${ri + 1}/${rounds.length}`} color={accent} />}
      />
      <TimerBar left={left} total={ROUND_MS} color={accent} />
      <Animated.View style={[styles.grid, revealed && !ok ? shake.style : pop.style]}>
        {r.options.map((o, k) => {
          let border: string = colors.border;
          let bg: string = colors.surface;
          if (revealed) {
            if (k === r.odd) {
              border = colors.green;
              bg = colors.greenBg;
            } else if (k === pick) {
              border = colors.red;
              bg = colors.redBg;
            }
          }
          return (
            <Pressable
              key={`${ri}-${k}`}
              accessibilityRole="button"
              accessibilityLabel={o}
              onPress={() => choose(k)}
              style={({ pressed }) => [
                styles.tile,
                narrow && styles.tileNarrow,
                { borderColor: border, backgroundColor: bg, opacity: revealed && k !== r.odd && k !== pick ? 0.5 : 1 },
                pressed && !revealed && { transform: [{ translateY: 2 }] },
              ]}
            >
              <Text style={styles.key}>{k + 1}</Text>
              <Text style={[styles.tileText, narrow && { fontSize: 15 }]}>{o}</Text>
            </Pressable>
          );
        })}
      </Animated.View>
      {revealed && (
        <View style={[styles.verdict, { backgroundColor: ok ? colors.greenBg : colors.redBg }]}>
          <Text style={[styles.verdictTitle, { color: ok ? colors.green : colors.red }]}>
            {ok ? `Got it · +${pts[pts.length - 1]}` : timedOut ? 'Out of time' : 'Not that one'}
          </Text>
          <GlossaryText domain={moduleId} style={styles.verdictText}>
            {r.why}
          </GlossaryText>
        </View>
      )}
      {revealed && <ChunkyButton label={ri + 1 >= rounds.length ? 'See results' : 'Next round'} variant="green" size="lg" onPress={next} />}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: {
    flexBasis: '46%',
    flexGrow: 1,
    minHeight: 92,
    borderRadius: 18,
    borderWidth: 2,
    borderBottomWidth: 5,
    padding: 14,
    justifyContent: 'center',
    gap: 6,
  },
  tileNarrow: { minHeight: 78, padding: 11 },
  key: { fontFamily: fonts.heavy, fontSize: 12, color: colors.textMute },
  tileText: { fontFamily: fonts.black, fontSize: 17, lineHeight: 22, color: colors.text },
  verdict: { borderRadius: 14, padding: 12, gap: 4 },
  verdictTitle: { fontFamily: fonts.black, fontSize: 17 },
  verdictText: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 19, color: colors.text },
});
