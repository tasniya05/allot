import * as Haptics from 'expo-haptics';
import { Stack, router, useFocusEffect } from 'expo-router';
import { Button, PressableFeedback, Skeleton, Typography, useToast } from 'heroui-native';
import { CalendarDays, CloudAlert, Moon, Plus } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { AllotSetup } from '@/components/AllotSetup';
import { ActivePetCard, SleepingPet, WeeklyCare } from '@/components/PenCards';
import { PenSettings } from '@/components/PenSettings';
import { Screen } from '@/components/ui/Screen';
import { createDemoData, MAX_ACTIVE_PETS } from '@/lib/allotStore';
import { getCareThisWeek, getMood, getShares, getTotalCareThisWeek } from '@/lib/care';
import { getOpenTasks } from '@/lib/tasks';
import { usePenPaint } from '@/lib/penTheme';
import { useThemePack } from '@/lib/themes/useThemePack';
import { companionLimitMessage } from '@/lib/themes';
import { CompanionRestIcon, CompanionWeightIcon } from '@/components/CompanionMarks';
import { formatWeekRange } from '@/lib/usePen';
import { usePenSession } from '@/lib/penSession';
import { usePettingSpeech } from '@/lib/usePettingSpeech';
import { getDueCheckIn } from '@/lib/weekPlan';

function PetArrival({
  arriving,
  hello,
  speaking,
  children,
}: {
  arriving: boolean;
  hello: boolean;
  speaking: boolean;
  children: ReactNode;
}) {
  const { hasSpeech } = useThemePack();
  const reducedMotion = useReducedMotion();
  const scale = useSharedValue(1);
  const lift = useSharedValue(0);
  const opacity = useSharedValue(1);
  const motion = useAnimatedStyle(() => ({
    opacity: opacity.get(),
    transform: [{ translateY: lift.get() }, { scale: scale.get() }],
  }));
  useEffect(() => {
    if (!hello) return;
    if (reducedMotion) {
      opacity.set(0.65);
      opacity.set(withTiming(1, { duration: 180 }));
    } else if (!hasSpeech) {
      scale.set(
        withSequence(withTiming(1.025, { duration: 120 }), withTiming(1, { duration: 180 })),
      );
    } else {
      lift.set(
        withSequence(
          withTiming(-7, { duration: 140, easing: Easing.out(Easing.quad) }),
          withTiming(0, { duration: 200, easing: Easing.inOut(Easing.quad) }),
        ),
      );
    }
  }, [hello, lift, opacity, reducedMotion, hasSpeech, scale]);
  return (
    <Animated.View
      style={{ zIndex: speaking ? 1 : 0 }}
      entering={arriving && !reducedMotion ? FadeIn.duration(200) : undefined}
    >
      <Animated.View style={motion}>{children}</Animated.View>
    </Animated.View>
  );
}

