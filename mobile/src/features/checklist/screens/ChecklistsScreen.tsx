import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useCallback, useState } from 'react';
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
import { ChevronRightIcon, HeroIcon } from '@/components/icons';
import { EmptyState } from '@/components/shared';
import { checklistApi } from '@/services/api/checklist-service';
import { DRIVER_SESSION_EXPIRED_MESSAGE, hasValidDriverSession } from '@/services/api/driver-auth';
import { HttpError } from '@/services/api/httpClient';
import { useAuthStore } from '@/features/auth/store/authStore';
import { RootStackParamList } from '@/navigation/types';
import { spacing } from '@theme';
import { useBrandColors } from '@/theme/brandStore';
import type { PendingChecklist } from '@/types/checklist';

export const ChecklistsScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const brand = useBrandColors();
  const handleDriverAuthFailure = useAuthStore((s) => s.handleDriverAuthFailure);
  const syncSession = useAuthStore((s) => s.syncSession);
  const driver = useAuthStore((s) => s.driver);
  const [items, setItems] = useState<PendingChecklist[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (mode: 'initial' | 'refresh') => {
    if (mode === 'initial') setLoading(true);
    else setRefreshing(true);
    setError(null);

    try {
      const sessionReady = await syncSession();
      if (!sessionReady || !hasValidDriverSession()) {
        await handleDriverAuthFailure();
        setError(DRIVER_SESSION_EXPIRED_MESSAGE);
        setItems([]);
        return;
      }

      const pending = await checklistApi.listPending(driver);
      setItems(pending);
    } catch (err) {
      if (err instanceof HttpError && err.isDriverAuthError) {
        await handleDriverAuthFailure();
        setError(DRIVER_SESSION_EXPIRED_MESSAGE);
        setItems([]);
        return;
      }

      const message = err instanceof Error ? err.message : 'Não foi possível carregar os checklists.';
      setError(message);
      setItems([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [driver, handleDriverAuthFailure, syncSession]);

  useFocusEffect(
    useCallback(() => {
      void load('initial');
    }, [load]),
  );

  const openChecklist = (item: PendingChecklist) => {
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
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.center, { backgroundColor: brand.background }]} edges={['top']}>
        <ActivityIndicator color={brand.primary} />
        <AppText variant="bodySm" color="textMuted">Carregando checklists…</AppText>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: brand.background }]} edges={['top']}>
      <View style={styles.header}>
        <AppText variant="overline" color="textMuted">Operação</AppText>
        <AppText variant="displayMd">Checklists</AppText>
        <AppText variant="bodySm" color="textSecondary">
          Preencha os checklists pendentes — início de jornada, antes/depois das viagens e inspeções da frota.
        </AppText>
      </View>

      {error ? (
        <View style={styles.errorBox}>
          <AppText variant="bodySm" color="danger">{error}</AppText>
          <Pressable onPress={() => load('refresh')} accessibilityRole="button">
            <AppText variant="label" style={{ color: brand.primary }}>Tentar novamente</AppText>
          </Pressable>
        </View>
      ) : null}

      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => load('refresh')} tintColor={brand.primary} />
        }
        ListEmptyComponent={
          <EmptyState
            title="Nenhum checklist pendente"
            description="Esta tela mostra apenas checklists pendentes para você — por exemplo, antes ou depois de uma viagem ou inspeções periódicas do veículo. Os modelos cadastrados no sistema só aparecem aqui quando a API identifica uma pendência."
          />
        }
        renderItem={({ item }) => (
          <Pressable onPress={() => openChecklist(item)} accessibilityRole="button">
            <AppCard variant="outlined" radius="lg" padding="md" style={styles.card}>
              <View style={styles.cardRow}>
                <View style={{ flex: 1, gap: spacing.xxs }}>
                  <AppText variant="titleSm">{item.title}</AppText>
                  {item.subtitle ? (
                    <AppText variant="bodySm" color="textSecondary">{item.subtitle}</AppText>
                  ) : null}
                  {item.vehicleLabel ? (
                    <AppText variant="bodySm" color="textSecondary">Veículo: {item.vehicleLabel}</AppText>
                  ) : null}
                  {item.bookingCode ? (
                    <AppText variant="bodySm" color="textMuted">{item.bookingCode}</AppText>
                  ) : null}
                </View>
                <HeroIcon icon={ChevronRightIcon} size={20} color={brand.textMuted} />
              </View>
            </AppCard>
          </Pressable>
        )}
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
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    gap: spacing.xs,
  },
  errorBox: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.sm,
    gap: spacing.xs,
  },
  list: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: spacing.md,
  },
  card: {
    marginBottom: spacing.md,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
});
