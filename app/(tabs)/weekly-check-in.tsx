import * as Haptics from 'expo-haptics';
import { Redirect, router } from 'expo-router';
import { Button, LinkButton, Skeleton, Spinner, Switch, Typography } from 'heroui-native';
import { Moon } from 'lucide-react-native';
import { CompanionWeightIcon } from '@/components/CompanionMarks';
import { useRef, useState, type ReactNode } from 'react';
import { FlatList, ScrollView, View } from 'react-native';

import { CareComparisonBar } from '@/components/CareComparisonBar';
import { CheckInCelebration } from '@/components/CheckInCelebration';
import { CheckInDayDialog, checkInDayNotice } from '@/components/CheckInDayDialog';
import { PetSprite } from '@/components/PetSprite';
import { getLeadChangeNotes, ShareEditorFields } from '@/components/ShareEditor';
import { Screen } from '@/components/ui/Screen';
import { MAX_ACTIVE_PETS, type AllotData, type Pet } from '@/lib/allotStore';
import { chooseLead, getWeekSummary, setNoLead } from '@/lib/care';
import { usePenSession } from '@/lib/penSession';
import { usePenPaint } from '@/lib/penTheme';
import { useThemePack } from '@/lib/themes/useThemePack';
import { companionLimitMessage } from '@/lib/themes';
import { formatWeekRange } from '@/lib/usePen';
import {
  checkInDraft,
  finishCheckIn,
  getDueCheckIn,
  getWeekRecord,
  shouldShowCheckIn,
} from '@/lib/weekPlan';

const frameClass = 'mx-auto w-full max-w-[460px] flex-1 px-5 pb-4';

export default function WeeklyCheckInScreen() {
  const { state, data, demo, retry, saveDisplayedPen } = usePenSession();
  if (state.status === 'setup') return <Redirect href="/" />;

  return (
    <Screen>
      {state.status === 'loading' && (
        <View
          className="mx-auto w-full max-w-[460px] gap-3 px-5 pt-5"
          accessibilityLabel="Loading check-in"
        >
          <Skeleton className="h-16 rounded-2xl" />
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-24 rounded-2xl" />
        </View>
      )}
      {state.status === 'error' && (
        <View className="items-center gap-3 px-5 pt-6">
          <Typography accessibilityRole="alert">Couldn’t load your weekly check-in.</Typography>
          <Button onPress={retry}>
            <Button.Label>Try again</Button.Label>
          </Button>
        </View>
      )}
      {state.status === 'ready' && data && (
        <CheckInEntry
          key={`${data.settings.weekStartDate}:${demo ? 'demo' : 'pen'}`}
          data={data}
          date={state.date}
          save={saveDisplayedPen}
        />
      )}
    </Screen>
  );
}

function CheckInEntry({
  data,
  date,
  save,
}: {
  data: AllotData;
  date: Date;
  save: (data: AllotData) => Promise<void>;
}) {
  const penPaint = usePenPaint();
  const [startedWeek, setStartedWeek] = useState<string | null>(null);
  const [dayOpen, setDayOpen] = useState(false);
  const week = startedWeek ?? getDueCheckIn(data, date)?.week;
  const pending = data.settings.pendingCheckInDay;
  const currentDone = getWeekRecord(data.weekRecords, data.settings.weekStartDate)?.checkInDone;
  const nextDay = (currentDone ? pending?.day : undefined) ?? data.settings.checkInDay;
  const dayLink = (
    <LinkButton size="sm" className="min-h-11 self-center" onPress={() => setDayOpen(true)}>
      <LinkButton.Label>Change check-in day</LinkButton.Label>
    </LinkButton>
  );

  return (
    <>
      {week ? (
        <CheckInFlow
          key={week}
          week={week}
          data={data}
          date={date}
          dayLink={dayLink}
          save={async (next) => {
            setStartedWeek(week);
            await save(next);
          }}
          onDone={() => {
            setStartedWeek(null);
            router.navigate('/');
          }}
        />
      ) : (
        <ScrollView contentContainerClassName="mx-auto w-full max-w-[460px] flex-grow justify-center px-5 py-6">
          <View className="bg-pen-sleep items-center gap-4 rounded-[26px] px-5 py-8">
            <Moon aria-hidden size={28} strokeWidth={1.8} color={penPaint.sleeping} />
            <Typography.Heading className="text-pen-sleep-ink text-center text-[29px] leading-9 font-extrabold tracking-[-0.7px]">
              Next check-in: {nextDay}
            </Typography.Heading>
            {pending && (
              <Typography className="text-pen-sleep-ink text-center text-sm">
                {checkInDayNotice(pending.day)}
              </Typography>
            )}
            <Button size="lg" onPress={() => setStartedWeek(data.settings.weekStartDate)}>
              <Button.Label>Check in early</Button.Label>
            </Button>
          </View>
          {dayLink}
        </ScrollView>
      )}
      {dayOpen && <CheckInDayDialog data={data} save={save} onClose={() => setDayOpen(false)} />}
    </>
  );
}

