import { Button, Typography } from 'heroui-native';
import { Sparkles } from 'lucide-react-native';
import { CompanionLeadIcon } from './CompanionMarks';
import { useThemePack } from '@/lib/themes/useThemePack';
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

import { PetSprite } from '@/components/PetSprite';
import type { Pet } from '@/lib/allotStore';
import { getLeads } from '@/lib/care';
import { usePenPaint } from '@/lib/penTheme';

export function CheckInCelebration({ pets, onDone }: { pets: Pet[]; onDone: () => void }) {
  const penPaint = usePenPaint();
  const { hasSpeech } = useThemePack();
  const leads = getLeads(pets);
  const hasLead = leads.length > 0;
  const awake = pets.filter((pet) => pet.status === 'active');
  const reduced = useReducedMotion();
  const lift = useSharedValue(reduced || !hasLead || !hasSpeech ? 0 : -23);
  const opacity = useSharedValue(reduced || hasLead ? 0 : 1);
  const sparkle = useSharedValue(0);
  const artStyle = useAnimatedStyle(() => ({
    opacity: opacity.get(),
    transform: [{ translateY: lift.get() }],
  }));
  const sparkleStyle = useAnimatedStyle(() => ({ opacity: sparkle.get() }));

  useEffect(() => {
    if (reduced || !hasSpeech) {
      opacity.set(withTiming(1, { duration: 180 }));
    } else if (hasLead) {
      opacity.set(withTiming(1, { duration: 150 }));
      lift.set(withTiming(0, { duration: 330, easing: Easing.out(Easing.cubic) }));
      sparkle.set(
        withDelay(
          290,
          withSequence(withTiming(1, { duration: 120 }), withTiming(0, { duration: 370 })),
        ),
      );
    } else {
      lift.set(
        withSequence(
          withTiming(-12, { duration: 165, easing: Easing.out(Easing.quad) }),
          withTiming(0, { duration: 220, easing: Easing.inOut(Easing.quad) }),
        ),
      );
    }
  }, [hasSpeech, hasLead, lift, opacity, reduced, sparkle]);

  return (
    <View className="flex-1 justify-center gap-6">
      <View
        aria-hidden
        className="bg-pen-honey min-h-40 items-center justify-center rounded-[26px] px-2 py-6"
      >
        {hasLead ? (
          <View className="flex-row flex-wrap justify-center">
            {leads.map((pet) => (
              <View key={pet.id} className="items-center">
                <Animated.View style={artStyle}>
                  <CompanionLeadIcon size={32} strokeWidth={1.8} color={penPaint.crown} />
                </Animated.View>
                <PetSprite
                  animal={pet.animal}
                  identity={pet}
                  size={leads.length === 1 ? 106 : 64}
                />
              </View>
            ))}
            <Animated.View className="absolute top-3 left-3" style={sparkleStyle}>
              <Sparkles size={24} strokeWidth={1.8} color={penPaint.crown} />
            </Animated.View>
          </View>
        ) : (
          <Animated.View className="flex-row flex-wrap justify-center" style={artStyle}>
            {awake.length ? (
              awake.map((pet) => (
                <PetSprite key={pet.id} animal={pet.animal} identity={pet} size={45} />
              ))
            ) : (
              <Sparkles size={32} strokeWidth={1.8} color={penPaint.crown} />
            )}
          </Animated.View>
        )}
      </View>
      <Typography.Heading
        accessibilityRole="header"
        accessibilityLiveRegion="polite"
        className="text-center text-[30px] leading-9 font-extrabold"
      >
        Plan set. Have a good week.
      </Typography.Heading>
      <Button size="lg" onPress={onDone} testID="check-in-done">
        <Button.Label>Back to Home</Button.Label>
      </Button>
    </View>
  );
}
