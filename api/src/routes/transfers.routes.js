/**
 * API pública do módulo Transfers.
 * Persiste em reservas_operacionais (ReservaOperacional), mas expõe apenas registros tipo transfer_*.
 * Passeios continuam em /api/itinerarios e /api/passeios-compartilhados.
 */
const express = require('express');
const { enriquecerCoordsRotas } = require('../services/geocodingService');
const router = express.Router();
const prisma = require('../prismaClient');
const { calcularValorTransferCentavos } = require('../services/reservasTransferService');
const { validarAtribuicaoMotorista } = require('../lib/driver-availability');

const INCLUDE_COMPLETO = {
  passageiro: true,
  motorista: true,
  veiculo: { include: { categoriaVeiculo: true } },
  categoriaVeiculo: true,
  operador: true,
  parceiroOta: true,
  tarifa: { include: { categoriaVeiculo: true } },
  rotas: { orderBy: [{ grupoRota: 'asc' }, { ordem: 'asc' }] },
  extraItens: { include: { extra: true } },
};

const TRANSICOES = {
  draft: ['requested', 'scheduled', 'canceled', 'archived'],
  requested: ['scheduled', 'canceled', 'archived'],
  scheduled: ['in_progress', 'no_show', 'canceled', 'archived', 'finished'],
  in_progress: ['no_show', 'canceled', 'archived', 'finished'],
  no_show: ['archived'],
  canceled: ['archived'],
  archived: ['finished'],
  finished: [],
};

const STATUS_BLOQUEADOS = ['archived', 'canceled', 'finished', 'no_show'];
const TIPOS_TRANSFER = [
  'transfer_in', 'transfer_out', 'round_trip', 'point_to_point', 'per_hour',
  'disposicao', 'shared_shuttle', 'cruise_transfer', 'intercity',
];

const WHERE_SOMENTE_TRANSFERS = { tipoServico: { in: TIPOS_TRANSFER } };

function isTipoTransfer(tipoServico) {
  return TIPOS_TRANSFER.includes(tipoServico);
}

function gerarCodigo() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 7; i += 1) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

async function gerarCodigoUnico() {
  for (let tentativa = 0; tentativa < 10; tentativa += 1) {
    const codigo = gerarCodigo();
    const existente = await prisma.reservaOperacional.findUnique({ where: { codigo } });
    if (!existente) return codigo;
  }
  throw new Error('Não foi possível gerar código único para o transfer');
}

function parseDecimal(valor) {
  if (valor === '' || valor === null || valor === undefined) return null;
  return Number(valor);
}

function parseIntOrNull(valor) {
  if (valor === '' || valor === null || valor === undefined) return null;
  return Number(valor);
}

function parseDateTime(valor) {
  if (!valor) return null;
  const data = new Date(valor);
  return Number.isNaN(data.getTime()) ? null : data;
}

function parseDateOnly(valor) {
  if (!valor) return null;
  const data = new Date(`${valor}T12:00:00`);
  return Number.isNaN(data.getTime()) ? null : data;
}

function montarRotaPayload(rota, defaults = {}) {
  if (!rota?.endereco?.trim()) return null;
  return {
    tipoRota: rota.tipoRota || defaults.tipoRota || 'main',
    grupoRota: rota.grupoRota || defaults.grupoRota,
    ordem: rota.ordem ?? defaults.ordem ?? 0,
    cep: rota.cep || null,
    endereco: rota.endereco.trim(),
    numero: rota.numero || null,
    complemento: rota.complemento || null,
    cidade: rota.cidade || null,
    estado: rota.estado || null,
    pais: rota.pais || 'BR',
    lat: parseDecimal(rota.lat),
    lon: parseDecimal(rota.lon),
    horarioEmbarque: parseDateTime(rota.horarioEmbarque),
    horarioVolta: parseDateTime(rota.horarioVolta),
    horarioVoo: parseDateTime(rota.horarioVoo),
    numeroVoo: rota.numeroVoo || null,
    companhiaAerea: rota.companhiaAerea || null,
  };
}

