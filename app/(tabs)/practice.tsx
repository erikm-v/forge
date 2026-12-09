import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { GlossaryText } from '@/src/components/Glossary';
import { ChunkyButton } from '@/src/components/ChunkyButton';
import { CraftArt } from '@/src/components/CraftArt';
import { CraftIcon } from '@/src/components/Icons';
import { ProgressBar } from '@/src/components/ProgressBar';
import { buildPracticePool, deckForSession, skillLabel, type PracticeCard } from '@/src/practice/pool';
import { ChallengeRenderer } from '@/src/games/ChallengeRenderer';
import type { GameResult } from '@/src/games/types';
import { challengeForScenario, KIND_INFO, scenarios, type Scenario } from '@/src/practice/scenarios';
import { useProgressStore, weakestSkills } from '@/src/store/progressStore';
import { colors, craftOf, fonts } from '@/src/theme';

const POOL = buildPracticePool();
const DRILL_LEN = 10;
/** deck positions that are hands-on minigame variants instead of questions */
const GAME_SLOTS = [2, 5, 8];

type Phase = 'ready' | 'drill' | 'results';
type SessionHit = { card: PracticeCard; correct: boolean };

/** Pick distinct-game variants, favouring ones not yet cleared. */
function pickGames(best: Record<string, number>, n: number): Scenario[] {
  const ranked = scenarios
    .map((s) => ({ s, w: (best[s.id] ? 0 : 1) + (3 - (best[s.id] ?? 0)) * 0.2 + Math.random() }))
    .sort((a, b) => b.w - a.w);
  const out: Scenario[] = [];
  const kinds = new Set<string>();
  for (const { s } of ranked) {
    if (out.length >= n) break;
    if (kinds.has(s.kind)) continue;
    kinds.add(s.kind);
    out.push(s);
  }
  return out;
}

/** A pseudo practice card so a minigame result feeds the same weakness report. */
function gameAsCard(s: Scenario): PracticeCard {
  return {
    id: `game/${s.id}`,
    moduleId: s.moduleId,
    unitId: s.unitId,
    unitTitle: s.title,
    skillKey: `${s.moduleId}:${s.unitId}`,
    prompt: s.title,
    options: [],
    correctIndex: 0,
    explanation: '',
  };
}

