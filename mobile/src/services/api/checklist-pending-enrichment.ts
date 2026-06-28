import {
  mapApiPendingChecklist,
} from './checklist-api';
import { bookingsApi, vehiclesApi } from './endpoints';
import { httpClient } from './httpClient';
import type { ApiChecklistTemplate } from '@/types/api-checklist';
import type { ApiBookingResponse } from '@/types/api-types';
import type { DriverProfile } from '@/types/domain';
import type { PendingChecklist } from '@/types/checklist';

type ApiChecklistTemplateAdmin = ApiChecklistTemplate & {
  code?: string;
  timing?: string;
  frequency_days?: number | null;
  status?: boolean;
};

type ApiVehicleChecklistSummary = {
  id: number;
  checklist_template_id: number;
  vehicle_id: number;
  booking_id?: number | null;
  employee_id?: number;
  status?: string;
  completed_at?: string | null;
};

type VehicleOption = {
  id: number;
  label: string;
};

const MS_PER_DAY = 86_400_000;

const isToday = (isoDate: string): boolean => {
  const at = new Date(isoDate).getTime();
  if (Number.isNaN(at)) return false;
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = start.getTime() + MS_PER_DAY;
  return at >= start.getTime() && at < end;
};

const BEFORE_BOOKING_STATUSES = new Set([
  'scheduled',
  'requested',
  'registered',
  'confirmed',
  'draft',
  'in_progress',
]);

const AFTER_BOOKING_STATUSES = new Set(['achived', 'finished', 'completed']);

const pendingKey = (templateId: number, vehicleId: number, bookingId?: number): string =>
  `${templateId}:${vehicleId}:${bookingId ?? 0}`;

const isCompleted = (checklist: ApiVehicleChecklistSummary): boolean =>
  checklist.status === 'completed' || Boolean(checklist.completed_at);

const fetchActiveTemplates = async (): Promise<ApiChecklistTemplateAdmin[]> => {
  const templates = await httpClient.get<ApiChecklistTemplateAdmin[]>('/v1/checklist_templates');
  return templates.filter((template) => template.status !== false);
};

const fetchEmployeeChecklists = async (employeeId: number): Promise<ApiVehicleChecklistSummary[]> => {
  try {
    return await httpClient.get<ApiVehicleChecklistSummary[]>(
      `/v1/vehicle_checklists?employee_id=${employeeId}`,
    );
  } catch {
    return [];
  }
};

const resolveDriverVehicles = async (
  employeeId: number,
  bookings: ApiBookingResponse[],
): Promise<VehicleOption[]> => {
  const vehicles = await vehiclesApi.list();
  const activeVehicles = vehicles.filter((vehicle) => vehicle.status !== false);
  const ids = new Set<number>();

  activeVehicles
    .filter((vehicle) => Number(vehicle.employee_id) === employeeId)
    .forEach((vehicle) => ids.add(vehicle.id));

  bookings.forEach((booking) => {
    if (booking.vehicle_id) ids.add(Number(booking.vehicle_id));
  });

  if (ids.size === 0) {
    activeVehicles.forEach((vehicle) => ids.add(vehicle.id));
  }

  return [...ids].map((id) => {
    const vehicle = activeVehicles.find((entry) => entry.id === id);
    const label = vehicle?.nickname?.trim() || vehicle?.license_plate || `Veículo #${id}`;
    return { id, label };
  });
};

const findDraftChecklistId = (
  history: ApiVehicleChecklistSummary[],
  templateId: number,
  vehicleId: number,
  bookingId?: number,
): number | undefined => {
  const draft = history.find(
    (entry) =>
      entry.checklist_template_id === templateId &&
      entry.vehicle_id === vehicleId &&
      (bookingId == null ? entry.booking_id == null : Number(entry.booking_id) === bookingId) &&
      entry.status === 'draft',
  );
  return draft?.id;
};

const hasCompletedChecklist = (
  history: ApiVehicleChecklistSummary[],
  templateId: number,
  vehicleId: number,
  bookingId?: number,
): boolean =>
  history.some(
    (entry) =>
      entry.checklist_template_id === templateId &&
      entry.vehicle_id === vehicleId &&
      (bookingId == null
        ? true
        : entry.booking_id != null && Number(entry.booking_id) === bookingId) &&
      isCompleted(entry),
  );

const isPeriodicDue = (
  history: ApiVehicleChecklistSummary[],
  templateId: number,
  vehicleId: number,
  frequencyDays: number,
): boolean => {
  const completedEntries = history
    .filter(
      (entry) =>
        entry.checklist_template_id === templateId &&
        entry.vehicle_id === vehicleId &&
        isCompleted(entry) &&
        entry.completed_at,
    )
    .sort(
      (a, b) =>
        new Date(b.completed_at ?? 0).getTime() - new Date(a.completed_at ?? 0).getTime(),
    );

  if (completedEntries.length === 0) return true;

  const lastCompletedAt = new Date(completedEntries[0].completed_at ?? 0).getTime();
  if (Number.isNaN(lastCompletedAt)) return true;

  const elapsedDays = (Date.now() - lastCompletedAt) / MS_PER_DAY;
  return elapsedDays >= frequencyDays;
};

