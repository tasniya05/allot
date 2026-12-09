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
import { BookOpen, Sun } from 'lucide-react-native';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { FlatList, Keyboard, ScrollView, View, type ScrollViewProps } from 'react-native';
import { KeyboardAwareScrollView, KeyboardStickyView } from 'react-native-keyboard-controller';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CareLogEditor, type CareLogSelection } from '@/components/CareLogEditor';
import { CareLogRow } from '@/components/CareLogRow';
import {
  CompanionRemovalActions,
  CompanionRemovalDialog,
  type RemovalAction,
} from '@/components/CompanionRemoval';
import { deleteCompanion, graduate } from '@/lib/companions';
import { PetCareHeader } from '@/components/PetCareHeader';
import type { PetReaction } from '@/components/PetSprite';
import { PetTasks } from '@/components/PetTasks';
import { TaskFinishSheet } from '@/components/TaskFinishSheet';
import { Screen } from '@/components/ui/Screen';
import { MAX_ACTIVE_PETS, type AllotData, type CareLog, type Pet } from '@/lib/allotStore';
import { getLeads, getLogsThisWeek, getMood, getShares } from '@/lib/care';
import { deleteCareLog } from '@/lib/careLogs';
import { usePenSession } from '@/lib/penSession';
import { usePenPaint } from '@/lib/penTheme';
import { useThemePack } from '@/lib/themes/useThemePack';
import { companionLimitMessage, getDisplayName } from '@/lib/themes';
import { EditCompanionSheet } from '@/components/EditCompanionSheet';
import { CompanionRestIcon } from '@/components/CompanionMarks';
import {
  addTask,
  finishTask,
  getDoneThisWeek,
  getOpenTasks,
  getTaskTime,
  MAX_OPEN_TASKS,
  type Task,
  type TaskSize,
} from '@/lib/tasks';

const UNDO_MS = 5000;
const returnToPen = () => router.dismissTo('/');

function renderPetScrollComponent(props: ScrollViewProps) {
  return <KeyboardAwareScrollView {...props} bottomOffset={24} />;
}

