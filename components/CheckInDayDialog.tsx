import * as Haptics from 'expo-haptics';
import {
  Button,
  Dialog,
  Label,
  Radio,
  RadioGroup,
  Spinner,
  Typography,
  useToast,
} from 'heroui-native';
import { useState } from 'react';
import { ScrollView, View, useWindowDimensions } from 'react-native';

import type { AllotData } from '@/lib/allotStore';
import { CHECK_IN_DAYS } from '@/lib/care';
import { scheduleCheckInDay } from '@/lib/weekPlan';

export function checkInDayNotice(day: string) {
  return `From next week your check-in is on ${day}.`;
}

export function CheckInDayDialog({
  data,
  save,
  onClose,
}: {
  data: AllotData;
  save: (data: AllotData) => Promise<void>;
  onClose: () => void;
}) {
  const { checkInDay, pendingCheckInDay } = data.settings;
  const savedDay = pendingCheckInDay?.day ?? checkInDay;
  const [day, setDay] = useState(savedDay);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const { height } = useWindowDimensions();
  const { toast } = useToast();

  async function saveDay() {
    setSaving(true);
    setFailed(false);
    const settings = scheduleCheckInDay(data.settings, day, new Date());
    try {
      await save({ ...data, settings });
      toast.show({
        label: settings.pendingCheckInDay
          ? checkInDayNotice(day)
          : `Your check-in stays on ${day}.`,
      });
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onClose();
    } catch {
      setSaving(false);
      setFailed(true);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  }

  return (
    <Dialog
      isOpen
      onOpenChange={(open) => {
        if (!open && !saving) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay />
        <Dialog.Content className="bg-pen-paper gap-3 rounded-[26px]">
          <Dialog.Title>Change check-in day</Dialog.Title>
          <Dialog.Description>Current check-in: {checkInDay}</Dialog.Description>
          <ScrollView style={{ maxHeight: Math.min(330, Math.max(96, height - 290)) }}>
            <RadioGroup
              className="gap-0"
              value={day}
              isDisabled={saving}
              onValueChange={(value) => {
                const next = CHECK_IN_DAYS.find((item) => item === value);
                if (next && next !== day) {
                  setDay(next);
                  void Haptics.selectionAsync();
                }
              }}
            >
              {CHECK_IN_DAYS.map((item) => (
                <RadioGroup.Item key={item} value={item} className="min-h-11 justify-between py-0">
                  <Label>{item}</Label>
                  <Radio
                    className={
                      item === day
                        ? 'rounded-full border border-transparent'
                        : 'border-muted rounded-full border'
                    }
                  />
                </RadioGroup.Item>
              ))}
            </RadioGroup>
          </ScrollView>
          {day !== checkInDay && (
            <Typography className="text-muted text-sm" accessibilityLiveRegion="polite">
              {checkInDayNotice(day)}
            </Typography>
          )}
          {failed && (
            <Typography className="text-danger text-sm" accessibilityRole="alert">
              Couldn’t save your check-in day. Try again.
            </Typography>
          )}
          <View className="flex-row justify-end gap-2">
            <Button variant="ghost" isDisabled={saving} onPress={onClose}>
              <Button.Label>Cancel</Button.Label>
            </Button>
            <Button isDisabled={saving || day === savedDay} onPress={() => void saveDay()}>
              {saving && <Spinner size="sm" />}
              <Button.Label>{saving ? 'Saving…' : 'Save'}</Button.Label>
            </Button>
          </View>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog>
  );
}
