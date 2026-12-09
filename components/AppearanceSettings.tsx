import * as Haptics from 'expo-haptics';
import { Button, Dialog, Spinner, Tabs, Typography } from 'heroui-native';
import { useState } from 'react';
import { ScrollView, View, useWindowDimensions } from 'react-native';
import { ThemeChoices } from './ThemeChoices';
import type { Settings } from '@/lib/allotStore';
import type { AppearancePreference } from '@/lib/themes/types';

type Preferences = Pick<Settings, 'appearance' | 'companionTheme'>;
const modes: Record<AppearancePreference, string> = {
  system: 'System',
  light: 'Light',
  dark: 'Dark',
};
function isAppearance(value: string): value is AppearancePreference {
  return Object.hasOwn(modes, value);
}

export function AppearanceSettings({
  settings,
  onSave,
  onClose,
}: {
  settings: Preferences;
  onSave: (changes: Partial<Preferences>) => Promise<void>;
  onClose: () => void;
}) {
  const { height } = useWindowDimensions();
  const [pending, setPending] = useState<Partial<Preferences> | null>(null);
  const [failed, setFailed] = useState(false);
  async function change(updates: Partial<Preferences>) {
    if (pending) return;
    setPending(updates);
    setFailed(false);
    try {
      await onSave(updates);
    } catch {
      setFailed(true);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setPending(null);
    }
  }
  return (
    <Dialog
      isOpen
      onOpenChange={(open) => {
        if (!open && !pending) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay />
        <Dialog.Content className="bg-pen-paper gap-4 rounded-[26px]">
          <Dialog.Title>Appearance</Dialog.Title>
          <ScrollView style={{ maxHeight: Math.max(130, height - 205) }}>
            <View className="gap-5 px-px">
              <Tabs
                value={pending?.appearance ?? settings.appearance}
                onValueChange={(value) => {
                  if (isAppearance(value) && value !== settings.appearance && !pending) {
                    void Haptics.selectionAsync();
                    void change({ appearance: value });
                  }
                }}
              >
                <Tabs.List className="w-full">
                  <Tabs.Indicator className="bg-pen-rose-wash" />
                  {Object.entries(modes).map(([value, label]) => (
                    <Tabs.Trigger
                      key={value}
                      value={value}
                      isDisabled={Boolean(pending)}
                      className="min-w-0 flex-1 px-1"
                    >
                      <Tabs.Label>{label}</Tabs.Label>
                    </Tabs.Trigger>
                  ))}
                </Tabs.List>
              </Tabs>
              <View className="gap-2">
                <Typography.Heading type="h3" className="text-base font-bold">
                  Theme
                </Typography.Heading>
                <ThemeChoices
                  value={pending?.companionTheme ?? settings.companionTheme}
                  disabled={Boolean(pending)}
                  onChange={(companionTheme) => void change({ companionTheme })}
                />
              </View>
              {failed && (
                <Typography className="text-danger" accessibilityRole="alert">
                  Couldn’t save your preference. Try again.
                </Typography>
              )}
            </View>
          </ScrollView>
          <Button isDisabled={Boolean(pending)} onPress={onClose}>
            {pending && <Spinner size="sm" />}
            <Button.Label>{pending ? 'Saving…' : 'Done'}</Button.Label>
          </Button>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog>
  );
}
