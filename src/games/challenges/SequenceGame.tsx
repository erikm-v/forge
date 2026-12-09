import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Platform,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type GestureResponderEvent,
  type ViewStyle,
} from 'react-native';
import { colors, fonts } from '@/src/theme';
import { ChunkyButton } from '@/src/components/ChunkyButton';
import { CraftArt } from '@/src/components/CraftArt';
import { StarIcon } from '@/src/components/Icons';
import { fx, haptic, play } from '@/src/audio/sfx';
import type { SequenceChallenge } from '@/src/modules/types';
import type { GameResult } from '../types';

type Props = { challenge: SequenceChallenge; accent: string; moduleId: string; onComplete: (r: GameResult) => void };
type Rect = { x: number; y: number; w: number; h: number };
type HostRef = { current: any };

const MAX_MISSES = 3;
const TAP_SLOP = 8;
const OUT = '#0C1014';

function shuffled<T>(arr: T[]) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Window-space rect of a host view. Sync on web, async (one frame) on native. */
function measureRect(ref: HostRef, cb: (r: Rect) => void) {
  const node = ref.current;
  if (!node) return;
  if (Platform.OS === 'web' && node.getBoundingClientRect) {
    const r = node.getBoundingClientRect();
    cb({ x: r.left, y: r.top, w: r.width, h: r.height });
    return;
  }
  node.measureInWindow?.((x: number, y: number, w: number, h: number) => cb({ x, y, w, h }));
}

const inside = (r: Rect | null | undefined, x: number, y: number, pad = 0) =>
  !!r && x >= r.x - pad && x <= r.x + r.w + pad && y >= r.y - pad && y <= r.y + r.h + pad;

function pagePoint(e: GestureResponderEvent) {
  const ne = e.nativeEvent;
  const t = ne.touches && ne.touches.length ? ne.touches[0] : ne;
  return { x: t.pageX, y: t.pageY };
}