function montarRotasDoBody(body) {
  const rotas = [];
  const pickup = montarRotaPayload(body.pickup, { tipoRota: 'main', grupoRota: 'pickup', ordem: 0 });
  if (pickup) rotas.push(pickup);

  (body.paradas || []).forEach((parada, indice) => {
    const payload = montarRotaPayload(parada, {
      tipoRota: 'intermediate',
      grupoRota: 'stopping_point',
      ordem: indice + 1,
    });
    if (payload) rotas.push(payload);
  });

  const dropoff = montarRotaPayload(body.dropoff, { tipoRota: 'main', grupoRota: 'dropoff', ordem: 0 });
  if (dropoff) rotas.push(dropoff);

  if (body.returnPickup?.endereco?.trim()) {
    const returnPickup = montarRotaPayload(body.returnPickup, { tipoRota: 'main', grupoRota: 'return_pickup', ordem: 0 });
    if (returnPickup) rotas.push(returnPickup);
  }
  if (body.returnDropoff?.endereco?.trim()) {
    const returnDropoff = montarRotaPayload(body.returnDropoff, { tipoRota: 'main', grupoRota: 'return_dropoff', ordem: 0 });
    if (returnDropoff) rotas.push(returnDropoff);
  }

  return rotas;
}

function validarRotas(rotas) {
  const pickup = rotas.find((r) => r.grupoRota === 'pickup');
  const dropoff = rotas.find((r) => r.grupoRota === 'dropoff');
  if (!pickup) throw new Error('Informe o endereço de embarque (pickup).');
  if (!dropoff) throw new Error('Informe o endereço de desembarque (dropoff).');
  const paradas = rotas.filter((r) => r.grupoRota === 'stopping_point');
  if (paradas.length > 5) throw new Error('Máximo de 5 paradas intermediárias.');
}

function montarExtraItensCreate(extraItens = []) {
  return extraItens
    .filter((item) => item.extraId)
    .map((item) => ({
      extraId: Number(item.extraId),
      quantidade: Math.max(1, Number(item.quantidade) || 1),
      valorUnitarioCentavos: Number(item.valorUnitarioCentavos) || 0,
    }));
}

