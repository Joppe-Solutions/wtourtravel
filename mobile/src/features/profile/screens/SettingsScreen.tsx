import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useCallback } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton, AppCard, AppText } from '@/components/base';
import { ArrowLeftIcon, HeroIcon } from '@/components/icons';
import { RootStackParamList } from '@/navigation/types';
import { requestCameraPermission, requestLocationPermission } from '@/services/permissions';
import { flushQueue, useSyncWorker } from '@/services/api';
import { useBrandColors, useBrandMeta } from '@/theme/brandStore';
import { spacing } from '@theme';

type InfoRowProps = {
  label: string;
  value: string;
};

const InfoRow: React.FC<InfoRowProps> = ({ label, value }) => (
  <View style={styles.infoRow}>
    <AppText variant="label" color="textMuted">
      {label}
    </AppText>
    <AppText variant="bodyMd">{value}</AppText>
  </View>
);

export const SettingsScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const brand = useBrandColors();
  const { companyName } = useBrandMeta();
  const sync = useSyncWorker();
  const [isSyncing, setIsSyncing] = React.useState(false);

  const handleSyncNow = useCallback(async () => {
    setIsSyncing(true);
    try {
      await flushQueue();
    } finally {
      setIsSyncing(false);
    }
  }, []);

  const openSystemSettings = useCallback(() => {
    void Linking.openSettings();
  }, []);

  const requestPermissions = useCallback(async () => {
    await requestLocationPermission();
    await requestCameraPermission();
  }, []);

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
            App
          </AppText>
          <AppText variant="displayMd">Configurações</AppText>
        </View>

        <AppCard variant="outlined" radius="lg" padding="lg" style={styles.section}>
          <AppText variant="titleSm" style={styles.sectionTitle}>
            Aplicativo
          </AppText>
          <InfoRow label="Empresa" value={companyName ?? 'World Tour Travel'} />
          <InfoRow label="Versão" value="0.1.0" />
        </AppCard>

        <AppCard variant="outlined" radius="lg" padding="lg" style={styles.section}>
          <AppText variant="titleSm" style={styles.sectionTitle}>
            Permissões
          </AppText>
          <AppText variant="bodySm" color="textSecondary" style={styles.helper}>
            O app precisa de câmera e localização para registrar evidências e acompanhar suas corridas.
          </AppText>
          <AppButton label="Solicitar permissões" variant="secondary" onPress={() => void requestPermissions()} />
          <AppButton label="Abrir ajustes do sistema" variant="ghost" onPress={openSystemSettings} />
        </AppCard>

        <AppCard variant="outlined" radius="lg" padding="lg" style={styles.section}>
          <AppText variant="titleSm" style={styles.sectionTitle}>
            Sincronização
          </AppText>
          <InfoRow
            label="Ações pendentes"
            value={`${sync.pending} ${sync.pending === 1 ? 'ação' : 'ações'}`}
          />
          <InfoRow
            label="Último sync"
            value={sync.lastSyncAt ? new Date(sync.lastSyncAt).toLocaleString('pt-BR') : '—'}
          />
          {sync.lastError ? (
            <AppText variant="bodySm" color="danger">
              {sync.lastError}
            </AppText>
          ) : null}
          <AppButton
            label="Sincronizar agora"
            variant="secondary"
            isLoading={isSyncing}
            onPress={() => void handleSyncNow()}
          />
        </AppCard>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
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
  section: {
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  sectionTitle: {
    marginBottom: spacing.xs,
  },
  infoRow: {
    gap: 2,
  },
  helper: {
    marginBottom: spacing.xs,
  },
});
