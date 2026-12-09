import DateTimePicker from '@react-native-community/datetimepicker';
import * as Haptics from 'expo-haptics';
import { Button, Label } from 'heroui-native';
import { useState } from 'react';
import { Keyboard, Platform, View } from 'react-native';
import { useUniwind } from 'uniwind';

export interface CareLogDateFieldProps {
  mode: 'date' | 'time';
  value: Date;
  maximum: Date;
  disabled: boolean;
  onChange: (value: Date) => void;
}

export function CareLogDateField({
  mode,
  value,
  maximum,
  disabled,
  onChange,
}: CareLogDateFieldProps) {
  const [open, setOpen] = useState(false);
  const { theme } = useUniwind();
  const label = mode === 'date' ? 'Date' : 'Time';
  const ios = Platform.OS === 'ios';
  const picker = (
    <DateTimePicker
      accessibilityLabel={label}
      disabled={disabled}
      display={ios ? 'compact' : 'default'}
      themeVariant={theme === 'dark' ? 'dark' : 'light'}
      mode={mode}
      value={value}
      maximumDate={mode === 'date' || ios ? maximum : undefined}
      onDismiss={() => setOpen(false)}
      onValueChange={(_, selected) => {
        setOpen(false);
        const next = new Date(value);
        if (mode === 'date')
          next.setFullYear(selected.getFullYear(), selected.getMonth(), selected.getDate());
        else next.setHours(selected.getHours(), selected.getMinutes(), 0, 0);
        if (value.getTime() !== next.getTime()) void Haptics.selectionAsync();
        onChange(next);
      }}
    />
  );
  return (
    <View className="gap-1">
      <Label>{label}</Label>
      {ios ? (
        picker
      ) : (
        <>
          <Button
            variant="outline"
            className="self-start"
            accessibilityLabel={`Choose ${mode}`}
            isDisabled={disabled}
            onPress={() => {
              Keyboard.dismiss();
              setOpen(true);
            }}
          >
            <Button.Label>
              {mode === 'date'
                ? value.toLocaleDateString()
                : value.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}
            </Button.Label>
          </Button>
          {open && picker}
        </>
      )}
    </View>
  );
}
