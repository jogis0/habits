import { router } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { alpha, C, R, S } from '@/constants/theme';
import { addDays, WEEKDAY_LETTER, weekdayIndex } from '@/lib/dates';
import { currentStreak, describeSchedule, getOccurrences, indexEntries } from '@/lib/habit-logic';
import { useStore } from '@/lib/store';
import type { Habit } from '@/lib/types';
import { useToday } from '@/lib/use-today';

export default function HabitsScreen() {
  const today = useToday();
  const habits = useStore((s) => s.habits);
  const entries = useStore((s) => s.entries);
  const index = useMemo(() => indexEntries(entries), [entries]);
  const active = habits.filter((h) => !h.archived);
  const archived = habits.filter((h) => h.archived);
  const last7 = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));

  const card = (h: Habit, i: number) => {
    const map = index.get(h.id) ?? new Map();
    const streak = currentStreak(getOccurrences(h, map, today));
    return (
      <Animated.View key={h.id} entering={FadeInDown.delay(i * 40)}>
        <Pressable
          testID={`habit-card-${h.name}`}
          style={({ pressed }) => [styles.card, pressed && { backgroundColor: C.cardHigh }, h.archived && { opacity: 0.5 }]}
          onPress={() => router.push({ pathname: '/habit/[id]', params: { id: h.id } })}>
          <View style={[styles.badge, { backgroundColor: alpha(h.color, 0.16) }]}>
            <Text style={{ fontSize: 22 }}>{h.emoji}</Text>
          </View>
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={styles.name} numberOfLines={1}>{h.name}</Text>
            <Text style={styles.sub}>{describeSchedule(h)}</Text>
          </View>
          <View style={{ alignItems: 'flex-end', gap: 8 }}>
            <Text style={[styles.streak, streak === 0 && { color: C.textFaint }]}>
              {streak > 0 ? '🔥 ' : ''}{streak}
            </Text>
            <View style={styles.dots}>
              {last7.map((d) => (
                <View key={d} style={{ alignItems: 'center', gap: 3 }}>
                  <View
                    style={[
                      styles.dot,
                      map.get(d) === 'done' && { backgroundColor: h.color },
                      map.get(d) === 'skipped' && { backgroundColor: alpha(C.danger, 0.5) },
                    ]}
                  />
                  <Text style={styles.dotLabel}>{WEEKDAY_LETTER[weekdayIndex(d)]}</Text>
                </View>
              ))}
            </View>
          </View>
        </Pressable>
      </Animated.View>
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.title}>Habits</Text>
        {active.length === 0 && (
          <Text style={styles.empty}>No habits yet. Tap + to create one.</Text>
        )}
        {active.map(card)}
        {archived.length > 0 && (
          <>
            <Text style={styles.section}>Archived</Text>
            {archived.map(card)}
          </>
        )}
      </ScrollView>
      <Pressable
        testID="add-habit"
        accessibilityLabel="Add habit"
        style={({ pressed }) => [styles.fab, pressed && { transform: [{ scale: 0.94 }] }]}
        onPress={() => router.push('/habit/edit')}>
        <Text style={styles.fabText}>＋</Text>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  scroll: { padding: S.lg, paddingBottom: 140, gap: S.sm + 2 },
  title: { color: C.text, fontSize: 30, fontWeight: '800', marginTop: S.sm, marginBottom: S.md },
  empty: { color: C.textDim, fontSize: 15, marginTop: S.xl, textAlign: 'center' },
  section: { color: C.textFaint, fontSize: 12, fontWeight: '700', letterSpacing: 1.2, marginTop: S.xl, textTransform: 'uppercase' },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: S.md,
    backgroundColor: C.card,
    borderColor: C.border,
    borderWidth: 1,
    borderRadius: R.md,
    padding: S.md + 2,
  },
  badge: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  name: { color: C.text, fontSize: 16, fontWeight: '600' },
  sub: { color: C.textDim, fontSize: 13 },
  streak: { color: C.fire, fontWeight: '800', fontSize: 15 },
  dots: { flexDirection: 'row', gap: 5 },
  dot: { width: 9, height: 9, borderRadius: 3, backgroundColor: C.cardHigh },
  dotLabel: { color: C.textFaint, fontSize: 8, fontWeight: '600' },
  fab: {
    position: 'absolute',
    right: S.xl,
    bottom: S.xl,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: C.accent,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: C.accent,
    shadowOpacity: 0.5,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  fabText: { color: '#fff', fontSize: 30, fontWeight: '400', marginTop: -2 },
});