async function montarDadosTransfer(body, { exigirOperacao = false } = {}) {
  const {
    passageiroId, motoristaId, veiculoId, categoriaVeiculoId, tarifaId, operadorId,
    tipoServico, origemReserva, passageiros, bagagens, incluiVolta,
    parceiroId, parceiro, referenciaExterna, tipoPrecificacao,
    valorBaseCentavos, valorUnitarioCentavos, valorManual,
    valorCentavos, valorVoltaCentavos, valorTotalCentavos,
    horasEstimadas, kmEstimados, kmVoltaEstimados, moeda, tipoPagamento,
    observacao, pedidosEspeciais, status,
    formaPagamento, modalidadePagamento, dataPagamento, numeroParcelas, valorParcela,
    comprovantePagamento, statusAprovacao, motivoNegacao,
    extraItens,
  } = body;

  if (!passageiroId) throw new Error('Selecione o cliente (passageiro).');
  if (exigirOperacao) {
    if (!motoristaId) throw new Error('Selecione o motorista.');
    if (!veiculoId) throw new Error('Selecione o veículo.');
  }

  const qtdPassageiros = Number(passageiros) || 1;
  if (qtdPassageiros < 1) throw new Error('Informe ao menos 1 passageiro.');

  if (veiculoId) {
    const veiculo = await prisma.veiculo.findUnique({ where: { id: Number(veiculoId) } });
    if (veiculo?.capacidade && qtdPassageiros > veiculo.capacidade) {
      throw new Error(`Passageiros (${qtdPassageiros}) excede capacidade do veículo (${veiculo.capacidade}).`);
    }
  }

  let rotas = montarRotasDoBody(body);
  validarRotas(rotas);
  rotas = await enriquecerCoordsRotas(rotas);

  const tipoServicoFinal = tipoServico || 'transfer_in';
  if (!isTipoTransfer(tipoServicoFinal)) {
    throw new Error('Tipo de serviço inválido para transfer.');
  }

  const itensExtras = montarExtraItensCreate(extraItens);
  const manual = !!valorManual;

  let totalCentavos = parseIntOrNull(valorTotalCentavos);
  let idaCentavos = parseIntOrNull(valorCentavos);
  let voltaCentavos = parseIntOrNull(valorVoltaCentavos);

  if (!manual) {
    const calculado = await calcularValorTransferCentavos(prisma, {
      tipoPrecificacao: tipoPrecificacao || 'fixed',
      tipoServico: tipoServicoFinal,
      categoriaVeiculoId,
      tarifaId,
      valorBase: valorBaseCentavos != null ? Number(valorBaseCentavos) / 100 : null,
      valorUnitario: valorUnitarioCentavos != null ? Number(valorUnitarioCentavos) / 100 : null,
      kmEstimados,
      kmVoltaEstimados,
      horasEstimadas,
      valorVoltaCentavos: voltaCentavos,
      passageiros: qtdPassageiros,
      extraItens: itensExtras,
    });
    totalCentavos = calculado;
    if (tipoServicoFinal !== 'round_trip') {
      idaCentavos = calculado;
      voltaCentavos = null;
    }
  }

  if (totalCentavos == null && idaCentavos != null) {
    totalCentavos = idaCentavos + (voltaCentavos || 0);
  }

  let parceiroIdFinal = parceiroId != null && parceiroId !== '' ? Number(parceiroId) : null;
  let parceiroNome = null;
  if (parceiroIdFinal) {
    const cadastro = await prisma.parceiro.findUnique({ where: { id: parceiroIdFinal } });
    if (!cadastro) throw new Error('Parceiro selecionado não encontrado.');
    parceiroNome = cadastro.nome;
  }

  return {
    dados: {
      passageiroId: Number(passageiroId),
      motoristaId: motoristaId ? Number(motoristaId) : null,
      veiculoId: veiculoId ? Number(veiculoId) : null,
      categoriaVeiculoId: categoriaVeiculoId ? Number(categoriaVeiculoId) : null,
      tarifaId: tarifaId ? Number(tarifaId) : null,
      operadorId: operadorId ? Number(operadorId) : null,
      tipoServico: tipoServicoFinal,
      origemReserva: origemReserva || 'website',
      passageiros: qtdPassageiros,
      bagagens: Number(bagagens) || 0,
      incluiVolta: !!incluiVolta,
      parceiroId: parceiroIdFinal,
      parceiro: parceiroNome,
      referenciaExterna: referenciaExterna || null,
      passeioVinculoTipo: null,
      passeioVinculoId: null,
      tipoPrecificacao: tipoPrecificacao || 'fixed',
      valorBaseCentavos: parseIntOrNull(valorBaseCentavos),
      valorUnitarioCentavos: parseIntOrNull(valorUnitarioCentavos),
      valorManual: manual,
      valorCentavos: idaCentavos,
      valorVoltaCentavos: voltaCentavos,
      valorTotalCentavos: totalCentavos,
      horasEstimadas: parseDecimal(horasEstimadas),
      kmEstimados: parseDecimal(kmEstimados),
      kmVoltaEstimados: parseDecimal(kmVoltaEstimados),
      moeda: moeda || 'brl',
      tipoPagamento: tipoPagamento || 'pix',
      observacao: observacao || null,
      pedidosEspeciais: pedidosEspeciais || null,
      formaPagamento: formaPagamento || null,
      modalidadePagamento: modalidadePagamento || null,
      dataPagamento: parseDateOnly(dataPagamento),
      numeroParcelas: parseIntOrNull(numeroParcelas),
      valorParcela: parseDecimal(valorParcela),
      comprovantePagamento: comprovantePagamento || null,
      ...(statusAprovacao ? { statusAprovacao } : {}),
      motivoNegacao: motivoNegacao || null,
      ...(status ? { status } : {}),
    },
    rotas,
    extraItens: itensExtras,
  };
}

