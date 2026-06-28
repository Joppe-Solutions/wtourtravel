const express = require('express');
const router = express.Router();
const prisma = require('../prismaClient');

router.get('/', async (req, res) => {
  try {
    const { ativo } = req.query;
    const where = {};
    if (ativo === 'true') where.ativo = true;
    if (ativo === 'false') where.ativo = false;

    const extras = await prisma.extra.findMany({
      where,
      orderBy: [{ ordem: 'asc' }, { id: 'asc' }],
    });
    res.json(extras);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao buscar extras', detalhes: error.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const extra = await prisma.extra.findUnique({ where: { id: Number(req.params.id) } });
    if (!extra) return res.status(404).json({ erro: 'Extra não encontrado' });
    res.json(extra);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao buscar extra', detalhes: error.message });
  }
});

function paraNumero(valor) {
  return valor !== undefined && valor !== '' ? Number(valor) : 0;
}

function montarDados(body) {
  const { nome, descricao, valor, ativo, ordem } = body;
  if (!nome?.trim()) throw new Error('Informe o nome do extra.');
  return {
    nome: nome.trim(),
    descricao: descricao?.trim() || null,
    valor: paraNumero(valor),
    ativo: ativo === undefined || ativo === '' ? true : (ativo === true || ativo === 'true'),
    ordem: ordem !== undefined && ordem !== '' ? Number(ordem) : 0,
  };
}

router.post('/', async (req, res) => {
  try {
    const novo = await prisma.extra.create({ data: montarDados(req.body) });
    res.status(201).json(novo);
  } catch (error) {
    res.status(400).json({ erro: error.message || 'Erro ao criar extra' });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const atualizado = await prisma.extra.update({
      where: { id: Number(req.params.id) },
      data: montarDados(req.body),
    });
    res.json(atualizado);
  } catch (error) {
    res.status(400).json({ erro: error.message || 'Erro ao atualizar extra' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await prisma.extra.delete({ where: { id: Number(req.params.id) } });
    res.status(204).send();
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao excluir extra', detalhes: error.message });
  }
});

module.exports = router;
