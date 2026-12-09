import * as Haptics from 'expo-haptics';
import { Button, FieldError, Input, Label, Spinner, TextField, Typography } from 'heroui-native';
import { useState } from 'react';
import { Keyboard, ScrollView, useWindowDimensions, View } from 'react-native';

import { Sheet } from '@/components/ui/Sheet';
import { formatMinutes } from '@/lib/care';
import { usePenPaint } from '@/lib/penTheme';
import { getTaskEstimate, parseTaskMinutes, type Task } from '@/lib/tasks';

const quickMinutes = [15, 30, 60, 120] as const;

interface FinishFormProps {
  task: Task;
  logged: number;
  busy: boolean;
  error: string;
  onFinish: (minutes: number | null) => void;
}

export function TaskFinishSheet({
  task,
  onDismiss,
  ...props
}: Omit<FinishFormProps, 'task'> & { task: Task | null; onDismiss: () => void }) {
  return (
    <Sheet isPresented={task !== null} onDismiss={onDismiss} isDismissible={!props.busy}>
      {task && <FinishForm key={task.id} task={task} {...props} />}
    </Sheet>
  );
}

function FinishForm({ task, logged, busy, error, onFinish }: FinishFormProps) {
  const penPaint = usePenPaint();
  const { height, width } = useWindowDimensions();
  const narrowInset = width < 360 ? 'px-3' : undefined;
  const [draft, setDraft] = useState(() => String(getTaskEstimate(task) ?? ''));
  const [invalid, setInvalid] = useState(false);
  const [action, setAction] = useState<'log' | 'skip'>('log');
  const amount = parseTaskMinutes(draft);

  function submit(log: boolean) {
    if (log && amount === null) {
      setInvalid(true);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    setAction(log ? 'log' : 'skip');
    onFinish(log ? amount : null);
  }

  return (
    <>
      <ScrollView
        style={{ flexGrow: 0, maxHeight: Math.floor(height * 0.52) }}
        keyboardShouldPersistTaps="handled"
      >
        <Sheet.Header
          className={narrowInset}
          title={`How long did ${task.title} take?`}
          description={`Already logged: ${formatMinutes(logged)}`}
        />
        <Sheet.Body className={narrowInset ? 'px-3 pt-3' : 'pt-3'}>
          <View className="flex-row flex-wrap gap-2">
            {quickMinutes.map((minutes) => (
              <Button
                key={minutes}
                size="sm"
                variant={amount === minutes ? 'primary' : 'outline'}
                className="rounded-full"
                accessibilityState={{ selected: amount === minutes }}
                isDisabled={busy}
                onPress={() => {
                  Keyboard.dismiss();
                  if (amount !== minutes) void Haptics.selectionAsync();
                  setDraft(String(minutes));
                  setInvalid(false);
                }}
              >
                <Button.Label numberOfLines={1}>+{formatMinutes(minutes)}</Button.Label>
              </Button>
            ))}
          </View>
          <TextField isInvalid={invalid} isDisabled={busy}>
            <Label>Custom minutes</Label>
            <Input
              testID="task-finish-minutes"
              variant="secondary"
              className="border-pen-line bg-pen-paper rounded-[16px] border"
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
        </Sheet.Body>
      </ScrollView>
      <Sheet.Footer className={narrowInset}>
        {!!error && (
          <Typography className="text-danger text-sm" accessibilityRole="alert">
            {error}
          </Typography>
        )}
        <Button
          testID="task-log-and-finish"
          isDisabled={busy || !draft.trim()}
          onPress={() => submit(true)}
        >
          {busy && action === 'log' && <Spinner size="sm" color={penPaint.onAccent} />}
          <Button.Label>Log &amp; finish</Button.Label>
        </Button>
        <Button
          testID="task-finish-without-logging"
          variant="ghost"
          isDisabled={busy}
          onPress={() => submit(false)}
        >
          {busy && action === 'skip' && <Spinner size="sm" />}
          <Button.Label>Finish without logging</Button.Label>
        </Button>
      </Sheet.Footer>
    </>
  );
}
