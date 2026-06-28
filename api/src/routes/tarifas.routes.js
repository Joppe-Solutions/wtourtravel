const express = require('express');
const router = express.Router();
const prisma = require('../prismaClient');

router.get('/', async (req, res) => {
  try {
    const { tipoTarifa } = req.query;
    const where = {};
    if (tipoTarifa) where.tipoTarifa = tipoTarifa;

    const tarifas = await prisma.tarifa.findMany({
      where,
      orderBy: { id: 'asc' },
      include: { categoriaVeiculo: true },
    });
    res.json(tarifas);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao buscar tarifas', detalhes: error.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const tarifa = await prisma.tarifa.findUnique({
      where: { id: Number(req.params.id) },
      include: { categoriaVeiculo: true },
    });
    if (!tarifa) return res.status(404).json({ erro: 'Tarifa não encontrada' });
    res.json(tarifa);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao buscar tarifa', detalhes: error.message });
  }
});

function paraNumero(valor) {
  return valor !== undefined && valor !== '' ? Number(valor) : null;
}

function montarDados(body) {
  const {
    nomeTarifa, temporada, valorWtt, valorVendedor, valorGerente, ativa, tipoPasseio,
    tipoTarifa, tipoServicoTransfer, categoriaVeiculoId, tarifaTipoPrecificacao,
    valorBaseOperacional, valorPorKm, valorPorHora, valorMinimo, zona,
  } = body;

  return {
    nomeTarifa,
    temporada,
    valorWtt: paraNumero(valorWtt),
    valorVendedor: paraNumero(valorVendedor),
    valorGerente: paraNumero(valorGerente),
    ativa: ativa === undefined || ativa === '' ? true : (ativa === true || ativa === 'true'),
    tipoPasseio: tipoTarifa === 'Transfer' ? null : (tipoPasseio || null),
    tipoTarifa: tipoTarifa || 'Passeio',
    tipoServicoTransfer: tipoServicoTransfer || null,
    categoriaVeiculoId: categoriaVeiculoId ? Number(categoriaVeiculoId) : null,
    tarifaTipoPrecificacao: tarifaTipoPrecificacao || null,
    valorBaseOperacional: paraNumero(valorBaseOperacional),
    valorPorKm: paraNumero(valorPorKm),
    valorPorHora: paraNumero(valorPorHora),
    valorMinimo: paraNumero(valorMinimo),
    zona: zona?.trim() || null,
  };
}

router.post('/', async (req, res) => {
  try {
    const novaTarifa = await prisma.tarifa.create({ data: montarDados(req.body) });
    res.status(201).json(novaTarifa);
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao criar tarifa', detalhes: error.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const tarifaAtualizada = await prisma.tarifa.update({
      where: { id: Number(req.params.id) },
      data: montarDados(req.body),
    });
    res.json(tarifaAtualizada);
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao atualizar tarifa', detalhes: error.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await prisma.tarifa.delete({ where: { id: Number(req.params.id) } });
    res.status(204).send();
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao excluir tarifa', detalhes: error.message });
  }
});

module.exports = router;
