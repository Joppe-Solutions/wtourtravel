import type { BookingStatus, ServiceType } from '@/types/domain';

export const bookingStatusLabels: Record<BookingStatus, string> = {
  draft: 'Rascunho',
  requested: 'Solicitada',
  scheduled: 'Agendada',
  finished: 'Finalizada',
  registered: 'Registrada',
  confirmed: 'Confirmada',
  in_progress: 'Em andamento',
  achived: 'Finalizada',
  canceled: 'Cancelada',
  cancelled: 'Cancelada',
  completed: 'Finalizada',
  pending: 'Pendente',
  no_show: 'No-show',
};

export const serviceTypeLabels: Record<ServiceType, string> = {
  transfer_in: 'Transfer in (chegada)',
  transfer_out: 'Transfer out (saída)',
  city_tour: 'City tour',
  by_the_hour: 'À disposição',
  point_to_point: 'Transfer in (chegada)',
};

export const labelForBookingStatus = (status?: BookingStatus | null): string => {
  if (!status) return 'Agendada';
  return bookingStatusLabels[status] ?? status;
};

export const labelForServiceType = (serviceType?: ServiceType | null): string => {
  if (!serviceType) return 'Corrida';
  return serviceTypeLabels[serviceType] ?? serviceType;
};

const bookingOriginLabels: Record<string, string> = {
  website: 'Site',
  phone: 'Telefone',
  whatsapp: 'WhatsApp',
  email: 'E-mail',
  partner: 'Parceiro',
  other: 'Outro',
};

export const labelForBookingOrigin = (origin?: string | null): string => {
  if (!origin?.trim()) return '—';
  return bookingOriginLabels[origin] ?? origin;
};
