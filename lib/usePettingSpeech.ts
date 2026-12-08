import { useEffect, useRef, useState } from 'react';

import type { Pet } from './allotStore';
import { pettingSpeech } from './petSpeech';

export function usePettingSpeech() {
  const [bubble, setBubble] = useState<{ petId: string; line: string } | null>(null);
  const timeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timeout.current), []);

  function showPettingSpeech(pet: Pick<Pet, 'id' | 'animal'>) {
    const lines = pettingSpeech[pet.animal];
    const line = lines[Math.floor(Math.random() * lines.length)];
    clearTimeout(timeout.current);
    setBubble({ petId: pet.id, line });
    timeout.current = setTimeout(() => setBubble(null), 2300);
  }

  return { bubble, showPettingSpeech };
}
