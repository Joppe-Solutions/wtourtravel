import { useCallback, useEffect, useRef, useState } from 'react';

import { filterDriverUpcomingRides } from '@/services/api/booking-filters';
import { bookingsApi } from '@/services/api/endpoints';
import { useAuthStore } from '@/features/auth/store/authStore';
import { geocodeAddress, isValidCoordinates } from '@/utils/geocoding';
import { Ride, RideStop } from '@/types/domain';

export type UseUpcomingRidesState = {
  rides: Ride[];
  isLoading: boolean;
  isRefreshing: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  geocodingProgress: { total: number; resolved: number };
};

/**
 * Carrega as próximas corridas (bookings) do motorista logado via API Rails.
 */
export const useUpcomingRides = (): UseUpcomingRidesState => {
  const driver = useAuthStore((s) => s.driver);
  const [rides, setRides] = useState<Ride[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [geocodingProgress, setGeocodingProgress] = useState({ total: 0, resolved: 0 });
  const mountedRef = useRef(true);
  const geocodingAbortRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const resolveMissingCoords = useCallback(async (initialRides: Ride[]) => {
    geocodingAbortRef.current = true;
    await new Promise((r) => setTimeout(r, 50));
    geocodingAbortRef.current = false;

    type PendingItem = {
      rideIdx: number;
      stopType: 'pickup' | 'dropoff' | 'stop';
      stopIdx: number;
      stop: RideStop;
    };

    const pending: PendingItem[] = [];

    initialRides.forEach((ride, rideIdx) => {
      if (ride.pickup && !isValidCoordinates(ride.pickup.coords)) {
        pending.push({ rideIdx, stopType: 'pickup', stopIdx: 0, stop: ride.pickup });
      }
      if (ride.dropoff && !isValidCoordinates(ride.dropoff.coords)) {
        pending.push({ rideIdx, stopType: 'dropoff', stopIdx: 0, stop: ride.dropoff });
      }
      ride.stops?.forEach((stop, stopIdx) => {
        if (!isValidCoordinates(stop.coords)) {
          pending.push({ rideIdx, stopType: 'stop', stopIdx, stop });
        }
      });
    });

    if (pending.length === 0) return;

    setGeocodingProgress({ total: pending.length, resolved: 0 });

    for (const item of pending) {
      if (geocodingAbortRef.current || !mountedRef.current) break;

      const addressParts = [
        item.stop.address,
        item.stop.city,
        item.stop.state,
      ].filter(Boolean);
      const geocodeQuery = addressParts.length > 0
        ? addressParts.join(', ')
        : [item.stop.label, item.stop.city, item.stop.state].filter(Boolean).join(', ');
      if (!geocodeQuery) continue;

      try {
        const coords = await geocodeAddress(
          geocodeQuery,
          item.stop.city,
          item.stop.state,
        );

        if (coords && mountedRef.current && !geocodingAbortRef.current) {
          setRides((prev) => {
            const updated = [...prev];
            const ride = { ...updated[item.rideIdx] };

            if (item.stopType === 'pickup' && ride.pickup) {
              ride.pickup = { ...ride.pickup, coords };
            } else if (item.stopType === 'dropoff' && ride.dropoff) {
              ride.dropoff = { ...ride.dropoff, coords };
            } else if (item.stopType === 'stop' && ride.stops) {
              const stops = [...ride.stops];
              stops[item.stopIdx] = { ...stops[item.stopIdx], coords };
              ride.stops = stops;
            }

            updated[item.rideIdx] = ride;
            return updated;
          });

          setGeocodingProgress((prev) => ({ ...prev, resolved: prev.resolved + 1 }));
        }
      } catch {
        // Falha silenciosa
      }

      await new Promise((r) => setTimeout(r, 1100));
    }
  }, []);

  const load = useCallback(
    async (mode: 'initial' | 'refresh') => {
      if (mode === 'initial') setIsLoading(true);
      else setIsRefreshing(true);
      setError(null);

      try {
        const driverEmployeeId = driver?.employeeId;

        if (!driverEmployeeId || driverEmployeeId <= 0) {
          setRides([]);
          setError('Perfil do motorista incompleto. Saia e entre novamente no aplicativo.');
          return;
        }

        const bookings = await bookingsApi.list();
        const sorted = filterDriverUpcomingRides(bookings, driverEmployeeId);

        setRides(sorted);
        setGeocodingProgress({ total: 0, resolved: 0 });
        resolveMissingCoords(sorted);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Falha ao carregar corridas.');
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [driver?.employeeId, resolveMissingCoords],
  );

  useEffect(() => {
    void load('initial');
  }, [load]);

  return {
    rides,
    isLoading,
    isRefreshing,
    error,
    refresh: () => load('refresh'),
    geocodingProgress,
  };
};
