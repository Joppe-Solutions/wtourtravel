import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { BookingDetailScreen } from '@/features/booking/screens/BookingDetailScreen';
import { ChecklistFillScreen } from '@/features/checklist/screens/ChecklistFillScreen';
import { HelpScreen } from '@/features/profile/screens/HelpScreen';
import { SettingsScreen } from '@/features/profile/screens/SettingsScreen';
import { ActiveRideScreen } from '@/features/ride/screens/ActiveRideScreen';
import { EvidenceCaptureScreen } from '@/features/ride/screens/EvidenceCaptureScreen';
import { NoShowScreen } from '@/features/ride/screens/NoShowScreen';
import { RideCompletedScreen } from '@/features/ride/screens/RideCompletedScreen';
import { DriverLocationTracker } from '@/features/ride/components/DriverLocationTracker';
import { useAuthStore } from '@/features/auth/store/authStore';
import { useBrandColors } from '@/theme/brandStore';

import { AuthStack } from './AuthStack';
import { MainTabs } from './MainTabs';
import { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

export const RootNavigator: React.FC = () => {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const syncSession = useAuthStore((s) => s.syncSession);
  const brand = useBrandColors();
  const [bootstrapping, setBootstrapping] = useState(
    () => !useAuthStore.persist.hasHydrated(),
  );

  useEffect(() => {
    if (useAuthStore.persist.hasHydrated()) {
      void syncSession().finally(() => setBootstrapping(false));
      return;
    }

    return useAuthStore.persist.onFinishHydration(() => {
      void syncSession().finally(() => setBootstrapping(false));
    });
  }, [syncSession]);

  const navigationTheme = useMemo(
    () => ({
      ...DefaultTheme,
      colors: {
        ...DefaultTheme.colors,
        background: brand.background,
        card: brand.surface,
        text: brand.textPrimary,
        primary: brand.primary,
        border: brand.border,
      },
    }),
    [brand],
  );

  if (bootstrapping) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: brand.background }}>
        <ActivityIndicator color={brand.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer theme={navigationTheme}>
      {isAuthenticated ? <DriverLocationTracker /> : null}
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {isAuthenticated ? (
          <>
            <Stack.Screen name="MainTabs" component={MainTabs} />
            <Stack.Screen
              name="ActiveRide"
              component={ActiveRideScreen}
              options={{ presentation: 'fullScreenModal' }}
            />
            <Stack.Screen
              name="EvidenceCapture"
              component={EvidenceCaptureScreen}
              options={{ presentation: 'fullScreenModal' }}
            />
            <Stack.Screen
              name="NoShow"
              component={NoShowScreen}
              options={{ presentation: 'modal' }}
            />
            <Stack.Screen
              name="RideCompleted"
              component={RideCompletedScreen}
              options={{ presentation: 'fullScreenModal', gestureEnabled: false }}
            />
            <Stack.Screen
              name="ChecklistFill"
              component={ChecklistFillScreen}
              options={{ presentation: 'modal', headerShown: false }}
            />
            <Stack.Screen
              name="BookingDetail"
              component={BookingDetailScreen}
              options={{ presentation: 'modal', headerShown: false }}
            />
            <Stack.Screen
              name="Settings"
              component={SettingsScreen}
              options={{ presentation: 'modal', headerShown: false }}
            />
            <Stack.Screen
              name="Help"
              component={HelpScreen}
              options={{ presentation: 'modal', headerShown: false }}
            />
          </>
        ) : (
          <Stack.Screen name="AuthStack" component={AuthStack} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};
