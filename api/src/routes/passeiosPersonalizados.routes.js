const express = require('express');
const router = express.Router();
const prisma = require('../prismaClient');

const toIntOrNull = (val) => {
  if (val === '' || val === null || val === undefined) return null;
  const num = Number(val);
  return isNaN(num) ? null : num;
};

const toTimeDate = (timeStr) => {
  if (!timeStr || typeof timeStr !== 'string') return null;
  const [h, m] = timeStr.split(':').map(Number);
  if (isNaN(h) || isNaN(m)) return null;
  return new Date(1970, 0, 1, h, m, 0);
};

// GET /api/passeios-personalizados
router.get('/', async (req, res) => {
  try {
    const lista = await prisma.passeioPersonalizado.findMany({
      orderBy: { criadoEm: 'desc' },
      include: {
        passageiro: true,
        categoriaVeiculo: true,
        guia: {
          include: { valoresHorario: true },
        },
        guiaValorHorario: true,
        tarifa: true,
        operador: true,
        itinerarios: {
          orderBy: { ordem: 'asc' },
          include: { itinerario: true },
        },
        restaurantes: {
          include: { restaurante: true },
        },
      },
    });
    res.json(lista);
  } catch (error) {
    console.error('❌ ERRO GET /passeios-personalizados:', error);
    res.status(500).json({ erro: 'Erro ao buscar passeios personalizados', detalhes: error.message });
  }
});

// GET /api/passeios-personalizados/:id
router.get('/:id', async (req, res) => {
  try {
    const item = await prisma.passeioPersonalizado.findUnique({
      where: { id: Number(req.params.id) },
      include: {
        passageiro: true,
        categoriaVeiculo: true,
        guia: { include: { valoresHorario: true } },
        guiaValorHorario: true,
        tarifa: true,
        operador: true,
        itinerarios: {
          orderBy: { ordem: 'asc' },
          include: { itinerario: true },
        },
        restaurantes: {
          include: { restaurante: true },
        },
      },
    });
    if (!item) return res.status(404).json({ erro: 'Passeio personalizado não encontrado' });
    res.json(item);
  } catch (error) {
    console.error('❌ ERRO GET /passeios-personalizados:', error);
    res.status(500).json({ erro: 'Erro ao buscar passeio personalizado', detalhes: error.message });
  }
});

// POST /api/passeios-personalizados
router.post('/', async (req, res) => {
  try {
    const {
      descricao, dataHora, status, observacoes,
      categoriaVeiculoId, guiaId, guiaValorHorarioId,
      guiaHorarioApresentacao, tarifaId,
      quantidadeAdultos, quantidadeCriancas, quantidadeIdosos,
      passageiroId, operadorId,
      formaPagamento, modalidadePagamento, dataPagamento,
      numeroParcelas, valorParcela, comprovantePagamento,
      locaisEmbarque, localDesembarque, observacoesEmbarque, valorAdicional,
      itinerarioIds, restauranteIds,
    } = req.body;

    // ✅ Converter IDs para número
    const itinerarioIdsInt = itinerarioIds?.map((id) => Number(id)).filter((id) => !isNaN(id)) || [];
    const restauranteIdsInt = restauranteIds?.map((id) => Number(id)).filter((id) => !isNaN(id)) || [];

    const novo = await prisma.passeioPersonalizado.create({
      data: {
        descricao,
        dataHora: dataHora ? new Date(dataHora) : null,
        status: status || 'Planejado',
        observacoes,
        categoriaVeiculoId: toIntOrNull(categoriaVeiculoId),
        guiaId: toIntOrNull(guiaId),
        guiaValorHorarioId: toIntOrNull(guiaValorHorarioId),
        guiaHorarioApresentacao: toTimeDate(guiaHorarioApresentacao),
        tarifaId: toIntOrNull(tarifaId),
        quantidadeAdultos: Number(quantidadeAdultos) || 0,
        quantidadeCriancas: Number(quantidadeCriancas) || 0,
        quantidadeIdosos: Number(quantidadeIdosos) || 0,
        passageiroId: toIntOrNull(passageiroId),
        operadorId: toIntOrNull(operadorId),
        formaPagamento: formaPagamento || null,
        modalidadePagamento: modalidadePagamento || null,
        dataPagamento: dataPagamento ? new Date(dataPagamento) : null,
        numeroParcelas: toIntOrNull(numeroParcelas),
        valorParcela: valorParcela ? Number(valorParcela) : null,
        comprovantePagamento: comprovantePagamento || null,
        localEmbarque: locaisEmbarque || null,
        localDesembarque: localDesembarque || null,
        observacoesEmbarque: observacoesEmbarque || null,
        valorAdicional: valorAdicional ? Number(valorAdicional) : 0,
        itinerarios: itinerarioIdsInt.length
          ? {
              create: itinerarioIdsInt.map((itId, i) => ({
                itinerarioId: itId,
                ordem: i + 1,
              })),
            }
          : undefined,
        restaurantes: restauranteIdsInt.length
          ? {
              create: restauranteIdsInt.map((rId) => ({
                restauranteId: rId,
              })),
            }
          : undefined,
      },
      include: {
        passageiro: true,
        categoriaVeiculo: true,
        guia: { include: { valoresHorario: true } },
        guiaValorHorario: true,
        tarifa: true,
        operador: true,
        itinerarios: { include: { itinerario: true } },
        restaurantes: { include: { restaurante: true } },
      },
    });

    res.status(201).json(novo);
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao criar passeio personalizado', detalhes: error.message });
  }
});


