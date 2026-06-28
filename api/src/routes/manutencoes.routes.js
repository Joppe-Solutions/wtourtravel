const express = require('express');
const router = express.Router();
const prisma = require('../prismaClient');

router.get('/', async (req, res) => {
  try {
    const manutencoes = await prisma.manutencaoVeiculo.findMany({ orderBy: { id: 'desc' }, include: { veiculo: true } });
    res.json(manutencoes);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao buscar manutenções', detalhes: error.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const manutencao = await prisma.manutencaoVeiculo.findUnique({ where: { id: Number(req.params.id) }, include: { veiculo: true } });
    if (!manutencao) return res.status(404).json({ erro: 'Manutenção não encontrada' });
    res.json(manutencao);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao buscar manutenção', detalhes: error.message });
  }
});

function paraNumero(valor) {
  return valor !== undefined && valor !== '' ? Number(valor) : null;
}

function montarDados(body) {
  const {
    veiculoId, tiposManutencao, dataManutencao, oficina, responsavelServico,
    descricaoProblema, servicoExecutado, observacoes,
    valorPecas, valorMaoObra, outrosCustos, formaPagamento,
    kmUltimaManutencao, kmAtual, proximaRevisaoKm, dataPrevistaProximaRevisao,
  } = body;

  const pecas = paraNumero(valorPecas) || 0;
  const maoObra = paraNumero(valorMaoObra) || 0;
  const outros = paraNumero(outrosCustos) || 0;

  const tipos = Array.isArray(tiposManutencao)
    ? tiposManutencao.map(t => ({ tipo: String(t.tipo), valor: paraNumero(t.valor) || 0 }))
    : [];

  return {
    veiculoId: veiculoId ? Number(veiculoId) : null,
    tiposManutencao: tipos,
    dataManutencao: new Date(dataManutencao),
    oficina,
    responsavelServico,
    descricaoProblema,
    servicoExecutado,
    observacoes,
    valorPecas: paraNumero(valorPecas),
    valorMaoObra: paraNumero(valorMaoObra),
    outrosCustos: paraNumero(outrosCustos),
    valorTotal: pecas + maoObra + outros,
    formaPagamento,
    kmUltimaManutencao: paraNumero(kmUltimaManutencao),
    kmAtual: paraNumero(kmAtual),
    proximaRevisaoKm: paraNumero(proximaRevisaoKm),
    dataPrevistaProximaRevisao: dataPrevistaProximaRevisao ? new Date(dataPrevistaProximaRevisao) : null,
  };
}

router.post('/', async (req, res) => {
  try {
    // Cria primeiro para descobrir o id, e só então grava o número formatado
    const nova = await prisma.manutencaoVeiculo.create({ data: montarDados(req.body) });
    const numeroManutencao = `MAN-${String(nova.id).padStart(6, '0')}`;

    const comNumero = await prisma.manutencaoVeiculo.update({
      where: { id: nova.id },
      data: { numeroManutencao },
      include: { veiculo: true },
    });

    res.status(201).json(comNumero);
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao criar manutenção', detalhes: error.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    // o número da manutenção nunca é alterado aqui (não vem no montarDados)
    const atualizada = await prisma.manutencaoVeiculo.update({
      where: { id: Number(req.params.id) },
      data: montarDados(req.body),
      include: { veiculo: true },
    });
    res.json(atualizada);
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao atualizar manutenção', detalhes: error.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await prisma.manutencaoVeiculo.delete({ where: { id: Number(req.params.id) } });
    res.status(204).send();
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao excluir manutenção', detalhes: error.message });
  }
});

module.exports = router;