import { Button, PressableFeedback, Typography } from 'heroui-native';
import { ChevronRight } from 'lucide-react-native';
import { View } from 'react-native';
import Swipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import type { CareLog } from '@/lib/allotStore';
import { usePenPaint } from '@/lib/penTheme';

export function CareLogRow({
  log,
  taskTitle,
  companionName,
  busy = false,
  isNew = false,
  onPress,
  onDelete,
}: {
  log: CareLog;
  taskTitle?: string;
  companionName?: string;
  busy?: boolean;
  isNew?: boolean;
  onPress: () => void;
  onDelete?: () => void;
}) {
  const { outline } = usePenPaint();
  const date = new Date(log.timestamp);
  const day = date.toLocaleDateString(undefined, {
    weekday: companionName ? 'short' : 'long',
    ...(companionName && { month: 'short', day: 'numeric' }),
  });
  const time = date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  const detail = [day, time, taskTitle].filter(Boolean).join(' · ');
  const row = (
    <PressableFeedback
      testID={`care-log-${log.id}`}
      className="bg-pen-paper border-pen-line min-h-12 flex-row items-center gap-2 rounded-[15px] border px-4 py-2.5"
      accessibilityRole="button"
      accessibilityHint="Edit time entry"
      accessibilityLabel={`${companionName ? `${companionName}, ` : ''}${detail}, ${log.minutes} ${log.minutes === 1 ? 'minute' : 'minutes'}`}
      accessibilityActions={onDelete ? [{ name: 'delete', label: 'Delete time entry' }] : undefined}
      onAccessibilityAction={({ nativeEvent }) => {
        if (nativeEvent.actionName === 'delete' && !busy) onDelete?.();
      }}
      isDisabled={busy}
      onPress={onPress}
    >
      <View className="min-w-0 flex-1 gap-0.5">
        <Typography className="text-sm font-medium" numberOfLines={1}>
          {companionName ?? day}
        </Typography>
        <Typography className="text-muted text-xs" numberOfLines={2}>
          {companionName ? detail : [time, taskTitle].filter(Boolean).join(' · ')}
        </Typography>
      </View>
      <Typography className="text-muted text-sm font-semibold tabular-nums">
        {log.minutes} min
      </Typography>
      <ChevronRight size={16} strokeWidth={1.8} color={outline} aria-hidden />
    </PressableFeedback>
  );
  return (
    <Animated.View
      entering={isNew ? FadeIn.duration(180) : undefined}
      exiting={FadeOut.duration(150)}
    >
      {onDelete ? (
        <Swipeable
          containerStyle={{ borderRadius: 15 }}
          friction={2}
          overshootRight={false}
          renderRightActions={(_, __, swipe) => (
            <View className="bg-pen-rose items-center justify-center px-2">
              <Button
                testID={`delete-care-${log.id}`}
                variant="ghost"
                isDisabled={busy}
                onPress={() => {
                  swipe.close();
                  onDelete();
                }}
              >
                <Button.Label className="text-pen-rose-ink">Delete</Button.Label>
              </Button>
            </View>
          )}
        >
          {row}
        </Swipeable>
      ) : (
        row
      )}
    </Animated.View>
  );
}
