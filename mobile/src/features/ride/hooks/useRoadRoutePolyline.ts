import { useEffect, useMemo, useRef, useState } from 'react';

import { LatLng } from '@/types/domain';
import { fetchRoadRoutePolyline } from '@/utils/roadRouting';
import { isValidCoordinates } from '@/utils/geocoding';

export const NO_WAYPOINTS: LatLng[] = [];

type RoadRouteState = {
  polyline: LatLng[];
  loading: boolean;
  isRoadRoute: boolean;
};

function waypointsToKey(waypoints: LatLng[]): string {
  return waypoints.map((p) => `${p.latitude},${p.longitude}`).join('|');
}

function keyToWaypoints(key: string): LatLng[] {
  if (!key) return NO_WAYPOINTS;
  return key.split('|').map((pair) => {
    const [latitude, longitude] = pair.split(',').map(Number);
    return { latitude, longitude };
  });
}

export function useRoadRoutePolyline(waypoints: LatLng[]): RoadRouteState {
  const waypointsKey = useMemo(() => waypointsToKey(waypoints.filter(isValidCoordinates)), [waypoints]);

  const [polyline, setPolyline] = useState<LatLng[]>(NO_WAYPOINTS);
  const [loading, setLoading] = useState(false);
  const [isRoadRoute, setIsRoadRoute] = useState(false);
  const lastKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (waypointsKey === lastKeyRef.current) return;
    lastKeyRef.current = waypointsKey;

    const validWaypoints = keyToWaypoints(waypointsKey);

    if (validWaypoints.length < 2) {
      setPolyline(NO_WAYPOINTS);
      setLoading(false);
      setIsRoadRoute(false);
      return;
    }

    let cancelled = false;
    setPolyline(validWaypoints);
    setLoading(true);
    setIsRoadRoute(false);

    void fetchRoadRoutePolyline(validWaypoints).then((result) => {
      if (cancelled) return;
      setPolyline(result);
      setIsRoadRoute(result.length > validWaypoints.length);
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [waypointsKey]);

  return { polyline, loading, isRoadRoute };
}
