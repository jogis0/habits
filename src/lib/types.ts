/** A calendar date in local time, formatted as YYYY-MM-DD. */
export type DayKey = string;

export type DaysSchedule = {
  kind: 'days';
  /** Weekdays the habit is due on: 0 = Monday … 6 = Sunday. */
  days: number[];
};

export type CountSchedule = {
  kind: 'count';
  period: 'week' | 'month';
  /** How many times the habit must be done per period. */
  target: number;
};

export type Schedule = DaysSchedule | CountSchedule;

export type Reminder = { hour: number; minute: number };

export type Habit = {
  id: string;
  name: string;
  emoji: string;
  color: string;
  createdAt: DayKey;
  archived: boolean;
  schedule: Schedule;
  reminder?: Reminder;
};

export type EntryStatus = 'done' | 'skipped';

/** At most one entry per habit per day. Missed days are derived, never stored. */
export type Entry = {
  habitId: string;
  date: DayKey;
  status: EntryStatus;
};

export type Settings = {
  sound: boolean;
  haptics: boolean;
};
