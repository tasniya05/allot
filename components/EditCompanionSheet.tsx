import * as Haptics from 'expo-haptics';
import { Button, Spinner, Typography } from 'heroui-native';
import { useRef, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, useWindowDimensions } from 'react-native';
import { PetFormFields } from '@/components/PetFormFields';
import { CompanionRemovalActions, type RemovalAction } from '@/components/CompanionRemoval';
import { Sheet } from '@/components/ui/Sheet';
import type { Pet } from '@/lib/allotStore';
import { validateCompanionFields } from '@/lib/companionForm';
import { useThemePack } from '@/lib/themes/useThemePack';

export function EditCompanionSheet({
  pet,
  onSave,
  onClose,
  onRemove,
}: {
  pet: Pet;
  onSave: (pet: Pet) => Promise<void>;
  onClose: () => void;
  onRemove: (action: RemovalAction) => void;
}) {
  const [removal, setRemoval] = useState<RemovalAction | null>(null);
  const { id: theme, copy } = useThemePack();
  const { height } = useWindowDimensions();
  const compact = theme !== 'minimal' && height >= 760;
  const [name, setName] = useState(theme === 'plants' ? (pet.plantName ?? '') : pet.name);
  const [lifeArea, setLifeArea] = useState(pet.lifeArea);
  const [icon, setIcon] = useState(pet.icon);
  const [busy, setBusy] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [failed, setFailed] = useState(false);
  const saving = useRef(false);

  async function save() {
    if (saving.current) return;
    const { nameInvalid, areaInvalid } = validateCompanionFields(name, lifeArea, theme);
    if (nameInvalid || areaInvalid) {
      setShowErrors(true);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    const edited = { ...pet, lifeArea: lifeArea.trim() };
    if (theme === 'pets') edited.name = name.trim();
    else if (theme === 'plants') edited.plantName = name.trim();
    else edited.icon = icon;

    saving.current = true;
    setBusy(true);
    setFailed(false);
    Keyboard.dismiss();
    try {
      await onSave(edited);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onClose();
    } catch {
      setFailed(true);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  return (
    <Sheet
      isPresented={!removal}
      onDismiss={() => {
        if (removal) onRemove(removal);
        else onClose();
      }}
      isDismissible={!busy}
      snapPoints={compact ? ['half', 'full'] : ['full']}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'android' ? 'height' : undefined}
        className="flex-1 gap-3"
      >
        <Sheet.Header title={`Edit ${copy.companion}`} />
        <Sheet.Body scroll maxHeight={Math.max(100, height * (compact ? 0.5 : 1) - 165)}>
          <PetFormFields
            animal={pet.animal}
            name={name}
            onNameChange={setName}
            lifeArea={lifeArea}
            onLifeAreaChange={setLifeArea}
            icon={icon}
            onIconChange={setIcon}
            showErrors={showErrors}
            disabled={busy}
          />
          <CompanionRemovalActions
            disabled={busy || !!removal}
            onAction={(action) => {
              Keyboard.dismiss();
              setRemoval(action);
            }}
          />
        </Sheet.Body>
        <Sheet.Footer className="pb-safe-offset-3">
          {failed && (
            <Typography className="text-danger" accessibilityRole="alert">
              Couldn’t save your changes. Try again.
            </Typography>
          )}
          <Button isDisabled={busy} onPress={() => void save()}>
            {busy && <Spinner size="sm" />}
            <Button.Label>{busy ? 'Saving…' : 'Save changes'}</Button.Label>
          </Button>
        </Sheet.Footer>
      </KeyboardAvoidingView>
    </Sheet>
  );
}
