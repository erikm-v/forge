import { useMemo, useRef, useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, View, type GestureResponderEvent } from 'react-native';
import { fx, haptic, play } from '@/src/audio/sfx';
import { ChunkyButton } from '@/src/components/ChunkyButton';
import { GlossaryText } from '@/src/components/Glossary';
import { colors, fonts } from '@/src/theme';
import type { GaugeChallenge } from '@/src/modules/types';
import type { GameResult } from '../types';
import { DataHeader, ResultPanel, StatChip, dataStyles, finishWith, useKeys, useNarrow, usePop, useShake, type Miss } from './kit';

type Props = { challenge: GaugeChallenge; accent: string; moduleId: string; onComplete: (r: GameResult) => void };
type Round = GaugeChallenge['rounds'][number];

const THUMB = 34;

function snap(v: number, r: Round) {
  const s = Math.round((v - r.min) / r.step) * r.step + r.min;
  const clamped = Math.max(r.min, Math.min(r.max, s));
  const dp = (String(r.step).split('.')[1] ?? '').length;
  return Number(clamped.toFixed(dp));
}

function fmt(v: number, r: Round) {
  const dp = (String(r.step).split('.')[1] ?? '').length;
  return `${v.toFixed(dp)}${r.unit.startsWith('°') || r.unit.startsWith('/') || r.unit === '%' ? '' : ' '}${r.unit}`;
}

/** A start value that is never inside the target band, so every round needs a real move. */
function startValue(r: Round) {
  const mid = snap((r.min + r.max) / 2, r);
  if (mid < r.target[0] || mid > r.target[1]) return mid;
  const lowGap = r.target[0] - r.min;
  const highGap = r.max - r.target[1];
  return snap(lowGap > highGap ? r.min + lowGap * 0.35 : r.max - highGap * 0.35, r);
}

/** Points for a guess: 100 inside the band, falling off with distance outside it. */
function grade(v: number, r: Round) {
  if (v >= r.target[0] && v <= r.target[1]) return 100;
  const span = r.max - r.min || 1;
  const off = v < r.target[0] ? r.target[0] - v : v - r.target[1];
  return Math.max(0, Math.round(60 * (1 - off / (span * 0.2))));
}

type HostRef = { current: any };

function trackLeft(ref: HostRef, cb: (x: number, w: number) => void) {
  const node = ref.current;
  if (!node) return;
  if (Platform.OS === 'web' && node.getBoundingClientRect) {
    const r = node.getBoundingClientRect();
    cb(r.left, r.width);
    return;
  }
  node.measureInWindow?.((x: number, _y: number, w: number) => cb(x, w));
}

