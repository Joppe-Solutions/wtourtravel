const express = require('express');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const prisma = require('../../prismaClient');
const {
  getIntegrationCredentials,
  signIntegrationToken,
  signDriverToken,
  autenticarIntegracao,
  autenticarMotorista,
  autenticarIntegracaoOuMotorista,
} = require('../../middleware/mobileAuth');
const {
  mapTemplate,
  mapVehicleChecklist,
  buildSnapshot,
  INCLUDE_TEMPLATE,
  INCLUDE_VEHICLE_CHECKLIST,
} = require('../../lib/checklist-serializers');
const {
  mapReservaToBooking,
  mapMotoristaEmployee,
  mapVeiculo,
  BOOKING_INCLUDE,
} = require('../../lib/v1-mappers');
const { serializarBranding } = require('../configuracao-empresa.routes');
const { buildPendingChecklistsForDriver, getBlockingChecklistsForRideStart } = require('../../lib/checklist-pending');
const { attachEvidenceToCheckpoint } = require('../../lib/checkpoint-evidence');
const { syncCheckpointStateToMonitoramento } = require('../../lib/checkpoint-sync');
const { buildDefaultCheckpoints } = require('../../lib/checkpoint-sequence');
const {
  listDisponibilidadesMotorista,
  upsertDisponibilidade,
  deleteDisponibilidade,
  listShiftsForApi,
} = require('../../lib/driver-availability');
const { upsertMotoristaLocalizacao } = require('../../lib/driver-location');

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

const NO_SHOW_LABELS = {
  flight_delayed: 'Voo atrasado',
  customer_no_show: 'Cliente não apareceu',
  wrong_address: 'Endereço incorreto',
  duplicated_booking: 'Reserva duplicada',
  other: 'Outro motivo',
};

async function getOrInitCheckpoints(reserva) {
  if (reserva.checkpointState?.checkpoints?.length) {
    return reserva.checkpointState.checkpoints;
  }
  const checkpoints = buildDefaultCheckpoints(reserva.id, reserva.rotas || []);
  await prisma.reservaOperacional.update({
    where: { id: reserva.id },
    data: { checkpointState: { checkpoints } },
  });
  return checkpoints;
}

function parseResponses(body) {
  if (Array.isArray(body.vehicle_checklist_responses)) {
    return body.vehicle_checklist_responses;
  }
  const responses = [];
  Object.keys(body).forEach((key) => {
    const match = key.match(/^vehicle_checklist_responses\[(\d+)\]\[(\w+)\]$/);
    if (!match) return;
    const index = Number(match[1]);
    const field = match[2];
    responses[index] = responses[index] || {};
    responses[index][field] = body[key];
  });
  return responses.filter(Boolean);
}

