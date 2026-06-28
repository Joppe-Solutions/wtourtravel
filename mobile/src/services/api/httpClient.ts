import { secureStorage } from '@/services/storage';

import { getDriverToken, clearDriverToken, DRIVER_SESSION_EXPIRED_MESSAGE } from './driver-auth';
import { getApiUrl, getClientId, getClientSecret } from './env';
import { API_CONFIG } from './config';

// ... (HttpClient implementation remains the same, using helpers)
// (Need to update HttpClient to use the helpers instead of direct access)

const INTEGRATION_TOKEN_KEY = 'api.integration_token';
const INTEGRATION_EXPIRY_KEY = 'api.integration_token_expiry';

// Margem de segurança para renovar o token antes de expirar (ms).
const REFRESH_MARGIN_MS = 60_000;

export class HttpError extends Error {
  status: number;
  body: unknown;
  /** Indica falha de autenticação do motorista (401 em /v1/driver/*). */
  isDriverAuthError: boolean;
  constructor(status: number, message: string, body: unknown, isDriverAuthError = false) {
    super(message);
    this.status = status;
    this.body = body;
    this.isDriverAuthError = isDriverAuthError;
  }
}

function normalizeApiErrorMessage(message: string, isDriverAuthError: boolean): string {
  if (isDriverAuthError || /invalid credentials/i.test(message)) {
    return DRIVER_SESSION_EXPIRED_MESSAGE;
  }
  return message;
}

type RequestOptions = Omit<RequestInit, 'body'> & {
  body?: unknown;
  /** Quando true, não inclui token nem tenta refresh. */
  skipAuth?: boolean;
  /** Bearer token de integração (padrão) ou token do motorista. */
  authMode?: 'integration' | 'driver';
  /** Override do timeout (ms). */
  timeoutMs?: number;
};

// ────────────────────────────────────────────────────────────────────────
// Integration token (client_credentials flow)
// ────────────────────────────────────────────────────────────────────────

let integrationRefreshInFlight: Promise<string | null> | null = null;

const INTEGRATION_TOKEN_TIMEOUT_MS = 20_000;

/**
 * Solicita bearer token de integração (client_credentials).
 */
const fetchIntegrationToken = async (): Promise<string | null> => {
  const url = `${getApiUrl()}/v1/auth/token`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), INTEGRATION_TOKEN_TIMEOUT_MS);

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...API_CONFIG.defaultHeaders,
      },
      body: JSON.stringify({
        client_id: getClientId(),
        client_secret: getClientSecret(),
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      if (__DEV__) {
        console.warn('[http] token HTTP', res.status, url);
      }
      return null;
    }

    const data = (await res.json()) as {
      access_token: string;
      expires_at: string;
    };

    secureStorage.set(INTEGRATION_TOKEN_KEY, data.access_token);

    const expiresAt = new Date(data.expires_at).getTime();
    const expiryTimestamp = Number.isFinite(expiresAt)
      ? expiresAt - REFRESH_MARGIN_MS
      : Date.now() + 25 * 60_000;
    secureStorage.set(INTEGRATION_EXPIRY_KEY, String(expiryTimestamp));

    return data.access_token;
  } catch (error) {
    if (__DEV__) {
      console.warn('[http] falha ao obter token de integração:', url, error);
    }
    return null;
  } finally {
    clearTimeout(timeoutId);
  }
};

const isTokenExpired = (): boolean => {
  const expiry = secureStorage.getString(INTEGRATION_EXPIRY_KEY);
  if (!expiry) return true;
  return Date.now() >= Number.parseInt(expiry, 10);
};

/**
 * Garante um token de integração válido. Se expirado ou inexistente,
 * busca um novo via client_credentials. Usa lock para evitar
 * requisições paralelas.
 */
export const ensureIntegrationToken = async (): Promise<string | null> => {
  const stored = secureStorage.getString(INTEGRATION_TOKEN_KEY);
  if (stored && !isTokenExpired()) return stored;

  if (integrationRefreshInFlight) return integrationRefreshInFlight;

  integrationRefreshInFlight = (async () => {
    try {
      return await fetchIntegrationToken();
    } finally {
      integrationRefreshInFlight = null;
    }
  })();

  return integrationRefreshInFlight;
};

/** Limpa o token de integração armazenado. */
export const clearIntegrationToken = (): void => {
  secureStorage.delete(INTEGRATION_TOKEN_KEY);
  secureStorage.delete(INTEGRATION_EXPIRY_KEY);
};

// ────────────────────────────────────────────────────────────────────────
// HTTP client
// ────────────────────────────────────────────────────────────────────────

