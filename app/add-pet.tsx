import * as Haptics from 'expo-haptics';
import { Redirect, Stack, router, useNavigation } from 'expo-router';
import { Button, Skeleton, Spinner, Typography, useThemeColor } from 'heroui-native';
import { useRef, useState } from 'react';
import { Keyboard, View } from 'react-native';
import { KeyboardAwareScrollView, KeyboardStickyView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PetFormFields } from '@/components/PetFormFields';
import { PetSharePreview } from '@/components/PetSharePreview';
import { Screen } from '@/components/ui/Screen';
import { MAX_ACTIVE_PETS, type Animal, type Pet } from '@/lib/allotStore';
import { DEFAULT_PAW_WEIGHT } from '@/lib/care';
import { usePenPaint } from '@/lib/penTheme';
import { useThemePack } from '@/lib/themes/useThemePack';
import { companionLimitMessage, getDisplayName } from '@/lib/themes';
import { getNewCompanionNames, validateCompanionFields } from '@/lib/companionForm';
import type { CompanionIcon } from '@/lib/themes/minimal';
import { usePenSession } from '@/lib/penSession';

export default function AddPetScreen() {
  const penPaint = usePenPaint();
  const { id: theme, copy } = useThemePack();
  const [icon, setIcon] = useState<CompanionIcon>();
  const navigation = useNavigation();
  const { bottom: bottomInset } = useSafeAreaInsets();
  const [footerHeight, setFooterHeight] = useState(0);
  const [background, foreground] = useThemeColor(['background', 'foreground']);
  const { state, data, retry, saveDisplayedPen, setNewPetId } = usePenSession();
  const [name, setName] = useState('');
  const [animal, setAnimal] = useState<Animal>('lion');
  const [lifeArea, setLifeArea] = useState('');
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const savingRef = useRef(false);

  const draft: Pet = {
    id: 'new-pet-preview',
    ...getNewCompanionNames(name, animal, theme),
    animal,
    icon,
    lifeArea: lifeArea.trim(),
    status: 'active',
    weight: DEFAULT_PAW_WEIGHT,
    createdAt: '',
  };
  const full = (data?.pets.filter((pet) => pet.status === 'active').length ?? 0) >= MAX_ACTIVE_PETS;

  async function welcomePet() {
    if (!data || full || savingRef.current) return;
    const { nameInvalid, areaInvalid } = validateCompanionFields(name, lifeArea, theme);
    if (nameInvalid || areaInvalid) {
      setShowErrors(true);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    savingRef.current = true;
    setSaving(true);
    setFailed(false);
    Keyboard.dismiss();
    const createdAt = new Date().toISOString();
    const pet = { ...draft, id: `pet-${createdAt}-${data.pets.length}`, createdAt };
    try {
      await saveDisplayedPen({ ...data, pets: [...data.pets, pet] });
      setNewPetId(pet.id);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      if (navigation.isFocused()) router.dismissTo('/');
    } catch {
      setFailed(true);
      setSaving(false);
      savingRef.current = false;
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  }

  if (state.status === 'setup') return <Redirect href="/" />;

  return (
    <Screen>
      <Stack.Screen
        options={{
          title: `Add ${copy.companion === 'area' ? 'an' : 'a'} ${copy.companion}`,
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
      <View className="mx-auto w-full max-w-[460px] flex-1 px-5">
        {state.status === 'loading' && (
          <View className="gap-5 pt-5" accessibilityLabel="Loading the pen">
            <Skeleton className="h-16 rounded-[16px]" />
            <Skeleton className="h-20 rounded-[16px]" />
            <Skeleton className="h-16 rounded-[16px]" />
          </View>
        )}
        {state.status === 'error' && (
          <View className="items-center gap-3 pt-6">
            <Typography>Couldn’t load your pen.</Typography>
            <Button onPress={retry}>
              <Button.Label>Try again</Button.Label>
            </Button>
          </View>
        )}
        {data && full && (
          <View className="gap-3 pt-6">
            <Typography className="text-muted">{companionLimitMessage(copy)}</Typography>
            <Button onPress={() => router.dismissTo('/')}>
              <Button.Label>Back to Home</Button.Label>
            </Button>
          </View>
        )}
        {data && !full && (
          <>
            <KeyboardAwareScrollView
              style={{ flex: 1 }}
              bottomOffset={footerHeight + 24}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
            >
              <View className="gap-5 pt-4 pb-4">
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
                  disabled={saving}
                />
                <PetSharePreview data={data} draft={draft} />
              </View>
            </KeyboardAwareScrollView>
            <KeyboardStickyView offset={{ opened: bottomInset }}>
              <View
                className="bg-background gap-2 pt-3 pb-4"
                onLayout={({ nativeEvent }) => setFooterHeight(nativeEvent.layout.height)}
              >
                {failed && (
                  <Typography className="text-danger" accessibilityRole="alert">
                    Couldn’t save this {copy.companion}. Try again.
                  </Typography>
                )}
                <Button testID="welcome-pet" size="lg" isDisabled={saving} onPress={welcomePet}>
                  {saving && <Spinner size="sm" color={penPaint.onAccent} />}
                  <Button.Label className="min-w-0 shrink text-center" numberOfLines={1}>
                    {saving
                      ? 'Saving…'
                      : theme !== 'minimal' && getDisplayName(draft, theme)
                        ? `Welcome ${getDisplayName(draft, theme)}`
                        : `Add ${copy.companion}`}
                  </Button.Label>
                </Button>
              </View>
            </KeyboardStickyView>
          </>
        )}
      </View>
    </Screen>
  );
}
