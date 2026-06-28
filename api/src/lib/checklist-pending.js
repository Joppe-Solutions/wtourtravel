const prisma = require('../prismaClient');
const { mapTemplate, INCLUDE_TEMPLATE } = require('./checklist-serializers');

const BEFORE_BOOKING_STATUSES = new Set([
  'scheduled', 'requested', 'registered', 'confirmed', 'draft', 'in_progress',
]);

const AFTER_BOOKING_STATUSES = new Set([
  'achived', 'archived', 'finished', 'completed', 'no_show',
]);

const MS_PER_DAY = 86_400_000;

function startOfToday() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

function endOfToday() {
  return new Date(startOfToday().getTime() + MS_PER_DAY);
}

function mapVeiculo(veiculo) {
  if (!veiculo) return null;
  return {
    id: veiculo.id,
    license_plate: veiculo.placa,
    nickname: veiculo.modelo,
  };
}

function buildPendingItem({ template, reason, veiculo, bookingId = null, vehicleChecklistId = null }) {
  return {
    checklist_template_id: template.id,
    vehicle_id: veiculo.id,
    booking_id: bookingId,
    vehicle_checklist_id: vehicleChecklistId,
    reason,
    checklist_template: mapTemplate(template),
    vehicle: mapVeiculo(veiculo),
  };
}

function isCompleted(checklist) {
  return checklist?.status === 'completed' || Boolean(checklist?.concluidoEm);
}

function completedToday(checklist) {
  if (!isCompleted(checklist) || !checklist.concluidoEm) return false;
  const at = new Date(checklist.concluidoEm).getTime();
  return at >= startOfToday().getTime() && at < endOfToday().getTime();
}

async function loadDriverContext(motoristaId) {
  const [templates, reservas, veiculos, historico] = await Promise.all([
    prisma.checklistTemplate.findMany({
      where: { ativo: true },
      include: INCLUDE_TEMPLATE,
      orderBy: { id: 'asc' },
    }),
    prisma.reservaOperacional.findMany({
      where: { motoristaId },
      include: { veiculo: true },
      orderBy: { id: 'desc' },
      take: 50,
    }),
    prisma.veiculo.findMany({ orderBy: { id: 'desc' }, take: 30 }),
    prisma.vehicleChecklist.findMany({
      where: { motoristaId },
      orderBy: { id: 'desc' },
      take: 200,
    }),
  ]);

  const veiculoIds = new Set();
  reservas.forEach((r) => {
    if (r.veiculoId) veiculoIds.add(r.veiculoId);
  });
  if (veiculoIds.size === 0 && veiculos[0]) veiculoIds.add(veiculos[0].id);

  const veiculosDoMotorista = [...veiculoIds]
    .map((id) => reservas.find((r) => r.veiculoId === id)?.veiculo || veiculos.find((v) => v.id === id))
    .filter(Boolean);

  const veiculoPadrao = veiculosDoMotorista[0] || veiculos[0] || null;

  return { templates, reservas, veiculos, historico, veiculosDoMotorista, veiculoPadrao };
}

function findDraftId(historico, templateId, veiculoId, bookingId) {
  const draft = historico.find(
    (entry) =>
      entry.templateId === templateId
      && entry.veiculoId === veiculoId
      && (bookingId == null
        ? entry.reservaId == null
        : entry.reservaId === bookingId)
      && entry.status === 'draft',
  );
  return draft?.id ?? null;
}

function hasCompletedFor(historico, templateId, veiculoId, bookingId) {
  return historico.some(
    (entry) =>
      entry.templateId === templateId
      && entry.veiculoId === veiculoId
      && (bookingId == null
        ? true
        : entry.reservaId != null && entry.reservaId === bookingId)
      && isCompleted(entry),
  );
}

function hasCompletedTodayFor(historico, templateId, motoristaId) {
  return historico.some(
    (entry) =>
      entry.templateId === templateId
      && entry.motoristaId === motoristaId
      && completedToday(entry),
  );
}

function isPeriodicDue(historico, templateId, veiculoId, frequencyDays) {
  const completedEntries = historico
    .filter(
      (entry) =>
        entry.templateId === templateId
        && entry.veiculoId === veiculoId
        && isCompleted(entry)
        && entry.concluidoEm,
    )
    .sort((a, b) => new Date(b.concluidoEm) - new Date(a.concluidoEm));

  if (completedEntries.length === 0) return true;

  const last = new Date(completedEntries[0].concluidoEm).getTime();
  if (Number.isNaN(last)) return true;

  return (Date.now() - last) / MS_PER_DAY >= frequencyDays;
}

