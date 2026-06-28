import React, { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppCard, AppText } from '@/components/base';
import {
  ArrowLongRightIcon,
  ArrowRightIcon,
  HeroIcon,
  MapPinIcon,
} from '@/components/icons';
import { useBrandColors } from '@/theme/brandStore';
import { colors, radii, spacing } from '@theme';
import { Ride } from '@/types/domain';
import { labelForServiceType } from '@/utils/bookingLabels';
import { formatTime, minutesFromNow, pluralize } from '@/utils/format';

type Props = {
  ride: Ride;
  onPress: (ride: Ride) => void;
};

const UpcomingRideRowComponent: React.FC<Props> = ({ ride, onPress }) => {
  const brand = useBrandColors();
  const minutes = minutesFromNow(ride.scheduledAt);
  const relative =
    minutes <= 0
      ? 'agora'
      : minutes < 60
        ? `em ${minutes} min`
        : `em ${Math.floor(minutes / 60)}h ${minutes % 60 ? `${minutes % 60}m` : ''}`.trim();

  return (
    <Pressable
      onPress={() => onPress(ride)}
      accessibilityRole="button"
      accessibilityLabel={`Ver detalhes da corrida ${ride.bookingCode}`}
    >
      {({ pressed }) => (
        <AppCard
          variant="outlined"
          radius="lg"
          padding="md"
          style={[styles.card, pressed && { backgroundColor: brand.surfaceMuted }]}
        >
          <View style={styles.headerRow}>
            <View style={[styles.timeBadge, { backgroundColor: brand.primarySoft }]}>
              <AppText variant="label" style={{ color: brand.primary }}>
                {formatTime(ride.scheduledAt)}
              </AppText>
            </View>
            <View style={[styles.serviceBadge, { backgroundColor: brand.surfaceMuted }]}>
              <AppText variant="overline" color="textSecondary">
                {labelForServiceType(ride.serviceType)}
              </AppText>
            </View>
            <View style={{ flex: 1 }} />
            <AppText variant="bodySm" color="textMuted">{relative}</AppText>
          </View>

          <View style={styles.body}>
            <AppText variant="titleSm" numberOfLines={1}>
              {ride.passengers[0]?.fullName ?? 'Passageiro'}
              {ride.passengers.length > 1 ? ` +${ride.passengers.length - 1}` : ''}
            </AppText>
            <View style={styles.routeRow}>
              <HeroIcon icon={MapPinIcon} size={14} color={colors.success} strokeWidth={2} />
              <AppText variant="bodySm" color="textSecondary" numberOfLines={1} style={styles.routeText}>
                {ride.pickup.label}
              </AppText>
            </View>
            {ride.dropoff ? (
              <View style={styles.routeRow}>
                <HeroIcon icon={ArrowLongRightIcon} size={14} color={colors.textMuted} strokeWidth={2} />
                <AppText variant="bodySm" color="textMuted" numberOfLines={1} style={styles.routeText}>
                  {ride.dropoff.label}
                </AppText>
              </View>
            ) : null}
          </View>

          <View style={styles.metaRow}>
            <AppText variant="bodySm" color="textMuted">
              {ride.bookingCode} • {ride.passengers.length}{' '}
              {pluralize(ride.passengers.length, 'passageiro', 'passageiros')} • {ride.bagsCount}{' '}
              {pluralize(ride.bagsCount, 'mala', 'malas')}
            </AppText>
            <View style={styles.openRow}>
              <AppText variant="bodySm" style={{ color: brand.primary }}>Detalhes</AppText>
              <HeroIcon icon={ArrowRightIcon} size={16} color={brand.primary} strokeWidth={2} />
            </View>
          </View>
        </AppCard>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: { gap: spacing.sm },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  timeBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radii.sm,
  },
  serviceBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radii.sm,
  },
  body: { gap: spacing.xxs },
  routeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  routeText: { flex: 1 },
  openRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xxs,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
  },
});

export const UpcomingRideRow = memo(UpcomingRideRowComponent);
