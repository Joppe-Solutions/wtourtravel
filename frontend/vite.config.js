import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { amadeusProxyPlugin } from './vite/plugins/amadeus-proxy.js';
import {
  createGoogleGeocodeProxy,
  createGooglePlacesProxy,
  readGoogleMapsApiKey,
} from './vite/plugins/google-places-proxy.js';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const googleMapsApiKey = readGoogleMapsApiKey(env);
  const devPort = Number(env.VITE_DEV_SERVER_PORT) || 5174;
  const apiProxyTarget = env.VITE_API_PROXY_TARGET || 'http://localhost:3005';

  return {
    plugins: [react(), amadeusProxyPlugin()],
    server: {
      host: true,
      port: devPort,
      strictPort: true,
      proxy: {
        '/world-api': {
          target: apiProxyTarget,
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/world-api/, '/api'),
        },
        '/api': {
          target: apiProxyTarget,
          changeOrigin: true,
        },
        '/google-places-api': createGooglePlacesProxy(googleMapsApiKey),
        '/google-geocode-api': createGoogleGeocodeProxy(googleMapsApiKey),
      },
    },
    preview: {
      proxy: {
        '/google-places-api': createGooglePlacesProxy(googleMapsApiKey),
        '/google-geocode-api': createGoogleGeocodeProxy(googleMapsApiKey),
      },
    },
  };
});
