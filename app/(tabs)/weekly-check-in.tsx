import * as Haptics from 'expo-haptics';
import { Redirect, router } from 'expo-router';
import { Button, LinkButton, Skeleton, Spinner, Switch, Typography } from 'heroui-native';
import { Moon, PawPrint } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { FlatList, ScrollView, View } from 'react-native';

import { CheckInCelebration } from '@/components/CheckInCelebration';
import { PetSprite } from '@/components/PetSprite';
import { getLeadChangeNotes, ShareEditorFields } from '@/components/ShareEditor';
import { Screen } from '@/components/ui/Screen';
import { MAX_ACTIVE_PETS, PET_LIMIT_MESSAGE, type AllotData, type Pet } from '@/lib/allotStore';
import { chooseLead, formatMinutes, getWeekSummary, setNoLead } from '@/lib/care';
import { usePenSession } from '@/lib/penSession';
import { penPaint } from '@/lib/penTheme';
import { formatWeekRange } from '@/lib/usePen';
import {
  checkInDraft,
  finishCheckIn,
  getCheckInWeek,
  getWeekRecord,
  shouldShowCheckIn,
} from '@/lib/weekPlan';

const HEADINGS = ['How did the week go?', "Who's napping?", 'Who leads next week?'];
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
  const [startedWeek, setStartedWeek] = useState<string | null>(null);
  const week = startedWeek ?? (shouldShowCheckIn(data, date) ? getCheckInWeek(date) : null);

  if (week) {
    return (
      <CheckInFlow
        key={week}
        week={week}
        data={data}
        date={date}
        save={async (next) => {
          setStartedWeek(week);
          await save(next);
        }}
        onDone={() => {
          setStartedWeek(null);
          router.navigate('/');
        }}
      />
    );
  }

  return (
    <ScrollView contentContainerClassName="mx-auto w-full max-w-[460px] flex-grow justify-center px-5 py-6">
      <View className="bg-pen-sleep items-center gap-4 rounded-[26px] px-5 py-8">
        <Moon aria-hidden size={28} strokeWidth={1.8} color={penPaint.sleeping} />
        <Typography.Heading className="text-pen-sleep-ink text-center text-[29px] leading-9 font-extrabold tracking-[-0.7px]">
          Next check-in: Sunday
        </Typography.Heading>
        <Button size="lg" onPress={() => setStartedWeek(data.settings.weekStartDate)}>
          <Button.Label>Check in early</Button.Label>
        </Button>
      </View>
    </ScrollView>
  );
}

function CheckInFlow({
  data,
  date,
  week,
  save,
  onDone,
}: {
  data: AllotData;
  date: Date;
  week: string;
  save: (data: AllotData) => Promise<void>;
  onDone: () => void;
}) {
  const [pets, setPets] = useState(() => checkInDraft(data, date, week));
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
      setWarning(PET_LIMIT_MESSAGE);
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
      setNotes(getLeadChangeNotes(pets, adjusted));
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
          accessibilityLabel={`Step ${step + 1} of ${HEADINGS.length}`}
          className="flex-row items-center gap-1.5"
        >
          {HEADINGS.map((heading, index) => (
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
          {HEADINGS[step]}
        </Typography.Heading>
        {step === 0 && (
          <Typography className="text-muted text-xs font-semibold">
            Bar = care given · | = your plan
          </Typography>
        )}
      </View>
      {step === 0 && <WeekReview data={data} week={week} />}
      {step === 1 && (
        <FlatList
          className="flex-1"
          data={pets}
          keyExtractor={(pet) => pet.id}
          showsVerticalScrollIndicator={false}
          ItemSeparatorComponent={() => <View className="h-2" />}
          ListEmptyComponent={
            <Typography className="text-muted py-6 text-center">No pets to tuck in yet.</Typography>
          }
          renderItem={({ item }) => (
            <View className="bg-pen-paper border-pen-line flex-row items-center gap-2.5 rounded-[18px] border px-3 py-2">
              <View aria-hidden>
                <PetSprite
                  animal={item.animal}
                  size={46}
                  sleeping={item.status === 'hibernating'}
                />
              </View>
              <View className="flex-1">
                <Typography className="text-base font-bold">{item.name}</Typography>
                <Typography className="text-muted text-xs font-semibold">
                  {item.status === 'active' ? 'Awake' : 'Napping'}
                </Typography>
              </View>
              <Switch
                testID={`check-in-awake-${item.id}`}
                accessibilityLabel={`Keep ${item.name} awake`}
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
            {saving && <Spinner size="sm" color={penPaint.cream} />}
            <Button.Label>
              {step === 2 ? (saving ? 'Saving…' : 'Finish check-in') : 'Continue'}
            </Button.Label>
          </Button>
        </View>
      </View>
    </View>
  );
}

function WeekReview({ data, week }: { data: AllotData; week: string }) {
  const record = getWeekRecord(data.weekRecords, week);
  const summary = record ? getWeekSummary(record, data.pets, data.careLogs) : null;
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
              {formatWeekRange(new Date(week))}
            </Typography>
          </View>
          <Typography className="text-pen-sleep-ink text-base font-semibold">
            {summary?.message ?? 'There’s no saved plan for this week.'}
          </Typography>
        </View>
      }
      ListEmptyComponent={
        <View className="items-center gap-2 py-6">
          <PawPrint size={22} strokeWidth={1.8} color={penPaint.outline} />
          <Typography className="text-muted text-center">
            Pets in your weekly plan will appear here.
          </Typography>
        </View>
      }
      ListFooterComponent={
        <LinkButton
          size="sm"
          className="mt-2 min-h-11 self-center"
          onPress={() => router.push('/history')}
        >
          <LinkButton.Label>See all weeks</LinkButton.Label>
        </LinkButton>
      }
      ItemSeparatorComponent={() => <View className="h-2" />}
      renderItem={({ item: { pet, planned, given, plannedPercent, givenPercent } }) => (
        <View className="bg-pen-paper border-pen-line flex-row items-center gap-3 rounded-[18px] border px-3 py-3">
          <View aria-hidden>
            <PetSprite animal={pet.animal} size={52} sleeping={!planned} />
          </View>
          <View className="flex-1 gap-1.5">
            <Typography className="text-base font-bold">{pet.name}</Typography>
            <Typography className="text-muted text-xs font-semibold">{`Planned ${formatMinutes(planned)} · Gave ${formatMinutes(given)}`}</Typography>
            <View aria-hidden className="bg-pen-track mx-0.5 my-1 h-2 rounded-full">
              <View
                className="h-full rounded-full"
                style={{ width: `${givenPercent}%`, backgroundColor: penPaint[pet.animal] }}
              />
              <View
                className="bg-foreground absolute -top-1 -bottom-1 w-0.5 rounded-full"
                style={{ left: `${plannedPercent}%`, marginLeft: -1 }}
              />
            </View>
          </View>
        </View>
      )}
    />
  );
}
