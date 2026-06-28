import {
  buildVehicleChecklistFormData,
  buildVehicleChecklistPatchBody,
  mapApiChecklistTemplate,
  mapApiPendingChecklist,
  mapApiVehicleChecklist,
  parsePendingList,
} from './checklist-api';
import { enrichDriverPendingChecklists } from './checklist-pending-enrichment';
import { httpClient } from './httpClient';
import type { ApiChecklistTemplate, ApiVehicleChecklist } from '@/types/api-checklist';
import type { DriverProfile } from '@/types/domain';
import type { ChecklistItemDraft, ChecklistTemplate, PendingChecklist, VehicleChecklist } from '@/types/checklist';

const driverOpts = { authMode: 'driver' as const };

export const checklistApi = {
  /** GET /v1/driver/checklists/pending + enriquecimento local (templates, reservas, veículos) */
  listPending: async (driver: DriverProfile | null): Promise<PendingChecklist[]> => {
    const response = await httpClient.get<unknown>('/v1/driver/checklists/pending', driverOpts);
    const apiPending = parsePendingList(response)
      .map((item, index) => mapApiPendingChecklist(item, index))
      .filter((item) => item.checklistTemplateId > 0 && item.vehicleId > 0);

    if (!driver?.employeeId) return apiPending;

    try {
      return await enrichDriverPendingChecklists(driver, apiPending);
    } catch {
      return apiPending;
    }
  },

  /** GET /v1/driver/checklist_templates/:id */
  getTemplate: async (id: number): Promise<ChecklistTemplate> => {
    try {
      const response = await httpClient.get<ApiChecklistTemplate>(
        `/v1/driver/checklist_templates/${id}`,
        driverOpts,
      );
      return mapApiChecklistTemplate(response);
    } catch {
      const response = await httpClient.get<ApiChecklistTemplate>(
        `/v1/checklist_templates/${id}`,
        driverOpts,
      );
      return mapApiChecklistTemplate(response);
    }
  },

  /** GET /v1/driver/vehicle_checklists/:id */
  show: async (id: number): Promise<VehicleChecklist> => {
    const response = await httpClient.get<ApiVehicleChecklist>(
      `/v1/driver/vehicle_checklists/${id}`,
      driverOpts,
    );
    return mapApiVehicleChecklist(response);
  },

  /** POST /v1/driver/vehicle_checklists (multipart) */
  create: async (formData: FormData): Promise<VehicleChecklist> => {
    const response = await httpClient.post<ApiVehicleChecklist>(
      '/v1/driver/vehicle_checklists',
      formData,
      driverOpts,
    );
    return mapApiVehicleChecklist(response);
  },

  /** PATCH /v1/driver/vehicle_checklists/:id (JSON ou multipart com fotos) */
  update: async (
    id: number,
    body: Record<string, unknown> | FormData,
  ): Promise<VehicleChecklist> => {
    const response = await httpClient.patch<ApiVehicleChecklist>(
      `/v1/driver/vehicle_checklists/${id}`,
      body,
      driverOpts,
    );
    return mapApiVehicleChecklist(response);
  },
};

export type SubmitChecklistInput = {
  checklistTemplateId: number;
  vehicleId: number;
  bookingId?: number;
  vehicleChecklistId?: number;
  driverLat: number;
  driverLon: number;
  complete: boolean;
  observations?: string;
  drafts: ChecklistItemDraft[];
};

export const submitVehicleChecklist = async (input: SubmitChecklistInput): Promise<VehicleChecklist> => {
  const hasPhotos = input.drafts.some((draft) => draft.photoUris.length > 0);

  if (input.vehicleChecklistId && !hasPhotos) {
    const body = buildVehicleChecklistPatchBody({
      driverLat: input.driverLat,
      driverLon: input.driverLon,
      complete: input.complete,
      observations: input.observations,
      drafts: input.drafts,
    });
    return checklistApi.update(input.vehicleChecklistId, body);
  }

  const formData = buildVehicleChecklistFormData({
    checklistTemplateId: input.checklistTemplateId,
    vehicleId: input.vehicleId,
    bookingId: input.bookingId,
    driverLat: input.driverLat,
    driverLon: input.driverLon,
    complete: input.complete,
    observations: input.observations,
    drafts: input.drafts,
  });

  if (input.vehicleChecklistId) {
    return checklistApi.update(input.vehicleChecklistId, formData);
  }

  return checklistApi.create(formData);
};
