import type { ApiBookingRouteResponse } from '@/types/api-types';
import { formatRouteDisplayLabel, routePartsFromApiRoute } from '@/utils/route-display';

type RouteType = ApiBookingRouteResponse['route_type'];
type RouteGroup = ApiBookingRouteResponse['route_group'];

const findExactRoute = (
  routes: ApiBookingRouteResponse[],
  routeType: RouteType,
  routeGroup: RouteGroup,
): ApiBookingRouteResponse | undefined =>
  routes.find((route) => route.route_type === routeType && route.route_group === routeGroup);

/** Espelha `resolvePickupRoute` do frontend admin. */
export const resolvePickupRoute = (
  routes: ApiBookingRouteResponse[],
): ApiBookingRouteResponse | undefined => {
  const mainRoutes = routes.filter((route) => route.route_type === 'main');

  return (
    findExactRoute(routes, 'main', 'pickup') ??
    mainRoutes.find((route) => route.boarding_time) ??
    mainRoutes[0] ??
    routes[0]
  );
};

/** Espelha `resolveDropoffRoute` do frontend admin. */
export const resolveDropoffRoute = (
  routes: ApiBookingRouteResponse[],
  pickup?: ApiBookingRouteResponse,
): ApiBookingRouteResponse | undefined => {
  const mainRoutes = routes.filter((route) => route.route_type === 'main');

  return (
    findExactRoute(routes, 'main', 'dropoff') ??
    mainRoutes.find((route) => route.id !== pickup?.id && route.route_group === 'dropoff') ??
    mainRoutes.find((route) => route.id !== pickup?.id) ??
    routes.find((route) => route.id !== pickup?.id)
  );
};

export const formatRouteAddress = (route?: ApiBookingRouteResponse | null): string =>
  formatRouteDisplayLabel(route ? routePartsFromApiRoute(route) : null);

/** Endereço físico para mapa/navegação quando o campo address guarda o nome amigável. */
export const resolveRoutePhysicalAddress = (route?: ApiBookingRouteResponse | null): string => {
  if (!route) return '';
  return route.complement?.trim() || route.address?.trim() || '';
};

export const resolveScheduledAt = (
  routes: ApiBookingRouteResponse[],
  fallback: string,
): string => {
  const pickup = resolvePickupRoute(routes);
  const withTime = routes.find((route) => route.boarding_time);
  return pickup?.boarding_time ?? withTime?.boarding_time ?? fallback;
};
