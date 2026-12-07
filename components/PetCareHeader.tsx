import { Button, Typography } from 'heroui-native';
import { Crown, Moon, PawPrint } from 'lucide-react-native';
import { View } from 'react-native';

import { animalStyles, moodStyles } from '@/components/PenCards';
import { PetSpeechBubble } from '@/components/PetSpeechBubble';
import { PetSprite, type PetReaction } from '@/components/PetSprite';
import type { Pet } from '@/lib/allotStore';
import { formatMinutes, type Mood } from '@/lib/care';
import { penPaint } from '@/lib/penTheme';
import { petSpeech, pettingSpeech, sleepingSpeech, wakingSpeech } from '@/lib/petSpeech';
import { usePettingSpeech } from '@/lib/usePettingSpeech';

const portions = [
  { minutes: 15, label: 'Snack', tint: 'bg-pen-honey' },
  { minutes: 30, label: 'Meal', tint: 'bg-pen-peach' },
  { minutes: 60, label: 'Feast', tint: 'bg-pen-lilac' },
] as const;

export function PetCareHeader({
  pet,
  mood,
  care,
  share,
  reaction,
  busy,
  onFeed,
  onCustom,
}: {
  pet: Pet;
  mood: Mood;
  care: number;
  share: number;
  reaction: PetReaction | null;
  busy: boolean;
  onFeed: (minutes: number) => void;
  onCustom: () => void;
}) {
  const sleeping = pet.status === 'hibernating';
  const palette = animalStyles[pet.animal];
  const badge = moodStyles[mood];
  const progress = share > 0 ? Math.min(care / share, 1) : 0;
  const { speakingPetId, showPettingSpeech } = usePettingSpeech();
  const speech = sleeping
    ? sleepingSpeech
    : speakingPetId === pet.id
      ? pettingSpeech[pet.animal]
      : reaction?.kind === 'wake'
        ? wakingSpeech
        : petSpeech[pet.animal][mood];
  return (
    <View className="gap-6 pt-2 pb-2">
      <View
        className={`items-center rounded-[30px] px-4 pt-1 pb-5 ${sleeping ? 'bg-pen-sleep' : palette.tile}`}
      >
        <PetSprite
          animal={pet.animal}
          mood={mood}
          sleeping={sleeping}
          size={164}
          reaction={reaction}
          petting={{ id: pet.id, name: pet.name, onPet: () => showPettingSpeech(pet.id) }}
        />
        <View className="w-full flex-row items-center justify-center gap-2">
          <Typography.Heading className="shrink text-center text-[32px] leading-[38px] font-extrabold tracking-[-1px]">
            {pet.name}
          </Typography.Heading>
          {pet.isLead && (
            <View accessible accessibilityLabel="Lead pet">
              <Crown size={21} strokeWidth={1.8} color={penPaint.crown} />
            </View>
          )}
        </View>
        <Typography className="text-muted text-center text-sm">{pet.lifeArea}</Typography>
        <View
          className="mt-2.5 flex-row items-center gap-1.5"
          accessible
          accessibilityLabel={`${pet.weight} ${pet.weight === 1 ? 'paw' : 'paws'}`}
        >
          {Array.from({ length: pet.weight }, (_, i) => (
            <PawPrint key={i} size={15} strokeWidth={1.8} color={penPaint.outline} />
          ))}
        </View>
        <View className="mt-3 items-center">
          <PetSpeechBubble>{speech}</PetSpeechBubble>
        </View>
      </View>

      <View className="gap-2.5">
        <View className="flex-row flex-wrap items-center justify-between gap-x-2 gap-y-1">
          <Typography.Heading type="h2" className="text-xl font-extrabold tracking-[-0.35px]">
            Care this week
          </Typography.Heading>
          <View
            className={`flex-row items-center gap-1 rounded-full px-2.5 py-1 ${sleeping ? 'bg-pen-sleep' : badge.shell}`}
          >
            {sleeping && <Moon size={13} strokeWidth={1.8} color={penPaint.sleeping} />}
            <Typography
              className={`text-xs font-bold ${sleeping ? 'text-pen-sleep-ink' : badge.text}`}
              numberOfLines={1}
            >
              {sleeping ? 'Sleeping' : badge.label}
            </Typography>
          </View>
        </View>
        <View
          className="gap-1.5"
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel="Care this week"
          accessibilityValue={{
            min: 0,
            max: 100,
            now: Math.round(progress * 100),
            text: sleeping
              ? `${formatMinutes(care)} given, no share while sleeping`
              : `${formatMinutes(care)} of ${formatMinutes(share)}`,
          }}
        >
          <View className="bg-pen-track h-2.5 overflow-hidden rounded-full">
            <View
              className={`h-full rounded-full ${palette.fill}`}
              style={{ width: `${progress * 100}%` }}
            />
          </View>
          <Typography
            testID="pet-care-total"
            className="text-muted text-sm font-semibold tabular-nums"
          >
            {formatMinutes(care)} / {formatMinutes(share)}
          </Typography>
        </View>
      </View>

      {!sleeping && (
        <View className="gap-2">
          <View className="flex-row items-center justify-between gap-2">
            <Typography.Heading type="h2" className="text-xl font-extrabold tracking-[-0.35px]">
              Log care
            </Typography.Heading>
            <Button
              testID="custom-care"
              size="sm"
              variant="ghost"
              isDisabled={busy}
              onPress={onCustom}
            >
              <Button.Label>Custom</Button.Label>
            </Button>
          </View>
          <View className="flex-row gap-2">
            {portions.map(({ minutes, label, tint }) => (
              <Button
                key={minutes}
                testID={`feed-${minutes}`}
                accessibilityLabel={`Add ${minutes} minutes, ${label}`}
                className={`h-auto min-w-0 flex-1 flex-col gap-0 rounded-[18px] px-1 py-2.5 ${tint}`}
                variant="secondary"
                isDisabled={busy}
                onPress={() => onFeed(minutes)}
              >
                <Button.Label
                  className="text-foreground text-sm font-extrabold"
                  maxFontSizeMultiplier={1.4}
                >
                  +{minutes} min
                </Button.Label>
                <Button.Label
                  className="text-muted text-xs font-semibold"
                  maxFontSizeMultiplier={1.4}
                >
                  {label}
                </Button.Label>
              </Button>
            ))}
          </View>
        </View>
      )}
      <Typography.Heading type="h2" className="text-xl font-extrabold tracking-[-0.35px]">
        This week’s log
      </Typography.Heading>
    </View>
  );
}