export default function PetScreen() {
  const { id: theme, copy } = useThemePack();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, data, retry, saveDisplayedPen } = usePenSession();
  const [background, foreground] = useThemeColor(['background', 'foreground']);
  const pet = data?.pets.find((entry) => entry.id === id);

  if (state.status === 'setup') return <Redirect href="/" />;

  return (
    <Screen>
      <Stack.Screen
        options={{
          title: pet
            ? getDisplayName(pet, theme)
            : `${copy.companion[0].toUpperCase()}${copy.companion.slice(1)}`,
          headerStyle: { backgroundColor: background },
          headerTintColor: foreground,
          headerShadowVisible: false,
          contentStyle: { backgroundColor: background },
          headerRight: ({ canGoBack }) =>
            canGoBack ? null : (
              <Button size="sm" variant="ghost" onPress={returnToPen}>
                <Button.Label>Home</Button.Label>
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
            <Typography>This {copy.companion} couldn’t be found.</Typography>
            <Button onPress={returnToPen}>
              <Button.Label>Back to Home</Button.Label>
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
  const penPaint = usePenPaint();
  const { id: theme, copy } = useThemePack();
  const [editOpen, setEditOpen] = useState(false);
  const displayName = getDisplayName(pet, theme);
  const navigation = useNavigation();
  const { bottom: bottomInset } = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const list = useRef<ComponentRef<typeof FlatList<CareLog>>>(null);
  const locked = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirmNap, setConfirmNap] = useState(false);
  const [removal, setRemoval] = useState<RemovalAction | 'farewell' | null>(null);
  const [taskToFinish, setTaskToFinish] = useState<Task | null>(null);
  const [logSelection, setLogSelection] = useState<CareLogSelection | null>(null);
  const [careEntry, setCareEntry] = useState<{ minutes: number | null; taskId?: string } | null>(
    null,
  );
  const [draft, setDraft] = useState('');
  const [invalid, setInvalid] = useState(false);
  const [undo, setUndo] = useState<{ id: string; until: number } | null>(null);
  const [newLogId, setNewLogId] = useState<string | null>(null);
  const [reaction, setReaction] = useState<PetReaction | null>(null);
  const sleeping = pet.status === 'hibernating';
  const { weekStartDate, weekEndDate, weeklyHours } = data.settings;
  const openTasks = getOpenTasks(data.tasks, pet.id);
  const doneTasks = getDoneThisWeek(data.tasks, pet.id, weekStartDate, weekEndDate);
  const editingCare = careEntry !== null;
  const custom = editingCare && careEntry.minutes === null;
  const logs = getLogsThisWeek(data.careLogs, weekStartDate, weekEndDate)
    .filter((log) => log.petId === pet.id)
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  const care = logs.reduce((total, log) => total + log.minutes, 0);
  const share = getShares(data.pets, weeklyHours)[pet.id];
  const mood = getMood(care, share, weekStartDate, now, weekEndDate);

  useEffect(() => {
    if (!undo) return undefined;
    const timer = setTimeout(() => setUndo(null), Math.max(0, undo.until - Date.now()));
    return () => clearTimeout(timer);
  }, [undo]);

  useEffect(() => {
    if (reaction?.kind !== 'task') return undefined;
    const timer = setTimeout(() => setReaction(null), 2400);
    return () => clearTimeout(timer);
  }, [reaction]);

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

  function feed(minutes: number, taskId?: string) {
    if (sleeping || locked.current) return;
    Keyboard.dismiss();
    const timestamp = new Date().toISOString();
    const task = openTasks.find((entry) => entry.id === taskId);
    const log: CareLog = {
      id: `care-${timestamp}-${data.careLogs.length}`,
      petId: pet.id,
      minutes,
      timestamp,
      ...(task ? { taskId: task.id, taskTitle: task.title } : {}),
    };
    void update(
      { ...data, careLogs: [...data.careLogs, log] },
      'Couldn’t log care. Try again.',
      () => {
        setNewLogId(log.id);
        setUndo({ id: log.id, until: Date.now() + UNDO_MS });
        setReaction({ kind: 'feed' });
        setCareEntry(null);
        list.current?.scrollToOffset({ offset: 0, animated: !reducedMotion });
      },
    );
  }

  function submitCare() {
    if (!careEntry) return;
    const minutes = careEntry.minutes ?? Number(draft);
    if (custom && (!/^\d+$/.test(draft.trim()) || !Number.isSafeInteger(minutes) || minutes < 1)) {
      setInvalid(true);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    feed(minutes, careEntry.taskId);
  }

  function saveTask(title: string, size: TaskSize | undefined, onSaved: () => void) {
    if (sleeping || editingCare || locked.current || openTasks.length >= MAX_OPEN_TASKS) return;
    const createdAt = new Date().toISOString();
    const tasks = addTask(data.tasks, pet, {
      id: `task-${pet.id}-${createdAt}`,
      title,
      createdAt,
      ...(size ? { size } : {}),
    });
    if (tasks === data.tasks) return;
    void update({ ...data, tasks }, 'Couldn’t add that task. Try again.', () => {
      Keyboard.dismiss();
      onSaved();
    });
  }

  function openFinishSheet(id: string) {
    if (sleeping || editingCare || locked.current) return;
    const task = openTasks.find((entry) => entry.id === id);
    if (!task) return;
    Keyboard.dismiss();
    setError('');
    setTaskToFinish(task);
  }

  function submitTaskFinish(minutes: number | null) {
    if (!taskToFinish || locked.current) return;
    const next = finishTask(data, pet, taskToFinish.id, new Date().toISOString(), minutes);
    if (next === data) return;
    Keyboard.dismiss();
    void update(next, 'Couldn’t finish that task. Try again.', () => {
      setTaskToFinish(null);
      if (next.careLogs !== data.careLogs) {
        setNewLogId(next.careLogs[next.careLogs.length - 1].id);
      }
      list.current?.scrollToOffset({ offset: 0, animated: false });
      setReaction({ kind: 'task' });
    });
  }

  function removeTask(id: string) {
    if (sleeping || editingCare || locked.current) return;
    void update(
      { ...data, tasks: data.tasks.filter((task) => task.id !== id) },
      'Couldn’t remove that task. Try again.',
      () => {},
    );
  }

  function removeLog(id: string) {
    const result = deleteCareLog(data, id);
    if (!result.data) return showError(result.error);
    void update(result.data, 'Couldn’t remove that log. Try again.', () => {
      setUndo((current) => (current?.id === id ? null : current));
    });
  }

  function requestRemoval(action: RemovalAction) {
    setEditOpen(false);
    setError('');
    setRemoval(action);
  }

  function confirmRemoval(action: RemovalAction) {
    if (action === 'delete') {
      void update(
        deleteCompanion(data, pet.id),
        'Couldn’t delete the companion. Try again.',
        () => {
          if (navigation.isFocused()) returnToPen();
        },
      );
      return;
    }
    void update(
      graduate(data, pet.id, new Date()),
      'Couldn’t move the companion to History. Try again.',
      () => {
        setRemoval('farewell');
      },
    );
  }

  function closeRemoval() {
    setError('');
    if (removal === 'farewell') returnToPen();
    setRemoval(null);
  }

  function hibernate() {
    const pets = data.pets.map((entry): Pet =>
      entry.id === pet.id ? { ...entry, status: 'hibernating' } : entry,
    );
    void update(
      { ...data, pets },
      `Couldn’t ${copy.hibernate.toLowerCase()} ${displayName}. Try again.`,
      () => {
        setConfirmNap(false);
        if (navigation.isFocused()) returnToPen();
      },
    );
  }

  function wake() {
    if (data.pets.filter((entry) => entry.status === 'active').length >= MAX_ACTIVE_PETS) {
      showError(companionLimitMessage(copy));
      return;
    }
    const pets = data.pets.map((entry): Pet =>
      entry.id === pet.id ? { ...entry, status: 'active' } : entry,
    );
    void update({ ...data, pets }, 'Couldn’t resume care. Try again.', () => {
      setReaction({ kind: 'wake' });
      list.current?.scrollToOffset({ offset: 0, animated: !reducedMotion });
    });
  }

  function openCustom() {
    setError('');
    setDraft('');
    setInvalid(false);
    setCareEntry({ minutes: null });
  }

  function logPreset(minutes: number) {
    if (openTasks.length === 0) {
      feed(minutes);
    } else {
      setError('');
      setCareEntry({ minutes });
    }
  }

  return (
    <>
      {pet.status === 'graduated' ? (
        <View className="mx-auto w-full max-w-[480px] gap-3 px-5 pt-6">
          {!removal && (
            <>
              <Typography>{displayName} is in History.</Typography>
              <Button onPress={() => router.dismissTo('/time-history')}>
                <Button.Label>See History</Button.Label>
              </Button>
            </>
          )}
        </View>
      ) : (
        <View className="mx-auto w-full max-w-[480px] flex-1 px-5">
          <FlatList
            ref={list}
            renderScrollComponent={renderPetScrollComponent}
            data={logs}
            keyExtractor={(log) => log.id}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 20 }}
            ItemSeparatorComponent={() => <View className="h-1.5" />}
            ListHeaderComponent={
              <View className="gap-5 pb-2">
                <PetCareHeader
                  pet={pet}
                  lead={getLeads(data.pets).includes(pet)}
                  mood={mood}
                  care={care}
                  share={share}
                  reaction={reaction}
                  busy={busy || editingCare}
                  onFeed={logPreset}
                  onCustom={openCustom}
                  onEdit={() => setEditOpen(true)}
                />
                <PetTasks
                  name={displayName}
                  open={openTasks}
                  done={doneTasks}
                  careLogs={data.careLogs}
                  sleeping={sleeping}
                  busy={busy || editingCare}
                  onAdd={saveTask}
                  onComplete={openFinishSheet}
                  onDelete={removeTask}
                />
                <Typography.Heading type="h2" className="text-xl font-extrabold tracking-[-0.35px]">
                  This week’s log
                </Typography.Heading>
              </View>
            }
            renderItem={({ item }) => (
              <CareLogRow
                log={item}
                taskTitle={
                  item.taskTitle ??
                  (item.taskId
                    ? data.tasks.find((task) => task.id === item.taskId)?.title
                    : undefined)
                }
                busy={busy || editingCare}
                isNew={item.id === newLogId}
                onPress={() => setLogSelection({ log: item })}
                onDelete={() => setLogSelection({ log: item, confirmDelete: true })}
              />
            )}
            ListEmptyComponent={
              <View className="border-pen-line flex-row flex-wrap items-center gap-2.5 rounded-[17px] border px-3 py-2">
                <BookOpen size={18} strokeWidth={1.8} color={penPaint.outline} />
                <Typography className="text-muted min-w-[100px] flex-1 text-sm">
                  {sleeping && theme === 'pets'
                    ? 'No care logged before this nap.'
                    : 'No care logged this week yet.'}
                </Typography>
                {!sleeping && (
                  <Button
                    size="sm"
                    variant="ghost"
                    isDisabled={busy || editingCare}
                    onPress={openCustom}
                  >
                    <Button.Label>Log care</Button.Label>
                  </Button>
                )}
              </View>
            }
            ListFooterComponent={
              <View className="mt-6 gap-5">
                {sleeping ? (
                  <Button testID="wake-pet" size="lg" isDisabled={busy} onPress={wake}>
                    <Sun size={19} strokeWidth={1.8} color={penPaint.onAccent} />
                    <Button.Label>{copy.wake}</Button.Label>
                  </Button>
                ) : (
                  <Button
                    testID="hibernate-pet"
                    size="lg"
                    variant="outline"
                    className="border-pen-line"
                    isDisabled={busy || editingCare}
                    onPress={() => {
                      setError('');
                      setConfirmNap(true);
                    }}
                  >
                    <CompanionRestIcon size={18} strokeWidth={1.8} color={penPaint.sleeping} />
                    <Button.Label>{copy.hibernate}</Button.Label>
                  </Button>
                )}
                <CompanionRemovalActions disabled={busy || editingCare} onAction={requestRemoval} />
              </View>
            }
          />
          {!taskToFinish &&
            !removal &&
            (editingCare || undo || (busy && !confirmNap) || (!!error && !confirmNap)) && (
              <KeyboardStickyView offset={{ opened: bottomInset }}>
                <View className="bg-background border-pen-line gap-2 border-t pt-2 pb-2">
                  {!!error && !confirmNap && (
                    <Typography className="text-danger text-sm" accessibilityRole="alert">
                      {error}
                    </Typography>
                  )}
                  {careEntry ? (
                    <>
                      {custom ? (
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
                          {invalid && (
                            <FieldError>Enter a whole number of minutes above zero.</FieldError>
                          )}
                        </TextField>
                      ) : (
                        <Typography className="text-sm font-semibold">
                          {`${careEntry.minutes} minutes of care`}
                        </Typography>
                      )}
                      {openTasks.length > 0 && (
                        <View className="gap-1">
                          <Typography className="text-muted text-sm font-medium">
                            What on?
                          </Typography>
                          <ScrollView
                            horizontal
                            keyboardShouldPersistTaps="handled"
                            contentContainerStyle={{ gap: 6, paddingVertical: 2 }}
                          >
                            {[{ id: undefined, title: 'None' }, ...openTasks].map(
                              ({ id, title }) => {
                                const selected = careEntry.taskId === id;
                                return (
                                  <Button
                                    key={id ?? 'none'}
                                    size="sm"
                                    variant={selected ? 'primary' : 'outline'}
                                    className="max-w-[225px] rounded-full"
                                    accessibilityLabel={title}
                                    accessibilityState={{ selected }}
                                    isDisabled={busy}
                                    onPress={() => {
                                      if (selected) return;
                                      setCareEntry({ ...careEntry, taskId: id });
                                      void Haptics.selectionAsync();
                                    }}
                                  >
                                    <Button.Label className="shrink" numberOfLines={1}>
                                      {title}
                                    </Button.Label>
                                  </Button>
                                );
                              },
                            )}
                          </ScrollView>
                        </View>
                      )}
                      <View className="flex-row flex-wrap justify-end gap-2">
                        <Button
                          variant="ghost"
                          isDisabled={busy}
                          onPress={() => {
                            Keyboard.dismiss();
                            setError('');
                            setCareEntry(null);
                          }}
                        >
                          <Button.Label>Cancel</Button.Label>
                        </Button>
                        <Button
                          testID={custom ? 'submit-custom-care' : 'submit-preset-care'}
                          isDisabled={busy}
                          onPress={submitCare}
                        >
                          {busy && <Spinner size="sm" color={penPaint.onAccent} />}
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
              </KeyboardStickyView>
            )}
        </View>
      )}
      <CompanionRemovalDialog
        action={removal}
        pet={pet}
        busy={busy}
        error={error}
        onClose={closeRemoval}
        onConfirm={confirmRemoval}
      />
      {editOpen && (
        <EditCompanionSheet
          pet={pet}
          onSave={(edited) =>
            save({
              ...data,
              pets: data.pets.map((entry) => (entry.id === pet.id ? edited : entry)),
            })
          }
          onClose={() => setEditOpen(false)}
          onRemove={requestRemoval}
        />
      )}
      <CareLogEditor selection={logSelection} onClose={() => setLogSelection(null)} />
      <TaskFinishSheet
        task={taskToFinish}
        logged={taskToFinish ? getTaskTime(taskToFinish.id, data.careLogs) : 0}
        busy={busy}
        error={error}
        onFinish={submitTaskFinish}
        onDismiss={() => {
          setTaskToFinish(null);
          setError('');
        }}
      />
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
            <Dialog.Title>
              {theme === 'pets'
                ? `Tuck ${displayName} in for a nap?`
                : `${copy.hibernate}: ${displayName}?`}
            </Dialog.Title>
            <Dialog.Description>
              {theme === 'pets'
                ? 'Its share goes to your other pets, and it’ll wake up right where it left off.'
                : 'Its share goes to your other active areas until you resume care.'}
            </Dialog.Description>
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
                {busy && <Spinner size="sm" color={penPaint.onAccent} />}
                <Button.Label>{copy.hibernate}</Button.Label>
              </Button>
            </View>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog>
    </>
  );
}
