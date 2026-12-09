import {
  addDays,
  diffDays,
  endOfMonth,
  endOfWeek,
  startOfMonth,
  startOfWeek,
  weekdayIndex,
} from './dates';
import type { DayKey, Entry, EntryStatus, Habit } from './types';

/** Entries of a single habit, keyed by date. */
export type EntryMap = Map<DayKey, EntryStatus>;

export type Outcome = 'done' | 'skipped' | 'pending';

/**
 * One occurrence of a habit: a scheduled day for "days" habits,
 * or a whole week/month for "count" habits.
 */
export type Occurrence = {
  start: DayKey;
  end: DayKey;
  outcome: Outcome;
  /** Count habits only: completions in this period and the (possibly prorated) target. */
  count?: number;
  target?: number;
};

export function indexEntries(entries: Entry[]): Map<string, EntryMap> {
  const byHabit = new Map<string, EntryMap>();
  for (const e of entries) {
    let m = byHabit.get(e.habitId);
    if (!m) byHabit.set(e.habitId, (m = new Map()));
    m.set(e.date, e.status);
  }
  return byHabit;
}

function countDone(entries: EntryMap, start: DayKey, end: DayKey): number {
  let n = 0;
  for (const [date, status] of entries) {
    if (status === 'done' && date >= start && date <= end) n++;
  }
  return n;
}

export function periodBounds(period: 'week' | 'month', day: DayKey): [DayKey, DayKey] {
  return period === 'week'
    ? [startOfWeek(day), endOfWeek(day)]
    : [startOfMonth(day), endOfMonth(day)];
}

/**
 * All occurrences from the habit's creation up to and including the one that contains `today`.
 * Past occurrences without a completion count as skipped.
 */
export function getOccurrences(habit: Habit, entries: EntryMap, today: DayKey): Occurrence[] {
  const out: Occurrence[] = [];
  if (habit.createdAt > today) return out;
  const s = habit.schedule;

  if (s.kind === 'days') {
    if (s.days.length === 0) return out;
    for (let d = habit.createdAt; d <= today; d = addDays(d, 1)) {
      if (!s.days.includes(weekdayIndex(d))) continue;
      const status = entries.get(d);
      let outcome: Outcome;
      if (status === 'done') outcome = 'done';
      else if (status === 'skipped' || d < today) outcome = 'skipped';
      else outcome = 'pending';
      out.push({ start: d, end: d, outcome });
    }
    return out;
  }

  let [start, end] = periodBounds(s.period, habit.createdAt);
  while (start <= today) {
    // The first period may start part-way through: don't demand more days than are available.
    const available = diffDays(start < habit.createdAt ? habit.createdAt : start, end) + 1;
    const target = Math.max(1, Math.min(s.target, available));
    const count = countDone(entries, start, end);
    let outcome: Outcome;
    if (count >= target) outcome = 'done';
    else if (end < today) outcome = 'skipped';
    else outcome = 'pending';
    out.push({ start, end, outcome, count, target });
    [start, end] = periodBounds(s.period, addDays(end, 1));
  }
  return out;
}

/**
 * Successes counted back from the latest occurrence. A single miss doesn't break the
 * streak (but doesn't add to it); two misses in a row reset it to 0.
 */
export function currentStreak(occ: Occurrence[]): number {
  let streak = 0;
  let missRun = 0;
  for (let i = occ.length - 1; i >= 0; i--) {
    const o = occ[i];
    if (o.outcome === 'pending') continue;
    if (o.outcome === 'done') {
      streak++;
      missRun = 0;
    } else if (++missRun >= 2) {
      break;
    }
  }
  return streak;
}

export function bestStreak(occ: Occurrence[]): number {
  let best = 0;
  let streak = 0;
  let missRun = 0;
  for (const o of occ) {
    if (o.outcome === 'done') {
      streak++;
      missRun = 0;
      best = Math.max(best, streak);
    } else if (o.outcome === 'skipped') {
      if (++missRun >= 2) streak = 0;
    }
  }
  return best;
}

/** The occurrence that contains today, if any. */
export function currentOccurrence(occ: Occurrence[], today: DayKey): Occurrence | undefined {
  const last = occ[occ.length - 1];
  return last && last.start <= today && last.end >= today ? last : undefined;
}

