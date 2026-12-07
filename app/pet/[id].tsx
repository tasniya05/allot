import * as Haptics from 'expo-haptics';
import { Redirect, Stack, router, useLocalSearchParams, useNavigation } from 'expo-router';
import {
  Button,
  Dialog,
  FieldError,
  Input,
  Label,
  Skeleton,
  Spinner,
  TextField,
  Typography,
  useThemeColor,
} from 'heroui-native';
import { BookOpen, Moon, Sun } from 'lucide-react-native';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { FlatList, Keyboard, KeyboardAvoidingView, Platform, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { CareLogRow } from '@/components/CareLogRow';
import { PetCareHeader } from '@/components/PetCareHeader';
import type { PetReaction } from '@/components/PetSprite';
import { Screen } from '@/components/ui/Screen';
import {
  MAX_ACTIVE_PETS,
  PET_LIMIT_MESSAGE,
  type AllotData,
  type CareLog,
  type Pet,
} from '@/lib/allotStore';
import { findPetAboveLead, getLogsThisWeek, getMood, getShares } from '@/lib/care';
import { usePenSession } from '@/lib/penSession';
import { penPaint } from '@/lib/penTheme';

const UNDO_MS = 5000;
const returnToPen = () => router.dismissTo('/');

export default function PetScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, data, retry, saveDisplayedPen } = usePenSession();
  const [background, foreground] = useThemeColor(['background', 'foreground']);
  const pet = data?.pets.find((entry) => entry.id === id);

  if (state.status === 'setup') return <Redirect href="/" />;

  return (
    <Screen>
      <Stack.Screen
        options={{
          title: 'Pet',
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
          className="mx-auto w-full max-w-[480px] gap-5 px-5 pt-2"
          accessibilityLabel="Loading pet"
        >
          <Skeleton className="h-[280px] rounded-[30px]" />
          <Skeleton className="h-16 rounded-[18px]" />
          <Skeleton className="h-20 rounded-[18px]" />
        </View>
      )}
      {state.status === 'error' && (
        <View className="items-center gap-3 px-5 pt-6">
          <Typography accessibilityRole="alert">Couldn’t load your pet.</Typography>
          <Button onPress={retry}>
            <Button.Label>Try again</Button.Label>
          </Button>
        </View>
      )}
      {state.status === 'ready' &&
        data &&
        (pet ? (
          <PetDetail key={pet.id} data={data} pet={pet} now={state.date} save={saveDisplayedPen} />
        ) : (
          <View className="items-center gap-3 px-5 pt-6">
            <Typography>This pet isn’t in the pen.</Typography>
            <Button onPress={returnToPen}>
              <Button.Label>Back to the pen</Button.Label>
            </Button>
          </View>
        ))}
    </Screen>
  );
}

