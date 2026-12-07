import * as Haptics from 'expo-haptics';
import { Stack, router, useFocusEffect } from 'expo-router';
import { Button, PressableFeedback, Skeleton, Typography } from 'heroui-native';
import { CalendarDays, CloudAlert, Moon, PawPrint, Plus } from 'lucide-react-native';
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
import { createDemoData, MAX_ACTIVE_PETS, PET_LIMIT_MESSAGE } from '@/lib/allotStore';
import { getCareThisWeek, getMood, getShares, getTotalCareThisWeek } from '@/lib/care';
import { penPaint } from '@/lib/penTheme';
import { formatWeekRange } from '@/lib/usePen';
import { usePenSession } from '@/lib/penSession';
import { shouldShowCheckIn } from '@/lib/weekPlan';

function PetArrival({
  arriving,
  hello,
  children,
}: {
  arriving: boolean;
  hello: boolean;
  children: ReactNode;
}) {
  const reducedMotion = useReducedMotion();
  const lift = useSharedValue(0);
  const opacity = useSharedValue(1);
  const motion = useAnimatedStyle(() => ({
    opacity: opacity.get(),
    transform: [{ translateY: lift.get() }],
  }));
  useEffect(() => {
    if (!hello) return;
    if (reducedMotion) {
      opacity.set(0.65);
      opacity.set(withTiming(1, { duration: 180 }));
    } else {
      lift.set(
        withSequence(
          withTiming(-7, { duration: 140, easing: Easing.out(Easing.quad) }),
          withTiming(0, { duration: 200, easing: Easing.inOut(Easing.quad) }),
        ),
      );
    }
  }, [hello, lift, opacity, reducedMotion]);
  return (
    <Animated.View entering={arriving && !reducedMotion ? FadeIn.duration(200) : undefined}>
      <Animated.View style={motion}>{children}</Animated.View>
    </Animated.View>
  );
}

export default function PenScreen() {
  const { state, retry, save, data, demo, setDemo, saveDisplayedPen, newPetId, setNewPetId } =
    usePenSession();
  const [helloId, setHelloId] = useState<string | null>(null);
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
      setDemo(createDemoData(new Date()));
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
  const care = data
    ? Object.fromEntries(
        data.pets.map((pet) => [
          pet.id,
          getCareThisWeek(pet.id, data.careLogs, data.settings.weekStartDate),
        ]),
      )
    : {};
  const remaining = data
    ? data.settings.weeklyHours * 60 -
      getTotalCareThisWeek(data.careLogs, data.settings.weekStartDate)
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
        <View className="mx-auto w-full max-w-[552px] px-5 pt-5 pb-7">
          <View className="mb-[19px] flex-row flex-wrap items-center justify-between gap-2">
            <View className="flex-row items-center gap-2">
              <View
                className="bg-pen-rose-wash size-9 items-center justify-center rounded-[13px]"
                accessible={false}
              >
                <PawPrint size={19} strokeWidth={1.8} color={penPaint.doodle} />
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
                    {formatWeekRange(state.date)}
                  </Typography>
                </View>
                <PenSettings
                  weeklyHours={data.settings.weeklyHours}
                  isDemo={demo !== null}
                  onToggleDemo={toggleDemo}
                  onSaveHours={saveHours}
                />
              </View>
            )}
          </View>

          {state.status === 'loading' && (
            <View className="gap-3" accessibilityLabel="Loading the pen">
              <Skeleton className="h-[161px] rounded-[26px]" />
              <Skeleton className="mt-10 h-[123px] rounded-[21px]" />
              <Skeleton className="h-[106px] rounded-[21px]" />
              <Skeleton className="h-[106px] rounded-[21px]" />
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
                  Demo pen
                </Typography>
              )}
              {shouldShowCheckIn(data, state.date) && (
                <PressableFeedback
                  testID="weekly-check-in-banner"
                  accessibilityRole="button"
                  className="bg-pen-sleep mb-3 min-h-12 flex-row items-center justify-between rounded-[18px] px-4 py-2.5"
                  onPress={() => router.push('/weekly-check-in')}
                >
                  <Typography className="text-pen-sleep-ink flex-1 text-base font-bold">
                    It&apos;s check-in time 🌙
                  </Typography>
                </PressableFeedback>
              )}
              <WeeklyCare remaining={remaining} weeklyHours={data.settings.weeklyHours} />
              <View className="mt-6 mb-2.5 flex-row flex-wrap items-center justify-between gap-2">
                <Typography.Heading
                  type="h2"
                  className="text-[25px] leading-8 font-extrabold tracking-[-0.85px]"
                >
                  The pen
                </Typography.Heading>
                <View className="flex-row items-center gap-2.5">
                  <Typography className="text-muted text-[12px] font-semibold">
                    {active.length} active
                  </Typography>
                  {active.length < MAX_ACTIVE_PETS && (
                    <Button
                      testID="add-pet"
                      isIconOnly
                      className="size-11"
                      accessibilityLabel="Add a pet"
                      onPress={() => router.push('/add-pet')}
                    >
                      <Plus size={21} strokeWidth={1.8} color={penPaint.cream} />
                    </Button>
                  )}
                </View>
              </View>
              {active.length >= MAX_ACTIVE_PETS && (
                <Typography className="text-muted mb-3 text-sm">{PET_LIMIT_MESSAGE}</Typography>
              )}
              {active.length ? (
                <View
                  className="gap-2.5"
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
                    >
                      <PressableFeedback
                        testID={`open-pet-${pet.id}`}
                        accessibilityRole="button"
                        accessibilityLabel={`Open ${pet.name}, ${pet.lifeArea}`}
                        onPress={() =>
                          router.push({ pathname: '/pet/[id]', params: { id: pet.id } })
                        }
                      >
                        <ActivePetCard
                          pet={pet}
                          care={care[pet.id]}
                          share={shares[pet.id]}
                          mood={getMood(
                            care[pet.id],
                            shares[pet.id],
                            data.settings.weekStartDate,
                            state.date,
                          )}
                          index={index}
                        />
                      </PressableFeedback>
                    </PetArrival>
                  ))}
                </View>
              ) : (
                <View className="border-pen-line flex-row items-center gap-2.5 rounded-[18px] border p-4">
                  <PawPrint size={19} strokeWidth={1.8} color={penPaint.outline} />
                  <Typography className="text-muted flex-1">
                    Active pets will appear here.
                  </Typography>
                </View>
              )}
              {!!sleeping.length && (
                <View className="mt-6 gap-2">
                  <View className="flex-row items-center gap-2">
                    <Moon size={15} strokeWidth={1.8} color={penPaint.sleeping} />
                    <Typography.Heading
                      type="h2"
                      className="text-pen-sleep-ink text-[16px] leading-6 font-bold"
                    >
                      Sleeping
                    </Typography.Heading>
                  </View>
                  {sleeping.map((pet) => (
                    <PressableFeedback
                      key={pet.id}
                      testID={`open-pet-${pet.id}`}
                      accessibilityRole="button"
                      accessibilityLabel={`Open ${pet.name}, sleeping`}
                      onPress={() => router.push({ pathname: '/pet/[id]', params: { id: pet.id } })}
                    >
                      <SleepingPet pet={pet} />
                    </PressableFeedback>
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
