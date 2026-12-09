import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Platform, ScrollView, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { GlossaryText } from '@/src/components/Glossary';
import { ChunkyButton } from '@/src/components/ChunkyButton';
import { StarIcon } from '@/src/components/Icons';
import { fx } from '@/src/audio/sfx';
import { colors, fonts } from '@/src/theme';

const OUT = '#0C1014';

/** Root container for every arcade game: fills the space, blocks text selection on web. */
export function GameRoot({ children, bg = colors.bg }: { children: ReactNode; bg?: string }) {
  return (
    <View style={[styles.root, { backgroundColor: bg }, Platform.OS === 'web' && (styles.webNoSelect as ViewStyle)]}>{children}</View>
  );
}

/**
 * Compact instruction bar: one short title + one short line. Progress pips on the right.
 * Keep `hint` under ~60 characters; the scene should do the explaining.
 */
export function HintBar({
  title,
  hint,
  step,
  total,
  tone = 'normal',
  accent = colors.orange,
  right,
}: {
  title: string;
  hint?: string;
  step?: number;
  total?: number;
  tone?: 'normal' | 'warn' | 'good';
  accent?: string;
  right?: ReactNode;
}) {
  const border = tone === 'warn' ? colors.red : tone === 'good' ? colors.green : accent;
  return (
    <View style={[styles.hint, { borderColor: border }]}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={[styles.hintTitle, { color: tone === 'warn' ? colors.red : tone === 'good' ? colors.green : colors.text }]} numberOfLines={1}>
          {title}
        </Text>
        {!!hint && (
          <GlossaryText where="top" style={styles.hintText} numberOfLines={2}>
            {hint}
          </GlossaryText>
        )}
      </View>
      {right}
      {typeof step === 'number' && typeof total === 'number' && total > 1 && (
        <View style={styles.pips}>
          {Array.from({ length: total }, (_, i) => (
            <View key={i} style={[styles.pip, i < step && styles.pipDone, i === step && { backgroundColor: accent, width: 16 }]} />
          ))}
        </View>
      )}
    </View>
  );
}

/** Full-screen dim layer with a centred, scrollable card. Never overflows on small phones. */
export function Overlay({ children, bg = colors.surface }: { children: ReactNode; bg?: string }) {
  return (
    <View style={styles.overlay}>
      <ScrollView style={{ width: '100%' }} contentContainerStyle={styles.overlayScroll} bounces={false}>
        <View style={[styles.card, { backgroundColor: bg }]}>{children}</View>
      </ScrollView>
    </View>
  );
}

/** Pre-game card: a visual (animated demo) does the teaching; max 3 short bullets. */
export function BriefCard({
  kicker,
  title,
  visual,
  bullets,
  cta,
  onStart,
  accent = colors.orange,
}: {
  kicker: string;
  title: string;
  visual?: ReactNode;
  bullets: string[];
  cta: string;
  onStart: () => void;
  accent?: string;
}) {
  const seen = new Set<string>();
  return (
    <Overlay>
      <Text style={[styles.kicker, { color: accent }]}>{kicker}</Text>
      <Text style={styles.title}>{title}</Text>
      {visual ? <View style={styles.visual}>{visual}</View> : null}
      <View style={{ alignSelf: 'stretch', gap: 6, marginTop: 4 }}>
        {bullets.map((b, i) => (
          <View key={b} style={styles.bulletRow}>
            <View style={[styles.bulletNum, { backgroundColor: accent }]}>
              <Text style={styles.bulletNumText}>{i + 1}</Text>
            </View>
            <GlossaryText style={styles.bulletText} seen={seen}>
              {b}
            </GlossaryText>
          </View>
        ))}
      </View>
      <ChunkyButton label={cta} variant="orange" size="lg" onPress={onStart} style={{ alignSelf: 'stretch', marginTop: 16 }} />
    </Overlay>
  );
}