export function SequenceGame({ challenge, accent, moduleId, onComplete }: Props) {
  const bank = useMemo(() => {
    let s = shuffled(challenge.steps);
    if (s.length > 1 && s.every((x, i) => x.id === challenge.correctOrder[i])) s = s.slice().reverse();
    return s;
  }, [challenge]);

  const { width } = useWindowDimensions();
  const narrow = width < 420;

  const [picked, setPicked] = useState<string[]>([]);
  const [mistakes, setMistakes] = useState(0);
  const [flash, setFlash] = useState<string | null>(null);
  const [tip, setTip] = useState<{ text: string; tone: 'info' | 'good' | 'bad' }>({ text: 'Drag or tap the first step.', tone: 'info' });
  const [phase, setPhase] = useState<'play' | 'won' | 'failed'>('play');
  const [drag, setDrag] = useState<{ id: string; x: number; y: number; w: number; h: number; ready: boolean } | null>(null);
  const [hover, setHover] = useState(false);
  const [lastPlaced, setLastPlaced] = useState(-1);

  const rootRef: HostRef = useRef(null);
  const answerRef: HostRef = useRef(null);
  const chipRefs: { current: Record<string, unknown> } = useRef({});
  const shakes = useRef<Record<string, Animated.Value>>({});
  const pop = useRef(new Animated.Value(1)).current;

  const g = useRef({
    id: null as string | null,
    start: { x: 0, y: 0 },
    chip: null as Rect | null,
    root: null as Rect | null,
    answer: null as Rect | null,
    moved: false,
  });
  const live = useRef({ picked, mistakes, phase });
  live.current = { picked, mistakes, phase };

  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const label = (id: string) => challenge.steps.find((s) => s.id === id)?.label ?? id;
  const stars = Math.max(1, 3 - mistakes);
  const total = challenge.correctOrder.length;

  const shakeOf = (id: string) => {
    if (!shakes.current[id]) shakes.current[id] = new Animated.Value(0);
    return shakes.current[id];
  };

  const reset = () => {
    play('whoosh', 0.5);
    setPicked([]);
    setMistakes(0);
    setFlash(null);
    setTip({ text: 'Drag or tap the first step.', tone: 'info' });
    setPhase('play');
    setDrag(null);
    setLastPlaced(-1);
    g.current.id = null;
  };

  const place = (id: string) => {
    const { picked: cur, mistakes: miss, phase: ph } = live.current;
    if (ph !== 'play' || cur.includes(id)) return;
    const expected = challenge.correctOrder[cur.length];
    if (id === expected) {
      const next = [...cur, id];
      live.current.picked = next;
      setPicked(next);
      setFlash(null);
      setLastPlaced(next.length - 1);
      pop.setValue(0.85);
      Animated.spring(pop, { toValue: 1, friction: 4, useNativeDriver: Platform.OS !== 'web' }).start();
      if (next.length === total) {
        play('correct');
        haptic('success');
        setTip({ text: 'Order locked in.', tone: 'good' });
        timers.current.push(setTimeout(() => setPhase('won'), 550));
      } else {
        play('snap', 0.8);
        play('correct', 0.6);
        haptic('light');
        setTip({ text: `Step ${next.length + 1} next.`, tone: 'good' });
      }
      return;
    }
    const nextMiss = miss + 1;
    live.current.mistakes = nextMiss;
    setMistakes(nextMiss);
    setFlash(id);
    fx.bad();
    setTip({ text: `“${label(id)}” comes later.`, tone: 'bad' });
    const v = shakeOf(id);
    v.setValue(0);
    Animated.sequence(
      [10, -10, 7, -7, 3, 0].map((toValue) => Animated.timing(v, { toValue, duration: 45, useNativeDriver: Platform.OS !== 'web' })),
    ).start();
    timers.current.push(setTimeout(() => setFlash(null), 600));
    if (nextMiss >= MAX_MISSES) timers.current.push(setTimeout(() => setPhase('failed'), 650));
  };

  const updateFloat = (p: { x: number; y: number }) => {
    const s = g.current;
    if (!s.id || !s.chip || !s.root) return;
    const x = s.chip.x + (p.x - s.start.x) - s.root.x;
    const y = s.chip.y + (p.y - s.start.y) - s.root.y;
    setDrag({ id: s.id, x, y, w: s.chip.w, h: s.chip.h, ready: true });
    setHover(inside(s.answer, p.x, p.y, 12));
  };

  const chipResponder = (id: string) => ({
    onStartShouldSetResponder: () => live.current.phase === 'play' && !live.current.picked.includes(id),
    onMoveShouldSetResponder: () => g.current.id === id,
    onStartShouldSetResponderCapture: () => live.current.phase === 'play' && !live.current.picked.includes(id),
    onResponderTerminationRequest: () => false,
    onResponderGrant: (e: GestureResponderEvent) => {
      const p = pagePoint(e);
      const s = g.current;
      s.id = id;
      s.start = p;
      s.moved = false;
      s.chip = null;
      s.root = null;
      s.answer = null;
      const ref = { current: chipRefs.current[id] };
      measureRect(ref, (r) => {
        s.chip = r;
      });
      measureRect(rootRef, (r) => {
        s.root = r;
      });
      measureRect(answerRef, (r) => {
        s.answer = r;
      });
      play('pickup', 0.6);
      // Returning true asks the native side (Android ScrollView) not to steal the touch.
      return true;
    },
    onResponderMove: (e: GestureResponderEvent) => {
      const s = g.current;
      if (s.id !== id) return;
      const p = pagePoint(e);
      if (!s.moved && Math.hypot(p.x - s.start.x, p.y - s.start.y) > TAP_SLOP) s.moved = true;
      if (s.moved) updateFloat(p);
    },
    onResponderRelease: (e: GestureResponderEvent) => {
      const s = g.current;
      if (s.id !== id) return;
      const ne = e.nativeEvent;
      const t = ne.changedTouches && ne.changedTouches.length ? ne.changedTouches[0] : ne;
      const p = { x: t.pageX, y: t.pageY };
      const wasTap = !s.moved;
      const over = inside(s.answer, p.x, p.y, 12);
      s.id = null;
      setDrag(null);
      setHover(false);
      if (wasTap || over) place(id);
      else play('drop', 0.5);
    },
    onResponderTerminate: () => {
      g.current.id = null;
      setDrag(null);
      setHover(false);
    },
  });

  const webNoSelect = Platform.OS === 'web' ? ({ userSelect: 'none', touchAction: 'pan-y' } as unknown as ViewStyle) : null;
  const grab = Platform.OS === 'web' ? ({ cursor: 'grab', touchAction: 'none' } as unknown as ViewStyle) : null;
  const tipColor = tip.tone === 'good' ? colors.green : tip.tone === 'bad' ? colors.red : colors.text;

  return (
    <View ref={rootRef} style={[styles.root, webNoSelect]}>
      <View style={[styles.body, narrow && styles.bodyNarrow]}>
        <Text style={styles.kicker}>{challenge.title.toUpperCase()}</Text>
        <View style={styles.prompt}>
          <CraftArt
            moduleId={moduleId}
            size={narrow ? 56 : 76}
            mood={phase === 'failed' ? 'worried' : phase === 'won' ? 'stoked' : flash ? 'worried' : 'happy'}
          />
          <View style={[styles.bubble, { borderColor: tip.tone === 'info' ? colors.border : tipColor }]}>
            <Text style={[styles.bubbleText, narrow && { fontSize: 15, lineHeight: 20 }, { color: tipColor }]} numberOfLines={3}>
              {tip.text}
            </Text>
            <View style={styles.missRow}>
              {Array.from({ length: MAX_MISSES }, (_, i) => (
                <View key={i} style={[styles.missDot, i < mistakes && styles.missDotOn]} />
              ))}
              <Text style={styles.misses}>
                {picked.length}/{total}
              </Text>
            </View>
          </View>
        </View>

        {phase === 'play' ? (
          <>
            <View ref={answerRef} collapsable={false} style={[styles.answer, hover && { backgroundColor: 'rgba(255,255,255,0.04)', borderColor: accent }]}>
              {challenge.correctOrder.map((id, i) => {
                const filled = picked[i];
                const isNext = i === picked.length;
                return (
                  <View key={id} style={styles.line}>
                    <View style={[styles.numBadge, filled ? { backgroundColor: accent, borderColor: accent } : isNext && { borderColor: accent }]}>
                      <Text style={[styles.num, filled && { color: OUT }]}>{i + 1}</Text>
                    </View>
                    {filled ? (
                      <Animated.View style={[styles.slotFilled, { borderColor: accent }, i === lastPlaced && { transform: [{ scale: pop }] }]}>
                        <Text style={styles.chipText}>{label(filled)}</Text>
                      </Animated.View>
                    ) : (
                      <View style={[styles.empty, isNext && { borderColor: accent }, isNext && hover && { backgroundColor: colors.surfaceHi }]}>
                        {isNext && <Text style={[styles.emptyText, { color: accent }]}>{hover ? 'Drop!' : '▼'}</Text>}
                      </View>
                    )}
                  </View>
                );
              })}
            </View>

            <View style={styles.bank}>
              {bank.map((s) => {
                const used = picked.includes(s.id);
                if (used) return null;
                const lifted = drag?.id === s.id;
                return (
                  <Animated.View
                    key={s.id}
                    ref={(r: unknown) => {
                      chipRefs.current[s.id] = r;
                    }}
                    collapsable={false}
                    accessibilityRole="button"
                    accessibilityLabel={`Place ${s.label}`}
                    {...chipResponder(s.id)}
                    style={[
                      styles.chip,
                      grab,
                      flash === s.id && { borderColor: colors.red, backgroundColor: colors.redBg },
                      lifted && styles.chipLifted,
                      { transform: [{ translateX: shakeOf(s.id) }] },
                    ]}
                  >
                    <Text style={styles.chipText}>
                      {s.label}
                    </Text>
                  </Animated.View>
                );
              })}
            </View>
          </>
        ) : (
          <InlineResult
            success={phase === 'won'}
            stars={stars}
            moduleId={moduleId}
            order={challenge.correctOrder.map(label)}
            accent={accent}
            onDone={() => onComplete({ stars, score: Math.round((stars / 3) * 100) })}
            onRetry={reset}
          />
        )}
      </View>

      {drag?.ready && (
        <View
          pointerEvents="none"
          style={[styles.chip, styles.floatChip, { left: drag.x, top: drag.y, width: drag.w, minHeight: drag.h, borderColor: hover ? accent : colors.borderHi }]}
        >
          <Text style={styles.chipText}>{label(drag.id)}</Text>
        </View>
      )}
    </View>
  );
}

