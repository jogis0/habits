import { addDays, endOfMonth, startOfWeek, weekdayIndex } from '../dates';
import {
  bestStreak,
  completionRate,
  currentStreak,
  getOccurrences,
  getTodayItem,
  getTodayList,
  indexEntries,
  isUrgent,
  type EntryMap,
} from '../habit-logic';
import type { Entry, Habit, Schedule } from '../types';

// 2026-12-07 is a Monday.
const MON = '2026-12-07';

function habit(schedule: Schedule, createdAt = '2026-11-30', id = 'h'): Habit {
  return { id, name: id, emoji: '✅', color: '#fff', createdAt, archived: false, schedule };
}

function map(done: string[] = [], skipped: string[] = []): EntryMap {
  const m: EntryMap = new Map();
  done.forEach((d) => m.set(d, 'done'));
  skipped.forEach((d) => m.set(d, 'skipped'));
  return m;
}

const everyDay: Schedule = { kind: 'days', days: [0, 1, 2, 3, 4, 5, 6] };

describe('dates', () => {
  it('uses Monday as the first weekday', () => {
    expect(weekdayIndex(MON)).toBe(0);
    expect(weekdayIndex('2026-12-13')).toBe(6);
    expect(startOfWeek('2026-12-13')).toBe(MON);
    expect(startOfWeek(MON)).toBe(MON);
  });
  it('handles month ends, including leap years', () => {
    expect(endOfMonth('2028-02-10')).toBe('2028-02-29');
    expect(endOfMonth('2026-02-10')).toBe('2026-02-28');
    expect(endOfMonth('2026-12-31')).toBe('2026-12-31');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });
});

describe('days habits', () => {
  const mwf = habit({ kind: 'days', days: [0, 2, 4] }, '2026-11-30');

  it('only creates occurrences on scheduled weekdays and treats missed past days as skipped', () => {
    const occ = getOccurrences(mwf, map(['2026-11-30', '2026-12-04']), MON);
    expect(occ.map((o) => [o.start, o.outcome])).toEqual([
      ['2026-11-30', 'done'],
      ['2026-12-02', 'skipped'],
      ['2026-12-04', 'done'],
      [MON, 'pending'],
    ]);
  });

  it('a single skip keeps the streak; two in a row reset it', () => {
    const h = habit(everyDay, '2026-12-01');
    // 1,2,3 done; 4 missed; 5,6 done → streak 5 (skip doesn't count but doesn't break)
    let occ = getOccurrences(h, map(['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-05', '2026-12-06']), MON);
    expect(currentStreak(occ)).toBe(5);

    // 1,2,3 done; 4,5 missed; 6 done → reset, streak 1
    occ = getOccurrences(h, map(['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-06']), MON);
    expect(currentStreak(occ)).toBe(1);
    expect(bestStreak(occ)).toBe(3);

    // two most recent missed → 0
    occ = getOccurrences(h, map(['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04']), MON);
    expect(currentStreak(occ)).toBe(0);
  });

  it('today counts once done, but a pending today does not break anything', () => {
    const h = habit(everyDay, '2026-12-05');
    expect(currentStreak(getOccurrences(h, map(['2026-12-05', '2026-12-06']), MON))).toBe(2);
    expect(currentStreak(getOccurrences(h, map(['2026-12-05', '2026-12-06', MON]), MON))).toBe(3);
  });

  it('is urgent on the next scheduled day after a skip', () => {
    // Fri 12-04 skipped explicitly → Monday (next MWF day) is urgent.
    const entries = map(['2026-11-30', '2026-12-02'], ['2026-12-04']);
    expect(isUrgent(getOccurrences(mwf, entries, MON), MON)).toBe(true);
    // Tuesday isn't scheduled; on Wednesday the previous occurrence is Monday.
    const withMon = map(['2026-11-30', '2026-12-02', MON], ['2026-12-04']);
    expect(isUrgent(getOccurrences(mwf, withMon, '2026-12-09'), '2026-12-09')).toBe(false);
  });

  it('a missed (not explicitly skipped) day also makes the next one urgent', () => {
    const entries = map(['2026-11-30', '2026-12-02']); // Friday just not done
    expect(isUrgent(getOccurrences(mwf, entries, MON), MON)).toBe(true);
  });

  it('skipping today marks today as skipped', () => {
    const h = habit(everyDay, '2026-12-05');
    const occ = getOccurrences(h, map(['2026-12-05'], [MON]), MON);
    expect(occ[occ.length - 1].outcome).toBe('skipped');
  });
});

