import { resolveMediaUrl } from './mediaUrl';
import type {
  ApiChecklistTemplate,
  ApiChecklistTemplateItem,
  ApiChecklistTemplateSnapshotItem,
  ApiPendingChecklist,
  ApiVehicleChecklist,
} from '@/types/api-checklist';
import type {
  ChecklistItemDraft,
  ChecklistItemType,
  ChecklistTemplate,
  ChecklistTemplateItem,
  PendingChecklist,
  VehicleChecklist,
  VehicleChecklistResponse,
} from '@/types/checklist';

export const normalizeChecklistItemType = (raw?: string | null): ChecklistItemType => {
  const value = (raw ?? '').toLowerCase();
  if (value === 'ok_nok' || value === 'boolean') return 'ok_nok';
  if (value === 'numeric' || value === 'number' || value.includes('mileage') || value.includes('fuel')) {
    return 'numeric';
  }
  if (value === 'text' || value.includes('note')) return 'text';
  if (value === 'photo') return 'photo';
  if (value === 'date') return 'date';
  return 'ok_nok';
};

const mapTemplateItemFromApi = (item: ApiChecklistTemplateItem, index: number): ChecklistTemplateItem => ({
  id: item.id,
  label: item.label ?? item.name ?? `Item ${index + 1}`,
  description: item.description,
  position: item.position ?? item.order ?? index,
  itemType: normalizeChecklistItemType(item.item_type ?? item.input_type),
  requiresPhotoOnFail: Boolean(
    item.requires_photo_on_fail ?? item.requires_photo_on_nok ?? item.photo_required_when_fail,
  ),
  requiresDescription: item.requires_description !== false,
});

const mapTemplateItemFromSnapshot = (item: ApiChecklistTemplateSnapshotItem): ChecklistTemplateItem => ({
  id: item.id,
  label: item.label,
  position: item.position,
  itemType: normalizeChecklistItemType(item.item_type),
  requiresPhotoOnFail: Boolean(item.requires_photo_on_nok ?? item.requires_photo_on_fail),
  requiresDescription: item.requires_description !== false,
});

export const mapApiChecklistTemplate = (api: ApiChecklistTemplate): ChecklistTemplate => {
  const rawItems = api.checklist_template_items ?? api.items ?? [];
  const items = rawItems
    .map((item, index) => mapTemplateItemFromApi(item, index))
    .sort((a, b) => a.position - b.position);

  return {
    id: api.id,
    name: api.name,
    description: api.description,
    items,
  };
};

export const mapTemplateFromSnapshot = (
  templateId: number,
  name: string,
  snapshot: ApiChecklistTemplateSnapshotItem[],
): ChecklistTemplate => ({
  id: templateId,
  name,
  items: [...snapshot]
    .map(mapTemplateItemFromSnapshot)
    .sort((a, b) => a.position - b.position),
});

const PENDING_REASON_LABELS: Record<string, string> = {
  periodic_overdue: 'Inspeção periódica vencida',
  before_booking: 'Antes da viagem',
  after_booking: 'Após a viagem',
  journey_start: 'Início de jornada',
  journey_end: 'Fim de jornada',
  standalone: 'Checklist avulso',
};

export const mapApiPendingChecklist = (api: ApiPendingChecklist, index: number): PendingChecklist => {
  const checklistTemplateId = api.checklist_template_id ?? api.checklist_template?.id;
  const vehicleId = api.vehicle_id ?? api.suggested_vehicle_id;
  const bookingId = api.booking_id ?? api.suggested_booking_id ?? undefined;

  const vehicleLabel =
    api.vehicle?.nickname ??
    api.vehicle?.license_plate ??
    (vehicleId ? `Veículo #${vehicleId}` : undefined);

  const bookingCode =
    api.booking?.code ??
    (bookingId ? `Reserva #${bookingId}` : undefined);

  const title =
    api.title ??
    api.name ??
    api.checklist_template?.name ??
    (checklistTemplateId ? `Checklist ${checklistTemplateId}` : `Checklist ${index + 1}`);

  const reasonLabel = api.reason ? PENDING_REASON_LABELS[api.reason] ?? api.reason : undefined;

  return {
    id: String(api.id ?? `${checklistTemplateId}-${vehicleId}-${bookingId ?? index}`),
    checklistTemplateId: checklistTemplateId ?? 0,
    vehicleId: vehicleId ?? 0,
    bookingId,
    vehicleChecklistId: api.vehicle_checklist_id ?? undefined,
    reason: api.reason ?? undefined,
    title,
    subtitle: reasonLabel ?? vehicleLabel,
    vehicleLabel,
    bookingCode,
    bookingLabel: bookingCode,
    template: api.checklist_template ? mapApiChecklistTemplate(api.checklist_template) : undefined,
    mandatory: Boolean(api.checklist_template?.mandatory),
  };
};

