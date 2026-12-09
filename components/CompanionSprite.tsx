import { PressableFeedback } from 'heroui-native';
import { useEffect, type ComponentProps } from 'react';
import { View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { iconArt } from './CompanionIcons';
import { PlantSprite } from './PlantSprite';
import type { PetsSprite } from './PetSprite';
import { usePenPaint } from '@/lib/penTheme';
import { suggestIcon, type CompanionIcon } from '@/lib/themes/minimal';
import type { CompanionTheme } from '@/lib/themes/types';

export type CompanionSpriteProps = ComponentProps<typeof PetsSprite> & {
  identity?: { name: string; lifeArea?: string; icon?: CompanionIcon };
};

function MinimalArt({ animal, sleeping, size, identity }: CompanionSpriteProps) {
  const paint = usePenPaint();
  const Icon = iconArt[identity?.icon ?? suggestIcon('', identity?.lifeArea ?? '')];
  const edge = size * 0.76;
  return (
    <View
      style={{
        width: edge,
        height: edge,
        borderRadius: edge / 2,
        borderWidth: edge < 45 ? 1 : 1.5,
        borderColor: sleeping ? paint.paused : paint[animal],
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icon size={edge * 0.47} strokeWidth={1.8} color={sleeping ? paint.paused : paint.ink} />
    </View>
  );
}

export function QuietCompanionSprite({
  theme,
  ...props
}: CompanionSpriteProps & { theme: Exclude<CompanionTheme, 'pets'> }) {
  return theme === 'plants' ? <PlantSprite {...props} /> : <QuietSprite {...props} />;
}

function QuietSprite(props: CompanionSpriteProps) {
  const scale = useSharedValue(1);
  const reduced = useReducedMotion();
  const { reaction, petting, size } = props;
  const motion = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  useEffect(() => {
    if (reaction && !reduced)
      scale.set(
        withSequence(withTiming(1.045, { duration: 115 }), withTiming(1, { duration: 155 })),
      );
  }, [reaction, reduced, scale]);
  const art = (
    <Animated.View
      style={[
        { width: size, height: size * 0.9, alignItems: 'center', justifyContent: 'center' },
        motion,
      ]}
    >
      <MinimalArt {...props} />
    </Animated.View>
  );
  if (!petting || reduced) return art;
  return (
    <PressableFeedback
      accessibilityLabel={`Interact with ${petting.name}`}
      onPress={() => {
        scale.set(
          withSequence(withTiming(1.045, { duration: 115 }), withTiming(1, { duration: 155 })),
        );
      }}
    >
      {art}
    </PressableFeedback>
  );
}
