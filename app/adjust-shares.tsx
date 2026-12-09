import * as Haptics from 'expo-haptics';
import { Redirect, Stack, useNavigation } from 'expo-router';
import { Button, Skeleton, Typography, useThemeColor } from 'heroui-native';
import { useEffect } from 'react';
import { View } from 'react-native';

import { ShareEditor } from '@/components/ShareEditor';
import { Screen } from '@/components/ui/Screen';
import { goBackOrReplace } from '@/lib/navigation';
import { usePenSession } from '@/lib/penSession';

function leaveShares() {
  goBackOrReplace('/');
}

export default function AdjustSharesScreen() {
  const navigation = useNavigation();
  const { state, data, retry, saveDisplayedPen } = usePenSession();
  const [background, foreground] = useThemeColor(['background', 'foreground']);

  useEffect(() => {
    if (state.status === 'error') {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  }, [state.status]);

  if (state.status === 'setup') return <Redirect href="/" />;

  return (
    <Screen>
      <Stack.Screen
        options={{
          title: 'Adjust shares',
          headerStyle: { backgroundColor: background },
          headerTintColor: foreground,
          headerShadowVisible: false,
          contentStyle: { backgroundColor: background },
          headerRight: ({ canGoBack }) =>
            canGoBack ? null : (
              <Button size="sm" variant="ghost" onPress={leaveShares}>
                <Button.Label>Home</Button.Label>
              </Button>
            ),
        }}
      />
      {state.status === 'loading' && (
        <View
          className="mx-auto w-full max-w-[460px] gap-4 px-5 pt-3"
          accessibilityLabel="Loading shares"
        >
          <Skeleton className="h-16 rounded-[22px]" />
          <Skeleton className="h-28 rounded-[22px]" />
          <Skeleton className="h-28 rounded-[22px]" />
        </View>
      )}
      {state.status === 'error' && (
        <View className="items-center gap-3 px-5 pt-6">
          <Typography accessibilityRole="alert">Couldn’t load your shares.</Typography>
          <Button onPress={retry}>
            <Button.Label>Try again</Button.Label>
          </Button>
        </View>
      )}
      {data && (
        <ShareEditor
          data={data}
          onSave={(pets) => saveDisplayedPen({ ...data, pets })}
          onCancel={leaveShares}
          onSaved={() => {
            if (navigation.isFocused()) leaveShares();
          }}
        />
      )}
    </Screen>
  );
}
