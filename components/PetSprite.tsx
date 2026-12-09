import * as Haptics from 'expo-haptics';
import { PressableFeedback, Typography } from 'heroui-native';
import { Cookie, Heart, Sparkles } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Animated as NativeAnimated, Platform, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { PetIllustration } from '@/components/PetIllustration';
import { PixelPetArt } from '@/components/PixelPetArt';
import type { Animal } from '@/lib/allotStore';
import type { Mood } from '@/lib/care';
import { penPaint } from '@/lib/penTheme';
import { petSprites } from '@/lib/sprites';

import { QuietCompanionSprite, type CompanionSpriteProps } from './CompanionSprite';
import { useThemePack } from '@/lib/themes/useThemePack';
import type { CompanionTheme } from '@/lib/themes/types';

export function CompanionSprite({
  theme,
  ...props
}: CompanionSpriteProps & { theme?: CompanionTheme }) {
  const active = useThemePack();
  const id = theme ?? active.id;
  return id === 'pets' ? <PetsSprite {...props} /> : <QuietCompanionSprite {...props} theme={id} />;
}
export const PetSprite = CompanionSprite;

export type PetReaction = { kind: 'feed' | 'wake' | 'task' };

type Petting = { id: string; name: string; onPet?: () => void };

export function PetsSprite({
  animal,
  mood,
  sleeping = false,
  size,
  delay = 0,
  reaction,
  petting,
}: {
  animal: Animal;
  mood?: Mood;
  sleeping?: boolean;
  size: number;
  delay?: number;
  reaction?: PetReaction | null;
  petting?: Petting;
}) {
  const reduced = useReducedMotion();
  const breath = useSharedValue(0);
  const lift = useSharedValue(0);
  const stretch = useSharedValue(1);
  const opacity = useSharedValue(1);
  const treatY = useSharedValue(0);
  const treatOpacity = useSharedValue(0);
  const petProgress = useSharedValue(1);
  const [fade] = useState(() => new NativeAnimated.Value(0));

  useEffect(() => {
    breath.set(0);
    if (!sleeping && !reduced) {
      breath.set(
        withDelay(
          delay,
          withRepeat(withTiming(1, { duration: 1840, easing: Easing.inOut(Easing.sin) }), -1, true),
        ),
      );
    }
    return () => cancelAnimation(breath);
  }, [breath, delay, reduced, sleeping]);

  const idle = useAnimatedStyle(() => ({
    transform: [{ translateY: breath.get() * -2 }, { scale: 1 + breath.get() * 0.035 }],
  }));
  const reactionPose = useAnimatedStyle(() => ({
    opacity: opacity.get(),
    transform: [{ translateY: lift.get() }, { scaleY: stretch.get() }],
  }));
  const pettingPose = useAnimatedStyle(() => {
    const p = petProgress.get();
    return {
      transform: [
        {
          rotate: sleeping
            ? `${interpolate(p, [0, 0.11, 0.22, 0.34, 1], [0, -5, 4, 0, 0])}deg`
            : '0deg',
        },
        { translateY: sleeping ? 0 : interpolate(p, [0, 0.1, 0.26, 0.46, 1], [0, 2, -7, 0, 0]) },
        { scaleX: sleeping ? 1 : interpolate(p, [0, 0.1, 0.26, 0.46, 1], [1, 1.08, 0.98, 1, 1]) },
        { scaleY: sleeping ? 1 : interpolate(p, [0, 0.1, 0.26, 0.46, 1], [1, 0.9, 1.05, 1, 1]) },
      ],
    };
  });
  const puff = useAnimatedStyle(() => ({
    opacity: interpolate(petProgress.get(), [0, 0.11, 0.32, 1], [0, 1, 1, 0]),
    transform: [{ translateY: petProgress.get() * -31 }],
  }));
  const treat = useAnimatedStyle(() => ({
    opacity: treatOpacity.get(),
    transform: [{ translateY: treatY.get() }],
  }));

  useEffect(() => {
    if (!reaction) return;
    if (reaction.kind === 'task') {
      treatY.set(0);
      treatOpacity.set(
        withSequence(
          withTiming(1, { duration: 100 }),
          withDelay(200, withTiming(0, { duration: 160 })),
        ),
      );
      if (!reduced) {
        treatY.set(withTiming(-12, { duration: 460, easing: Easing.out(Easing.quad) }));
        lift.set(
          withSequence(
            withTiming(-12, { duration: 145, easing: Easing.out(Easing.quad) }),
            withTiming(0, { duration: 200, easing: Easing.inOut(Easing.quad) }),
          ),
        );
      }
    } else if (reduced) {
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

  function pet() {
    if (!petting) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (!sleeping) petting.onPet?.();
    if (reduced) {
      const useNativeDriver = Platform.OS !== 'web';
      fade.stopAnimation();
      fade.setValue(0);
      NativeAnimated.sequence([
        NativeAnimated.timing(fade, { toValue: 1, duration: 90, useNativeDriver }),
        NativeAnimated.timing(fade, { toValue: 0, duration: 410, useNativeDriver }),
      ]).start();
    } else {
      cancelAnimation(petProgress);
      petProgress.set(0);
      petProgress.set(withTiming(1, { duration: 680, easing: Easing.linear }));
    }
  }

  const spriteSource = petSprites[`${animal}-${sleeping ? 'sleeping' : (mood ?? 'happy')}`];
  const illustration = (
    <PetIllustration animal={animal} mood={mood} sleeping={sleeping} size={size} />
  );
  const art = (
    <Animated.View style={reactionPose}>
      <Animated.View style={pettingPose}>
        <Animated.View
          style={[
            { width: size, height: size * 0.9, alignItems: 'center', justifyContent: 'center' },
            idle,
          ]}
        >
          {spriteSource === undefined ? (
            illustration
          ) : (
            <PixelPetArt
              key={spriteSource}
              source={spriteSource}
              size={size}
              fallback={illustration}
            />
          )}
        </Animated.View>
      </Animated.View>
    </Animated.View>
  );
  const particles = sleeping ? (
    <Typography className="text-pen-sleep-ink text-xs font-bold">Zzz</Typography>
  ) : (
    <>
      <Heart
        size={13}
        strokeWidth={1.8}
        color={penPaint.doodle}
        fill={penPaint.blush}
        style={{ marginTop: 8 }}
      />
      <Heart size={17} strokeWidth={1.8} color={penPaint.doodle} fill={penPaint.blush} />
      <Heart
        size={11}
        strokeWidth={1.8}
        color={penPaint.doodle}
        fill={penPaint.blush}
        style={{ marginTop: 11 }}
      />
    </>
  );
  return (
    <View className="items-center justify-center">
      {petting ? (
        <PressableFeedback
          animation={false}
          testID={`pet-${petting.id}`}
          accessibilityRole="button"
          accessibilityLabel={`Pet ${petting.name}`}
          onPress={pet}
        >
          {art}
        </PressableFeedback>
      ) : (
        art
      )}
      {reaction?.kind === 'feed' && (
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 21 }, treat]}>
          <Cookie size={23} strokeWidth={1.8} color={penPaint.outline} fill={penPaint.lionLight} />
        </Animated.View>
      )}
      {reaction?.kind === 'task' && (
        <Animated.View
          pointerEvents="none"
          style={[{ position: 'absolute', top: 16, right: 12 }, treat]}
        >
          <Sparkles size={22} strokeWidth={1.8} color={penPaint.crown} fill={penPaint.lionLight} />
        </Animated.View>
      )}
      {petting && (
        <View
          pointerEvents="none"
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
          style={{ position: 'absolute', top: size * 0.21 }}
        >
          {reduced ? (
            <NativeAnimated.View style={{ flexDirection: 'row', gap: 5, opacity: fade }}>
              {particles}
            </NativeAnimated.View>
          ) : (
            <Animated.View style={[{ flexDirection: 'row', gap: 5 }, puff]}>
              {particles}
            </Animated.View>
          )}
        </View>
      )}
    </View>
  );
}