function journeyStartCompletedToday(templates, historico, motoristaId) {
  const journeyStartTemplates = templates.filter((t) => t.timing === 'journey_start');
  if (journeyStartTemplates.length === 0) return true;
  return journeyStartTemplates.every((t) => hasCompletedTodayFor(historico, t.id, motoristaId));
}

async function buildPendingChecklistsForDriver(motoristaId) {
  const ctx = await loadDriverContext(motoristaId);
  const { templates, reservas, historico, veiculosDoMotorista, veiculoPadrao } = ctx;

  if (!veiculoPadrao) return [];

  const pending = [];
  const seen = new Set();

  const push = (item) => {
    const key = `${item.checklist_template_id}:${item.vehicle_id}:${item.booking_id ?? 0}`;
    if (seen.has(key)) return;
    seen.add(key);
    pending.push(item);
  };

  for (const template of templates) {
    const timing = template.timing || 'standalone';

    if (timing === 'journey_start') {
      if (hasCompletedTodayFor(historico, template.id, motoristaId)) continue;
      push(buildPendingItem({
        template,
        reason: 'journey_start',
        veiculo: veiculoPadrao,
        vehicleChecklistId: findDraftId(historico, template.id, veiculoPadrao.id),
      }));
      continue;
    }

    if (timing === 'journey_end') {
      if (!journeyStartCompletedToday(templates, historico, motoristaId)) continue;
      if (hasCompletedTodayFor(historico, template.id, motoristaId)) continue;
      push(buildPendingItem({
        template,
        reason: 'journey_end',
        veiculo: veiculoPadrao,
        vehicleChecklistId: findDraftId(historico, template.id, veiculoPadrao.id),
      }));
      continue;
    }

    if (timing === 'before_booking') {
      for (const reserva of reservas) {
        if (!BEFORE_BOOKING_STATUSES.has(reserva.status) || !reserva.veiculo) continue;
        if (hasCompletedFor(historico, template.id, reserva.veiculo.id, reserva.id)) continue;
        push(buildPendingItem({
          template,
          reason: 'before_booking',
          veiculo: reserva.veiculo,
          bookingId: reserva.id,
          vehicleChecklistId: findDraftId(historico, template.id, reserva.veiculo.id, reserva.id),
        }));
      }
      continue;
    }

    if (timing === 'after_booking') {
      for (const reserva of reservas) {
        if (!AFTER_BOOKING_STATUSES.has(reserva.status) || !reserva.veiculo) continue;
        if (hasCompletedFor(historico, template.id, reserva.veiculo.id, reserva.id)) continue;
        push(buildPendingItem({
          template,
          reason: 'after_booking',
          veiculo: reserva.veiculo,
          bookingId: reserva.id,
          vehicleChecklistId: findDraftId(historico, template.id, reserva.veiculo.id, reserva.id),
        }));
      }
      continue;
    }

    if (timing === 'standalone') {
      const targets = veiculosDoMotorista.length ? veiculosDoMotorista : [veiculoPadrao];
      for (const veiculo of targets) {
        if (template.frequenciaDias) {
          if (!isPeriodicDue(historico, template.id, veiculo.id, template.frequenciaDias)) continue;
          push(buildPendingItem({
            template,
            reason: 'periodic_overdue',
            veiculo,
            vehicleChecklistId: findDraftId(historico, template.id, veiculo.id),
          }));
        } else {
          const ultimo = historico.find(
            (e) => e.templateId === template.id && e.veiculoId === veiculo.id,
          );
          if (ultimo && isCompleted(ultimo)) continue;
          push(buildPendingItem({
            template,
            reason: 'standalone',
            veiculo,
            vehicleChecklistId: findDraftId(historico, template.id, veiculo.id),
          }));
        }
      }
    }
  }

  return pending;
}

const RIDE_START_BLOCKING_REASONS = new Set(['journey_start', 'before_booking']);

async function getBlockingChecklistsForRideStart(motoristaId, reservaId) {
  const pending = await buildPendingChecklistsForDriver(motoristaId);
  return pending.filter((item) => {
    if (!RIDE_START_BLOCKING_REASONS.has(item.reason)) return false;
    if (item.reason === 'before_booking') {
      return Number(item.booking_id) === Number(reservaId);
    }
    return true;
  });
}

module.exports = {
  buildPendingChecklistsForDriver,
  getBlockingChecklistsForRideStart,
  BEFORE_BOOKING_STATUSES,
  AFTER_BOOKING_STATUSES,
};
