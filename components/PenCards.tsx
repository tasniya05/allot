import { Card, PressableFeedback, Typography } from 'heroui-native';
import { Crown, Moon } from 'lucide-react-native';
import { View, useWindowDimensions } from 'react-native';

import { PetSpeechBubble } from '@/components/PetSpeechBubble';
import { PetSprite } from '@/components/PetSprite';
import { Circle, Path, Svg } from '@/components/ui/primitives/Svg';
import type { Animal, Pet } from '@/lib/allotStore';
import { formatMinutes, type Mood } from '@/lib/care';
import { penPaint } from '@/lib/penTheme';

export const moodStyles = {
  happy: { label: 'Happy', shell: 'bg-pen-happy', text: 'text-pen-happy-ink' },
  okay: { label: 'Okay', shell: 'bg-pen-okay', text: 'text-pen-okay-ink' },
  hungry: { label: 'Hungry', shell: 'bg-pen-hungry', text: 'text-pen-hungry-ink' },
} satisfies Record<Mood, { label: string; shell: string; text: string }>;

export const animalStyles = {
  lion: { tile: 'bg-pen-honey', fill: 'bg-pen-honey-fill' },
  fox: { tile: 'bg-pen-peach', fill: 'bg-pen-fox-fill' },
  panda: { tile: 'bg-pen-lilac', fill: 'bg-pen-panda-fill' },
  sloth: { tile: 'bg-pen-honey', fill: 'bg-pen-honey-fill' },
  owl: { tile: 'bg-pen-lilac', fill: 'bg-pen-panda-fill' },
} satisfies Record<Animal, { tile: string; fill: string }>;

function CareStamp({ size }: { size: number }) {
  return (
    <Svg width={size} height={size * (104 / 112)} viewBox="0 0 112 104">
      <Path
        d="M91 42c10 11 7 34-14 47-19 12-46 5-58-9-13-15-10-37 0-48 11-12 24-14 32-14"
        stroke={penPaint.doodle}
        strokeWidth={1.45}
        strokeDasharray="2.4 5"
        strokeLinecap="round"
        fill="none"
        opacity={0.6}
      />
      <Path
        d="M56 75c-8-5-23-15-25-26-2-9 4-16 12-16 6 0 11 4 13 9 3-5 7-9 13-9 9 0 15 7 13 16-2 11-18 21-26 26Z"
        fill={penPaint.doodle}
        opacity={0.16}
      />
      <Path
        d="M55 71c-8-5-23-15-25-26-2-9 4-16 12-16 6 0 11 4 13 9 3-5 7-9 13-9 9 0 15 7 13 16-2 11-18 21-26 26Z"
        stroke={penPaint.doodle}
        strokeWidth={2.2}
        strokeLinejoin="round"
        fill="none"
      />
      <Path
        d="M38 41q0-5 6-6M88 16q0 8 8 9-8 0-8 8 0-8-8-8 8-1 8-9ZM22 71q0 6 6 6-6 1-6 7-1-6-7-7 6 0 7-6Z"
        stroke={penPaint.doodle}
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <Circle cx={64} cy={14} r={2} fill={penPaint.doodle} opacity={0.65} />
      <Circle cx={94} cy={72} r={2} fill={penPaint.doodle} opacity={0.65} />
    </Svg>
  );
}

export function WeeklyCare({ remaining, weeklyHours }: { remaining: number; weeklyHours: number }) {
  const { width, fontScale } = useWindowDimensions();
  const compact = width < 365;
  return (
    <Card
      variant="transparent"
      className="bg-pen-rose flex-row items-start gap-1 rounded-[26px] py-5 pr-2 pl-5"
      style={{ minHeight: 161 }}
    >
      <View className="min-w-0 flex-1 items-start">
        <Typography.Heading
          className={`text-pen-rose-ink font-extrabold tracking-[-2.3px] ${compact ? 'text-[38px] leading-[49px]' : 'text-[43px] leading-[51px]'}`}
          maxFontSizeMultiplier={1.3}
        >
          {formatMinutes(Math.abs(remaining))}
        </Typography.Heading>
        <Typography className="text-pen-rose-ink text-[14px] font-semibold">
          {remaining < 0 ? 'over budget this week' : 'of care left this week'}
        </Typography>
        <View className="bg-pen-rose-wash mt-3.5 self-start rounded-full px-2.5 py-1">
          <Typography className="text-pen-rose-ink text-[11px] font-semibold">
            {formatMinutes(weeklyHours * 60)} weekly budget
          </Typography>
        </View>
      </View>
      {fontScale <= 1.2 && (
        <View accessible={false}>
          <CareStamp size={compact ? 82 : 112} />
        </View>
      )}
    </Card>
  );
}

type PenCardActions = { pet: Pet; onOpen: () => void };

