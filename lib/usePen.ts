import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { loadAllot, type AllotData } from './allotStore';
import { getWeekStart } from './care';

type PenState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; data: AllotData; date: Date };

export function usePen() {
  const [state, setState] = useState<PenState>({ status: 'loading' });
  const refreshRef = useRef<(() => Promise<void>) | null>(null);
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
        const date = new Date();
        const data = await loadAllot(date);
        if (active) setState({ status: 'ready', data, date });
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
    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'active') void refresh();
    });
    return () => {
      active = false;
      refreshRef.current = null;
      clearTimeout(timer);
      subscription.remove();
    };
  }, []);

  return { state, retry };
}

export function formatWeekRange(now: Date): string {
  const start = getWeekStart(now);
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  const startLabel = start.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  const endLabel =
    end.getMonth() === start.getMonth()
      ? end.getDate()
      : end.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  return `${startLabel}–${endLabel}`;
}
