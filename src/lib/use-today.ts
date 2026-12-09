import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { todayKey } from './dates';

/** Today's date key, refreshed at midnight and whenever the app returns to the foreground. */
export function useToday() {
  const [today, setToday] = useState(todayKey);

  useEffect(() => {
    const refresh = () => setToday(todayKey());
    const sub = AppState.addEventListener('change', (s) => s === 'active' && refresh());
    const now = new Date();
    const msToMidnight =
      new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1).getTime() - now.getTime();
    let interval: ReturnType<typeof setInterval> | undefined;
    const timeout = setTimeout(() => {
      refresh();
      interval = setInterval(refresh, 60_000);
    }, msToMidnight);
    return () => {
      sub.remove();
      clearTimeout(timeout);
      if (interval) clearInterval(interval);
    };
  }, []);

  return today;
}
