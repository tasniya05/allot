import { Button, Dialog, Spinner, Typography } from 'heroui-native';
import { View } from 'react-native';
import { FadeIn, FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { AnimatedView } from '@/components/ui/primitives/AnimatedView';

import { PetSprite } from '@/components/PetSprite';
import type { Pet } from '@/lib/allotStore';
import { getDisplayName } from '@/lib/themes';
import { useThemePack } from '@/lib/themes/useThemePack';

export type RemovalAction = 'graduate' | 'delete';
const wording = {
  pets: { action: 'Graduate', farewell: 'Off I go! Proud of us 🎓' },
  plants: { action: 'Harvest', farewell: 'Ready for harvest 🧺' },
  minimal: { action: 'Archive', farewell: 'Archived. Look how far you came.' },
} as const;

export function CompanionRemovalActions({
  disabled,
  onAction,
}: {
  disabled: boolean;
  onAction: (action: RemovalAction) => void;
}) {
  const { id } = useThemePack();
  return (
    <View className="border-pen-line flex-row flex-wrap justify-center gap-2 border-t pt-3">
      <Button
        testID="graduate-companion"
        variant="ghost"
        isDisabled={disabled}
        onPress={() => onAction('graduate')}
      >
        <Button.Label>{wording[id].action}</Button.Label>
      </Button>
      <Button
        testID="delete-companion"
        variant="danger-soft"
        isDisabled={disabled}
        onPress={() => onAction('delete')}
      >
        <Button.Label>Delete</Button.Label>
      </Button>
    </View>
  );
}

export function CompanionRemovalDialog({
  action,
  pet,
  busy,
  error,
  onClose,
  onConfirm,
}: {
  action: RemovalAction | 'farewell' | null;
  pet: Pet;
  busy: boolean;
  error: string;
  onClose: () => void;
  onConfirm: (action: RemovalAction) => void;
}) {
  const { id } = useThemePack();
  const reducedMotion = useReducedMotion();
  const { action: graduateLabel, farewell } = wording[id];
  const name = getDisplayName(pet, id);
  const deleting = action === 'delete';
  return (
    <Dialog
      isOpen={action !== null}
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay />
        <Dialog.Content className="bg-pen-paper gap-3 rounded-[26px]">
          {action === 'farewell' ? (
            <>
              <AnimatedView
                className="items-center"
                entering={reducedMotion ? FadeIn.duration(180) : FadeInDown.duration(420)}
              >
                <PetSprite animal={pet.animal} identity={pet} mood="happy" size={108} />
              </AnimatedView>
              <Dialog.Title className="text-center">{farewell}</Dialog.Title>
              <Button onPress={onClose}>
                <Button.Label>Done</Button.Label>
              </Button>
            </>
          ) : (
            <>
              <Dialog.Title>
                {deleting ? `Delete ${name} and all its history?` : `${graduateLabel} ${name}?`}
              </Dialog.Title>
              <Dialog.Description>
                {deleting
                  ? "This can't be undone."
                  : 'You’ll free up its share and keep its history. You can bring it back anytime.'}
              </Dialog.Description>
              {!!error && (
                <Typography className="text-danger text-sm" accessibilityRole="alert">
                  {error}
                </Typography>
              )}
              <View className="flex-row flex-wrap justify-end gap-2">
                <Button variant="ghost" isDisabled={busy} onPress={onClose}>
                  <Button.Label>Cancel</Button.Label>
                </Button>
                <Button
                  testID="confirm-companion-removal"
                  variant={deleting ? 'danger' : 'primary'}
                  isDisabled={busy}
                  onPress={() => onConfirm(deleting ? 'delete' : 'graduate')}
                >
                  {busy && <Spinner size="sm" />}
                  <Button.Label>{deleting ? 'Delete' : graduateLabel}</Button.Label>
                </Button>
              </View>
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog>
  );
}
