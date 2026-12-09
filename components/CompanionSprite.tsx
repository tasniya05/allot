import { PressableFeedback } from 'heroui-native';
import { Pause } from 'lucide-react-native';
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

function MinimalArt({ animal, mood = 'happy', sleeping, size, identity }: CompanionSpriteProps) {
  const paint = usePenPaint();
  const Icon =
    iconArt[identity?.icon ?? suggestIcon(identity?.name ?? '', identity?.lifeArea ?? '')];
  const edge = size * 0.76;
  const glyph = edge * 0.47;
  const color = sleeping ? paint.paused : paint[animal];
  const glyphTop = (edge - glyph) / 2 - 2;
  return (
    <View
      style={{
        width: edge,
        height: edge,
        borderRadius: edge * 0.24,
        borderWidth: 2,
        borderColor: color,
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: mood === 'happy' || sleeping ? color : 'transparent',
      }}
    >
      <Icon
        size={glyph}
        strokeWidth={1.8}
        color={sleeping ? paint.pausedInk : mood === 'happy' ? paint.tileInk : paint.ink}
      />
      {!sleeping && mood === 'okay' && (
        <View
          style={{
            position: 'absolute',
            top: edge / 2 - 2,
            left: 0,
            right: 0,
            bottom: 0,
            alignItems: 'center',
            overflow: 'hidden',
            backgroundColor: color,
          }}
        >
          <View style={{ position: 'absolute', top: glyphTop - (edge / 2 - 2) }}>
            <Icon size={glyph} strokeWidth={1.8} color={paint.tileInk} />
          </View>
        </View>
      )}
      {sleeping && (
        <View className="bg-pen-paper absolute right-0.5 bottom-0.5 rounded-full p-0.5">
          <Pause size={Math.max(8, edge * 0.2)} color={paint.ink} strokeWidth={2} />
        </View>
      )}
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
