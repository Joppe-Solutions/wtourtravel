import { useEffect, useRef, useState } from 'react';
import { AppState, AppStateStatus } from 'react-native';

import { flushQueue, peekQueue } from './syncQueue';

const DEFAULT_INTERVAL_MS = 20000;

export type SyncStatus = {
  pending: number;
  lastSyncAt: string | null;
  lastError: string | null;
  isRunning: boolean;
};

/**
 * Hook que mantém um worker leve drenando a fila de mutações pendentes.
 * - Roda a cada `intervalMs`.
 * - Roda também ao voltar ao foreground.
 * - Exposto via `SyncStatus` para a UI exibir indicador de "X corridas pendentes".
 */
export const useSyncWorker = (intervalMs: number = DEFAULT_INTERVAL_MS): SyncStatus => {
  const [status, setStatus] = useState<SyncStatus>({
    pending: peekQueue().length,
    lastSyncAt: null,
    lastError: null,
    isRunning: false,
  });
  const isRunningRef = useRef(false);

  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      if (isRunningRef.current) return;
      isRunningRef.current = true;
      setStatus((s) => ({ ...s, isRunning: true }));
      try {
        const { remaining } = await flushQueue();
        if (cancelled) return;
        setStatus({
          pending: remaining,
          lastSyncAt: new Date().toISOString(),
          lastError: null,
          isRunning: false,
        });
      } catch (err) {
        if (cancelled) return;
        setStatus((s) => ({
          ...s,
          lastError: err instanceof Error ? err.message : 'Falha no sync',
          isRunning: false,
        }));
      } finally {
        isRunningRef.current = false;
      }
    };

    const interval = setInterval(run, intervalMs);
    const subscription = AppState.addEventListener('change', (state: AppStateStatus) => {
      if (state === 'active') void run();
    });

    void run();

    return () => {
      cancelled = true;
      clearInterval(interval);
      subscription.remove();
    };
  }, [intervalMs]);

  return status;
};