export default function PenScreen() {
  const penPaint = usePenPaint();
  const { id: companionTheme, copy, hasSpeech } = useThemePack();
  const { state, retry, save, data, demo, setDemo, saveDisplayedPen, newPetId, setNewPetId } =
    usePenSession();
  const [helloId, setHelloId] = useState<string | null>(null);
  const { toast } = useToast();
  const { bubble, showPettingSpeech } = usePettingSpeech();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const viewportHeight = useRef(0);
  const activeListBottom = useRef(0);

  useFocusEffect(
    useCallback(() => {
      if (!newPetId) return undefined;
      const timer = setTimeout(() => {
        scrollRef.current?.scrollTo({
          y: Math.max(0, activeListBottom.current - viewportHeight.current + 24),
          animated: false,
        });
        setHelloId(newPetId);
        setNewPetId(null);
      }, 320);
      return () => clearTimeout(timer);
    }, [newPetId, setNewPetId]),
  );

  function toggleDemo() {
    if (demo) {
      setDemo(null);
    } else {
      const sample = createDemoData(new Date());
      if (data) {
        sample.settings.appearance = data.settings.appearance;
        sample.settings.companionTheme = data.settings.companionTheme;
      }
      setDemo(sample);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  }

  async function saveHours(weeklyHours: number) {
    if (!data) return;
    const updated = { ...data, settings: { ...data.settings, weeklyHours } };
    await saveDisplayedPen(updated);
  }
  const active =
    data?.pets
      .filter((pet) => pet.status === 'active')
      .sort((a, b) => Number(b.isLead) - Number(a.isLead)) ?? [];
  const sleeping = data?.pets.filter((pet) => pet.status === 'hibernating') ?? [];
  const shares = data ? getShares(data.pets, data.settings.weeklyHours) : {};
  const maxShare = Math.max(0, ...active.map((pet) => shares[pet.id]));
  const atCapacity = active.length >= MAX_ACTIVE_PETS;
  const dueCheckIn = state.status === 'ready' && data ? getDueCheckIn(data, state.date) : null;

  function addPet() {
    if (atCapacity) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      toast.show({ id: 'pet-limit', label: companionLimitMessage(copy) });
      return;
    }
    router.push('/add-pet');
  }

  const care = data
    ? Object.fromEntries(
        data.pets.map((pet) => [
          pet.id,
          getCareThisWeek(
            pet.id,
            data.careLogs,
            data.settings.weekStartDate,
            data.settings.weekEndDate,
          ),
        ]),
      )
    : {};
  const remaining = data
    ? data.settings.weeklyHours * 60 -
      getTotalCareThisWeek(data.careLogs, data.settings.weekStartDate, data.settings.weekEndDate)
    : 0;

  if (state.status === 'setup') {
    return (
      <Screen>
        <Stack.Screen options={{ headerShown: false }} />
        <AllotSetup onComplete={save} />
      </Screen>
    );
  }

  return (
    <Screen>
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView
        ref={scrollRef}
        onLayout={({ nativeEvent }) => {
          viewportHeight.current = nativeEvent.layout.height;
        }}
        className="flex-1"
        showsVerticalScrollIndicator={false}
      >
        <View className="mx-auto w-full max-w-[552px] px-5 pt-3 pb-5">
          <View className="mb-3 flex-row flex-wrap items-center justify-between gap-2">
            <View className="flex-row items-center gap-2">
              <View
                className="bg-pen-rose-wash size-9 items-center justify-center rounded-[13px]"
                accessible={false}
              >
                <CompanionWeightIcon size={19} strokeWidth={1.8} color={penPaint.doodle} />
              </View>
              <Typography className="text-[30px] leading-9 font-extrabold tracking-[-1.45px]">
                Allot
              </Typography>
            </View>
            {state.status === 'ready' && data && (
              <View className="flex-row items-center gap-1.5">
                <View className="border-pen-line bg-pen-paper flex-row items-center gap-1.5 rounded-full border px-2.5 py-1.5">
                  <CalendarDays size={13} strokeWidth={1.8} color={penPaint.outline} />
                  <Typography className="text-muted text-[12px] font-semibold" numberOfLines={1}>
                    {formatWeekRange(data.settings.weekStartDate, data.settings.weekEndDate)}
                  </Typography>
                </View>
                <PenSettings
                  data={data}
                  onSave={saveDisplayedPen}
                  isDemo={demo !== null}
                  onToggleDemo={toggleDemo}
                  onSaveHours={saveHours}
                />
              </View>
            )}
          </View>

          {state.status === 'loading' && (
            <View className="gap-3" accessibilityLabel="Loading the pen">
              <Skeleton className="h-[82px] rounded-[22px]" />
              <Skeleton className="mt-10 h-[80px] rounded-[17px]" />
              <Skeleton className="h-[80px] rounded-[17px]" />
              <Skeleton className="h-[80px] rounded-[17px]" />
            </View>
          )}
          {state.status === 'error' && (
            <View className="bg-pen-rose-wash items-center gap-3 rounded-[24px] p-6">
              <CloudAlert size={26} strokeWidth={1.8} color={penPaint.doodle} />
              <Typography className="text-foreground">Couldn’t load your pen.</Typography>
              <Button onPress={retry}>
                <Button.Label>Try again</Button.Label>
              </Button>
            </View>
          )}
          {state.status === 'ready' && data && (
            <>
              {demo && (
                <Typography className="text-pen-rose-ink bg-pen-rose-wash mb-2 self-start rounded-full px-3 py-1 text-xs font-semibold">
                  Demo
                </Typography>
              )}
              {dueCheckIn && (
                <PressableFeedback
                  testID="weekly-check-in-banner"
                  accessibilityRole="button"
                  className="bg-pen-sleep mb-2 min-h-11 flex-row items-center gap-2 rounded-[17px] px-4 py-2"
                  onPress={() => router.navigate('/weekly-check-in')}
                >
                  <Moon size={16} strokeWidth={1.8} color={penPaint.sleeping} />
                  <Typography className="text-pen-sleep-ink flex-1 text-base font-bold">
                    {dueCheckIn.missed ? 'Missed check-in' : 'It’s check-in time'}
                  </Typography>
                </PressableFeedback>
              )}
              <WeeklyCare
                remaining={remaining}
                weeklyHours={data.settings.weeklyHours}
                pets={[...active, ...sleeping]}
                care={care}
              />
              <View className="mt-3 mb-1.5 flex-row flex-wrap items-center justify-between gap-2">
                <Typography.Heading
                  type="h2"
                  className="text-[25px] leading-8 font-extrabold tracking-[-0.85px]"
                >
                  {copy.homeTitle}
                </Typography.Heading>
                <View className="flex-row items-center gap-2.5">
                  <Typography className="text-muted text-[12px] font-semibold">
                    {active.length} active
                  </Typography>
                  <Button
                    testID="add-pet"
                    isIconOnly
                    variant={atCapacity ? 'ghost' : 'primary'}
                    className={atCapacity ? 'bg-default size-11' : 'size-11'}
                    accessibilityLabel={`Add ${copy.companion === 'area' ? 'an' : 'a'} ${copy.companion}`}
                    onPress={addPet}
                  >
                    <Plus
                      size={21}
                      strokeWidth={1.8}
                      color={atCapacity ? penPaint.outline : penPaint.onAccent}
                    />
                  </Button>
                </View>
              </View>
              {active.length ? (
                <View
                  className="gap-1.5"
                  onLayout={({ nativeEvent }) => {
                    const { y, height } = nativeEvent.layout;
                    activeListBottom.current = y + height;
                  }}
                >
                  {active.map((pet, index) => (
                    <PetArrival
                      key={pet.id}
                      arriving={newPetId === pet.id}
                      hello={helloId === pet.id}
                      speaking={hasSpeech && bubble?.petId === pet.id}
                    >
                      <ActivePetCard
                        pet={pet}
                        care={care[pet.id]}
                        share={shares[pet.id]}
                        maxShare={maxShare}
                        mood={getMood(
                          care[pet.id],
                          shares[pet.id],
                          data.settings.weekStartDate,
                          state.date,
                          data.settings.weekEndDate,
                        )}
                        index={index}
                        nextTask={getOpenTasks(data.tasks, pet.id)[0]?.title}
                        pettingLine={bubble?.petId === pet.id ? bubble.line : undefined}
                        onOpen={() =>
                          router.push({ pathname: '/pet/[id]', params: { id: pet.id } })
                        }
                        onPet={() => {
                          if (hasSpeech) showPettingSpeech(pet);
                        }}
                      />
                    </PetArrival>
                  ))}
                </View>
              ) : (
                <View className="border-pen-line flex-row items-center gap-2.5 rounded-[18px] border p-4">
                  <CompanionWeightIcon size={19} strokeWidth={1.8} color={penPaint.outline} />
                  <Typography className="text-muted flex-1">
                    Active {copy.companions} will appear here.
                  </Typography>
                </View>
              )}
              {!!sleeping.length && (
                <View className="mt-3 gap-1.5">
                  <View className="flex-row items-center gap-2">
                    <CompanionRestIcon size={15} strokeWidth={1.8} color={penPaint.sleeping} />
                    <Typography.Heading
                      type="h2"
                      className="text-pen-sleep-ink text-[16px] leading-6 font-bold"
                    >
                      {copy.hibernated}
                    </Typography.Heading>
                  </View>
                  {sleeping.map((pet) => (
                    <SleepingPet
                      key={pet.id}
                      pet={pet}
                      onPet={companionTheme === 'plants' ? () => showPettingSpeech(pet) : undefined}
                      pettingLine={
                        companionTheme === 'plants' && bubble?.petId === pet.id
                          ? bubble.line
                          : undefined
                      }
                      onOpen={() => router.push({ pathname: '/pet/[id]', params: { id: pet.id } })}
                    />
                  ))}
                </View>
              )}
            </>
          )}
        </View>
      </ScrollView>
    </Screen>
  );
}
