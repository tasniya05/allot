import * as Haptics from 'expo-haptics';
import { Redirect, Stack, router, useNavigation } from 'expo-router';
import {
  Button,
  Label,
  LinkButton,
  Radio,
  RadioGroup,
  Skeleton,
  Spinner,
  Switch,
  Typography,
  useThemeColor,
} from 'heroui-native';
import { Moon, PawPrint } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { FlatList, ScrollView, View } from 'react-native';

import { CheckInCelebration } from '@/components/CheckInCelebration';
import { PetSprite } from '@/components/PetSprite';
import { ShareEditorFields } from '@/components/ShareEditor';
import { Screen } from '@/components/ui/Screen';
import { MAX_ACTIVE_PETS, PET_LIMIT_MESSAGE, type AllotData, type Pet } from '@/lib/allotStore';
import { findPetAboveLead, formatMinutes, getWeekSummary, promotePet } from '@/lib/care';
import { usePenSession } from '@/lib/penSession';
import { penPaint } from '@/lib/penTheme';
import { formatWeekRange } from '@/lib/usePen';
import { checkInDraft, finishCheckIn, getCheckInWeek, getWeekRecord } from '@/lib/weekPlan';

const HEADINGS = ['How did the week go?', 'Who leads next week?', "Who's napping?"];
const NO_LEAD = 'no-lead';

function returnToPen() {
  router.dismissTo('/');
}

export default function WeeklyCheckInScreen() {
  const { state, data, retry, saveDisplayedPen } = usePenSession();
  const [background, foreground] = useThemeColor(['background', 'foreground']);
  if (state.status === 'setup') return <Redirect href="/" />;

  return (
    <Screen>
      <Stack.Screen
        options={{
          title: 'Weekly check-in',
          headerStyle: { backgroundColor: background },
          headerTintColor: foreground,
          headerShadowVisible: false,
          contentStyle: { backgroundColor: background },
          headerRight: ({ canGoBack }) =>
            canGoBack ? null : (
              <Button size="sm" variant="ghost" onPress={returnToPen}>
                <Button.Label>Pen</Button.Label>
              </Button>
            ),
        }}
      />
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
        <CheckInFlow data={data} date={state.date} save={saveDisplayedPen} />
      )}
    </Screen>
  );
}

