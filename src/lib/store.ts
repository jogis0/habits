import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { todayKey } from './dates';
import type { DayKey, Entry, EntryStatus, Habit, Settings } from './types';

type State = {
  habits: Habit[];
  entries: Entry[];
  settings: Settings;
  hydrated: boolean;
};

type Actions = {
  addHabit: (h: Omit<Habit, 'id' | 'createdAt' | 'archived'>) => Habit;
  updateHabit: (id: string, patch: Partial<Omit<Habit, 'id'>>) => void;
  deleteHabit: (id: string) => void;
  /** Set (or clear, with null) the entry for a habit on a given day. */
  setEntry: (habitId: string, date: DayKey, status: EntryStatus | null) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  resetAll: () => void;
};

const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export const useStore = create<State & Actions>()(
  persist(
    (set) => ({
      habits: [],
      entries: [],
      settings: { sound: true, haptics: true },
      hydrated: false,

      addHabit: (h) => {
        const habit: Habit = { ...h, id: newId(), createdAt: todayKey(), archived: false };
        set((s) => ({ habits: [...s.habits, habit] }));
        return habit;
      },
      updateHabit: (id, patch) =>
        set((s) => ({ habits: s.habits.map((h) => (h.id === id ? { ...h, ...patch } : h)) })),
      deleteHabit: (id) =>
        set((s) => ({
          habits: s.habits.filter((h) => h.id !== id),
          entries: s.entries.filter((e) => e.habitId !== id),
        })),
      setEntry: (habitId, date, status) =>
        set((s) => {
          const rest = s.entries.filter((e) => !(e.habitId === habitId && e.date === date));
          return { entries: status ? [...rest, { habitId, date, status }] : rest };
        }),
      updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),
      resetAll: () => set({ habits: [], entries: [] }),
    }),
    {
      name: 'habit-tracker-v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ habits, entries, settings }) => ({ habits, entries, settings }),
      onRehydrateStorage: () => () => useStore.setState({ hydrated: true }),
    },
  ),
);
