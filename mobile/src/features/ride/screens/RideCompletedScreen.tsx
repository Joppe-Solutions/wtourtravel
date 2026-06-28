import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton, AppCard, AppText } from '@/components/base';
import { ConfettiOverlay } from '@/components/effects/ConfettiOverlay';
import { buildRideSummary, type RideOutcome } from '@/features/ride/helpers/rideSummary';
import { useRideState } from '@/features/ride/hooks/useRideState';
import { RootStackParamList } from '@/navigation/types';
import { useBrandColors } from '@/theme/brandStore';
import { colors, radii, spacing } from '@theme';

type Props = NativeStackScreenProps<RootStackParamList, 'RideCompleted'>;

export const RideCompletedScreen: React.FC<Props> = ({ navigation, route }) => {
  const brand = useBrandColors();
  const { ride, timeline, evidences, noShow, reset } = useRideState();

  const outcome: RideOutcome =
    route.params.outcome ?? (route.params.rideId ? 'completed' : 'completed');

  const summary = useMemo(() => {
    if (!ride) return null;
    return buildRideSummary(ride, timeline, evidences, noShow, outcome);
  }, [evidences, noShow, outcome, ride, timeline]);

  const handleFinish = () => {
    reset();
    navigation.reset({
      index: 0,
      routes: [{ name: 'MainTabs' }],
    });
  };

  if (!ride || !summary) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: brand.background }]}>
        <View style={styles.centered}>
          <AppText variant="bodyMd" color="textSecondary">
            Resumo da corrida indisponível.
          </AppText>
          <AppButton label="Voltar ao início" onPress={handleFinish} />
        </View>
      </SafeAreaView>
    );
  }

  const isSuccess = outcome === 'completed';

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: brand.background }]} edges={['top', 'bottom']}>
      {isSuccess ? <ConfettiOverlay active /> : null}

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <View
            style={[
              styles.statusBadge,
              {
                backgroundColor: isSuccess ? colors.successSoft : brand.primarySoft,
                borderColor: isSuccess ? colors.success : brand.primary,
              },
            ]}
          >
            <AppText
              variant="label"
              style={{ color: isSuccess ? colors.success : brand.primary }}
            >
              {summary.statusLabel}
            </AppText>
          </View>

          <AppText variant="displayMd" align="center">
            {summary.title}
          </AppText>
          <AppText variant="bodyMd" color="textSecondary" align="center">
            {summary.subtitle}
          </AppText>
        </View>

        <AppCard variant="elevated" radius="xl" padding="lg" style={styles.summaryCard}>
          <AppText variant="overline" color="textMuted">
            Resumo da viagem
          </AppText>

          <View style={styles.rows}>
            {summary.rows.map((row) => (
              <View key={row.label} style={[styles.row, { borderBottomColor: brand.border }]}>
                <AppText variant="bodySm" color="textMuted" style={styles.rowLabel}>
                  {row.label}
                </AppText>
                <AppText variant="bodyMd" style={styles.rowValue}>
                  {row.value}
                </AppText>
              </View>
            ))}
          </View>
        </AppCard>

        <AppButton
          label="Voltar ao início"
          variant="primary"
          size="lg"
          fullWidth
          onPress={handleFinish}
          style={styles.finishButton}
        />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
    paddingTop: spacing.xl,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
    padding: spacing.xl,
  },
  hero: {
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xl,
  },
  statusBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
    borderWidth: 1,
    marginBottom: spacing.xs,
  },
  summaryCard: {
    gap: spacing.md,
  },
  rows: {
    gap: 0,
  },
  row: {
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: spacing.xxs,
  },
  rowLabel: {
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  rowValue: {
    lineHeight: 22,
  },
  finishButton: {
    marginTop: spacing.xl,
  },
});
