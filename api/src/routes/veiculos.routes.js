const express = require('express');
const router = express.Router();
const prisma = require('../prismaClient');

router.get('/', async (req, res) => {
  try {
    const veiculos = await prisma.veiculo.findMany({ orderBy: { id: 'desc' }, include: { categoriaVeiculo: true } });
    res.json(veiculos);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao buscar veículos', detalhes: error.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const veiculo = await prisma.veiculo.findUnique({ where: { id: Number(req.params.id) }, include: { categoriaVeiculo: true } });
    if (!veiculo) return res.status(404).json({ erro: 'Veículo não encontrado' });
    res.json(veiculo);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao buscar veículo', detalhes: error.message });
  }
});

function paraBooleano(valor, padrao) {
  if (valor === undefined || valor === '') return padrao;
  return valor === true || valor === 'true';
}

function montarDados(body) {
  const {
    placa, chassi, modelo, marca, ano, cor, categoriaVeiculoId, combustivel, capacidade,
    climatizado, quilometragem, consumoMedio, tipoPropriedade, seguro,
    possuiGnv, tamanhoCilindroGnv, dataUltimaInspecaoGnv, dataProximaInspecaoGnv,
    possuiFinanciamento, totalParcelas, valorParcela, capacidadePortaMalas,
  } = body;

  const temGnv = paraBooleano(possuiGnv, false);
  const temFinanciamento = paraBooleano(possuiFinanciamento, false);

  return {
    placa,
    chassi: chassi || null,
    modelo,
    marca,
    ano: ano !== undefined && ano !== '' ? Number(ano) : null,
    cor,
    categoriaVeiculoId: categoriaVeiculoId ? Number(categoriaVeiculoId) : null,
    combustivel,
    capacidade: capacidade !== undefined && capacidade !== '' ? Number(capacidade) : null,
    climatizado: paraBooleano(climatizado, true),
    quilometragem: quilometragem !== undefined && quilometragem !== '' ? Number(quilometragem) : null,
    consumoMedio: consumoMedio !== undefined && consumoMedio !== '' ? Number(consumoMedio) : null,
    tipoPropriedade: tipoPropriedade || 'Próprio',
    seguro,
    possuiGnv: temGnv,
    tamanhoCilindroGnv: temGnv && tamanhoCilindroGnv !== '' ? Number(tamanhoCilindroGnv) : null,
    dataUltimaInspecaoGnv: temGnv && dataUltimaInspecaoGnv ? new Date(dataUltimaInspecaoGnv) : null,
    dataProximaInspecaoGnv: temGnv && dataProximaInspecaoGnv ? new Date(dataProximaInspecaoGnv) : null,
    possuiFinanciamento: temFinanciamento,
    totalParcelas: temFinanciamento && totalParcelas !== undefined && totalParcelas !== '' ? Number(totalParcelas) : null,
    valorParcela: temFinanciamento && valorParcela !== undefined && valorParcela !== '' ? Number(valorParcela) : null,
    capacidadePortaMalas: capacidadePortaMalas !== undefined && capacidadePortaMalas !== '' ? Number(capacidadePortaMalas) : null,
  };
}

router.post('/', async (req, res) => {
  try {
    const novoVeiculo = await prisma.veiculo.create({ data: montarDados(req.body) });
    res.status(201).json(novoVeiculo);
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao criar veículo', detalhes: error.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const veiculoAtualizado = await prisma.veiculo.update({
      where: { id: Number(req.params.id) },
      data: montarDados(req.body),
    });
    res.json(veiculoAtualizado);
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao atualizar veículo', detalhes: error.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await prisma.veiculo.delete({ where: { id: Number(req.params.id) } });
    res.status(204).send();
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao excluir veículo', detalhes: error.message });
  }
});

module.exports = router;
