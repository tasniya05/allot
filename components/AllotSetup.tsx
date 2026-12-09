import * as Haptics from 'expo-haptics';
import { Button, Spinner, Typography } from 'heroui-native';
import { ArrowRight } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { BackHandler, Keyboard, Platform, View, useWindowDimensions } from 'react-native';
import { KeyboardAwareScrollView, KeyboardStickyView } from 'react-native-keyboard-controller';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PetFormFields } from '@/components/PetFormFields';
import { PetSprite } from '@/components/PetSprite';
import { WeeklyHoursStepper } from '@/components/WeeklyHoursStepper';
import {
  createSetupData,
  DEFAULT_WEEKLY_HOURS,
  MAX_ACTIVE_PETS,
  type AllotData,
  type Animal,
  type Pet,
} from '@/lib/allotStore';
import { DEFAULT_PAW_WEIGHT } from '@/lib/care';
import { usePenPaint } from '@/lib/penTheme';
import { usePenSession } from '@/lib/penSession';
import { useThemePack } from '@/lib/themes/useThemePack';
import { getDisplayName } from '@/lib/themes';
import { getNewCompanionNames, validateCompanionFields } from '@/lib/companionForm';
import type { CompanionIcon } from '@/lib/themes/minimal';
import { ThemeChoices } from './ThemeChoices';
import { CompanionWeightIcon } from './CompanionMarks';

const titleClass = 'text-[32px] leading-[36px] font-extrabold tracking-[-1.2px]';
type Stage = 'welcome' | 'hours' | 'pet' | 'review';

function Welcome() {
  const penPaint = usePenPaint();
  const { setupTheme, setSetupTheme } = usePenSession();
  const { copy } = useThemePack();
  const { width } = useWindowDimensions();
  const compact = width < 365;
  return (
    <View className="flex-1 justify-center gap-5 py-3">
      <View className="items-center gap-1.5">
        <View
          className="bg-pen-rose-wash mb-2 size-11 items-center justify-center rounded-[16px]"
          accessible={false}
        >
          <CompanionWeightIcon size={23} strokeWidth={1.8} color={penPaint.doodle} />
        </View>
        <Typography.Heading className="text-[62px] leading-[65px] font-extrabold tracking-[-3.5px]">
          Allot
        </Typography.Heading>
        <Typography className="text-pen-rose-ink text-center text-[17px] font-semibold">
          because you have allot to do
        </Typography>
      </View>
      <View
        className={`bg-pen-rose relative flex-row items-end justify-center overflow-hidden rounded-[32px] pb-3 ${compact ? 'h-[156px]' : 'h-[188px]'}`}
        accessible={false}
        importantForAccessibility="no-hide-descendants"
      >
        <View className="bg-pen-rose-wash absolute top-6 size-[128px] self-center rounded-full" />
        <View className="z-10 -mr-3 mb-0.5">
          <PetSprite animal="fox" size={compact ? 82 : 102} delay={450} />
        </View>
        <View className="z-20 mb-4">
          <PetSprite animal="lion" size={compact ? 116 : 136} />
        </View>
        <View className="z-10 -ml-3">
          <PetSprite animal="panda" size={compact ? 85 : 104} delay={850} />
        </View>
      </View>
      <Typography className="text-muted mx-auto max-w-[310px] text-center text-base leading-6">
        Each {copy.companion} represents a life area. They share one weekly care budget.
      </Typography>
      <View className="gap-2">
        <Typography.Heading type="h2" className="text-base font-bold">
          Theme
        </Typography.Heading>
        <ThemeChoices value={setupTheme} onChange={setSetupTheme} />
      </View>
    </View>
  );
}

