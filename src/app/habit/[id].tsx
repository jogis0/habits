import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { MonthCalendar } from '@/components/month-calendar';
import { alpha, C, R, S } from '@/constants/theme';
import { addDays, fromKey, MONTH_NAMES } from '@/lib/dates';
import { confirm } from '@/lib/confirm';
import { tapFeedback } from '@/lib/feedback';
import {
  bestStreak,
  completionRate,
  currentStreak,
  describeSchedule,
  getOccurrences,
  getTodayItem,
  indexEntries,
  totalCompletions,
  weeklyCounts,
  weeklyGoal,
} from '@/lib/habit-logic';
import { cancelReminders, syncReminders } from '@/lib/reminders';
import { useStore } from '@/lib/store';
import type { DayKey } from '@/lib/types';
import { useToday } from '@/lib/use-today';

export default function HabitDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const today = useToday();
  const habit = useStore((s) => s.habits.find((h) => h.id === id));
  const entries = useStore((s) => s.entries);
  const setEntry = useStore((s) => s.setEntry);
  const updateHabit = useStore((s) => s.updateHabit);
  const deleteHabit = useStore((s) => s.deleteHabit);
  const [month, setMonth] = useState(today);

  const map = useMemo(() => indexEntries(entries).get(id) ?? new Map<DayKey, 'done' | 'skipped'>(), [entries, id]);

  const stats = useMemo(() => {
    if (!habit) return null;
    const occ = getOccurrences(habit, map, today);
    return {
      current: currentStreak(occ),
      best: bestStreak(occ),
      rate30: completionRate(occ, addDays(today, -29)),
      rateAll: completionRate(occ),
      total: totalCompletions(map),
      weeks: weeklyCounts(map, today, 12),
      todayItem: getTodayItem(habit, map, today),
    };
  }, [habit, map, today]);

  if (!habit || !stats) {
    return (
      <View style={styles.missing}>
        <Stack.Screen options={{ title: '' }} />
        <Text style={{ color: C.textDim }}>This habit no longer exists.</Text>
      </View>
    );
  }

  const unit = habit.schedule.kind === 'count' ? habit.schedule.period : 'day';
  const goal = weeklyGoal(habit);
  const maxBar = Math.max(goal, ...stats.weeks.map((w) => w.count), 1);
  const pct = (r: number | null) => (r === null ? '—' : `${Math.round(r * 100)}%`);

  const toggleDay = (d: DayKey) => {
    tapFeedback();
    setEntry(habit.id, d, map.get(d) === 'done' ? null : 'done');
  };

  const archive = () => {
    const archived = !habit.archived;
    updateHabit(habit.id, { archived });
    syncReminders({ ...habit, archived });
  };

  const remove = () =>
    confirm('Delete habit?', `"${habit.name}" and all its history will be permanently deleted.`, 'Delete', () => {
      cancelReminders(habit.id);
      deleteHabit(habit.id);
      router.back();
    });

  return (
    <>
      <Stack.Screen
        options={{
          title: '',
          headerRight: () => (
            <Pressable
              hitSlop={12}
              testID="edit-habit"
              onPress={() => router.push({ pathname: '/habit/edit', params: { id: habit.id } })}>
              <Text style={styles.headerBtn}>Edit</Text>
            </Pressable>
          ),
        }}
      />
      <ScrollView contentContainerStyle={styles.scroll}>
        <Animated.View entering={FadeInDown} style={styles.hero}>
          <View style={[styles.heroBadge, { backgroundColor: alpha(habit.color, 0.16), borderColor: alpha(habit.color, 0.4) }]}>
            <Text style={{ fontSize: 40 }}>{habit.emoji}</Text>
          </View>
          <Text style={styles.name}>{habit.name}</Text>
          <Text style={styles.schedule}>
            {describeSchedule(habit)}
            {habit.reminder ? ` · ⏰ ${String(habit.reminder.hour).padStart(2, '0')}:${String(habit.reminder.minute).padStart(2, '0')}` : ''}
            {habit.archived ? ' · Archived' : ''}
          </Text>
          {stats.todayItem?.urgent && !stats.todayItem.doneToday && (
            <View style={styles.urgentPill}>
              <Text style={styles.urgentText}>🔥 Missed last time — make it count today</Text>
            </View>
          )}
        </Animated.View>

        <View style={styles.statsGrid}>
          <Stat label="Current streak" value={`${stats.current}`} suffix={stats.current === 1 ? unit : `${unit}s`} color={C.fire} icon="🔥" />
          <Stat label="Best streak" value={`${stats.best}`} suffix={stats.best === 1 ? unit : `${unit}s`} color={habit.color} icon="🏆" />
          <Stat label="Last 30 days" value={pct(stats.rate30)} suffix={`all time ${pct(stats.rateAll)}`} color={habit.color} />
          <Stat label="Completions" value={`${stats.total}`} suffix={`since ${shortDate(habit.createdAt)}`} color={habit.color} />
        </View>

        <View style={styles.card}>
          <MonthCalendar
            habit={habit}
            entries={map}
            month={month}
            today={today}
            onChangeMonth={setMonth}
            onPressDay={toggleDay}
          />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Last 12 weeks</Text>
          <View style={styles.bars}>
            {stats.weeks.map((w) => {
              const h = (w.count / maxBar) * 100;
              const met = w.count >= goal;
              return (
                <View key={w.weekStart} style={styles.barCol}>
                  <View style={styles.barTrack}>
                    <View
                      style={[
                        styles.bar,
                        { height: `${Math.max(h, w.count ? 6 : 0)}%`, backgroundColor: met ? habit.color : alpha(habit.color, 0.45) },
                      ]}
                    />
                    <View style={[styles.goalLine, { bottom: `${(goal / maxBar) * 100}%` }]} />
                  </View>
                  <Text style={styles.barLabel}>{w.count}</Text>
                </View>
              );
            })}
          </View>
          <Text style={styles.barHint}>Dashed line = weekly goal ({goal})</Text>
        </View>

        <View style={styles.actions}>
          <Pressable style={styles.actionBtn} onPress={archive} testID="archive-habit">
            <Text style={styles.actionText}>{habit.archived ? 'Unarchive' : 'Archive'}</Text>
          </Pressable>
          <Pressable style={[styles.actionBtn, { borderColor: alpha(C.danger, 0.35) }]} onPress={remove} testID="delete-habit">
            <Text style={[styles.actionText, { color: C.danger }]}>Delete</Text>
          </Pressable>
        </View>
      </ScrollView>
    </>
  );
}