const buildHeaders = async (
  init: RequestOptions,
): Promise<Headers> => {
  const headers = new Headers(init.headers as Record<string, string> | undefined);

  // Headers default da config (ngrok-skip-browser-warning, Accept)
  for (const [key, value] of Object.entries(API_CONFIG.defaultHeaders)) {
    if (!headers.has(key)) headers.set(key, value);
  }

  // Content-Type: não setar automaticamente quando o body é FormData
  const isFormData =
    typeof FormData !== 'undefined' && init.body instanceof FormData;
  if (!isFormData && !headers.has('Content-Type') && init.body !== undefined) {
    headers.set('Content-Type', 'application/json');
  }

  // Bearer token
  if (!init.skipAuth) {
    const mode = init.authMode ?? 'integration';
    if (mode === 'driver') {
      const driverToken = getDriverToken();
      if (!driverToken) {
        throw new HttpError(401, DRIVER_SESSION_EXPIRED_MESSAGE, null, true);
      }
      headers.set('Authorization', `Bearer ${driverToken}`);
    } else {
      const token = await ensureIntegrationToken();
      if (token) headers.set('Authorization', `Bearer ${token}`);
    }
  }

  return headers;
};

const withTimeout = async <T>(promise: Promise<T>, ms: number): Promise<T> => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<T>((_, reject) => {
    timer = setTimeout(() => reject(new HttpError(408, 'Request timeout', null)), ms);
  });
  try {
    return await Promise.race([promise, timeout]);
  } finally {
    if (timer) clearTimeout(timer);
  }
};

const performFetch = async <TResponse>(
  path: string,
  init: RequestOptions,
  attempt: number,
): Promise<TResponse> => {
  const url = path.startsWith('http') ? path : `${getApiUrl()}${path}`;
  const headers = await buildHeaders(init);

  const isFormData =
    typeof FormData !== 'undefined' && init.body instanceof FormData;

  const body =
    init.body === undefined
      ? undefined
      : isFormData
        ? (init.body as FormData)
        : typeof init.body === 'string'
          ? init.body
          : JSON.stringify(init.body);

  const response = await withTimeout(
    fetch(url, { ...init, headers, body }),
    init.timeoutMs ?? API_CONFIG.timeoutMs,
  );

  const authMode = init.authMode ?? 'integration';

  // 401 → renova token de integração (apenas endpoints admin); driver exige novo login
  if (response.status === 401 && !init.skipAuth && attempt === 0) {
    if (authMode === 'driver') {
      clearDriverToken();
      throw new HttpError(401, DRIVER_SESSION_EXPIRED_MESSAGE, null, true);
    }

    clearIntegrationToken();
    const refreshed = await ensureIntegrationToken();
    if (refreshed) return performFetch<TResponse>(path, init, attempt + 1);
  }

  const contentType = response.headers.get('Content-Type') ?? '';
  const isJson = contentType.includes('application/json');
  const payload = isJson ? await response.json() : await response.text();

  if (!response.ok) {
    const rawMessage =
      (isJson && typeof payload === 'object' && payload && 'erro' in payload
        ? String((payload as Record<string, unknown>).erro)
        : null) ??
      (isJson && typeof payload === 'object' && payload && 'message' in payload
        ? String((payload as Record<string, unknown>).message)
        : null) ??
      (isJson && typeof payload === 'object' && payload && 'error' in payload
        ? String((payload as Record<string, unknown>).error)
        : null) ??
      `HTTP ${response.status}`;
    const isDriverAuthError = response.status === 401 && authMode === 'driver';
    const message = normalizeApiErrorMessage(rawMessage, isDriverAuthError);
    throw new HttpError(response.status, message, payload, isDriverAuthError);
  }

  if (response.status === 204) {
    return undefined as TResponse;
  }

  return payload as TResponse;
};

export const httpClient = {
  get: <T>(path: string, init?: RequestOptions) =>
    performFetch<T>(path, { ...init, method: 'GET' }, 0),
  post: <T>(path: string, body?: unknown, init?: RequestOptions) =>
    performFetch<T>(path, { ...init, method: 'POST', body }, 0),
  patch: <T>(path: string, body?: unknown, init?: RequestOptions) =>
    performFetch<T>(path, { ...init, method: 'PATCH', body }, 0),
  put: <T>(path: string, body?: unknown, init?: RequestOptions) =>
    performFetch<T>(path, { ...init, method: 'PUT', body }, 0),
  delete: <T>(path: string, init?: RequestOptions) =>
    performFetch<T>(path, { ...init, method: 'DELETE' }, 0),
};

/**
 * Mantido para compatibilidade com código que ainda usa tokenStorage.
 * Prefira ensureIntegrationToken / clearIntegrationToken.
 */
export const tokenStorage = {
  read: () => ({
    accessToken: secureStorage.getString(INTEGRATION_TOKEN_KEY),
    refreshToken: null,
  }),
  write: (accessToken: string, _refreshToken?: string) => {
    secureStorage.set(INTEGRATION_TOKEN_KEY, accessToken);
  },
  clear: () => {
    clearIntegrationToken();
  },
};
