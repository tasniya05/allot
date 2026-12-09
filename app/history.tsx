import * as Haptics from 'expo-haptics';
import { Stack, router } from 'expo-router';
import {
  Button,
  Card,
  PressableFeedback,
  Skeleton,
  Spinner,
  Typography,
  useThemeColor,
} from 'heroui-native';
import { BookOpen, Check, ChevronDown, ChevronUp } from 'lucide-react-native';
import {
  CompanionLeadIcon,
  CompanionRestIcon,
  CompanionWeightIcon,
} from '@/components/CompanionMarks';
import { useMemo, useRef, useState } from 'react';
import { SectionList, View } from 'react-native';
import { FadeOut } from 'react-native-reanimated';
import { AnimatedView } from '@/components/ui/primitives/AnimatedView';
import { restore } from '@/lib/companions';
import { getDisplayName } from '@/lib/themes';

import { CareComparisonBar } from '@/components/CareComparisonBar';
import { PetSprite } from '@/components/PetSprite';
import { Screen } from '@/components/ui/Screen';
import { DEFAULT_CHECK_IN_DAY, formatMinutes, type CheckInDay } from '@/lib/care';
import {
  getEstimateAccuracy,
  getGraduatedCompanions,
  getPetTrends,
  getWeekHistory,
  type HistoryPet,
  type HistoryWeek,
} from '@/lib/history';
import { usePenSession } from '@/lib/penSession';
import { usePenPaint } from '@/lib/penTheme';
import { useThemePack } from '@/lib/themes/useThemePack';

const cardClass = 'bg-pen-paper border-pen-line rounded-[22px] border p-4 shadow-none';
const weekDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });
const weekDateWithYear = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

type GraduatedCompanion = ReturnType<typeof getGraduatedCompanions>[number];
type HistoryItem = HistoryWeek | GraduatedCompanion;

