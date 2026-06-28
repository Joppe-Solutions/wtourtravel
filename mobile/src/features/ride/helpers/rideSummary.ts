import { HOURLY_COMPLETED_LABEL, RIDE_STEP_LABELS } from '@/features/ride/constants/checkpoint-labels';
import type { Evidence, NoShowReport, Ride, RideEvent, RideStateName } from '@/types/domain';
import { formatDateTime, formatTime } from '@/utils/format';

export type RideOutcome = 'completed' | 'no_show_review';

export type RideSummaryRow = {
  label: string;
  value: string;
};

export type RideSummary = {
  outcome: RideOutcome;
  title: string;
  subtitle: string;
  statusLabel: string;
  rows: RideSummaryRow[];
};

const NO_SHOW_LABELS: Record<string, string> = {
  flight_delayed: 'Voo atrasado',
  customer_no_show: 'Cliente não apareceu',
  wrong_address: 'Endereço incorreto',
  duplicated_booking: 'Reserva duplicada',
  other: 'Outro motivo',
};

function formatDuration(startIso?: string, endIso?: string): string | undefined {
  if (!startIso || !endIso) return undefined;
  const minutes = Math.max(1, Math.round((new Date(endIso).getTime() - new Date(startIso).getTime()) / 60000));
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest > 0 ? `${hours}h ${rest}min` : `${hours}h`;
}

function findEvent(timeline: RideEvent[], state: RideStateName): RideEvent | undefined {
  return timeline.find((event) => event.state === state);
}

function lastEvent(timeline: RideEvent[]): RideEvent | undefined {
  return timeline[timeline.length - 1];
}

export function buildRideSummary(
  ride: Ride,
  timeline: RideEvent[],
  _evidences: Evidence[],
  noShow: NoShowReport | null,
  outcome: RideOutcome,
): RideSummary {
  const started = findEvent(timeline, 'going_to_pickup') ?? findEvent(timeline, 'idle');
  const finished = lastEvent(timeline);
  const duration = formatDuration(started?.at, finished?.at);

  const rows: RideSummaryRow[] = [];

  if (outcome === 'completed') {
    if (started?.at) {
      rows.push({ label: 'Início', value: formatDateTime(started.at) });
    }
    if (finished?.at) {
      rows.push({ label: 'Conclusão', value: formatDateTime(finished.at) });
    }
    if (duration) {
      rows.push({ label: 'Duração', value: duration });
    }
    if (ride.scheduledAt) {
      rows.push({ label: 'Horário previsto', value: formatTime(ride.scheduledAt) });
    }
  }

  if (outcome === 'no_show_review' && noShow) {
    rows.push({
      label: 'Motivo',
      value: NO_SHOW_LABELS[noShow.reason] ?? noShow.reason,
    });
    if (noShow.notes?.trim()) {
      rows.push({ label: 'Observações', value: noShow.notes.trim() });
    }
    rows.push({ label: 'Registrado em', value: formatDateTime(noShow.reportedAt) });
  }

  const isHourly = ride.serviceType === 'by_the_hour';

  if (outcome === 'completed') {
    return {
      outcome,
      title: isHourly ? 'Disposição finalizada!' : 'Corrida concluída!',
      subtitle: 'Ótimo trabalho. Os dados foram enviados para a central.',
      statusLabel: isHourly ? HOURLY_COMPLETED_LABEL : RIDE_STEP_LABELS.completed,
      rows,
    };
  }

  return {
    outcome,
    title: 'No-Show registrado',
    subtitle: 'A ocorrência foi enviada e está em análise pela central.',
    statusLabel: RIDE_STEP_LABELS.no_show_review,
    rows,
  };
}