function InlineResult({
  success,
  stars,
  moduleId,
  order,
  accent,
  onDone,
  onRetry,
}: {
  success: boolean;
  stars: number;
  moduleId: string;
  order: string[];
  accent: string;
  onDone: () => void;
  onRetry: () => void;
}) {
  const played = useRef(false);
  useEffect(() => {
    if (played.current) return;
    played.current = true;
    if (success) fx.win();
    else fx.fail();
  }, [success]);
  return (
    <View style={styles.result}>
      <CraftArt moduleId={moduleId} size={88} mood={success ? 'stoked' : 'worried'} />
      <Text style={[styles.resultTitle, { color: success ? colors.green : colors.red }]}>{success ? 'Sequence locked' : 'Too many misses'}</Text>
      {success ? (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {[1, 2, 3].map((n) => (
            <StarIcon key={n} size={n === 2 ? 44 : 36} color={n <= stars ? colors.gold : colors.locked} />
          ))}
        </View>
      ) : (
        <View style={styles.recap}>
          {order.map((o, i) => (
            <View key={o} style={styles.recapRow}>
              <View style={[styles.numBadge, { backgroundColor: accent, borderColor: accent }]}>
                <Text style={[styles.num, { color: OUT }]}>{i + 1}</Text>
              </View>
              <Text style={styles.recapText}>{o}</Text>
            </View>
          ))}
        </View>
      )}
      {success ? (
        <ChunkyButton label="Continue" variant="green" size="lg" onPress={onDone} style={{ alignSelf: 'stretch', marginTop: 8 }} />
      ) : (
        <ChunkyButton label="Try again" variant="orange" size="lg" onPress={onRetry} style={{ alignSelf: 'stretch', marginTop: 8 }} />
      )}
      {success && <ChunkyButton label="Play again" variant="ghost" size="md" onPress={onRetry} style={{ alignSelf: 'stretch' }} />}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { width: '100%', position: 'relative' },
  body: { width: '100%', maxWidth: 760, alignSelf: 'center', padding: 16, gap: 16 },
  bodyNarrow: { padding: 12, gap: 12 },
  kicker: { fontFamily: fonts.heavy, fontSize: 13, letterSpacing: 2, color: colors.textDim },
  prompt: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  bubble: {
    flex: 1,
    minWidth: 0,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: colors.surface,
    gap: 6,
  },
  bubbleText: { fontFamily: fonts.bold, fontSize: 17, color: colors.text, lineHeight: 23 },
  missRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  missDot: { width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: colors.borderHi },
  missDotOn: { backgroundColor: colors.red, borderColor: colors.red },
  misses: { marginLeft: 'auto', fontFamily: fonts.heavy, fontSize: 12, letterSpacing: 1, color: colors.textMute },
  answer: { gap: 8, padding: 8, borderRadius: 16, borderWidth: 2, borderColor: 'transparent' },
  line: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 50 },
  numBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  num: { fontFamily: fonts.brand, fontSize: 14, color: colors.textMute },
  empty: {
    flex: 1,
    minHeight: 46,
    borderRadius: 12,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: { fontFamily: fonts.heavy, fontSize: 14, color: colors.textMute },
  slotFilled: {
    flex: 1,
    minWidth: 0,
    minHeight: 46,
    justifyContent: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 2,
    backgroundColor: colors.surfaceHi,
  },
  bank: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center', paddingTop: 4, minHeight: 56 },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 2,
    borderBottomWidth: 5,
    borderColor: colors.borderHi,
    backgroundColor: colors.surfaceHi,
    maxWidth: '100%',
  },
  chipLifted: { opacity: 0.3, borderStyle: 'dashed' },
  chipText: { fontFamily: fonts.bold, fontSize: 16, color: colors.text },
  floatChip: {
    position: 'absolute',
    zIndex: 100,
    elevation: 12,
    shadowColor: '#000',
    shadowOpacity: 0.45,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    transform: [{ rotate: '-2deg' }, { scale: 1.04 }],
  },
  result: {
    alignItems: 'center',
    gap: 10,
    padding: 18,
    borderRadius: 22,
    borderWidth: 3,
    borderBottomWidth: 7,
    borderColor: OUT,
    backgroundColor: colors.surface,
    minHeight: 280,
    justifyContent: 'center',
  },
  resultTitle: { fontFamily: fonts.brand, fontSize: 26, textAlign: 'center' },
  recap: { alignSelf: 'stretch', gap: 6 },
  recapRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  recapText: { flex: 1, fontFamily: fonts.bold, fontSize: 15, color: colors.text },
});
