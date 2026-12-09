import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import type { Habit } from './types';

const CHANNEL = 'reminders';
const idPrefix = (habitId: string) => `habit:${habitId}:`;
const supported = Platform.OS !== 'web';

if (supported) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

async function ensureChannel() {
  if (Platform.OS === 'android') {
    // Android 13+ only shows the permission prompt once a channel exists.
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Habit reminders',
      importance: AndroidImportance.HIGH,
      vibrationPattern: [0, 120, 80, 120],
      lightColor: '#8B7CF6',
    });
  }
}

export async function getPermissionStatus(): Promise<'granted' | 'denied' | 'undetermined' | 'unsupported'> {
  if (!supported) return 'unsupported';
  const { status } = await Notifications.getPermissionsAsync();
  return status as 'granted' | 'denied' | 'undetermined';
}

export async function requestPermission(): Promise<boolean> {
  if (!supported) return false;
  await ensureChannel();
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const res = await Notifications.requestPermissionsAsync();
  return res.granted;
}

export async function cancelReminders(habitId: string) {
  if (!supported) return;
  const all = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    all
      .filter((n) => n.identifier.startsWith(idPrefix(habitId)))
      .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
  );
}

/** Replace any scheduled reminders for this habit with ones matching its current settings. */
export async function syncReminders(habit: Habit) {
  if (!supported) return;
  try {
    await cancelReminders(habit.id);
    if (!habit.reminder || habit.archived) return;
    if (!(await requestPermission())) return;

    const { hour, minute } = habit.reminder;
    const content: Notifications.NotificationContentInput = {
      title: `${habit.emoji} ${habit.name}`,
      body:
        habit.schedule.kind === 'days'
          ? "Time to keep your streak going."
          : `Aim: ${habit.schedule.target}× this ${habit.schedule.period}. Can you fit one in today?`,
      data: { habitId: habit.id },
    };

    const s = habit.schedule;
    if (s.kind === 'days' && s.days.length < 7) {
      for (const d of s.days) {
        await Notifications.scheduleNotificationAsync({
          identifier: `${idPrefix(habit.id)}${d}`,
          content,
          // expo weekdays: 1 = Sunday … 7 = Saturday; ours: 0 = Monday … 6 = Sunday.
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
            channelId: CHANNEL,
            weekday: ((d + 1) % 7) + 1,
            hour,
            minute,
          },
        });
      }
    } else {
      await Notifications.scheduleNotificationAsync({
        identifier: `${idPrefix(habit.id)}daily`,
        content,
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, channelId: CHANNEL, hour, minute },
      });
    }
  } catch (e) {
    console.warn('Failed to schedule reminders', e);
  }
}

export async function cancelAllReminders() {
  if (supported) await Notifications.cancelAllScheduledNotificationsAsync();
}