async function salvarVehicleChecklist(body, motoristaId, existente = null) {
  const templateId = Number(body.checklist_template_id);
  const veiculoId = Number(body.vehicle_id);
  const reservaId = body.booking_id ? Number(body.booking_id) : null;
  const complete = body.complete === true || body.complete === 'true';
  const responses = parseResponses(body);

  const template = await prisma.checklistTemplate.findUnique({
    where: { id: templateId },
    include: INCLUDE_TEMPLATE,
  });
  if (!template) throw new Error('Modelo de checklist não encontrado');

  const snapshot = buildSnapshot(template.itens);
  const status = complete ? 'completed' : (body.status || 'in_progress');

  const dados = {
    veiculoId,
    templateId,
    motoristaId,
    reservaId,
    status,
    concluidoEm: complete ? new Date() : null,
    motoristaLat: body.driver_lat != null ? Number(body.driver_lat) : null,
    motoristaLon: body.driver_lon != null ? Number(body.driver_lon) : null,
    observacoes: body.observations || body.observacoes || null,
    templateSnapshot: snapshot,
  };

  let checklist;
  if (existente) {
    await prisma.vehicleChecklistResponse.deleteMany({ where: { vehicleChecklistId: existente.id } });
    checklist = await prisma.vehicleChecklist.update({
      where: { id: existente.id },
      data: dados,
      include: INCLUDE_VEHICLE_CHECKLIST,
    });
  } else {
    checklist = await prisma.vehicleChecklist.create({
      data: dados,
      include: INCLUDE_VEHICLE_CHECKLIST,
    });
  }

  for (const r of responses) {
    const itemId = Number(r.checklist_template_item_id);
    if (!itemId) continue;
    await prisma.vehicleChecklistResponse.create({
      data: {
        vehicleChecklistId: checklist.id,
        templateItemId: itemId,
        valorOk: r.value_ok === true || r.value_ok === 'true' ? true
          : r.value_ok === false || r.value_ok === 'false' ? false : null,
        valorNumerico: r.value_numeric != null && r.value_numeric !== '' ? Number(r.value_numeric) : null,
        valorTexto: r.value_text || r.description || null,
        valorData: r.value_date ? new Date(r.value_date) : null,
        fotosJson: r.photos || null,
      },
    });
  }

  return prisma.vehicleChecklist.findUnique({
    where: { id: checklist.id },
    include: INCLUDE_VEHICLE_CHECKLIST,
  });
}

// ── Auth integração ──────────────────────────────────────────────────

router.post('/auth/token', (req, res) => {
  const creds = getIntegrationCredentials();
  const { client_id: clientId, client_secret: clientSecret } = req.body || {};
  if (clientId !== creds.clientId || clientSecret !== creds.clientSecret) {
    return res.status(401).json({ error: 'Credenciais inválidas' });
  }
  res.json(signIntegrationToken());
});

router.get('/auth/validate', autenticarIntegracao, (req, res) => {
  res.json({ valid: true });
});

router.get('/auth/password_public_key', autenticarIntegracao, (req, res) => {
  res.json({ public_key_pem: '', skip_encryption: true });
});

// ── Settings / branding ────────────────────────────────────────────