/** End-of-game card. Plays the win/fail sound once when shown. */
export function ResultCard({
  success,
  title,
  stars,
  notes,
  visual,
  onDone,
  onRetry,
}: {
  success: boolean;
  title: string;
  stars: number;
  notes: string[];
  visual?: ReactNode;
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
    <Overlay>
      <Text style={[styles.title, { color: success ? colors.green : colors.red, marginTop: 0 }]}>{title}</Text>
      {visual ? <View style={styles.visual}>{visual}</View> : null}
      {success && (
        <View style={{ flexDirection: 'row', gap: 8, marginVertical: 6 }}>
          {[1, 2, 3].map((n) => (
            <StarIcon key={n} size={n === 2 ? 46 : 38} color={n <= stars ? colors.gold : colors.locked} />
          ))}
        </View>
      )}
      <View style={{ alignSelf: 'stretch', gap: 6, marginTop: 4 }}>
        {notes.map((n) => (
          <GlossaryText key={n} style={styles.note}>
            {n}
          </GlossaryText>
        ))}
      </View>
      {success ? (
        <>
          <ChunkyButton label="Done" variant="green" size="lg" onPress={onDone} style={{ alignSelf: 'stretch', marginTop: 14 }} />
          <ChunkyButton label="Play again" variant="ghost" size="md" onPress={onRetry} style={{ alignSelf: 'stretch', marginTop: 8 }} />
        </>
      ) : (
        <ChunkyButton label="Try again" variant="orange" size="lg" onPress={onRetry} style={{ alignSelf: 'stretch', marginTop: 14 }} />
      )}
    </Overlay>
  );
}

/**
 * Transient callout ("Wrong way!", "Lug cracked"). Call `show(text, tone)`; render `<Toast {...toast} />`
 * inside the scene container (it positions itself absolutely at the top).
 */
export function useToast() {
  const [state, setState] = useState<{ text: string; tone: 'good' | 'bad' | 'info'; id: number } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const show = (text: string, tone: 'good' | 'bad' | 'info' = 'info', ms = 1600) => {
    if (timer.current) clearTimeout(timer.current);
    setState({ text, tone, id: Date.now() });
    timer.current = setTimeout(() => setState(null), ms);
  };
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  return { toast: state, show };
}

export function Toast({ toast }: { toast: { text: string; tone: 'good' | 'bad' | 'info'; id: number } | null }) {
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!toast) return;
    a.setValue(0);
    Animated.spring(a, { toValue: 1, useNativeDriver: Platform.OS !== 'web', friction: 6 }).start();
  }, [toast, a]);
  if (!toast) return null;
  const bg = toast.tone === 'good' ? colors.green : toast.tone === 'bad' ? colors.red : colors.surfaceHi;
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.toast,
        { backgroundColor: bg, opacity: a, transform: [{ scale: a.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] }) }] },
      ]}
    >
      <Text style={[styles.toastText, toast.tone === 'info' && { color: colors.text }]}>{toast.text}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, minHeight: 0, width: '100%', overflow: 'hidden' },
  webNoSelect: { userSelect: 'none' } as object,
  hint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 10,
    marginTop: 4,
    marginBottom: 6,
    backgroundColor: 'rgba(22,28,34,0.95)',
    borderRadius: 14,
    borderWidth: 2,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minHeight: 54,
  },
  hintTitle: { fontFamily: fonts.brand, fontSize: 17 },
  hintText: { fontFamily: fonts.bold, fontSize: 13, color: colors.textDim, marginTop: 1, lineHeight: 17 },
  pips: { flexDirection: 'row', gap: 4, flexShrink: 0 },
  pip: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.locked },
  pipDone: { backgroundColor: colors.green },
  overlay: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(8,10,13,0.84)', zIndex: 50 },
  overlayScroll: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 14 },
  card: { width: '100%', maxWidth: 440, borderRadius: 24, borderWidth: 3, borderBottomWidth: 7, borderColor: OUT, padding: 18, alignItems: 'center' },
  kicker: { fontFamily: fonts.heavy, fontSize: 12, letterSpacing: 2 },
  title: { fontFamily: fonts.brand, fontSize: 24, color: colors.text, textAlign: 'center', marginTop: 2 },
  visual: { alignSelf: 'stretch', alignItems: 'center', marginVertical: 10, borderRadius: 16, overflow: 'hidden', backgroundColor: colors.bgDeep },
  bulletRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  bulletNum: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  bulletNumText: { fontFamily: fonts.black, fontSize: 12, color: OUT },
  bulletText: { flex: 1, fontFamily: fonts.bold, fontSize: 14, color: colors.text, lineHeight: 19 },
  note: { fontFamily: fonts.bold, fontSize: 14, color: colors.textDim, textAlign: 'center', lineHeight: 20 },
  toast: {
    position: 'absolute',
    top: 8,
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 3,
    borderColor: OUT,
    zIndex: 40,
    maxWidth: '90%',
  },
  toastText: { fontFamily: fonts.heavy, fontSize: 15, color: OUT, textAlign: 'center' },
});
