import type { Ride } from '@/types/domain';
import { normalizeBookingStatus, UPCOMING_BOOKING_STATUSES, PAST_BOOKING_STATUSES } from '@/utils/bookingStatus';

export type ActivityPeriod = 'today' | '7d' | '30d' | 'all';
export type ActivityStatusFilter = 'all' | 'completed' | 'canceled' | 'scheduled';

const startOfDay = (date: Date): Date => {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
};

const endOfDay = (date: Date): Date => {
  const copy = new Date(date);
  copy.setHours(23, 59, 59, 999);
  return copy;
};

const periodStart = (period: ActivityPeriod): Date | null => {
  if (period === 'all') return null;

  const today = startOfDay(new Date());

  if (period === 'today') return today;

  const days = period === '7d' ? 7 : 30;
  const start = new Date(today);
  start.setDate(start.getDate() - (days - 1));
  return start;
};

const matchesStatusFilter = (ride: Ride, status: ActivityStatusFilter): boolean => {
  const rideStatus = normalizeBookingStatus(ride.status);

  switch (status) {
    case 'all':
      return true;
    case 'completed':
      return PAST_BOOKING_STATUSES.has(rideStatus) && rideStatus !== 'canceled' && rideStatus !== 'cancelled' && rideStatus !== 'no_show';
    case 'canceled':
      return rideStatus === 'canceled' || rideStatus === 'cancelled' || rideStatus === 'no_show';
    case 'scheduled':
      return UPCOMING_BOOKING_STATUSES.has(rideStatus);
    default:
      return true;
  }
};

export const filterRidesForActivities = (
  rides: Ride[],
  period: ActivityPeriod,
  status: ActivityStatusFilter,
): Ride[] => {
  const start = periodStart(period);
  const end = period === 'today' ? endOfDay(new Date()) : null;

  return rides
    .filter((ride) => {
      const scheduled = new Date(ride.scheduledAt);
      if (Number.isNaN(scheduled.getTime())) return false;

      if (start && scheduled < start) return false;
      if (end && scheduled > end) return false;

      return matchesStatusFilter(ride, status);
    })
    .sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime());
};

export const activityPeriodLabels: Record<ActivityPeriod, string> = {
  today: 'Hoje',
  '7d': '7 dias',
  '30d': '30 dias',
  all: 'Tudo',
};

export const activityStatusLabels: Record<ActivityStatusFilter, string> = {
  all: 'Todos',
  scheduled: 'Agendadas',
  completed: 'Finalizadas',
  canceled: 'Canceladas',
};