export default function HistoryScreen({ showHeader = true }: { showHeader?: boolean }) {
  const { state, data, retry, saveDisplayedPen } = usePenSession();
  const { id: theme } = useThemePack();
  const restoring = useRef(false);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [failedId, setFailedId] = useState<string | null>(null);
  const [background, foreground] = useThemeColor(['background', 'foreground']);
  const weeks = useMemo(() => (data ? getWeekHistory(data) : []), [data]);
  const guesses = useMemo(() => (data ? getEstimateAccuracy(data) : null), [data]);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const graduates = useMemo(() => (data ? getGraduatedCompanions(data, weeks) : []), [data, weeks]);
  const sections = [
    { title: 'Graduated', data: graduates },
    { title: 'Weeks', data: weeks },
  ].filter((section) => section.data.length > 0);
  const completed = weeks.filter((week) => !week.isCurrent).slice(0, 4);
  const newestYear = weeks[0] ? new Date(weeks[0].weekStartDate).getFullYear() : 0;

  async function bringBack(id: string) {
    if (!data || restoring.current) return;
    restoring.current = true;
    setPendingId(id);
    setFailedId(null);
    try {
      await saveDisplayedPen(restore(data, id));
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      setFailedId(id);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      restoring.current = false;
      setPendingId(null);
    }
  }

  return (
    <Screen>
      {showHeader && (
        <Stack.Screen
          options={{
            title: 'History',
            headerStyle: { backgroundColor: background },
            headerTintColor: foreground,
            headerShadowVisible: false,
            contentStyle: { backgroundColor: background },
            headerRight: ({ canGoBack }) =>
              canGoBack ? null : (
                <Button size="sm" variant="ghost" onPress={() => router.dismissTo('/')}>
                  <Button.Label>Home</Button.Label>
                </Button>
              ),
          }}
        />
      )}
      {state.status === 'loading' ? (
        <View
          className="mx-auto w-full max-w-[460px] gap-4 px-5 pt-4"
          accessibilityLabel="Loading history"
        >
          <Skeleton className="h-10 w-4/5 rounded-xl" />
          <Skeleton className="h-48 rounded-[22px]" />
          <Skeleton className="h-20 rounded-[22px]" />
        </View>
      ) : state.status === 'error' ? (
        <View className="items-center gap-3 px-5 pt-6">
          <Typography accessibilityRole="alert">Couldn’t load your history.</Typography>
          <Button onPress={retry}>
            <Button.Label>Try again</Button.Label>
          </Button>
        </View>
      ) : (
        <SectionList<HistoryItem>
          className="mx-auto w-full max-w-[460px] flex-1"
          contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 28 }}
          showsVerticalScrollIndicator={false}
          sections={sections}
          stickySectionHeadersEnabled={false}
          keyExtractor={(item) => ('pet' in item ? item.pet.id : item.weekStartDate)}
          renderSectionHeader={({ section }) => (
            <Typography.Heading type="h2" className="mt-5 mb-2.5 text-lg font-bold">
              {section.title}
            </Typography.Heading>
          )}
          ItemSeparatorComponent={() => <View className="h-2.5" />}
          ListHeaderComponent={
            <View className="gap-4">
              <Typography.Heading
                accessibilityRole="header"
                className="text-[29px] leading-9 font-extrabold tracking-[-0.7px]"
              >
                Where my time went
              </Typography.Heading>
              {completed.length ? (
                <LastWeeks weeks={completed} />
              ) : (
                <FirstWeek checkInDay={data?.settings.checkInDay ?? DEFAULT_CHECK_IN_DAY} />
              )}
              {guesses && <Guesses accuracy={guesses} />}
            </View>
          }
          renderItem={({ item }) => {
            if ('pet' in item) {
              const { pet, totalMinutes, weeksCaredFor } = item;
              const name = getDisplayName(pet, theme);
              return (
                <AnimatedView exiting={FadeOut.duration(160)}>
                  <Card className={`${cardClass} gap-3`}>
                    <View className="flex-row items-center gap-3">
                      <PetSprite animal={pet.animal} identity={pet} size={48} />
                      <View className="flex-1">
                        <Typography className="font-bold">{name}</Typography>
                        {theme !== 'minimal' && (
                          <Typography className="text-muted text-sm">{pet.lifeArea}</Typography>
                        )}
                        <Typography className="text-muted text-sm">
                          {`${formatMinutes(totalMinutes)} given · ${weeksCaredFor} ${weeksCaredFor === 1 ? 'week' : 'weeks'} cared for`}
                        </Typography>
                      </View>
                    </View>
                    {failedId === pet.id && (
                      <Typography className="text-danger text-sm" accessibilityRole="alert">
                        Couldn’t bring back {name}. Try again.
                      </Typography>
                    )}
                    <Button
                      className="self-start"
                      variant="outline"
                      isDisabled={pendingId !== null}
                      onPress={() => void bringBack(pet.id)}
                      accessibilityLabel={`Bring back ${name}`}
                    >
                      {pendingId === pet.id && <Spinner size="sm" />}
                      <Button.Label>Bring back</Button.Label>
                    </Button>
                  </Card>
                </AnimatedView>
              );
            }
            const week = item;
            const open = expanded[week.weekStartDate] ?? week.isCurrent;
            return (
              <WeekCard
                week={week}
                open={open}
                newestYear={newestYear}
                onToggle={() => {
                  setExpanded((current) => ({ ...current, [week.weekStartDate]: !open }));
                  void Haptics.selectionAsync();
                }}
              />
            );
          }}
        />
      )}
    </Screen>
  );
}

function FirstWeek({ checkInDay }: { checkInDay: CheckInDay }) {
  const penPaint = usePenPaint();
  return (
    <Card className="bg-pen-sleep gap-2.5 rounded-[22px] p-5 shadow-none">
      <BookOpen size={23} strokeWidth={1.8} color={penPaint.sleeping} aria-hidden />
      <Typography className="text-pen-sleep-ink text-base font-semibold">
        Your history starts here. Check back after {checkInDay}.
      </Typography>
    </Card>
  );
}

