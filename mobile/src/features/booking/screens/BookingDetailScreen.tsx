import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton, AppCard, AppText } from '@/components/base';
import {
  ArrowLeftIcon,
  ArrowLongRightIcon,
  HeroIcon,
  MapPinIcon,
  PhoneIcon,
} from '@/components/icons';
import { useRideState } from '@/features/ride/hooks/useRideState';
import { RootStackParamList } from '@/navigation/types';
import { bookingsApi } from '@/services/api/endpoints';
import { mapApiBookingToRide } from '@/services/api/mappers';
import { enqueueMutation } from '@/services/api';
import { getLocationOptional } from '@/services/location';
import { useBrandColors } from '@/theme/brandStore';
import { radii, spacing } from '@theme';
import type { Ride, RideStop } from '@/types/domain';
import {
  labelForBookingOrigin,
  labelForBookingStatus,
  labelForServiceType,
} from '@/utils/bookingLabels';
import { isActiveRideStatus } from '@/utils/bookingStatus';
import {
  formatEstimatedHours,
  formatEstimatedKilometers,
  formatFullDateTime,
  pluralize,
} from '@/utils/format';
import { openExternalNavigation } from '@/utils/linking';

type Props = NativeStackScreenProps<RootStackParamList, 'BookingDetail'>;

type DetailRowProps = {
  label: string;
  value: string;
  muted?: boolean;
};

const DetailRow: React.FC<DetailRowProps> = ({ label, value, muted }) => (
  <View style={styles.detailRow}>
    <AppText variant="label" color="textMuted">
      {label}
    </AppText>
    <AppText variant="bodyMd" color={muted ? 'textSecondary' : undefined}>
      {value}
    </AppText>
  </View>
);

const formatVehicleLabel = (ride: Ride): string => {
  const parts = [ride.vehicleModel, ride.vehiclePlate].filter(Boolean);
  return parts.length > 0 ? parts.join(' • ') : 'Não informado';
};

const RouteBlock: React.FC<{
  title: string;
  stop: RideStop;
  accent: string;
  onNavigate?: () => void;
  showWayBack?: boolean;
}> = ({ title, stop, accent, onNavigate, showWayBack }) => (
  <View style={styles.routeBlock}>
    <View style={styles.routeHeader}>
      <HeroIcon icon={MapPinIcon} size={18} color={accent} strokeWidth={2} />
      <AppText variant="overline" color="textMuted">
        {title}
      </AppText>
    </View>
    <AppText variant="bodyMd">{stop.label}</AppText>
    {stop.address && stop.address !== stop.label ? (
      <AppText variant="bodySm" color="textSecondary">
        {stop.address}
      </AppText>
    ) : null}
    {stop.city || stop.state ? (
      <AppText variant="bodySm" color="textMuted">
        {[stop.city, stop.state].filter(Boolean).join(' — ')}
      </AppText>
    ) : null}
    {stop.flightNumber ? (
      <AppText variant="bodySm" color="textSecondary">
        Voo {stop.flightNumber}
        {stop.flightCompany ? ` • ${stop.flightCompany}` : ''}
      </AppText>
    ) : null}
    {stop.boardingTime ? (
      <AppText variant="bodySm" color="textMuted">
        Embarque: {formatFullDateTime(stop.boardingTime)}
      </AppText>
    ) : null}
    {showWayBack && stop.wayBackTime ? (
      <AppText variant="bodySm" color="textMuted">
        Retorno: {formatFullDateTime(stop.wayBackTime)}
      </AppText>
    ) : null}
    {onNavigate ? (
      <Pressable onPress={onNavigate} accessibilityRole="button" style={styles.linkButton}>
        <AppText variant="label" style={{ color: accent }}>
          Abrir no mapa
        </AppText>
      </Pressable>
    ) : null}
  </View>
);

const canStartRide = (ride: Ride): boolean => isActiveRideStatus(ride.status);