describe('count habits', () => {
  it('weekly: period succeeds when target reached, fails otherwise', () => {
    const h = habit({ kind: 'count', period: 'week', target: 3 }, '2026-11-23');
    const occ = getOccurrences(
      h,
      map(['2026-11-23', '2026-11-25', '2026-11-27', '2026-12-01', MON]),
      MON,
    );
    expect(occ.map((o) => [o.start, o.outcome, o.count])).toEqual([
      ['2026-11-23', 'done', 3],
      ['2026-11-30', 'skipped', 1],
      [MON, 'pending', 1],
    ]);
    expect(currentStreak(occ)).toBe(1);
    expect(isUrgent(occ, MON)).toBe(true);
  });

  it('weekly: two failed weeks in a row reset the streak', () => {
    const h = habit({ kind: 'count', period: 'week', target: 2 }, '2026-11-09');
    const occ = getOccurrences(h, map(['2026-11-09', '2026-11-10', '2026-11-17', '2026-11-24']), MON);
    // wk 11-09 done, 11-16 fail, 11-23 fail, 11-30 fail, current pending
    expect(currentStreak(occ)).toBe(0);
    expect(bestStreak(occ)).toBe(1);
  });

  it('prorates the first partial period', () => {
    // Created on Saturday: only 2 days left in the week, target 3 → needs 2.
    const h = habit({ kind: 'count', period: 'week', target: 3 }, '2026-12-05');
    const occ = getOccurrences(h, map(['2026-12-05', '2026-12-06']), MON);
    expect(occ[0]).toMatchObject({ outcome: 'done', target: 2, count: 2 });
  });

  it('monthly periods follow calendar months', () => {
    const h = habit({ kind: 'count', period: 'month', target: 2 }, '2026-10-01');
    const occ = getOccurrences(h, map(['2026-10-05', '2026-10-20', '2026-11-03']), MON);
    expect(occ.map((o) => [o.start, o.end, o.outcome])).toEqual([
      ['2026-10-01', '2026-10-31', 'done'],
      ['2026-11-01', '2026-11-30', 'skipped'],
      ['2026-12-01', '2026-12-31', 'pending'],
    ]);
  });

  it('flags at-risk when the remaining count needs every remaining day', () => {
    // Saturday, target 4, done 2 → need 2 more with Sat+Sun left.
    const h = habit({ kind: 'count', period: 'week', target: 4 }, '2026-11-30');
    const item = getTodayItem(h, map(['2026-12-07', '2026-12-08']), '2026-12-12')!;
    expect(item.progress).toEqual({ count: 2, target: 4, daysLeft: 2 });
    expect(item.atRisk).toBe(true);
    const relaxed = getTodayItem(h, map(['2026-12-07', '2026-12-08']), '2026-12-09')!;
    expect(relaxed.atRisk).toBe(false);
  });

  it('is hidden once the period target was reached on an earlier day', () => {
    const h = habit({ kind: 'count', period: 'week', target: 2 }, '2026-11-30');
    expect(getTodayItem(h, map([MON, '2026-12-08']), '2026-12-09')).toBeNull();
    // ...but stays visible on the day it was completed so it can be undone.
    expect(getTodayItem(h, map([MON, '2026-12-08']), '2026-12-08')).not.toBeNull();
  });
});

describe('today list', () => {
  it('splits due-today and flexible habits and puts urgent ones first', () => {
    const habits = [
      habit({ kind: 'days', days: [1] }, '2026-11-30', 'tuesdayOnly'),
      habit(everyDay, '2026-12-01', 'daily'),
      habit({ kind: 'days', days: [0] }, '2026-11-23', 'mondayUrgent'),
      habit({ kind: 'count', period: 'week', target: 3 }, '2026-11-30', 'gym'),
      { ...habit(everyDay, '2026-11-30', 'archived'), archived: true },
      habit(everyDay, '2026-12-20', 'future'),
    ];
    const entries: Entry[] = [
      { habitId: 'mondayUrgent', date: '2026-11-23', status: 'done' },
      { habitId: 'mondayUrgent', date: '2026-11-30', status: 'skipped' },
      { habitId: 'daily', date: MON, status: 'done' },
    ];
    const list = getTodayList(habits, entries, MON);
    expect(list.due.map((i) => i.habit.id)).toEqual(['mondayUrgent', 'daily']);
    expect(list.due[0].urgent).toBe(true);
    expect(list.due[1].doneToday).toBe(true);
    expect(list.flexible.map((i) => i.habit.id)).toEqual(['gym']);
  });

  it('indexes entries per habit', () => {
    const idx = indexEntries([{ habitId: 'a', date: MON, status: 'done' }]);
    expect(idx.get('a')?.get(MON)).toBe('done');
  });
});

describe('stats', () => {
  it('completion rate ignores pending occurrences', () => {
    const h = habit(everyDay, '2026-12-03');
    const occ = getOccurrences(h, map(['2026-12-03', '2026-12-04', '2026-12-06']), MON);
    expect(completionRate(occ)).toBeCloseTo(3 / 4);
    expect(completionRate(occ, '2026-12-05')).toBeCloseTo(1 / 2);
    expect(completionRate([])).toBeNull();
  });
});
