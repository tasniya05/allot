import * as Haptics from 'expo-haptics';
import { Button, Dialog, Spinner, Typography } from 'heroui-native';
import { useState } from 'react';
import { ScrollView, View, useWindowDimensions } from 'react-native';
import { CompanionIconPicker } from './CompanionIconPicker';
import type { Pet } from '@/lib/allotStore';
import { suggestIcon, type CompanionIcon } from '@/lib/themes/minimal';

export function ChangeIconDialog({
  pet,
  onSave,
  onClose,
}: {
  pet: Pet;
  onSave: (icon: CompanionIcon) => Promise<void>;
  onClose: () => void;
}) {
  const suggestion = suggestIcon(pet.name, pet.lifeArea);
  const [icon, setIcon] = useState(pet.icon ?? suggestion);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const { height } = useWindowDimensions();
  async function save() {
    setBusy(true);
    setFailed(false);
    try {
      await onSave(icon);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onClose();
    } catch {
      setFailed(true);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog
      isOpen
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay />
        <Dialog.Content className="bg-pen-paper gap-3 rounded-[26px]">
          <Dialog.Title>Change icon</Dialog.Title>
          <ScrollView style={{ maxHeight: Math.max(130, height - 205) }}>
            <CompanionIconPicker
              value={icon}
              suggestion={suggestion}
              onChange={setIcon}
              disabled={busy}
            />
            {failed && (
              <Typography className="text-danger mt-2" accessibilityRole="alert">
                Couldn’t save the icon. Try again.
              </Typography>
            )}
          </ScrollView>
          <View className="flex-row justify-end gap-2">
            <Button variant="ghost" isDisabled={busy} onPress={onClose}>
              <Button.Label>Cancel</Button.Label>
            </Button>
            <Button isDisabled={busy || icon === pet.icon} onPress={() => void save()}>
              {busy && <Spinner size="sm" />}
              <Button.Label>{busy ? 'Saving…' : 'Save'}</Button.Label>
            </Button>
          </View>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog>
  );
}