async function buscarTransferPorId(id) {
  const registro = await prisma.reservaOperacional.findFirst({
    where: { id: Number(id), ...WHERE_SOMENTE_TRANSFERS },
    include: INCLUDE_COMPLETO,
  });
  return registro;
}

router.get('/', async (req, res) => {
  try {
    const { status, tipoServico } = req.query;
    const where = { ...WHERE_SOMENTE_TRANSFERS };
    if (status) where.status = status;
    if (tipoServico) {
      if (!isTipoTransfer(tipoServico)) {
        return res.status(400).json({ erro: 'Tipo de serviço inválido para transfer.' });
      }
      where.tipoServico = tipoServico;
    }

    const transfers = await prisma.reservaOperacional.findMany({
      where,
      orderBy: { id: 'desc' },
      include: INCLUDE_COMPLETO,
    });
    res.json(transfers);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao buscar transfers', detalhes: error.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const transfer = await buscarTransferPorId(req.params.id);
    if (!transfer) return res.status(404).json({ erro: 'Transfer não encontrado' });
    res.json(transfer);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao buscar transfer', detalhes: error.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const manterRascunho = req.body.manterRascunho === true;
    const { dados, rotas, extraItens } = await montarDadosTransfer(req.body, { exigirOperacao: !manterRascunho });
    const codigo = await gerarCodigoUnico();

    const transfer = await prisma.reservaOperacional.create({
      data: {
        ...dados,
        codigo,
        status: manterRascunho ? 'draft' : (dados.status || 'requested'),
        rotas: { create: rotas },
        extraItens: extraItens.length ? { create: extraItens } : undefined,
      },
      include: INCLUDE_COMPLETO,
    });
    res.status(201).json(transfer);
  } catch (error) {
    res.status(400).json({ erro: error.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existente = await buscarTransferPorId(id);
    if (!existente) return res.status(404).json({ erro: 'Transfer não encontrado' });
    if (STATUS_BLOQUEADOS.includes(existente.status)) {
      return res.status(400).json({ erro: 'Transfer arquivado, cancelado ou finalizado não pode ser editado.' });
    }

    const { dados, rotas, extraItens } = await montarDadosTransfer(req.body, { exigirOperacao: existente.status !== 'draft' });

    const transfer = await prisma.$transaction(async (tx) => {
      await tx.reservaRota.deleteMany({ where: { reservaId: id } });
      await tx.reservaExtraItem.deleteMany({ where: { reservaId: id } });
      return tx.reservaOperacional.update({
        where: { id },
        data: {
          ...dados,
          rotas: { create: rotas },
          extraItens: extraItens.length ? { create: extraItens } : undefined,
        },
        include: INCLUDE_COMPLETO,
      });
    });

    res.json(transfer);
  } catch (error) {
    res.status(400).json({ erro: error.message });
  }
});

router.patch('/:id/status', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { status, restaurar, motivoNoShow } = req.body;
    const existente = await buscarTransferPorId(id);
    if (!existente) return res.status(404).json({ erro: 'Transfer não encontrado' });

    let novoStatus = status;

    if (restaurar) {
      if (existente.status !== 'archived') {
        return res.status(400).json({ erro: 'Só transfers arquivados podem ser restaurados.' });
      }
      novoStatus = existente.ultimoStatus || 'draft';
      const transfer = await prisma.reservaOperacional.update({
        where: { id },
        data: { status: novoStatus, ultimoStatus: null },
        include: INCLUDE_COMPLETO,
      });
      return res.json(transfer);
    }

    if (novoStatus === 'no_show' && !motivoNoShow?.trim()) {
      return res.status(400).json({ erro: 'Informe o motivo do No Show.' });
    }

    const permitidos = TRANSICOES[existente.status] || [];
    if (!permitidos.includes(novoStatus)) {
      return res.status(400).json({ erro: `Transição de "${existente.status}" para "${novoStatus}" não permitida.` });
    }

    const dadosAtualizacao = { status: novoStatus };
    if (novoStatus === 'archived') {
      dadosAtualizacao.ultimoStatus = existente.status;
    }
    if (novoStatus === 'no_show') {
      dadosAtualizacao.motivoNoShow = motivoNoShow.trim();
    } else if (existente.status === 'no_show' && novoStatus !== 'no_show') {
      dadosAtualizacao.motivoNoShow = null;
    }

    const transfer = await prisma.reservaOperacional.update({
      where: { id },
      data: dadosAtualizacao,
      include: INCLUDE_COMPLETO,
    });
    res.json(transfer);
  } catch (error) {
    res.status(400).json({ erro: error.message });
  }
});