function CheckInFlow({
  data,
  date,
  save,
}: {
  data: AllotData;
  date: Date;
  save: (data: AllotData) => Promise<void>;
}) {
  const navigation = useNavigation();
  const [week] = useState(() => getCheckInWeek(date));
  const [pets, setPets] = useState(() => checkInDraft(data, date));
  const [step, setStep] = useState(0);
  const [warning, setWarning] = useState('');
  const [leadWasTuckedIn, setLeadWasTuckedIn] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const savingRef = useRef(false);
  const lead = pets.find((pet) => pet.isLead);
  const active = pets.filter((pet) => pet.status === 'active');

  function showWarning(message: string) {
    setWarning(message);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
  }

  function changeLead(id: string) {
    setWarning('');
    if (id === (lead?.id ?? NO_LEAD)) return;
    const selected = active.find((pet) => pet.id === id);
    const next = selected
      ? promotePet(pets, selected.id, selected.weight)
      : pets.map((pet) => (pet.isLead ? { ...pet, isLead: false } : pet));
    const aboveLead = findPetAboveLead(next);
    if (aboveLead && selected) {
      showWarning(
        `${selected.name} needs at least as many paws as ${aboveLead.name} to lead. Choose no lead to adjust paws first.`,
      );
      return;
    }
    setPets(next);
    setLeadWasTuckedIn(false);
    void Haptics.selectionAsync();
  }

  function togglePet(pet: Pet, awake: boolean) {
    setWarning('');
    if (awake && active.length >= MAX_ACTIVE_PETS) {
      showWarning(PET_LIMIT_MESSAGE);
      return;
    }
    const next = pets.map((entry): Pet =>
      entry.id === pet.id
        ? { ...entry, status: awake ? 'active' : 'hibernating', isLead: false }
        : entry,
    );
    if (findPetAboveLead(next)) {
      showWarning(
        `${pet.name} has more paws than your lead. Adjust your lead’s paws before waking ${pet.name}.`,
      );
      return;
    }
    setPets(next);
    if (!awake && pet.isLead) setLeadWasTuckedIn(true);
    void Haptics.selectionAsync();
  }

  function goToStep(next: number) {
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
      if (navigation.isFocused()) setSaved(true);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      setSaveError(true);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  return (
    <View className="mx-auto w-full max-w-[460px] flex-1 px-5 pb-4">
      {saved ? (
        <CheckInCelebration pets={pets} onDone={returnToPen} />
      ) : (
        <>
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
          </View>
          {step === 0 && <WeekReview data={data} week={week} />}
          {step === 1 && (
            <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
              <RadioGroup
                value={lead?.id ?? NO_LEAD}
                onValueChange={changeLead}
                className="bg-pen-paper border-pen-line gap-0 rounded-[22px] border px-4"
              >
                {[
                  ...active.map((pet) => ({ value: pet.id, label: pet.name })),
                  { value: NO_LEAD, label: 'No lead this week' },
                ].map(({ value, label }, index) => (
                  <RadioGroup.Item
                    key={value}
                    testID={`check-in-lead-${value}`}
                    value={value}
                    className={`min-h-12 flex-row-reverse items-center justify-between gap-3 py-2 ${index ? 'border-pen-line border-t' : ''}`}
                  >
                    <Radio />
                    <Label className="flex-1 font-semibold">{label}</Label>
                  </RadioGroup.Item>
                ))}
              </RadioGroup>
              <View className="mt-5 gap-2 pb-3">
                <Typography.Heading type="h2" className="text-lg font-bold">
                  Adjust shares
                </Typography.Heading>
                <ShareEditorFields
                  key={lead?.id ?? NO_LEAD}
                  pets={pets}
                  weeklyHours={data.settings.weeklyHours}
                  onChange={(next) => {
                    setPets(next);
                    setWarning('');
                    setLeadWasTuckedIn(false);
                  }}
                />
              </View>
            </ScrollView>
          )}
          {step === 2 && (
            <FlatList
              className="flex-1"
              data={pets}
              keyExtractor={(pet) => pet.id}
              showsVerticalScrollIndicator={false}
              ItemSeparatorComponent={() => <View className="h-2" />}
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
                    isDisabled={saving}
                  >
                    <Switch.Thumb />
                  </Switch>
                </View>
              )}
            />
          )}
          <View className="gap-2 pt-3">
            {step === 2 && leadWasTuckedIn && !lead && (
              <Notice message="Your lead is napping. The new plan won’t have a lead." />
            )}
            {warning ? <Notice message={warning} /> : null}
            {saveError && <Notice message="Couldn’t save your plan. Try again." />}
            <View className="flex-row gap-2">
              {step > 0 && (
                <Button
                  size="lg"
                  variant="outline"
                  className="border-pen-line flex-1"
                  onPress={() => goToStep(step - 1)}
                  isDisabled={saving}
                  testID="check-in-back"
                >
                  <Button.Label>Back</Button.Label>
                </Button>
              )}
              <Button
                size="lg"
                className="flex-1"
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
        </>
      )}
    </View>
  );
}

function Notice({ message }: { message: string }) {
  return (
    <Typography
      accessibilityRole="alert"
      className="bg-pen-rose-wash text-pen-rose-ink rounded-xl px-3 py-2 text-sm"
    >
      {message}
    </Typography>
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
            {planned > 0 ? (
              <>
                <Typography className="text-muted text-xs font-semibold">{`Planned ${formatMinutes(planned)} · Gave ${formatMinutes(given)}`}</Typography>
                <View aria-hidden className="gap-1">
                  <View className="bg-pen-track h-1.5 rounded-full">
                    <View
                      className="bg-pen-sleep-ink h-full rounded-full"
                      style={{ width: `${plannedPercent}%` }}
                    />
                  </View>
                  <View className="bg-pen-track h-1.5 rounded-full">
                    <View
                      className="bg-accent h-full rounded-full"
                      style={{ width: `${givenPercent}%` }}
                    />
                  </View>
                </View>
              </>
            ) : (
              <Typography className="text-pen-sleep-ink text-xs font-semibold">Napping</Typography>
            )}
          </View>
        </View>
      )}
    />
  );
}