function LastWeeks({ weeks }: { weeks: HistoryWeek[] }) {
  const { copy } = useThemePack();
  const leadLabel = copy.lead.toLowerCase();
  const trends = [...getPetTrends(weeks).values()];
  const maxPlanned = Math.max(0, ...trends.map((pet) => pet.plannedMinutes));
  const leadWeeks = weeks.filter(({ leadPets }) => leadPets.length > 0);
  const leadShares = leadWeeks.filter(({ leadPets }) =>
    leadPets.every((pet) => pet.actualMinutes + 1e-9 >= pet.plannedMinutes),
  ).length;
  const most = trends.find(
    (pet) =>
      pet.actualMinutes > 0 &&
      trends.every((other) => other === pet || pet.actualMinutes > other.actualMinutes),
  );
  const total = trends.reduce((sum, pet) => sum + pet.actualMinutes, 0);
  const headline =
    leadShares > 0
      ? `${leadWeeks.some(({ leadPets }) => leadPets.length > 1) ? 'All top-share companions got their shares' : `Your ${leadLabel} got its share`} ${leadShares} of ${leadWeeks.length} ${leadWeeks.length === 1 ? 'week' : 'weeks'} with a lead.`
      : most
        ? most.lifeArea?.trim()
          ? `You logged the most time on ${most.lifeArea.trim()}.`
          : `You logged the most time with ${most.name}.`
        : total > 0
          ? `You logged ${formatMinutes(total)} across ${weeks.length} ${weeks.length === 1 ? 'week' : 'weeks'}.`
          : 'No time was logged in these weeks.';

  return (
    <Card className={`${cardClass} gap-3.5`}>
      <View className="gap-1.5">
        <Typography.Heading type="h2" className="text-xl font-extrabold">
          Last 4 weeks
        </Typography.Heading>
        {weeks.length < 4 && (
          <Typography className="text-muted text-sm">{`Showing ${weeks.length} completed ${weeks.length === 1 ? 'week' : 'weeks'}`}</Typography>
        )}
      </View>
      {trends.map((pet) => {
        const nap =
          weeks.length === 1
            ? `${pet.name} was ${copy.hibernated.toLowerCase()} that week`
            : `${pet.name} was ${copy.hibernated.toLowerCase()} ${pet.nappingWeeks} of ${weeks.length} weeks`;
        const line =
          pet.percentageOfPlan !== null
            ? `${pet.name} got ${Math.round(pet.percentageOfPlan)}% of its plan`
            : pet.nappingWeeks > 0 && !pet.actualMinutes
              ? nap
              : undefined;
        return (
          <PetTimeRow
            key={pet.petId}
            pet={pet}
            label={line}
            maxPlanned={maxPlanned}
            sleeping={pet.nappingWeeks === weeks.length}
          />
        );
      })}
      <View className="bg-pen-sleep rounded-[15px] px-3 py-2.5">
        <Typography className="text-pen-sleep-ink text-sm font-semibold">{headline}</Typography>
      </View>
    </Card>
  );
}

function Guesses({ accuracy }: { accuracy: NonNullable<ReturnType<typeof getEstimateAccuracy>> }) {
  const ratio = Number(accuracy.averageRatio.toPrecision(2)).toLocaleString(undefined, {
    maximumSignificantDigits: 2,
  });
  const size = accuracy.mostUnderestimatedSize;
  return (
    <Card className="bg-pen-honey border-pen-honey-line gap-1.5 rounded-[22px] border p-4 shadow-none">
      <Typography.Heading type="h2" className="text-pen-honey-ink text-lg font-bold">
        Your guesses
      </Typography.Heading>
      <Typography className="text-pen-honey-ink text-sm leading-5">
        {`Tasks took about ${ratio}× the time you estimated.${size ? ` ${size} tasks were the most underestimated.` : ''}`}
      </Typography>
    </Card>
  );
}

