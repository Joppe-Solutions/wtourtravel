import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton, AppCard, AppText } from '@/components/base';
import {
  ArrowRightOnRectangleIcon,
  ChevronRightIcon,
  Cog6ToothIcon,
  HeroIcon,
  QuestionMarkCircleIcon,
} from '@/components/icons';
import { useAuthStore } from '@/features/auth/store/authStore';
import { RootStackParamList } from '@/navigation/types';
import { employeesApi } from '@/services/api/endpoints';
import { mapApiEmployeeToDriverProfile } from '@/services/api/mappers';
import { useSyncWorker, peekQueue } from '@/services/api';
import { useBrandColors } from '@/theme/brandStore';
import { colors, radii, spacing } from '@theme';
import { DriverProfile } from '@/types/domain';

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

type MenuRowProps = {
  label: string;
  description: string;
  icon: React.ReactNode;
  onPress: () => void;
};

const MenuRow: React.FC<MenuRowProps> = ({ label, description, icon, onPress }) => {
  const brand = useBrandColors();

  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={styles.menuRow}>
      <View style={[styles.menuIcon, { backgroundColor: brand.primarySoft }]}>{icon}</View>
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="titleSm">{label}</AppText>
        <AppText variant="bodySm" color="textSecondary">
          {description}
        </AppText>
      </View>
      <HeroIcon icon={ChevronRightIcon} size={18} color={brand.textMuted} />
    </Pressable>
  );
};

