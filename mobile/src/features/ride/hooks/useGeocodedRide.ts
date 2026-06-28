import { useEffect, useRef, useState } from 'react';

import { Ride, RideStop } from '@/types/domain';
import { geocodeAddress, isValidCoordinates } from '@/utils/geocoding';

async function geocodeStop(stop: RideStop): Promise<RideStop> {
  if (isValidCoordinates(stop.coords)) return stop;

  const query = [stop.address, stop.city, stop.state].filter(Boolean).join(', ')
    || [stop.label, stop.city, stop.state].filter(Boolean).join(', ');
  if (!query) return stop;

  const coords = await geocodeAddress(query, stop.city, stop.state);
  if (!coords) return stop;
  return { ...stop, coords };
}

/**
 * Resolve coordenadas ausentes (lat/lon null na API) via geocoding dos endereços.
 */
export function useGeocodedRide(ride: Ride | null): { ride: Ride | null; resolving: boolean } {
  const [geocodedRide, setGeocodedRide] = useState<Ride | null>(ride);
  const [resolving, setResolving] = useState(false);
  const rideIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!ride) {
      setGeocodedRide(null);
      setResolving(false);
      return;
    }

    setGeocodedRide(ride);
    rideIdRef.current = ride.id;

    const needsGeocoding =
      !isValidCoordinates(ride.pickup.coords)
      || (ride.dropoff && !isValidCoordinates(ride.dropoff.coords))
      || ride.stops?.some((s) => !isValidCoordinates(s.coords));

    if (!needsGeocoding) {
      setResolving(false);
      return;
    }

    let cancelled = false;
    setResolving(true);

    void (async () => {
      const pickup = await geocodeStop(ride.pickup);
      const dropoff = ride.dropoff ? await geocodeStop(ride.dropoff) : undefined;
      const stops = ride.stops
        ? await Promise.all(ride.stops.map((s) => geocodeStop(s)))
        : undefined;

      if (cancelled || rideIdRef.current !== ride.id) return;

      setGeocodedRide({
        ...ride,
        pickup,
        dropoff,
        stops,
      });
      setResolving(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [ride]);

  return { ride: geocodedRide, resolving };
}
