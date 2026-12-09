import * as Haptics from 'expo-haptics';
import { Calendar, ChartNoAxesColumn, Home } from 'lucide-react-native';
import { Tabs } from 'expo-router';
import { useThemeColor } from 'heroui-native';
import { View } from 'react-native';

import { usePenSession } from '@/lib/penSession';
import { shouldShowCheckIn } from '@/lib/weekPlan';

export default function TabLayout() {
  const { state, data } = usePenSession();
  const due = state.status === 'ready' && data && shouldShowCheckIn(data, state.date);
  const [background, border, accent, muted] = useThemeColor([
    'background',
    'border',
    'accent',
    'muted',
  ]);

  return (
    <Tabs
      backBehavior="history"
      screenListeners={({ navigation }) => ({
        tabPress: () => {
          if (!navigation.isFocused()) void Haptics.selectionAsync();
        },
      })}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: background },
        tabBarStyle: {
          backgroundColor: background,
          borderTopColor: border,
          shadowOpacity: 0,
          elevation: 0,
          display: state.status === 'ready' ? 'flex' : 'none',
        },
        tabBarActiveTintColor: accent,
        tabBarInactiveTintColor: muted,
      }}
    >
      <Tabs.Screen
        name="(home)"
        options={{
          title: 'Home',
          tabBarIcon: ({ color, size }) => (
            <Home color={color} size={size ?? 24} strokeWidth={1.8} />
          ),
        }}
      />
      <Tabs.Screen
        name="weekly-check-in"
        options={{
          title: 'Check-in',
          tabBarAccessibilityLabel: due ? 'Check-in, due' : 'Check-in',
          tabBarIcon: ({ color, size }) => (
            <View>
              <Calendar color={color} size={size ?? 24} strokeWidth={1.8} />
              {due ? (
                <View className="bg-accent border-background absolute -top-0.5 -right-1 size-2.5 rounded-full border" />
              ) : null}
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="time-history"
        options={{
          title: 'History',
          tabBarIcon: ({ color, size }) => (
            <ChartNoAxesColumn color={color} size={size ?? 24} strokeWidth={1.8} />
          ),
        }}
      />
    </Tabs>
  );
}
