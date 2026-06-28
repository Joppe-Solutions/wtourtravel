import { useEffect, useRef } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

import { useAuthStore } from '@/features/auth/store/authStore';
import { useRideStore } from '@/features/ride/store/rideStore';
import { driverLocationApi } from '@/services/api/driver-location-service';
import { watchLocation, type LocationFix } from '@/services/location';
import { requestBackgroundLocationPermission } from '@/services/permissions';
import type { RideStateName } from '@/types/domain';

const SEND_INTERVAL_MS = 25_000;
const MIN_DISTANCE_M = 30;

const TRACKING_STATES: RideStateName[] = [
  'going_to_pickup',
  'arrived_pickup',
  'evidence_pickup',
  'passenger_onboard',
  'arrived_dropoff',
  'evidence_dropoff',
];

function shouldTrack(state: RideStateName): boolean {
  return TRACKING_STATES.includes(state);
}

function distanceMeters(a: { latitude: number; longitude: number }, b: LocationFix): number {
  const R = 6371000;
  const dLat = ((b.latitude - a.latitude) * Math.PI) / 180;
  const dLon = ((b.longitude - a.longitude) * Math.PI) / 180;
  const lat1 = (a.latitude * Math.PI) / 180;
  const lat2 = (b.latitude * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/**
 * Envia posição do motorista durante corrida ativa (foreground + background com permissão).
 */
export function useDriverLocationTracking(): void {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const ride = useRideStore((s) => s.ride);
  const state = useRideStore((s) => s.state);

  const lastSentAt = useRef(0);
  const lastSentCoords = useRef<{ latitude: number; longitude: number } | null>(null);
  const appState = useRef<AppStateStatus>(AppState.currentState);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (next) => {
      appState.current = next;
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!isAuthenticated || !ride || !shouldTrack(state)) {
      return;
    }

    let stopped = false;
    let watcherStop: (() => void) | null = null;

    const sendFix = async (fix: LocationFix) => {
      const now = Date.now();
      const last = lastSentCoords.current;
      const movedEnough =
        !last || distanceMeters(last, fix) >= MIN_DISTANCE_M;
      const timeOk = now - lastSentAt.current >= SEND_INTERVAL_MS;

      if (!movedEnough && !timeOk) return;

      lastSentAt.current = now;
      lastSentCoords.current = { latitude: fix.latitude, longitude: fix.longitude };

      try {
        await driverLocationApi.send({
          lat: fix.latitude,
          lon: fix.longitude,
          accuracy: fix.accuracy,
          heading: fix.heading,
          speed: fix.speed,
          reservaId: Number(ride.id),
        });
      } catch {
        // Falha silenciosa — próximo tick tenta de novo
      }
    };

    (async () => {
      await requestBackgroundLocationPermission().catch(() => undefined);

      const watcher = await watchLocation(
        (fix) => {
          if (!stopped) void sendFix(fix);
        },
        undefined,
        {
          enableHighAccuracy: true,
          distanceFilter: 15,
          interval: 20000,
          fastestInterval: 10000,
          maximumAge: 5000,
        },
      );

      if (stopped) {
        watcher.stop();
        return;
      }
      watcherStop = watcher.stop;
    })().catch(() => undefined);

    return () => {
      stopped = true;
      watcherStop?.();
    };
  }, [isAuthenticated, ride?.id, state]);
}
