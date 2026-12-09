import { Card, PressableFeedback, Typography } from 'heroui-native';
import { CompanionLeadIcon, CompanionRestIcon } from './CompanionMarks';
import { getDisplayName } from '@/lib/themes';
import { useThemePack } from '@/lib/themes/useThemePack';
import { View, useWindowDimensions } from 'react-native';

import { CareComparisonBar } from '@/components/CareComparisonBar';
import { PetSpeechBubble } from '@/components/PetSpeechBubble';
import { PetSprite } from '@/components/PetSprite';
import type { Animal, Pet } from '@/lib/allotStore';
import { formatMinutes, type Mood } from '@/lib/care';
import { usePenPaint } from '@/lib/penTheme';

export const moodStyles = {
  happy: { shell: 'bg-pen-happy', text: 'text-pen-happy-ink' },
  okay: { shell: 'bg-pen-okay', text: 'text-pen-okay-ink' },
  hungry: { shell: 'bg-pen-hungry', text: 'text-pen-hungry-ink' },
} satisfies Record<Mood, { shell: string; text: string }>;

export const animalStyles = {
  lion: { tile: 'bg-pen-honey', fill: 'bg-pen-honey-fill' },
  fox: { tile: 'bg-pen-peach', fill: 'bg-pen-fox-fill' },
  panda: { tile: 'bg-pen-lilac', fill: 'bg-pen-panda-fill' },
  sloth: { tile: 'bg-pen-honey', fill: 'bg-pen-honey-fill' },
  owl: { tile: 'bg-pen-lilac', fill: 'bg-pen-panda-fill' },
} satisfies Record<Animal, { tile: string; fill: string }>;

export function WeeklyCare({
  remaining,
  weeklyHours,
  pets,
  care,
}: {
  remaining: number;
  weeklyHours: number;
  pets: readonly Pet[];
  care: Readonly<Record<string, number>>;
}) {
  const penPaint = usePenPaint();
  const { id: theme, copy } = useThemePack();
  const { width } = useWindowDimensions();
  const budget = weeklyHours * 60;
  const segments = pets
    .filter((pet) => care[pet.id] > 0)
    .map((pet) => ({
      id: pet.id,
      name: getDisplayName(pet, theme),
      minutes: care[pet.id],
      color: penPaint[pet.animal],
    }));
  const otherCare = budget - remaining - segments.reduce((sum, entry) => sum + entry.minutes, 0);
  const breakdown = segments.map(({ name, minutes }) => `${name}: ${formatMinutes(minutes)}`);
  if (otherCare > 0) breakdown.push(`Past ${copy.companions}: ${formatMinutes(otherCare)}`);

  return (
    <Card variant="transparent" className="bg-pen-rose gap-1.5 rounded-[22px] px-4 py-2.5">
      <Typography.Heading
        type="h2"
        className={`text-pen-rose-ink leading-6 font-extrabold tracking-[-0.4px] ${width < 365 ? 'text-[18px]' : 'text-[20px]'}`}
      >
        {`${formatMinutes(Math.abs(remaining))} ${remaining < 0 ? 'over your week' : 'of care left this week'}`}
      </Typography.Heading>
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={breakdown.length ? breakdown.join(', ') : 'No care logged this week'}
        className="bg-pen-rose-wash h-1.5 flex-row overflow-hidden rounded-full"
      >
        {segments.map(({ id, minutes, color }) => (
          <View key={id} style={{ flex: minutes, backgroundColor: color }} />
        ))}
        {otherCare > 0 && <View style={{ flex: otherCare, backgroundColor: penPaint.sleeping }} />}
        {remaining > 0 && <View style={{ flex: remaining }} />}
      </View>
      <Typography className="text-pen-rose-ink text-[11px] leading-4 font-semibold">
        {formatMinutes(budget)} weekly budget
      </Typography>
    </Card>
  );
}

type PenCardActions = { pet: Pet; onOpen: () => void };

function OpenPetCard({ pet, onOpen }: Pick<PenCardActions, 'pet' | 'onOpen'>) {
  const { id: theme, copy } = useThemePack();
  return (
    <PressableFeedback
      animation={false}
      className="absolute inset-0"
      testID={`open-pet-${pet.id}`}
      accessibilityRole="button"
      accessibilityLabel={`Open ${getDisplayName(pet, theme)}${pet.status === 'hibernating' ? `, ${copy.hibernated}` : theme !== 'minimal' ? `, ${pet.lifeArea}` : ''}`}
      onPress={onOpen}
    />
  );
}