function CheckInFlow({
  data,
  date,
  week,
  dayLink,
  save,
  onDone,
}: {
  data: AllotData;
  date: Date;
  week: string;
  dayLink: ReactNode;
  save: (data: AllotData) => Promise<void>;
  onDone: () => void;
}) {
  const { copy, id: theme } = useThemePack();
  const penPaint = usePenPaint();
  const headings = [
    'How did the week go?',
    theme === 'pets' ? 'Who’s napping?' : `Active ${copy.companions}`,
    `${copy.lead} for next week`,
  ];
  const [pets, setPets] = useState(() => checkInDraft(data, week));
  const [step, setStep] = useState(0);
  const [notes, setNotes] = useState<string[]>([]);
  const [warning, setWarning] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const savingRef = useRef(false);

  function togglePet(pet: Pet, awake: boolean) {
    setWarning('');
    if (awake && pets.filter((item) => item.status === 'active').length >= MAX_ACTIVE_PETS) {
      setWarning(companionLimitMessage(copy));
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    setPets(
      pets.map((entry): Pet =>
        entry.id === pet.id
          ? { ...entry, status: awake ? 'active' : 'hibernating', isLead: false }
          : entry,
      ),
    );
    void Haptics.selectionAsync();
  }

  function goToStep(next: number) {
    if (next === 2) {
      const lead = pets.find((pet) => pet.status === 'active' && pet.isLead);
      const adjusted = lead ? chooseLead(pets, lead.id) : setNoLead(pets);
      setNotes(getLeadChangeNotes(pets, adjusted, copy));
      setPets(adjusted);
    }
    setWarning('');
    setSaveError(false);
    setStep(next);
  }

  async function finish() {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    setSaveError(false);
    try {
      await save(finishCheckIn(data, pets, week, new Date()));
      setSaved(true);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      setSaveError(true);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  if (saved) {
    return (
      <View className={frameClass}>
        <CheckInCelebration pets={pets} onDone={onDone} />
      </View>
    );
  }

  return (
    <View className={frameClass}>
      <View className="gap-3 pt-3 pb-4">
        <View
          accessible
          accessibilityLabel={`Step ${step + 1} of ${headings.length}`}
          className="flex-row items-center gap-1.5"
        >
          {headings.map((heading, index) => (
            <View
              key={heading}
              className={`size-2.5 rounded-full ${step === index ? 'bg-accent' : index < step ? 'bg-pen-rose' : 'bg-pen-track'}`}
            />
          ))}
        </View>
        <Typography.Heading
          accessibilityRole="header"
          accessibilityLiveRegion="polite"
          className="text-[29px] leading-9 font-extrabold tracking-[-0.7px]"
        >
          {headings[step]}
        </Typography.Heading>
      </View>
      {step === 0 && <WeekReview data={data} week={week} dayLink={dayLink} />}
      {step === 1 && (
        <FlatList
          className="flex-1"
          data={pets}
          keyExtractor={(pet) => pet.id}
          showsVerticalScrollIndicator={false}
          ItemSeparatorComponent={() => <View className="h-2" />}
          ListEmptyComponent={
            <Typography className="text-muted py-6 text-center">
              No {copy.companions} to review yet.
            </Typography>
          }
          renderItem={({ item }) => (
            <View className="bg-pen-paper border-pen-line flex-row items-center gap-2.5 rounded-[18px] border px-3 py-2">
              <View aria-hidden>
                <PetSprite
                  animal={item.animal}
                  identity={item}
                  size={46}
                  sleeping={item.status === 'hibernating'}
                />
              </View>
              <View className="flex-1">
                <Typography className="text-base font-bold">{item.name}</Typography>
                <Typography className="text-muted text-xs font-semibold">
                  {item.status === 'active'
                    ? theme === 'pets'
                      ? 'Awake'
                      : 'Active'
                    : copy.hibernated}
                </Typography>
              </View>
              <Switch
                testID={`check-in-awake-${item.id}`}
                accessibilityLabel={`Keep ${item.name} active`}
                isSelected={item.status === 'active'}
                onSelectedChange={(awake) => togglePet(item, awake)}
              >
                <Switch.Thumb />
              </Switch>
            </View>
          )}
        />
      )}
      {step === 2 && (
        <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
          <ShareEditorFields
            pets={pets}
            weeklyHours={data.settings.weeklyHours}
            disabled={saving}
            initialNotes={notes}
            onChange={setPets}
            showShareHeading
          />
        </ScrollView>
      )}
      <View className="gap-2 pt-3">
        {(warning || saveError) && (
          <Typography
            accessibilityRole="alert"
            className="bg-pen-rose-wash text-pen-rose-ink rounded-xl px-3 py-2 text-sm"
          >
            {warning || 'Couldn’t save your plan. Try again.'}
          </Typography>
        )}
        <View className="flex-row gap-2">
          {(step > 0 || !shouldShowCheckIn(data, date)) && (
            <Button
              size="lg"
              variant="outline"
              className="border-pen-line flex-1"
              onPress={() => (step > 0 ? goToStep(step - 1) : onDone())}
              isDisabled={saving}
              testID="check-in-back"
            >
              <Button.Label>{step > 0 ? 'Back' : 'Cancel'}</Button.Label>
            </Button>
          )}
          <Button
            size="lg"
            className="flex-[2] px-3"
            isDisabled={saving}
            testID="check-in-next"
            onPress={() => (step === 2 ? void finish() : goToStep(step + 1))}
          >
            {saving && <Spinner size="sm" color={penPaint.onAccent} />}
            <Button.Label>
              {step === 2 ? (saving ? 'Saving…' : 'Finish check-in') : 'Continue'}
            </Button.Label>
          </Button>
        </View>
      </View>
    </View>
  );
}

function WeekReview({
  data,
  week,
  dayLink,
}: {
  data: AllotData;
  week: string;
  dayLink: ReactNode;
}) {
  const penPaint = usePenPaint();
  const { copy } = useThemePack();
  const record = getWeekRecord(data.weekRecords, week);
  const summary = record
    ? getWeekSummary(record, data.pets, data.careLogs, {
        companion: copy.companion,
        lead: copy.lead.toLowerCase(),
      })
    : null;
  const maxPlanned = Math.max(0, ...Object.values(record?.plannedMinutes ?? {}));
  return (
    <FlatList
      className="flex-1"
      data={summary?.entries ?? []}
      keyExtractor={({ pet }) => pet.id}
      showsVerticalScrollIndicator={false}
      ListHeaderComponent={
        <View className="bg-pen-sleep mb-3 gap-1.5 rounded-[22px] px-4 py-3.5">
          <View className="flex-row items-center gap-2">
            <Moon size={15} strokeWidth={1.8} color={penPaint.sleeping} />
            <Typography className="text-pen-sleep-ink text-sm font-bold">
              {formatWeekRange(week, record?.weekEndDate)}
            </Typography>
          </View>
          <Typography className="text-pen-sleep-ink text-base font-semibold">
            {summary?.message ?? 'There’s no saved plan for this week.'}
          </Typography>
        </View>
      }
      ListEmptyComponent={
        <View className="items-center gap-2 py-6">
          <CompanionWeightIcon size={22} strokeWidth={1.8} color={penPaint.outline} />
          <Typography className="text-muted text-center">
            Your weekly plan will appear here.
          </Typography>
        </View>
      }
      ListFooterComponent={
        <View className="mt-2 flex-row flex-wrap justify-center gap-x-3">
          <LinkButton size="sm" className="min-h-11" onPress={() => router.push('/history')}>
            <LinkButton.Label>See all weeks</LinkButton.Label>
          </LinkButton>
          {dayLink}
        </View>
      }
      ItemSeparatorComponent={() => <View className="h-2" />}
      renderItem={({ item: { pet, planned, given } }) => (
        <View className="bg-pen-paper border-pen-line flex-row items-center gap-3 rounded-[18px] border px-3 py-3">
          <View aria-hidden>
            <PetSprite animal={pet.animal} identity={pet} size={52} sleeping={!planned} />
          </View>
          <View className="min-w-0 flex-1 gap-1.5">
            <Typography className="text-base font-bold">{pet.name}</Typography>
            <CareComparisonBar
              animal={pet.animal}
              planned={planned}
              given={given}
              maxPlanned={maxPlanned}
            />
          </View>
        </View>
      )}
    />
  );
}
