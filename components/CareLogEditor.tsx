import * as Haptics from 'expo-haptics';
import { Button, Input, Label, Spinner, TextField, Typography } from 'heroui-native';
import { useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  useWindowDimensions,
  View,
} from 'react-native';

import { CareLogDateField } from '@/components/CareLogDateField';
import { Sheet } from '@/components/ui/Sheet';
import type { CareLog } from '@/lib/allotStore';
import { deleteCareLog, isReviewedLogWeek, updateCareLog } from '@/lib/careLogs';
import { usePenSession } from '@/lib/penSession';
import { parseTaskMinutes } from '@/lib/tasks';
import { getDisplayName } from '@/lib/themes';

export type CareLogSelection = { log: CareLog; confirmDelete?: boolean };

export function CareLogEditor({
  selection,
  onClose,
}: {
  selection: CareLogSelection | null;
  onClose: () => void;
}) {
  // Keep the modal mounted while it closes, but reset its draft per entry.
  const [busy, setBusy] = useState(false);
  return (
    <Sheet isPresented={selection !== null} onDismiss={onClose} isDismissible={!busy}>
      {selection && (
        <EditorForm
          key={selection.log.id}
          selection={selection}
          busy={busy}
          setBusy={setBusy}
          onClose={onClose}
        />
      )}
    </Sheet>
  );
}