export function ActivePetCard({
  pet,
  lead,
  care,
  share,
  maxShare,
  mood,
  index,
  nextTask,
  pettingLine,
  onOpen,
  onPet,
}: PenCardActions & {
  lead: boolean;
  care: number;
  share: number;
  maxShare: number;
  mood: Mood;
  index: number;
  nextTask?: string;
  pettingLine?: string;
  onPet: () => void;
}) {
  const penPaint = usePenPaint();
  const { id: theme, copy, hasSpeech } = useThemePack();
  const palette = animalStyles[pet.animal];
  const badge = moodStyles[mood];

  return (
    <View>
      <Card
        variant="transparent"
        className={`flex-row items-center gap-2.5 rounded-[17px] border px-2.5 py-1 ${lead ? 'border-pen-honey-line bg-pen-honey' : 'border-pen-line bg-pen-paper'}`}
      >
        <View
          className={`z-10 size-[54px] items-center justify-center rounded-[13px] ${theme === 'minimal' ? '' : lead ? 'bg-pen-honey-line' : palette.tile}`}
          pointerEvents="box-none"
        >
          <PetSprite
            animal={pet.animal}
            identity={pet}
            mood={mood}
            size={59}
            delay={index * 380}
            petting={{ id: pet.id, name: getDisplayName(pet, theme), onPet }}
          />
        </View>
        <View className="min-w-0 flex-1" pointerEvents="none">
          <View className="flex-row items-center justify-between gap-1.5">
            <View className="min-w-0 shrink flex-row items-center gap-1.5">
              <Typography.Heading
                type="h3"
                className="shrink text-[17px] leading-5 font-bold"
                numberOfLines={theme === 'minimal' ? 2 : 1}
              >
                {getDisplayName(pet, theme)}
              </Typography.Heading>
              {lead && (
                <View accessible accessibilityLabel={copy.lead}>
                  <CompanionLeadIcon size={14} strokeWidth={1.8} color={penPaint.crown} />
                </View>
              )}
            </View>
            <View className={`rounded-full px-1.5 ${badge.shell}`}>
              <Typography
                className={`text-[11px] leading-4 font-bold ${badge.text}`}
                numberOfLines={1}
              >
                {copy.moods[mood]}
              </Typography>
            </View>
          </View>
          {(theme !== 'minimal' || nextTask) && (
            <Typography className="text-muted text-[12px] leading-4" numberOfLines={1}>
              {theme === 'minimal'
                ? `Next: ${nextTask}`
                : nextTask
                  ? `${pet.lifeArea} · Next: ${nextTask}`
                  : pet.lifeArea}
            </Typography>
          )}
          <View className="mt-1">
            <CareComparisonBar
              animal={pet.animal}
              planned={share}
              given={care}
              maxPlanned={maxShare}
              compact
            />
          </View>
        </View>
        <OpenPetCard pet={pet} onOpen={onOpen} />
      </Card>
      {hasSpeech && pettingLine && (
        <View className="absolute bottom-full left-3 z-20 w-[156px]" pointerEvents="none">
          <PetSpeechBubble above>{pettingLine}</PetSpeechBubble>
        </View>
      )}
    </View>
  );
}

export function SleepingPet({
  pet,
  onOpen,
  onPet,
  pettingLine,
}: PenCardActions & {
  onPet?: () => void;
  pettingLine?: string;
}) {
  const penPaint = usePenPaint();
  const { id: theme, copy, hasSpeech } = useThemePack();
  return (
    <Card
      variant="transparent"
      className="bg-pen-sleep flex-row items-center gap-2.5 rounded-[17px] px-2.5 py-1"
    >
      <View className="z-10 opacity-75" pointerEvents="box-none">
        <PetSprite
          animal={pet.animal}
          identity={pet}
          size={46}
          sleeping
          petting={{ id: pet.id, name: getDisplayName(pet, theme), onPet }}
        />
      </View>
      <View className="min-w-0 flex-1" pointerEvents="none">
        <Typography className="text-pen-sleep-ink text-[15px] leading-5 font-bold">
          {getDisplayName(pet, theme)}
        </Typography>
        {theme !== 'minimal' && (
          <Typography className="text-pen-sleep-ink text-[12px] leading-4">
            {pet.lifeArea}
          </Typography>
        )}
      </View>
      <View className="flex-row items-center gap-1.5 px-1" accessible={false}>
        <CompanionRestIcon size={13} strokeWidth={1.8} color={penPaint.sleeping} />
        <Typography className="text-pen-sleep-ink text-[12px] font-semibold">
          {copy.restLabel ?? (hasSpeech ? 'Zzz' : copy.hibernated)}
        </Typography>
      </View>
      <OpenPetCard pet={pet} onOpen={onOpen} />
      {pettingLine && (
        <View className="absolute bottom-full left-3 z-20 w-[156px]" pointerEvents="none">
          <PetSpeechBubble above>{pettingLine}</PetSpeechBubble>
        </View>
      )}
    </Card>
  );
}
