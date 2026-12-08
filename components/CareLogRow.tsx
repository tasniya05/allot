import { Button, Typography } from 'heroui-native';
import { View } from 'react-native';
import Swipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import type { CareLog } from '@/lib/allotStore';

export function CareLogRow({
  log,
  taskTitle,
  busy,
  isNew,
  onDelete,
}: {
  log: CareLog;
  taskTitle?: string;
  busy: boolean;
  isNew: boolean;
  onDelete: () => void;
}) {
  const day = new Date(log.timestamp).toLocaleDateString(undefined, { weekday: 'long' });
  return (
    <Animated.View
      entering={isNew ? FadeIn.duration(180) : undefined}
      exiting={FadeOut.duration(150)}
    >
      <Swipeable
        containerStyle={{ borderRadius: 15 }}
        friction={2}
        overshootRight={false}
        renderRightActions={() => (
          <View className="bg-pen-rose items-center justify-center px-2">
            <Button
              testID={`delete-care-${log.id}`}
              variant="ghost"
              isDisabled={busy}
              onPress={onDelete}
            >
              <Button.Label className="text-pen-rose-ink">Delete</Button.Label>
            </Button>
          </View>
        )}
      >
        <View
          testID={`care-log-${log.id}`}
          className="bg-pen-paper border-pen-line min-h-12 flex-row items-center justify-between gap-3 rounded-[15px] border px-4 py-2.5"
          accessible
          accessibilityLabel={`${day}${taskTitle ? `, ${taskTitle}` : ''}, ${log.minutes} ${log.minutes === 1 ? 'minute' : 'minutes'}`}
          accessibilityActions={[{ name: 'delete', label: 'Delete care log' }]}
          onAccessibilityAction={({ nativeEvent }) => {
            if (nativeEvent.actionName === 'delete' && !busy) onDelete();
          }}
        >
          <View className="min-w-0 flex-1">
            <Typography className="text-sm font-medium">{day}</Typography>
            {taskTitle && <Typography className="text-muted text-xs">{taskTitle}</Typography>}
          </View>
          <Typography className="text-muted text-sm font-semibold tabular-nums">
            {log.minutes} min
          </Typography>
        </View>
      </Swipeable>
    </Animated.View>
  );
}
