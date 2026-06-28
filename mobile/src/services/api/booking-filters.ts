import type { ApiBookingResponse } from '@/types/api-types';
import { mapApiBookingToRide } from '@/services/api/mappers';
import type { Ride } from '@/types/domain';
import {
  isPastBookingStatus,
  isUpcomingBookingStatus,
} from '@/utils/bookingStatus';

export { UPCOMING_BOOKING_STATUSES, PAST_BOOKING_STATUSES } from '@/utils/bookingStatus';

export const matchesDriverEmployee = (
  booking: ApiBookingResponse,
  driverEmployeeId: number,
): boolean => Number(booking.employee_id) === Number(driverEmployeeId);

export const isUpcomingBooking = (booking: ApiBookingResponse): boolean =>
  isUpcomingBookingStatus(booking.status);

export const isPastBooking = (booking: ApiBookingResponse): boolean =>
  isPastBookingStatus(booking.status);

const startOfToday = (): Date => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

/** Corridas com embarque hoje ou no futuro (como aba "Próximas" do admin). */
export const isRideScheduledFromToday = (ride: Ride): boolean => {
  const scheduled = new Date(ride.scheduledAt);
  if (Number.isNaN(scheduled.getTime())) return true;
  return scheduled >= startOfToday();
};

export const filterDriverUpcomingRides = (
  bookings: ApiBookingResponse[],
  driverEmployeeId: number,
): Ride[] => {
  const mapped = bookings
    .filter((booking) => matchesDriverEmployee(booking, driverEmployeeId))
    .filter(isUpcomingBooking)
    .map(mapApiBookingToRide)
    .filter(isRideScheduledFromToday);

  return mapped.sort(
    (a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime(),
  );
};

export const filterDriverPastRides = (
  bookings: ApiBookingResponse[],
  driverEmployeeId: number,
): Ride[] => {
  const mapped = bookings
    .filter((booking) => matchesDriverEmployee(booking, driverEmployeeId))
    .filter(isPastBooking)
    .map(mapApiBookingToRide);

  return mapped.sort(
    (a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime(),
  );
};

/** Todas as reservas do motorista (para filtros locais na tela de Atividades). */
export const filterDriverAllRides = (
  bookings: ApiBookingResponse[],
  driverEmployeeId: number,
): Ride[] => {
  return bookings
    .filter((booking) => matchesDriverEmployee(booking, driverEmployeeId))
    .map(mapApiBookingToRide)
    .sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime());
};
