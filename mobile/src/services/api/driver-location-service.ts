import { httpClient } from './httpClient';
import { enqueueMutation } from './syncQueue';

const driverOpts = { authMode: 'driver' as const };

export type DriverLocationPayload = {
  lat: number;
  lon: number;
  accuracy?: number;
  heading?: number | null;
  speed?: number | null;
  reservaId?: number;
};

export const driverLocationApi = {
  send: async (payload: DriverLocationPayload): Promise<void> => {
    try {
      await httpClient.post('/v1/driver/location', payload, driverOpts);
    } catch {
      enqueueMutation({ type: 'driver.location', payload });
    }
  },
};