router.patch('/:id/aprovacao', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { statusAprovacao, motivoNegacao } = req.body;
    const existente = await buscarTransferPorId(id);
    if (!existente) return res.status(404).json({ erro: 'Transfer não encontrado' });

    if (!['Aprovado', 'Negado', 'Pendente'].includes(statusAprovacao)) {
      return res.status(400).json({ erro: 'Status de aprovação inválido.' });
    }
    if (statusAprovacao === 'Negado' && !motivoNegacao?.trim()) {
      return res.status(400).json({ erro: 'Informe o motivo da negação.' });
    }

    const transfer = await prisma.reservaOperacional.update({
      where: { id },
      data: {
        statusAprovacao,
        motivoNegacao: statusAprovacao === 'Negado' ? motivoNegacao.trim() : null,
      },
      include: INCLUDE_COMPLETO,
    });
    res.json(transfer);
  } catch (error) {
    res.status(400).json({ erro: error.message });
  }
});

router.patch('/:id/atribuicao', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { motoristaId, veiculoId } = req.body;
    const existente = await buscarTransferPorId(id);
    if (!existente) return res.status(404).json({ erro: 'Transfer não encontrado' });
    if (STATUS_BLOQUEADOS.includes(existente.status)) {
      return res.status(400).json({ erro: 'Não é possível atribuir motorista/veículo neste status.' });
    }
    if (!motoristaId || !veiculoId) {
      return res.status(400).json({ erro: 'Motorista e veículo são obrigatórios.' });
    }

    const validacao = await validarAtribuicaoMotorista(
      Number(motoristaId),
      existente,
      { ignorarDisponibilidade: req.body.ignorarDisponibilidade === true },
    );
    if (!validacao.ok) {
      return res.status(409).json({
        erro: validacao.erro,
        codigo: 'MOTORISTA_INDISPONIVEL',
        podeForcar: true,
      });
    }

    const dadosAtualizacao = {
      motoristaId: Number(motoristaId),
      veiculoId: Number(veiculoId),
    };
    const agendarAoAtribuir = req.body.agendarAoAtribuir !== false;
    if (agendarAoAtribuir && ['draft', 'requested'].includes(existente.status)) {
      dadosAtualizacao.status = 'scheduled';
    } else if (existente.status === 'draft') {
      dadosAtualizacao.status = 'requested';
    }

    const transfer = await prisma.reservaOperacional.update({
      where: { id },
      data: dadosAtualizacao,
      include: INCLUDE_COMPLETO,
    });
    res.json(transfer);
  } catch (error) {
    res.status(400).json({ erro: error.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existente = await buscarTransferPorId(id);
    if (!existente) return res.status(404).json({ erro: 'Transfer não encontrado' });
    if (existente.status !== 'draft') {
      return res.status(400).json({ erro: 'Somente rascunhos podem ser excluídos. Use arquivar para os demais.' });
    }
    await prisma.reservaOperacional.delete({ where: { id } });
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao excluir transfer', detalhes: error.message });
  }
});

module.exports = router;
