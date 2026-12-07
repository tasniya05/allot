import { Typography } from 'heroui-native';
import { View } from 'react-native';

export function PetSpeechBubble({
  children,
  above = false,
}: {
  children: string;
  above?: boolean;
}) {
  return (
    <View pointerEvents="none" className="items-center">
      {!above && <View className="bg-pen-paper size-3 rotate-45" />}
      <View
        className={`bg-pen-paper rounded-[17px] px-4 py-2.5 ${above ? 'border-pen-line border' : '-mt-1.5'}`}
      >
        <Typography className="text-center text-sm font-medium" accessibilityLiveRegion="polite">
          {children}
        </Typography>
      </View>
      {above && (
        <View className="bg-pen-paper border-pen-line -mt-1.5 size-3 rotate-45 border-r border-b" />
      )}
    </View>
  );
}
