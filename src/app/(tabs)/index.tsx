import { router } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, LinearTransition } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { HabitRow } from '@/components/habit-row';
import { ProgressRing } from '@/components/progress-ring';
import { C, R, S } from '@/constants/theme';
import { formatLongDate } from '@/lib/dates';
import { playComplete, tapFeedback } from '@/lib/feedback';
import { getTodayList, type TodayItem } from '@/lib/habit-logic';
import { useStore } from '@/lib/store';
import { useToday } from '@/lib/use-today';

function greeting() {
  const h = new Date().getHours();
  if (h < 5) return 'Up late';
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

export default function TodayScreen() {
  const today = useToday();
  const habits = useStore((s) => s.habits);
  const entries = useStore((s) => s.entries);
  const setEntry = useStore((s) => s.setEntry);

  const list = useMemo(() => getTodayList(habits, entries, today), [habits, entries, today]);
  const all = [...list.due, ...list.flexible];
  const actionable = all.filter((i) => !i.skippedToday);
  const doneCount = actionable.filter((i) => i.doneToday).length;
  const allDone = actionable.length > 0 && doneCount === actionable.length;

  const toggle = (item: TodayItem) => {
    if (item.doneToday) {
      setEntry(item.habit.id, today, null);
      tapFeedback();
    } else {
      setEntry(item.habit.id, today, 'done');
      playComplete(doneCount + 1 === actionable.length);
    }
  };
  const skip = (item: TodayItem) => {
    tapFeedback();
    setEntry(item.habit.id, today, item.skippedToday ? null : 'skipped');
  };
  const open = (item: TodayItem) => router.push({ pathname: '/habit/[id]', params: { id: item.habit.id } });

  const hasHabits = habits.some((h) => !h.archived);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.date}>{formatLongDate(today).toUpperCase()}</Text>
            <Text style={styles.title}>{greeting()}</Text>
            {actionable.length > 0 && (
              <Text style={styles.summary}>
                {allDone ? 'Everything done. Beautiful.' : `${actionable.length - doneCount} left for today`}
              </Text>
            )}
          </View>
          {actionable.length > 0 && <ProgressRing done={doneCount} total={actionable.length} />}
        </View>

        {!hasHabits && (
          <Animated.View entering={FadeInDown} style={styles.empty}>
            <Text style={styles.emptyEmoji}>🌱</Text>
            <Text style={styles.emptyTitle}>Start small</Text>
            <Text style={styles.emptyText}>Create your first habit and build a streak, one day at a time.</Text>
            <Pressable style={styles.cta} onPress={() => router.push('/habit/edit')} testID="create-first">
              <Text style={styles.ctaText}>Create a habit</Text>
            </Pressable>
          </Animated.View>
        )}

        {hasHabits && all.length === 0 && (
          <Animated.View entering={FadeIn} style={styles.empty}>
            <Text style={styles.emptyEmoji}>☕️</Text>
            <Text style={styles.emptyTitle}>Nothing due today</Text>
            <Text style={styles.emptyText}>Enjoy the rest day.</Text>
          </Animated.View>
        )}

        {allDone && (
          <Animated.View entering={FadeInDown.springify()} style={styles.allDone}>
            <Text style={styles.allDoneText}>🎉 All done for today</Text>
          </Animated.View>
        )}

        <Section title="Today" items={list.due} onToggle={toggle} onSkip={skip} onOpen={open} />
        <Section title="This week & month" items={list.flexible} onToggle={toggle} onSkip={skip} onOpen={open} />

        {all.length > 0 && <Text style={styles.hint}>Swipe left or long-press a habit to skip it</Text>}
      </ScrollView>
    </SafeAreaView>
  );
}

function Section(props: {
  title: string;
  items: TodayItem[];
  onToggle: (i: TodayItem) => void;
  onSkip: (i: TodayItem) => void;
  onOpen: (i: TodayItem) => void;
}) {
  if (props.items.length === 0) return null;
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{props.title}</Text>
      {props.items.map((item) => (
        <Animated.View key={item.habit.id} layout={LinearTransition.springify().damping(18)}>
          <HabitRow
            item={item}
            onToggle={() => props.onToggle(item)}
            onSkip={() => props.onSkip(item)}
            onOpen={() => props.onOpen(item)}
          />
        </Animated.View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  scroll: { padding: S.lg, paddingBottom: 120, gap: S.lg },
  header: { flexDirection: 'row', alignItems: 'center', marginTop: S.sm, marginBottom: S.xs },
  date: { color: C.textFaint, fontSize: 12, fontWeight: '700', letterSpacing: 1.2 },
  title: { color: C.text, fontSize: 30, fontWeight: '800', marginTop: 2 },
  summary: { color: C.textDim, fontSize: 14, marginTop: 4 },
  section: { gap: S.sm + 2 },
  sectionTitle: {
    color: C.textFaint,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  empty: { alignItems: 'center', paddingVertical: 64, gap: S.sm },
  emptyEmoji: { fontSize: 48, marginBottom: S.sm },
  emptyTitle: { color: C.text, fontSize: 20, fontWeight: '700' },
  emptyText: { color: C.textDim, fontSize: 14, textAlign: 'center', maxWidth: 260 },
  cta: { marginTop: S.lg, backgroundColor: C.accent, paddingHorizontal: S.xl, paddingVertical: S.md, borderRadius: R.full },
  ctaText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  allDone: {
    backgroundColor: '#12201A',
    borderColor: '#1F3A2B',
    borderWidth: 1,
    borderRadius: R.md,
    padding: S.md,
    alignItems: 'center',
  },
  allDoneText: { color: C.success, fontWeight: '700', fontSize: 15 },
  hint: { color: C.textFaint, fontSize: 12, textAlign: 'center', marginTop: S.sm },
});
