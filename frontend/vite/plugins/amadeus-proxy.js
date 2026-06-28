import { loadEnv } from 'vite';

/** @type {{ accessToken: string; expiresAt: number } | null} */
let tokenCache = null;

async function getAccessToken(config) {
  const now = Date.now();
  if (tokenCache && tokenCache.expiresAt > now + 30_000) {
    return tokenCache.accessToken;
  }

  const body = new URLSearchParams({
    grant_type: 'client_credentials',
    client_id: config.apiKey,
    client_secret: config.apiSecret,
  });

  const response = await fetch(`${config.baseUrl}/v1/security/oauth2/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new Error(`Falha na autenticação Amadeus (${response.status}): ${detail}`);
  }

  const payload = await response.json();
  tokenCache = {
    accessToken: payload.access_token,
    expiresAt: now + payload.expires_in * 1000,
  };

  return payload.access_token;
}

function readConfig(env) {
  const apiKey = env.AMADEUS_API_KEY?.trim();
  const apiSecret = env.AMADEUS_API_SECRET?.trim();
  if (!apiKey || !apiSecret) return null;

  return {
    apiKey,
    apiSecret,
    baseUrl: env.AMADEUS_API_BASE_URL?.trim() || 'https://api.amadeus.com',
  };
}

function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

function createAmadeusHandler(config) {
  return async (req, res, next) => {
    if (!req.url?.startsWith('/amadeus-api/')) {
      next();
      return;
    }

    if (req.method !== 'GET') {
      sendJson(res, 405, { error: 'Método não permitido.' });
      return;
    }

    if (!config) {
      sendJson(res, 503, {
        error: 'Amadeus não configurado. Defina AMADEUS_API_KEY e AMADEUS_API_SECRET no .env.',
      });
      return;
    }

    try {
      const requestUrl = new URL(req.url, 'http://localhost');
      const pathname = requestUrl.pathname.replace(/^\/amadeus-api/, '');

      if (pathname !== '/flight-status') {
        sendJson(res, 404, { error: 'Endpoint Amadeus não encontrado.' });
        return;
      }

      const carrierCode = requestUrl.searchParams.get('carrierCode')?.trim().toUpperCase();
      const flightNumber = requestUrl.searchParams.get('flightNumber')?.trim();
      const scheduledDepartureDate = requestUrl.searchParams.get('scheduledDepartureDate')?.trim();

      if (!carrierCode || !flightNumber || !scheduledDepartureDate) {
        sendJson(res, 400, {
          error: 'Informe carrierCode, flightNumber e scheduledDepartureDate.',
        });
        return;
      }

      const token = await getAccessToken(config);
      const upstream = new URL(`${config.baseUrl}/v2/schedule/flights`);
      upstream.searchParams.set('carrierCode', carrierCode);
      upstream.searchParams.set('flightNumber', flightNumber);
      upstream.searchParams.set('scheduledDepartureDate', scheduledDepartureDate);

      const response = await fetch(upstream, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const payload = await response.json().catch(() => ({}));

      if (!response.ok) {
        const errors = payload?.errors;
        const message = errors?.[0]?.detail || errors?.[0]?.title || 'Consulta de voo recusada pela Amadeus.';
        sendJson(res, response.status, { error: message, details: payload });
        return;
      }

      sendJson(res, 200, payload);
    } catch (error) {
      sendJson(res, 502, {
        error: error instanceof Error ? error.message : 'Falha ao consultar Amadeus.',
      });
    }
  };
}

export function amadeusProxyPlugin() {
  /** @type {ReturnType<typeof readConfig>} */
  let config = null;

  const attach = (middlewares) => {
    middlewares.use(createAmadeusHandler(config));
  };

  return {
    name: 'amadeus-proxy',
    configResolved(resolved) {
      const env = loadEnv(resolved.mode, resolved.root, '');
      config = readConfig(env);
    },
    configureServer(server) {
      attach(server.middlewares);
    },
    configurePreviewServer(server) {
      attach(server.middlewares);
    },
  };
}
