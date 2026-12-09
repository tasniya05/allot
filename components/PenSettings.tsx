import * as Haptics from 'expo-haptics';
import { Button, Dialog, Menu, Spinner, Typography } from 'heroui-native';
import { router } from 'expo-router';
import { CalendarDays, Clock3, FlaskConical, Settings } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { AppearanceSettings } from '@/components/AppearanceSettings';
import { CheckInDayDialog } from '@/components/CheckInDayDialog';
import { WeeklyHoursStepper } from '@/components/WeeklyHoursStepper';
import type { AllotData } from '@/lib/allotStore';
import { usePenPaint } from '@/lib/penTheme';
import { useThemePack } from '@/lib/themes/useThemePack';
import { CompanionWeightIcon } from '@/components/CompanionMarks';
import { Palette } from 'lucide-react-native';

export function PenSettings({
  data,
  onSave,
  isDemo,
  onToggleDemo,
  onSaveHours,
}: {
  data: AllotData;
  onSave: (data: AllotData) => Promise<void>;
  isDemo: boolean;
  onToggleDemo: () => void;
  onSaveHours: (hours: number) => Promise<void>;
}) {
  const penPaint = usePenPaint();
  const { copy } = useThemePack();
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const { weeklyHours } = data.settings;
  const [dayOpen, setDayOpen] = useState(false);
  const [hoursOpen, setHoursOpen] = useState(false);
  const [hours, setHours] = useState(weeklyHours);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  function openHours() {
    setHours(weeklyHours);
    setFailed(false);
    setHoursOpen(true);
  }

  async function saveHours() {
    setSaving(true);
    setFailed(false);
    try {
      await onSaveHours(hours);
      setHoursOpen(false);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      setFailed(true);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Menu>
        <Menu.Trigger asChild>
          <Button
            variant="outline"
            isIconOnly
            className="border-pen-line bg-pen-paper size-11"
            accessibilityLabel="Settings"
          >
            <Settings size={19} strokeWidth={1.8} color={penPaint.outline} />
          </Button>
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Overlay />
          <Menu.Content
            presentation="popover"
            placement="bottom"
            align="end"
            width={218}
            className="border-pen-line bg-pen-paper"
          >
            <Menu.Item onPress={() => setAppearanceOpen(true)}>
              <Palette size={17} strokeWidth={1.8} color={penPaint.outline} />
              <Menu.ItemTitle>Appearance &amp; theme</Menu.ItemTitle>
            </Menu.Item>
            <Menu.Item onPress={openHours}>
              <Clock3 size={17} strokeWidth={1.8} color={penPaint.outline} />
              <Menu.ItemTitle>Change weekly hours</Menu.ItemTitle>
            </Menu.Item>
            <Menu.Item onPress={() => setDayOpen(true)}>
              <CalendarDays size={17} strokeWidth={1.8} color={penPaint.outline} />
              <Menu.ItemTitle>Change check-in day</Menu.ItemTitle>
            </Menu.Item>
            <Menu.Item onPress={() => router.push('/adjust-shares')}>
              <CompanionWeightIcon size={17} strokeWidth={1.8} color={penPaint.outline} />
              <Menu.ItemTitle>Adjust shares</Menu.ItemTitle>
            </Menu.Item>
            <Menu.Item onPress={onToggleDemo}>
              <FlaskConical size={17} strokeWidth={1.8} color={penPaint.outline} />
              <Menu.ItemTitle>
                {isDemo ? 'Exit demo' : `Load demo ${copy.companions}`}
              </Menu.ItemTitle>
            </Menu.Item>
          </Menu.Content>
        </Menu.Portal>
      </Menu>
      {appearanceOpen && (
        <AppearanceSettings
          settings={data.settings}
          onSave={(changes) => onSave({ ...data, settings: { ...data.settings, ...changes } })}
          onClose={() => setAppearanceOpen(false)}
        />
      )}
      {dayOpen && <CheckInDayDialog data={data} save={onSave} onClose={() => setDayOpen(false)} />}
      <Dialog
        isOpen={hoursOpen}
        onOpenChange={(open) => {
          if (!saving) setHoursOpen(open);
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay />
          <Dialog.Content className="bg-pen-paper gap-4 rounded-[26px]">
            <Dialog.Title>Change weekly hours</Dialog.Title>
            <WeeklyHoursStepper hours={hours} onChange={setHours} disabled={saving} />
            {failed && (
              <Typography className="text-danger" accessibilityRole="alert">
                Couldn’t save your weekly hours. Try again.
              </Typography>
            )}
            <View className="flex-row justify-end gap-2">
              <Button variant="ghost" isDisabled={saving} onPress={() => setHoursOpen(false)}>
                <Button.Label>Cancel</Button.Label>
              </Button>
              <Button isDisabled={saving || hours === weeklyHours} onPress={() => void saveHours()}>
                {saving && <Spinner size="sm" />}
                <Button.Label>{saving ? 'Saving…' : 'Save'}</Button.Label>
              </Button>
            </View>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog>
    </>
  );
}
