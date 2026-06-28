import Geolocation from '@react-native-community/geolocation';

import { LatLng } from '@/types/domain';

import { requestLocationPermission } from '@/services/permissions';

type GeoOptions = {
  enableHighAccuracy?: boolean;
  timeout?: number;
  maximumAge?: number;
  distanceFilter?: number;
};

type GeoPosition = {
  coords: {
    latitude: number;
    longitude: number;
    accuracy?: number;
    heading?: number | null;
    speed?: number | null;
  };
  timestamp: number;
};

type GeoWatchOptions = GeoOptions;

export type LocationFix = LatLng & {
  accuracy?: number;
  heading?: number | null;
  speed?: number | null;
  timestamp: number;
};

const DEFAULT_OPTIONS: GeoOptions = {
  enableHighAccuracy: true,
  timeout: 15000,
  maximumAge: 1000,
};

const fromGeoPosition = (pos: GeoPosition): LocationFix => ({
  latitude: pos.coords.latitude,
  longitude: pos.coords.longitude,
  accuracy: pos.coords.accuracy ?? undefined,
  heading: pos.coords.heading,
  speed: pos.coords.speed,
  timestamp: pos.timestamp,
});

/**
 * Retorna a localização atual (one-shot). Solicita permissão se necessário.
 */
export const getCurrentLocation = async (
  options: GeoOptions = DEFAULT_OPTIONS,
): Promise<LocationFix> => {
  const perm = await requestLocationPermission();
  if (perm !== 'granted') {
    throw new Error('Permissão de localização não concedida.');
  }

  return new Promise<LocationFix>((resolve, reject) => {
    Geolocation.getCurrentPosition(
      (pos) => resolve(fromGeoPosition(pos)),
      (err) => reject(err),
      options,
    );
  });
};

/** Localização opcional — não bloqueia fluxos do motorista se GPS/permissão falhar. */
export const getLocationOptional = async (
  options: GeoOptions = { ...DEFAULT_OPTIONS, timeout: 8000, enableHighAccuracy: false },
): Promise<LocationFix | null> => {
  try {
    return await getCurrentLocation(options);
  } catch {
    return null;
  }
};

export type LocationWatcher = {
  stop: () => void;
};

/**
 * Inicia watcher contínuo de localização. Retorna handle para parar.
 */
export const watchLocation = async (
  onUpdate: (fix: LocationFix) => void,
  onError?: (err: unknown) => void,
  options: GeoWatchOptions = DEFAULT_OPTIONS,
): Promise<LocationWatcher> => {
  const perm = await requestLocationPermission();
  if (perm !== 'granted') {
    throw new Error('Permissão de localização não concedida.');
  }

  const watchId = Geolocation.watchPosition(
    (pos) => onUpdate(fromGeoPosition(pos)),
    (err) => onError?.(err),
    options,
  );

  return {
    stop: () => Geolocation.clearWatch(watchId),
  };
};
