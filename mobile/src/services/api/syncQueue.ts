import { appStorage } from '@/services/storage';
import { Evidence, LatLng, NoShowReport } from '@/types/domain';

import { HttpError } from './httpClient';
import { httpClient } from './httpClient';
import { rideLifecycleApi } from './endpoints';

const QUEUE_KEY = 'sync.queue.v1';
const DEAD_LETTER_KEY = 'sync.deadletter.v1';
const MAX_ATTEMPTS = 6;

export type SyncMutation =
  | { type: 'ride.start'; rideId: string; coords: LatLng }
  | { type: 'ride.arrive_pickup'; rideId: string; coords: LatLng }
  | { type: 'ride.confirm_boarding'; rideId: string; evidence: Evidence }
  | { type: 'ride.arrive_dropoff'; rideId: string; coords: LatLng }
  | { type: 'ride.complete'; rideId: string; evidence: Evidence }
  | { type: 'ride.finish_hourly'; rideId: string; coords: LatLng }
  | { type: 'ride.no_show'; rideId: string; report: NoShowReport }
  | { type: 'driver.location'; payload: import('./driver-location-service').DriverLocationPayload };

export type QueueEntry = {
  id: string;
  mutation: SyncMutation;
  attempts: number;
  enqueuedAt: string;
  lastError?: string;
};

const readQueue = (): QueueEntry[] => {
  const raw = appStorage.getString(QUEUE_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as QueueEntry[];
  } catch {
    return [];
  }
};

const writeQueue = (queue: QueueEntry[]) => {
  appStorage.set(QUEUE_KEY, JSON.stringify(queue));
};

const readDeadLetter = (): QueueEntry[] => {
  const raw = appStorage.getString(DEAD_LETTER_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as QueueEntry[];
  } catch {
    return [];
  }
};

const writeDeadLetter = (entries: QueueEntry[]) => {
  appStorage.set(DEAD_LETTER_KEY, JSON.stringify(entries.slice(-50)));
};

const moveToDeadLetter = (entry: QueueEntry) => {
  writeDeadLetter([...readDeadLetter(), { ...entry, lastError: entry.lastError || 'descartado' }]);
};

const genId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export const enqueueMutation = (mutation: SyncMutation): QueueEntry => {
  const entry: QueueEntry = {
    id: genId(),
    mutation,
    attempts: 0,
    enqueuedAt: new Date().toISOString(),
  };
  const queue = readQueue();
  queue.push(entry);
  writeQueue(queue);
  return entry;
};

/**
 * Dispatch da mutação para a API Rails.
 * Os handlers retornam Promise<ApiBookingResponse> mas ignoramos
 * o resultado — o importante é que a requisição não falhe.
 */
const dispatchMutation = async (mutation: SyncMutation): Promise<void> => {
  switch (mutation.type) {
    case 'ride.start':
      await rideLifecycleApi.startRide(mutation.rideId, mutation.coords);
      return;
    case 'ride.arrive_pickup':
      await rideLifecycleApi.arrivePickup(mutation.rideId, mutation.coords);
      return;
    case 'ride.confirm_boarding':
      await rideLifecycleApi.confirmBoarding(
        mutation.rideId,
        mutation.evidence.coords,
        mutation.evidence,
      );
      return;
    case 'ride.arrive_dropoff':
      await rideLifecycleApi.arriveDropoff(mutation.rideId, mutation.coords);
      return;
    case 'ride.complete':
      await rideLifecycleApi.complete(
        mutation.rideId,
        mutation.evidence.coords,
        mutation.evidence,
      );
      return;
    case 'ride.finish_hourly':
      await rideLifecycleApi.finishHourly(mutation.rideId, mutation.coords);
      return;
    case 'ride.no_show':
      await rideLifecycleApi.reportNoShow(mutation.rideId, mutation.report);
      return;
    case 'driver.location':
      await httpClient.post('/v1/driver/location', mutation.payload, { authMode: 'driver' });
      return;
  }
};

const isRetriable = (err: unknown): boolean => {
  if (err instanceof HttpError) {
    // 4xx (exceto 408/429) consideramos permanente.
    if (err.status >= 400 && err.status < 500) {
      return err.status === 408 || err.status === 429;
    }
    return true;
  }
  // Falhas de rede genéricas → retry.
  return true;
};

/**
 * Processa a fila em ordem (FIFO). Mantém entradas que falharem temporariamente
 * (com backoff exponencial controlado pelo `attempts`). Descarta entradas que
 * excederem `MAX_ATTEMPTS` e registra `lastError`.
 *
 * Retorna `{ flushed, remaining }` para telemetria.
 */
export const flushQueue = async (): Promise<{ flushed: number; remaining: number }> => {
  let queue = readQueue();
  let flushed = 0;

  while (queue.length > 0) {
    const [head, ...rest] = queue;
    if (!head) break;

    try {
      // eslint-disable-next-line no-await-in-loop
      await dispatchMutation(head.mutation);
      queue = rest;
      writeQueue(queue);
      flushed += 1;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro desconhecido';
      const updated: QueueEntry = {
        ...head,
        attempts: head.attempts + 1,
        lastError: message,
      };

      if (!isRetriable(err) || updated.attempts >= MAX_ATTEMPTS) {
        moveToDeadLetter(updated);
        queue = rest;
        writeQueue(queue);
        continue;
      }

      // Mantém na fila e interrompe; o próximo flush tentará de novo.
      queue = [updated, ...rest];
      writeQueue(queue);
      break;
    }
  }

  return { flushed, remaining: queue.length };
};

export const peekQueue = (): QueueEntry[] => readQueue();
export const peekDeadLetter = (): QueueEntry[] => readDeadLetter();
export const clearQueue = (): void => writeQueue([]);
export const clearDeadLetter = (): void => writeDeadLetter([]);
