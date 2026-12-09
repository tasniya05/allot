import * as Haptics from 'expo-haptics';
import { Button, Dialog, ListGroup, Separator, Spinner, Typography } from 'heroui-native';
import { router } from 'expo-router';
import {
  CalendarDays,
  ChevronRight,
  Clock3,
  FlaskConical,
  ListChecks,
  Palette,
} from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { View } from 'react-native';

import { AppearanceSettings } from '@/components/AppearanceSettings';
import { CheckInDayDialog } from '@/components/CheckInDayDialog';
import { WeeklyHoursStepper } from '@/components/WeeklyHoursStepper';
import type { AllotData } from '@/lib/allotStore';
import { usePenPaint } from '@/lib/penTheme';
import { useThemePack } from '@/lib/themes/useThemePack';
import { CompanionWeightIcon } from '@/components/CompanionMarks';

function SettingsSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="gap-2">
      <Typography.Heading type="h2" className="px-1 text-base font-bold">
        {title}
      </Typography.Heading>
      <ListGroup className="border-pen-line bg-pen-paper rounded-[18px] border p-0 shadow-none">
        {children}
      </ListGroup>
    </View>
  );
}

function SettingsRow({
  label,
  icon,
  onPress,
}: {
  label: string;
  icon: ReactNode;
  onPress: () => void;
}) {
  const { outline } = usePenPaint();
  return (
    <ListGroup.Item accessibilityRole="button" onPress={onPress} className="min-h-14 gap-3 px-4">
      <ListGroup.ItemPrefix>{icon}</ListGroup.ItemPrefix>
      <ListGroup.ItemContent>
        <ListGroup.ItemTitle>{label}</ListGroup.ItemTitle>
      </ListGroup.ItemContent>
      <ListGroup.ItemSuffix>
        <ChevronRight size={17} strokeWidth={1.8} color={outline} />
      </ListGroup.ItemSuffix>
    </ListGroup.Item>
  );
}

export function PenSettings({
  data,
  onSave,
  isDemo,
  onToggleDemo,
}: {
  data: AllotData;
  onSave: (data: AllotData) => Promise<void>;
  isDemo: boolean;
  onToggleDemo: () => void;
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
      await onSave({ ...data, settings: { ...data.settings, weeklyHours: hours } });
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
      <SettingsSection title="Appearance & theme">
        <SettingsRow
          label="Display & companions"
          icon={<Palette size={17} strokeWidth={1.8} color={penPaint.outline} />}
          onPress={() => setAppearanceOpen(true)}
        />
      </SettingsSection>
      <SettingsSection title="Your week">
        <SettingsRow
          label="Weekly hours"
          icon={<Clock3 size={17} strokeWidth={1.8} color={penPaint.outline} />}
          onPress={openHours}
        />
        <Separator className="bg-pen-line mx-4" />
        <SettingsRow
          label="Check-in day"
          icon={<CalendarDays size={17} strokeWidth={1.8} color={penPaint.outline} />}
          onPress={() => setDayOpen(true)}
        />
      </SettingsSection>
      <SettingsSection title="Shares">
        <SettingsRow
          label="Adjust shares"
          icon={<CompanionWeightIcon size={17} strokeWidth={1.8} color={penPaint.outline} />}
          onPress={() => router.push('/adjust-shares')}
        />
      </SettingsSection>
      <SettingsSection title="Time log">
        <SettingsRow
          label="View and edit time"
          icon={<ListChecks size={17} strokeWidth={1.8} color={penPaint.outline} />}
          onPress={() => router.push('/time-log')}
        />
      </SettingsSection>
      <SettingsSection title="Demo">
        <SettingsRow
          label={isDemo ? 'Exit demo' : `Load demo ${copy.companions}`}
          icon={<FlaskConical size={17} strokeWidth={1.8} color={penPaint.outline} />}
          onPress={onToggleDemo}
        />
      </SettingsSection>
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
