const prisma = require('../prismaClient');

function serializeLocalizacao(row) {
  return {
    motoristaId: row.motoristaId,
    reservaId: row.reservaId,
    lat: row.lat,
    lon: row.lon,
    accuracy: row.accuracy,
    heading: row.heading,
    speed: row.speed,
    atualizadoEm: row.atualizadoEm,
    motorista: row.motorista
      ? { id: row.motorista.id, nome: row.motorista.nome }
      : undefined,
  };
}

async function upsertMotoristaLocalizacao(motoristaId, payload) {
  const {
    lat, lon, accuracy, heading, speed, reservaId,
  } = payload;

  if (lat == null || lon == null) {
    throw new Error('lat e lon são obrigatórios.');
  }

  const row = await prisma.motoristaLocalizacao.upsert({
    where: { motoristaId: Number(motoristaId) },
    create: {
      motoristaId: Number(motoristaId),
      reservaId: reservaId ? Number(reservaId) : null,
      lat: Number(lat),
      lon: Number(lon),
      accuracy: accuracy != null ? Number(accuracy) : null,
      heading: heading != null ? Number(heading) : null,
      speed: speed != null ? Number(speed) : null,
    },
    update: {
      reservaId: reservaId ? Number(reservaId) : null,
      lat: Number(lat),
      lon: Number(lon),
      accuracy: accuracy != null ? Number(accuracy) : null,
      heading: heading != null ? Number(heading) : null,
      speed: speed != null ? Number(speed) : null,
    },
    include: {
      motorista: { select: { id: true, nome: true } },
    },
  });

  return serializeLocalizacao(row);
}

async function listarLocalizacoesAtivas() {
  const cutoff = new Date(Date.now() - 6 * 60 * 60 * 1000);
  const rows = await prisma.motoristaLocalizacao.findMany({
    where: { atualizadoEm: { gte: cutoff } },
    include: {
      motorista: { select: { id: true, nome: true } },
    },
    orderBy: { atualizadoEm: 'desc' },
  });
  return rows.map(serializeLocalizacao);
}

module.exports = {
  upsertMotoristaLocalizacao,
  listarLocalizacoesAtivas,
  serializeLocalizacao,
};
