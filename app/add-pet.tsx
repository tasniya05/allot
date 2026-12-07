import * as Haptics from 'expo-haptics';
import { Redirect, Stack, router, useNavigation } from 'expo-router';
import { Button, Skeleton, Spinner, Typography, useThemeColor } from 'heroui-native';
import { useRef, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';

import { PetFormFields } from '@/components/PetFormFields';
import { PetSharePreview } from '@/components/PetSharePreview';
import { Screen } from '@/components/ui/Screen';
import { MAX_ACTIVE_PETS, PET_LIMIT_MESSAGE, type Animal, type Pet } from '@/lib/allotStore';
import { DEFAULT_PAW_WEIGHT, withNewPet } from '@/lib/care';
import { penPaint } from '@/lib/penTheme';
import { usePenSession } from '@/lib/penSession';

export default function AddPetScreen() {
  const navigation = useNavigation();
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
    name: name.trim(),
    animal,
    lifeArea: lifeArea.trim(),
    status: 'active',
    isLead: false,
    weight: DEFAULT_PAW_WEIGHT,
    createdAt: '',
  };
  const full = (data?.pets.filter((pet) => pet.status === 'active').length ?? 0) >= MAX_ACTIVE_PETS;

  async function welcomePet() {
    if (!data || full || savingRef.current) return;
    if (!draft.name || !draft.lifeArea) {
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
      await saveDisplayedPen({ ...data, pets: withNewPet(data.pets, pet) });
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
          title: 'Add a pet',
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
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View className="mx-auto w-full max-w-[460px] flex-1 px-5 pb-4">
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
              <Typography className="text-muted">{PET_LIMIT_MESSAGE}</Typography>
              <Button onPress={() => router.dismissTo('/')}>
                <Button.Label>Back to the pen</Button.Label>
              </Button>
            </View>
          )}
          {data && !full && (
            <>
              <ScrollView
                className="flex-1"
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="on-drag"
              >
                <View className="gap-5 pt-4 pb-4">
                  <PetFormFields
                    name={name}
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
              </ScrollView>
              <View className="gap-2 pt-3">
                {failed && (
                  <Typography className="text-danger" accessibilityRole="alert">
                    Couldn’t save your pet. Try again.
                  </Typography>
                )}
                <Button testID="welcome-pet" size="lg" isDisabled={saving} onPress={welcomePet}>
                  {saving && <Spinner size="sm" color={penPaint.cream} />}
                  <Button.Label className="min-w-0 shrink text-center" numberOfLines={1}>
                    {saving ? 'Saving…' : draft.name ? `Welcome ${draft.name}` : 'Welcome pet'}
                  </Button.Label>
                </Button>
              </View>
            </>
          )}
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}
