/** Tipos de item alinhados ao admin (checklist-template.ts). */
export type ChecklistItemType = 'ok_nok' | 'numeric' | 'text' | 'photo' | 'date';

export type ChecklistTemplateItem = {
  id: number;
  label: string;
  description?: string | null;
  position: number;
  itemType: ChecklistItemType;
  requiresPhotoOnFail: boolean;
  /** Exige texto explicando o problema quando OK/NOK = Reprovado (padrão API: true). */
  requiresDescription: boolean;
};

export type ChecklistTemplate = {
  id: number;
  name: string;
  description?: string | null;
  items: ChecklistTemplateItem[];
};

export type PendingChecklistReason =
  | 'periodic_overdue'
  | 'before_booking'
  | 'after_booking'
  | 'journey_start'
  | 'journey_end'
  | 'standalone'
  | string;

export type PendingChecklist = {
  id: string;
  checklistTemplateId: number;
  vehicleId: number;
  bookingId?: number;
  vehicleChecklistId?: number;
  reason?: PendingChecklistReason;
  mandatory?: boolean;
  title: string;
  subtitle?: string;
  vehicleLabel?: string;
  bookingCode?: string;
  bookingLabel?: string;
  template?: ChecklistTemplate;
};

export type VehicleChecklist = {
  id: number;
  checklistTemplateId: number;
  vehicleId: number;
  bookingId?: number;
  status: string;
  observations?: string | null;
  template: ChecklistTemplate;
  responses: VehicleChecklistResponse[];
};

export type VehicleChecklistResponse = {
  checklistTemplateItemId: number;
  valueOk?: boolean | null;
  valueNumeric?: number | null;
  valueText?: string | null;
  valueDate?: string | null;
  /** Descrição do problema informada pelo motorista (quando reprovado). */
  description?: string | null;
  photoUrls?: string[];
};

export type ChecklistItemDraft = {
  templateItemId: number;
  valueOk?: boolean;
  valueNumeric?: string;
  valueText?: string;
  valueDate?: string;
  /** Descrição do problema quando item ok_nok está reprovado. */
  description?: string;
  photoUris: string[];
};
