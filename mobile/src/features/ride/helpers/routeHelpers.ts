import type { LatLng } from '@/types/domain';

import type { UseRideStateReturn } from '../hooks/useRideState';

/* ------------------------------- helpers -------------------------------- */

const buildRouteCoordinates = (ride: UseRideStateReturn['ride']): LatLng[] => {
  if (!ride) return [];
  switch (ride.serviceType) {
    case 'point_to_point':
    case 'transfer_in':
    case 'transfer_out':
      return ride.dropoff
        ? [ride.pickup.coords, ride.dropoff.coords]
        : [ride.pickup.coords];
    case 'city_tour': {
      const ordered = [...(ride.stops ?? [])].sort((a, b) => a.order - b.order);
      return [
        ride.pickup.coords,
        ...ordered.map((s) => s.coords),
        ...(ride.dropoff ? [ride.dropoff.coords] : []),
      ];
    }
    case 'by_the_hour':
      return [ride.pickup.coords];
    default:
      return [ride.pickup.coords];
  }
};

const buildInitialRegion = (route: LatLng[]) => {
  const first = route[0] ?? { latitude: -22.9035, longitude: -43.2096 };
  return {
    latitude: first.latitude,
    longitude: first.longitude,
    latitudeDelta: 0.05,
    longitudeDelta: 0.05,
  };
};

export { buildRouteCoordinates, buildInitialRegion };
