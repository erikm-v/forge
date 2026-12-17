import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChunkyButton } from '@/src/components/ChunkyButton';
import { GlossaryText } from '@/src/components/Glossary';
import { FeedbackBar } from '@/src/components/FeedbackBar';
import { BoltIcon, CloseIcon, FuelIcon, StarIcon, CraftIcon } from '@/src/components/Icons';
import { CraftArt } from '@/src/components/CraftArt';
import { LessonVisual, hasLessonVisual } from '@/src/components/lesson/LessonVisual';
import { fx, play, preloadSfx } from '@/src/audio/sfx';
import { ProgressBar } from '@/src/components/ProgressBar';
import { ChallengeRenderer, gameLabel, isArcade } from '@/src/games/ChallengeRenderer';
import type { GameResult } from '@/src/games/types';
import { FINAL_PASS, drawFinalQuiz, getUnit } from '@/src/modules';
import { Patch } from '@/src/components/Patch';
import { useProgressStore } from '@/src/store/progressStore';
import { colors, craftOf, fonts } from '@/src/theme';

type Phase = 'lesson' | 'quiz' | 'challenge' | 'between' | 'reward' | 'empty';

export default function UnitFlowScreen() {
  const { moduleId, unitId, mode } = useLocalSearchParams<{ moduleId: string; unitId: string; mode?: string }>();
  const data = getUnit(moduleId, unitId);
  if (!data) {
    return (
      <View style={[styles.root, { alignItems: 'center', justifyContent: 'center' }]}>
        <Text style={styles.body}>Unit not found.</Text>
      </View>
    );
  }
  return <UnitFlow key={`${moduleId}/${unitId}/${mode ?? ''}`} data={data} arcade={mode === 'arcade'} />;
}

