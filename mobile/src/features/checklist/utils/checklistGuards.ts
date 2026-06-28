import type { PendingChecklist } from '@/types/checklist';

export function isMandatoryChecklist(item: PendingChecklist): boolean {
  const template = item.template as (PendingChecklist['template'] & { mandatory?: boolean }) | undefined;
  return Boolean(template?.mandatory ?? (item as PendingChecklist & { mandatory?: boolean }).mandatory);
}

export function findMandatoryJourneyStart(pending: PendingChecklist[]): PendingChecklist | undefined {
  return pending.find(
    (item) =>
      item.reason === 'journey_start'
      && isMandatoryChecklist(item),
  );
}

export function findMandatoryJourneyEnd(pending: PendingChecklist[]): PendingChecklist | undefined {
  return pending.find(
    (item) =>
      item.reason === 'journey_end'
      && isMandatoryChecklist(item),
  );
}

export function findBlockingBeforeRide(
  pending: PendingChecklist[],
  rideId: string,
  vehicleId?: number,
): PendingChecklist | undefined {
  const bookingId = Number(rideId);
  return pending.find((item) => {
    if (item.reason !== 'before_booking') return false;
    if (!isMandatoryChecklist(item)) return false;
    if (item.bookingId != null && item.bookingId !== bookingId) return false;
    if (vehicleId != null && item.vehicleId !== vehicleId) return false;
    return true;
  });
}

export function buildChecklistBlockMessage(item: PendingChecklist): string {
  const label = item.title || 'checklist obrigatório';
  if (item.reason === 'journey_start') {
    return `Preencha "${label}" para iniciar sua jornada de hoje.`;
  }
  if (item.reason === 'before_booking') {
    return `Preencha "${label}" antes de iniciar esta corrida.`;
  }
  return `Preencha "${label}" para continuar.`;
}