export function AllotSetup({ onComplete }: { onComplete: (data: AllotData) => Promise<void> }) {
  const penPaint = usePenPaint();
  const { id: theme, copy } = useThemePack();
  const [icon, setIcon] = useState<CompanionIcon>();
  const { bottom: bottomInset } = useSafeAreaInsets();
  const [footerHeight, setFooterHeight] = useState(0);
  const [stage, setStage] = useState<Stage>('welcome');
  const [hours, setHours] = useState(DEFAULT_WEEKLY_HOURS);
  const [pets, setPets] = useState<Pet[]>([]);
  const [name, setName] = useState('');
  const [animal, setAnimal] = useState<Animal>('lion');
  const [lifeArea, setLifeArea] = useState('');
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (Platform.OS !== 'android' || stage === 'welcome') return undefined;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (saving) return true;
      if (stage === 'hours') setStage('welcome');
      else if (stage === 'pet') setStage(pets.length ? 'review' : 'hours');
      else return false;
      return true;
    });
    return () => subscription.remove();
  }, [stage, saving, pets.length]);

  function addPet() {
    const { nameInvalid, areaInvalid } = validateCompanionFields(name, lifeArea, theme);
    if (nameInvalid || areaInvalid) {
      setShowErrors(true);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    if (pets.length >= MAX_ACTIVE_PETS) return;
    const createdAt = new Date().toISOString();
    setPets([
      ...pets,
      {
        id: `pet-${createdAt}-${pets.length}`,
        ...getNewCompanionNames(name, animal, theme),
        animal,
        icon,
        lifeArea: lifeArea.trim(),
        status: 'active',
        weight: DEFAULT_PAW_WEIGHT,
        createdAt,
      },
    ]);
    setName('');
    setAnimal('lion');
    setIcon(undefined);
    setLifeArea('');
    setShowErrors(false);
    setFailed(false);
    Keyboard.dismiss();
    setStage('review');
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }

  async function finish() {
    setSaving(true);
    setFailed(false);
    try {
      await onComplete(createSetupData(hours, pets, new Date(), theme));
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      setFailed(true);
      setSaving(false);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  }

  const step = stage === 'welcome' ? 1 : stage === 'hours' ? 2 : 3;

  return (
    <View className="mx-auto w-full max-w-[460px] flex-1 px-5 pt-6">
      <View
        className="mb-3 flex-row items-center justify-center gap-1.5"
        accessible
        accessibilityLabel={`Step ${step} of 3`}
      >
        {[1, 2, 3].map((position) => (
          <View
            key={position}
            className={`h-1.5 rounded-full ${position === step ? 'bg-accent w-8' : position < step ? 'bg-pen-rose w-4' : 'bg-pen-line w-4'}`}
          />
        ))}
      </View>
      <KeyboardAwareScrollView
        key={stage}
        style={{ flex: 1 }}
        bottomOffset={footerHeight + 24}
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        {stage === 'welcome' && <Welcome />}
        {stage === 'hours' && (
          <View className="flex-1 justify-center gap-6 py-6">
            <Typography.Heading className={titleClass}>
              How many hours a week do you REALLY have for the things you care about?
            </Typography.Heading>
            <WeeklyHoursStepper hours={hours} onChange={setHours} />
            <Typography className="text-muted text-center text-sm">
              Be realistic. You can change this later.
            </Typography>
          </View>
        )}
        {stage === 'pet' && (
          <View className="gap-5 pt-5 pb-3">
            <Typography.Heading className={titleClass}>
              {pets.length ? `Add another ${copy.companion}` : `Add your first ${copy.companion}`}
            </Typography.Heading>
            <PetFormFields
              name={name}
              icon={icon}
              onIconChange={setIcon}
              animal={animal}
              lifeArea={lifeArea}
              onNameChange={setName}
              onAnimalChange={setAnimal}
              onLifeAreaChange={setLifeArea}
              showErrors={showErrors}
            />
          </View>
        )}
        {stage === 'review' && (
          <View className="gap-4 pt-5 pb-3">
            <Typography.Heading className={titleClass}>{copy.homeTitle}</Typography.Heading>
            <View className="gap-2">
              {pets.map((pet, index) => (
                <Animated.View
                  key={pet.id}
                  entering={index === pets.length - 1 ? FadeIn.duration(180) : undefined}
                  className="border-pen-line bg-pen-paper flex-row items-center gap-3 rounded-[19px] border px-3 py-1.5"
                >
                  <PetSprite animal={pet.animal} identity={pet} size={51} />
                  <View className="min-w-0 flex-1">
                    <Typography className="text-base font-bold">
                      {getDisplayName(pet, theme)}
                    </Typography>
                    {theme !== 'minimal' && (
                      <Typography className="text-muted text-sm">{pet.lifeArea}</Typography>
                    )}
                  </View>
                </Animated.View>
              ))}
            </View>
            <Typography className="text-muted text-sm">
              {pets.length} of {MAX_ACTIVE_PETS} {copy.companions}
            </Typography>
          </View>
        )}
      </KeyboardAwareScrollView>
      <KeyboardStickyView offset={{ opened: bottomInset }}>
        <View
          className="bg-background gap-2 pt-3 pb-4"
          onLayout={({ nativeEvent }) => setFooterHeight(nativeEvent.layout.height)}
        >
          {stage === 'review' && failed && (
            <Typography className="text-danger" accessibilityRole="alert">
              Couldn’t save your setup. Try again.
            </Typography>
          )}
          {stage === 'welcome' && (
            <Button size="lg" onPress={() => setStage('hours')}>
              <Button.Label>Get started</Button.Label>
              <ArrowRight size={18} strokeWidth={1.8} color={penPaint.onAccent} />
            </Button>
          )}
          {stage === 'hours' && (
            <>
              <Button size="lg" onPress={() => setStage('pet')}>
                <Button.Label>Continue</Button.Label>
              </Button>
              <Button variant="ghost" onPress={() => setStage('welcome')}>
                <Button.Label>Back</Button.Label>
              </Button>
            </>
          )}
          {stage === 'pet' && (
            <>
              <Button size="lg" onPress={addPet}>
                <Button.Label>Add {copy.companion}</Button.Label>
              </Button>
              <Button
                variant="ghost"
                onPress={() => {
                  Keyboard.dismiss();
                  setStage(pets.length ? 'review' : 'hours');
                }}
              >
                <Button.Label>Back</Button.Label>
              </Button>
            </>
          )}
          {stage === 'review' && (
            <>
              <Button size="lg" isDisabled={saving} onPress={() => void finish()}>
                {saving && <Spinner size="sm" />}
                <Button.Label>{saving ? 'Saving…' : 'Done'}</Button.Label>
              </Button>
              {pets.length < MAX_ACTIVE_PETS && (
                <Button variant="ghost" isDisabled={saving} onPress={() => setStage('pet')}>
                  <Button.Label>Add another</Button.Label>
                </Button>
              )}
            </>
          )}
        </View>
      </KeyboardStickyView>
    </View>
  );
}
