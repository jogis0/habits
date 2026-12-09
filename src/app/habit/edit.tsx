import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import { alpha, C, HABIT_COLORS, HABIT_EMOJIS, R, S } from '@/constants/theme';
import { WEEKDAY_SHORT } from '@/lib/dates';
import { tapFeedback } from '@/lib/feedback';
import { syncReminders } from '@/lib/reminders';
import { useStore } from '@/lib/store';
import type { Reminder, Schedule } from '@/lib/types';

const pad = (n: number) => String(n).padStart(2, '0');

export default function EditHabitScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const existing = useStore((s) => s.habits.find((h) => h.id === id));
  const addHabit = useStore((s) => s.addHabit);
  const updateHabit = useStore((s) => s.updateHabit);

  const [name, setName] = useState(existing?.name ?? '');
  const [emoji, setEmoji] = useState(existing?.emoji ?? HABIT_EMOJIS[0]);
  const [color, setColor] = useState(existing?.color ?? HABIT_COLORS[0]);
  const [kind, setKind] = useState<Schedule['kind']>(existing?.schedule.kind ?? 'days');
  const [days, setDays] = useState<number[]>(
    existing?.schedule.kind === 'days' ? existing.schedule.days : [0, 1, 2, 3, 4, 5, 6],
  );
  const [target, setTarget] = useState(existing?.schedule.kind === 'count' ? existing.schedule.target : 3);
  const [period, setPeriod] = useState<'week' | 'month'>(
    existing?.schedule.kind === 'count' ? existing.schedule.period : 'week',
  );
  const [reminderOn, setReminderOn] = useState(!!existing?.reminder);
  const [reminder, setReminder] = useState<Reminder>(existing?.reminder ?? { hour: 9, minute: 0 });

  const maxTarget = period === 'week' ? 7 : 31;
  const valid = name.trim().length > 0 && (kind === 'count' || days.length > 0);

  const toggleDay = (d: number) => {
    tapFeedback();
    setDays((cur) => (cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d].sort()));
  };

  const save = () => {
    if (!valid) return;
    const schedule: Schedule =
      kind === 'days' ? { kind, days } : { kind, period, target: Math.min(target, maxTarget) };
    const data = { name: name.trim(), emoji, color, schedule, reminder: reminderOn ? reminder : undefined };
    if (existing) {
      updateHabit(existing.id, data);
      syncReminders({ ...existing, ...data });
    } else {
      syncReminders(addHabit(data));
    }
    router.back();
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: existing ? 'Edit habit' : 'New habit',
          headerRight: () => (
            <Pressable onPress={save} disabled={!valid} hitSlop={12} testID="save-habit">
              <Text style={[styles.save, !valid && { color: C.textFaint }]}>Save</Text>
            </Pressable>
          ),
        }}
      />
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.preview}>
          <View style={[styles.previewBadge, { backgroundColor: alpha(color, 0.18), borderColor: alpha(color, 0.5) }]}>
            <Text style={{ fontSize: 34 }}>{emoji}</Text>
          </View>
          <TextInput
            testID="habit-name"
            value={name}
            onChangeText={setName}
            placeholder="Habit name"
            placeholderTextColor={C.textFaint}
            style={styles.input}
            maxLength={40}
            autoFocus={!existing}
            returnKeyType="done"
          />
        </View>

        <Label>Icon</Label>
        <View style={styles.grid}>
          {HABIT_EMOJIS.map((e) => (
            <Pressable
              key={e}
              onPress={() => setEmoji(e)}
              style={[styles.emojiCell, e === emoji && { backgroundColor: alpha(color, 0.22), borderColor: color }]}>
              <Text style={{ fontSize: 22 }}>{e}</Text>
            </Pressable>
          ))}
        </View>

        <Label>Color</Label>
        <View style={styles.colors}>
          {HABIT_COLORS.map((c) => (
            <Pressable key={c} onPress={() => setColor(c)} style={[styles.colorRing, c === color && { borderColor: c }]}>
              <View style={[styles.colorDot, { backgroundColor: c }]} />
            </Pressable>
          ))}
        </View>

        <Label>Schedule</Label>
        <Segmented
          value={kind}
          options={[
            { value: 'days', label: 'Specific days' },
            { value: 'count', label: 'X times per…' },
          ]}
          onChange={setKind}
        />

        {kind === 'days' ? (
          <View style={styles.card}>
            <View style={styles.days}>
              {WEEKDAY_SHORT.map((label, d) => {
                const on = days.includes(d);
                return (
                  <Pressable
                    key={label}
                    testID={`day-${label}`}
                    onPress={() => toggleDay(d)}
                    style={[styles.dayChip, on && { backgroundColor: color, borderColor: color }]}>
                    <Text style={[styles.dayText, on && { color: C.bg }]}>{label.slice(0, 2)}</Text>
                  </Pressable>
                );
              })}
            </View>
            <View style={styles.quickRow}>
              <Quick label="Every day" onPress={() => setDays([0, 1, 2, 3, 4, 5, 6])} />
              <Quick label="Weekdays" onPress={() => setDays([0, 1, 2, 3, 4])} />
              <Quick label="Weekends" onPress={() => setDays([5, 6])} />
            </View>
          </View>
        ) : (
          <View style={styles.card}>
            <View style={styles.stepperRow}>
              <Stepper
                value={Math.min(target, maxTarget)}
                min={1}
                max={maxTarget}
                onChange={setTarget}
                format={(v) => `${v}×`}
                testID="target"
              />
              <Text style={styles.per}>per</Text>
              <View style={{ flex: 1 }}>
                <Segmented
                  value={period}
                  options={[
                    { value: 'week', label: 'Week' },
                    { value: 'month', label: 'Month' },
                  ]}
                  onChange={setPeriod}
                />
              </View>
            </View>
          </View>
        )}

        <Label>Reminder</Label>
        <View style={styles.card}>
          <View style={styles.reminderRow}>
            <Text style={styles.rowText}>Daily reminder</Text>
            <Switch
              value={reminderOn}
              onValueChange={setReminderOn}
              trackColor={{ true: color, false: C.cardHigh }}
              thumbColor="#fff"
            />
          </View>
          {reminderOn && (
            <View style={styles.timeRow}>
              <Stepper
                value={reminder.hour}
                min={0}
                max={23}
                wrap
                onChange={(hour) => setReminder((r) => ({ ...r, hour }))}
                format={pad}
              />
              <Text style={styles.colon}>:</Text>
              <Stepper
                value={reminder.minute}
                min={0}
                max={55}
                step={5}
                wrap
                onChange={(minute) => setReminder((r) => ({ ...r, minute }))}
                format={pad}
              />
            </View>
          )}
          {reminderOn && kind === 'days' && days.length < 7 && (
            <Text style={styles.note}>Only on the days selected above.</Text>
          )}
        </View>

        <Pressable
          style={[styles.primary, { backgroundColor: valid ? color : C.cardHigh }]}
          onPress={save}
          disabled={!valid}
          testID="save-habit-bottom">
          <Text style={[styles.primaryText, !valid && { color: C.textFaint }]}>
            {existing ? 'Save changes' : 'Create habit'}
          </Text>
        </Pressable>
      </ScrollView>
    </>
  );
}