router.get('/settings', async (req, res) => {
  try {
    let config = await prisma.configuracaoEmpresa.findFirst();
    if (!config) {
      config = await prisma.configuracaoEmpresa.create({ data: { nomeEmpresa: 'Sistema de Cadastro' } });
    }
    const b = serializarBranding(config);
    res.json({
      company_name: b.nomeEmpresa,
      primary_color: b.corPrimaria,
      secondary_color: b.corSecundaria,
      logo_url: b.logoData,
      favicon_url: b.faviconData,
      email: b.email,
      phone: b.telefone,
      address: b.endereco,
      cnpj: b.cnpj,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ── Login motorista ────────────────────────────────────────────────

router.post('/driver/auth/login', autenticarIntegracao, async (req, res) => {
  try {
    const { driver_app_access_id: codigo, password, encrypted_password: encrypted } = req.body || {};
    const senha = password || encrypted;
    if (!codigo || !senha) {
      return res.status(400).json({ error: 'Código e senha são obrigatórios' });
    }

    const motorista = await prisma.motorista.findFirst({
      where: { codigoAcesso: String(codigo).trim().toUpperCase(), appAtivo: true },
    });
    if (!motorista?.senhaHash) {
      return res.status(401).json({ error: 'Credenciais inválidas' });
    }

    const ok = await bcrypt.compare(String(senha), motorista.senhaHash);
    if (!ok) return res.status(401).json({ error: 'Credenciais inválidas' });

    const tokens = signDriverToken(motorista);
    const employee = mapMotoristaEmployee(motorista);
    res.json({
      ...tokens,
      employee,
      user: employee.user,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ── Employees / vehicles (enriquecimento mobile) ───────────────────

router.get('/employees', autenticarIntegracaoOuMotorista, async (req, res) => {
  try {
    const motoristas = await prisma.motorista.findMany({ where: { appAtivo: true } });
    res.json(motoristas.map(mapMotoristaEmployee));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/vehicles', autenticarIntegracaoOuMotorista, async (req, res) => {
  try {
    const veiculos = await prisma.veiculo.findMany({ orderBy: { id: 'desc' } });
    res.json(veiculos.map(mapVeiculo));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ── Bookings (transfers) ───────────────────────────────────────────

router.get('/bookings', autenticarIntegracaoOuMotorista, async (req, res) => {
  try {
    const where = {};
    if (req.motoristaId) where.motoristaId = req.motoristaId;
    const reservas = await prisma.reservaOperacional.findMany({
      where,
      include: BOOKING_INCLUDE,
      orderBy: { id: 'desc' },
    });
    res.json(reservas.map(mapReservaToBooking));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/bookings/:id', autenticarIntegracaoOuMotorista, async (req, res) => {
  try {
    const reserva = await prisma.reservaOperacional.findUnique({
      where: { id: Number(req.params.id) },
      include: BOOKING_INCLUDE,
    });
    if (!reserva) return res.status(404).json({ error: 'Reserva não encontrada' });
    res.json(mapReservaToBooking(reserva));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ── Checkpoints ────────────────────────────────────────────────────

router.get('/driver/bookings/:id/checkpoints', autenticarMotorista, async (req, res) => {
  try {
    const reserva = await prisma.reservaOperacional.findFirst({
      where: { id: Number(req.params.id), motoristaId: req.motoristaId },
      include: { rotas: true },
    });
    if (!reserva) return res.status(404).json({ error: 'Reserva não encontrada' });
    const checkpoints = await getOrInitCheckpoints(reserva);
    res.json(checkpoints);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/driver/bookings/:id/checkpoints/start', autenticarMotorista, upload.none(), async (req, res) => {
  try {
    const reservaId = Number(req.params.id);
    const reserva = await prisma.reservaOperacional.findFirst({
      where: { id: reservaId, motoristaId: req.motoristaId },
      include: { rotas: true },
    });
    if (!reserva) return res.status(404).json({ error: 'Reserva não encontrada' });

    const blocking = await getBlockingChecklistsForRideStart(req.motoristaId, reservaId);
    if (blocking.length > 0) {
      return res.status(409).json({
        error: 'Checklist obrigatório pendente antes de iniciar a corrida',
        code: 'CHECKLIST_PENDING',
        pending_checklists: blocking,
      });
    }

    let checkpoints = await getOrInitCheckpoints(reserva);
    const now = new Date().toISOString();
    checkpoints = checkpoints.map((cp, i) => (i === 0 ? {
      ...cp,
      started: true,
      started_at: now,
      started_lat: req.body.started_lat || null,
      started_lon: req.body.started_lon || null,
      updated_at: now,
    } : cp));

    await prisma.reservaOperacional.update({
      where: { id: reserva.id },
      data: { status: 'in_progress', checkpointState: { checkpoints } },
    });

    await syncCheckpointStateToMonitoramento(reserva.id, checkpoints);

    res.json(checkpoints[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/driver/bookings/:id/checkpoints/advance', autenticarMotorista, upload.any(), async (req, res) => {
  try {
    const reserva = await prisma.reservaOperacional.findFirst({
      where: { id: Number(req.params.id), motoristaId: req.motoristaId },
      include: { rotas: true },
    });
    if (!reserva) return res.status(404).json({ error: 'Reserva não encontrada' });

    let checkpoints = await getOrInitCheckpoints(reserva);
    const now = new Date().toISOString();
    const activeIndex = checkpoints.findIndex((cp) => cp.started && !cp.finished);
    if (activeIndex < 0) return res.status(400).json({ error: 'Nenhum checkpoint ativo' });

    checkpoints[activeIndex] = {
      ...checkpoints[activeIndex],
      finished: true,
      finished_at: now,
      finished_lat: req.body.finished_lat || null,
      finished_lon: req.body.finished_lon || null,
      updated_at: now,
    };

    const finishedCp = { ...checkpoints[activeIndex] };
    let startedCp = null;
    const nextIndex = activeIndex + 1;
    if (nextIndex < checkpoints.length) {
      checkpoints[nextIndex] = {
        ...checkpoints[nextIndex],
        started: true,
        started_at: now,
        started_lat: req.body.started_lat || req.body.finished_lat || null,
        started_lon: req.body.started_lon || req.body.finished_lon || null,
        updated_at: now,
      };
      startedCp = checkpoints[nextIndex];
    }

    const evidenceFiles = (req.files || []).filter(
      (file) => file.fieldname === 'evidence[]' || file.fieldname === 'evidence' || file.fieldname.startsWith('evidence'),
    );
    checkpoints = await attachEvidenceToCheckpoint(
      checkpoints,
      activeIndex,
      reserva.id,
      evidenceFiles,
    );

    const finishedCpWithEvidence = { ...checkpoints[activeIndex] };
    if (startedCp) {
      startedCp = checkpoints[nextIndex] ?? startedCp;
    }

    const statusUpdate = finishedCpWithEvidence.description === 'finish' ? 'finished' : reserva.status;
    await prisma.reservaOperacional.update({
      where: { id: reserva.id },
      data: { status: statusUpdate, checkpointState: { checkpoints } },
    });

    await syncCheckpointStateToMonitoramento(reserva.id, checkpoints);

    res.json({ finished_checkpoint: finishedCpWithEvidence, started_checkpoint: startedCp });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/driver/bookings/:id/no-show', autenticarMotorista, upload.any(), async (req, res) => {
  try {
    const reservaId = Number(req.params.id);
    const reserva = await prisma.reservaOperacional.findFirst({
      where: { id: reservaId, motoristaId: req.motoristaId },
      include: { rotas: true },
    });
    if (!reserva) return res.status(404).json({ error: 'Reserva não encontrada' });

    const { reason, notes, reported_at: reportedAt } = req.body;
    const reasonKey = String(reason || 'other');
    const reasonLabel = NO_SHOW_LABELS[reasonKey] || reasonKey;
    const motivo = notes?.trim()
      ? `${reasonLabel}: ${notes.trim()}`
      : reasonLabel;

    let checkpoints = await getOrInitCheckpoints(reserva);
    const now = reportedAt || new Date().toISOString();
    const lat = req.body.lat != null ? Number(req.body.lat) : null;
    const lon = req.body.lon != null ? Number(req.body.lon) : null;

    const activeIndex = checkpoints.findIndex((cp) => cp.started && !cp.finished);
    const targetIndex = activeIndex >= 0 ? activeIndex : 0;
    checkpoints[targetIndex] = {
      ...checkpoints[targetIndex],
      finished: true,
      finished_at: now,
      finished_lat: lat,
      finished_lon: lon,
      updated_at: now,
    };

    const evidenceFiles = (req.files || []).filter(
      (file) => file.fieldname === 'evidence[]' || file.fieldname === 'evidence' || file.fieldname.startsWith('evidence'),
    );
    if (evidenceFiles.length > 0) {
      checkpoints = await attachEvidenceToCheckpoint(
        checkpoints,
        targetIndex,
        reserva.id,
        evidenceFiles,
      );
    }

    await prisma.reservaOperacional.update({
      where: { id: reserva.id },
      data: {
        status: 'no_show',
        motivoNoShow: motivo,
        checkpointState: { checkpoints, no_show: { reason: reasonKey, notes: notes || null, reported_at: now } },
      },
    });

    await syncCheckpointStateToMonitoramento(reserva.id, checkpoints);

    res.json({
      booking_id: reserva.id,
      status: 'no_show',
      reason: reasonKey,
      motivo_no_show: motivo,
      reported_at: now,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ── Checklists motorista ───────────────────────────────────────────

router.get('/driver/checklists/pending', autenticarMotorista, async (req, res) => {
  try {
    const pending = await buildPendingChecklistsForDriver(req.motoristaId);
    res.json(pending);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/checklist_templates', autenticarIntegracaoOuMotorista, async (req, res) => {
  try {
    const templates = await prisma.checklistTemplate.findMany({
      where: { ativo: true },
      include: INCLUDE_TEMPLATE,
      orderBy: { id: 'asc' },
    });
    res.json(templates.map((t) => mapTemplate(t)));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/vehicle_checklists', autenticarIntegracaoOuMotorista, async (req, res) => {
  try {
    const employeeId = Number(req.query.employee_id);
    if (!employeeId) {
      return res.status(400).json({ error: 'employee_id é obrigatório' });
    }

    const checklists = await prisma.vehicleChecklist.findMany({
      where: { motoristaId: employeeId },
      include: INCLUDE_VEHICLE_CHECKLIST,
      orderBy: { id: 'desc' },
      take: 200,
    });

    res.json(checklists.map((vc) => mapVehicleChecklist(vc)));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/driver/checklist_templates/:id', autenticarMotorista, async (req, res) => {
  try {
    const template = await prisma.checklistTemplate.findUnique({
      where: { id: Number(req.params.id) },
      include: INCLUDE_TEMPLATE,
    });
    if (!template) return res.status(404).json({ error: 'Modelo não encontrado' });
    res.json(mapTemplate(template));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/checklist_templates/:id', autenticarIntegracaoOuMotorista, async (req, res) => {
  try {
    const template = await prisma.checklistTemplate.findUnique({
      where: { id: Number(req.params.id) },
      include: INCLUDE_TEMPLATE,
    });
    if (!template) return res.status(404).json({ error: 'Modelo não encontrado' });
    res.json(mapTemplate(template));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/driver/vehicle_checklists/:id', autenticarMotorista, async (req, res) => {
  try {
    const checklist = await prisma.vehicleChecklist.findFirst({
      where: { id: Number(req.params.id), motoristaId: req.motoristaId },
      include: INCLUDE_VEHICLE_CHECKLIST,
    });
    if (!checklist) return res.status(404).json({ error: 'Checklist não encontrado' });
    res.json(mapVehicleChecklist(checklist));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/driver/vehicle_checklists', autenticarMotorista, upload.any(), async (req, res) => {
  try {
    const body = { ...req.body };
    const saved = await salvarVehicleChecklist(body, req.motoristaId);
    res.status(201).json(mapVehicleChecklist(saved));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

router.patch('/driver/vehicle_checklists/:id', autenticarMotorista, upload.any(), async (req, res) => {
  try {
    const existente = await prisma.vehicleChecklist.findFirst({
      where: { id: Number(req.params.id), motoristaId: req.motoristaId },
    });
    if (!existente) return res.status(404).json({ error: 'Checklist não encontrado' });
    const saved = await salvarVehicleChecklist(req.body, req.motoristaId, existente);
    res.json(mapVehicleChecklist(saved));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// ── Disponibilidade (escala) ─────────────────────────────────────────

router.get('/driver/availability/shifts', autenticarMotorista, (_req, res) => {
  res.json(listShiftsForApi());
});

router.get('/driver/availability', autenticarMotorista, async (req, res) => {
  try {
    const { from, to } = req.query;
    const lista = await listDisponibilidadesMotorista(req.motoristaId, from, to);
    res.json(lista);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

router.put('/driver/availability', autenticarMotorista, async (req, res) => {
  try {
    const salvo = await upsertDisponibilidade(req.motoristaId, req.body);
    res.json(salvo);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

router.delete('/driver/availability/:data', autenticarMotorista, async (req, res) => {
  try {
    await deleteDisponibilidade(req.motoristaId, req.params.data);
    res.status(204).send();
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

router.post('/driver/location', autenticarMotorista, async (req, res) => {
  try {
    const saved = await upsertMotoristaLocalizacao(req.motoristaId, req.body);
    res.json(saved);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

module.exports = router;
