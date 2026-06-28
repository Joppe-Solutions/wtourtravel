import type { Region } from 'react-native-maps';

import { LatLng, Ride, RideEvent, RideStop, ServiceType } from '@/types/domain';
import { isValidCoordinates } from '@/utils/geocoding';

import type { RideStateName } from '@/types/domain';

export type MapLegMode = 'overview' | 'navigate' | 'at_stop';

export type ActiveMapLeg = {
  waypoints: LatLng[];
  mode: MapLegMode;
  focusStopId?: string;
};

export type MarkerRole = 'active' | 'next' | 'done' | 'muted';

export function collectValidStops(ride: Ride): RideStop[] {
  const stops: RideStop[] = [];
  if (isValidCoordinates(ride.pickup.coords)) stops.push(ride.pickup);
  if (ride.stops) {
    [...ride.stops]
      .sort((a, b) => a.order - b.order)
      .forEach((s) => {
        if (isValidCoordinates(s.coords)) stops.push(s);
      });
  }
  if (ride.dropoff && isValidCoordinates(ride.dropoff.coords)) stops.push(ride.dropoff);
  return stops;
}

export function getLastDriverCoords(timeline: RideEvent[]): LatLng | null {
  for (let i = timeline.length - 1; i >= 0; i -= 1) {
    const coords = timeline[i].coords;
    if (coords && isValidCoordinates(coords)) return coords;
  }
  return null;
}

function countCompletedIntermediateStops(timeline: RideEvent[]): number {
  return timeline.filter((event) => event.meta?.description === 'going_to_intermediate_place').length;
}

export function resolveNextStopAfterPickup(ride: Ride, timeline: RideEvent[]): RideStop | null {
  if (ride.serviceType === 'city_tour' && ride.stops?.length) {
    const completed = countCompletedIntermediateStops(timeline);
    const sorted = [...ride.stops].sort((a, b) => a.order - b.order);
    const next = sorted[completed];
    if (next) return next;
  }
  return ride.dropoff ?? null;
}

export function buildActiveLegWaypoints(
  ride: Ride | null,
  state: RideStateName,
  timeline: RideEvent[],
): ActiveMapLeg {
  if (!ride) return { waypoints: [], mode: 'overview' };

  const driver = getLastDriverCoords(timeline);
  const allStops = collectValidStops(ride).map((stop) => stop.coords);

  switch (state) {
    case 'idle':
      return { waypoints: allStops, mode: 'overview' };

    case 'going_to_pickup': {
      const pickup = ride.pickup.coords;
      if (driver && isValidCoordinates(pickup)) {
        return { waypoints: [driver, pickup], mode: 'navigate', focusStopId: ride.pickup.id };
      }
      if (isValidCoordinates(pickup)) {
        return {
          waypoints: allStops.length >= 2 ? allStops : [pickup],
          mode: allStops.length >= 2 ? 'navigate' : 'at_stop',
          focusStopId: ride.pickup.id,
        };
      }
      return { waypoints: [], mode: 'at_stop' };
    }

    case 'arrived_pickup':
    case 'evidence_pickup':
      return isValidCoordinates(ride.pickup.coords)
        ? { waypoints: [ride.pickup.coords], mode: 'at_stop', focusStopId: ride.pickup.id }
        : { waypoints: [], mode: 'at_stop' };

    case 'passenger_onboard': {
      if (ride.serviceType === 'by_the_hour') {
        const point = driver ?? (isValidCoordinates(ride.pickup.coords) ? ride.pickup.coords : null);
        return point
          ? { waypoints: [point], mode: 'at_stop', focusStopId: ride.pickup.id }
          : { waypoints: [], mode: 'at_stop' };
      }

      const destination = resolveNextStopAfterPickup(ride, timeline);
      const origin =
        driver ??
        (isValidCoordinates(ride.pickup.coords) ? ride.pickup.coords : null);

      if (origin && destination && isValidCoordinates(destination.coords)) {
        return {
          waypoints: [origin, destination.coords],
          mode: 'navigate',
          focusStopId: destination.id,
        };
      }

      return { waypoints: allStops, mode: 'overview' };
    }

    case 'arrived_dropoff':
    case 'evidence_dropoff':
      return ride.dropoff && isValidCoordinates(ride.dropoff.coords)
        ? { waypoints: [ride.dropoff.coords], mode: 'at_stop', focusStopId: ride.dropoff.id }
        : { waypoints: [], mode: 'at_stop' };

    case 'no_show_review':
      return isValidCoordinates(ride.pickup.coords)
        ? { waypoints: [ride.pickup.coords], mode: 'at_stop', focusStopId: ride.pickup.id }
        : { waypoints: [], mode: 'at_stop' };

    default:
      return { waypoints: allStops, mode: 'overview' };
  }
}

export function buildMapFocusCoords(
  leg: ActiveMapLeg,
  roadPolyline: LatLng[],
  ride?: Ride | null,
): LatLng[] {
  const route = roadPolyline.filter(isValidCoordinates);
  const waypoints = leg.waypoints.filter(isValidCoordinates);

  if (leg.focusStopId && ride) {
    const focused = collectValidStops(ride).find((stop) => stop.id === leg.focusStopId);
    if (focused && isValidCoordinates(focused.coords)) {
      if (leg.mode === 'at_stop') return [focused.coords];
      if (waypoints.length === 2 && route.length >= 2) return route;
      if (leg.mode === 'navigate') return [focused.coords];
    }
  }

  if (route.length >= 2) return route;
  if (waypoints.length >= 2) return waypoints;
  return waypoints;
}