function PetDetail({
  data,
  pet,
  now,
  save,
}: {
  data: AllotData;
  pet: Pet;
  now: Date;
  save: (data: AllotData) => Promise<void>;
}) {
  const navigation = useNavigation();
  const reducedMotion = useReducedMotion();
  const list = useRef<ComponentRef<typeof FlatList<CareLog>>>(null);
  const locked = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirmNap, setConfirmNap] = useState(false);
  const [custom, setCustom] = useState(false);
  const [draft, setDraft] = useState('');
  const [invalid, setInvalid] = useState(false);
  const [undo, setUndo] = useState<{ id: string; until: number } | null>(null);
  const [newLogId, setNewLogId] = useState<string | null>(null);
  const [reaction, setReaction] = useState<PetReaction | null>(null);
  const sleeping = pet.status === 'hibernating';
  const { weekStartDate, weeklyHours } = data.settings;
  const logs = getLogsThisWeek(data.careLogs, weekStartDate)
    .filter((log) => log.petId === pet.id)
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  const care = logs.reduce((total, log) => total + log.minutes, 0);
  const share = getShares(data.pets, weeklyHours)[pet.id];
  const mood = getMood(care, share, weekStartDate, now);

  useEffect(() => {
    if (!undo) return undefined;
    const timer = setTimeout(() => setUndo(null), Math.max(0, undo.until - Date.now()));
    return () => clearTimeout(timer);
  }, [undo]);

  function showError(message: string) {
    setError(message);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
  }

  async function update(next: AllotData, message: string, afterSave: () => void) {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    setError('');
    try {
      await save(next);
      afterSave();
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      showError(message);
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }

  function feed(minutes: number) {
    if (sleeping || locked.current) return;
    Keyboard.dismiss();
    const timestamp = new Date().toISOString();
    const log = {
      id: `care-${timestamp}-${data.careLogs.length}`,
      petId: pet.id,
      minutes,
      timestamp,
    };
    void update(
      { ...data, careLogs: [...data.careLogs, log] },
      'Couldn’t log care. Try again.',
      () => {
        setNewLogId(log.id);
        setUndo({ id: log.id, until: Date.now() + UNDO_MS });
        setReaction({ kind: 'feed' });
        setCustom(false);
        list.current?.scrollToOffset({ offset: 0, animated: !reducedMotion });
      },
    );
  }

  function submitCustom() {
    const minutes = Number(draft);
    if (!/^\d+$/.test(draft.trim()) || !Number.isSafeInteger(minutes) || minutes < 1) {
      setInvalid(true);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    feed(minutes);
  }

  function removeLog(id: string) {
    void update(
      { ...data, careLogs: data.careLogs.filter((log) => log.id !== id) },
      'Couldn’t remove that log. Try again.',
      () => {
        setUndo((current) => (current?.id === id ? null : current));
      },
    );
  }

  function hibernate() {
    const pets = data.pets.map((entry): Pet =>
      entry.id === pet.id ? { ...entry, status: 'hibernating', isLead: false } : entry,
    );
    void update({ ...data, pets }, 'Couldn’t tuck your pet in. Try again.', () => {
      setConfirmNap(false);
      if (navigation.isFocused()) returnToPen();
    });
  }

  function wake() {
    if (data.pets.filter((entry) => entry.status === 'active').length >= MAX_ACTIVE_PETS) {
      showError(PET_LIMIT_MESSAGE);
      return;
    }
    const pets = data.pets.map((entry): Pet =>
      entry.id === pet.id ? { ...entry, status: 'active' } : entry,
    );
    if (findPetAboveLead(pets)) {
      showError(
        `${pet.name} has more paws than your lead. Adjust your lead’s paws before waking ${pet.name}.`,
      );
      return;
    }
    void update({ ...data, pets }, 'Couldn’t wake your pet. Try again.', () => {
      setReaction({ kind: 'wake' });
      list.current?.scrollToOffset({ offset: 0, animated: !reducedMotion });
    });
  }

  function openCustom() {
    setError('');
    setDraft('');
    setInvalid(false);
    setCustom(true);
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View className="mx-auto w-full max-w-[480px] flex-1 px-5">
        <FlatList
          ref={list}
          data={logs}
          keyExtractor={(log) => log.id}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 20 }}
          ItemSeparatorComponent={() => <View className="h-1.5" />}
          ListHeaderComponent={
            <PetCareHeader
              pet={pet}
              mood={mood}
              care={care}
              share={share}
              reaction={reaction}
              busy={busy || custom}
              onFeed={feed}
              onCustom={openCustom}
            />
          }
          renderItem={({ item }) => (
            <CareLogRow
              log={item}
              busy={busy || custom}
              isNew={item.id === newLogId}
              onDelete={() => removeLog(item.id)}
            />
          )}
          ListEmptyComponent={
            <View className="border-pen-line flex-row flex-wrap items-center gap-2.5 rounded-[17px] border px-3 py-2">
              <BookOpen size={18} strokeWidth={1.8} color={penPaint.outline} />
              <Typography className="text-muted min-w-[100px] flex-1 text-sm">
                {sleeping ? 'No care logged before this nap.' : 'No care logged this week yet.'}
              </Typography>
              {!sleeping && (
                <Button size="sm" variant="ghost" isDisabled={busy || custom} onPress={openCustom}>
                  <Button.Label>Log care</Button.Label>
                </Button>
              )}
            </View>
          }
          ListFooterComponent={
            <View className="mt-6">
              {sleeping ? (
                <Button testID="wake-pet" size="lg" isDisabled={busy} onPress={wake}>
                  <Sun size={19} strokeWidth={1.8} color={penPaint.cream} />
                  <Button.Label>Wake up</Button.Label>
                </Button>
              ) : (
                <Button
                  testID="hibernate-pet"
                  size="lg"
                  variant="outline"
                  className="border-pen-line"
                  isDisabled={busy || custom}
                  onPress={() => {
                    setError('');
                    setConfirmNap(true);
                  }}
                >
                  <Moon size={18} strokeWidth={1.8} color={penPaint.sleeping} />
                  <Button.Label>Hibernate</Button.Label>
                </Button>
              )}
            </View>
          }
        />
        {(custom || undo || (busy && !confirmNap) || (!!error && !confirmNap)) && (
          <View className="border-pen-line gap-2 border-t pt-2 pb-2">
            {!!error && !confirmNap && (
              <Typography className="text-danger text-sm" accessibilityRole="alert">
                {error}
              </Typography>
            )}
            {custom ? (
              <>
                <TextField isInvalid={invalid} isDisabled={busy}>
                  <Label>Minutes of care</Label>
                  <Input
                    testID="custom-care-minutes"
                    className="border-pen-line bg-pen-paper rounded-[16px] border"
                    autoFocus
                    value={draft}
                    onChangeText={(text) => {
                      setDraft(text);
                      setInvalid(false);
                    }}
                    keyboardType="number-pad"
                    maxLength={7}
                  />
                  {invalid && <FieldError>Enter a whole number of minutes above zero.</FieldError>}
                </TextField>
                <View className="flex-row justify-end gap-2">
                  <Button
                    variant="ghost"
                    isDisabled={busy}
                    onPress={() => {
                      Keyboard.dismiss();
                      setError('');
                      setCustom(false);
                    }}
                  >
                    <Button.Label>Cancel</Button.Label>
                  </Button>
                  <Button testID="submit-custom-care" isDisabled={busy} onPress={submitCustom}>
                    {busy && <Spinner size="sm" color={penPaint.cream} />}
                    <Button.Label>Log care</Button.Label>
                  </Button>
                </View>
              </>
            ) : (
              <View className="flex-row items-center justify-between gap-2">
                {busy ? (
                  <View className="flex-row items-center gap-2">
                    <Spinner size="sm" />
                    <Typography className="text-muted text-sm">Saving…</Typography>
                  </View>
                ) : undo ? (
                  <Typography className="text-muted text-sm" accessibilityLiveRegion="polite">
                    Care logged
                  </Typography>
                ) : null}
                {undo && (
                  <Button
                    testID="undo-care"
                    variant="ghost"
                    size="sm"
                    isDisabled={busy}
                    onPress={() => {
                      if (Date.now() < undo.until) removeLog(undo.id);
                    }}
                  >
                    <Button.Label>Undo</Button.Label>
                  </Button>
                )}
              </View>
            )}
          </View>
        )}
      </View>
      <Dialog
        isOpen={confirmNap}
        onOpenChange={(open) => {
          if (!busy) {
            setError('');
            setConfirmNap(open);
          }
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay />
          <Dialog.Content className="bg-pen-paper gap-3 rounded-[26px]">
            <Dialog.Title>Tuck {pet.name} in for a nap?</Dialog.Title>
            <Dialog.Description>
              Its share goes to your other pets, and it’ll wake up right where it left off.
            </Dialog.Description>
            {pet.isLead && (
              <Typography className="text-pen-rose-ink text-sm font-semibold">
                {pet.name} is your lead. Tucking them in means no lead this week.
              </Typography>
            )}
            {!!error && confirmNap && (
              <Typography className="text-danger text-sm" accessibilityRole="alert">
                {error}
              </Typography>
            )}
            <View className="flex-row flex-wrap justify-end gap-2">
              <Button
                variant="ghost"
                isDisabled={busy}
                onPress={() => {
                  setError('');
                  setConfirmNap(false);
                }}
              >
                <Button.Label>Cancel</Button.Label>
              </Button>
              <Button testID="confirm-hibernate" isDisabled={busy} onPress={hibernate}>
                {busy && <Spinner size="sm" color={penPaint.cream} />}
                <Button.Label>Hibernate</Button.Label>
              </Button>
            </View>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog>
    </KeyboardAvoidingView>
  );
}