/** Dial It In: drag the gauge (or nudge with − / +) to the right number, then lock it in. */
export function GaugeGame({ challenge, accent, moduleId, onComplete }: Props) {
  const narrow = useNarrow();
  const rounds = challenge.rounds;
  const [ri, setRi] = useState(0);
  const r = rounds[ri];
  const [value, setValue] = useState(() => startValue(rounds[0]));
  const [locked, setLocked] = useState<null | number>(null);
  const [points, setPoints] = useState<number[]>([]);
  const [misses, setMisses] = useState<Miss[]>([]);
  const [done, setDone] = useState(false);
  const track: HostRef = useRef(null);
  const geo = useRef({ x: 0, w: 1 });
  const lastTick = useRef(value);
  const shake = useShake();
  const pop = usePop();

  const pct = (v: number) => (v - r.min) / (r.max - r.min || 1);

  const setFromPage = (pageX: number) => {
    const { x, w } = geo.current;
    const usable = Math.max(1, w - THUMB);
    const t = Math.max(0, Math.min(1, (pageX - x - THUMB / 2) / usable));
    const v = snap(r.min + t * (r.max - r.min), r);
    if (v !== lastTick.current) {
      lastTick.current = v;
      play('tap', 0.25);
      haptic('light');
    }
    setValue(v);
  };

  const onGrant = (e: GestureResponderEvent) => {
    if (locked !== null) return;
    const px = e.nativeEvent.pageX;
    trackLeft(track, (x, w) => {
      geo.current = { x, w };
      setFromPage(px);
    });
  };
  const onMove = (e: GestureResponderEvent) => {
    if (locked !== null) return;
    setFromPage(e.nativeEvent.pageX);
  };

  const nudge = (dir: 1 | -1) => {
    if (locked !== null) return;
    play('tap', 0.4);
    setValue((v) => snap(v + dir * r.step, r));
  };

  const lock = () => {
    if (locked !== null) return;
    const p = grade(value, r);
    setLocked(p);
    setPoints((ps) => [...ps, p]);
    if (p === 100) {
      fx.good();
      pop.pop();
    } else {
      fx.bad();
      shake.shake();
      setMisses((m) => [...m, { label: r.prompt, detail: `You said ${fmt(value, r)}. Target ${fmt(r.target[0], r)}${r.target[1] !== r.target[0] ? ` to ${fmt(r.target[1], r)}` : ''}. ${r.why}` }]);
    }
  };

  const next = () => {
    if (ri + 1 >= rounds.length) {
      setDone(true);
      return;
    }
    const nr = rounds[ri + 1];
    setRi(ri + 1);
    const sv = startValue(nr);
    setValue(sv);
    lastTick.current = sv;
    setLocked(null);
  };

  useKeys((k) => {
    if (k === 'ArrowLeft') nudge(-1);
    if (k === 'ArrowRight') nudge(1);
    if (k === 'Enter') (locked === null ? lock : next)();
  });

  const total = useMemo(() => (points.length ? points.reduce((a, b) => a + b, 0) / rounds.length : 0), [points, rounds.length]);

  if (done) {
    const hits = points.filter((p) => p === 100).length;
    return (
      <View style={[dataStyles.root, narrow && dataStyles.rootNarrow]}>
        <ResultPanel
          moduleId={moduleId}
          score={Math.round(total)}
          headline={hits === rounds.length ? 'Dialed in!' : `${hits}/${rounds.length} bang on`}
          misses={misses}
          onContinue={() => finishWith(total, onComplete)}
        />
      </View>
    );
  }

  const ticks = 10;
  const bandL = pct(r.target[0]);
  const bandR = pct(r.target[1]);
  const ok = locked === 100;

  return (
    <View style={[dataStyles.root, narrow && dataStyles.rootNarrow]}>
      <DataHeader
        title={challenge.title}
        instruction={challenge.instruction}
        moduleId={moduleId}
        mood={locked === null ? 'happy' : ok ? 'stoked' : 'worried'}
        stats={
          <View style={{ flexDirection: 'row', gap: 6 }}>
            <StatChip label="ROUND" value={`${ri + 1}/${rounds.length}`} color={accent} />
          </View>
        }
      />
      <View style={[styles.panel, { borderColor: locked === null ? colors.border : ok ? colors.green : colors.red }]}>
        <GlossaryText domain={moduleId} style={[styles.prompt, narrow && { fontSize: 18, lineHeight: 24 }]}>
          {r.prompt}
        </GlossaryText>
        <Animated.View style={[styles.readout, pop.style]}>
          <Text style={[styles.value, { color: locked === null ? accent : ok ? colors.green : colors.red }]}>{fmt(value, r)}</Text>
        </Animated.View>

        <View style={styles.trackRow}>
          <Pressable accessibilityRole="button" accessibilityLabel="Lower" onPress={() => nudge(-1)} style={styles.nudge}>
            <Text style={styles.nudgeText}>−</Text>
          </Pressable>
          <View
            ref={track}
            style={styles.trackHit}
            onLayout={() => trackLeft(track, (x, w) => (geo.current = { x, w }))}
            onStartShouldSetResponder={() => locked === null}
            onMoveShouldSetResponder={() => locked === null}
            onResponderTerminationRequest={() => false}
            onResponderGrant={onGrant}
            onResponderMove={onMove}
            accessibilityRole="adjustable"
            accessibilityLabel={`${r.prompt} ${fmt(value, r)}`}
            accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
            onAccessibilityAction={(e) => nudge(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
          >
            <View style={styles.track} pointerEvents="none">
              {locked !== null && (
                <View
                  style={[
                    styles.band,
                    { left: `${bandL * 100}%`, width: `${Math.max(1.5, (bandR - bandL) * 100)}%` },
                  ]}
                />
              )}
              <View style={[styles.fill, { width: `${pct(value) * 100}%`, backgroundColor: accent }]} />
              {Array.from({ length: ticks + 1 }, (_, t) => (
                <View key={t} style={[styles.tick, { left: `${(t / ticks) * 100}%` }]} />
              ))}
            </View>
            <View
              pointerEvents="none"
              style={[
                styles.thumb,
                { left: `${pct(value) * 100}%`, marginLeft: -THUMB * pct(value), borderColor: accent },
              ]}
            />
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Higher" onPress={() => nudge(1)} style={styles.nudge}>
            <Text style={styles.nudgeText}>+</Text>
          </Pressable>
        </View>
        <View style={styles.scale}>
          <Text style={styles.scaleText}>{fmt(r.min, r)}</Text>
          <Text style={styles.scaleText}>{fmt(r.max, r)}</Text>
        </View>

        {locked !== null && (
          <Animated.View style={[styles.verdict, { backgroundColor: ok ? colors.greenBg : colors.redBg }, shake.style]}>
            <Text style={[styles.verdictTitle, { color: ok ? colors.green : colors.red }]}>
              {ok ? 'Bang on!' : locked >= 40 ? `Close · +${locked}` : 'Off the mark'}
            </Text>
            <GlossaryText domain={moduleId} style={styles.verdictText}>
              {`Target: ${fmt(r.target[0], r)}${r.target[1] !== r.target[0] ? ` to ${fmt(r.target[1], r)}` : ''}. ${r.why}`}
            </GlossaryText>
          </Animated.View>
        )}
      </View>
      <ChunkyButton
        label={locked === null ? 'Lock it in' : ri + 1 >= rounds.length ? 'See results' : 'Next round'}
        variant={locked === null ? 'orange' : 'green'}
        size="lg"
        onPress={locked === null ? lock : next}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { borderWidth: 2, borderBottomWidth: 5, borderRadius: 20, backgroundColor: colors.surface, padding: 16, gap: 12 },
  prompt: { fontFamily: fonts.black, fontSize: 21, lineHeight: 27, color: colors.text },
  readout: { alignItems: 'center' },
  value: { fontFamily: fonts.brand, fontSize: 40 },
  trackRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  nudge: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderColor: colors.borderHi,
    backgroundColor: colors.bgDeep,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nudgeText: { fontFamily: fonts.black, fontSize: 22, color: colors.text },
  trackHit: { flex: 1, height: 52, justifyContent: 'center' },
  track: { height: 16, borderRadius: 8, backgroundColor: colors.bgDeep, borderWidth: 2, borderColor: colors.border, overflow: 'hidden' },
  fill: { position: 'absolute', left: 0, top: 0, bottom: 0, opacity: 0.45 },
  band: { position: 'absolute', top: 0, bottom: 0, backgroundColor: colors.green },
  tick: { position: 'absolute', top: 3, width: 2, height: 6, marginLeft: -1, backgroundColor: colors.borderHi },
  thumb: {
    position: 'absolute',
    width: THUMB,
    height: THUMB,
    borderRadius: THUMB / 2,
    backgroundColor: colors.text,
    borderWidth: 5,
  },
  scale: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 54 },
  scaleText: { fontFamily: fonts.bold, fontSize: 12, color: colors.textMute },
  verdict: { borderRadius: 14, padding: 12, gap: 4 },
  verdictTitle: { fontFamily: fonts.black, fontSize: 17 },
  verdictText: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 19, color: colors.text },
});
