import { Button, Typography } from 'heroui-native';
import { useState } from 'react';
import { View } from 'react-native';

import { animalStyles, moodStyles } from '@/components/PenCards';
import { PetSpeechBubble } from '@/components/PetSpeechBubble';
import { PetSprite, type PetReaction } from '@/components/PetSprite';
import type { Pet } from '@/lib/allotStore';
import { formatMinutes, type Mood } from '@/lib/care';
import { usePenPaint } from '@/lib/penTheme';
import { useThemePack } from '@/lib/themes/useThemePack';
import { CompanionLeadIcon, CompanionRestIcon, CompanionWeightIcon } from './CompanionMarks';
import { formatWeightUnit, getDisplayName } from '@/lib/themes';
import {
  petSpeech,
  pickSpeech,
  plantMoodSpeech,
  plantSpeech,
  sleepingSpeech,
  taskDoneSpeech,
  wakingSpeech,
} from '@/lib/petSpeech';
import { usePettingSpeech } from '@/lib/usePettingSpeech';

const portions = [
  { minutes: 15, tint: 'bg-pen-honey' },
  { minutes: 30, tint: 'bg-pen-peach' },
  { minutes: 60, tint: 'bg-pen-lilac' },
] as const;

export function PetCareHeader({
  pet,
  lead,
  mood,
  care,
  share,
  reaction,
  busy,
  onFeed,
  onCustom,
  onEdit,
}: {
  pet: Pet;
  lead: boolean;
  mood: Mood;
  care: number;
  share: number;
  reaction: PetReaction | null;
  busy: boolean;
  onFeed: (minutes: number) => void;
  onCustom: () => void;
  onEdit: () => void;
}) {
  const penPaint = usePenPaint();
  const { id, copy, hasSpeech } = useThemePack();
  const isPlant = id === 'plants';
  const displayName = getDisplayName(pet, id);
  const sleeping = pet.status === 'hibernating';
  const palette = animalStyles[pet.animal];
  const badge = moodStyles[mood];
  const progress = share > 0 ? Math.min(care / share, 1) : 0;
  const { bubble, showPettingSpeech } = usePettingSpeech();
  const [speechRoll] = useState(() => Math.random());
  const tapLine = bubble?.petId === pet.id ? bubble.line : undefined;
  const animalLine = sleeping
    ? sleepingSpeech
    : reaction?.kind === 'task'
      ? taskDoneSpeech[pet.animal]
      : (tapLine ?? (reaction?.kind === 'wake' ? wakingSpeech : petSpeech[pet.animal][mood]));
  const plantLines =
    !sleeping && reaction ? plantSpeech[pet.animal] : plantMoodSpeech(pet.animal, mood, sleeping);
  const speech = isPlant ? (tapLine ?? pickSpeech(plantLines, speechRoll)) : animalLine;
  return (
    <View className="gap-6 pt-2 pb-2">
      <View
        className={`items-center rounded-[30px] px-4 pt-1 pb-5 ${id === 'minimal' ? 'bg-pen-paper' : sleeping ? 'bg-pen-sleep' : palette.tile}`}
      >
        <Button
          testID="edit-companion"
          variant="ghost"
          size="sm"
          className="absolute top-2 right-2 z-10 min-h-11"
          isDisabled={busy}
          onPress={onEdit}
        >
          <Button.Label>Edit</Button.Label>
        </Button>
        <PetSprite
          animal={pet.animal}
          identity={pet}
          mood={mood}
          sleeping={sleeping}
          size={164}
          reaction={reaction}
          petting={{
            id: pet.id,
            name: displayName,
            onPet: hasSpeech ? () => showPettingSpeech(pet) : undefined,
          }}
        />
        <View className="w-full flex-row items-center justify-center gap-2">
          <Typography.Heading className="shrink text-center text-[32px] leading-[38px] font-extrabold tracking-[-1px]">
            {displayName}
          </Typography.Heading>
          {lead && (
            <View accessible accessibilityLabel={copy.lead}>
              <CompanionLeadIcon size={21} strokeWidth={1.8} color={penPaint.crown} />
            </View>
          )}
        </View>
        {id !== 'minimal' && (
          <Typography className="text-muted text-center text-sm">{pet.lifeArea}</Typography>
        )}
        <View
          className="mt-2.5 flex-row items-center gap-1.5"
          accessible
          accessibilityLabel={`${pet.weight} ${formatWeightUnit(copy.weightUnit, pet.weight)}`}
        >
          {Array.from({ length: pet.weight }, (_, i) => (
            <CompanionWeightIcon key={i} size={15} strokeWidth={1.8} color={penPaint.outline} />
          ))}
        </View>
        {hasSpeech && (
          <View className="mt-3 items-center">
            <PetSpeechBubble>{speech}</PetSpeechBubble>
          </View>
        )}
      </View>

      <View className="gap-2.5">
        <View className="flex-row flex-wrap items-center justify-between gap-x-2 gap-y-1">
          <Typography.Heading type="h2" className="text-xl font-extrabold tracking-[-0.35px]">
            Care this week
          </Typography.Heading>
          <View
            className={`flex-row items-center gap-1 rounded-full px-2.5 py-1 ${sleeping ? 'bg-pen-sleep' : badge.shell}`}
          >
            {sleeping && (
              <CompanionRestIcon size={13} strokeWidth={1.8} color={penPaint.sleeping} />
            )}
            <Typography
              className={`text-xs font-bold ${sleeping ? 'text-pen-sleep-ink' : badge.text}`}
              numberOfLines={1}
            >
              {sleeping ? copy.hibernated : copy.moods[mood]}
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
              ? `${formatMinutes(care)} given, no active share`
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
              {copy.logCare}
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
            {portions.map(({ minutes, tint }, index) => {
              const label = copy.portions[index];
              return (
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
                    {isPlant ? (minutes === 60 ? '1h' : `${minutes}m`) : `+${minutes} min`}
                  </Button.Label>
                  <Button.Label
                    className="text-muted text-xs font-semibold"
                    maxFontSizeMultiplier={1.4}
                  >
                    {label}
                  </Button.Label>
                </Button>
              );
            })}
          </View>
        </View>
      )}
    </View>
  );
}
