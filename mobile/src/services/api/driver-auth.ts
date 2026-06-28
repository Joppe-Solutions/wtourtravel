import { Platform } from 'react-native';

import { httpClient } from './httpClient';
import { appStorage, secureStorage } from '@/services/storage';
import type { ApiDriverLoginResponse } from '@/types/api-checklist';

const DRIVER_TOKEN_KEY = 'driver.access_token';
const DRIVER_TOKEN_EXPIRY_KEY = 'driver.token_expiry';
const DRIVER_APP_ID_KEY = 'driver.app_id';

const REFRESH_MARGIN_MS = 60_000;

export const DRIVER_SESSION_EXPIRED_MESSAGE =
  'Sessão expirada. Faça login novamente com seu código e senha.';

export const hasValidDriverSession = (): boolean => Boolean(getDriverToken());

export const getOrCreateDriverAppId = (): string => {
  const existing = appStorage.getString(DRIVER_APP_ID_KEY);
  if (existing) return existing;

  const generated = `${Platform.OS}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  appStorage.set(DRIVER_APP_ID_KEY, generated);
  return generated;
};

export const getDriverToken = (): string | null => {
  const token = secureStorage.getString(DRIVER_TOKEN_KEY);
  const expiry = secureStorage.getString(DRIVER_TOKEN_EXPIRY_KEY);
  if (!token) return null;
  if (expiry && Date.now() >= Number.parseInt(expiry, 10)) {
    clearDriverToken();
    return null;
  }
  return token;
};

export const clearDriverToken = (): void => {
  secureStorage.delete(DRIVER_TOKEN_KEY);
  secureStorage.delete(DRIVER_TOKEN_EXPIRY_KEY);
};

const storeDriverToken = (token: string, expiresAt?: string | null): void => {
  secureStorage.set(DRIVER_TOKEN_KEY, token);
  if (expiresAt) {
    const ms = new Date(expiresAt).getTime();
    if (Number.isFinite(ms)) {
      secureStorage.set(DRIVER_TOKEN_EXPIRY_KEY, String(ms - REFRESH_MARGIN_MS));
      return;
    }
  }
  secureStorage.set(DRIVER_TOKEN_EXPIRY_KEY, String(Date.now() + 8 * 60 * 60_000));
};

/**
 * POST /v1/driver/auth/login
 * API cadastro-sistema aceita senha em texto (password).
 */
export const loginDriver = async (
  driverAppAccessId: string,
  password: string,
): Promise<ApiDriverLoginResponse> => {
  const response = await httpClient.post<ApiDriverLoginResponse>(
    '/v1/driver/auth/login',
    {
      driver_app_access_id: driverAppAccessId.trim(),
      driver_app_id: getOrCreateDriverAppId(),
      password,
    },
    { timeoutMs: 15_000 },
  );

  const token = response.access_token ?? response.token;
  if (!token) {
    throw new Error('Login do motorista não retornou token de acesso.');
  }

  storeDriverToken(token, response.expires_at);
  return response;
};
