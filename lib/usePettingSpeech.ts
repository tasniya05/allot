import { useEffect, useRef, useState } from 'react';

export function usePettingSpeech() {
  const [speakingPetId, setSpeakingPetId] = useState<string | null>(null);
  const timeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timeout.current), []);

  function showPettingSpeech(petId: string) {
    clearTimeout(timeout.current);
    setSpeakingPetId(petId);
    timeout.current = setTimeout(() => setSpeakingPetId(null), 2300);
  }

  return { speakingPetId, showPettingSpeech };
}
