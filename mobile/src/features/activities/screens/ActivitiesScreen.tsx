import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppCard, AppText } from '@/components/base';
import { FilterChipGroup } from '@/components/shared/FilterChipGroup';
import {
  ArrowLongRightIcon,
  ArrowRightIcon,
  ClockIcon,
  ExclamationTriangleIcon,
  HeroIcon,
  MapPinIcon,
} from '@/components/icons';
import { EmptyState } from '@/components/shared';
import { filterDriverAllRides } from '@/services/api/booking-filters';
import { bookingsApi } from '@/services/api/endpoints';
import { useAuthStore } from '@/features/auth/store/authStore';
import { RootStackParamList } from '@/navigation/types';
import { useBrandColors } from '@/theme/brandStore';
import { radii, spacing } from '@theme';
import { Ride } from '@/types/domain';
import {
  activityPeriodLabels,
  activityStatusLabels,
  filterRidesForActivities,
  type ActivityPeriod,
  type ActivityStatusFilter,
} from '@/utils/activity-filters';
import { labelForBookingStatus, labelForServiceType } from '@/utils/bookingLabels';
import { formatDateTime, pluralize } from '@/utils/format';

type Section = {
  title: string;
  data: Ride[];
};

const PERIOD_OPTIONS: Array<{ value: ActivityPeriod; label: string }> = (
  Object.keys(activityPeriodLabels) as ActivityPeriod[]
).map((value) => ({ value, label: activityPeriodLabels[value] }));

const STATUS_OPTIONS: Array<{ value: ActivityStatusFilter; label: string }> = (
  Object.keys(activityStatusLabels) as ActivityStatusFilter[]
).map((value) => ({ value, label: activityStatusLabels[value] }));

const groupByDay = (rides: Ride[]): Section[] => {
  const groups = new Map<string, Ride[]>();
  for (const ride of rides) {
    const key = new Date(ride.scheduledAt).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
    const arr = groups.get(key) ?? [];
    arr.push(ride);
    groups.set(key, arr);
  }
  return Array.from(groups.entries()).map(([title, data]) => ({ title, data }));
};

const statusBadgeStyle = (status?: Ride['status']) => {
  switch (status) {
    case 'achived':
    case 'completed':
      return { backgroundColor: '#dcfce7', color: '#15803d' };
    case 'canceled':
    case 'cancelled':
    case 'no_show':
      return { backgroundColor: '#fee2e2', color: '#b91c1c' };
    default:
      return { backgroundColor: '#dbeafe', color: '#1d4ed8' };
  }
};

