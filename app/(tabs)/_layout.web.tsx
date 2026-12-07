import { Home } from 'lucide-react-native';
import { Tabs, usePathname } from 'expo-router';
import { useThemeColor } from 'heroui-native';

export default function TabLayout() {
  const isPen = usePathname() === '/';
  const [background, border, accent, muted] = useThemeColor([
    'background',
    'border',
    'accent',
    'muted',
  ]);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: background },
        tabBarStyle: {
          backgroundColor: background,
          borderTopColor: border,
          display: isPen ? 'none' : 'flex',
        },
        tabBarActiveTintColor: accent,
        tabBarInactiveTintColor: muted,
      }}
    >
      <Tabs.Screen
        name="(home)"
        options={{
          title: 'Home',
          tabBarIcon: ({ color, size }) => <Home color={color} size={size ?? 24} />,
        }}
      />
    </Tabs>
  );
}
