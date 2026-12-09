import * as Haptics from 'expo-haptics';
import { Button, Typography } from 'heroui-native';
import { Minus, Plus } from 'lucide-react-native';
import { View } from 'react-native';

import { MAX_WEEKLY_HOURS, MIN_WEEKLY_HOURS } from '@/lib/allotStore';
import { usePenPaint } from '@/lib/penTheme';

export function WeeklyHoursStepper({
  hours,
  onChange,
  disabled = false,
}: {
  hours: number;
  onChange: (hours: number) => void;
  disabled?: boolean;
}) {
  const penPaint = usePenPaint();
  function adjust(delta: number) {
    const next = Math.max(MIN_WEEKLY_HOURS, Math.min(MAX_WEEKLY_HOURS, hours + delta));
    if (next === hours) return;
    void Haptics.selectionAsync();
    onChange(next);
  }

  return (
    <View className="bg-pen-rose-wash flex-row items-center justify-between gap-2 rounded-[26px] p-4">
      <Button
        variant="outline"
        isIconOnly
        size="lg"
        className="border-pen-line bg-pen-paper"
        accessibilityLabel="Decrease weekly hours"
        isDisabled={disabled || hours <= MIN_WEEKLY_HOURS}
        onPress={() => adjust(-1)}
      >
        <Minus size={21} strokeWidth={1.8} color={penPaint.doodle} />
      </Button>
      <View className="min-w-0 flex-1 items-center" accessibilityLiveRegion="polite">
        <Typography
          className="text-pen-rose-ink text-[52px] leading-[58px] font-extrabold tracking-[-2px]"
          maxFontSizeMultiplier={1.4}
        >
          {hours}
        </Typography>
        <Typography className="text-pen-rose-ink text-sm font-semibold">
          {hours === 1 ? 'hour' : 'hours'}
        </Typography>
      </View>
      <Button
        variant="outline"
        isIconOnly
        size="lg"
        className="border-pen-line bg-pen-paper"
        accessibilityLabel="Increase weekly hours"
        isDisabled={disabled || hours >= MAX_WEEKLY_HOURS}
        onPress={() => adjust(1)}
      >
        <Plus size={21} strokeWidth={1.8} color={penPaint.doodle} />
      </Button>
    </View>
  );
}
