import * as Haptics from 'expo-haptics';
import { PressableFeedback, Typography } from 'heroui-native';
import { View } from 'react-native';
import { iconArt } from './CompanionIcons';
import { usePenPaint } from '@/lib/penTheme';
import { companionIcons, type CompanionIcon } from '@/lib/themes/minimal';

export function CompanionIconPicker({
  value,
  suggestion,
  onChange,
  disabled,
}: {
  value: CompanionIcon;
  suggestion: CompanionIcon;
  onChange: (icon: CompanionIcon) => void;
  disabled?: boolean;
}) {
  const paint = usePenPaint();
  return (
    <View className="gap-2" accessibilityRole="radiogroup" accessibilityLabel="Icon">
      {Array.from({ length: 6 }, (_, row) => (
        <View key={row} className="flex-row gap-1.5">
          {companionIcons.slice(row * 5, row * 5 + 5).map((name) => {
            const Icon = iconArt[name];
            return (
              <PressableFeedback
                key={name}
                accessibilityRole="radio"
                accessibilityState={{ checked: value === name }}
                accessibilityLabel={`${name.replace('-', ' ')}${name === suggestion ? ', suggested' : ''}`}
                isDisabled={disabled}
                className={`h-11 flex-1 items-center justify-center rounded-xl border ${value === name ? 'border-accent bg-pen-rose-wash' : 'border-pen-line bg-pen-paper'}`}
                onPress={() => {
                  if (value !== name) {
                    onChange(name);
                    void Haptics.selectionAsync();
                  }
                }}
              >
                <Icon
                  size={21}
                  strokeWidth={1.8}
                  color={value === name ? paint.doodle : paint.outline}
                />
              </PressableFeedback>
            );
          })}
        </View>
      ))}
      <Typography className="text-muted text-xs">
        Suggested: {suggestion.replace('-', ' ')}
      </Typography>
    </View>
  );
}
