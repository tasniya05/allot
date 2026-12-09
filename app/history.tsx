import * as Haptics from 'expo-haptics';
import { Stack, router } from 'expo-router';
import {
  Button,
  Card,
  PressableFeedback,
  Skeleton,
  Typography,
  useThemeColor,
} from 'heroui-native';
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Crown,
  Moon,
  PawPrint,
} from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { FlatList, View } from 'react-native';

import { PetSprite } from '@/components/PetSprite';
import { Screen } from '@/components/ui/Screen';
import { formatMinutes } from '@/lib/care';
import {
  getEstimateAccuracy,
  getPetTrends,
  getWeekHistory,
  type HistoryPet,
  type HistoryWeek,
} from '@/lib/history';
import { usePenSession } from '@/lib/penSession';
import { penPaint } from '@/lib/penTheme';

const cardClass = 'bg-pen-paper border-pen-line rounded-[22px] border p-4 shadow-none';
const weekDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });
const weekDateWithYear = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

export default function HistoryScreen({ showHeader = true }: { showHeader?: boolean }) {
  const { state, data, retry } = usePenSession();
  const [background, foreground] = useThemeColor(['background', 'foreground']);
  const weeks = useMemo(() => (data ? getWeekHistory(data) : []), [data]);
  const guesses = useMemo(() => (data ? getEstimateAccuracy(data) : null), [data]);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const completed = weeks.filter((week) => !week.isCurrent).slice(0, 4);
  const newestYear = weeks[0] ? new Date(weeks[0].weekStartDate).getFullYear() : 0;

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
                  <Button.Label>Pen</Button.Label>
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
        <FlatList
          className="mx-auto w-full max-w-[460px] flex-1"
          contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 28 }}
          showsVerticalScrollIndicator={false}
          data={weeks}
          keyExtractor={(week) => week.weekStartDate}
          ItemSeparatorComponent={() => <View className="h-2.5" />}
          ListHeaderComponent={
            <View className="gap-4">
              <Typography.Heading
                accessibilityRole="header"
                className="text-[29px] leading-9 font-extrabold tracking-[-0.7px]"
              >
                Where my time went
              </Typography.Heading>
              {completed.length ? <LastWeeks weeks={completed} /> : <FirstWeek />}
              {guesses && <Guesses accuracy={guesses} />}
              {weeks.length > 0 && (
                <Typography.Heading type="h2" className="mt-2 mb-2.5 text-lg font-bold">
                  Weeks
                </Typography.Heading>
              )}
            </View>
          }
          renderItem={({ item: week }) => {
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

function FirstWeek() {
  return (
    <Card className="bg-pen-sleep gap-2.5 rounded-[22px] p-5 shadow-none">
      <BookOpen size={23} strokeWidth={1.8} color={penPaint.sleeping} aria-hidden />
      <Typography className="text-pen-sleep-ink text-base font-semibold">
        Your history starts here. Check back after Sunday.
      </Typography>
    </Card>
  );
}

function LastWeeks({ weeks }: { weeks: HistoryWeek[] }) {
  const trends = [...getPetTrends(weeks).values()];
  const leaders = weeks.flatMap(({ leadPet }) =>
    leadPet && leadPet.plannedMinutes > 0 ? [leadPet] : [],
  );
  const leadShares = leaders.filter((pet) => pet.actualMinutes + 1e-9 >= pet.plannedMinutes).length;
  const most = trends.find(
    (pet) =>
      pet.actualMinutes > 0 &&
      trends.every((other) => other === pet || pet.actualMinutes > other.actualMinutes),
  );
  const total = trends.reduce((sum, pet) => sum + pet.actualMinutes, 0);
  const headline =
    leaders.length > 0 && leadShares > 0
      ? `Your lead got its share ${leadShares} of ${leaders.length} ${leaders.length === 1 ? 'week' : 'weeks'}${leaders.length < weeks.length ? ' with a lead' : ''}.`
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
        {trends.length > 0 && (
          <View className="flex-row flex-wrap gap-x-4 gap-y-1">
            <View className="flex-row items-center gap-1.5">
              <View className="bg-pen-sleep-ink h-1.5 w-4 rounded-full" />
              <Typography className="text-muted text-xs">Planned</Typography>
            </View>
            <View className="flex-row items-center gap-1.5">
              <View className="bg-accent h-1.5 w-4 rounded-full" />
              <Typography className="text-muted text-xs">Logged</Typography>
            </View>
          </View>
        )}
      </View>
      {trends.map((pet) => {
        const nap =
          weeks.length === 1
            ? `${pet.name} napped that week`
            : `${pet.name} napped ${pet.nappingWeeks} of ${weeks.length} weeks`;
        const line =
          pet.percentageOfPlan !== null
            ? `${pet.name} got ${Math.round(pet.percentageOfPlan)}% of its plan`
            : pet.nappingWeeks > 0 && !pet.actualMinutes
              ? nap
              : `${formatMinutes(pet.actualMinutes)} logged · No time planned`;
        return (
          <PetTimeRow
            key={pet.petId}
            pet={pet}
            label={line}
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
  const start = new Date(week.weekStartDate);
  const dateLabel = (start.getFullYear() === newestYear ? weekDate : weekDateWithYear).format(
    start,
  );
  const title = `Week of ${dateLabel}`;
  const total = `${formatMinutes(week.actualMinutes)} of ${formatMinutes(week.weeklyHours * 60)}`;
  const Chevron = open ? ChevronUp : ChevronDown;
  const names = new Map(week.pets.map((pet) => [pet.petId, pet.name]));
  return (
    <Card className={`${cardClass} gap-0 p-0`}>
      <PressableFeedback
        className="flex-row items-center gap-3 rounded-[22px] px-4 py-3"
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`${title}${week.isCurrent ? ', so far' : ''}, ${total}${week.leadPet ? `, lead: ${week.leadPet.name}` : ''}`}
        onPress={onToggle}
      >
        <View className="flex-1 gap-1">
          <Typography className="text-base font-bold">
            {title}
            {week.isCurrent ? ' · so far' : ''}
          </Typography>
          <View className="flex-row flex-wrap items-center gap-x-3 gap-y-1">
            <Typography className="text-muted text-sm">{total}</Typography>
            {week.leadPet && (
              <View className="max-w-full flex-row items-center gap-1.5">
                <Crown size={15} strokeWidth={1.8} color={penPaint.crown} aria-hidden />
                <Typography className="text-pen-honey-ink shrink text-sm font-semibold">
                  {week.leadPet.name}
                </Typography>
              </View>
            )}
          </View>
        </View>
        <Chevron size={18} strokeWidth={1.8} color={penPaint.outline} aria-hidden />
      </PressableFeedback>
      {open && (
        <View className="border-pen-line gap-3.5 border-t px-4 pt-3.5 pb-4">
          {week.pets.map((pet) => (
            <PetTimeRow
              key={pet.petId}
              pet={pet}
              sleeping={pet.napping}
              label={`${formatMinutes(pet.actualMinutes)} logged · ${formatMinutes(pet.plannedMinutes)} planned`}
            />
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
  sleeping,
}: {
  pet: HistoryPet;
  label: string;
  sleeping: boolean;
}) {
  const scale = Math.max(1, pet.plannedMinutes, pet.actualMinutes);
  return (
    <View
      className={`flex-row items-center gap-2.5 ${sleeping ? 'bg-pen-sleep rounded-xl p-2' : ''}`}
    >
      <View
        className={`w-10 items-center justify-center ${sleeping ? 'opacity-60' : ''}`}
        aria-hidden
      >
        {pet.animal ? (
          <PetSprite animal={pet.animal} size={40} sleeping={sleeping} />
        ) : (
          <PawPrint size={22} strokeWidth={1.8} color={penPaint.sleeping} />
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
            <Moon
              size={13}
              strokeWidth={1.8}
              color={penPaint.sleeping}
              accessibilityLabel="Napping"
            />
          )}
        </View>
        <Typography className={`${sleeping ? 'text-pen-sleep-ink' : 'text-muted'} text-xs`}>
          {label}
        </Typography>
        <View className="mt-0.5 gap-1" aria-hidden>
          <View className="bg-pen-track h-1 rounded-full">
            <View
              className="bg-pen-sleep-ink h-full rounded-full"
              style={{ width: `${(pet.plannedMinutes / scale) * 100}%` }}
            />
          </View>
          <View className="bg-pen-track h-1 rounded-full">
            <View
              className={`${sleeping ? 'bg-pen-sleep-ink' : 'bg-accent'} h-full rounded-full`}
              style={{ width: `${(pet.actualMinutes / scale) * 100}%` }}
            />
          </View>
        </View>
      </View>
    </View>
  );
}
