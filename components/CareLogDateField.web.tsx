import { View } from 'react-native';
import { useThemeColor } from 'heroui-native';
import { useUniwind } from 'uniwind';
import type { CareLogDateFieldProps } from './CareLogDateField';

const pad = (n: number) => String(n).padStart(2, '0');
const dateValue = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const timeValue = (date: Date) => `${pad(date.getHours())}:${pad(date.getMinutes())}`;

export function CareLogDateField({
  mode,
  value,
  maximum,
  disabled,
  onChange,
}: CareLogDateFieldProps) {
  const [foreground, background, border] = useThemeColor(['foreground', 'surface', 'border']);
  const { theme } = useUniwind();
  return (
    <View>
      <label
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 4,
          color: foreground,
          fontSize: 14,
          fontWeight: 500,
        }}
      >
        {mode === 'date' ? 'Date' : 'Time'}
        <input
          type={mode}
          value={mode === 'date' ? dateValue(value) : timeValue(value)}
          max={
            mode === 'date'
              ? dateValue(maximum)
              : dateValue(value) === dateValue(maximum)
                ? timeValue(maximum)
                : undefined
          }
          disabled={disabled}
          style={{
            boxSizing: 'border-box',
            colorScheme: theme === 'dark' ? 'dark' : 'light',
            minHeight: 44,
            width: '100%',
            minWidth: 0,
            font: 'inherit',
            fontSize: 16,
            color: foreground,
            background,
            border: `1px solid ${border}`,
            borderRadius: 14,
            padding: '6px 10px',
          }}
          onChange={({ currentTarget: { value: text } }) => {
            if (!text) return;
            const next = new Date(value);
            if (mode === 'date') {
              const [year, month, day] = text.split('-').map(Number);
              next.setFullYear(year, month - 1, day);
            } else {
              const [hour, minute] = text.split(':').map(Number);
              next.setHours(hour, minute, 0, 0);
            }
            if (Number.isFinite(next.getTime())) onChange(next);
          }}
        />
      </label>
    </View>
  );
}
