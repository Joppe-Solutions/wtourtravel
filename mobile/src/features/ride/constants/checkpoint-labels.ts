import type { RideStateName } from '@/types/domain';

/** Labels alinhados com o admin (`driver-checkpoint-mapper.ts`), adaptados para o motorista. */
export const RIDE_STEP_LABELS: Record<RideStateName, string> = {
  idle: 'Pronta para iniciar',
  going_to_pickup: 'Indo ao embarque',
  arrived_pickup: 'Chegada no embarque',
  evidence_pickup: 'Registrar fotos (embarque)',
  passenger_onboard: 'Passageiro embarcado',
  arrived_dropoff: 'Chegada no desembarque',
  evidence_dropoff: 'Registrar fotos (desembarque)',
  completed: 'Corrida finalizada',
  no_show_review: 'No-Show em análise',
};

export const HOURLY_COMPLETED_LABEL = 'Disposição finalizada';
