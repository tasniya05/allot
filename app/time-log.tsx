import * as Haptics from 'expo-haptics';
import { Redirect, Stack, router } from 'expo-router';
import { Button, Skeleton, Typography, useThemeColor } from 'heroui-native';
import { Clock3 } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { ScrollView, SectionList, View } from 'react-native';

import { CareLogEditor, type CareLogSelection } from '@/components/CareLogEditor';
import { CareLogRow } from '@/components/CareLogRow';
import { Screen } from '@/components/ui/Screen';
import type { CareLog } from '@/lib/allotStore';
import { getCareLogWeeks } from '@/lib/careLogs';
import { usePenSession } from '@/lib/penSession';
import { usePenPaint } from '@/lib/penTheme';
import { getDisplayName } from '@/lib/themes';
import { formatWeekRange } from '@/lib/usePen';

export default function TimeLogScreen() {
  const { state, data, retry } = usePenSession();
  const [background, foreground] = useThemeColor(['background', 'foreground']);
  const { outline } = usePenPaint();
  const [filter, setFilter] = useState<string | null>(null);
  const [selection, setSelection] = useState<CareLogSelection | null>(null);
  const weeks = useMemo(() => (data ? getCareLogWeeks(data) : []), [data]);
  const { names, taskTitles } = useMemo(() => {
    const companionNames = new Map<string, string>();
    const titles = new Map<string, string>();
    if (data) {
      for (const pet of data.pets)
        companionNames.set(pet.id, getDisplayName(pet, data.settings.companionTheme));
      for (const log of data.careLogs) {
        if (!companionNames.has(log.petId))
          companionNames.set(log.petId, log.petName ?? 'Former companion');
      }
      for (const task of data.tasks) titles.set(task.id, task.title);
    }
    return { names: companionNames, taskTitles: titles };
  }, [data]);
  const active = filter !== null && names.has(filter) ? filter : null;
  const sections =
    active === null
      ? weeks
      : weeks
          .map((week) => ({ ...week, data: week.data.filter((log) => log.petId === active) }))
          .filter((week) => week.data.length);

  if (state.status === 'setup') return <Redirect href="/" />;
  function choose(next: string | null) {
    if (next !== active) void Haptics.selectionAsync();
    setFilter(next);
  }

  return (
    <Screen>
      <Stack.Screen
        options={{
          title: 'Time log',
          headerStyle: { backgroundColor: background },
          headerTintColor: foreground,
          headerShadowVisible: false,
          contentStyle: { backgroundColor: background },
          headerRight: ({ canGoBack }) =>
            canGoBack ? null : (
              <Button size="sm" variant="ghost" onPress={() => router.replace('/settings')}>
                <Button.Label>Settings</Button.Label>
              </Button>
            ),
        }}
      />
      {state.status === 'loading' ? (
        <View
          className="mx-auto w-full max-w-[460px] gap-3 px-5 pt-4"
          accessibilityLabel="Loading time log"
        >
          <Skeleton className="h-10 w-3/4 rounded-full" />
          <Skeleton className="h-14 rounded-[15px]" />
          <Skeleton className="h-14 rounded-[15px]" />
        </View>
      ) : state.status === 'error' ? (
        <View className="items-center gap-3 px-5 pt-6">
          <Typography accessibilityRole="alert">Couldn’t load your time log.</Typography>
          <Button onPress={retry}>
            <Button.Label>Try again</Button.Label>
          </Button>
        </View>
      ) : (
        <View className="mx-auto w-full max-w-[460px] flex-1">
          {names.size > 0 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ flexGrow: 0 }}
              contentContainerStyle={{ gap: 8, paddingHorizontal: 20, paddingVertical: 10 }}
            >
              <FilterChip label="All" selected={active === null} onPress={() => choose(null)} />
              {[...names].map(([id, name]) => (
                <FilterChip
                  key={id}
                  label={name}
                  selected={active === id}
                  onPress={() => choose(id)}
                />
              ))}
            </ScrollView>
          )}
          <SectionList<CareLog, (typeof weeks)[number]>
            className="flex-1"
            contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 28 }}
            sections={sections}
            stickySectionHeadersEnabled={false}
            keyExtractor={(log) => log.id}
            renderSectionHeader={({ section }) => (
              <Typography.Heading type="h2" className="mt-4 mb-2 text-lg font-bold">
                {formatWeekRange(section.weekStartDate, section.weekEndDate)},{' '}
                {new Date(section.weekStartDate).getFullYear()}
              </Typography.Heading>
            )}
            ItemSeparatorComponent={() => <View className="h-2" />}
            renderItem={({ item }) => (
              <CareLogRow
                log={item}
                companionName={names.get(item.petId)}
                taskTitle={
                  item.taskTitle ?? (item.taskId ? taskTitles.get(item.taskId) : undefined)
                }
                onPress={() => setSelection({ log: item })}
              />
            )}
            ListEmptyComponent={
              <View className="items-center gap-3 px-2 pt-10">
                <Clock3 size={25} color={outline} strokeWidth={1.8} aria-hidden />
                <Typography className="text-center">
                  {active === null
                    ? 'Time you log will appear here.'
                    : 'No time logged for this companion.'}
                </Typography>
                <Button
                  variant="outline"
                  onPress={() => (active === null ? router.dismissTo('/') : choose(null))}
                >
                  <Button.Label>{active === null ? 'Go to Home' : 'Clear filter'}</Button.Label>
                </Button>
              </View>
            }
          />
        </View>
      )}
      <CareLogEditor selection={selection} onClose={() => setSelection(null)} />
    </Screen>
  );
}

function FilterChip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Button
      size="sm"
      variant={selected ? 'primary' : 'outline'}
      className="min-h-11 max-w-[180px] rounded-full px-4"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
    >
      <Button.Label className="shrink" numberOfLines={1}>
        {label}
      </Button.Label>
    </Button>
  );
}
