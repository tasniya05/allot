import { Cookie } from 'lucide-react-native';
import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { PetIllustration } from '@/components/PetIllustration';
import type { Animal } from '@/lib/allotStore';
import type { Mood } from '@/lib/care';
import { penPaint } from '@/lib/penTheme';

export type PetReaction = { kind: 'feed' | 'wake' };

export function PetSprite({
  animal,
  mood,
  sleeping,
  reaction,
}: {
  animal: Animal;
  mood: Mood;
  sleeping: boolean;
  reaction: PetReaction | null;
}) {
  const reduced = useReducedMotion();
  const lift = useSharedValue(0);
  const stretch = useSharedValue(1);
  const opacity = useSharedValue(1);
  const treatY = useSharedValue(0);
  const treatOpacity = useSharedValue(0);
  const pose = useAnimatedStyle(() => ({
    opacity: opacity.get(),
    transform: [{ translateY: lift.get() }, { scaleY: stretch.get() }],
  }));
  const treat = useAnimatedStyle(() => ({
    opacity: treatOpacity.get(),
    transform: [{ translateY: treatY.get() }],
  }));

  useEffect(() => {
    if (!reaction) return;
    if (reduced) {
      opacity.set(0.75);
      opacity.set(withTiming(1, { duration: 180 }));
    } else if (reaction.kind === 'wake') {
      stretch.set(
        withSequence(
          withTiming(0.9, { duration: 100 }),
          withTiming(1.12, { duration: 210 }),
          withTiming(1, { duration: 230 }),
        ),
      );
    } else {
      treatY.set(-22);
      treatY.set(withTiming(54, { duration: 300, easing: Easing.in(Easing.quad) }));
      treatOpacity.set(
        withSequence(
          withTiming(1, { duration: 90 }),
          withDelay(135, withTiming(0, { duration: 85 })),
        ),
      );
      lift.set(
        withDelay(
          220,
          withSequence(
            withTiming(-13, { duration: 140, easing: Easing.out(Easing.quad) }),
            withTiming(0, { duration: 190 }),
          ),
        ),
      );
    }
  }, [lift, opacity, reaction, reduced, stretch, treatOpacity, treatY]);

  return (
    <View className="items-center justify-center" accessible={false}>
      <Animated.View style={pose}>
        <PetIllustration animal={animal} mood={mood} sleeping={sleeping} size={164} />
      </Animated.View>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 21 }, treat]}>
        <Cookie size={23} strokeWidth={1.8} color={penPaint.outline} fill={penPaint.lionLight} />
      </Animated.View>
    </View>
  );
}
