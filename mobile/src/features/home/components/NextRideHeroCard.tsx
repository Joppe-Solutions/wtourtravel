import React, { useCallback } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { AppCard, AppText, SlideButton } from '@/components/base';
import { HeroIcon, MapPinIcon } from '@/components/icons';
import { usePendingChecklists } from '@/features/checklist/hooks/usePendingChecklists';
import {
  buildChecklistBlockMessage,
  findBlockingBeforeRide,
  findMandatoryJourneyStart,
} from '@/features/checklist/utils/checklistGuards';
import { enqueueMutation } from '@/services/api';
import { useRideState } from '@/features/ride/hooks/useRideState';
import { RootStackParamList } from '@/navigation/types';
import { useBrandColors } from '@/theme/brandStore';
import { getLocationOptional } from '@/services/location';
import { radii, spacing, colors } from '@theme';
import { Ride } from '@/types/domain';
import { formatTime, pluralize } from '@/utils/format';
import { labelForBookingStatus } from '@/utils/bookingLabels';
import type { PendingChecklist } from '@/types/checklist';

type Props = {
  ride: Ride;
  onViewDetails?: () => void;
  onStarted: () => void;
};

export const NextRideHeroCard: React.FC<Props> = ({ ride, onViewDetails, onStarted }) => {
  const brand = useBrandColors();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { loadRide, send } = useRideState();
  const { pending } = usePendingChecklists();

  const openChecklist = useCallback(
    (item: PendingChecklist) => {
      navigation.navigate('ChecklistFill', {
        checklistTemplateId: item.checklistTemplateId,
        vehicleId: item.vehicleId,
        bookingId: item.bookingId,
        vehicleChecklistId: item.vehicleChecklistId,
        title: item.title,
        vehicleLabel: item.vehicleLabel,
        bookingCode: item.bookingCode ?? item.bookingLabel,
        templateJson: item.template ? JSON.stringify(item.template) : undefined,
      });
    },
    [navigation],
  );

  const handleStart = useCallback(() => {
    const journeyBlock = findMandatoryJourneyStart(pending);
    if (journeyBlock) {
      Alert.alert('Checklist obrigatório', buildChecklistBlockMessage(journeyBlock), [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Preencher', onPress: () => openChecklist(journeyBlock) },
      ]);
      return;
    }

    const rideBlock = findBlockingBeforeRide(pending, ride.id, ride.vehicleId);
    if (rideBlock) {
      Alert.alert('Checklist obrigatório', buildChecklistBlockMessage(rideBlock), [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Preencher', onPress: () => openChecklist(rideBlock) },
      ]);
      return;
    }

    loadRide(ride);

    const result = send({ type: 'START_RIDE' });
    if (!result.ok) {
      Alert.alert('Não foi possível iniciar', result.reason);
      return;
    }

    onStarted();

    void getLocationOptional().then((fix) => {
      if (!fix) return;
      enqueueMutation({
        type: 'ride.start',
        rideId: ride.id,
        coords: { latitude: fix.latitude, longitude: fix.longitude },
      });
    });
  }, [loadRide, onStarted, openChecklist, pending, ride, send]);

  return (
    <AppCard variant="elevated" radius="xl" padding="lg" style={styles.card}>
      <Pressable
        onPress={onViewDetails}
        disabled={!onViewDetails}
        accessibilityRole="button"
        accessibilityLabel={`Ver detalhes da corrida ${ride.bookingCode}`}
        style={({ pressed }) => [pressed && onViewDetails ? styles.detailsPressed : null]}
      >
        <View style={styles.detailsBlock}>
          <View style={styles.topRow}>
            <View style={[styles.timeChip, { backgroundColor: brand.primary }]}>
              <AppText variant="label" style={{ color: brand.onPrimary }}>
                {formatTime(ride.scheduledAt)}
              </AppText>
            </View>
            <View style={[styles.statusChip, { backgroundColor: brand.surfaceMuted }]}>
              <AppText variant="overline" color="textSecondary">
                {labelForBookingStatus(ride.status)}
              </AppText>
            </View>
            {onViewDetails ? (
              <AppText variant="label" style={{ color: brand.primary, marginLeft: 'auto' }}>
                Ver detalhes
              </AppText>
            ) : null}
          </View>

          <AppText variant="overline" color="textMuted">
            Próxima corrida • {ride.bookingCode}
          </AppText>

          <AppText variant="titleLg" numberOfLines={1}>
            {ride.passengers[0]?.fullName ?? 'Passageiro'}
            {ride.passengers.length > 1 ? ` +${ride.passengers.length - 1}` : ''}
          </AppText>

          <View style={styles.lineBlock}>
            <HeroIcon icon={MapPinIcon} size={20} color={colors.success} strokeWidth={2} />
            <View style={styles.lineText}>
              <AppText variant="bodySm" color="textMuted">EMBARQUE</AppText>
              <AppText variant="bodyMd" numberOfLines={2}>{ride.pickup.label}</AppText>
            </View>
          </View>

          {ride.dropoff ? (
            <View style={styles.lineBlock}>
              <HeroIcon icon={MapPinIcon} size={20} color="#dc2626" strokeWidth={2} />
              <View style={styles.lineText}>
                <AppText variant="bodySm" color="textMuted">DESEMBARQUE</AppText>
                <AppText variant="bodyMd" numberOfLines={2}>{ride.dropoff.label}</AppText>
              </View>
            </View>
          ) : (
            <View style={styles.lineBlock}>
              <HeroIcon icon={MapPinIcon} size={20} color="#f59e0b" strokeWidth={2} />
              <View style={styles.lineText}>
                <AppText variant="bodySm" color="textMuted">À DISPOSIÇÃO</AppText>
                <AppText variant="bodyMd">Destino flexível durante a corrida</AppText>
              </View>
            </View>
          )}

          <AppText variant="bodySm" color="textSecondary">
            {ride.passengers.length} {pluralize(ride.passengers.length, 'passageiro', 'passageiros')} •{' '}
            {ride.bagsCount} {pluralize(ride.bagsCount, 'mala', 'malas')}
          </AppText>
        </View>
      </Pressable>

      <View style={styles.slideWrapper}>
        <SlideButton label="Iniciar corrida" onSlideComplete={handleStart} />
      </View>
    </AppCard>
  );
};

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  detailsBlock: { gap: spacing.md },
  detailsPressed: { opacity: 0.92 },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  timeChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
  },
  statusChip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
  },
  lineBlock: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  lineText: { flex: 1, gap: 2 },
  slideWrapper: { marginTop: spacing.sm },
});
