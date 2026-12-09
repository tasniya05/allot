import * as Haptics from 'expo-haptics';
import { NativeTabs } from 'expo-router/native-tabs';
import { StatusBar } from 'expo-status-bar';
import { useThemeColor } from 'heroui-native';
import { useUniwind } from 'uniwind';

import { usePenSession } from '@/lib/penSession';
import { shouldShowCheckIn } from '@/lib/weekPlan';

export default function TabLayout() {
  const { theme } = useUniwind();
  const [accent, background, muted, border] = useThemeColor([
    'accent',
    'background',
    'muted',
    'border',
  ]);
  const { state, data } = usePenSession();
  const due = state.status === 'ready' && data && shouldShowCheckIn(data, state.date);

  return (
    <>
      <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />
      <NativeTabs
        tintColor={accent}
        iconColor={{ default: muted, selected: accent }}
        labelStyle={{ default: { color: muted }, selected: { color: accent } }}
        shadowColor={border}
        disableTransparentOnScrollEdge
        backgroundColor={background}
        hidden={state.status !== 'ready'}
        screenListeners={({ navigation }) => ({
          tabPress: () => {
            if (!navigation.isFocused()) void Haptics.selectionAsync();
          },
        })}
      >
        <NativeTabs.Trigger name="(home)">
          <NativeTabs.Trigger.Icon sf="house.fill" md="home" />
          <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="weekly-check-in">
          <NativeTabs.Trigger.Icon sf="calendar" md="event" />
          <NativeTabs.Trigger.Label>Check-in</NativeTabs.Trigger.Label>
          {due ? <NativeTabs.Trigger.Badge /> : null}
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="time-history">
          <NativeTabs.Trigger.Icon sf="chart.bar.fill" md="bar_chart" />
          <NativeTabs.Trigger.Label>History</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      </NativeTabs>
    </>
  );
}
