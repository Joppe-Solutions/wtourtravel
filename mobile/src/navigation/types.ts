import { NavigatorScreenParams } from '@react-navigation/native';

import { EvidenceKind } from '@/types/domain';

export type AuthStackParamList = {
  Login: undefined;
};

export type MainTabsParamList = {
  Home: undefined;
  Availability: undefined;
  Checklists: undefined;
  Activities: undefined;
  Profile: undefined;
};

export type RootStackParamList = {
  AuthStack: NavigatorScreenParams<AuthStackParamList>;
  MainTabs: NavigatorScreenParams<MainTabsParamList>;
  ActiveRide: { rideId: string };
  EvidenceCapture: { rideId: string; kind: EvidenceKind };
  RideCompleted: { rideId: string; outcome: 'completed' | 'no_show_review' };
  NoShow: { rideId: string };
  ChecklistFill: {
    checklistTemplateId: number;
    vehicleId: number;
    bookingId?: number;
    vehicleChecklistId?: number;
    title?: string;
    vehicleLabel?: string;
    bookingCode?: string;
    templateJson?: string;
  };
  BookingDetail: { rideId: string; mode?: 'preview' | 'history' };
  Settings: undefined;
  Help: undefined;
};
