import type { RideStateName } from '@/types/domain';

import type { ApiDriverCheckpoint, ApiDriverCheckpointDescription } from './driver-checkpoint-api';
import { findPendingCheckpoint, isRouteFinished } from './driver-checkpoint-api';

const DESCRIPTION_TO_RIDE_STATE: Partial<Record<ApiDriverCheckpointDescription, RideStateName>> = {
  going_to_pickup_place: 'going_to_pickup',
  arived_on_boarding_area: 'arrived_pickup',
  passenger_in_the_car: 'passenger_onboard',
  going_to_intermediate_place: 'passenger_onboard',
  going_to_dropoff_place: 'passenger_onboard',
  arived_on_dropoff_area: 'arrived_dropoff',
  got_out_of_the_car: 'evidence_dropoff',
  finish: 'completed',
};

export const mapCheckpointDescriptionToRideState = (
  description: string,
): RideStateName | null => {
  return DESCRIPTION_TO_RIDE_STATE[description as ApiDriverCheckpointDescription] ?? null;
};

/**
 * Deriva o estado local da corrida a partir dos checkpoints da API.
 * Usado ao reabrir a tela ou retomar uma viagem em andamento.
 */
export const deriveRideStateFromCheckpoints = (
  checkpoints: ApiDriverCheckpoint[],
): RideStateName => {
  if (!checkpoints.length) return 'idle';
  if (isRouteFinished(checkpoints)) return 'completed';

  const pending = findPendingCheckpoint(checkpoints);
  if (!pending) {
    const last = [...checkpoints].sort((a, b) => a.position - b.position).at(-1);
    if (last?.description === 'finish') return 'completed';
    return 'idle';
  }

  const mapped = mapCheckpointDescriptionToRideState(pending.description);
  if (!mapped) return 'going_to_pickup';

  if (
    pending.description === 'arived_on_boarding_area' &&
    (!pending.evidence || pending.evidence.length === 0)
  ) {
    return 'evidence_pickup';
  }

  if (
    pending.description === 'arived_on_dropoff_area' &&
    (!pending.evidence || pending.evidence.length === 0)
  ) {
    return 'evidence_dropoff';
  }

  if (
    pending.description === 'got_out_of_the_car' &&
    (!pending.evidence || pending.evidence.length === 0)
  ) {
    return 'evidence_dropoff';
  }

  return mapped;
};

export const buildTimelineFromCheckpoints = (
  checkpoints: ApiDriverCheckpoint[],
): Array<{ state: RideStateName; at: string; description: string }> => {
  const events: Array<{ state: RideStateName; at: string; description: string }> = [];

  const sorted = [...checkpoints].sort((a, b) => a.position - b.position);
  for (const checkpoint of sorted) {
    const state = mapCheckpointDescriptionToRideState(checkpoint.description);
    if (!state) continue;

    if (checkpoint.started_at) {
      events.push({
        state,
        at: checkpoint.started_at,
        description: checkpoint.description,
      });
    }
    if (checkpoint.finished_at) {
      events.push({
        state: checkpoint.description === 'finish' ? 'completed' : state,
        at: checkpoint.finished_at,
        description: checkpoint.description,
      });
    }
  }

  return events;
};
