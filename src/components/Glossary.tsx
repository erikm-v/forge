import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Platform, StyleSheet, Text, View, type TextProps, type TextStyle } from 'react-native';
import { define, splitGlossary, type GlossaryEntry } from '@/src/lib/glossary';
import { colors, fonts } from '@/src/theme';

type Where = 'top' | 'bottom';
type Shown = { entry: GlossaryEntry; where: Where; id: number };

type Api = {
  /** Show a definition for a glossary key (tap). Disappears by itself after a few seconds. */
  show: (key: string, opts?: { where?: Where; domain?: string }) => void;
  /** Show while hovering (mouse). Call hide() on leave. */
  hover: (key: string, opts?: { where?: Where; domain?: string }) => void;
  hide: () => void;
};

const Ctx = createContext<Api>({ show: () => {}, hover: () => {}, hide: () => {} });

export const useGlossary = () => useContext(Ctx);

/** Module id for the current screen/game, so shared words resolve to the right meaning. */
export const GlossaryDomain = createContext<string | undefined>(undefined);

/** Mount once near the root: owns the one floating definition card. */
export function GlossaryProvider({ children }: { children: ReactNode }) {
  const [shown, setShown] = useState<Shown | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hovering = useRef(false);
  const seq = useRef(0);
  const lastTap = useRef(0);

  const clear = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };

  const put = useCallback((key: string, opts: { where?: Where; domain?: string } | undefined, ms: number) => {
    const entry = define(key, opts?.domain);
    if (!entry) return;
    clear();
    setShown((cur) => (cur && cur.entry === entry && cur.where === (opts?.where ?? 'bottom') ? cur : { entry, where: opts?.where ?? 'bottom', id: ++seq.current }));
    if (ms > 0) timer.current = setTimeout(() => setShown(null), ms);
  }, []);

  const api = useMemo<Api>(
    () => ({
      show: (key, opts) => {
        lastTap.current = Date.now();
        hovering.current = false;
        put(key, opts, 4500);
      },
      hover: (key, opts) => {
        // touch browsers fire mouse-enter right after a tap: don't let that cancel the tap's timer
        if (Date.now() - lastTap.current < 800) return;
        hovering.current = true;
        put(key, opts, 0);
      },
      hide: () => {
        if (!hovering.current && timer.current) return; // a tap's card runs its own timer
        hovering.current = false;
        clear();
        setShown(null);
      },
    }),
    [put],
  );

  useEffect(() => clear, []);

  return (
    <Ctx.Provider value={api}>
      {children}
      {shown && (
        <View pointerEvents="none" style={[styles.layer, shown.where === 'top' ? styles.top : styles.bottom]}>
          <View style={styles.card} accessibilityLiveRegion="polite">
            <Text style={styles.term}>{shown.entry.term.toUpperCase()}</Text>
            <Text style={styles.def}>{shown.entry.def}</Text>
          </View>
        </View>
      )}
    </Ctx.Provider>
  );
}

/**
 * Text with jargon underlined (dotted). Tap a term, or hover it with a mouse, to see a short
 * definition. Each term is only linked the first time it appears on screen in this block.
 * `domain` is the module id so shared words resolve to the right meaning.
 */
export function GlossaryText({
  children,
  domain,
  where = 'bottom',
  seen,
  termStyle,
  ...rest
}: Omit<TextProps, 'children'> & {
  children: string;
  domain?: string;
  where?: Where;
  /** share across several GlossaryText blocks to link each term once per screen */
  seen?: Set<string>;
  termStyle?: TextStyle;
}) {
  const g = useGlossary();
  const ctxDomain = useContext(GlossaryDomain);
  const dom = domain ?? ctxDomain;
  const parts = useMemo(() => splitGlossary(children, dom ?? '', seen), [children, dom, seen]);
  return (
    <Text {...rest}>
      {parts.map((p, i) =>
        p.entry ? (
          <Text
            key={i}
            style={[styles.term_, termStyle]}
            onPress={() => g.show(p.entry!.key, { where, domain: dom })}
            {...(Platform.OS === 'web'
              ? ({
                  onMouseEnter: () => g.hover(p.entry!.key, { where, domain: dom }),
                  onMouseLeave: () => g.hide(),
                } as object)
              : null)}
          >
            {p.text}
          </Text>
        ) : (
          p.text
        ),
      )}
    </Text>
  );
}

const styles = StyleSheet.create({
  layer: { position: 'absolute', left: 0, right: 0, alignItems: 'center', paddingHorizontal: 16, zIndex: 9999, elevation: 9999 },
  top: { top: 150 },
  bottom: { bottom: 118 },
  card: {
    maxWidth: 380,
    width: '100%',
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: colors.gold,
    paddingVertical: 10,
    paddingHorizontal: 14,
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  term: { fontFamily: fonts.heavy, fontSize: 11, letterSpacing: 1.5, color: colors.gold, marginBottom: 2 },
  def: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 19, color: colors.text },
  term_: { textDecorationLine: 'underline', textDecorationStyle: 'dotted', textDecorationColor: colors.gold },
});
