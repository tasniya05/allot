import { createContext, use, useLayoutEffect, useState, type ReactNode } from 'react';
import { Uniwind } from 'uniwind';
import { themePacks } from './themes';
import { ThemePackContext } from './themes/useThemePack';
import type { CompanionTheme } from './themes/types';

import { type AllotData } from './allotStore';
import { usePen } from './usePen';
import { syncCurrentWeek } from './weekPlan';

function usePenSessionState() {
  const pen = usePen();
  const [demo, setDemo] = useState<AllotData | null>(null);
  const [newPetId, setNewPetId] = useState<string | null>(null);
  const data =
    pen.state.status === 'ready'
      ? demo
        ? syncCurrentWeek(demo, pen.state.date)
        : pen.state.data
      : null;

  async function saveDisplayedPen(updated: AllotData) {
    if (demo) setDemo(syncCurrentWeek(updated, new Date()));
    else await pen.save(updated);
  }

  const [setupTheme, setSetupTheme] = useState<CompanionTheme>('pets');
  return {
    ...pen,
    data,
    demo,
    setDemo,
    newPetId,
    setNewPetId,
    saveDisplayedPen,
    setupTheme,
    setSetupTheme,
  };
}

const PenSessionContext = createContext<ReturnType<typeof usePenSessionState> | null>(null);

export function PenSessionProvider({ children }: { children: ReactNode }) {
  const session = usePenSessionState();
  const appearance =
    session.data?.settings.appearance ?? (session.state.status === 'setup' ? 'system' : undefined);
  const pack = themePacks[session.data?.settings.companionTheme ?? session.setupTheme];
  useLayoutEffect(() => {
    if (appearance) Uniwind.setTheme(appearance);
  }, [appearance]);
  return (
    <PenSessionContext.Provider value={session}>
      <ThemePackContext.Provider value={pack}>{children}</ThemePackContext.Provider>
    </PenSessionContext.Provider>
  );
}

export function usePenSession() {
  const session = use(PenSessionContext);
  if (!session) throw new Error('Pen session provider is missing.');
  return session;
}
