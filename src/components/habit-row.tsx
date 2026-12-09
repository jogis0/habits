import { useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import ReanimatedSwipeable, {
  type SwipeableMethods,
} from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, { interpolateColor, useAnimatedStyle } from 'react-native-reanimated';

import { alpha, C, R, S } from '@/constants/theme';
import type { TodayItem } from '@/lib/habit-logic';

import { CheckButton } from './check-button';
import { UrgentFlame, usePulse } from './urgent-flame';

type Props = {
  item: TodayItem;
  onToggle: () => void;
  onSkip: () => void;
  onOpen: () => void;
};

function subtitle(item: TodayItem): string {
  const { habit, progress, streak, skippedToday, urgent, atRisk, doneToday } = item;
  if (skippedToday) return 'Skipped today · swipe to undo';
  const parts: string[] = [];
  if (progress && habit.schedule.kind === 'count') {
    parts.push(`${progress.count}/${progress.target} this ${habit.schedule.period}`);
    if (!doneToday && progress.count < progress.target) {
      parts.push(progress.daysLeft === 1 ? 'last day' : `${progress.daysLeft} days left`);
    }
  }
  if (!doneToday && urgent) {
    parts.push(habit.schedule.kind === 'days' ? "missed last time — don't skip again" : `missed last ${habit.schedule.period}`);
  } else if (!doneToday && atRisk) {
    parts.push('every day counts now');
  } else if (streak > 0) {
    parts.push(
      habit.schedule.kind === "count"
        ? `${streak} ${habit.schedule.period}${streak === 1 ? "" : "s"} in a row`
        : `${streak} in a row`,
    );
  }
  return parts.join(' · ') || 'Tap the circle when done';
}

export function HabitRow({ item, onToggle, onSkip, onOpen }: Props) {
  const swipeRef = useRef<SwipeableMethods>(null);
  const { habit, doneToday, skippedToday } = item;
  const hot = (item.urgent || item.atRisk) && !doneToday && !skippedToday;
  const pulse = usePulse(hot);

  const cardStyle = useAnimatedStyle(() => ({
    borderColor: hot ? interpolateColor(pulse.value, [0, 1], [alpha(C.danger, 0.35), C.danger]) : C.border,
    shadowOpacity: hot ? 0.25 + pulse.value * 0.45 : 0,
  }));

  return (
    <ReanimatedSwipeable
      ref={swipeRef}
      friction={1.6}
      rightThreshold={64}
      overshootRight={false}
      onSwipeableOpen={() => {
        onSkip();
        swipeRef.current?.close();
      }}
      renderRightActions={() => (
        <View style={styles.swipeAction}>
          <Text style={styles.swipeText}>{skippedToday ? '↺ Undo skip' : 'Skip ⏭'}</Text>
        </View>
      )}>
      <Pressable onPress={onOpen} onLongPress={onSkip} delayLongPress={450} testID={`habit-row-${habit.name}`}>
        <Animated.View
          style={[
            styles.card,
            { shadowColor: C.danger },
            hot && { backgroundColor: '#1C1416' },
            cardStyle,
          ]}>
          <View style={[styles.badge, { backgroundColor: alpha(habit.color, 0.16) }, skippedToday && styles.dim]}>
            <Text style={styles.emoji}>{habit.emoji}</Text>
          </View>
          <View style={[styles.body, skippedToday && styles.dim]}>
            <View style={styles.titleRow}>
              <Text
                numberOfLines={1}
                style={[styles.name, doneToday && styles.nameDone]}>
                {habit.name}
              </Text>
              {hot && <UrgentFlame />}
            </View>
            <Text numberOfLines={1} style={[styles.sub, hot && { color: '#FF8A8A' }]}>
              {subtitle(item)}
            </Text>
          </View>
          <View style={skippedToday ? styles.dim : undefined}>
            <CheckButton
              testID={`check-${habit.name}`}
              done={doneToday}
              color={habit.color}
              onPress={onToggle}
              disabled={skippedToday}
            />
          </View>
        </Animated.View>
      </Pressable>
    </ReanimatedSwipeable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: S.md,
    backgroundColor: C.card,
    borderRadius: R.md,
    borderWidth: 1,
    paddingVertical: S.md + 2,
    paddingHorizontal: S.md + 2,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 0 },
  },
  dim: { opacity: 0.4 },
  badge: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  emoji: { fontSize: 22 },
  body: { flex: 1, gap: 3 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: { color: C.text, fontSize: 16, fontWeight: '600', flexShrink: 1 },
  nameDone: { color: C.textDim },
  sub: { color: C.textDim, fontSize: 13 },
  swipeAction: {
    justifyContent: 'center',
    alignItems: 'flex-end',
    paddingHorizontal: S.xl,
    backgroundColor: alpha(C.fire, 0.18),
    borderRadius: R.md,
    marginLeft: S.sm,
    minWidth: 120,
  },
  swipeText: { color: C.fire, fontWeight: '700', fontSize: 14 },
});
