import { useEffect, useRef, useState } from 'react';

import type { Pet } from './allotStore';
import { pettingSpeech, pickSpeech, plantDormantSpeech, plantSpeech } from './petSpeech';
import { useThemePack } from './themes/useThemePack';

export function usePettingSpeech() {
  const { id } = useThemePack();
  const [bubble, setBubble] = useState<{ petId: string; line: string } | null>(null);
  const timeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timeout.current), []);

  function showPettingSpeech(pet: Pick<Pet, 'id' | 'animal' | 'status'>) {
    const lines =
      id !== 'plants'
        ? pettingSpeech[pet.animal]
        : pet.status === 'hibernating'
          ? plantDormantSpeech
          : plantSpeech[pet.animal];
    const line = pickSpeech(lines);
    clearTimeout(timeout.current);
    setBubble({ petId: pet.id, line });
    timeout.current = setTimeout(() => setBubble(null), 2300);
  }

  return { bubble, showPettingSpeech };
}
