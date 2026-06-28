import { NativeModules, Platform } from 'react-native';

// ────────────────────────────────────────────────────────────
// API cadastro-sistema — base URL deve incluir /api (endpoints: /v1/*).
//
// Em desenvolvimento, o padrão é a API de produção (VPS).
// Para API local, defina DEV_API_URL_OVERRIDE em env.ts (ex.: 'http://localhost:3005/api').
// ────────────────────────────────────────────────────────────

const API_PORT = 3005;

/** Produção — API na VPS (teste.wtourtravel.com quando DNS apontar para 187.77.60.93) */
const PRODUCTION_API_URL = 'https://srv1764603.hstgr.cloud/api';
const PRODUCTION_CLIENT_ID = 'cadastro_mobile';
const PRODUCTION_CLIENT_SECRET = 'cadastro_mobile_prod_secret';

/**
 * Em dev, usa a API de produção por padrão (evita adb reverse / API local).
 * Para testar contra API local, defina ex.: 'http://localhost:3005/api'
 */
const DEV_API_URL_OVERRIDE: string | null = null;

const USE_PRODUCTION_API_IN_DEV = DEV_API_URL_OVERRIDE === null;

function isProductionApiUrl(url: string): boolean {
  return (
    url.includes('srv1764603.hstgr.cloud') ||
    url.includes('teste.wtourtravel.com') ||
    url.includes('wtourtravel.com')
  );
}

function getMetroHost(): string | null {
  try {
    const sourceCode = NativeModules.SourceCode as {
      getConstants?: () => { scriptURL?: string };
      scriptURL?: string;
    } | undefined;
    const scriptURL =
      (typeof sourceCode?.getConstants === 'function'
        ? sourceCode.getConstants()?.scriptURL
        : sourceCode?.scriptURL) ?? '';
    if (!scriptURL) return null;
    const matched = scriptURL.match(/^https?:\/\/([^:/]+)/);
    return matched?.[1] ?? null;
  } catch {
    return null;
  }
}

function isLocalHost(host: string): boolean {
  return host === 'localhost' || host === '127.0.0.1';
}

function resolveDevApiUrl(url: string): string {
  try {
    const parsed = new URL(url);
    if (!isLocalHost(parsed.hostname)) {
      return url.replace(/\/$/, '');
    }

    const metroHost = getMetroHost();
    if (metroHost && !isLocalHost(metroHost)) {
      parsed.hostname = metroHost;
      if (__DEV__) {
        console.log('[api] localhost → IP do Metro:', parsed.origin);
      }
      return parsed.toString().replace(/\/$/, '');
    }

    if (Platform.OS === 'android') {
      parsed.hostname = '10.0.2.2';
      if (__DEV__) {
        console.log('[api] localhost → emulador Android (10.0.2.2). USB físico: use npm run android (adb reverse).');
      }
      return parsed.toString().replace(/\/$/, '');
    }

    return url.replace(/\/$/, '');
  } catch {
    return url.replace(/\/$/, '');
  }
}

function defaultDevApiUrl(): string {
  if (DEV_API_URL_OVERRIDE) {
    return DEV_API_URL_OVERRIDE.replace(/\/$/, '');
  }

  if (USE_PRODUCTION_API_IN_DEV) {
    return PRODUCTION_API_URL;
  }

  const metroHost = getMetroHost();
  if (metroHost && !isLocalHost(metroHost)) {
    return `http://${metroHost}:${API_PORT}/api`;
  }

  if (Platform.OS === 'android') {
    return `http://10.0.2.2:${API_PORT}/api`;
  }

  return `http://localhost:${API_PORT}/api`;
}

let loggedDevApiUrl = false;

export const getApiUrl = (): string => {
  if (!__DEV__) {
    return PRODUCTION_API_URL;
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const envUrl = (process as any).env?.API_BASE_URL;
  const raw =
    typeof envUrl === 'string' && envUrl.length > 0
      ? envUrl.replace(/\/$/, '')
      : defaultDevApiUrl();

  const url = resolveDevApiUrl(raw);

  if (!loggedDevApiUrl) {
    loggedDevApiUrl = true;
    console.log('[api] base URL:', url);
  }

  return url;
};

function usesProductionCredentials(): boolean {
  if (!__DEV__) return true;
  if (USE_PRODUCTION_API_IN_DEV) return true;
  return isProductionApiUrl(getApiUrl());
}

export const getClientId = (): string => {
  if (usesProductionCredentials()) return PRODUCTION_CLIENT_ID;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const envId = (process as any).env?.CLIENT_ID;
  return typeof envId === 'string' && envId.length > 0 ? envId : 'cadastro_mobile';
};

export const getClientSecret = (): string => {
  if (usesProductionCredentials()) return PRODUCTION_CLIENT_SECRET;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const envSecret = (process as any).env?.CLIENT_SECRET;
  return typeof envSecret === 'string' && envSecret.length > 0
    ? envSecret
    : 'cadastro_mobile_dev_secret';
};

export const getGoogleMapsApiKey = (): string => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const envKey = (process as any).env?.GOOGLE_MAPS_API_KEY;
  return typeof envKey === 'string' && envKey.length > 0
    ? envKey
    : 'AIzaSyA9E3j2VlOHABntUG2hGvakaOx185u_khM';
};