export function markerRoleForStop(
  ride: Ride,
  state: RideStateName,
  stop: RideStop,
  group: 'pickup' | 'stop' | 'dropoff',
  timeline: RideEvent[],
): MarkerRole {
  const focusId = buildActiveLegWaypoints(ride, state, timeline).focusStopId;

  if (focusId && stop.id === focusId) return 'active';

  const pickupDone =
    state === 'passenger_onboard' ||
    state === 'arrived_dropoff' ||
    state === 'evidence_dropoff' ||
    state === 'completed';

  if (group === 'pickup') {
    if (pickupDone) return 'done';
    if (state === 'idle' || state === 'going_to_pickup') return 'next';
    return 'active';
  }

  if (group === 'dropoff') {
    if (state === 'arrived_dropoff' || state === 'evidence_dropoff') return 'active';
    if (state === 'passenger_onboard' && ride.dropoff?.id === stop.id) return 'next';
    if (state === 'completed') return 'done';
    return 'muted';
  }

  if (group === 'stop') {
    const sorted = [...(ride.stops ?? [])].sort((a, b) => a.order - b.order);
    const index = sorted.findIndex((item) => item.id === stop.id);
    const completed = countCompletedIntermediateStops(timeline);

    if (index < completed) return 'done';
    if (state === 'passenger_onboard' && index === completed) return 'next';
    return 'muted';
  }

  return 'muted';
}

export function markerOpacityForRole(role: MarkerRole): number {
  switch (role) {
    case 'active':
      return 1;
    case 'next':
      return 0.92;
    case 'done':
      return 0.5;
    default:
      return 0.38;
  }
}

export function markerZIndexForRole(role: MarkerRole): number {
  switch (role) {
    case 'active':
      return 100;
    case 'next':
      return 80;
    case 'done':
      return 40;
    default:
      return 20;
  }
}

export function buildRouteCoordinates(ride: Ride | null): LatLng[] {
  if (!ride) return [];
  switch (ride.serviceType) {
    case 'point_to_point':
    case 'transfer_in':
    case 'transfer_out':
      return collectValidStops(ride).map((s) => s.coords);
    case 'city_tour':
      return collectValidStops(ride).map((s) => s.coords);
    case 'by_the_hour':
      return isValidCoordinates(ride.pickup.coords) ? [ride.pickup.coords] : [];
    default:
      return isValidCoordinates(ride.pickup.coords) ? [ride.pickup.coords] : [];
  }
}

export function buildMapRegion(coords: LatLng[]): Region {
  const valid = coords.filter(isValidCoordinates);
  if (valid.length === 0) {
    return {
      latitude: -22.9035,
      longitude: -43.2096,
      latitudeDelta: 0.08,
      longitudeDelta: 0.08,
    };
  }

  if (valid.length === 1) {
    return {
      latitude: valid[0].latitude,
      longitude: valid[0].longitude,
      latitudeDelta: 0.04,
      longitudeDelta: 0.04,
    };
  }

  const lats = valid.map((c) => c.latitude);
  const lons = valid.map((c) => c.longitude);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLon = Math.min(...lons);
  const maxLon = Math.max(...lons);
  const pad = 0.02;

  return {
    latitude: (minLat + maxLat) / 2,
    longitude: (minLon + maxLon) / 2,
    latitudeDelta: Math.max(0.04, maxLat - minLat + pad),
    longitudeDelta: Math.max(0.04, maxLon - minLon + pad),
  };
}

export function pickNextDestination(
  ride: Ride | null,
  state: RideStateName,
  timeline: RideEvent[] = [],
): { coords: LatLng; label: string } | null {
  if (!ride) return null;

  if (
    state === 'idle' ||
    state === 'going_to_pickup' ||
    state === 'arrived_pickup' ||
    state === 'evidence_pickup' ||
    state === 'no_show_review'
  ) {
    if (!isValidCoordinates(ride.pickup.coords)) return null;
    return { coords: ride.pickup.coords, label: ride.pickup.label };
  }

  if (state === 'passenger_onboard') {
    const next = resolveNextStopAfterPickup(ride, timeline);
    if (next && isValidCoordinates(next.coords)) {
      return { coords: next.coords, label: next.label };
    }
  }

  if (ride.dropoff && isValidCoordinates(ride.dropoff.coords)) {
    return { coords: ride.dropoff.coords, label: ride.dropoff.label };
  }

  return null;
}

export function markerPinColor(group: 'pickup' | 'stop' | 'dropoff'): string {
  switch (group) {
    case 'pickup':
      return '#16a34a';
    case 'dropoff':
      return '#dc2626';
    default:
      return '#ea580c';
  }
}

export function labelForServiceType(serviceType: ServiceType): string {
  switch (serviceType) {
    case 'point_to_point':
    case 'transfer_in':
      return 'Transfer In';
    case 'transfer_out':
      return 'Transfer Out';
    case 'city_tour':
      return 'City Tour';
    case 'by_the_hour':
      return 'À Disposição';
    default:
      return 'Corrida';
  }
}
