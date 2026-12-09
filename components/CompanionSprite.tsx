import { PressableFeedback } from 'heroui-native';
import { Flower, Flower2, Leaf, Pause, Sprout, TreeDeciduous } from 'lucide-react-native';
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
import type { PetsSprite } from './PetSprite';
import { usePenPaint } from '@/lib/penTheme';
import { suggestIcon, type CompanionIcon } from '@/lib/themes/minimal';
import type { CompanionTheme } from '@/lib/themes/types';

const plantArt = { lion: Flower2, fox: Flower, panda: Leaf, sloth: TreeDeciduous, owl: Sprout };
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

function PlantArt({ animal, mood = 'happy', sleeping, size }: CompanionSpriteProps) {
  const paint = usePenPaint();
  const Plant = plantArt[animal];
  const color = sleeping ? paint.sleeping : paint[animal];
  return (
    <View
      className="items-center justify-center"
      style={{ opacity: mood === 'hungry' && !sleeping ? 0.7 : 1 }}
    >
      <Plant
        size={size * 0.52}
        strokeWidth={1.8}
        color={color}
        style={{ transform: [{ rotate: mood === 'okay' && !sleeping ? '-12deg' : '0deg' }] }}
      />
      <View
        style={{
          width: size * 0.32,
          height: size * 0.19,
          borderRadius: size * 0.055,
          backgroundColor: color,
        }}
      />
    </View>
  );
}

export function QuietCompanionSprite({
  theme,
  ...props
}: CompanionSpriteProps & { theme: Exclude<CompanionTheme, 'pets'> }) {
  return <QuietSprite {...props} Art={theme === 'plants' ? PlantArt : MinimalArt} />;
}

function QuietSprite({ Art, ...props }: CompanionSpriteProps & { Art: typeof MinimalArt }) {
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
      <Art {...props} />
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
