import React, { useCallback, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton, AppCard, AppInput, AppText } from '@/components/base';
import { CompanyLogo } from '@/components/shared/CompanyLogo';
import { EyeIcon, EyeSlashIcon, HeroIcon, IdentificationIcon, LockClosedIcon } from '@/components/icons';
import { useBrandColors, useBrandMeta } from '@/theme/brandStore';
import { radii, spacing } from '@theme';

import { useAuthStore } from '../store/authStore';
import { getApiUrl } from '@/services/api/env';

export const LoginScreen: React.FC = () => {
  const brand = useBrandColors();
  const { companyName } = useBrandMeta();
  const [accessCode, setAccessCode] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const login = useAuthStore((s) => s.login);
  const isLoading = useAuthStore((s) => s.isLoading);
  const errorMessage = useAuthStore((s) => s.errorMessage);
  const clearError = useAuthStore((s) => s.clearError);
  const initializeToken = useAuthStore((s) => s.initializeToken);

  React.useEffect(() => {
    void initializeToken();
  }, [initializeToken]);

  const canSubmit = accessCode.trim().length > 0 && password.length > 0 && !isLoading;

  const handleSubmit = useCallback(async () => {
    if (!canSubmit) return;
    await login(accessCode.trim(), password);
  }, [canSubmit, accessCode, password, login]);

  const handleChangeCode = useCallback(
    (value: string) => {
      if (errorMessage) clearError();
      setAccessCode(value.toUpperCase());
    },
    [clearError, errorMessage],
  );

  const appTitle = companyName ? `${companyName} — Motorista` : 'App do Motorista';

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: brand.background }]} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <AppCard variant="elevated" padding="xl" radius="lg" style={styles.loginCard}>
            <View style={styles.loginHeader}>
              <CompanyLogo size="md" />
              <AppText variant="titleMd" align="center">
                {appTitle}
              </AppText>
              <AppText variant="bodySm" color="textSecondary" align="center">
                Código de acesso e senha fornecidos pela administração
              </AppText>
            </View>

            <View style={styles.loginForm}>
              <AppInput
                label="Código de Acesso"
                placeholder="Ex: TVL-CLTWWHG5"
                value={accessCode}
                onChangeText={handleChangeCode}
                autoCapitalize="characters"
                autoCorrect={false}
                autoComplete="off"
                returnKeyType="go"
                onSubmitEditing={handleSubmit}
                editable={!isLoading}
                leadingAdornment={
                  <HeroIcon icon={IdentificationIcon} size={20} color={brand.textMuted} />
                }
              />

              <AppInput
                label="Senha"
                placeholder="Sua senha do aplicativo"
                value={password}
                onChangeText={(value) => {
                  if (errorMessage) clearError();
                  setPassword(value);
                }}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="go"
                onSubmitEditing={handleSubmit}
                editable={!isLoading}
                leadingAdornment={
                  <HeroIcon icon={LockClosedIcon} size={20} color={brand.textMuted} />
                }
                trailingAdornment={
                  <Pressable onPress={() => setShowPassword((v) => !v)} hitSlop={8}>
                    <HeroIcon
                      icon={showPassword ? EyeSlashIcon : EyeIcon}
                      size={20}
                      color={brand.textMuted}
                    />
                  </Pressable>
                }
              />

              {errorMessage ? (
                <View style={styles.errorAlert}>
                  <AppText variant="bodySm" color="danger" align="center">
                    {errorMessage}
                  </AppText>
                </View>
              ) : null}

              <AppButton
                label="Entrar"
                variant="primary"
                size="lg"
                fullWidth
                isLoading={isLoading}
                disabled={!canSubmit}
                onPress={handleSubmit}
                style={styles.loginButton}
              />
            </View>

            <View style={[styles.helpBox, { backgroundColor: brand.surfaceMuted }]}>
              <AppText variant="bodySm" color="textMuted" align="center">
                O código de acesso foi fornecido pela administração.
              </AppText>
              {__DEV__ ? (
                <AppText variant="overline" color="textMuted" align="center" style={styles.devApiHint}>
                  API: {getApiUrl()}
                </AppText>
              ) : null}
            </View>
          </AppCard>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  flex: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: spacing.lg,
  },
  loginCard: {
    maxWidth: 420,
    width: '100%',
    alignSelf: 'center',
  },
  loginHeader: {
    alignItems: 'center',
    marginBottom: spacing.lg,
    gap: spacing.xs,
  },
  loginForm: {
    gap: spacing.md,
  },
  errorAlert: {
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fee2e2',
    borderRadius: radii.md,
    paddingVertical: 12,
    paddingHorizontal: spacing.md,
  },
  loginButton: {
    marginTop: spacing.sm,
  },
  helpBox: {
    marginTop: spacing.lg,
    padding: spacing.md,
    borderRadius: radii.md,
    gap: spacing.xs,
  },
  devApiHint: {
    marginTop: spacing.xs,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
});