function shortDate(key: DayKey) {
  const d = fromKey(key);
  return `${MONTH_NAMES[d.getMonth()].slice(0, 3)} ${d.getDate()}`;
}

function Stat({ label, value, suffix, color, icon }: { label: string; value: string; suffix: string; color: string; icon?: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statLabel}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
        <Text style={[styles.statValue, { color }]}>{value}</Text>
        {icon ? <Text style={{ fontSize: 16 }}>{icon}</Text> : null}
      </View>
      <Text style={styles.statSuffix}>{suffix}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: S.lg, paddingBottom: 60, gap: S.md },
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.bg },
  headerBtn: { color: C.accent, fontWeight: '700', fontSize: 16, paddingHorizontal: S.sm },
  hero: { alignItems: 'center', gap: 6, marginBottom: S.sm },
  heroBadge: { width: 80, height: 80, borderRadius: 26, borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginBottom: S.sm },
  name: { color: C.text, fontSize: 26, fontWeight: '800', textAlign: 'center' },
  schedule: { color: C.textDim, fontSize: 14 },
  urgentPill: { marginTop: S.sm, backgroundColor: alpha(C.danger, 0.12), borderColor: alpha(C.danger, 0.4), borderWidth: 1, borderRadius: R.full, paddingHorizontal: S.md, paddingVertical: 6 },
  urgentText: { color: '#FF8A8A', fontSize: 13, fontWeight: '600' },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: S.md },
  stat: { flexBasis: '47%', flexGrow: 1, backgroundColor: C.card, borderColor: C.border, borderWidth: 1, borderRadius: R.md, padding: S.md + 2, gap: 4 },
  statLabel: { color: C.textFaint, fontSize: 12, fontWeight: '600' },
  statValue: { fontSize: 28, fontWeight: '800', fontVariant: ['tabular-nums'] },
  statSuffix: { color: C.textDim, fontSize: 12 },
  card: { backgroundColor: C.card, borderColor: C.border, borderWidth: 1, borderRadius: R.md, padding: S.lg },
  cardTitle: { color: C.text, fontSize: 16, fontWeight: '700', marginBottom: S.md },
  bars: { flexDirection: 'row', gap: 6, height: 120 },
  barCol: { flex: 1, alignItems: 'center', gap: 4 },
  barTrack: { flex: 1, width: '100%', justifyContent: 'flex-end', backgroundColor: C.cardHigh, borderRadius: 6, overflow: 'hidden' },
  bar: { width: '100%', borderRadius: 6 },
  goalLine: { position: 'absolute', left: 0, right: 0, borderTopWidth: 1, borderStyle: 'dashed', borderColor: alpha(C.text, 0.35) },
  barLabel: { color: C.textFaint, fontSize: 10, fontWeight: '600' },
  barHint: { color: C.textFaint, fontSize: 11, marginTop: S.sm },
  actions: { flexDirection: 'row', gap: S.md, marginTop: S.sm },
  actionBtn: { flex: 1, paddingVertical: S.md + 2, alignItems: 'center', borderRadius: R.full, borderWidth: 1, borderColor: C.border },
  actionText: { color: C.text, fontWeight: '600', fontSize: 15 },
});