function WeekCard({
  week,
  open,
  newestYear,
  onToggle,
}: {
  week: HistoryWeek;
  open: boolean;
  newestYear: number;
  onToggle: () => void;
}) {
  const penPaint = usePenPaint();
  const { copy } = useThemePack();
  const start = new Date(week.weekStartDate);
  const dateLabel = (start.getFullYear() === newestYear ? weekDate : weekDateWithYear).format(
    start,
  );
  const title = `Week of ${dateLabel}`;
  const actual = formatMinutes(week.actualMinutes);
  const total =
    week.weeklyHours === null ? actual : `${actual} of ${formatMinutes(week.weeklyHours * 60)}`;
  const Chevron = open ? ChevronUp : ChevronDown;
  const names = new Map(week.pets.map((pet) => [pet.petId, pet.name]));
  const maxPlanned = Math.max(0, ...week.pets.map((pet) => pet.plannedMinutes));
  return (
    <Card className={`${cardClass} gap-0 p-0`}>
      <PressableFeedback
        className="flex-row items-center gap-3 rounded-[22px] px-4 py-3"
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`${title}${week.isCurrent ? ', so far' : ''}, ${total}${week.leadPets.length ? `, ${copy.lead.toLowerCase()}: ${week.leadPets.map((pet) => pet.name).join(', ')}` : ''}`}
        onPress={onToggle}
      >
        <View className="flex-1 gap-1">
          <Typography className="text-base font-bold">
            {title}
            {week.isCurrent ? ' · so far' : ''}
          </Typography>
          <View className="flex-row flex-wrap items-center gap-x-3 gap-y-1">
            <Typography className="text-muted text-sm">{total}</Typography>
            {week.leadPets.map((pet) => (
              <View key={pet.petId} className="max-w-full flex-row items-center gap-1.5">
                <CompanionLeadIcon size={15} strokeWidth={1.8} color={penPaint.crown} aria-hidden />
                <Typography className="text-pen-honey-ink shrink text-sm font-semibold">
                  {pet.name}
                </Typography>
              </View>
            ))}
          </View>
        </View>
        <Chevron size={18} strokeWidth={1.8} color={penPaint.outline} aria-hidden />
      </PressableFeedback>
      {open && (
        <View className="border-pen-line gap-3.5 border-t px-4 pt-3.5 pb-4">
          {week.pets.map((pet) => (
            <PetTimeRow key={pet.petId} pet={pet} sleeping={pet.napping} maxPlanned={maxPlanned} />
          ))}
          <View className="border-pen-line gap-2 border-t pt-3">
            <Typography.Heading type="h3" className="text-sm font-bold">
              Finished tasks
            </Typography.Heading>
            {week.finishedTasks.length ? (
              week.finishedTasks.map((task) => (
                <View key={task.id} className="flex-row items-start gap-2">
                  <Check
                    size={15}
                    strokeWidth={1.8}
                    color={penPaint.outline}
                    style={{ marginTop: 3 }}
                    aria-hidden
                  />
                  <View className="flex-1">
                    <Typography className="text-sm">{task.title}</Typography>
                    <Typography className="text-muted text-xs">{names.get(task.petId)}</Typography>
                  </View>
                </View>
              ))
            ) : (
              <Typography className="text-muted text-sm">No tasks finished this week.</Typography>
            )}
          </View>
        </View>
      )}
    </Card>
  );
}

function PetTimeRow({
  pet,
  label,
  maxPlanned,
  sleeping,
}: {
  pet: HistoryPet;
  label?: string;
  maxPlanned: number;
  sleeping: boolean;
}) {
  const penPaint = usePenPaint();
  return (
    <View
      className={`flex-row items-center gap-2.5 px-2 ${sleeping ? 'bg-pen-sleep rounded-xl py-2' : ''}`}
    >
      <View
        className={`w-10 items-center justify-center ${sleeping ? 'opacity-60' : ''}`}
        aria-hidden
      >
        {pet.animal ? (
          <PetSprite animal={pet.animal} identity={pet} size={40} sleeping={sleeping} />
        ) : (
          <CompanionWeightIcon size={22} strokeWidth={1.8} color={penPaint.sleeping} />
        )}
      </View>
      <View className="min-w-0 flex-1 gap-1">
        <View className="flex-row flex-wrap items-center gap-x-2 gap-y-0.5">
          <Typography
            className={`shrink text-sm font-bold ${sleeping ? 'text-pen-sleep-ink' : ''}`}
          >
            {pet.name}
          </Typography>
          {sleeping && (
            <CompanionRestIcon
              size={13}
              strokeWidth={1.8}
              color={penPaint.sleeping}
              accessibilityLabel="Inactive"
            />
          )}
        </View>
        {label && (
          <Typography className={`${sleeping ? 'text-pen-sleep-ink' : 'text-muted'} text-xs`}>
            {label}
          </Typography>
        )}
        <CareComparisonBar
          animal={pet.animal}
          planned={pet.plannedMinutes}
          given={pet.actualMinutes}
          maxPlanned={maxPlanned}
          sleeping={sleeping}
        />
      </View>
    </View>
  );
}
