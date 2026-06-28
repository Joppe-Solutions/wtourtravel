import { CompositeScreenProps, useNavigation } from '@react-navigation/native';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useCallback, useMemo } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton, AppCard, AppText } from '@/components/base';
import { CalendarDaysIcon, HeroIcon } from '@/components/icons';
import { EmptyState, ScreenHeader } from '@/components/shared';
import { useAuthStore } from '@/features/auth/store/authStore';
import { NextRideHeroCard } from '@/features/home/components/NextRideHeroCard';
import { UpcomingRideRow } from '@/features/home/components/UpcomingRideRow';
import { useUpcomingRides } from '@/features/home/hooks/useUpcomingRides';
import { JourneyChecklistBanner } from '@/features/checklist/components/JourneyChecklistBanner';
import { usePendingChecklists } from '@/features/checklist/hooks/usePendingChecklists';
import {
  findMandatoryJourneyEnd,
  findMandatoryJourneyStart,
} from '@/features/checklist/utils/checklistGuards';
import { useRideState } from '@/features/ride/hooks/useRideState';
import { MainTabsParamList, RootStackParamList } from '@/navigation/types';
import { useSyncWorker } from '@/services/api';
import { useBrandColors } from '@/theme/brandStore';
import { spacing } from '@theme';
import { Ride } from '@/types/domain';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabsParamList, 'Home'>,
  BottomTabScreenProps<RootStackParamList>
>;

const greetingForNow = (): string => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Bom dia';
  if (hour < 18) return 'Boa tarde';
  return 'Boa noite';
};

export const HomeScreen: React.FC<Props> = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const brand = useBrandColors();
  const driver = useAuthStore((s) => s.driver);
  const { rides, isLoading, isRefreshing, error, refresh } = useUpcomingRides();
  const sync = useSyncWorker();
  const { ride: activeRide, state: activeState } = useRideState();
  const { pending } = usePendingChecklists();
  const journeyStartBlock = findMandatoryJourneyStart(pending);
  const journeyEndPending = findMandatoryJourneyEnd(pending);

  const featured = rides[0];
  const remaining = useMemo(() => rides.slice(1), [rides]);
  const hasActiveRide =
    activeRide != null && activeState !== 'idle' && activeState !== 'completed' && activeState !== 'no_show_review';

  const navigateToBookingDetail = useCallback(
    (ride: Ride, mode: 'preview' | 'history' = 'preview') => {
      navigation.navigate('BookingDetail', { rideId: ride.id, mode });
    },
    [navigation],
  );

  const navigateToActiveRide = useCallback(
    (ride: Ride) => {
      navigation.navigate('ActiveRide', { rideId: ride.id });
    },
    [navigation],
  );

  const handleOpenRide = useCallback(
    (ride: Ride) => {
      navigateToBookingDetail(ride, 'preview');
    },
    [navigateToBookingDetail],
  );

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.center, { backgroundColor: brand.background }]} edges={['top']}>
        <ActivityIndicator color={brand.primary} />
        <AppText variant="bodySm" color="textMuted">Carregando suas corridas…</AppText>
      </SafeAreaView>
    );
  }

  const firstName = driver?.fullName?.split(' ')[0] ?? 'Motorista';

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: brand.background }]} edges={['top']}>
      <FlatList
        data={remaining}
        keyExtractor={(ride) => ride.id}
        renderItem={({ item }) => <UpcomingRideRow ride={item} onPress={handleOpenRide} />}
        contentContainerStyle={styles.list}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={refresh} tintColor={brand.primary} />
        }
        ListHeaderComponent={
          <View>
            <ScreenHeader
              overline={driver ? `${greetingForNow()}, motorista` : 'Bem-vindo'}
              title={firstName}
              trailing={
                sync.pending > 0 ? (
                  <View style={[styles.syncBadge, { backgroundColor: brand.primarySoft }]}>
                    <AppText variant="label" style={{ color: brand.primary }}>
                      {sync.pending} pend.
                    </AppText>
                  </View>
                ) : undefined
              }
            />

            {journeyStartBlock ? <JourneyChecklistBanner item={journeyStartBlock} /> : null}

            {!journeyStartBlock && journeyEndPending ? (
              <JourneyChecklistBanner item={journeyEndPending} />
            ) : null}

            {hasActiveRide && activeRide ? (
              <Pressable onPress={() => navigateToActiveRide(activeRide)} accessibilityRole="button">
                <AppCard variant="outlined" radius="lg" padding="md" style={styles.activeBanner}>
                  <AppText variant="overline" color="textMuted">Corrida em andamento</AppText>
                  <AppText variant="titleSm">{activeRide.bookingCode} • Toque para continuar</AppText>
                  <AppText variant="bodySm" color="textSecondary">
                    Siga as etapas no mapa — deslize para avançar e registre as evidências.
                  </AppText>
                </AppCard>
              </Pressable>
            ) : null}

            {error ? (
              <AppText variant="bodySm" color="danger" style={styles.errorText}>{error}</AppText>
            ) : null}

            {featured ? (
              <View style={styles.heroWrapper}>
                <NextRideHeroCard
                  ride={featured}
                  onViewDetails={() => navigateToBookingDetail(featured, 'preview')}
                  onStarted={() => navigateToActiveRide(featured)}
                />
              </View>
            ) : null}

            {remaining.length > 0 ? (
              <AppText variant="titleSm" color="textSecondary" style={styles.sectionTitle}>
                Próximas do dia
              </AppText>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          featured ? null : (
            <EmptyState
              title="Nenhuma corrida agendada"
              description="Quando a central atribuir novas corridas a você, elas aparecerão aqui automaticamente."
              icon={<HeroIcon icon={CalendarDaysIcon} size={32} color={brand.textMuted} strokeWidth={1.5} />}
              action={
                <AppButton
                  label="Atualizar"
                  variant="secondary"
                  size="md"
                  onPress={refresh}
                  isLoading={isRefreshing}
                />
              }
            />
          )
        }
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  list: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  syncBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 999,
    alignSelf: 'flex-start',
  },
  activeBanner: {
    marginBottom: spacing.md,
    gap: spacing.xxs,
  },
  errorText: {
    marginBottom: spacing.sm,
  },
  heroWrapper: {
    marginBottom: spacing.md,
  },
  sectionTitle: {
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
  },
  separator: {
    height: spacing.md,
  },
});
