import * as Haptics from 'expo-haptics';
import { PressableFeedback, Typography } from 'heroui-native';
import { View } from 'react-native';
import { CompanionSprite } from './PetSprite';
import { themePacks } from '@/lib/themes';
import type { CompanionTheme } from '@/lib/themes/types';

export function ThemeChoices({
  value,
  onChange,
  disabled,
}: {
  value: CompanionTheme;
  onChange: (theme: CompanionTheme) => void;
  disabled?: boolean;
}) {
  return (
    <View className="flex-row gap-2" accessibilityRole="radiogroup" accessibilityLabel="Theme">
      {Object.values(themePacks).map((pack) => (
        <PressableFeedback
          key={pack.id}
          accessibilityRole="radio"
          accessibilityState={{ checked: value === pack.id }}
          accessibilityLabel={pack.name}
          isDisabled={disabled}
          className={`min-w-0 flex-1 items-center justify-center rounded-2xl border-2 px-0.5 py-1.5 ${value === pack.id ? 'border-accent bg-pen-rose-wash' : 'border-pen-line bg-pen-paper'}`}
          onPress={() => {
            if (value !== pack.id) {
              onChange(pack.id);
              void Haptics.selectionAsync();
            }
          }}
        >
          <CompanionSprite
            theme={pack.id}
            animal="lion"
            identity={{ name: 'Study', lifeArea: 'Learning' }}
            size={54}
          />
          <Typography numberOfLines={1} className="text-sm font-semibold">
            {pack.name}
          </Typography>
        </PressableFeedback>
      ))}
    </View>
  );
}