export const ProfileScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const brand = useBrandColors();
  const driver = useAuthStore((s) => s.driver);
  const logout = useAuthStore((s) => s.logout);
  const sync = useSyncWorker();

  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [fullProfile, setFullProfile] = useState<DriverProfile | null>(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);

  // Busca dados completos do employee na API
  useEffect(() => {
    const loadProfile = async () => {
      if (!driver?.employeeId) {
        setIsLoadingProfile(false);
        return;
      }

      try {
        const employee = await employeesApi.show(driver.employeeId);
        const profile = mapApiEmployeeToDriverProfile(employee);
        setFullProfile(profile);
      } catch {
        // Fallback para os dados já salvos no store
      } finally {
        setIsLoadingProfile(false);
      }
    };

    void loadProfile();
  }, [driver?.employeeId]);

  const handleLogout = useCallback(() => {
    const pendingMutations = peekQueue();
    const performLogout = async () => {
      setIsLoggingOut(true);
      try {
        await logout();
      } finally {
        setIsLoggingOut(false);
      }
    };

    if (pendingMutations.length > 0) {
      Alert.alert(
        'Há registros pendentes',
        `Você tem ${pendingMutations.length} ação(ões) ainda não sincronizada(s). Se sair agora elas continuam na fila local, mas só serão enviadas no próximo login.`,
        [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Sair mesmo assim', style: 'destructive', onPress: performLogout },
        ],
      );
      return;
    }

    Alert.alert('Sair da conta', 'Tem certeza que deseja sair?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Sair', style: 'destructive', onPress: performLogout },
    ]);
  }, [logout]);

  const profile = fullProfile ?? driver;
  const displayName = profile?.fullName ?? 'Motorista';
  const initials = displayName.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: brand.background }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.header}>
          <AppText variant="overline" color="textMuted">
            Conta
          </AppText>
          <AppText variant="displayMd">Perfil</AppText>
        </View>

        {/* Avatar e nome */}
        <View style={styles.identityRow}>
          {profile?.avatarUrl ? (
            <Image source={{ uri: profile.avatarUrl }} style={styles.avatarImage} />
          ) : (
            <View style={styles.avatar}>
              <AppText variant="titleLg" color="onPrimary">
                {initials}
              </AppText>
            </View>
          )}
          <View style={{ flex: 1 }}>
            <AppText variant="titleMd">{displayName}</AppText>
            {profile?.roleName ? (
              <View style={[styles.roleBadge, { backgroundColor: profile.roleColor ?? colors.primary }]}>
                <AppText variant="label" color="onPrimary">
                  {profile.roleName}
                </AppText>
              </View>
            ) : null}
            <AppText variant="bodySm" color="textSecondary">
              {profile?.email ?? '—'}
            </AppText>
          </View>
        </View>

        {/* Dados pessoais */}
        <AppCard variant="outlined" radius="lg" padding="lg" style={styles.section}>
          <AppText variant="titleSm" style={styles.sectionTitle}>
            Dados pessoais
          </AppText>
          {isLoadingProfile ? (
            <AppText variant="bodySm" color="textMuted">Carregando...</AppText>
          ) : (
            <>
              <InfoRow label="Nome completo" value={profile?.fullName ?? '—'} />
              <InfoRow label="E-mail" value={profile?.email ?? '—'} />
              <InfoRow label="Telefone" value={profile?.phoneNumber ?? 'Não informado'} />
              <InfoRow label="CNH" value={profile?.licenseNumber ?? 'Não informada'} />
              <InfoRow label="Categoria" value={profile?.licenseCategory ?? '—'} />
            </>
          )}
        </AppCard>

        {/* Dados do veículo */}
        <AppCard variant="outlined" radius="lg" padding="lg" style={styles.section}>
          <AppText variant="titleSm" style={styles.sectionTitle}>
            Dados do veículo
          </AppText>
          <InfoRow label="Placa atual" value={profile?.licensePlate ?? 'Não informada'} />
        </AppCard>

        <AppCard variant="outlined" radius="lg" padding="lg" style={styles.section}>
          <AppText variant="titleSm" style={styles.sectionTitle}>
            App
          </AppText>
          <MenuRow
            label="Configurações"
            description="Permissões, sincronização e informações do app"
            icon={<HeroIcon icon={Cog6ToothIcon} size={20} color={brand.primary} />}
            onPress={() => navigation.navigate('Settings')}
          />
          <MenuRow
            label="Ajuda e suporte"
            description="Central de operações, FAQ e orientações do dia a dia"
            icon={<HeroIcon icon={QuestionMarkCircleIcon} size={20} color={brand.primary} />}
            onPress={() => navigation.navigate('Help')}
          />
        </AppCard>

        {/* Sincronização */}
        <AppCard variant="outlined" radius="lg" padding="lg" style={styles.section}>
          <AppText variant="titleSm" style={styles.sectionTitle}>
            Sincronização
          </AppText>
          <InfoRow
            label="Pendentes"
            value={`${sync.pending} ${sync.pending === 1 ? 'ação' : 'ações'}`}
          />
          <InfoRow
            label="Último sync"
            value={sync.lastSyncAt ? new Date(sync.lastSyncAt).toLocaleTimeString('pt-BR') : '—'}
          />
          {sync.lastError ? (
            <AppText variant="bodySm" color="danger">
              {sync.lastError}
            </AppText>
          ) : null}
        </AppCard>

        {/* Sobre */}
        <AppCard variant="outlined" radius="lg" padding="lg" style={styles.section}>
          <AppText variant="titleSm" style={styles.sectionTitle}>
            Sobre
          </AppText>
          <InfoRow label="Aplicação" value="WTT Driver" />
          <InfoRow label="Versão" value="0.1.0" />
        </AppCard>

        <AppButton
          label="Sair da conta"
          variant="destructive"
          size="lg"
          fullWidth
          isLoading={isLoggingOut}
          onPress={handleLogout}
          style={styles.logoutButton}
          leadingIcon={
            <HeroIcon icon={ArrowRightOnRectangleIcon} size={20} color={colors.onPrimary} strokeWidth={2} />
          }
        />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: {
    padding: spacing.xl,
    paddingBottom: spacing.xxxl,
  },
  header: {
    gap: spacing.xs,
    marginBottom: spacing.lg,
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImage: {
    width: 64,
    height: 64,
    borderRadius: radii.pill,
  },
  roleBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radii.pill,
    marginTop: spacing.xs,
  },
  section: {
    marginBottom: spacing.md,
  },
  sectionTitle: {
    marginBottom: spacing.sm,
  },
  infoRow: {
    paddingVertical: spacing.xs,
    gap: 2,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  menuIcon: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutButton: {
    marginTop: spacing.xl,
  },
});
