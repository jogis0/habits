import { Pressable, StyleSheet, Text, View } from 'react-native';

import { alpha, C, S } from '@/constants/theme';
import { addDays, addMonths, endOfMonth, fromKey, MONTH_NAMES, startOfMonth, WEEKDAY_LETTER, weekdayIndex } from '@/lib/dates';
import type { EntryMap } from '@/lib/habit-logic';
import type { DayKey, Habit } from '@/lib/types';

type Props = {
  habit: Habit;
  entries: EntryMap;
  month: DayKey; // any day within the month to show
  today: DayKey;
  onChangeMonth: (month: DayKey) => void;
  onPressDay: (day: DayKey) => void;
};

export function MonthCalendar({ habit, entries, month, today, onChangeMonth, onPressDay }: Props) {
  const first = startOfMonth(month);
  const last = endOfMonth(month);
  const lead = weekdayIndex(first);
  const cells: (DayKey | null)[] = Array(lead).fill(null);
  for (let d = first; d <= last; d = addDays(d, 1)) cells.push(d);
  while (cells.length % 7) cells.push(null);

  const s = habit.schedule;
  const isScheduled = (d: DayKey) => s.kind === 'count' || s.days.includes(weekdayIndex(d));
  const canGoForward = startOfMonth(today) > first;
  const canGoBack = startOfMonth(habit.createdAt) < first;
  const m = fromKey(first);

  return (
    <View>
      <View style={styles.header}>
        <Pressable disabled={!canGoBack} onPress={() => onChangeMonth(addMonths(first, -1))} hitSlop={12} testID="cal-prev">
          <Text style={[styles.nav, !canGoBack && styles.navOff]}>‹</Text>
        </Pressable>
        <Text style={styles.month}>{MONTH_NAMES[m.getMonth()]} {m.getFullYear()}</Text>
        <Pressable disabled={!canGoForward} onPress={() => onChangeMonth(addMonths(first, 1))} hitSlop={12} testID="cal-next">
          <Text style={[styles.nav, !canGoForward && styles.navOff]}>›</Text>
        </Pressable>
      </View>
      <View style={styles.row}>
        {WEEKDAY_LETTER.map((l, i) => (
          <Text key={i} style={styles.wd}>{l}</Text>
        ))}
      </View>
      {Array.from({ length: cells.length / 7 }, (_, r) => (
        <View key={r} style={styles.row}>
          {cells.slice(r * 7, r * 7 + 7).map((d, i) => {
            if (!d) return <View key={i} style={styles.cell} />;
            const status = entries.get(d);
            const inRange = d >= habit.createdAt && d <= today;
            const missed =
              s.kind === 'days' && inRange && d < today && isScheduled(d) && status !== 'done';
            const done = status === 'done';
            const future = d > today;
            return (
              <Pressable
                key={d}
                style={styles.cell}
                disabled={future}
                onPress={() => onPressDay(d)}
                testID={`cal-${d}`}>
                <View
                  style={[
                    styles.day,
                    done && { backgroundColor: habit.color },
                    !done && missed && { backgroundColor: alpha(C.danger, 0.14) },
                    !done && status === 'skipped' && s.kind === 'count' && { backgroundColor: alpha(C.danger, 0.14) },
                    d === today && { borderColor: done ? C.text : habit.color, borderWidth: 2 },
                  ]}>
                  <Text
                    style={[
                      styles.dayText,
                      done && { color: C.bg, fontWeight: '800' },
                      !done && missed && { color: '#FF8A8A' },
                      future && { color: C.textFaint },
                      !done && !missed && !future && isScheduled(d) && inRange && { color: C.text },
                    ]}>
                    {fromKey(d).getDate()}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}
      <View style={styles.legend}>
        <Legend color={habit.color} label="Done" />
        {s.kind === 'days' && <Legend color={alpha(C.danger, 0.5)} label="Missed / skipped" />}
        <Text style={styles.legendHint}>Tap a past day to toggle</Text>
      </View>
    </View>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: color }} />
      <Text style={styles.legendText}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: S.md },
  nav: { color: C.text, fontSize: 28, paddingHorizontal: S.sm, lineHeight: 30 },
  navOff: { color: C.cardHigh },
  month: { color: C.text, fontSize: 16, fontWeight: '700' },
  row: { flexDirection: 'row' },
  wd: { flex: 1, textAlign: 'center', color: C.textFaint, fontSize: 11, fontWeight: '700', marginBottom: 6 },
  cell: { flex: 1, aspectRatio: 1, padding: 3 },
  day: { flex: 1, borderRadius: 10, alignItems: 'center', justifyContent: 'center', borderColor: 'transparent', borderWidth: 2 },
  dayText: { color: C.textDim, fontSize: 14, fontWeight: '500' },
  legend: { flexDirection: 'row', gap: S.lg, marginTop: S.md, alignItems: 'center', flexWrap: 'wrap' },
  legendText: { color: C.textDim, fontSize: 12 },
  legendHint: { color: C.textFaint, fontSize: 11, marginLeft: 'auto' },
});
