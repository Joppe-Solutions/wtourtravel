import type { BookingStatus } from '@/types/domain';

/** Status legados renomeados na API Rails (2026-06). */
const LEGACY_STATUS_MAP: Record<string, BookingStatus> = {
  registered: 'requested',
  confirmed: 'scheduled',
  completed: 'finished',
};

/** Normaliza status da API para o domínio do app (inclui aliases legados). */
export function normalizeBookingStatus(
  value: string | null | undefined,
  fallback: BookingStatus = 'requested',
): BookingStatus {
  const status = (value ?? '').trim().toLowerCase();
  if (!status) return fallback;

  const legacy = LEGACY_STATUS_MAP[status];
  if (legacy) return legacy;

  const known: BookingStatus[] = [
    'draft',
    'requested',
    'scheduled',
    'in_progress',
    'finished',
    'achived',
    'canceled',
    'cancelled',
    'no_show',
    'pending',
    // legado no domínio — mantido para dados antigos em cache
    'registered',
    'confirmed',
    'completed',
  ];

  if (known.includes(status as BookingStatus)) {
    return status as BookingStatus;
  }

  return fallback;
}

/** Reservas ativas / próximas (Home e filtros de agenda). */
export const UPCOMING_BOOKING_STATUSES = new Set<BookingStatus>([
  'draft',
  'requested',
  'scheduled',
  'in_progress',
  'pending',
  // legado
  'registered',
  'confirmed',
]);

/** Reservas encerradas (histórico). */
export const PAST_BOOKING_STATUSES = new Set<BookingStatus>([
  'finished',
  'achived',
  'completed',
  'canceled',
  'cancelled',
  'no_show',
]);

export const isUpcomingBookingStatus = (value: string | null | undefined): boolean =>
  UPCOMING_BOOKING_STATUSES.has(normalizeBookingStatus(value));

export const isPastBookingStatus = (value: string | null | undefined): boolean =>
  PAST_BOOKING_STATUSES.has(normalizeBookingStatus(value));

export const isActiveRideStatus = (status: BookingStatus | null | undefined): boolean => {
  const normalized = normalizeBookingStatus(status ?? undefined);
  return UPCOMING_BOOKING_STATUSES.has(normalized);
};
