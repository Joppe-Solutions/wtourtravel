import type { LatLng } from '@/types/domain';

import { httpClient } from './httpClient';

const driverOpts = { authMode: 'driver' as const };

export type ApiDriverCheckpointDescription =
  | 'going_to_pickup_place'
  | 'arived_on_boarding_area'
  | 'passenger_in_the_car'
  | 'going_to_intermediate_place'
  | 'going_to_dropoff_place'
  | 'arived_on_dropoff_area'
  | 'got_out_of_the_car'
  | 'finish';

export type ApiDriverCheckpointEvidence = {
  url?: string | null;
  token?: string | null;
  attached?: boolean;
};

export type ApiDriverCheckpoint = {
  id: number;
  booking_id: number;
  booking_route_id: number;
  description: ApiDriverCheckpointDescription | string;
  position: number;
  started: boolean;
  started_at: string | null;
  started_lat: string | null;
  started_lon: string | null;
  evidence: ApiDriverCheckpointEvidence[];
  finished: boolean;
  finished_at: string | null;
  finished_lat: string | null;
  finished_lon: string | null;
  created_at: string;
  updated_at: string;
};

export type AdvanceCheckpointResponse = {
  finished_checkpoint: ApiDriverCheckpoint;
  started_checkpoint: ApiDriverCheckpoint | null;
};

export const CHECKPOINTS_REQUIRING_EVIDENCE_ON_START: ApiDriverCheckpointDescription[] = [
  'arived_on_boarding_area',
  'arived_on_dropoff_area',
];

export type AdvanceCheckpointInput = {
  finishedLat: number;
  finishedLon: number;
  finishedAt?: string;
  startedLat?: number;
  startedLon?: number;
  startedAt?: string;
  evidenceUris?: string[];
};

const appendCoords = (
  formData: FormData,
  prefix: 'started' | 'finished',
  lat: number,
  lon: number,
  at?: string,
) => {
  formData.append(`${prefix}_lat`, String(lat));
  formData.append(`${prefix}_lon`, String(lon));
  if (at) formData.append(`${prefix}_at`, at);
};

export const buildAdvanceCheckpointFormData = (input: AdvanceCheckpointInput): FormData => {
  const formData = new FormData();
  appendCoords(formData, 'finished', input.finishedLat, input.finishedLon, input.finishedAt);

  if (input.startedLat != null && input.startedLon != null) {
    appendCoords(formData, 'started', input.startedLat, input.startedLon, input.startedAt);
  }

  input.evidenceUris?.forEach((uri, index) => {
    formData.append('evidence[]', {
      uri,
      name: `checkpoint-evidence-${index}.jpg`,
      type: 'image/jpeg',
    } as unknown as Blob);
  });

  return formData;
};

export const buildStartCheckpointFormData = (coords: LatLng, startedAt?: string): FormData => {
  const formData = new FormData();
  appendCoords(formData, 'started', coords.latitude, coords.longitude, startedAt);
  return formData;
};

export const driverCheckpointApi = {
  list: (bookingId: number) =>
    httpClient.get<ApiDriverCheckpoint[]>(
      `/v1/driver/bookings/${bookingId}/checkpoints`,
      driverOpts,
    ),

  start: (bookingId: number, coords: LatLng, startedAt?: string) =>
    httpClient.post<ApiDriverCheckpoint>(
      `/v1/driver/bookings/${bookingId}/checkpoints/start`,
      buildStartCheckpointFormData(coords, startedAt),
      driverOpts,
    ),

  advance: (bookingId: number, input: AdvanceCheckpointInput) =>
    httpClient.post<AdvanceCheckpointResponse>(
      `/v1/driver/bookings/${bookingId}/checkpoints/advance`,
      buildAdvanceCheckpointFormData(input),
      driverOpts,
    ),
};

export const findPendingCheckpoint = (
  checkpoints: ApiDriverCheckpoint[],
): ApiDriverCheckpoint | null => {
  const sorted = [...checkpoints].sort((a, b) => a.position - b.position);
  return sorted.find((checkpoint) => checkpoint.started && !checkpoint.finished) ?? null;
};

export const isRouteFinished = (checkpoints: ApiDriverCheckpoint[]): boolean =>
  checkpoints.some((checkpoint) => checkpoint.description === 'finish' && checkpoint.finished);

const toAdvanceInput = (coords: LatLng, evidenceUris?: string[]): AdvanceCheckpointInput => ({
  finishedLat: coords.latitude,
  finishedLon: coords.longitude,
  evidenceUris,
});

/** Avança etapas até não haver próximo checkpoint (ex.: finalização da corrida). */
export const advanceUntilRouteComplete = async (
  bookingId: number,
  coords: LatLng,
  options?: { initialEvidenceUris?: string[]; maxSteps?: number },
): Promise<void> => {
  const maxSteps = options?.maxSteps ?? 10;
  let evidenceUris = options?.initialEvidenceUris;

  for (let step = 0; step < maxSteps; step += 1) {
    const response = await driverCheckpointApi.advance(
      bookingId,
      toAdvanceInput(coords, evidenceUris),
    );
    evidenceUris = undefined;

    if (!response.started_checkpoint) return;
    if (response.finished_checkpoint.description === 'finish') return;
  }
};