function UnitFlow({ data, arcade }: { data: NonNullable<ReturnType<typeof getUnit>>; arcade: boolean }) {
  const insets = useSafeAreaInsets();
  const { width: winW, height: winH } = useWindowDimensions();
  const completeUnit = useProgressStore((s) => s.completeUnit);
  const burnFuel = useProgressStore((s) => s.burnFuel);
  const recordPractice = useProgressStore((s) => s.recordPractice);
  const fuel = useProgressStore((s) => s.fuel);

  const [phase, setPhase] = useState<Phase>(arcade ? 'challenge' : 'lesson');
  const [lessonIndex, setLessonIndex] = useState(0);
  const [quizIndex, setQuizIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [verdict, setVerdict] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [correctCount, setCorrectCount] = useState(0);
  const [result, setResult] = useState<GameResult | null>(null);
  const [xpGained, setXpGained] = useState(0);
  const [failed, setFailed] = useState(false);
  const mainAction = useRef<() => void>(() => undefined);
  const [round, setRound] = useState(0);
  const [roundResults, setRoundResults] = useState<GameResult[]>([]);

  const unit = data.unit;
  // a final exam draws a fresh mix of questions from the whole module each run
  const [quiz] = useState(() => (data.unit.final ? drawFinalQuiz(data.module) : data.unit.quiz));
  const rounds = [unit.challenge, ...(unit.gauntlet ?? [])];
  const challenge = rounds[round];
  const craft = craftOf(data.module.id);
  const totalSteps = unit.lessons.length + quiz.length + rounds.length;
  const stepIndex =
    phase === 'lesson'
      ? lessonIndex
      : phase === 'quiz'
        ? unit.lessons.length + quizIndex
        : phase === 'challenge' || phase === 'between'
          ? unit.lessons.length + quiz.length + round
          : totalSteps;

  useEffect(() => {
    preloadSfx(['correct', 'wrong', 'tap', 'step', 'win']);
  }, []);

  useEffect(() => {
    if (phase === 'reward' && !failed) fx.win();
  }, [phase, failed]);

  const choose = (i: number) => {
    if (verdict !== 'idle') return;
    play('tap');
    setSelected(i);
  };
  const chooseRef = useRef(choose);
  useEffect(() => {
    chooseRef.current = choose;
  });

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const onKey = (e: KeyboardEvent) => {
      if (phase !== 'quiz' && phase !== 'lesson' && phase !== 'between') return;
      if (phase === 'quiz' && verdict === 'idle' && /^[1-4]$/.test(e.key)) {
        const i = Number(e.key) - 1;
        if (i < quiz[quizIndex].options.length) chooseRef.current(i);
      }
      if (e.key === 'Enter') mainAction.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, verdict, quizIndex, quiz]);

  const mod = data.module;

  const close = () => (router.canGoBack() ? router.back() : router.replace(arcade ? '/arcade' : '/'));

  const finish = async (last: GameResult) => {
    const all = [...roundResults, last];
    if (round < rounds.length - 1) {
      setRoundResults(all);
      setPhase('between');
      return;
    }
    const r: GameResult = {
      score: Math.round(all.reduce((n, x) => n + x.score, 0) / all.length),
      stars: Math.max(1, Math.round(all.reduce((n, x) => n + x.stars, 0) / all.length)),
    };
    setRoundResults(all);
    setResult(r);
    if (!arcade) {
      const quizPct = quiz.length ? correctCount / quiz.length : 1;
      if (unit.final && (quizPct * 100 + r.score) / 2 < FINAL_PASS) {
        setFailed(true);
        setPhase('reward');
        return;
      }
      const gained = await completeUnit(mod.id, unit.id, Math.round(quizPct * 50 + r.score * 0.5), r.stars);
      setXpGained(gained);
    }
    setPhase('reward');
  };

  const question = quiz[quizIndex];
  const arcadeGame = isArcade(challenge);

  let bar: ReactNode = null;
  let primary: () => void = () => undefined;
  if (phase === 'lesson') {
    primary = () => {
      play('step');
      if (lessonIndex < unit.lessons.length - 1) setLessonIndex((i) => i + 1);
      else setPhase(quiz.length ? 'quiz' : 'challenge');
    };
    bar = <FeedbackBar state="idle" label="Continue" onPress={primary} />;
  } else if (phase === 'quiz' && question) {
    primary = () => {
      if (verdict === 'idle') {
        if (selected === null) return;
        const skillKey = `${mod.id}:${unit.id}`;
        if (selected === question.correctIndex) {
          setCorrectCount((n) => n + 1);
          setVerdict('correct');
          fx.good();
          recordPractice(skillKey, true);
        } else {
          setVerdict('wrong');
          fx.bad();
          burnFuel();
          recordPractice(skillKey, false);
        }
        return;
      }
      if (verdict === 'wrong' && useProgressStore.getState().fuel <= 0) {
        setPhase('empty');
        return;
      }
      setVerdict('idle');
      setSelected(null);
      if (quizIndex < quiz.length - 1) setQuizIndex((i) => i + 1);
      else setPhase('challenge');
    };
    bar = (
      <FeedbackBar
        state={verdict}
        title={verdict === 'correct' ? ['Nailed it!', 'Solid!', 'Correct!'][quizIndex % 3] : 'Correct answer:'}
        domain={mod.id}
        detail={verdict === 'correct' ? question.explanation : `${question.options[question.correctIndex]}. ${question.explanation}`}
        label={verdict === 'idle' ? 'Check' : 'Continue'}
        disabled={verdict === 'idle' && selected === null}
        onPress={primary}
      />
    );
  }

  if (phase === 'between') {
    primary = () => {
      play('step');
      setRound((n) => n + 1);
      setPhase('challenge');
    };
    bar = <FeedbackBar state="idle" label={`Start round ${round + 2}`} onPress={primary} />;
  }

  useEffect(() => {
    mainAction.current = primary;
  });

  const slide = unit.lessons[lessonIndex];
  // each glossary term is underlined once per lesson slide / question
  const seen = new Set<string>();
  // The visual is the hero: on top for phones, left column on wide screens.
  // The phone height budget keeps a typical slide scroll-free on 360x640.
  const wideLesson = winW >= 760;
  const visualH = wideLesson
    ? Math.max(220, Math.min(winH - insets.top - insets.bottom - 220, 480))
    : Math.max(128, Math.min(winH - insets.top - insets.bottom - PHONE_CHROME - estimateCopyHeight(slide, winW - 32), 340));
  const visualW = wideLesson
    ? Math.min(visualH * (4 / 3), (Math.min(winW, 1100) - 64) * 0.56)
    : Math.min(visualH * (4 / 3), winW - 48);

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      {phase !== 'reward' && (
        <View style={styles.top}>
          <View style={styles.topInner}>
            <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={close} style={{ padding: 6 }}>
              <CloseIcon size={30} />
            </Pressable>
            <ProgressBar value={stepIndex / totalSteps} color={craft.main} height={18} style={{ flex: 1 }} />
            {!arcade && (
              <View style={styles.fuel}>
                <FuelIcon size={26} />
                <Text style={styles.fuelText}>{fuel}</Text>
              </View>
            )}
          </View>
        </View>
      )}

      {phase === 'challenge' && arcadeGame ? (
        <View style={styles.arcadeFill}>
          <ChallengeRenderer key={round} challenge={challenge} accent={craft.main} moduleId={mod.id} onComplete={finish} />
        </View>
      ) : (
      <ScrollView style={{ flex: 1 }} contentContainerStyle={[styles.scroll, phase === 'lesson' && styles.scrollFill]}>
        {phase === 'lesson' && slide && (
          <View style={[styles.lessonShell, wideLesson && styles.lessonShellWide]}>
            <View style={[styles.lessonHero, wideLesson && styles.lessonHeroWide, { borderColor: craft.shadow, backgroundColor: craft.soft }]}>
              {hasLessonVisual(slide.visual) ? (
                <LessonVisual key={slide.id} id={slide.visual} size={visualW} />
              ) : (
                <CraftArt moduleId={mod.id} size={Math.min(visualW, visualH)} variant={slide.artVariant ?? lessonIndex} />
              )}
            </View>

            <View style={[styles.lessonCopy, wideLesson && styles.lessonCopyWide]}>
              <View style={styles.kickerRow}>
                <View style={[styles.kickerIcon, { backgroundColor: craft.main }]}>
                  <CraftIcon moduleId={mod.id} size={14} color="#0C1014" />
                </View>
                <Text style={[styles.kicker, { color: craft.main }]} numberOfLines={1}>
                  {unit.title.toUpperCase()} · {lessonIndex + 1}/{unit.lessons.length}
                </Text>
              </View>
              <Text style={[styles.lessonTitle, wideLesson && styles.lessonTitleWide]}>{slide.title}</Text>
              <GlossaryText domain={mod.id} seen={seen} style={[styles.lessonBody, wideLesson && styles.lessonBodyWide]}>
                {slide.body}
              </GlossaryText>
              {!!slide.points?.length && (
                <View style={styles.pointList}>
                  {slide.points.slice(0, 3).map((p) => (
                    <View key={p} style={[styles.pointChip, { borderColor: craft.shadow }]}>
                      <View style={[styles.pointDot, { backgroundColor: craft.main }]} />
                      <GlossaryText domain={mod.id} seen={seen} style={[styles.pointText, wideLesson && styles.pointTextWide]}>
                        {p}
                      </GlossaryText>
                    </View>
                  ))}
                </View>
              )}
              {slide.tip ? (
                <View style={styles.tip}>
                  <Text style={styles.tipLabel}>TIP</Text>
                  <GlossaryText domain={mod.id} seen={seen} style={styles.tipText}>
                    {slide.tip}
                  </GlossaryText>
                </View>
              ) : null}
            </View>
          </View>
        )}

        {phase === 'quiz' && question && (
          <View style={styles.column}>
            <Text style={[styles.kicker, { color: colors.blue }]}>
              DRILL {quizIndex + 1}/{quiz.length}
            </Text>
            <GlossaryText domain={mod.id} seen={seen} style={styles.question}>
              {question.prompt}
            </GlossaryText>
            <View style={styles.options}>
              {question.options.map((opt, i) => {
                const on = selected === i;
                let border: string = on ? colors.blue : colors.border;
                let bg: string = on ? '#142A3A' : colors.bg;
                if (verdict !== 'idle') {
                  if (i === question.correctIndex) {
                    border = colors.green;
                    bg = colors.greenBg;
                  } else if (on) {
                    border = colors.red;
                    bg = colors.redBg;
                  }
                }
                return (
                  <Pressable
                    key={opt}
                    accessibilityRole="button"
                    accessibilityLabel={opt}
                    onPress={() => choose(i)}
                    style={[styles.option, { borderColor: border, backgroundColor: bg }]}
                  >
                    <View style={[styles.optKey, { borderColor: on ? colors.blue : colors.border }]}>
                      <Text style={[styles.optKeyText, on && { color: colors.blue }]}>{i + 1}</Text>
                    </View>
                    {/* plain text: a glossary link here would swallow the tap meant for the answer */}
                    <Text style={styles.optText}>{opt}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}

        {phase === 'challenge' && !arcadeGame && (
          <View style={styles.challenge}>
            <ChallengeRenderer key={round} challenge={challenge} accent={craft.main} moduleId={mod.id} onComplete={finish} />
          </View>
        )}

        {phase === 'between' && (
          <View style={[styles.column, { alignItems: 'center', paddingTop: 20 }]}>
            <Text style={[styles.kicker, { color: craft.main }]}>
              {unit.final ? 'FINAL GAUNTLET' : 'NEXT ROUND'} · {round + 1}/{rounds.length} DONE
            </Text>
            <View style={styles.roundList}>
              {rounds.map((c, i) => {
                const res = roundResults[i];
                const isNext = i === round + 1;
                return (
                  <View
                    key={i}
                    style={[
                      styles.roundCard,
                      { borderColor: res ? colors.goldShadow : isNext ? craft.main : colors.border, backgroundColor: isNext ? craft.soft : colors.surface },
                    ]}
                  >
                    <View style={[styles.roundNum, { backgroundColor: res ? colors.gold : isNext ? craft.main : colors.locked }]}>
                      <Text style={styles.roundNumText}>{i + 1}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.roundKind}>{gameLabel(c).toUpperCase()}</Text>
                      <Text style={styles.roundTitle}>{c.title}</Text>
                    </View>
                    {res ? (
                      <View style={{ flexDirection: 'row' }}>
                        {[1, 2, 3].map((n) => (
                          <StarIcon key={n} size={18} color={n <= res.stars ? colors.gold : colors.locked} />
                        ))}
                      </View>
                    ) : isNext ? (
                      <Text style={[styles.roundKind, { color: craft.main }]}>UP NEXT</Text>
                    ) : null}
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {phase === 'reward' && result && (
          <View style={[styles.column, { alignItems: 'center', paddingTop: insets.top + 40 }]}>
            <CraftArt moduleId={mod.id} size={180} variant={1} mood={failed ? 'worried' : 'stoked'} />
            <Text style={styles.rewardTitle}>{arcade ? 'Run complete!' : failed ? 'Not yet!' : unit.final ? 'Section mastered!' : 'Unit cleared!'}</Text>
            {unit.final && !arcade && !failed && (
              <View style={{ alignItems: 'center', gap: 6 }}>
                <Patch moduleId={mod.id} label={mod.patchLabel} earned size={120} />
                <Text style={[styles.kicker, { color: colors.gold }]}>{mod.patchLabel} PATCH EARNED</Text>
              </View>
            )}
            <View style={{ flexDirection: 'row', gap: 10, marginVertical: 10 }}>
              {[1, 2, 3].map((n) => (
                <StarIcon key={n} size={n === 2 ? 64 : 50} color={n <= result.stars ? colors.gold : colors.locked} />
              ))}
            </View>
            <View style={styles.rewardTiles}>
              {!arcade && !failed && <RewardTile color={colors.gold} label="TOTAL XP" value={`+${xpGained}`} icon={<BoltIcon size={26} />} />}
              {!arcade && quiz.length > 0 && <RewardTile color={colors.green} label="ACCURACY" value={`${Math.round((correctCount / quiz.length) * 100)}%`} />}
              <RewardTile color={craft.main} label={rounds.length > 1 ? 'GAUNTLET' : 'CHALLENGE'} value={`${result.score}%`} />
            </View>
            {failed && (
              <Text style={[styles.body, { textAlign: 'center' }]}>
                You need {FINAL_PASS}% overall (quiz and minigames together) to pass the final. Review the units and take it again.
              </Text>
            )}
            <ChunkyButton label={failed ? 'Back to path' : 'Continue'} variant={failed ? 'orange' : 'green'} size="lg" onPress={() => router.replace(arcade ? '/arcade' : '/')} style={{ alignSelf: 'stretch', marginTop: 24 }} />
          </View>
        )}

        {phase === 'empty' && (
          <View style={[styles.column, { alignItems: 'center', paddingTop: 40 }]}>
            <FuelIcon size={90} />
            <Text style={styles.rewardTitle}>Out of fuel</Text>
            <Text style={[styles.body, { textAlign: 'center' }]}>You burned your last fuel. It refills over time. Hit the Arcade while you wait.</Text>
            <ChunkyButton label="Back to path" variant="orange" size="lg" onPress={() => router.replace('/')} style={{ alignSelf: 'stretch', marginTop: 20 }} />
          </View>
        )}
      </ScrollView>
      )}

      {bar && <View style={{ paddingBottom: insets.bottom }}>{bar}</View>}
    </View>
  );
}

/** Fixed vertical chrome on a phone lesson: top bar, kicker, title, gaps, hero border and the bottom bar. */
const PHONE_CHROME = 272;

/** Rough height of body + point chips + tip at phone text sizes, so the hero can shrink to keep the slide scroll-free. */
function estimateCopyHeight(slide: { body: string; points?: string[]; tip?: string } | undefined, width: number) {
  if (!slide) return 0;
  const lines = (text: string, w: number, px: number) => Math.max(1, Math.ceil((text.length * px) / w));
  let h = lines(slide.body, width, 7.4) * 21;
  if (slide.points?.length) {
    let rows = 1;
    let used = 0;
    for (const p of slide.points.slice(0, 3)) {
      const w = Math.min(width, p.length * 7 + 36);
      if (used > 0 && used + 6 + w > width) {
        rows++;
        used = w;
      } else used += (used ? 6 : 0) + w;
    }
    h += 9 + rows * 30 + (rows - 1) * 6;
  }
  if (slide.tip) h += 7 + 24 + lines(slide.tip, width - 50, 7) * 19;
  return h;
}

function RewardTile({ color, label, value, icon }: { color: string; label: string; value: string; icon?: ReactNode }) {
  return (
    <View style={[styles.rTile, { borderColor: color, backgroundColor: color }]}>
      <Text style={styles.rLabel}>{label}</Text>
      <View style={styles.rInner}>
        {icon}
        <Text style={[styles.rValue, { color }]}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  top: { paddingHorizontal: 16, paddingVertical: 12 },
  topInner: { width: '100%', maxWidth: 1000, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 14 },
  fuel: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  fuelText: { fontFamily: fonts.heavy, fontSize: 18, color: colors.red },
  scroll: { flexGrow: 1, padding: 20, paddingBottom: 40 },
  scrollFill: { flexGrow: 1, paddingHorizontal: 16, paddingTop: 4, paddingBottom: 12 },
  column: { width: '100%', maxWidth: 720, alignSelf: 'center', gap: 18 },
  lessonShell: { width: '100%', maxWidth: 1100, alignSelf: 'center', gap: 10 },
  lessonShellWide: { flexDirection: 'row', alignItems: 'center', gap: 28, flexGrow: 1 },
  lessonHero: {
    borderRadius: 20,
    borderWidth: 3,
    borderBottomWidth: 6,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 4,
    overflow: 'hidden',
  },
  lessonHeroWide: { flex: 1.25, alignSelf: 'stretch', padding: 16 },
  lessonCopy: { gap: 7 },
  lessonCopyWide: { flex: 1, gap: 12 },
  pointList: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 2 },
  pointChip: { flexDirection: 'row', alignItems: 'center', gap: 7, maxWidth: '100%', backgroundColor: colors.surface, borderRadius: 12, borderWidth: 2, paddingVertical: 4, paddingHorizontal: 9 },
  pointDot: { width: 8, height: 8, borderRadius: 3 },
  pointTextWide: { fontSize: 15.5, lineHeight: 21 },
  pointText: { flexShrink: 1, fontFamily: fonts.bold, fontSize: 13.5, lineHeight: 18, color: colors.text },
  arcadeFill: { flex: 1, minHeight: 0, width: '100%' },
  challenge: { width: '100%', maxWidth: 900, alignSelf: 'center' },
  kickerRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  kickerIcon: { width: 22, height: 22, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
  kicker: { fontFamily: fonts.heavy, fontSize: 13, letterSpacing: 2 },
  lessonTitle: { fontFamily: fonts.black, fontSize: 21, lineHeight: 25, color: colors.text },
  lessonTitleWide: { fontSize: 30, lineHeight: 36 },
  lessonBody: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 21, color: colors.text },
  lessonBodyWide: { fontSize: 18, lineHeight: 27 },
  tip: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#2A2410', borderRadius: 12, borderWidth: 2, borderColor: colors.goldShadow, paddingVertical: 6, paddingHorizontal: 10 },
  tipLabel: { fontFamily: fonts.heavy, fontSize: 11, letterSpacing: 1.5, color: colors.gold },
  tipText: { flex: 1, fontFamily: fonts.bold, fontSize: 14, lineHeight: 19, color: colors.text },
  question: { fontFamily: fonts.black, fontSize: 28, lineHeight: 36, color: colors.text },
  options: { gap: 12 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 14, borderWidth: 2, borderBottomWidth: 5, borderRadius: 16, padding: 16 },
  optKey: { width: 32, height: 32, borderRadius: 9, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  optKeyText: { fontFamily: fonts.heavy, fontSize: 14, color: colors.textMute },
  optText: { flex: 1, fontFamily: fonts.bold, fontSize: 18, color: colors.text },
  body: { fontFamily: fonts.medium, fontSize: 16, color: colors.textDim, lineHeight: 23 },
  roundList: { alignSelf: 'stretch', gap: 10 },
  roundCard: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 2, borderBottomWidth: 5, borderRadius: 16, padding: 14 },
  roundNum: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  roundNumText: { fontFamily: fonts.black, fontSize: 16, color: '#0C1014' },
  roundKind: { fontFamily: fonts.heavy, fontSize: 11, letterSpacing: 1.5, color: colors.textMute },
  roundTitle: { fontFamily: fonts.black, fontSize: 17, color: colors.text },
  rewardTitle: { fontFamily: fonts.brand, fontSize: 36, color: colors.gold, textAlign: 'center', marginTop: 10 },
  rewardTiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'center', alignSelf: 'stretch' },
  rTile: { flexGrow: 1, flexBasis: 140, maxWidth: 220, borderRadius: 18, borderWidth: 3, overflow: 'hidden' },
  rLabel: { fontFamily: fonts.heavy, fontSize: 12, letterSpacing: 1.5, color: '#0C1014', textAlign: 'center', paddingVertical: 6 },
  rInner: { backgroundColor: colors.bg, borderRadius: 14, paddingVertical: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  rValue: { fontFamily: fonts.black, fontSize: 26 },
});
