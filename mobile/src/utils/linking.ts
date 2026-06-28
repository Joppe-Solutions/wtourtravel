import { ActionSheetIOS, Alert, Linking, Platform } from 'react-native';

import { LatLng } from '@/types/domain';

export type ExternalNavigationApp = 'waze' | 'google_maps' | 'apple_maps';

export type OpenNavigationOptions = {
  destination: LatLng;
  origin?: LatLng;
  label?: string;
  /** App preferido. Se ausente ou indisponível, faz fallback. */
  preferred?: ExternalNavigationApp;
  /** Quando true, exibe um seletor nativo (ActionSheet no iOS, Alert no Android). */
  showChooser?: boolean;
};

type AppDescriptor = {
  id: ExternalNavigationApp;
  displayName: string;
  probeUrl: string;
  buildUrl: (opts: OpenNavigationOptions) => string;
};

const APPS: AppDescriptor[] = [
  {
    id: 'waze',
    displayName: 'Waze',
    probeUrl: 'waze://',
    buildUrl: ({ destination }) =>
      `waze://?ll=${destination.latitude},${destination.longitude}&navigate=yes`,
  },
  {
    id: 'google_maps',
    displayName: 'Google Maps',
    probeUrl: Platform.select({
      ios: 'comgooglemaps://',
      android: 'google.navigation:q=0,0',
      default: 'comgooglemaps://',
    })!,
    buildUrl: ({ destination, origin, label }) => {
      if (Platform.OS === 'ios') {
        const params = new URLSearchParams({
          daddr: `${destination.latitude},${destination.longitude}`,
          directionsmode: 'driving',
        });
        if (origin) {
          params.set('saddr', `${origin.latitude},${origin.longitude}`);
        }
        if (label) {
          params.set('q', label);
        }
        return `comgooglemaps://?${params.toString()}`;
      }
      // Intent nativo Android (abre direto em modo navegação)
      return `google.navigation:q=${destination.latitude},${destination.longitude}&mode=d`;
    },
  },
  {
    id: 'apple_maps',
    displayName: 'Mapas',
    probeUrl: 'maps://',
    buildUrl: ({ destination, label }) => {
      const params = new URLSearchParams({
        daddr: `${destination.latitude},${destination.longitude}`,
        dirflg: 'd',
      });
      if (label) params.set('q', label);
      return `maps://?${params.toString()}`;
    },
  },
];

const isAppAvailable = async (descriptor: AppDescriptor): Promise<boolean> => {
  try {
    return await Linking.canOpenURL(descriptor.probeUrl);
  } catch {
    return false;
  }
};

const tryOpenApp = async (
  descriptor: AppDescriptor,
  options: OpenNavigationOptions,
): Promise<boolean> => {
  const url = descriptor.buildUrl(options);
  try {
    const supported = await Linking.canOpenURL(url);
    if (!supported) return false;
    await Linking.openURL(url);
    return true;
  } catch {
    return false;
  }
};

const openWebFallback = async ({ destination, label }: OpenNavigationOptions) => {
  const dest = `${destination.latitude},${destination.longitude}`;
  const q = label ? encodeURIComponent(label) : dest;
  const url = `https://www.google.com/maps/dir/?api=1&destination=${dest}&travelmode=driving&dir_action=navigate&query=${q}`;
  try {
    await Linking.openURL(url);
    return true;
  } catch {
    return false;
  }
};

/**
 * Abre o app de navegação externo no aparelho.
 *
 * Estratégia:
 * 1. Se `preferred` estiver definido e o app estiver instalado, abre direto.
 * 2. Se `showChooser` for true, monta um seletor entre os apps instalados.
 * 3. Caso contrário, segue a ordem de prioridade: Waze → Google Maps → Apple Maps.
 * 4. Fallback final: Google Maps web (sempre funciona).
 */
export const openExternalNavigation = async (
  options: OpenNavigationOptions,
): Promise<ExternalNavigationApp | 'web' | null> => {
  const available: AppDescriptor[] = [];

  for (const app of APPS) {
    if (Platform.OS === 'android' && app.id === 'apple_maps') continue;
    // eslint-disable-next-line no-await-in-loop
    if (await isAppAvailable(app)) {
      available.push(app);
    }
  }

  const tryOne = async (descriptor: AppDescriptor) => {
    const ok = await tryOpenApp(descriptor, options);
    return ok ? descriptor.id : null;
  };

  if (options.preferred) {
    const preferred = available.find((a) => a.id === options.preferred);
    if (preferred) {
      const opened = await tryOne(preferred);
      if (opened) return opened;
    }
  }

  if (options.showChooser && available.length > 1) {
    return new Promise((resolve) => {
      if (Platform.OS === 'ios') {
        const labels = [...available.map((a) => a.displayName), 'Cancelar'];
        ActionSheetIOS.showActionSheetWithOptions(
          {
            title: 'Abrir navegação em',
            options: labels,
            cancelButtonIndex: labels.length - 1,
          },
          async (index) => {
            if (index === labels.length - 1) return resolve(null);
            const opened = await tryOne(available[index]!);
            resolve(opened);
          },
        );
      } else {
        Alert.alert(
          'Abrir navegação em',
          undefined,
          [
            ...available.map((app) => ({
              text: app.displayName,
              onPress: async () => {
                const opened = await tryOne(app);
                resolve(opened);
              },
            })),
            { text: 'Cancelar', style: 'cancel', onPress: () => resolve(null) },
          ],
          { cancelable: true },
        );
      }
    });
  }

  for (const app of available) {
    // eslint-disable-next-line no-await-in-loop
    const opened = await tryOne(app);
    if (opened) return opened;
  }

  const fallback = await openWebFallback(options);
  return fallback ? 'web' : null;
};
