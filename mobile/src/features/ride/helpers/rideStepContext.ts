import type { Ride, RideStateName, RideStop } from '@/types/domain';
import { formatTime } from '@/utils/format';

export type RideStepContext = {
  eyebrow: string;
  headline: string;
  address: string;
  details: string[];
};

function formatCity(stop: RideStop): string | undefined {
  const city = [stop.city, stop.state].filter(Boolean).join(' — ');
  return city || undefined;
}

function stopAddress(stop: RideStop): string {
  const line = stop.address?.trim() || stop.label?.trim();
  if (!line) return 'Endereço não informado';
  const city = formatCity(stop);
  if (city && !line.toLowerCase().includes(city.toLowerCase())) {
    return `${line}\n${city}`;
  }
  return line;
}

function stopDetails(stop: RideStop): string[] {
  const details: string[] = [];
  const flight = [stop.flightCompany, stop.flightNumber].filter(Boolean).join(' ');
  if (flight) details.push(`Voo ${flight}`);
  if (stop.boardingTime) {
    try {
      details.push(`Embarque ${formatTime(stop.boardingTime)}`);
    } catch {
      // ignora data inválida
    }
  }
  return details;
}

function contextForStop(
  stop: RideStop,
  eyebrow: string,
  headline: string,
): RideStepContext {
  return {
    eyebrow,
    headline,
    address: stopAddress(stop),
    details: stopDetails(stop),
  };
}

function resolveIntermediateStop(ride: Ride, stepId: string): RideStop | null {
  const match = stepId.match(/^intermediate_(\d+)$/);
  if (!match || !ride.stops?.length) return null;
  const index = Number(match[1]) - 1;
  return ride.stops.find((s) => s.order === index) ?? ride.stops[index] ?? null;
}

/**
 * Informações em destaque para a etapa atual da corrida.
 */
export function getRideStepContext(
  ride: Ride,
  state: RideStateName,
  currentStepId: string,
): RideStepContext {
  const intermediate = resolveIntermediateStop(ride, currentStepId);
  if (intermediate) {
    return contextForStop(intermediate, 'Parada intermediária', intermediate.label || `Parada ${currentStepId.split('_')[1]}`);
  }

  const isHourly = ride.serviceType === 'by_the_hour';

  switch (state) {
    case 'idle':
    case 'going_to_pickup':
      return contextForStop(ride.pickup, 'Próximo destino', 'Embarque');

    case 'arrived_pickup':
      return contextForStop(ride.pickup, 'Você está em', 'Local de embarque');

    case 'evidence_pickup':
      return contextForStop(ride.pickup, 'Registrar evidências', 'Embarque');

    case 'passenger_onboard':
      if (isHourly) {
        return {
          eyebrow: 'Em atendimento',
          headline: 'À disposição',
          address: stopAddress(ride.pickup),
          details: ride.observation?.trim() ? [ride.observation.trim()] : [],
        };
      }
      if (ride.dropoff) {
        return contextForStop(ride.dropoff, 'Próximo destino', 'Desembarque');
      }
      return contextForStop(ride.pickup, 'Em rota', 'Destino');

    case 'arrived_dropoff':
      return contextForStop(ride.dropoff ?? ride.pickup, 'Você está em', 'Local de desembarque');

    case 'evidence_dropoff':
      return contextForStop(ride.dropoff ?? ride.pickup, 'Registrar evidências', 'Desembarque');

    case 'completed':
      return {
        eyebrow: 'Corrida',
        headline: isHourly ? 'Disposição finalizada' : 'Viagem concluída',
        address: ride.dropoff ? stopAddress(ride.dropoff) : stopAddress(ride.pickup),
        details: [],
      };

    case 'no_show_review':
      return contextForStop(ride.pickup, 'No-Show', 'Embarque previsto');

    default:
      return contextForStop(ride.pickup, 'Etapa atual', 'Embarque');
  }
}
