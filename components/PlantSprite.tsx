import { PressableFeedback } from 'heroui-native';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { PlantCanopy, PlantPot, type PlantPose } from './PlantIllustration';
import type { CompanionSpriteProps } from './CompanionSprite';
import { Path, Svg } from './ui/primitives/Svg';
import { plantPaint as c } from '@/lib/penTheme';

export function PlantSprite({
  animal,
  mood = 'happy',
  sleeping,
  size,
  delay = 0,
  reaction,
  petting,
}: CompanionSpriteProps) {
  const reduced = useReducedMotion();
  const sway = useSharedValue(0);
  const tap = useSharedValue(1);
  const tending = useSharedValue(1);
  const pose: PlantPose = sleeping ? 'dormant' : mood;

  useEffect(() => {
    if (sleeping || reduced) return undefined;
    sway.set(-1);
    sway.set(
      withDelay(
        delay,
        withRepeat(withTiming(1, { duration: 2350, easing: Easing.inOut(Easing.sin) }), -1, true),
      ),
    );
    return () => cancelAnimation(sway);
  }, [delay, reduced, sleeping, sway]);

  useEffect(() => {
    if (!reaction || sleeping) return undefined;
    tending.set(0);
    tending.set(withTiming(1, { duration: 680, easing: Easing.linear }));
    return () => cancelAnimation(tending);
  }, [reaction, sleeping, tending]);

  const canopy = useAnimatedStyle(() => {
    if (reduced)
      return { opacity: interpolate(tending.get(), [0, 0.22, 0.55, 1], [1, 0.78, 1, 1]) };
    const rustle = interpolate(tap.get(), [0, 0.12, 0.25, 0.38, 0.52, 1], [0, 7, -5, 2, 0, 0]);
    const perk = interpolate(tending.get(), [0, 0.42, 0.5, 0.7, 1], [1, 1, 0.95, 1.13, 1]);
    return {
      transform: [{ rotate: `${(sleeping ? 0 : sway.get() * 2.2) + rustle}deg` }, { scaleY: perk }],
    };
  });
  const drift = useAnimatedStyle(() => {
    const progress = tap.get();
    return {
      opacity: interpolate(progress, [0, 0.13, 0.43, 1], [0, 1, 1, 0]),
      transform: [
        { translateX: size * progress * 0.19 },
        { translateY: size * interpolate(progress, [0, 0.4, 1], [0, -0.08, 0.11]) },
        { rotate: `${progress * 100}deg` },
      ],
    };
  });
  const pat = useAnimatedStyle(() => {
    const progress = tending.get();
    return {
      opacity: interpolate(progress, [0, 0.13, 0.47, 0.77], [0, 1, 1, 0], 'clamp'),
      transform: [
        {
          translateY:
            size *
            interpolate(
              progress,
              [0, 0.22, 0.35, 0.5, 0.68],
              [-0.18, -0.08, -0.12, 0, -0.06],
              'clamp',
            ),
        },
        { rotate: `${interpolate(progress, [0, 0.22, 0.5, 1], [10, -10, -22, 0])}deg` },
      ],
    };
  });

  const art = (
    <View pointerEvents="none" style={{ width: size, height: size * 0.9 }}>
      <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: '50% 75%' }, canopy]}>
        <PlantCanopy animal={animal} pose={pose} size={size} />
      </Animated.View>
      <View style={{ zIndex: 1 }}>
        <PlantPot animal={animal} pose={pose} size={size} />
      </View>
      {petting && !reduced && (
        <Animated.View
          style={[{ position: 'absolute', zIndex: 2, left: size * 0.65, top: size * 0.25 }, drift]}
        >
          <Svg width={size * 0.15} height={size * 0.15} viewBox="0 0 20 20">
            <Path
              d="M3 16Q1 7 17 3Q17 17 3 16Z"
              fill={c.lime}
              stroke={c.outline}
              strokeWidth={1.6}
            />
            <Path d="M3 16L12 9" stroke={c.outline} strokeWidth={1.4} strokeLinecap="round" />
          </Svg>
        </Animated.View>
      )}
      {reaction && !reduced && reaction.kind !== 'wake' && (
        <Animated.View
          style={[{ position: 'absolute', zIndex: 2, left: size * 0.68, top: size * 0.43 }, pat]}
        >
          <Svg width={size * 0.24} height={size * 0.24} viewBox="0 0 28 28">
            <Path d="M12 17l7-9 2 2-7 9Z" fill={c.moon} stroke={c.outline} strokeWidth={1.3} />
            <Path
              d="M18 8l5-6q2-2 4 1 1 1-1 3l-5 5Z"
              fill={c.terracotta}
              stroke={c.outline}
              strokeWidth={1.3}
              strokeLinejoin="round"
            />
            <Path
              d="M11 14l6 5q-4 8-13 7-1-8 7-12Z"
              fill={c.celadon}
              stroke={c.outline}
              strokeWidth={1.5}
              strokeLinejoin="round"
            />
          </Svg>
        </Animated.View>
      )}
    </View>
  );

  if (!petting) return art;
  return (
    <PressableFeedback
      animation={false}
      accessibilityRole="button"
      accessibilityLabel={`Touch ${petting.name}`}
      testID={`pet-${petting.id}`}
      onPress={() => {
        petting.onPet?.();
        if (!reduced) {
          tap.set(0);
          tap.set(withTiming(1, { duration: 650, easing: Easing.linear }));
        }
      }}
    >
      {art}
    </PressableFeedback>
  );
}
