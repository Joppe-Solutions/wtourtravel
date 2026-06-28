const prisma = require('../prismaClient');
const {
  isValidShift,
  getShiftLabel,
  parseDateOnly,
  toDateOnlyString,
  pickupMatchesAvailability,
  listShiftsForApi,
} = require('./driver-shifts');

const TIPOS_TRANSFER = [
  'transfer_in', 'transfer_out', 'round_trip', 'point_to_point', 'per_hour',
  'disposicao', 'shared_shuttle', 'cruise_transfer', 'intercity',
];

const STATUS_ATIVOS = ['requested', 'scheduled', 'in_progress'];

function extrairHorarioPickup(reserva) {
  const pickup = reserva.rotas?.find((r) => r.grupoRota === 'pickup');
  return pickup?.horarioEmbarque || pickup?.horarioVoo || reserva.dataHora || null;
}

function serializeDisponibilidade(row) {
  return {
    id: row.id,
    motoristaId: row.motoristaId,
    data: toDateOnlyString(row.data),
    turno: row.turno,
    turnoLabel: getShiftLabel(row.turno),
    observacao: row.observacao || null,
    criadoEm: row.criadoEm,
    atualizadoEm: row.atualizadoEm,
  };
}

async function listDisponibilidadesMotorista(motoristaId, from, to) {
  const where = { motoristaId: Number(motoristaId) };
  if (from || to) {
    where.data = {};
    if (from) where.data.gte = parseDateOnly(from);
    if (to) where.data.lte = parseDateOnly(to);
  }

  const rows = await prisma.motoristaDisponibilidade.findMany({
    where,
    orderBy: { data: 'asc' },
  });
  return rows.map(serializeDisponibilidade);
}

async function upsertDisponibilidade(motoristaId, { data, turno, observacao }) {
  const dataDate = parseDateOnly(data);
  if (!dataDate) throw new Error('Data inválida.');
  if (!isValidShift(turno)) throw new Error('Turno inválido.');

  const row = await prisma.motoristaDisponibilidade.upsert({
    where: {
      motoristaId_data: {
        motoristaId: Number(motoristaId),
        data: dataDate,
      },
    },
    create: {
      motoristaId: Number(motoristaId),
      data: dataDate,
      turno,
      observacao: observacao?.trim() || null,
    },
    update: {
      turno,
      observacao: observacao?.trim() || null,
    },
  });

  return serializeDisponibilidade(row);
}

async function deleteDisponibilidade(motoristaId, data) {
  const dataDate = parseDateOnly(data);
  if (!dataDate) throw new Error('Data inválida.');

  await prisma.motoristaDisponibilidade.deleteMany({
    where: {
      motoristaId: Number(motoristaId),
      data: dataDate,
    },
  });
}

async function motoristaTemConflitoReserva(motoristaId, pickupDateTime, excludeReservaId = null) {
  const pickup = new Date(pickupDateTime);
  if (Number.isNaN(pickup.getTime())) return false;

  const windowMs = 4 * 60 * 60 * 1000;
  const windowStart = new Date(pickup.getTime() - windowMs);
  const windowEnd = new Date(pickup.getTime() + windowMs);

  const reservas = await prisma.reservaOperacional.findMany({
    where: {
      motoristaId: Number(motoristaId),
      tipoServico: { in: TIPOS_TRANSFER },
      status: { in: STATUS_ATIVOS },
      ...(excludeReservaId ? { id: { not: Number(excludeReservaId) } } : {}),
    },
    include: { rotas: { orderBy: [{ grupoRota: 'asc' }, { ordem: 'asc' }] } },
  });

  return reservas.some((reserva) => {
    const horario = extrairHorarioPickup(reserva);
    if (!horario) return false;
    const t = new Date(horario);
    return t >= windowStart && t <= windowEnd;
  });
}

async function motoristaDisponivelNoHorario(motoristaId, pickupDateTime, excludeReservaId = null) {
  const pickup = new Date(pickupDateTime);
  if (Number.isNaN(pickup.getTime())) {
    return { disponivel: false, motivo: 'Horário do pickup inválido.' };
  }

  const dates = [...new Set([
    toDateOnlyString(pickup),
    toDateOnlyString(new Date(pickup.getFullYear(), pickup.getMonth(), pickup.getDate() - 1)),
  ].filter(Boolean))];

  const disponibilidades = await prisma.motoristaDisponibilidade.findMany({
    where: {
      motoristaId: Number(motoristaId),
      data: { in: dates.map((d) => parseDateOnly(d)) },
    },
  });

  const match = disponibilidades.find((d) => pickupMatchesAvailability(pickup, d));
  if (!match) {
    return { disponivel: false, motivo: 'Motorista sem escala declarada para este horário.' };
  }

  const conflito = await motoristaTemConflitoReserva(motoristaId, pickup, excludeReservaId);
  if (conflito) {
    return {
      disponivel: false,
      motivo: 'Motorista já possui outra reserva próxima deste horário.',
      turno: match.turno,
      turnoLabel: getShiftLabel(match.turno),
      observacao: match.observacao,
    };
  }

  return {
    disponivel: true,
    turno: match.turno,
    turnoLabel: getShiftLabel(match.turno),
    observacao: match.observacao,
  };
}

async function listarMotoristasDisponiveis({ data, hora, reservaId }) {
  if (!data) throw new Error('Parâmetro data é obrigatório (YYYY-MM-DD).');

  const pickupDateTime = hora
    ? new Date(`${data}T${hora.length === 5 ? `${hora}:00` : hora}`)
    : new Date(`${data}T12:00:00`);

  if (Number.isNaN(pickupDateTime.getTime())) {
    throw new Error('Data/hora inválida.');
  }

  const motoristas = await prisma.motorista.findMany({
    orderBy: { nome: 'asc' },
  });

  const results = await Promise.all(
    motoristas.map(async (motorista) => {
      const status = await motoristaDisponivelNoHorario(
        motorista.id,
        pickupDateTime,
        reservaId,
      );
      return {
        motoristaId: motorista.id,
        nome: motorista.nome,
        disponivel: status.disponivel,
        motivo: status.motivo || null,
        turno: status.turno || null,
        turnoLabel: status.turnoLabel || null,
        observacao: status.observacao || null,
      };
    }),
  );

  return results;
}

async function validarAtribuicaoMotorista(motoristaId, reserva, { ignorarDisponibilidade = false } = {}) {
  const pickup = extrairHorarioPickup(reserva);
  if (!pickup) {
    return { ok: true };
  }

  const status = await motoristaDisponivelNoHorario(motoristaId, pickup, reserva.id);
  if (status.disponivel) {
    return { ok: true, ...status };
  }

  if (ignorarDisponibilidade) {
    return { ok: true, aviso: status.motivo, forçado: true };
  }

  return { ok: false, erro: status.motivo };
}

module.exports = {
  extrairHorarioPickup,
  serializeDisponibilidade,
  listDisponibilidadesMotorista,
  upsertDisponibilidade,
  deleteDisponibilidade,
  motoristaDisponivelNoHorario,
  motoristaTemConflitoReserva,
  listarMotoristasDisponiveis,
  validarAtribuicaoMotorista,
  listShiftsForApi,
};