function OpenPetCard({ pet, onOpen }: Pick<PenCardActions, 'pet' | 'onOpen'>) {
  return (
    <PressableFeedback
      animation={false}
      className="absolute inset-0"
      testID={`open-pet-${pet.id}`}
      accessibilityRole="button"
      accessibilityLabel={`Open ${pet.name}, ${pet.status === 'hibernating' ? 'sleeping' : pet.lifeArea}`}
      onPress={onOpen}
    />
  );
}

export function ActivePetCard({
  pet,
  care,
  share,
  mood,
  index,
  nextTask,
  pettingLine,
  onOpen,
  onPet,
}: PenCardActions & {
  care: number;
  share: number;
  mood: Mood;
  index: number;
  nextTask?: string;
  pettingLine?: string;
  onPet: () => void;
}) {
  const { width } = useWindowDimensions();
  const lead = pet.isLead;
  const compact = width < 365;
  const picture = compact ? (lead ? 73 : 66) : lead ? 97 : 85;
  const progress = share > 0 ? Math.min(care / share, 1) : 0;
  const palette = animalStyles[pet.animal];
  const badge = moodStyles[mood];

  return (
    <View>
      <Card
        variant="transparent"
        className={`flex-row items-center gap-3 rounded-[21px] border p-3 ${lead ? 'border-pen-honey-line bg-pen-honey' : 'border-pen-line bg-pen-paper'}`}
      >
        <View
          className={`z-10 items-center justify-center rounded-[15px] ${lead ? 'bg-pen-honey-line' : palette.tile}`}
          pointerEvents="box-none"
          style={{ width: picture, height: lead ? picture : picture - 5 }}
        >
          <PetSprite
            animal={pet.animal}
            mood={mood}
            size={picture + 7}
            delay={index * 380}
            petting={{ id: pet.id, name: pet.name, onPet }}
          />
        </View>
        <View className="min-w-0 flex-1 gap-0.5" pointerEvents="none">
          <View className="flex-row flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
            <View className="max-w-full flex-row items-center gap-1.5">
              <Typography.Heading
                type="h3"
                className="shrink text-[19px] leading-6 font-bold tracking-[-0.45px]"
                numberOfLines={1}
              >
                {pet.name}
              </Typography.Heading>
              {lead && (
                <View accessible accessibilityLabel="Lead pet">
                  <Crown size={14} strokeWidth={1.8} color={penPaint.crown} />
                </View>
              )}
            </View>
            <View className={`rounded-full px-2 py-0.5 ${badge.shell}`}>
              <Typography
                className={`text-[11px] leading-4 font-bold ${badge.text}`}
                numberOfLines={1}
              >
                {badge.label}
              </Typography>
            </View>
          </View>
          <Typography className="text-muted text-[13px] leading-[18px]" numberOfLines={2}>
            {pet.lifeArea}
          </Typography>
          {nextTask && (
            <Typography className="text-muted text-xs leading-4" numberOfLines={2}>
              {`Next: ${nextTask}`}
            </Typography>
          )}
          <View
            className="mt-2 gap-1.5"
            accessible
            accessibilityLabel={`${formatMinutes(care)} of ${formatMinutes(share)} care`}
            accessibilityRole="progressbar"
            accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }}
          >
            <View
              className={`h-[6px] overflow-hidden rounded-full ${lead ? 'bg-pen-honey-track' : 'bg-pen-track'}`}
            >
              <View
                className={`h-full rounded-full ${palette.fill}`}
                style={{ width: `${progress * 100}%` }}
              />
            </View>
            <Typography className="text-muted text-[11px] leading-4 font-semibold tabular-nums">
              {formatMinutes(care)} / {formatMinutes(share)}
            </Typography>
          </View>
        </View>
        <OpenPetCard pet={pet} onOpen={onOpen} />
      </Card>
      {pettingLine && (
        <View className="absolute bottom-full left-3 z-20 w-[156px]" pointerEvents="none">
          <PetSpeechBubble above>{pettingLine}</PetSpeechBubble>
        </View>
      )}
    </View>
  );
}

export function SleepingPet({ pet, onOpen }: PenCardActions) {
  return (
    <Card
      variant="transparent"
      className="bg-pen-sleep flex-row items-center gap-2.5 rounded-[18px] px-3 py-1.5"
    >
      <View className="z-10 opacity-75" pointerEvents="box-none">
        <PetSprite
          animal={pet.animal}
          size={62}
          sleeping
          petting={{ id: pet.id, name: pet.name }}
        />
      </View>
      <View className="min-w-0 flex-1" pointerEvents="none">
        <Typography className="text-pen-sleep-ink text-[15px] leading-5 font-bold">
          {pet.name}
        </Typography>
        <Typography className="text-pen-sleep-ink text-[12px] leading-4">{pet.lifeArea}</Typography>
      </View>
      <View className="flex-row items-center gap-1.5 px-1" accessible={false}>
        <Moon size={13} strokeWidth={1.8} color={penPaint.sleeping} />
        <Typography className="text-pen-sleep-ink text-[12px] font-semibold">Zzz</Typography>
      </View>
      <OpenPetCard pet={pet} onOpen={onOpen} />
    </Card>
  );
}