export const mapApiVehicleChecklist = (api: ApiVehicleChecklist): VehicleChecklist => {
  const templateName = api.checklist_template?.name ?? 'Checklist';
  const snapshot = api.template_snapshot ?? [];

  let template: ChecklistTemplate;
  if (snapshot.length > 0) {
    template = mapTemplateFromSnapshot(api.checklist_template_id, templateName, snapshot);
  } else if (api.checklist_template) {
    template = mapApiChecklistTemplate(api.checklist_template);
  } else {
    template = { id: api.checklist_template_id, name: templateName, items: [] };
  }

  const responses: VehicleChecklistResponse[] = (api.vehicle_checklist_responses ?? []).map(
    (response) => ({
      checklistTemplateItemId: response.checklist_template_item_id,
      valueOk: response.value_ok,
      valueNumeric: response.value_numeric,
      valueText: response.value_text,
      valueDate: response.value_date,
      description: response.description ?? response.value_text,
      photoUrls: (response.photos ?? [])
        .map((photo) => resolveMediaUrl(photo.url))
        .filter((url): url is string => Boolean(url)),
    }),
  );

  return {
    id: api.id,
    checklistTemplateId: api.checklist_template_id,
    vehicleId: api.vehicle_id,
    bookingId: api.booking_id ?? undefined,
    status: api.status ?? 'pending',
    observations: api.observations,
    template,
    responses,
  };
};

export const buildInitialDrafts = (
  template: ChecklistTemplate,
  existing?: VehicleChecklistResponse[],
): Record<number, ChecklistItemDraft> => {
  const byItemId = new Map(existing?.map((r) => [r.checklistTemplateItemId, r]) ?? []);

  return Object.fromEntries(
    template.items.map((item) => {
      const saved = byItemId.get(item.id);
      return [
        item.id,
        {
          templateItemId: item.id,
          valueOk: saved?.valueOk ?? undefined,
          valueNumeric: saved?.valueNumeric != null ? String(saved.valueNumeric) : '',
          valueText: saved?.valueText ?? '',
          valueDate: saved?.valueDate ?? '',
          description: saved?.description ?? '',
          photoUris: saved?.photoUrls ?? [],
        },
      ];
    }),
  );
};

type SubmitPayload = {
  checklistTemplateId: number;
  vehicleId: number;
  bookingId?: number;
  driverLat: number;
  driverLon: number;
  complete: boolean;
  observations?: string;
  drafts: ChecklistItemDraft[];
};

export const buildVehicleChecklistFormData = (payload: SubmitPayload): FormData => {
  const formData = new FormData();

  formData.append('checklist_template_id', String(payload.checklistTemplateId));
  formData.append('vehicle_id', String(payload.vehicleId));
  if (payload.bookingId != null) formData.append('booking_id', String(payload.bookingId));
  formData.append('driver_lat', String(payload.driverLat));
  formData.append('driver_lon', String(payload.driverLon));
  formData.append('complete', payload.complete ? 'true' : 'false');
  if (payload.observations?.trim()) {
    formData.append('observations', payload.observations.trim());
  }

  payload.drafts.forEach((draft, index) => {
    const prefix = `vehicle_checklist_responses[${index}]`;
    formData.append(`${prefix}[checklist_template_item_id]`, String(draft.templateItemId));

    if (draft.valueOk != null) {
      formData.append(`${prefix}[value_ok]`, draft.valueOk ? 'true' : 'false');
    }
    if (draft.valueNumeric?.trim()) {
      formData.append(`${prefix}[value_numeric]`, draft.valueNumeric.trim());
    }
    if (draft.valueText?.trim()) {
      formData.append(`${prefix}[value_text]`, draft.valueText.trim());
    }
    if (draft.description?.trim()) {
      formData.append(`${prefix}[description]`, draft.description.trim());
    }
    if (draft.valueDate?.trim()) {
      formData.append(`${prefix}[value_date]`, draft.valueDate.trim());
    }

    draft.photoUris.forEach((uri, photoIndex) => {
      const name = `checklist-photo-${draft.templateItemId}-${photoIndex}.jpg`;
      formData.append(`${prefix}[photos][]`, {
        uri,
        name,
        type: 'image/jpeg',
      } as unknown as Blob);
    });
  });

  return formData;
};

export const buildVehicleChecklistPatchBody = (
  payload: Omit<SubmitPayload, 'checklistTemplateId' | 'vehicleId' | 'bookingId'>,
): Record<string, unknown> => ({
  observations: payload.observations?.trim() || undefined,
  driver_lat: payload.driverLat,
  driver_lon: payload.driverLon,
  complete: payload.complete,
  vehicle_checklist_responses: payload.drafts.map((draft) => ({
    checklist_template_item_id: draft.templateItemId,
    value_ok: draft.valueOk,
    value_numeric: draft.valueNumeric?.trim() ? Number(draft.valueNumeric) : undefined,
    value_text: draft.valueText?.trim() || undefined,
    description: draft.description?.trim() || undefined,
    value_date: draft.valueDate?.trim() || undefined,
  })),
});

export const parsePendingList = (payload: unknown): ApiPendingChecklist[] => {
  if (Array.isArray(payload)) return payload as ApiPendingChecklist[];
  if (payload && typeof payload === 'object') {
    const obj = payload as Record<string, unknown>;
    if (Array.isArray(obj.pending_checklists)) return obj.pending_checklists as ApiPendingChecklist[];
    if (Array.isArray(obj.checklists)) return obj.checklists as ApiPendingChecklist[];
    if (Array.isArray(obj.data)) return obj.data as ApiPendingChecklist[];
    if (Array.isArray(obj.pending)) return obj.pending as ApiPendingChecklist[];
  }
  return [];
};
