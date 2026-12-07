import { useEffect } from 'react';
import { Ellipse, G } from 'react-native-svg';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { Circle, Path, Svg } from '@/components/ui/primitives/Svg';
import type { Animal } from '@/lib/allotStore';
import type { Mood } from '@/lib/care';
import { penPaint as c } from '@/lib/penTheme';

type Expression = { sleeping: boolean; mood?: Mood };

function Face({ sleeping, mood }: Expression) {
  return (
    <G>
      <Ellipse cx={46} cy={62} rx={4.4} ry={2.5} fill={c.blush} opacity={0.78} />
      <Ellipse cx={74} cy={62} rx={4.4} ry={2.5} fill={c.blush} opacity={0.78} />
      {mood === 'happy' && !sleeping ? (
        <Path
          d="M47 56q4-5 8 0m10 0q4-5 8 0"
          stroke={c.ink}
          strokeWidth={2}
          strokeLinecap="round"
          fill="none"
        />
      ) : sleeping ? (
        <Path
          d="M47 57q4 4 8 0m10 0q4 4 8 0"
          stroke={c.ink}
          strokeWidth={2}
          strokeLinecap="round"
          fill="none"
        />
      ) : (
        <>
          <Ellipse cx={51} cy={55} rx={2.15} ry={2.65} fill={c.ink} />
          <Ellipse cx={69} cy={55} rx={2.15} ry={2.65} fill={c.ink} />
        </>
      )}
      <Path d="M57 61q3-2 6 0l-3 3z" fill={c.ink} />
      <Path
        d={
          !sleeping && mood === 'hungry' ? 'M60 64v1m-4 2q4 2 8 0' : 'M60 64v1q-2 4-5 1m5-1q2 4 5 1'
        }
        stroke={c.ink}
        strokeWidth={1.35}
        strokeLinecap="round"
        fill="none"
      />
    </G>
  );
}

