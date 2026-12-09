import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { loadAllot, saveAllot, type AllotData } from './allotStore';
import { addCalendarDays, getWeekEnd } from './care';
import { getCurrentWeekSettings } from './weekPlan';

type PenState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'setup' }
  | { status: 'ready'; data: AllotData; date: Date };

export function usePen() {
  const [state, setState] = useState<PenState>({ status: 'loading' });
  const refreshRef = useRef<(() => Promise<void>) | null>(null);
  const operations = useRef<Promise<void>>(Promise.resolve());
  const enqueue = useCallback((operation: () => Promise<void>) => {
    const result = operations.current.then(operation);
    operations.current = result.catch(() => undefined);
    return result;
  }, []);
  const save = useCallback(
    (data: AllotData) =>
      enqueue(async () => {
        const date = new Date();
        const updated = await saveAllot(data, date);
        setState({ status: 'ready', data: updated, date });
      }),
    [enqueue],
  );
  const retry = useCallback(() => {
    setState({ status: 'loading' });
    void refreshRef.current?.();
  }, []);

  useEffect(() => {
    let active = true;
    let inFlight = false;
    let timer: ReturnType<typeof setTimeout>;
    async function refresh() {
      if (inFlight || !active) return;
      inFlight = true;
      clearTimeout(timer);
      try {
        await enqueue(async () => {
          if (!active) return;
          const date = new Date();
          const data = await loadAllot(date);
          if (active) setState(data ? { status: 'ready', data, date } : { status: 'setup' });
        });
      } catch {
        if (active) {
          setState({ status: 'error' });
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        }
      } finally {
        inFlight = false;
        if (active) {
          const nextDay = new Date();
          nextDay.setHours(24, 0, 0, 0);
          timer = setTimeout(() => void refresh(), nextDay.getTime() - Date.now());
        }
      }
    }
    refreshRef.current = refresh;
    void refresh();
    const moodClock = setInterval(() => {
      const date = new Date();
      setState((current) =>
        current.status === 'ready' &&
        getCurrentWeekSettings(current.data.settings, date).weekStartDate ===
          current.data.settings.weekStartDate
          ? { ...current, date }
          : current,
      );
    }, 60_000);
    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'active') void refresh();
    });
    return () => {
      active = false;
      refreshRef.current = null;
      clearTimeout(timer);
      clearInterval(moodClock);
      subscription.remove();
    };
  }, [enqueue]);

  return { state, retry, save };
}

export function formatWeekRange(weekStartDate: string, weekEndDate?: string): string {
  const start = new Date(weekStartDate);
  const end = addCalendarDays(getWeekEnd(start, weekEndDate), -1);
  const startLabel = start.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  if (end.getTime() === start.getTime()) return startLabel;
  const endLabel =
    end.getMonth() === start.getMonth()
      ? end.getDate()
      : end.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  return `${startLabel}–${endLabel}`;
}
