import { httpClient } from './httpClient';
import type { DriverAvailabilityEntry, DriverShiftOption } from '@/types/availability';

const driverOpts = { authMode: 'driver' as const };

export const availabilityApi = {
  listShifts: async (): Promise<DriverShiftOption[]> =>
    httpClient.get<DriverShiftOption[]>('/v1/driver/availability/shifts', driverOpts),

  list: async (from: string, to: string): Promise<DriverAvailabilityEntry[]> =>
    httpClient.get<DriverAvailabilityEntry[]>(
      `/v1/driver/availability?from=${from}&to=${to}`,
      driverOpts,
    ),

  save: async (payload: {
    data: string;
    turno: string;
    observacao?: string;
  }): Promise<DriverAvailabilityEntry> =>
    httpClient.put<DriverAvailabilityEntry>('/v1/driver/availability', payload, driverOpts),

  remove: async (data: string): Promise<void> =>
    httpClient.delete(`/v1/driver/availability/${data}`, driverOpts),
};
