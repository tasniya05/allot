import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'react-native-reanimated';

export function animateShare(onProgress: (progress: number) => void) {
  let start: number | undefined;
  let frame = requestAnimationFrame(function tick(now) {
    start ??= now;
    const elapsed = Math.min(1, (now - start) / 650);
    onProgress(1 - (1 - elapsed) ** 3);
    if (elapsed < 1) frame = requestAnimationFrame(tick);
  });
  return () => cancelAnimationFrame(frame);
}

export function useAnimatedShare(target: number) {
  const reducedMotion = useReducedMotion();
  const current = useRef(target);
  const [shown, setShown] = useState(target);
  useEffect(() => {
    const from = current.current;
    if (reducedMotion || from === target) return undefined;
    return animateShare((progress) => {
      const next = progress === 1 ? target : from + (target - from) * progress;
      current.current = next;
      setShown(next);
    });
  }, [reducedMotion, target]);
  return reducedMotion ? target : shown;
}
