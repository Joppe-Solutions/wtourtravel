import type {
  DriverProfile,
  Ride,
  RideStop,
  ServiceType,
} from '@/types/domain';

import type {
  ApiBookingResponse,
  ApiBookingRouteResponse,
  ApiEmployeeResponse,
  ApiUserResponse,
} from '@/types/api-types';

import { resolveMediaUrl } from './mediaUrl';
import { ensureCoordinatesSync } from '@/utils/geocoding';
import {
  formatRouteAddress,
  resolveDropoffRoute,
  resolvePickupRoute,
  resolveRoutePhysicalAddress,
  resolveScheduledAt,
} from '@/utils/bookingRoutes';
import { normalizeBookingStatus } from '@/utils/bookingStatus';

// ────────────────────────────────────────────────────────────────────────
// Booking → Ride mapper (SYNC — no async geocoding)
// ────────────────────────────────────────────────────────────────────────

/**
 * Mapeia uma booking_route do Rails para um RideStop do app.
 * NÃO faz geocoding — usa coordenadas da API ou null coords.
 * O geocoding real é feito via hook useLazyGeocoding se necessário.
 */
const mapRouteToStop = (
  route: ApiBookingRouteResponse,
  fallbackIndex: number,
): RideStop => {
  const label = formatRouteAddress(route);
  const physicalAddress = resolveRoutePhysicalAddress(route);

  const lat = route.lat != null ? Number(route.lat) : NaN;
  const lon = route.lon != null ? Number(route.lon) : NaN;
  const coords = ensureCoordinatesSync(
    Number.isFinite(lat) && Number.isFinite(lon) ? { latitude: lat, longitude: lon } : null,
    physicalAddress || (route.address ?? undefined),
  );

  return {
    id: String(route.id),
    label,
    address: physicalAddress || (route.address ?? ''),
    coords,
    order: fallbackIndex,
    city: route.city ?? undefined,
    state: route.state ?? undefined,
    flightNumber: route.flight_number ?? undefined,
    flightCompany: route.flight_company ?? undefined,
    boardingTime: route.boarding_time ?? undefined,
    wayBackTime: route.way_back_time ?? undefined,
  };
};

const mapServiceType = (api: string | null): ServiceType => {
  switch (api) {
    case 'transfer_in':
    case 'point_to_point':
      return 'transfer_in';
    case 'transfer_out':
      return 'transfer_out';
    case 'city_tour':
    case 'tour':
      return 'city_tour';
    case 'by_the_hour':
    case 'per_hour':
      return 'by_the_hour';
    default:
      return 'transfer_in';
  }
};

const mapBookingStatus = (api: string | null | undefined): Ride['status'] =>
  normalizeBookingStatus(api);

const missingStop = (id: string, label: string): RideStop => ({
  id,
  label,
  address: '',
  coords: { latitude: 0, longitude: 0 },
  order: 0,
});

/**
 * Converte ApiBookingResponse (Rails) → Ride (mobile).
 * VERSÃO SÍNCRONA — sem geocoding. O geocoding é feito via hook em background.
 *
 * Os booking_routes são separados em pickup, dropoff e stops
 * com base no route_group.
 */
export const mapApiBookingToRide = (booking: ApiBookingResponse): Ride => {
  const routes = booking.booking_routes ?? [];

  const pickupRoute = resolvePickupRoute(routes);
  const dropoffRoute = resolveDropoffRoute(routes, pickupRoute);

  const pickup: RideStop = pickupRoute
    ? mapRouteToStop(pickupRoute, 0)
    : missingStop('pickup-missing', 'Embarque não definido');

  const dropoff = dropoffRoute ? mapRouteToStop(dropoffRoute, 1) : undefined;

  const pickupId = pickupRoute?.id;
  const dropoffId = dropoffRoute?.id;
  const stoppingRoutes = routes.filter(
    (route) =>
      route.route_group === 'stopping_point' &&
      route.id !== pickupId &&
      route.id !== dropoffId,
  );

  const stops =
    stoppingRoutes.length > 0
      ? stoppingRoutes.map((route, i) => mapRouteToStop(route, i + 1))
      : undefined;

  const passengerCount = booking.passengers ?? 1;
  const customerName = booking.customer?.name ?? 'Passageiro';
  const passengers = Array.from({ length: passengerCount }, (_, i) => ({
    id: `p-${booking.id}-${i}`,
    fullName: i === 0 ? customerName : `Passageiro ${i + 1}`,
    phone: i === 0 ? booking.customer?.phone_number ?? undefined : undefined,
  }));

  const scheduledAt = resolveScheduledAt(routes, booking.created_at);

  const vehicleModel = [booking.vehicle?.brand, booking.vehicle?.model ?? booking.vehicle?.nickname]
    .filter(Boolean)
    .join(' ')
    .trim() || undefined;

  const notes = [booking.observation, booking.special_orders]
    .filter(Boolean)
    .join('\n') || undefined;

  const bookingCode = booking.code?.trim() || `WTT-${booking.id}`;

  return {
    id: String(booking.id),
    bookingCode,
    serviceType: mapServiceType(booking.service_type),
    scheduledAt,
    passengers,
    passengerCount,
    bagsCount: booking.baggages ?? 0,
    pickup,
    dropoff,
    stops,
    notes,
    vehiclePlate: booking.vehicle?.license_plate ?? undefined,
    vehicleModel,
    status: mapBookingStatus(booking.status),
    customerId: booking.customer_id,
    employeeId: booking.employee_id,
    vehicleId: booking.vehicle_id,
    includeWayBack: booking.include_way_back ?? undefined,
    observation: booking.observation ?? undefined,
    externalReference: booking.external_reference ?? undefined,
    partner: booking.partner ?? undefined,
    bookingOrigin: booking.booking_origin ?? undefined,
    estimatedKilometers: booking.estimated_kilometers ?? undefined,
    estimatedHours: booking.estimated_hours ?? undefined,
  };
};

// ────────────────────────────────────────────────────────────────────────
// Employee → DriverProfile mapper
// ────────────────────────────────────────────────────────────────────────

export const mapApiEmployeeToDriverProfile = (
  employee: ApiEmployeeResponse,
  user?: ApiUserResponse | null,
): DriverProfile => {
  const avatarUrl = resolveMediaUrl(user?.profile_picture);

  return {
    id: String(employee.id),
    employeeId: employee.id,
    userId: employee.user_id ?? user?.id ?? 0,
    fullName: employee.full_name ?? 'Motorista',
    email: employee.email ?? user?.email ?? undefined,
    phoneNumber: employee.phone_number ?? undefined,
    licensePlate: undefined,
    licenseNumber: employee.driver_license_number ?? undefined,
    licenseCategory: employee.driver_license_category ?? undefined,
    avatarUrl,
    roleName: employee.employee_role?.name ?? undefined,
    roleColor: employee.employee_role?.color ?? undefined,
  };
};

export const mapApiUserToDriverProfile = (
  user: ApiUserResponse,
): DriverProfile => ({
  id: String(user.id),
  employeeId: 0,
  userId: user.id,
  fullName: user.email.split('@')[0] ?? 'Motorista',
  email: user.email,
  avatarUrl: resolveMediaUrl(user.profile_picture),
});
