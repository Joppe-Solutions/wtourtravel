/**
 * monitoramento_routes.js
 *
 * Rotas de monitoramento de Transfer.
 * Registre no server.js com:
 *
 *   const monitoramentoRoutes = require('./routes/monitoramento.routes');
 *   app.use('/api/monitoramento', autenticar, monitoramentoRoutes);
 *
 * Endpoints:
 *   GET  /api/monitoramento/transfers          — lista todos os transfers com dados de monitoramento
 *   GET  /api/monitoramento/transfers/:id      — detalhe completo de um transfer
 *   PUT  /api/monitoramento/transfers/:id/status        — atualiza status (scheduled|in_progress|finished)
 *   POST /api/monitoramento/transfers/:id/checkpoints   — registra novo checkpoint GPS (app mobile)
 *   PUT  /api/monitoramento/transfers/:id/checkpoints/:checkpointId — atualiza checkpoint existente
 */

const express = require('express');
const router = express.Router();
const prisma = require('../prismaClient');
const { listarLocalizacoesAtivas } = require('../lib/driver-location');

// ------------------------------------------------------------
// GET /api/monitoramento/live-positions — GPS em tempo real dos motoristas
// ------------------------------------------------------------
router.get('/live-positions', async (req, res) => {
  try {
    const lista = await listarLocalizacoesAtivas();
    res.json(lista);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao buscar posições', detalhes: error.message });
  }
});

// ------------------------------------------------------------
// INCLUDE comum — trazido em todas as consultas de monitoramento
// ------------------------------------------------------------
const TIPOS_TRANSFER = [
  'transfer_in','transfer_out','round_trip','point_to_point','per_hour',
  'disposicao','shared_shuttle','cruise_transfer','intercity',
];

const INCLUDE_MONITORAMENTO = {
  passageiro:      { select: { id: true, nome: true, telefone: true } },
  motorista:       { select: { id: true, nome: true, telefone: true } },
  categoriaVeiculo:{ select: { id: true, nome: true } },
  rotas:           { orderBy: [{ grupoRota: 'asc' }, { ordem: 'asc' }] },
  checkpoints:     { orderBy: { criadoEm: 'asc' } },
};

// ------------------------------------------------------------
// GET /api/monitoramento/transfers
// Retorna todos os transfers — a filtragem por data e motorista
// é feita no frontend (igual ao padrão da aplicação de origem).
// ------------------------------------------------------------
router.get('/transfers', async (req, res) => {
  try {
    const transfers = await prisma.reservaOperacional.findMany({
      where:   { tipoServico: { in: TIPOS_TRANSFER } },
      orderBy: { dataHora: 'asc' },
      include: INCLUDE_MONITORAMENTO,
    });
    res.json(transfers);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao buscar transfers para monitoramento', detalhes: error.message });
  }
});

// ------------------------------------------------------------
// GET /api/monitoramento/transfers/:id
// ------------------------------------------------------------
router.get('/transfers/:id', async (req, res) => {
  try {
    const transfer = await prisma.reservaOperacional.findFirst({
      where: { id: Number(req.params.id), tipoServico: { in: TIPOS_TRANSFER } },
      include: INCLUDE_MONITORAMENTO,
    });
    if (!transfer) return res.status(404).json({ erro: 'Transfer não encontrado' });
    res.json(transfer);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao buscar transfer', detalhes: error.message });
  }
});

// ------------------------------------------------------------
// PUT /api/monitoramento/transfers/:id/status
// Body: { status: 'scheduled' | 'in_progress' | 'finished' }
// ------------------------------------------------------------
const STATUS_VALIDOS = ['scheduled', 'in_progress', 'finished'];