const buildSyntheticPending = (
  template: ApiChecklistTemplateAdmin,
  vehicle: VehicleOption,
  reason: PendingChecklist['reason'],
  booking?: ApiBookingResponse,
  vehicleChecklistId?: number,
): PendingChecklist => {
  return mapApiPendingChecklist(
    {
      reason,
      checklist_template: template,
      suggested_vehicle_id: vehicle.id,
      suggested_booking_id: booking?.id ?? null,
      vehicle_checklist_id: vehicleChecklistId,
      vehicle: {
        id: vehicle.id,
        nickname: vehicle.label,
        license_plate: vehicle.label,
      },
      booking: booking?.id
        ? {
            id: booking.id,
            code: booking.code ?? undefined,
          }
        : null,
    },
    0,
  );
};

export const enrichDriverPendingChecklists = async (
  driver: DriverProfile,
  apiPending: PendingChecklist[],
): Promise<PendingChecklist[]> => {
  const [templates, bookings, history] = await Promise.all([
    fetchActiveTemplates(),
    bookingsApi.list(),
    fetchEmployeeChecklists(driver.employeeId),
  ]);

  const driverBookings = bookings.filter(
    (booking) => Number(booking.employee_id) === driver.employeeId,
  );
  const vehicles = await resolveDriverVehicles(driver.employeeId, driverBookings);

  const merged = new Map<string, PendingChecklist>();
  apiPending.forEach((item) => {
    merged.set(
      pendingKey(item.checklistTemplateId, item.vehicleId, item.bookingId),
      item,
    );
  });

  for (const template of templates) {
    const timing = template.timing ?? 'standalone';
    const frequencyDays = template.frequency_days ?? null;

    if (timing === 'journey_start') {
      for (const vehicle of vehicles) {
        const key = pendingKey(template.id, vehicle.id);
        if (merged.has(key)) continue;
        if (
          history.some(
            (entry) =>
              entry.checklist_template_id === template.id
              && entry.employee_id === driver.employeeId
              && isCompleted(entry)
              && entry.completed_at
              && isToday(entry.completed_at),
          )
        ) {
          continue;
        }

        merged.set(
          key,
          buildSyntheticPending(
            template,
            vehicle,
            'journey_start',
            undefined,
            findDraftChecklistId(history, template.id, vehicle.id),
          ),
        );
      }
      continue;
    }

    if (timing === 'journey_end') {
      const journeyStartDone = templates
        .filter((t) => t.timing === 'journey_start')
        .every((t) =>
          history.some(
            (entry) =>
              entry.checklist_template_id === t.id
              && entry.employee_id === driver.employeeId
              && isCompleted(entry)
              && entry.completed_at
              && isToday(entry.completed_at),
          ),
        );
      if (!journeyStartDone) continue;

      for (const vehicle of vehicles) {
        const key = pendingKey(template.id, vehicle.id);
        if (merged.has(key)) continue;
        if (
          history.some(
            (entry) =>
              entry.checklist_template_id === template.id
              && entry.employee_id === driver.employeeId
              && isCompleted(entry)
              && entry.completed_at
              && isToday(entry.completed_at),
          )
        ) {
          continue;
        }

        merged.set(
          key,
          buildSyntheticPending(
            template,
            vehicle,
            'journey_end',
            undefined,
            findDraftChecklistId(history, template.id, vehicle.id),
          ),
        );
      }
      continue;
    }

    if (timing === 'before_booking') {
      for (const booking of driverBookings) {
        const status = (booking.status ?? '').toLowerCase();
        if (!BEFORE_BOOKING_STATUSES.has(status) || !booking.vehicle_id) continue;

        const vehicle = vehicles.find((entry) => entry.id === Number(booking.vehicle_id));
        if (!vehicle) continue;

        const key = pendingKey(template.id, vehicle.id, booking.id);
        if (merged.has(key)) continue;
        if (hasCompletedChecklist(history, template.id, vehicle.id, booking.id)) continue;

        merged.set(
          key,
          buildSyntheticPending(
            template,
            vehicle,
            'before_booking',
            booking,
            findDraftChecklistId(history, template.id, vehicle.id, booking.id),
          ),
        );
      }
      continue;
    }

    if (timing === 'after_booking') {
      for (const booking of driverBookings) {
        const status = (booking.status ?? '').toLowerCase();
        if (!AFTER_BOOKING_STATUSES.has(status) || !booking.vehicle_id) continue;

        const vehicle = vehicles.find((entry) => entry.id === Number(booking.vehicle_id));
        if (!vehicle) continue;

        const key = pendingKey(template.id, vehicle.id, booking.id);
        if (merged.has(key)) continue;
        if (hasCompletedChecklist(history, template.id, vehicle.id, booking.id)) continue;

        merged.set(
          key,
          buildSyntheticPending(
            template,
            vehicle,
            'after_booking',
            booking,
            findDraftChecklistId(history, template.id, vehicle.id, booking.id),
          ),
        );
      }
      continue;
    }

    if (timing === 'standalone' && frequencyDays != null && frequencyDays > 0) {
      for (const vehicle of vehicles) {
        const key = pendingKey(template.id, vehicle.id);
        if (merged.has(key)) continue;
        if (!isPeriodicDue(history, template.id, vehicle.id, frequencyDays)) continue;

        merged.set(
          key,
          buildSyntheticPending(
            template,
            vehicle,
            'periodic_overdue',
            undefined,
            findDraftChecklistId(history, template.id, vehicle.id),
          ),
        );
      }
    }
  }

  return [...merged.values()].filter(
    (item) => item.checklistTemplateId > 0 && item.vehicleId > 0,
  );
};
