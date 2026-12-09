import { Typography } from 'heroui-native';
import { View } from 'react-native';

import { LinearGradient } from '@/components/ui/primitives/LinearGradient';
import type { Animal } from '@/lib/allotStore';
import { getBarLayout } from '@/lib/barLayout';
import { formatMinutes } from '@/lib/care';
import { useCareExtraPaint, usePenPaint } from '@/lib/penTheme';

export function CareComparisonBar({
  animal,
  planned,
  given,
  maxPlanned,
  sleeping = false,
  compact = false,
}: {
  animal?: Animal;
  planned: number;
  given: number;
  maxPlanned: number;
  sleeping?: boolean;
  compact?: boolean;
}) {
  const penPaint = usePenPaint();
  const careExtraPaint = useCareExtraPaint();
  const { planWidth, fillWidth, extraWidth, extraMinutes, clipped } = getBarLayout(
    planned,
    given,
    maxPlanned,
  );
  const fill = animal ? penPaint[animal] : penPaint.sleeping;
  const extra = animal ? careExtraPaint[animal] : careExtraPaint.other;

  return (
    <View className={compact ? 'gap-0.5' : 'gap-1.5'}>
      {(planWidth > 0 || extraWidth > 0) && (
        <View aria-hidden className={`${compact ? 'h-1.5' : 'h-2'} flex-row`}>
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
      <View
        className={`flex-row flex-wrap gap-x-2 gap-y-0.5 ${compact ? 'min-h-[18px] items-center' : 'items-baseline'}`}
      >
        <Typography
          className={
            compact
              ? 'text-muted text-[11px] leading-4 font-semibold tabular-nums'
              : `text-xs ${sleeping ? 'text-pen-sleep-ink' : 'text-muted'}`
          }
          accessibilityLabel={
            compact
              ? `Gave ${formatMinutes(given)} of ${formatMinutes(planned)} planned`
              : undefined
          }
        >
          {compact
            ? `${formatMinutes(given)} / ${formatMinutes(planned)}`
            : `Planned ${formatMinutes(planned)} · Gave ${formatMinutes(given)}`}
        </Typography>
        {(compact ? Math.round(extraMinutes) : extraMinutes) > 0 &&
          (compact ? (
            <View className="rounded-full px-1.5" style={{ backgroundColor: `${extra}18` }}>
              <Typography
                className="text-[11px] leading-4 font-bold"
                numberOfLines={1}
                style={{ color: penPaint.ink }}
                accessibilityLabel={`${formatMinutes(extraMinutes)} extra`}
              >
                {`+${formatMinutes(extraMinutes)}`}
              </Typography>
            </View>
          ) : (
            <Typography className="text-xs font-semibold" style={{ color: penPaint.ink }}>
              {`+${formatMinutes(extraMinutes)} extra`}
            </Typography>
          ))}
      </View>
    </View>
  );
}
