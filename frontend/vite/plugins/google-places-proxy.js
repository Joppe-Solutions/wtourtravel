export function createGooglePlacesProxy(apiKey) {
  return {
    target: 'https://places.googleapis.com',
    changeOrigin: true,
    secure: true,
    rewrite: (path) => {
      const subpath = path.replace(/^\/google-places-api/, '');
      if (subpath === '/autocomplete') {
        return '/v1/places:autocomplete';
      }
      return `/v1${subpath}`;
    },
    configure: (proxy) => {
      proxy.on('proxyReq', (proxyReq) => {
        if (apiKey) {
          proxyReq.setHeader('X-Goog-Api-Key', apiKey);
        }
      });
    },
  };
}

export function createGoogleGeocodeProxy(apiKey) {
  return {
    target: 'https://maps.googleapis.com',
    changeOrigin: true,
    secure: true,
    rewrite: (path) => path.replace(/^\/google-geocode-api/, '/maps/api'),
    configure: (proxy) => {
      proxy.on('proxyReq', (proxyReq) => {
        if (!apiKey || !proxyReq.path) return;
        const separator = proxyReq.path.includes('?') ? '&' : '?';
        proxyReq.path = `${proxyReq.path}${separator}key=${encodeURIComponent(apiKey)}`;
      });
    },
  };
}

export function readGoogleMapsApiKey(env) {
  return env.GOOGLE_MAPS_API_KEY?.trim() || env.VITE_GOOGLE_MAPS_API_KEY?.trim() || undefined;
}