function Label({ children }: { children: string }) {
  return <Text style={styles.label}>{children}</Text>;
}

function Quick({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.quick}>
      <Text style={styles.quickText}>{label}</Text>
    </Pressable>
  );
}

function Segmented<T extends string>(props: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <View style={styles.segment}>
      {props.options.map((o) => (
        <Pressable
          key={o.value}
          testID={`seg-${o.value}`}
          onPress={() => {
            tapFeedback();
            props.onChange(o.value);
          }}
          style={[styles.segItem, props.value === o.value && styles.segActive]}>
          <Text style={[styles.segText, props.value === o.value && { color: C.text }]}>{o.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

function Stepper(props: {
  value: number;
  min: number;
  max: number;
  step?: number;
  wrap?: boolean;
  onChange: (v: number) => void;
  format: (v: number) => string;
  testID?: string;
}) {
  const step = props.step ?? 1;
  const change = (dir: 1 | -1) => {
    tapFeedback();
    let v = props.value + dir * step;
    if (v > props.max) v = props.wrap ? props.min : props.max;
    if (v < props.min) v = props.wrap ? props.max : props.min;
    props.onChange(v);
  };
  return (
    <View style={styles.stepper}>
      <Pressable onPress={() => change(-1)} style={styles.stepBtn} hitSlop={6} testID={props.testID && `${props.testID}-minus`}>
        <Text style={styles.stepBtnText}>−</Text>
      </Pressable>
      <Text style={styles.stepValue}>{props.format(props.value)}</Text>
      <Pressable onPress={() => change(1)} style={styles.stepBtn} hitSlop={6} testID={props.testID && `${props.testID}-plus`}>
        <Text style={styles.stepBtnText}>+</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: S.lg, paddingBottom: 60, gap: S.sm },
  save: { color: C.accent, fontWeight: '700', fontSize: 16, paddingHorizontal: S.sm },
  preview: { flexDirection: 'row', alignItems: 'center', gap: S.md, marginBottom: S.md },
  previewBadge: {
    width: 64,
    height: 64,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    flex: 1,
    color: C.text,
    fontSize: 20,
    fontWeight: '600',
    backgroundColor: C.card,
    borderRadius: R.md,
    borderWidth: 1,
    borderColor: C.border,
    paddingHorizontal: S.lg,
    paddingVertical: S.md + 2,
  },
  label: {
    color: C.textFaint,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginTop: S.lg,
    marginBottom: 2,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: S.sm },
  emojiCell: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  colors: { flexDirection: 'row', gap: S.sm, flexWrap: 'wrap' },
  colorRing: { padding: 3, borderRadius: 999, borderWidth: 2, borderColor: 'transparent' },
  colorDot: { width: 30, height: 30, borderRadius: 15 },
  card: { backgroundColor: C.card, borderRadius: R.md, borderWidth: 1, borderColor: C.border, padding: S.md, gap: S.md },
  days: { flexDirection: 'row', justifyContent: 'space-between' },
  dayChip: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.cardHigh,
  },
  dayText: { color: C.textDim, fontWeight: '700', fontSize: 13 },
  quickRow: { flexDirection: 'row', gap: S.sm },
  quick: { paddingHorizontal: S.md, paddingVertical: 6, borderRadius: R.full, backgroundColor: C.cardHigh },
  quickText: { color: C.textDim, fontSize: 12, fontWeight: '600' },
  segment: { flexDirection: 'row', backgroundColor: C.card, borderRadius: R.sm + 2, padding: 4, borderWidth: 1, borderColor: C.border },
  segItem: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: R.sm },
  segActive: { backgroundColor: C.cardHigh },
  segText: { color: C.textDim, fontWeight: '600', fontSize: 14 },
  stepperRow: { flexDirection: 'row', alignItems: 'center', gap: S.md },
  per: { color: C.textDim, fontSize: 15 },
  stepper: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.cardHigh, borderRadius: R.sm + 2 },
  stepBtn: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center' },
  stepBtnText: { color: C.text, fontSize: 20, fontWeight: '500' },
  stepValue: { color: C.text, fontSize: 18, fontWeight: '700', minWidth: 38, textAlign: 'center', fontVariant: ['tabular-nums'] },
  reminderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rowText: { color: C.text, fontSize: 15, fontWeight: '500' },
  timeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: S.sm },
  colon: { color: C.text, fontSize: 22, fontWeight: '700' },
  note: { color: C.textFaint, fontSize: 12, textAlign: 'center' },
  primary: { marginTop: S.xl, borderRadius: R.full, paddingVertical: S.lg, alignItems: 'center' },
  primaryText: { color: C.bg, fontWeight: '800', fontSize: 16 },
});