export const BookingDetailScreen: React.FC<Props> = ({ navigation, route }) => {
  const brand = useBrandColors();
  const { rideId, mode = 'preview' } = route.params;
  const { loadRide, send } = useRideState();

  const [ride, setRide] = useState<Ride | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const booking = await bookingsApi.show(Number(rideId));
      setRide(mapApiBookingToRide(booking));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível carregar a reserva.');
    } finally {
      setLoading(false);
    }
  }, [rideId]);

  useEffect(() => {
    void load();
  }, [load]);

  const passengerPhone = ride?.passengers[0]?.phone;
  const passengerCount = ride?.passengerCount ?? ride?.passengers.length ?? 0;
  const showStartAction = mode === 'preview' && ride != null && canStartRide(ride);

  const operationalRows = useMemo(() => {
    if (!ride) return [];

    const rows: Array<{ label: string; value: string; muted?: boolean }> = [
      { label: 'Veículo', value: formatVehicleLabel(ride), muted: !ride.vehiclePlate && !ride.vehicleModel },
    ];

    if (ride.includeWayBack) {
      rows.push({ label: 'Volta inclusa', value: 'Sim' });
    }

    if (ride.estimatedKilometers != null) {
      rows.push({
        label: 'Distância estimada',
        value: formatEstimatedKilometers(ride.estimatedKilometers),
      });
    }

    if (ride.estimatedHours != null) {
      rows.push({
        label: 'Tempo estimado',
        value: formatEstimatedHours(ride.estimatedHours),
      });
    }

    if (ride.bookingOrigin) {
      rows.push({
        label: 'Origem da reserva',
        value: labelForBookingOrigin(ride.bookingOrigin),
      });
    }

    if (ride.partner?.trim()) {
      rows.push({ label: 'Parceiro', value: ride.partner.trim() });
    }

    if (ride.externalReference?.trim()) {
      rows.push({ label: 'Referência externa', value: ride.externalReference.trim() });
    }

    return rows;
  }, [ride]);

  const handleCallPassenger = useCallback(async () => {
    if (!passengerPhone?.trim()) {
      Alert.alert('Telefone indisponível', 'Esta reserva não possui telefone do passageiro.');
      return;
    }
    const url = `tel:${passengerPhone.replace(/\s/g, '')}`;
    const supported = await Linking.canOpenURL(url);
    if (!supported) {
      Alert.alert('Não foi possível discar', passengerPhone);
      return;
    }
    await Linking.openURL(url);
  }, [passengerPhone]);

  const handleNavigate = useCallback(async (stop: RideStop) => {
    await openExternalNavigation({
      destination: stop.coords,
      label: stop.label,
      showChooser: true,
    });
  }, []);

  const handleStartRide = useCallback(() => {
    if (!ride) return;

    loadRide(ride);
    const result = send({ type: 'START_RIDE' });
    if (!result.ok) {
      Alert.alert('Não foi possível iniciar', result.reason);
      return;
    }

    navigation.replace('ActiveRide', { rideId: ride.id });

    void getLocationOptional().then((fix) => {
      if (!fix) return;
      enqueueMutation({
        type: 'ride.start',
        rideId: ride.id,
        coords: { latitude: fix.latitude, longitude: fix.longitude },
      });
    });
  }, [loadRide, navigation, ride, send]);

  const statusLabel = useMemo(
    () => labelForBookingStatus(ride?.status),
    [ride?.status],
  );

  if (loading) {
    return (
      <SafeAreaView style={[styles.center, { backgroundColor: brand.background }]} edges={['top', 'bottom']}>
        <ActivityIndicator color={brand.primary} />
        <AppText variant="bodySm" color="textMuted">
          Carregando reserva…
        </AppText>
      </SafeAreaView>
    );
  }

  if (error || !ride) {
    return (
      <SafeAreaView style={[styles.center, { backgroundColor: brand.background }]} edges={['top', 'bottom']}>
        <AppText variant="bodyMd" color="danger" align="center">
          {error ?? 'Reserva não encontrada.'}
        </AppText>
        <AppButton label="Tentar novamente" variant="secondary" onPress={() => void load()} />
        <AppButton label="Voltar" variant="ghost" onPress={() => navigation.goBack()} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: brand.background }]} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backButton} accessibilityRole="button">
          <HeroIcon icon={ArrowLeftIcon} size={22} color={brand.textPrimary} />
          <AppText variant="label">Voltar</AppText>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.header}>
          <AppText variant="overline" color="textMuted">
            {labelForServiceType(ride.serviceType)}
          </AppText>
          <AppText variant="displayMd">{ride.bookingCode}</AppText>
          <View style={[styles.statusBadge, { backgroundColor: brand.primarySoft }]}>
            <AppText variant="label" style={{ color: brand.primary }}>
              {statusLabel}
            </AppText>
          </View>
        </View>

        <AppCard variant="outlined" radius="lg" padding="lg" style={styles.section}>
          <AppText variant="titleSm" style={styles.sectionTitle}>
            Horário
          </AppText>
          <DetailRow label="Data e hora do embarque" value={formatFullDateTime(ride.scheduledAt)} />
        </AppCard>

        <AppCard variant="outlined" radius="lg" padding="lg" style={styles.section}>
          <AppText variant="titleSm" style={styles.sectionTitle}>
            Passageiro
          </AppText>
          <DetailRow
            label="Nome"
            value={ride.passengers[0]?.fullName ?? 'Passageiro'}
          />
          <DetailRow
            label="Telefone"
            value={passengerPhone?.trim() || 'Não informado'}
            muted={!passengerPhone}
          />
          <DetailRow
            label="Passageiros"
            value={`${passengerCount} ${pluralize(passengerCount, 'pessoa', 'pessoas')}`}
          />
          <DetailRow
            label="Bagagens"
            value={`${ride.bagsCount} ${pluralize(ride.bagsCount, 'mala', 'malas')}`}
          />
          {passengerPhone ? (
            <AppButton
              label="Ligar para o passageiro"
              variant="secondary"
              size="md"
              onPress={() => void handleCallPassenger()}
              leadingIcon={<HeroIcon icon={PhoneIcon} size={18} color={brand.primary} />}
            />
          ) : null}
        </AppCard>

        <AppCard variant="outlined" radius="lg" padding="lg" style={styles.section}>
          <AppText variant="titleSm" style={styles.sectionTitle}>
            Rota
          </AppText>
          <RouteBlock
            title="Embarque"
            stop={ride.pickup}
            accent="#16a34a"
            onNavigate={() => void handleNavigate(ride.pickup)}
            showWayBack={ride.includeWayBack}
          />
          {ride.stops?.map((stop, index) => (
            <View key={stop.id}>
              <View style={styles.stopDivider}>
                <HeroIcon icon={ArrowLongRightIcon} size={16} color={brand.textMuted} />
              </View>
              <RouteBlock
                title={`Parada ${index + 1}`}
                stop={stop}
                accent="#f59e0b"
                onNavigate={() => void handleNavigate(stop)}
              />
            </View>
          ))}
          {ride.dropoff ? (
            <>
              <View style={styles.stopDivider}>
                <HeroIcon icon={ArrowLongRightIcon} size={16} color={brand.textMuted} />
              </View>
              <RouteBlock
                title="Desembarque"
                stop={ride.dropoff}
                accent="#dc2626"
                onNavigate={() => void handleNavigate(ride.dropoff!)}
                showWayBack={ride.includeWayBack}
              />
            </>
          ) : null}
        </AppCard>

        {operationalRows.length > 0 ? (
          <AppCard variant="outlined" radius="lg" padding="lg" style={styles.section}>
            <AppText variant="titleSm" style={styles.sectionTitle}>
              Operação
            </AppText>
            {operationalRows.map((row) => (
              <DetailRow
                key={row.label}
                label={row.label}
                value={row.value}
                muted={row.muted}
              />
            ))}
          </AppCard>
        ) : null}

        {ride.observation || ride.notes ? (
          <AppCard variant="outlined" radius="lg" padding="lg" style={styles.section}>
            <AppText variant="titleSm" style={styles.sectionTitle}>
              Observações
            </AppText>
            {ride.observation ? (
              <DetailRow label="Observação da central" value={ride.observation} />
            ) : null}
            {ride.notes && ride.notes !== ride.observation ? (
              <DetailRow label="Pedidos especiais" value={ride.notes} />
            ) : null}
          </AppCard>
        ) : null}

        {showStartAction ? (
          <AppButton
            label="Iniciar corrida"
            variant="primary"
            size="lg"
            fullWidth
            onPress={handleStartRide}
            style={styles.startButton}
          />
        ) : null}
      </ScrollView>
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
    padding: spacing.lg,
  },
  topBar: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    alignSelf: 'flex-start',
    paddingVertical: spacing.xs,
  },
  scroll: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  header: {
    gap: spacing.xs,
    marginBottom: spacing.lg,
  },
  statusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
    borderRadius: radii.pill,
    marginTop: spacing.xs,
  },
  section: {
    marginBottom: spacing.md,
  },
  sectionTitle: {
    marginBottom: spacing.sm,
  },
  detailRow: {
    paddingVertical: spacing.xs,
    gap: 2,
  },
  routeBlock: {
    gap: spacing.xxs,
  },
  routeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  stopDivider: {
    paddingVertical: spacing.sm,
    alignItems: 'center',
  },
  linkButton: {
    alignSelf: 'flex-start',
    paddingVertical: spacing.xs,
  },
  startButton: {
    marginTop: spacing.sm,
  },
});
