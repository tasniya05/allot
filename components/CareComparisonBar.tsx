import { Typography } from 'heroui-native';
import { View } from 'react-native';

import { LinearGradient } from '@/components/ui/primitives/LinearGradient';
import type { Animal } from '@/lib/allotStore';
import { getBarLayout } from '@/lib/barLayout';
import { formatMinutes } from '@/lib/care';
import { careExtraPaint, penPaint } from '@/lib/penTheme';

export function CareComparisonBar({
  animal,
  planned,
  given,
  maxPlanned,
  sleeping = false,
}: {
  animal?: Animal;
  planned: number;
  given: number;
  maxPlanned: number;
  sleeping?: boolean;
}) {
  const { planWidth, fillWidth, extraWidth, extraMinutes, clipped } = getBarLayout(
    planned,
    given,
    maxPlanned,
  );
  const fill = animal ? penPaint[animal] : penPaint.sleeping;
  const extra = animal ? careExtraPaint[animal] : penPaint.ink;

  return (
    <View className="gap-1.5">
      {(planWidth > 0 || extraWidth > 0) && (
        <View aria-hidden className="h-2 flex-row">
          <View
            className="bg-pen-track h-full"
            style={{
              width: `${planWidth}%`,
              borderTopLeftRadius: 4,
              borderBottomLeftRadius: 4,
              borderTopRightRadius: extraWidth ? 0 : 4,
              borderBottomRightRadius: extraWidth ? 0 : 4,
            }}
          />
          <View
            className="absolute left-0 h-full"
            style={{
              width: `${fillWidth}%`,
              backgroundColor: fill,
              borderTopLeftRadius: 4,
              borderBottomLeftRadius: 4,
              borderTopRightRadius: extraWidth ? 0 : 4,
              borderBottomRightRadius: extraWidth ? 0 : 4,
            }}
          />
          {extraWidth > 0 && (
            <View
              className="h-full flex-row overflow-hidden"
              style={{
                width: `${extraWidth}%`,
                borderTopLeftRadius: planWidth ? 0 : 4,
                borderBottomLeftRadius: planWidth ? 0 : 4,
                borderTopRightRadius: clipped ? 0 : 4,
                borderBottomRightRadius: clipped ? 0 : 4,
              }}
            >
              <View className="flex-1" style={{ backgroundColor: extra }} />
              {clipped && (
                <LinearGradient
                  className="h-full w-3"
                  colors={[extra, `${extra}00`]}
                  start={{ x: 0, y: 0.5 }}
                  end={{ x: 1, y: 0.5 }}
                />
              )}
            </View>
          )}
        </View>
      )}
      <View className="flex-row flex-wrap items-baseline gap-x-2 gap-y-0.5">
        <Typography className={`text-xs ${sleeping ? 'text-pen-sleep-ink' : 'text-muted'}`}>
          {`Planned ${formatMinutes(planned)} · Gave ${formatMinutes(given)}`}
        </Typography>
        {extraMinutes > 0 && (
          <Typography className="text-xs font-semibold" style={{ color: extra }}>
            {`+${formatMinutes(extraMinutes)} extra`}
          </Typography>
        )}
      </View>
    </View>
  );
}
