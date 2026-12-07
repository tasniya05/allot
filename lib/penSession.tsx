import { createContext, use, useState, type ReactNode } from 'react';

import { type AllotData } from './allotStore';
import { usePen } from './usePen';

function usePenSessionState() {
  const pen = usePen();
  const [demo, setDemo] = useState<AllotData | null>(null);
  const [newPetId, setNewPetId] = useState<string | null>(null);
  const data = pen.state.status === 'ready' ? (demo ?? pen.state.data) : null;

  async function saveDisplayedPen(updated: AllotData) {
    if (demo) setDemo(updated);
    else await pen.save(updated);
  }

  return { ...pen, data, demo, setDemo, newPetId, setNewPetId, saveDisplayedPen };
}

const PenSessionContext = createContext<ReturnType<typeof usePenSessionState> | null>(null);

export function PenSessionProvider({ children }: { children: ReactNode }) {
  const session = usePenSessionState();
  return <PenSessionContext.Provider value={session}>{children}</PenSessionContext.Provider>;
}

export function usePenSession() {
  const session = use(PenSessionContext);
  if (!session) throw new Error('Pen session provider is missing.');
  return session;
}