export default function PracticeScreen() {
  const insets = useSafeAreaInsets();
  const recordPractice = useProgressStore((s) => s.recordPractice);

  const [phase, setPhase] = useState<Phase>('ready');
  const [deck, setDeck] = useState<PracticeCard[]>([]);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [verdict, setVerdict] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [hits, setHits] = useState<SessionHit[]>([]);
  const [games, setGames] = useState<Record<number, Scenario>>({});
  const recordScenario = useProgressStore((s) => s.recordScenario);

  // Snapshot stats only when opening results so the live store update mid-drill never reshuffles cards.
  const [quickPicks] = useState(() => pickGames({}, 6).concat(pickGames({}, 6)).filter((s, i, a) => a.findIndex((q) => q.id === s.id) === i).slice(0, 10));
  const [resultWeak, setResultWeak] = useState<ReturnType<typeof weakestSkills>>([]);

  const card = deck[index];
  const seen = new Set<string>();
  const game = games[index];
  const craft = card ? craftOf(card.moduleId) : craftOf('manual-driving');
  const correctCount = hits.filter((h) => h.correct).length;

  const startDrill = useCallback(() => {
    const st = useProgressStore.getState();
    const picked = pickGames(st.scenarioBest ?? {}, GAME_SLOTS.length);
    const quiz = deckForSession(POOL, st.skillStats, DRILL_LEN - picked.length);
    const g: Record<number, Scenario> = {};
    const next: PracticeCard[] = [];
    let qi = 0;
    for (let i = 0; i < DRILL_LEN; i++) {
      const slot = GAME_SLOTS.indexOf(i);
      if (slot >= 0 && picked[slot]) {
        g[i] = picked[slot];
        next.push(gameAsCard(picked[slot]));
      } else next.push(quiz[qi++ % quiz.length]);
    }
    setGames(g);
    setDeck(next);
    setIndex(0);
    setSelected(null);
    setVerdict('idle');
    setHits([]);
    setPhase('drill');
  }, []);

  const check = () => {
    if (!card || selected === null || verdict !== 'idle') return;
    const ok = selected === card.correctIndex;
    setVerdict(ok ? 'correct' : 'wrong');
    setHits((h) => [...h, { card, correct: ok }]);
    recordPractice(card.skillKey, ok);
  };

  const finishGame = (r: GameResult) => {
    if (!game || !card) return;
    const ok = r.stars >= 2;
    recordScenario(game.id, r.stars);
    recordPractice(card.skillKey, ok);
    setHits((h) => [...h, { card, correct: ok }]);
    next();
  };

  const next = () => {
    if (index + 1 >= deck.length) {
      setResultWeak(weakestSkills(useProgressStore.getState().skillStats, 5));
      setPhase('results');
      setSelected(null);
      setVerdict('idle');
      return;
    }
    setSelected(null);
    setVerdict('idle');
    setIndex((i) => i + 1);
  };

  const sessionWeak = useMemo(() => {
    const map: Record<string, { right: number; wrong: number }> = {};
    for (const h of hits) {
      const prev = map[h.card.skillKey] ?? { right: 0, wrong: 0 };
      map[h.card.skillKey] = {
        right: prev.right + (h.correct ? 1 : 0),
        wrong: prev.wrong + (h.correct ? 0 : 1),
      };
    }
    return weakestSkills(map, 5);
  }, [hits]);

  if (phase === 'drill' && card && game) {
    const gc = craftOf(game.moduleId);
    return (
      <View style={[styles.root, { paddingTop: insets.top }]}>
        <View style={styles.drillTop}>
          <Text style={[styles.kicker, { color: gc.main, flex: 1, marginRight: 10 }]} numberOfLines={1}>
            HANDS-ON · {KIND_INFO[game.kind].label.toUpperCase()}
          </Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Skip challenge" onPress={next} hitSlop={10}>
            <Text style={styles.skip}>
              {index + 1}/{DRILL_LEN} · Skip ▸
            </Text>
          </Pressable>
        </View>
        <ProgressBar value={index / DRILL_LEN} color={gc.main} height={8} style={{ marginHorizontal: 20, marginBottom: 6 }} />
        <View style={styles.gameCard}>
          <ChallengeRenderer key={`${index}-${game.id}`} challenge={challengeForScenario(game)} accent={gc.main} moduleId={game.moduleId} onComplete={finishGame} />
        </View>
      </View>
    );
  }

  if (phase === 'drill' && card) {
    return (
      <View style={[styles.root, { paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, 12) }]}>
        <View style={styles.drillTop}>
          <Text style={[styles.kicker, { color: craft.main }]}>SCROLL DRILL</Text>
          <Text style={styles.progressLabel}>
            {index + 1} / {DRILL_LEN}
          </Text>
        </View>
        <ProgressBar value={(index + (verdict === 'idle' ? 0 : 1)) / DRILL_LEN} color={craft.main} height={12} style={{ marginHorizontal: 20, marginBottom: 12 }} />

        <View style={[styles.fullCard, { borderColor: craft.shadow }]}>
          <View style={[styles.pill, { backgroundColor: craft.main, alignSelf: 'flex-start' }]}>
            <Text style={styles.pillText}>{card.unitTitle.toUpperCase()}</Text>
          </View>

          <View style={styles.cardSpeaker}>
            <CraftArt
              moduleId={card.moduleId}
              size={88}
              variant={index % 2}
              mood={verdict === 'wrong' ? 'worried' : verdict === 'correct' ? 'stoked' : 'happy'}
            />
            <GlossaryText domain={card.moduleId} seen={seen} style={styles.prompt}>
              {card.prompt}
            </GlossaryText>
          </View>

          <View style={styles.options}>
            {card.options.map((opt, i) => {
              let border: string = selected === i ? colors.blue : colors.border;
              let bg: string = selected === i ? '#142A3A' : colors.bg;
              if (verdict !== 'idle') {
                if (i === card.correctIndex) {
                  border = colors.green;
                  bg = colors.greenBg;
                } else if (i === selected) {
                  border = colors.red;
                  bg = colors.redBg;
                }
              }
              return (
                <Pressable
                  key={`${card.id}-${i}`}
                  accessibilityRole="button"
                  accessibilityLabel={opt}
                  onPress={() => verdict === 'idle' && setSelected(i)}
                  style={[styles.option, { borderColor: border, backgroundColor: bg }]}
                >
                  <Text style={styles.optKey}>{i + 1}</Text>
                  <GlossaryText domain={card.moduleId} seen={seen} style={styles.optText}>
                    {opt}
                  </GlossaryText>
                </Pressable>
              );
            })}
          </View>

          {verdict !== 'idle' && (
            <GlossaryText domain={card.moduleId} where="top" style={styles.explain}>
              {card.explanation}
            </GlossaryText>
          )}

          <View style={{ flex: 1 }} />

          <ChunkyButton
            label={verdict === 'idle' ? 'Check' : index + 1 >= DRILL_LEN ? 'See results' : 'Next'}
            variant={verdict === 'wrong' ? 'orange' : 'green'}
            size="lg"
            disabled={verdict === 'idle' && selected === null}
            onPress={verdict === 'idle' ? check : next}
            style={{ alignSelf: 'stretch' }}
          />
        </View>
      </View>
    );
  }

  if (phase === 'results') {
    return (
      <ScrollView
        style={styles.root}
        contentContainerStyle={[styles.resultsContent, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 40 }]}
      >
        <Text style={styles.title}>DRILL DONE</Text>
        <Text style={styles.sub}>
          {correctCount}/{DRILL_LEN} correct. Here is what this run exposed.
        </Text>

        <View style={styles.statsRow}>
          <View style={styles.statTile}>
            <Text style={styles.statVal}>{correctCount}</Text>
            <Text style={styles.statLab}>HIT</Text>
          </View>
          <View style={styles.statTile}>
            <Text style={[styles.statVal, { color: colors.red }]}>{DRILL_LEN - correctCount}</Text>
            <Text style={styles.statLab}>MISSED</Text>
          </View>
          <View style={styles.statTile}>
            <Text style={styles.statVal}>{Math.round((correctCount / DRILL_LEN) * 100)}%</Text>
            <Text style={styles.statLab}>SCORE</Text>
          </View>
        </View>

        <Text style={styles.section}>THIS RUN</Text>
        {sessionWeak.length === 0 ? (
          <Text style={styles.emptyWeak}>Clean sheet. No weak spots this drill.</Text>
        ) : (
          <View style={{ gap: 10, marginBottom: 8 }}>
            {sessionWeak.map((w) => {
              const c = craftOf(w.key.split(':')[0]);
              return (
                <View key={w.key} style={[styles.weakRow, { borderColor: c.shadow }]}>
                  <CraftIcon moduleId={w.key.split(':')[0]} size={28} color={c.main} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.weakTitle}>{skillLabel(w.key)}</Text>
                    <Text style={styles.weakSub}>
                      {w.wrong} miss{w.wrong === 1 ? '' : 'es'} this run
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        <Text style={styles.section}>OVERALL WEAKNESSES</Text>
        {resultWeak.length === 0 ? (
          <Text style={styles.emptyWeak}>Keep drilling to build a longer weakness map.</Text>
        ) : (
          <View style={{ gap: 10, marginBottom: 16 }}>
            {resultWeak.map((w) => {
              const c = craftOf(w.key.split(':')[0]);
              return (
                <View key={w.key} style={[styles.weakRow, { borderColor: c.shadow }]}>
                  <CraftIcon moduleId={w.key.split(':')[0]} size={28} color={c.main} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.weakTitle}>{skillLabel(w.key)}</Text>
                    <Text style={styles.weakSub}>
                      {w.wrong} miss{w.wrong === 1 ? '' : 'es'} · {Math.round(w.missRate * 100)}% miss rate
                    </Text>
                  </View>
                  <Text style={[styles.weakPct, { color: c.main }]}>{Math.round((1 - w.missRate) * 100)}%</Text>
                </View>
              );
            })}
          </View>
        )}

        <ChunkyButton label="Another scroll drill" variant="green" size="lg" onPress={startDrill} style={{ alignSelf: 'stretch' }} />
        <ChunkyButton label="Back" variant="ghost" onPress={() => setPhase('ready')} style={{ alignSelf: 'stretch', marginTop: 10 }} />
      </ScrollView>
    );
  }

  // ready
  const quick = quickPicks;
  return (
    <ScrollView style={styles.root} contentContainerStyle={[styles.content, { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 40 }]}>
      <Text style={styles.title}>PRACTICE</Text>
      <Text style={styles.sub}>Ten random drills from the whole app. Finish a run to see your weaknesses, then run it again as much as you want.</Text>

      <View style={[styles.hero, { borderColor: colors.goldShadow }]}>
        <CraftArt moduleId="manual-driving" size={110} mood="stoked" />
        <Text style={styles.heroTitle}>Scroll drill</Text>
        <Text style={styles.heroBody}>
          {DRILL_LEN - GAME_SLOTS.length} questions + {GAME_SLOTS.length} hands-on challenges. Weakness report at the end.
        </Text>
        <ChunkyButton label="Start scroll drill" variant="green" size="lg" onPress={startDrill} style={{ alignSelf: 'stretch', marginTop: 8 }} />
      </View>

      <Text style={[styles.section, { marginTop: 28 }]}>SCENARIO QUICK PLAY</Text>
      <Text style={styles.subTight}>
        {scenarios.length} minigame variants.{' '}
        <Text style={{ color: colors.blue }} onPress={() => router.push('/(tabs)/arcade' as never)}>
          See all in Arcade ▸
        </Text>
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingVertical: 8 }}>
        {quick.map((s) => {
          const c = craftOf(s.moduleId);
          return (
            <Pressable
              key={s.id}
              accessibilityRole="button"
              accessibilityLabel={s.title}
              onPress={() => router.push(`/scenario/${s.id}` as never)}
              style={[styles.scenarioChip, { borderColor: c.shadow, backgroundColor: c.soft }]}
            >
              <Text style={[styles.scenarioTag, { color: c.main }]}>{s.tag.toUpperCase()}</Text>
              <Text style={styles.scenarioTitle}>{s.title}</Text>
              <Text style={styles.scenarioBlurb} numberOfLines={2}>
                {s.blurb}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { width: '100%', maxWidth: 720, alignSelf: 'center', paddingHorizontal: 20 },
  resultsContent: { width: '100%', maxWidth: 720, alignSelf: 'center', paddingHorizontal: 20 },
  title: { fontFamily: fonts.brand, fontSize: 40, color: colors.gold },
  sub: { fontFamily: fonts.medium, fontSize: 15, color: colors.textDim, marginTop: 4, marginBottom: 18, lineHeight: 22 },
  subTight: { fontFamily: fonts.medium, fontSize: 14, color: colors.textMute, marginBottom: 4 },
  hero: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    borderWidth: 2,
    borderBottomWidth: 7,
    padding: 22,
    alignItems: 'center',
    gap: 8,
  },
  heroTitle: { fontFamily: fonts.black, fontSize: 26, color: colors.text },
  heroBody: { fontFamily: fonts.medium, fontSize: 15, color: colors.textDim, textAlign: 'center', lineHeight: 22, marginBottom: 4 },
  drillTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 6 },
  kicker: { fontFamily: fonts.heavy, fontSize: 13, letterSpacing: 2 },
  progressLabel: { fontFamily: fonts.heavy, fontSize: 14, color: colors.textMute },
  fullCard: {
    flex: 1,
    marginHorizontal: 12,
    backgroundColor: colors.surface,
    borderRadius: 24,
    borderWidth: 2,
    borderBottomWidth: 8,
    padding: 20,
    gap: 12,
  },
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 22 },
  statTile: { flex: 1, backgroundColor: colors.surface, borderRadius: 16, borderWidth: 2, borderColor: colors.border, padding: 12, alignItems: 'center' },
  statVal: { fontFamily: fonts.brand, fontSize: 26, color: colors.text },
  statLab: { fontFamily: fonts.heavy, fontSize: 11, letterSpacing: 1, color: colors.textMute, marginTop: 2 },
  section: { fontFamily: fonts.heavy, fontSize: 13, letterSpacing: 2, color: colors.textDim, marginBottom: 10, marginTop: 8 },
  emptyWeak: { fontFamily: fonts.medium, fontSize: 14, color: colors.textMute, marginBottom: 16 },
  weakRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 2,
    borderBottomWidth: 5,
    padding: 12,
  },
  weakTitle: { fontFamily: fonts.bold, fontSize: 15, color: colors.text },
  weakSub: { fontFamily: fonts.medium, fontSize: 12, color: colors.textMute, marginTop: 2 },
  weakPct: { fontFamily: fonts.brand, fontSize: 20 },
  pill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  pillText: { fontFamily: fonts.heavy, fontSize: 11, letterSpacing: 1, color: '#0C1014' },
  cardSpeaker: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  prompt: { flex: 1, fontFamily: fonts.black, fontSize: 24, color: colors.text, lineHeight: 30 },
  options: { gap: 10 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 2, borderBottomWidth: 5, borderRadius: 14, padding: 14 },
  optKey: { fontFamily: fonts.brand, fontSize: 16, color: colors.textMute, width: 22 },
  optText: { flex: 1, fontFamily: fonts.bold, fontSize: 16, color: colors.text },
  explain: { fontFamily: fonts.medium, fontSize: 14, color: colors.textDim, lineHeight: 20 },
  skip: { fontFamily: fonts.heavy, fontSize: 13, color: colors.textMute },
  gameCard: { flex: 1, minHeight: 0, marginHorizontal: 8, marginBottom: 8, borderRadius: 20, overflow: 'hidden', borderWidth: 2, borderColor: colors.border },
  scenarioChip: { width: 200, borderRadius: 18, borderWidth: 2, borderBottomWidth: 5, padding: 14 },
  scenarioTag: { fontFamily: fonts.heavy, fontSize: 11, letterSpacing: 1.5 },
  scenarioTitle: { fontFamily: fonts.black, fontSize: 18, color: colors.text, marginTop: 4 },
  scenarioBlurb: { fontFamily: fonts.medium, fontSize: 13, color: colors.textDim, marginTop: 6, lineHeight: 18 },
});
