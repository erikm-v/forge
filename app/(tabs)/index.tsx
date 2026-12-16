import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChunkyButton } from '@/src/components/ChunkyButton';
import { BookIcon, FuelIcon, GamepadIcon, StarIcon, TrophyIcon, CraftIcon } from '@/src/components/Icons';
import { CraftArt } from '@/src/components/CraftArt';
import { HexBlock } from '@/src/components/Hex';
import { PathNode } from '@/src/components/PathNode';
import { ProgressBar } from '@/src/components/ProgressBar';
import { RightRail } from '@/src/components/RightRail';
import { StatsBar } from '@/src/components/StatsBar';
import { FINAL_QUIZ_COUNT, modules } from '@/src/modules';
import type { ModuleDef, Unit } from '@/src/modules/types';
import { MAX_FUEL, mastery, nextUnit, useProgressStore } from '@/src/store/progressStore';
import { colors, craftOf, fonts, useLayout } from '@/src/theme';

const OFFSETS = [0, -1, -1.4, -1, 0, 1, 1.4, 1];
const OUT = '#0C1014';

export default function LearnScreen() {
  const insets = useSafeAreaInsets();
  const { showRail, wide, railWidth, width } = useLayout();
  const progress = useProgressStore((s) => s.moduleProgress);
  const fuel = useProgressStore((s) => s.fuel);
  const refillFuel = useProgressStore((s) => s.refillFuel);
  const [selected, setSelected] = useState<string | null>(null);
  const [noFuel, setNoFuel] = useState(false);
  const current = nextUnit(progress);

  useEffect(() => {
    refillFuel();
  }, [refillFuel]);

  const open = (mod: ModuleDef, unit: Unit) => {
    if (fuel <= 0) {
      setNoFuel(true);
      return;
    }
    setSelected(null);
    router.push(`/unit/${mod.id}/${unit.id}`);
  };

  const step = Math.min(64, (width - (wide ? 120 : 0)) * 0.13);

  return (
    <View style={styles.root}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 80 }}
        stickyHeaderIndices={showRail ? undefined : [0]}
        onScrollBeginDrag={() => setSelected(null)}
      >
        {!showRail && (
          <View style={[styles.topBar, { paddingTop: insets.top + 10 }]}>
            <View style={styles.topInner}>
              <StatsBar compact />
            </View>
          </View>
        )}
        <View style={[styles.column, { paddingTop: showRail ? 28 : 12 }]}>
          {modules.map((mod, mi) => {
            const craft = craftOf(mod.id);
            const units = mod.units;
            const done = units.filter((u) => progress[mod.id]?.[u.id]?.status === 'completed').length;
            const allDone = done === units.length;
            const finalUnit = units.find((u) => u.final);
            return (
              <View key={mod.id} style={{ marginBottom: 36 }}>
                <View style={[styles.banner, { backgroundColor: craft.main, borderColor: craft.shadow }]}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.bannerKicker}>
                      SECTION {mi + 1} · {done}/{units.length} UNITS
                    </Text>
                    <Text style={styles.bannerTitle}>{mod.title}</Text>
                    <Text style={styles.bannerTag}>{mod.tagline}</Text>
                  </View>
                  <View style={[styles.bannerIcon, { borderColor: craft.shadow }]}>
                    <CraftIcon moduleId={mod.id} size={34} color={craft.main} />
                  </View>
                </View>
                <ProgressBar value={mastery(progress, mod.id)} color={craft.main} height={8} style={{ marginTop: 10, marginHorizontal: 6 }} />

                <View style={styles.path}>
                  {units.filter((u) => !u.final).map((u, ui) => {
                    const p = progress[mod.id]?.[u.id];
                    const status = p?.status ?? 'locked';
                    const isCurrent = current.moduleId === mod.id && current.unitId === u.id;
                    const off = OFFSETS[(ui + mi * 2) % OFFSETS.length] * step;
                    const key = `${mod.id}/${u.id}`;
                    const isSel = selected === key;
                    const challengeIcon = u.challenge.kind === 'sequence' || u.challenge.kind === 'identify' ? <BookIcon size={32} color={OUT} /> : <GamepadIcon size={36} color={OUT} />;
                    return (
                      <View key={u.id} style={{ width: '100%', alignItems: 'center', marginTop: ui === 0 ? 34 : 14, zIndex: isSel ? 10 : 1 }}>
                        <View style={{ transform: [{ translateX: off }] }}>
                          <PathNode
                            status={status}
                            current={isCurrent}
                            craft={craft}
                            icon={challengeIcon}
                            stars={p?.stars}
                            label={`${u.title}, ${status}`}
                            onPress={() => setSelected(isSel ? null : key)}
                          />
                        </View>
                        {ui === 1 && (
                          <View pointerEvents="none" style={[styles.mascot, { [off <= 0 ? 'right' : 'left']: wide ? 10 : 0 }]}>
                            <CraftArt moduleId={mod.id} size={wide ? 130 : 100} mood={allDone ? 'stoked' : 'happy'} />
                          </View>
                        )}
                        {isSel && (
                          <View style={[styles.pop, { backgroundColor: status === 'locked' ? colors.surfaceHi : craft.main, borderColor: status === 'locked' ? colors.border : craft.shadow }]}>
                            <View style={[styles.popArrow, { borderBottomColor: status === 'locked' ? colors.surfaceHi : craft.main }]} />
                            <Text style={[styles.popTitle, status === 'locked' && { color: colors.textDim }]}>{u.title}</Text>
                            <Text style={[styles.popSub, status === 'locked' && { color: colors.textMute }]}>
                              {status === 'locked' ? 'Clear the units before this one to unlock it.' : `${u.subtitle} · ${u.lessons.length} lessons · ${u.quiz.length} drills · ${u.challenge.title}`}
                            </Text>
                            {status !== 'locked' && (
                              <ChunkyButton
                                label={status === 'completed' ? `Practice +${Math.round(u.xpReward / 3)} XP` : `Start +${u.xpReward} XP`}
                                color={{ bg: '#FFFFFF', shadow: 'rgba(0,0,0,0.28)', text: craft.shadow }}
                                onPress={() => open(mod, u)}
                                style={{ marginTop: 12, alignSelf: 'stretch' }}
                              />
                            )}
                          </View>
                        )}
                      </View>
                    );
                  })}
                  {finalUnit ? (
                    <FinalNode
                      mod={mod}
                      unit={finalUnit}
                      status={progress[mod.id]?.[finalUnit.id]?.status ?? 'locked'}
                      stars={progress[mod.id]?.[finalUnit.id]?.stars}
                      current={current.moduleId === mod.id && current.unitId === finalUnit.id}
                      selected={selected === `${mod.id}/${finalUnit.id}`}
                      onToggle={() => setSelected(selected === `${mod.id}/${finalUnit.id}` ? null : `${mod.id}/${finalUnit.id}`)}
                      onOpen={() => open(mod, finalUnit)}
                    />
                  ) : (
                    <View style={{ alignItems: 'center', marginTop: 18 }}>
                      <HexBlock width={92} face={allDone ? colors.gold : colors.locked} shadow={allDone ? colors.goldShadow : colors.lockedShadow} shine={allDone}>
                        <TrophyIcon size={40} color={allDone ? '#FFF2C2' : colors.steelShadow} />
                      </HexBlock>
                      <Text style={[styles.trophyLabel, allDone && { color: colors.gold }]}>{allDone ? `${mod.patchLabel} PATCH EARNED` : `${mod.patchLabel} PATCH`}</Text>
                    </View>
                  )}
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>

      {showRail && (
        <ScrollView style={{ width: railWidth, flexGrow: 0 }} contentContainerStyle={{ paddingTop: 12 }}>
          <RightRail />
        </ScrollView>
      )}

      <Modal transparent visible={noFuel} animationType="fade" onRequestClose={() => setNoFuel(false)}>
        <Pressable style={styles.modalBg} onPress={() => setNoFuel(false)}>
          <View style={styles.modal}>
            <FuelIcon size={64} />
            <Text style={styles.modalTitle}>Out of fuel</Text>
            <Text style={styles.modalBody}>
              Wrong answers burn fuel. You get 1 back every 30 minutes, up to {MAX_FUEL}. The Arcade is free to play in the meantime.
            </Text>
            <ChunkyButton
              label="Go to Arcade"
              variant="blue"
              onPress={() => {
                setNoFuel(false);
                router.push('/arcade');
              }}
              style={{ alignSelf: 'stretch' }}
            />
            <ChunkyButton label="Not now" variant="ghost" onPress={() => setNoFuel(false)} style={{ alignSelf: 'stretch', marginTop: 10 }} />
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

type FinalNodeProps = {
  mod: ModuleDef;
  unit: Unit;
  status: 'locked' | 'available' | 'completed';
  stars?: number;
  current: boolean;
  selected: boolean;
  onToggle: () => void;
  onOpen: () => void;
};

/** The section's last node: a gold trophy you can play once every unit is cleared. */
function FinalNode({ mod, unit, status, stars = 0, current, selected, onToggle, onOpen }: FinalNodeProps) {
  const locked = status === 'locked';
  const done = status === 'completed';
  const games = 1 + (unit.gauntlet?.length ?? 0);
  return (
    <View style={{ width: '100%', alignItems: 'center', marginTop: 26, zIndex: selected ? 10 : 1 }}>
      {current && (
        <View style={[styles.finalBubble, { borderColor: colors.gold }]}>
          <Text style={[styles.finalBubbleText]}>FINAL EXAM</Text>
        </View>
      )}
      <Pressable accessibilityRole="button" accessibilityLabel={`${unit.title}, ${status}`} onPress={onToggle}>
        {({ pressed }) => (
          <HexBlock width={104} face={locked ? colors.locked : colors.gold} shadow={locked ? colors.lockedShadow : colors.goldShadow} shine={!locked} pressed={pressed}>
            <TrophyIcon size={46} color={locked ? colors.steelShadow : done ? '#FFF2C2' : OUT} />
          </HexBlock>
        )}
      </Pressable>
      {done && (
        <View style={{ flexDirection: 'row', gap: 2, marginTop: 2 }}>
          {[1, 2, 3].map((n) => (
            <StarIcon key={n} size={16} color={n <= stars ? colors.gold : colors.locked} />
          ))}
        </View>
      )}
      <Text style={[styles.trophyLabel, !locked && { color: colors.gold }]}>{done ? `${mod.patchLabel} PATCH EARNED` : `FINAL · ${mod.patchLabel} PATCH`}</Text>
      {selected && (
        <View style={[styles.pop, { backgroundColor: locked ? colors.surfaceHi : colors.gold, borderColor: locked ? colors.border : colors.goldShadow }]}>
          <View style={[styles.popArrow, { borderBottomColor: locked ? colors.surfaceHi : colors.gold }]} />
          <Text style={[styles.popTitle, locked && { color: colors.textDim }]}>{unit.title}</Text>
          <Text style={[styles.popSub, locked && { color: colors.textMute }]}>
            {locked
              ? `Clear every ${mod.shortTitle} unit to unlock the final.`
              : `${FINAL_QUIZ_COUNT} mixed questions from every unit, then ${games} minigames back to back.`}
          </Text>
          {!locked && (
            <ChunkyButton
              label={done ? `Retake +${Math.round(unit.xpReward / 3)} XP` : `Take the final +${unit.xpReward} XP`}
              color={{ bg: OUT, shadow: 'rgba(0,0,0,0.4)', text: colors.gold }}
              onPress={onOpen}
              style={{ marginTop: 12, alignSelf: 'stretch' }}
            />
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, flexDirection: 'row', backgroundColor: colors.bg },
  topBar: { backgroundColor: colors.bg, borderBottomWidth: 2, borderColor: colors.border, paddingBottom: 10, paddingHorizontal: 18 },
  topInner: { width: '100%', maxWidth: 620, alignSelf: 'center' },
  column: { width: '100%', maxWidth: 620, alignSelf: 'center', paddingHorizontal: 16 },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 18,
    borderBottomWidth: 6,
    padding: 18,
  },
  bannerKicker: { fontFamily: fonts.heavy, fontSize: 12, letterSpacing: 1.5, color: 'rgba(12,16,20,0.7)' },
  bannerTitle: { fontFamily: fonts.brand, fontSize: 24, color: OUT, marginTop: 2 },
  bannerTag: { fontFamily: fonts.bold, fontSize: 14, color: 'rgba(12,16,20,0.75)', marginTop: 2 },
  bannerIcon: {
    width: 62,
    height: 62,
    borderRadius: 16,
    backgroundColor: OUT,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  path: { alignItems: 'center', paddingBottom: 8 },
  mascot: { position: 'absolute', top: 0 },
  pop: {
    marginTop: 14,
    width: '100%',
    maxWidth: 340,
    borderRadius: 18,
    borderBottomWidth: 5,
    padding: 16,
  },
  popArrow: {
    position: 'absolute',
    top: -12,
    alignSelf: 'center',
    width: 0,
    height: 0,
    borderLeftWidth: 12,
    borderRightWidth: 12,
    borderBottomWidth: 12,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
  },
  popTitle: { fontFamily: fonts.black, fontSize: 20, color: OUT },
  popSub: { fontFamily: fonts.bold, fontSize: 14, color: 'rgba(12,16,20,0.75)', marginTop: 4, lineHeight: 19 },
  finalBubble: { backgroundColor: colors.bg, borderWidth: 2, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 6, marginBottom: 8 },
  finalBubbleText: { fontFamily: fonts.black, fontSize: 13, letterSpacing: 1, color: colors.gold },
  trophyLabel: { fontFamily: fonts.heavy, fontSize: 12, letterSpacing: 1.5, color: colors.textMute, marginTop: 8 },
  modalBg: { flex: 1, backgroundColor: 'rgba(8,10,13,0.8)', alignItems: 'center', justifyContent: 'center', padding: 20 },
  modal: { width: '100%', maxWidth: 400, backgroundColor: colors.surface, borderRadius: 24, borderWidth: 2, borderColor: colors.border, padding: 24, alignItems: 'center', gap: 10 },
  modalTitle: { fontFamily: fonts.brand, fontSize: 28, color: colors.text },
  modalBody: { fontFamily: fonts.medium, fontSize: 15, color: colors.textDim, textAlign: 'center', lineHeight: 21, marginBottom: 8 },
});
