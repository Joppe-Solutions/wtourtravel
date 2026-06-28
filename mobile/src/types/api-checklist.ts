export type ApiChecklistItemType = 'ok_nok' | 'numeric' | 'text' | 'photo' | 'date';

export type ApiChecklistTemplateItem = {
  id: number;
  label?: string | null;
  name?: string | null;
  description?: string | null;
  position?: number | null;
  order?: number | null;
  item_type?: ApiChecklistItemType | string | null;
  input_type?: string | null;
  requires_photo_on_fail?: boolean | null;
  requires_photo_on_nok?: boolean | null;
  photo_required_when_fail?: boolean | null;
  requires_description?: boolean | null;
};

export type ApiChecklistTemplateSnapshotItem = {
  id: number;
  label: string;
  position: number;
  item_type: ApiChecklistItemType | string;
  requires_photo_on_nok?: boolean | null;
  requires_photo_on_fail?: boolean | null;
  requires_description?: boolean | null;
};

export type ApiChecklistTemplate = {
  id: number;
  name: string;
  description?: string | null;
  checklist_template_items?: ApiChecklistTemplateItem[];
  items?: ApiChecklistTemplateItem[];
};

export type ApiPendingChecklistReason =
  | 'periodic_overdue'
  | 'before_booking'
  | 'after_booking'
  | 'standalone'
  | string;

export type ApiPendingChecklist = {
  id?: number | string;
  reason?: ApiPendingChecklistReason | null;
  checklist_template_id?: number | null;
  suggested_vehicle_id?: number | null;
  suggested_booking_id?: number | null;
  vehicle_id?: number | null;
  booking_id?: number | null;
  vehicle_checklist_id?: number | null;
  title?: string | null;
  name?: string | null;
  checklist_template?: ApiChecklistTemplate | null;
  vehicle?: {
    id: number;
    nickname?: string | null;
    license_plate?: string | null;
    brand?: string | null;
    model?: string | null;
  } | null;
  booking?: {
    id: number;
    code?: string | null;
    observation?: string | null;
    status?: string | null;
  } | null;
};

export type ApiMediaAttachment = {
  id?: number;
  url?: string | null;
};

export type ApiVehicleChecklistResponseItem = {
  id?: number;
  checklist_template_item_id: number;
  value_ok?: boolean | null;
  value_numeric?: number | null;
  value_text?: string | null;
  description?: string | null;
  value_date?: string | null;
  photos?: ApiMediaAttachment[];
};

export type ApiVehicleChecklist = {
  id: number;
  checklist_template_id: number;
  vehicle_id: number;
  booking_id?: number | null;
  status?: string | null;
  observations?: string | null;
  complete?: boolean | null;
  checklist_template?: ApiChecklistTemplate | null;
  template_snapshot?: ApiChecklistTemplateSnapshotItem[];
  vehicle_checklist_responses?: ApiVehicleChecklistResponseItem[];
};

export type ApiDriverLoginResponse = {
  access_token: string;
  expires_at?: string | null;
  token?: string;
  employee?: import('./api-types').ApiEmployeeResponse;
  user?: import('./api-types').ApiUserResponse;
};
