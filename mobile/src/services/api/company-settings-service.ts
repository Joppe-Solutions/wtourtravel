import { httpClient } from './httpClient';
import type { ApiCompanySettingsResponse } from '@/types/company-settings';

export const companySettingsApi = {
  get: async (): Promise<ApiCompanySettingsResponse> =>
    httpClient.get<ApiCompanySettingsResponse>('/v1/settings', { skipAuth: true, timeoutMs: 10_000 }),
};
