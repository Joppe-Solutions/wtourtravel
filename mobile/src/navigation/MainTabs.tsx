import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import React from 'react';
import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/base';
import {
  CalendarDaysIcon,
  CalendarIcon,
  ClipboardDocumentCheckIcon,
  ClockIcon,
  HeroIcon,
  type HeroIconComponent,
  UserCircleIcon,
} from '@/components/icons';
import { ChecklistsScreen } from '@/features/checklist/screens/ChecklistsScreen';
import { ActivitiesScreen } from '@/features/activities/screens/ActivitiesScreen';
import { AvailabilityScreen } from '@/features/availability/screens/AvailabilityScreen';
import { HomeScreen } from '@/features/home/screens/HomeScreen';
import { ProfileScreen } from '@/features/profile/screens/ProfileScreen';
import { useBrandColors } from '@/theme/brandStore';
import { spacing } from '@theme';

import { MainTabsParamList } from './types';

const Tab = createBottomTabNavigator<MainTabsParamList>();

const tabIcons: Record<keyof MainTabsParamList, HeroIconComponent> = {
  Home: CalendarDaysIcon,
  Availability: CalendarIcon,
  Checklists: ClipboardDocumentCheckIcon,
  Activities: ClockIcon,
  Profile: UserCircleIcon,
};

export const MainTabs: React.FC = () => {
  const brand = useBrandColors();
  const insets = useSafeAreaInsets();
  const tabBarBottom = Math.max(insets.bottom, spacing.xs);

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: brand.primary,
        tabBarInactiveTintColor: brand.textMuted,
        tabBarStyle: {
          backgroundColor: brand.surface,
          borderTopColor: brand.border,
          borderTopWidth: 1,
          height: 56 + tabBarBottom,
          paddingTop: spacing.xs,
          paddingBottom: tabBarBottom,
          ...(Platform.OS === 'android' ? { elevation: 8 } : {}),
        },
        tabBarLabel: ({ focused, color }) => (
          <AppText variant="label" style={{ color, marginTop: 2, fontWeight: focused ? '700' : '600' }}>
            {labelForRoute(route.name as keyof MainTabsParamList)}
          </AppText>
        ),
        tabBarIcon: ({ focused, color }) => (
          <HeroIcon
            icon={tabIcons[route.name as keyof MainTabsParamList]}
            size={24}
            color={color}
            strokeWidth={focused ? 2 : 1.5}
          />
        ),
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Availability" component={AvailabilityScreen} />
      <Tab.Screen name="Checklists" component={ChecklistsScreen} />
      <Tab.Screen name="Activities" component={ActivitiesScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
};

const labelForRoute = (name: keyof MainTabsParamList): string => {
  switch (name) {
    case 'Home':
      return 'Início';
    case 'Availability':
      return 'Escala';
    case 'Checklists':
      return 'Checklists';
    case 'Activities':
      return 'Atividades';
    case 'Profile':
      return 'Perfil';
  }
};
