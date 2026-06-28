const express = require('express');
const router = express.Router();
const prisma = require('../prismaClient');

const TIPOS_VALIDOS = ['OTA', 'Hotel', 'Agência', 'Outro'];

router.get('/', async (req, res) => {
  try {
    const { ativo } = req.query;
    const where = {};
    if (ativo === 'true') where.ativo = true;
    if (ativo === 'false') where.ativo = false;

    const parceiros = await prisma.parceiro.findMany({
      where,
      orderBy: [{ ativo: 'desc' }, { nome: 'asc' }],
    });
    res.json(parceiros);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao buscar parceiros', detalhes: error.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const parceiro = await prisma.parceiro.findUnique({ where: { id: Number(req.params.id) } });
    if (!parceiro) return res.status(404).json({ erro: 'Parceiro não encontrado' });
    res.json(parceiro);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao buscar parceiro', detalhes: error.message });
  }
});

function montarDados(body) {
  const { nome, tipo, codigo, email, telefone, observacao, ativo } = body;
  if (!nome?.trim()) throw new Error('Informe o nome do parceiro.');
  const tipoFinal = TIPOS_VALIDOS.includes(tipo) ? tipo : 'OTA';
  return {
    nome: nome.trim(),
    tipo: tipoFinal,
    codigo: codigo?.trim() || null,
    email: email?.trim() || null,
    telefone: telefone?.trim() || null,
    observacao: observacao?.trim() || null,
    ativo: ativo === undefined || ativo === '' ? true : (ativo === true || ativo === 'true'),
  };
}

router.post('/', async (req, res) => {
  try {
    const novo = await prisma.parceiro.create({ data: montarDados(req.body) });
    res.status(201).json(novo);
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(400).json({ erro: 'Já existe um parceiro com este código.' });
    }
    res.status(400).json({ erro: error.message || 'Erro ao criar parceiro' });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const atualizado = await prisma.parceiro.update({
      where: { id: Number(req.params.id) },
      data: montarDados(req.body),
    });
    res.json(atualizado);
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(400).json({ erro: 'Já existe um parceiro com este código.' });
    }
    res.status(400).json({ erro: error.message || 'Erro ao atualizar parceiro' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const emUso = await prisma.reservaOperacional.count({ where: { parceiroId: id } });
    if (emUso > 0) {
      return res.status(400).json({ erro: 'Parceiro vinculado a reservas. Desative-o em vez de excluir.' });
    }
    await prisma.parceiro.delete({ where: { id } });
    res.status(204).send();
  } catch (error) {
    res.status(400).json({ erro: 'Erro ao excluir parceiro', detalhes: error.message });
  }
});

module.exports = router;