// PUT /api/passeios-personalizados/:id
router.put('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const {
      descricao, dataHora, status, observacoes,
      categoriaVeiculoId, guiaId, guiaValorHorarioId,
      guiaHorarioApresentacao, tarifaId,
      quantidadeAdultos, quantidadeCriancas, quantidadeIdosos,
      passageiroId, operadorId,
      formaPagamento, modalidadePagamento, dataPagamento,
      numeroParcelas, valorParcela, comprovantePagamento,
      locaisEmbarque, localDesembarque, observacoesEmbarque, valorAdicional,
      itinerarioIds, restauranteIds,
      statusAprovacao, motivoNegacao,
    } = req.body;

    // ✅ Converter arrays de IDs para inteiros
    const itinerarioIdsInt = itinerarioIds?.map((id) => Number(id)).filter((id) => !isNaN(id)) || [];
    const restauranteIdsInt = restauranteIds?.map((id) => Number(id)).filter((id) => !isNaN(id)) || [];

    // Remove relações antigas e recria
    await prisma.passeioPersonalizadoItinerarioItem.deleteMany({ where: { passeioPersonalizadoId: id } });
    await prisma.passeioPersonalizadoRestauranteItem.deleteMany({ where: { passeioPersonalizadoId: id } });

    const atualizado = await prisma.passeioPersonalizado.update({
      where: { id },
      data: {
        descricao,
        dataHora: dataHora ? new Date(dataHora) : undefined,
        status,
        observacoes,
        categoriaVeiculoId: toIntOrNull(categoriaVeiculoId),
        guiaId: toIntOrNull(guiaId),
        guiaValorHorarioId: toIntOrNull(guiaValorHorarioId),
        guiaHorarioApresentacao: toTimeDate(guiaHorarioApresentacao),
        tarifaId: toIntOrNull(tarifaId),
        quantidadeAdultos: Number(quantidadeAdultos) || 0,
        quantidadeCriancas: Number(quantidadeCriancas) || 0,
        quantidadeIdosos: Number(quantidadeIdosos) || 0,
        passageiroId: toIntOrNull(passageiroId),
        operadorId: toIntOrNull(operadorId),
        formaPagamento: formaPagamento || null,
        modalidadePagamento: modalidadePagamento || null,
        dataPagamento: dataPagamento ? new Date(dataPagamento) : null,
        numeroParcelas: toIntOrNull(numeroParcelas),
        valorParcela: valorParcela ? Number(valorParcela) : null,
        comprovantePagamento: comprovantePagamento || null,
        localEmbarque: locaisEmbarque || null,
        localDesembarque: localDesembarque || null,
        observacoesEmbarque: observacoesEmbarque || null,
        valorAdicional: valorAdicional ? Number(valorAdicional) : 0,
        statusAprovacao: statusAprovacao || null,
        motivoNegacao: motivoNegacao || null,
        itinerarios: itinerarioIdsInt.length
          ? {
              create: itinerarioIdsInt.map((itId, i) => ({
                itinerarioId: itId,
                ordem: i + 1,
              })),
            }
          : undefined,
        restaurantes: restauranteIdsInt.length
          ? {
              create: restauranteIdsInt.map((rId) => ({
                restauranteId: rId,
              })),
            }
          : undefined,
      },
      include: {
        passageiro: true,
        categoriaVeiculo: true,
        guia: { include: { valoresHorario: true } },
        guiaValorHorario: true,
        tarifa: true,
        operador: true,
        itinerarios: { include: { itinerario: true } },
        restaurantes: { include: { restaurante: true } },
      },
    });

    res.json(atualizado);
  } catch (error) {
    console.error('❌ ERRO PUT /passeios-personalizados:', error);
    res.status(400).json({ erro: 'Erro ao atualizar passeio personalizado', detalhes: error.message });
  }
});

// DELETE /api/passeios-personalizados/:id
router.delete('/:id', async (req, res) => {
  try {
    await prisma.passeioPersonalizado.delete({ where: { id: Number(req.params.id) } });
    res.status(204).send();
  } catch (error) {
    console.error('❌ ERRO GET /passeios-personalizados:', error);
    res.status(400).json({ erro: 'Erro ao excluir passeio personalizado', detalhes: error.message });
  }
});

module.exports = router;
