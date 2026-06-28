import React from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/base';
import { HeroIcon, MapPinIcon } from '@/components/icons';
import { getRideStepContext } from '@/features/ride/helpers/rideStepContext';
import { useBrandColors } from '@/theme/brandStore';
import { colors, radii, spacing } from '@theme';
import type { Ride, RideStateName } from '@/types/domain';

import type { TimelineStep } from './RideTimeline';

type RideStepFocusProps = {
  ride: Ride;
  state: RideStateName;
  steps: TimelineStep[];
  stepIndex: number;
  totalSteps: number;
};

export const RideStepFocus: React.FC<RideStepFocusProps> = ({
  ride,
  state,
  steps,
  stepIndex,
  totalSteps,
}) => {
  const brand = useBrandColors();
  const current = steps.find((step) => step.status === 'current') ?? steps[stepIndex - 1];

  if (!current) return null;

  const context = getRideStepContext(ride, state, current.id);

  return (
    <View style={styles.container}>
      <View style={styles.progressRow}>
        {steps.map((step) => (
          <View
            key={step.id}
            style={[
              styles.progressDot,
              { backgroundColor: brand.border },
              step.status === 'done' && { backgroundColor: colors.success },
              step.status === 'current' && {
                backgroundColor: brand.primary,
                transform: [{ scale: 1.15 }],
              },
            ]}
          />
        ))}
      </View>

      <AppText variant="overline" color="textMuted">
        Etapa {Math.min(stepIndex, totalSteps)} de {totalSteps} · {current.label}
      </AppText>

      <View style={[styles.contextCard, { backgroundColor: brand.primarySoft, borderColor: brand.border }]}>
        <AppText variant="overline" style={{ color: brand.primaryStrong }}>
          {context.eyebrow}
        </AppText>
        <AppText variant="label" style={{ color: brand.primary }}>
          {context.headline}
        </AppText>

        <View style={styles.addressRow}>
          <HeroIcon icon={MapPinIcon} size={18} color={brand.primary} strokeWidth={2} />
          <AppText variant="titleSm" style={styles.addressText}>
            {context.address}
          </AppText>
        </View>

        {context.details.length > 0 ? (
          <View style={styles.detailsBlock}>
            {context.details.map((detail) => (
              <AppText key={detail} variant="bodySm" color="textSecondary">
                {detail}
              </AppText>
            ))}
          </View>
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: spacing.xxs,
  },
  progressDot: {
    flex: 1,
    height: 6,
    borderRadius: radii.pill,
    maxWidth: 28,
  },
  contextCard: {
    borderRadius: radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.md,
    gap: spacing.xs,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  addressText: {
    flex: 1,
    lineHeight: 22,
  },
  detailsBlock: {
    gap: 2,
    marginTop: spacing.xxs,
    paddingLeft: spacing.xl + spacing.sm,
  },
});
