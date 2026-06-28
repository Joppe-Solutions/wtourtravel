import React from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/base';
import { useBrandColors } from '@/theme/brandStore';
import { colors, radii, spacing } from '@theme';

export type TimelineStep = {
  id: string;
  label: string;
  status: 'done' | 'current' | 'pending';
};

type RideTimelineProps = {
  steps: TimelineStep[];
  /** Limita altura quando expandido dentro do painel inferior. */
  compact?: boolean;
};

export const RideTimeline: React.FC<RideTimelineProps> = ({ steps, compact = false }) => {
  const brand = useBrandColors();
  const visibleSteps = compact ? steps.filter((step) => step.status !== 'pending') : steps;

  return (
    <View style={[styles.container, compact && styles.containerCompact]}>
      {visibleSteps.map((step, index) => {
        const isLast = index === visibleSteps.length - 1;
        return (
          <View key={step.id} style={styles.row}>
            <View style={styles.dotColumn}>
              <View
                style={[
                  styles.dot,
                  { borderColor: brand.border },
                  step.status === 'done' && styles.dotDone,
                  step.status === 'current' && {
                    backgroundColor: brand.primary,
                    borderColor: brand.primarySoft,
                  },
                ]}
              />
              {!isLast ? (
                <View
                  style={[
                    styles.connector,
                    { backgroundColor: brand.border },
                    step.status === 'done' && styles.connectorDone,
                  ]}
                />
              ) : null}
            </View>
            <View style={styles.labelWrapper}>
              <AppText
                variant={step.status === 'current' ? 'titleSm' : 'bodyMd'}
                color={
                  step.status === 'pending'
                    ? 'textMuted'
                    : step.status === 'current'
                      ? 'primary'
                      : 'textPrimary'
                }
              >
                {step.label}
              </AppText>
            </View>
          </View>
        );
      })}
    </View>
  );
};

const DOT_SIZE = 14;

const styles = StyleSheet.create({
  container: { gap: spacing.xs },
  containerCompact: {
    maxHeight: 160,
  },
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  dotColumn: {
    alignItems: 'center',
    width: DOT_SIZE + 4,
    marginRight: spacing.md,
  },
  dot: {
    width: DOT_SIZE,
    height: DOT_SIZE,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 2,
  },
  dotDone: {
    backgroundColor: colors.success,
    borderColor: colors.success,
  },
  connector: {
    flex: 1,
    width: 2,
    marginTop: 2,
    minHeight: 16,
  },
  connectorDone: {
    backgroundColor: colors.success,
  },
  labelWrapper: {
    flex: 1,
    paddingBottom: spacing.sm,
  },
});
