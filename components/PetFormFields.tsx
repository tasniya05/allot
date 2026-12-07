import * as Haptics from 'expo-haptics';
import { FieldError, Input, Label, PressableFeedback, TextField, Typography } from 'heroui-native';
import { View } from 'react-native';

import { PetIllustration } from '@/components/PetIllustration';
import { type Animal } from '@/lib/allotStore';

const animals = [
  { animal: 'lion', label: 'Lion', tint: 'bg-pen-honey' },
  { animal: 'fox', label: 'Fox', tint: 'bg-pen-peach' },
  { animal: 'panda', label: 'Panda', tint: 'bg-pen-lilac' },
  { animal: 'sloth', label: 'Sloth', tint: 'bg-pen-honey' },
  { animal: 'owl', label: 'Owl', tint: 'bg-pen-lilac' },
] as const;

interface PetFormFieldsProps {
  name: string;
  animal: Animal;
  lifeArea: string;
  onNameChange: (name: string) => void;
  onAnimalChange: (animal: Animal) => void;
  onLifeAreaChange: (lifeArea: string) => void;
  showErrors: boolean;
  disabled?: boolean;
}

export function PetFormFields({
  name,
  animal,
  lifeArea,
  onNameChange,
  onAnimalChange,
  onLifeAreaChange,
  showErrors,
  disabled,
}: PetFormFieldsProps) {
  const nameInvalid = showErrors && !name.trim();
  const areaInvalid = showErrors && !lifeArea.trim();

  return (
    <>
      <TextField isInvalid={nameInvalid} isDisabled={disabled}>
        <Label>Pet name</Label>
        <Input
          testID="pet-name"
          className="border-pen-line bg-pen-paper rounded-[16px] border"
          value={name}
          onChangeText={onNameChange}
          maxLength={24}
          autoCapitalize="words"
        />
        {nameInvalid && <FieldError>Enter a name for your pet.</FieldError>}
      </TextField>
      <View className="gap-2" accessibilityRole="radiogroup" accessibilityLabel="Animal">
        <Typography className="text-sm font-semibold">Animal</Typography>
        <View className="flex-row gap-1">
          {animals.map(({ animal: value, label, tint }) => {
            const selected = value === animal;
            return (
              <PressableFeedback
                key={value}
                testID={`pet-animal-${value}`}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                accessibilityLabel={label}
                isDisabled={disabled}
                onPress={() => {
                  if (selected) return;
                  onAnimalChange(value);
                  void Haptics.selectionAsync();
                }}
                className={`min-w-0 flex-1 items-center gap-0.5 rounded-[14px] border-2 px-0.5 pt-0.5 pb-1.5 ${tint} ${selected ? 'border-accent' : 'border-transparent'}`}
              >
                <PetIllustration animal={value} size={43} />
                <Typography
                  className={`text-[11px] ${selected ? 'text-pen-rose-ink font-extrabold' : 'font-medium'}`}
                  numberOfLines={1}
                  maxFontSizeMultiplier={1.3}
                >
                  {label}
                </Typography>
              </PressableFeedback>
            );
          })}
        </View>
      </View>
      <TextField isInvalid={areaInvalid} isDisabled={disabled}>
        <Label>Life area</Label>
        <Input
          testID="pet-life-area"
          className="border-pen-line bg-pen-paper rounded-[16px] border"
          value={lifeArea}
          onChangeText={onLifeAreaChange}
          maxLength={40}
          autoCapitalize="sentences"
          placeholder="e.g. Creative projects"
          placeholderTextColorClassName="accent-muted"
        />
        {areaInvalid && <FieldError>Enter the part of your life this pet represents.</FieldError>}
      </TextField>
    </>
  );
}