function AnimalDrawing({ animal, sleeping, mood }: { animal: Animal } & Expression) {
  switch (animal) {
    case 'lion':
      return (
        <>
          <Path
            d="M78 83q22 6 23-9"
            stroke={c.outline}
            strokeWidth={4}
            fill="none"
            strokeLinecap="round"
          />
          <Path d="M96 73q1-7 7-7 6 5-2 10z" fill={c.lion} stroke={c.outline} strokeWidth={2} />
          <Ellipse
            cx={60}
            cy={83}
            rx={24}
            ry={16}
            fill={c.lionLight}
            stroke={c.outline}
            strokeWidth={2}
          />
          <Path
            d="M59 21q10-7 18 2 11-1 14 10 10 4 8 14 7 8 0 17 1 11-10 15-3 10-15 9-8 8-17 3-12 4-19-5-11-1-12-12-10-6-6-16-6-10 2-17-1-11 10-14 5-10 16-7 6-5 11 1Z"
            fill={c.lion}
            stroke={c.outline}
            strokeWidth={2.1}
          />
          <Circle cx={41} cy={43} r={9} fill={c.lionLight} stroke={c.outline} strokeWidth={1.8} />
          <Circle cx={79} cy={43} r={9} fill={c.lionLight} stroke={c.outline} strokeWidth={1.8} />
          <Ellipse
            cx={60}
            cy={58}
            rx={26}
            ry={22}
            fill={c.lionLight}
            stroke={c.outline}
            strokeWidth={1.8}
          />
          <Ellipse cx={60} cy={66} rx={13} ry={8} fill={c.cream} />
          <Path
            d="M57 40q-1-5 4-8m1 9q1-4 5-5"
            fill="none"
            stroke={c.outline}
            strokeWidth={1.5}
            strokeLinecap="round"
          />
          <Face sleeping={sleeping} mood={mood} />
          <Path
            d="M45 93q1-7 8-7t8 7m2 0q1-7 8-7t8 7"
            fill={c.lionLight}
            stroke={c.outline}
            strokeWidth={1.8}
            strokeLinecap="round"
          />
        </>
      );
    case 'fox':
      return (
        <>
          <Path
            d="M73 92q25 9 35-9 5-12-5-23 1 13-14 16-13 1-16 16Z"
            fill={c.fox}
            stroke={c.outline}
            strokeWidth={2}
          />
          <Path
            d="M103 60q9 9 6 20-6-2-11-8 6-4 5-12Z"
            fill={c.cream}
            stroke={c.outline}
            strokeWidth={1.4}
            strokeLinejoin="round"
          />
          <Ellipse
            cx={61}
            cy={81}
            rx={24}
            ry={17}
            fill={c.fox}
            stroke={c.outline}
            strokeWidth={2}
          />
          <Ellipse cx={61} cy={85} rx={14} ry={10} fill={c.cream} />
          <Path
            d="M35 48q-9-13-6-26 16 4 25 15h11q14-13 25-15 3 15-6 26l8 11-8 3 3 4q-7 11-27 13-22-3-28-13l3-4-7-4z"
            fill={c.fox}
            stroke={c.outline}
            strokeWidth={2.1}
            strokeLinejoin="round"
          />
          <Path
            d="M34 29q8 3 14 10l-9 6q-5-6-5-16Zm52 0q-9 3-14 10l9 6q5-6 5-16Z"
            fill={c.foxDeep}
          />
          <Path
            d="M34 60q16-10 26 2 10-12 26-2l-4 3 3 3q-9 10-25 11-17-1-26-11l4-3Z"
            fill={c.cream}
          />
          <Face sleeping={sleeping} mood={mood} />
          <Path
            d="M47 94q3-8 11-4m6 0q8-4 11 4"
            stroke={c.outline}
            strokeWidth={1.8}
            strokeLinecap="round"
            fill="none"
          />
        </>
      );
    case 'panda':
      return (
        <>
          <Ellipse
            cx={60}
            cy={81}
            rx={26}
            ry={17}
            fill={c.pandaLight}
            stroke={c.panda}
            strokeWidth={2}
          />
          <Ellipse cx={40} cy={86} rx={9} ry={7} fill={c.panda} transform="rotate(-25 40 86)" />
          <Ellipse cx={80} cy={86} rx={9} ry={7} fill={c.panda} transform="rotate(25 80 86)" />
          <Circle cx={38} cy={39} r={11} fill={c.panda} />
          <Circle cx={82} cy={39} r={11} fill={c.panda} />
          <Ellipse
            cx={60}
            cy={55}
            rx={30}
            ry={24}
            fill={c.pandaLight}
            stroke={c.panda}
            strokeWidth={2}
          />
          <Ellipse cx={49} cy={55} rx={7} ry={10} transform="rotate(25 49 55)" fill={c.panda} />
          <Ellipse cx={71} cy={55} rx={7} ry={10} transform="rotate(-25 71 55)" fill={c.panda} />
          <Circle cx={51} cy={54} r={1.8} fill={c.pandaLight} />
          <Circle cx={69} cy={54} r={1.8} fill={c.pandaLight} />
          <Face sleeping={sleeping} mood={mood} />
          <Circle cx={51.5} cy={54} r={1} fill={c.pandaLight} />
          <Circle cx={69.5} cy={54} r={1} fill={c.pandaLight} />
          <Ellipse cx={51} cy={94} rx={8} ry={5} fill={c.panda} />
          <Ellipse cx={69} cy={94} rx={8} ry={5} fill={c.panda} />
        </>
      );
    case 'sloth':
      return (
        <>
          <Ellipse
            cx={60}
            cy={77}
            rx={34}
            ry={20}
            fill={c.sloth}
            stroke={c.outline}
            strokeWidth={2}
          />
          <Ellipse
            cx={60}
            cy={56}
            rx={29}
            ry={24}
            fill={c.sloth}
            stroke={c.outline}
            strokeWidth={2}
          />
          <Ellipse cx={60} cy={58} rx={24} ry={18} fill={c.cream} />
          <Ellipse cx={48} cy={55} rx={8} ry={5} fill={c.sloth} transform="rotate(-28 48 55)" />
          <Ellipse cx={72} cy={55} rx={8} ry={5} fill={c.sloth} transform="rotate(28 72 55)" />
          <Face sleeping={sleeping} mood={mood} />
          <Path
            d="M30 79q16 12 28 4m32-4Q74 91 62 83"
            fill="none"
            stroke={c.slothDeep}
            strokeWidth={2}
            strokeLinecap="round"
          />
        </>
      );
    case 'owl':
      return (
        <>
          <Path
            d="M34 48l-2-19 18 9q10-4 20 0l18-9-2 19q7 10 7 24 0 25-33 25T27 72q0-14 7-24Z"
            fill={c.owl}
            stroke={c.owlDeep}
            strokeWidth={2}
          />
          <Ellipse cx={26} cy={72} rx={7} ry={15} fill={c.owlDeep} transform="rotate(18 26 72)" />
          <Ellipse cx={94} cy={72} rx={7} ry={15} fill={c.owlDeep} transform="rotate(-18 94 72)" />
          <Circle cx={49} cy={55} r={14} fill={c.cream} />
          <Circle cx={71} cy={55} r={14} fill={c.cream} />
          <Face sleeping={sleeping} mood={mood} />
          <Path
            d="M55 77l5 4 5-4m-10 9 5 4 5-4"
            stroke={c.owlDeep}
            strokeWidth={1.7}
            fill="none"
            strokeLinecap="round"
          />
        </>
      );
  }
  return null;
}

export function PetIllustration({
  animal,
  size,
  sleeping = false,
  delay = 0,
  mood,
}: {
  animal: Animal;
  size: number;
  sleeping?: boolean;
  delay?: number;
  mood?: Mood;
}) {
  const breath = useSharedValue(0);
  const reducedMotion = useReducedMotion();
  useEffect(() => {
    if (!sleeping && !reducedMotion) {
      breath.value = withDelay(
        delay,
        withRepeat(withTiming(1, { duration: 1840, easing: Easing.inOut(Easing.sin) }), -1, true),
      );
    }
    return () => cancelAnimation(breath);
  }, [breath, delay, reducedMotion, sleeping]);
  const pose = useAnimatedStyle(() => ({
    transform: [{ translateY: breath.value * -2 }, { scale: 1 + breath.value * 0.035 }],
  }));
  return (
    <Animated.View style={pose} accessible={false}>
      <Svg width={size} height={size * (108 / 120)} viewBox="0 0 120 108">
        <Ellipse cx={60} cy={98} rx={32} ry={5} fill={c.outline} opacity={0.11} />
        {!sleeping && (
          <G fill={c.outline} opacity={0.34}>
            <Path d="M18 49l1.7 3.4 3.3 1.5-3.3 1.5L18 59l-1.5-3.6-3.5-1.5 3.5-1.5zm82-16 1 2.2 2.2 1-2.2 1-1 2.2-1-2.2-2.2-1 2.2-1Z" />
            <Circle cx={24} cy={78} r={1.7} />
          </G>
        )}
        <AnimalDrawing animal={animal} sleeping={sleeping} mood={mood} />
      </Svg>
    </Animated.View>
  );
}
