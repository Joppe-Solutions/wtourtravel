import 'react-native-gesture-handler';

import React, { useEffect } from 'react';
import { StatusBar } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { RootNavigator } from '@/navigation';
import { configureGeolocation } from '@/services/permissions';
import { BrandProvider } from '@/theme/BrandProvider';
import { useBrandColors } from '@/theme/brandStore';

const AppShell: React.FC = () => {
  const brand = useBrandColors();

  return (
    <>
      <StatusBar barStyle="dark-content" backgroundColor={brand.background} />
      <RootNavigator />
    </>
  );
};

const App: React.FC = () => {
  useEffect(() => {
    configureGeolocation();
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <BrandProvider>
          <AppShell />
        </BrandProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
};

export default App;
