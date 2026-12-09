import * as Haptics from 'expo-haptics';
import { Redirect, Stack, router } from 'expo-router';
import { Button, Skeleton, Typography, useThemeColor } from 'heroui-native';
import { ScrollView, View } from 'react-native';

import { PenSettings } from '@/components/PenSettings';
import { Screen } from '@/components/ui/Screen';
import { createDemoData } from '@/lib/allotStore';
import { usePenSession } from '@/lib/penSession';

export default function SettingsScreen() {
  const { state, data, demo, setDemo, retry, saveDisplayedPen } = usePenSession();
  const [background, foreground] = useThemeColor(['background', 'foreground']);

  if (state.status === 'setup') return <Redirect href="/" />;

  return (
    <Screen>
      <Stack.Screen
        options={{
          headerStyle: { backgroundColor: background },
          headerTintColor: foreground,
          headerShadowVisible: false,
          contentStyle: { backgroundColor: background },
          headerRight: ({ canGoBack }) =>
            canGoBack ? null : (
              <Button size="sm" variant="ghost" onPress={() => router.dismissTo('/')}>
                <Button.Label>Home</Button.Label>
              </Button>
            ),
        }}
      />
      {state.status === 'loading' && (
        <View
          className="mx-auto w-full max-w-[460px] gap-5 px-5 pt-4"
          accessibilityLabel="Loading settings"
        >
          <Skeleton className="h-14 rounded-[18px]" />
          <Skeleton className="h-28 rounded-[18px]" />
          <Skeleton className="h-14 rounded-[18px]" />
          <Skeleton className="h-14 rounded-[18px]" />
        </View>
      )}
      {state.status === 'error' && (
        <View className="items-center gap-3 px-5 pt-6">
          <Typography accessibilityRole="alert">Couldn’t load your settings.</Typography>
          <Button onPress={retry}>
            <Button.Label>Try again</Button.Label>
          </Button>
        </View>
      )}
      {data && (
        <ScrollView className="flex-1">
          <View className="mx-auto w-full max-w-[460px] gap-5 px-5 pt-4 pb-6">
            <PenSettings
              data={data}
              onSave={saveDisplayedPen}
              isDemo={demo !== null}
              onToggleDemo={() => {
                if (demo) {
                  setDemo(null);
                } else {
                  const sample = createDemoData(new Date());
                  sample.settings.appearance = data.settings.appearance;
                  sample.settings.companionTheme = data.settings.companionTheme;
                  setDemo(sample);
                }
                void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              }}
            />
          </View>
        </ScrollView>
      )}
    </Screen>
  );
}
