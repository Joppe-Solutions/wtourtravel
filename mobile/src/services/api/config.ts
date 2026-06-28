import { getApiUrl, getClientId, getClientSecret } from './env';

/**
 * Configuração HTTP do app motorista (API cadastro-sistema /api/v1).
 */
export const API_CONFIG = {
  get baseUrl(): string { return getApiUrl(); },
  timeoutMs: 30_000,

  get clientId(): string { return getClientId(); },
  get clientSecret(): string { return getClientSecret(); },

  defaultHeaders: {
    'ngrok-skip-browser-warning': 'true',
    'Accept': 'application/json',
  } as Record<string, string>,
};