function EditorForm({
  selection: { log, confirmDelete },
  busy,
  setBusy,
  onClose,
}: {
  selection: CareLogSelection;
  busy: boolean;
  setBusy: (busy: boolean) => void;
  onClose: () => void;
}) {
  const { data, saveDisplayedPen } = usePenSession();
  const { height, width } = useWindowDimensions();
  const locked = useRef(false);
  const [maximum] = useState(() => new Date());
  const [minutes, setMinutes] = useState(String(log.minutes));
  const [date, setDate] = useState(() => new Date(log.timestamp));
  const [petId, setPetId] = useState(log.petId);
  const [taskId, setTaskId] = useState(log.taskId ?? '');
  const [expanded, setExpanded] = useState<'companion' | 'task' | null>(null);
  const [confirm, setConfirm] = useState(Boolean(confirmDelete));
  const [error, setError] = useState('');
  if (!data) return null;

  const companions = data.pets.map((pet) => ({
    id: pet.id,
    label: getDisplayName(pet, data.settings.companionTheme),
  }));
  if (!companions.some(({ id }) => id === log.petId))
    companions.push({ id: log.petId, label: log.petName ?? 'Former companion' });
  const tasks = data.tasks.filter((task) => task.petId === petId);
  const selectedTask = tasks.find((task) => task.id === taskId);
  const reviewed =
    date.getTime() !== new Date(log.timestamp).getTime() && isReviewedLogWeek(data, date);

  function showError(message: string) {
    setError(message);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
  }

  async function submit(remove: boolean) {
    if (!data || locked.current) return;
    const result = remove
      ? deleteCareLog(data, log.id)
      : updateCareLog(
          data,
          log.id,
          {
            minutes: parseTaskMinutes(minutes) ?? 0,
            timestamp: date.toISOString(),
            petId,
            taskId: selectedTask?.id,
          },
          new Date(),
        );
    if (!result.data) return showError(result.error);
    locked.current = true;
    Keyboard.dismiss();
    setBusy(true);
    setError('');
    try {
      await saveDisplayedPen(result.data);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onClose();
    } catch {
      showError(
        remove ? 'Couldn’t delete this entry. Try again.' : 'Couldn’t save this entry. Try again.',
      );
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }

  function toggle(field: 'companion' | 'task') {
    Keyboard.dismiss();
    setExpanded((current) => (current === field ? null : field));
  }

  function changeDate(next: Date) {
    setDate(next);
    setError('');
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="gap-4"
    >
      <Sheet.Header title={confirm ? 'Delete time entry?' : 'Edit time entry'} />
      {confirm ? (
        <Sheet.Body>
          <Typography>This removes the logged time. It can’t be undone.</Typography>
        </Sheet.Body>
      ) : (
        <ScrollView
          style={{ flexGrow: 0, maxHeight: Math.floor(height * 0.5) }}
          keyboardShouldPersistTaps="handled"
        >
          <Sheet.Body className="gap-4 py-1">
            <TextField isDisabled={busy}>
              <Label>Minutes</Label>
              <Input
                value={minutes}
                onChangeText={(value) => {
                  setMinutes(value);
                  setError('');
                }}
                keyboardType="number-pad"
                variant="secondary"
                className="border-pen-line bg-pen-paper rounded-[16px] border"
              />
            </TextField>
            <View className={width < 370 ? 'gap-3' : 'flex-row gap-3'}>
              {(['date', 'time'] as const).map((mode) => (
                <View key={mode} className={width < 370 ? 'min-w-0' : 'min-w-0 flex-1'}>
                  <CareLogDateField
                    mode={mode}
                    value={date}
                    maximum={maximum}
                    onChange={changeDate}
                    disabled={busy}
                  />
                </View>
              ))}
            </View>
            {reviewed && (
              <Typography className="text-muted text-sm" accessibilityLiveRegion="polite">
                This changes a week you&apos;ve already reviewed.
              </Typography>
            )}
            <EntryChoice
              label="Companion"
              options={companions}
              value={petId}
              open={expanded === 'companion'}
              busy={busy}
              onToggle={() => toggle('companion')}
              onSelect={(id) => {
                if (id !== petId) {
                  void Haptics.selectionAsync();
                  setPetId(id);
                  setTaskId('');
                }
                setError('');
                setExpanded(null);
              }}
            />
            <EntryChoice
              label="Task (optional)"
              options={[
                { id: '', label: 'No task' },
                ...tasks.map((task) => ({ id: task.id, label: task.title })),
              ]}
              value={selectedTask?.id ?? ''}
              open={expanded === 'task'}
              busy={busy}
              onToggle={() => toggle('task')}
              onSelect={(id) => {
                if (id !== (selectedTask?.id ?? '')) void Haptics.selectionAsync();
                setTaskId(id);
                setError('');
                setExpanded(null);
              }}
            />
          </Sheet.Body>
        </ScrollView>
      )}
      <Sheet.Footer className="pb-2">
        {!!error && (
          <Typography className="text-danger text-sm" accessibilityRole="alert">
            {error}
          </Typography>
        )}
        {!confirm && (
          <Button isDisabled={busy} onPress={() => void submit(false)}>
            {busy && <Spinner size="sm" />}
            <Button.Label>{busy ? 'Saving…' : 'Save'}</Button.Label>
          </Button>
        )}
        <View className="flex-row justify-between gap-2">
          <Button
            variant="ghost"
            isDisabled={busy}
            onPress={() => {
              if (confirm && !confirmDelete) {
                setConfirm(false);
                setError('');
              } else onClose();
            }}
          >
            <Button.Label>Cancel</Button.Label>
          </Button>
          <Button
            variant={confirm ? 'danger' : 'ghost'}
            isDisabled={busy}
            onPress={() => {
              if (confirm) void submit(true);
              else {
                Keyboard.dismiss();
                setError('');
                setConfirm(true);
              }
            }}
          >
            {confirm && busy && <Spinner size="sm" />}
            <Button.Label className={confirm ? undefined : 'text-danger'}>
              {confirm && busy ? 'Deleting…' : 'Delete'}
            </Button.Label>
          </Button>
        </View>
      </Sheet.Footer>
    </KeyboardAvoidingView>
  );
}

function EntryChoice({
  label,
  options,
  value,
  open,
  busy,
  onToggle,
  onSelect,
}: {
  label: string;
  options: { id: string; label: string }[];
  value: string;
  open: boolean;
  busy: boolean;
  onToggle: () => void;
  onSelect: (value: string) => void;
}) {
  const selected = options.find((option) => option.id === value)?.label;
  return (
    <View className="gap-1">
      <Label>{label}</Label>
      <Button
        variant="outline"
        className="justify-start"
        accessibilityLabel={`${label}: ${selected}`}
        accessibilityState={{ expanded: open }}
        isDisabled={busy}
        onPress={onToggle}
      >
        <Button.Label numberOfLines={1} className="shrink">
          {selected}
        </Button.Label>
      </Button>
      {open && (
        <View className="border-pen-line bg-pen-paper gap-1 rounded-[16px] border p-1">
          {options.map(({ id, label: option }) => (
            <Button
              key={id}
              variant={id === value ? 'secondary' : 'ghost'}
              className="justify-start"
              accessibilityState={{ selected: id === value }}
              isDisabled={busy}
              onPress={() => onSelect(id)}
            >
              <Button.Label className="shrink" numberOfLines={2}>
                {option}
              </Button.Label>
            </Button>
          ))}
        </View>
      )}
    </View>
  );
}