export const ActivitiesScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const brand = useBrandColors();
  const driver = useAuthStore((s) => s.driver);

  const [allRides, setAllRides] = useState<Ride[]>([]);
  const [period, setPeriod] = useState<ActivityPeriod>('7d');
  const [statusFilter, setStatusFilter] = useState<ActivityStatusFilter>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (mode: 'initial' | 'refresh') => {
    if (mode === 'initial') setIsLoading(true);
    else setIsRefreshing(true);
    setError(null);

    try {
      const driverEmployeeId = driver?.employeeId;
      if (!driverEmployeeId || driverEmployeeId <= 0) {
        setAllRides([]);
        setError('Perfil do motorista incompleto. Saia e entre novamente.');
        return;
      }

      const bookings = await bookingsApi.list();
      setAllRides(filterDriverAllRides(bookings, driverEmployeeId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível carregar o histórico.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [driver?.employeeId]);

  useEffect(() => {
    void load('initial');
  }, [load]);

  const filteredRides = useMemo(
    () => filterRidesForActivities(allRides, period, statusFilter),
    [allRides, period, statusFilter],
  );

  const sections = useMemo(() => groupByDay(filteredRides), [filteredRides]);
  const flat = useMemo(
    () =>
      sections.flatMap((section) => [
        { kind: 'header' as const, title: section.title, id: section.title },
        ...section.data.map((ride) => ({ kind: 'item' as const, ride, id: ride.id })),
      ]),
    [sections],
  );

  const openDetails = useCallback(
    (ride: Ride) => {
      navigation.navigate('BookingDetail', { rideId: ride.id, mode: 'history' });
    },
    [navigation],
  );

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.center, { backgroundColor: brand.background }]} edges={['top']}>
        <ActivityIndicator color={brand.primary} />
        <AppText variant="bodySm" color="textMuted">
          Carregando atividades…
        </AppText>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={[styles.center, { backgroundColor: brand.background }]} edges={['top']}>
        <EmptyState
          title="Não foi possível carregar"
          description={error}
          icon={<HeroIcon icon={ExclamationTriangleIcon} size={32} color={brand.primary} strokeWidth={1.5} />}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: brand.background }]} edges={['top']}>
      <View style={styles.headerBlock}>
        <AppText variant="overline" color="textMuted">
          Operação
        </AppText>
        <AppText variant="displayMd">Atividades</AppText>
        <AppText variant="bodyMd" color="textSecondary">
          Suas corridas por período e status.
        </AppText>
      </View>

      <View style={styles.filtersBlock}>
        <AppText variant="label" color="textMuted" style={styles.filterLabel}>
          Período
        </AppText>
        <FilterChipGroup options={PERIOD_OPTIONS} selected={period} onSelect={setPeriod} />
        <AppText variant="label" color="textMuted" style={styles.filterLabel}>
          Status
        </AppText>
        <FilterChipGroup options={STATUS_OPTIONS} selected={statusFilter} onSelect={setStatusFilter} />
      </View>

      <FlatList
        data={flat}
        keyExtractor={(item) => `${item.kind}-${item.id}`}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => load('refresh')}
            tintColor={brand.primary}
          />
        }
        renderItem={({ item }) => {
          if (item.kind === 'header') {
            return (
              <AppText variant="label" color="textMuted" style={styles.sectionTitle}>
                {item.title}
              </AppText>
            );
          }

          const ride = item.ride;
          const badge = statusBadgeStyle(ride.status);

          return (
            <Pressable onPress={() => openDetails(ride)} accessibilityRole="button">
              {({ pressed }) => (
                <AppCard
                  variant="outlined"
                  radius="lg"
                  padding="md"
                  style={[styles.card, pressed && { backgroundColor: brand.surfaceMuted }]}
                >
                  <View style={styles.cardHeader}>
                    <AppText variant="titleSm" numberOfLines={1} style={{ flex: 1 }}>
                      {ride.passengers[0]?.fullName ?? 'Passageiro'}
                    </AppText>
                    <View style={[styles.statusBadge, { backgroundColor: badge.backgroundColor }]}>
                      <AppText variant="label" style={{ color: badge.color }}>
                        {labelForBookingStatus(ride.status)}
                      </AppText>
                    </View>
                  </View>

                  <AppText variant="bodySm" color="textSecondary">
                    {formatDateTime(ride.scheduledAt)} • {ride.bookingCode}
                  </AppText>
                  <AppText variant="bodySm" color="textMuted">
                    {labelForServiceType(ride.serviceType)}
                  </AppText>

                  <View style={styles.routeRow}>
                    <HeroIcon icon={MapPinIcon} size={14} color="#16a34a" strokeWidth={2} />
                    <AppText variant="bodySm" color="textMuted" numberOfLines={1} style={styles.routeText}>
                      {ride.pickup.label}
                    </AppText>
                  </View>

                  {ride.dropoff ? (
                    <View style={styles.routeRow}>
                      <HeroIcon icon={ArrowLongRightIcon} size={14} color={brand.textMuted} strokeWidth={2} />
                      <AppText variant="bodySm" color="textMuted" numberOfLines={1} style={styles.routeText}>
                        {ride.dropoff.label}
                      </AppText>
                    </View>
                  ) : null}

                  <View style={styles.footerRow}>
                    <AppText variant="bodySm" color="textMuted">
                      {ride.passengers.length} {pluralize(ride.passengers.length, 'pax', 'pax')} •{' '}
                      {ride.bagsCount} {pluralize(ride.bagsCount, 'mala', 'malas')}
                    </AppText>
                    <View style={styles.openRow}>
                      <AppText variant="bodySm" style={{ color: brand.primary }}>
                        Detalhes
                      </AppText>
                      <HeroIcon icon={ArrowRightIcon} size={16} color={brand.primary} strokeWidth={2} />
                    </View>
                  </View>
                </AppCard>
              )}
            </Pressable>
          );
        }}
        ListEmptyComponent={
          <EmptyState
            title="Nenhuma atividade no filtro"
            description="Ajuste o período ou o status, ou aguarde novas corridas atribuídas a você."
            icon={<HeroIcon icon={ClockIcon} size={32} color={brand.textMuted} strokeWidth={1.5} />}
          />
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
    gap: spacing.md,
  },
  headerBlock: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    gap: spacing.xs,
  },
  filtersBlock: {
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  filterLabel: {
    paddingHorizontal: spacing.lg,
  },
  list: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  sectionTitle: {
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
    textTransform: 'uppercase',
  },
  card: {
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  routeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  routeText: {
    flex: 1,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.xxs,
  },
  openRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xxs,
  },
});