router.put('/transfers/:id/status', async (req, res) => {
  const { status } = req.body;

  if (!STATUS_VALIDOS.includes(status)) {
    return res.status(400).json({
      erro: `Status inválido. Valores aceitos: ${STATUS_VALIDOS.join(', ')}`,
    });
  }

  try {
    const atualizado = await prisma.reservaOperacional.update({
      where: { id: Number(req.params.id) },
      data: { status },
      include: INCLUDE_MONITORAMENTO,
    });
    res.json(atualizado);
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao atualizar status', detalhes: error.message });
  }
});

// ------------------------------------------------------------
// POST /api/monitoramento/transfers/:id/checkpoints
// Cria ou atualiza o checkpoint de um determinado stage.
// Se já existir um checkpoint com o mesmo stage, atualiza-o
// (comportamento idempotente — o app mobile pode reenviar).
//
// Body:
//   stage       string  (obrigatório)
//   label       string  (obrigatório)
//   occurredAt  string  ISO 8601 (opcional — null para "pendente")
//   source      string  (opcional, default 'mobile_app')
//   lat         number  (opcional)
//   lon         number  (opcional)
//   accuracy    number  (opcional)
//   evidence    object  (opcional)
// ------------------------------------------------------------
router.post('/transfers/:id/checkpoints', async (req, res) => {
  const reservaId = Number(req.params.id);
  const { stage, label, occurredAt, source, lat, lon, accuracy, evidence } = req.body;

  if (!stage || !label) {
    return res.status(400).json({ erro: 'Os campos stage e label são obrigatórios' });
  }

  try {
    const reserva = await prisma.reservaOperacional.findUnique({ where: { id: reservaId } });
    if (!reserva) return res.status(404).json({ erro: 'Transfer não encontrado' });

    const existente = await prisma.reservaCheckpoint.findFirst({
      where: { reservaId, stage },
    });

    const dados = {
      label,
      occurredAt: occurredAt ? new Date(occurredAt) : null,
      source:     source ?? 'mobile_app',
      lat:        lat      != null ? Number(lat)      : null,
      lon:        lon      != null ? Number(lon)      : null,
      accuracy:   accuracy != null ? Number(accuracy) : null,
      evidence:   evidence ?? null,
    };

    let checkpoint;
    if (existente) {
      checkpoint = await prisma.reservaCheckpoint.update({
        where: { id: existente.id },
        data:  dados,
      });
    } else {
      checkpoint = await prisma.reservaCheckpoint.create({
        data: { reservaId, stage, ...dados },
      });
    }

    res.status(existente ? 200 : 201).json(checkpoint);
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao registrar checkpoint', detalhes: error.message });
  }
});

// ------------------------------------------------------------
// PUT /api/monitoramento/transfers/:id/checkpoints/:checkpointId
// Atualização direta de um checkpoint já existente (uso pelo
// operador no painel, não pelo app mobile).
// ------------------------------------------------------------
router.put('/transfers/:id/checkpoints/:checkpointId', async (req, res) => {
  const checkpointId = Number(req.params.checkpointId);
  const { occurredAt, lat, lon, accuracy, evidence, label } = req.body;

  try {
    const checkpoint = await prisma.reservaCheckpoint.findUnique({
      where: { id: checkpointId },
    });
    if (!checkpoint || checkpoint.reservaId !== Number(req.params.id)) {
      return res.status(404).json({ erro: 'Checkpoint não encontrado' });
    }

    const atualizado = await prisma.reservaCheckpoint.update({
      where: { id: checkpointId },
      data: {
        ...(label      !== undefined ? { label }                           : {}),
        ...(occurredAt !== undefined ? { occurredAt: occurredAt ? new Date(occurredAt) : null } : {}),
        ...(lat        != null       ? { lat: Number(lat) }               : {}),
        ...(lon        != null       ? { lon: Number(lon) }               : {}),
        ...(accuracy   != null       ? { accuracy: Number(accuracy) }     : {}),
        ...(evidence   !== undefined ? { evidence }                       : {}),
      },
    });

    res.json(atualizado);
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao atualizar checkpoint', detalhes: error.message });
  }
});

module.exports = router;