/** True when the most recent finished occurrence (before the current one) was skipped. */
export function isUrgent(occ: Occurrence[], today: DayKey): boolean {
  for (let i = occ.length - 1; i >= 0; i--) {
    if (occ[i].end < today) return occ[i].outcome === 'skipped';
  }
  return false;
}

/** Fraction (0–1) of finished occurrences that were completed, optionally since a date. */
export function completionRate(occ: Occurrence[], since?: DayKey): number | null {
  let done = 0;
  let total = 0;
  for (const o of occ) {
    if (since && o.end < since) continue;
    if (o.outcome === 'pending') continue;
    total++;
    if (o.outcome === 'done') done++;
  }
  return total === 0 ? null : done / total;
}

export function totalCompletions(entries: EntryMap): number {
  let n = 0;
  for (const s of entries.values()) if (s === 'done') n++;
  return n;
}

/** Completions per week for the last `weeks` weeks (oldest first), ending with the current week. */
export function weeklyCounts(entries: EntryMap, today: DayKey, weeks = 12) {
  const result: { weekStart: DayKey; count: number }[] = [];
  const thisWeek = startOfWeek(today);
  for (let i = weeks - 1; i >= 0; i--) {
    const ws = addDays(thisWeek, -7 * i);
    result.push({ weekStart: ws, count: countDone(entries, ws, addDays(ws, 6)) });
  }
  return result;
}

/** Expected completions per week, used to scale charts. */
export function weeklyGoal(habit: Habit): number {
  const s = habit.schedule;
  if (s.kind === 'days') return s.days.length;
  return s.period === 'week' ? s.target : Math.ceil(s.target / 4.3);
}

export type TodayItem = {
  habit: Habit;
  doneToday: boolean;
  skippedToday: boolean;
  urgent: boolean;
  /** Count habits: the remaining completions need every remaining day (or more). */
  atRisk: boolean;
  streak: number;
  /** Count habits only. */
  progress?: { count: number; target: number; daysLeft: number };
};

export type TodayList = { due: TodayItem[]; flexible: TodayItem[] };

export function getTodayItem(habit: Habit, entries: EntryMap, today: DayKey): TodayItem | null {
  if (habit.archived || habit.createdAt > today) return null;
  const s = habit.schedule;
  const status = entries.get(today);
  const occ = getOccurrences(habit, entries, today);
  const base = {
    habit,
    doneToday: status === 'done',
    skippedToday: status === 'skipped',
    urgent: isUrgent(occ, today),
    streak: currentStreak(occ),
  };

  if (s.kind === 'days') {
    if (!s.days.includes(weekdayIndex(today))) return null;
    return { ...base, atRisk: false };
  }

  const cur = currentOccurrence(occ, today)!;
  const count = cur.count ?? 0;
  const target = cur.target ?? s.target;
  // A period already completed before today has nothing left to do.
  if (count >= target && !base.doneToday) return null;
  const daysLeft = diffDays(today, cur.end) + (base.doneToday ? 0 : 1);
  const remaining = target - count;
  return {
    ...base,
    atRisk: remaining > 0 && remaining >= daysLeft,
    progress: { count, target, daysLeft },
  };
}

/**
 * Habits due today (specific weekdays) and flexible habits still open this week/month.
 * Done and skipped items stay in the list so they can be undone; pending ones come first,
 * urgent ones at the very top.
 */
export function getTodayList(habits: Habit[], entries: Entry[], today: DayKey): TodayList {
  const index = indexEntries(entries);
  const due: TodayItem[] = [];
  const flexible: TodayItem[] = [];
  for (const h of habits) {
    const item = getTodayItem(h, index.get(h.id) ?? new Map(), today);
    if (!item) continue;
    (h.schedule.kind === 'days' ? due : flexible).push(item);
  }
  const rank = (i: TodayItem) =>
    i.doneToday ? 3 : i.skippedToday ? 4 : i.urgent || i.atRisk ? 0 : 1;
  const sort = (a: TodayItem, b: TodayItem) => rank(a) - rank(b);
  return { due: due.sort(sort), flexible: flexible.sort(sort) };
}

export function describeSchedule(habit: Habit): string {
  const s = habit.schedule;
  if (s.kind === 'count') return `${s.target}× per ${s.period}`;
  if (s.days.length === 7) return 'Every day';
  const sorted = [...s.days].sort();
  if (sorted.join() === '0,1,2,3,4') return 'Weekdays';
  if (sorted.join() === '5,6') return 'Weekends';
  return sorted.map((d) => ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][d]).join(' · ');
}
